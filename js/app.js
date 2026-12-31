// Interfaz del Narrador. Conecta la pantalla con el motor, la partida y el intérprete.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.idioma.t;
  const U = N.utiles;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escaparHtml;
  // «Tabla: Clima» → «Clima», para las listas donde ya se sabe que son tablas.
  const sinTabla = (t) => { const p = T("app.tabla_3", { nombre: "" }); return t.startsWith(p) ? t.slice(p.length) : t; };

  const CLAVE_PREFERENCIAS = "narrador.preferencias";
  const PREFERENCIAS = { confirmar: false, marcaNota: "//" };

  const App = {
    contenido: null,
    partida: null,
    motor: null,
    interp: null,       // interpretación pendiente de confirmar (solo en el modo con confirmación)
    ocupado: false,     // hay un procedimiento corriendo
    pregunta: null,     // { resolver } si un procedimiento espera respuesta
    prefs: null,
    menuAbierto: null,  // clave del menú de atajos abierto (f:<paquete> o g:<grupo>)
    moviendo: null,     // índice del atajo cuyo grupo se está cambiando
  };

  // ---------- Preferencias de la app (de este navegador, no de la partida) ----------

  function leerPreferencias() {
    let guardadas = null;
    try { guardadas = JSON.parse(N.almacen.leer(CLAVE_PREFERENCIAS)); } catch (e) { /* sin almacenamiento */ }
    // "#" era la marca de nota anterior; se confundía con los #lugares.
    if (U.esObjeto(guardadas) && guardadas.marcaNota === "#") guardadas.marcaNota = PREFERENCIAS.marcaNota;
    if (U.esObjeto(guardadas) && mudarPrefsDeMisTablas(guardadas)) {
      try { N.almacen.escribir(CLAVE_PREFERENCIAS, JSON.stringify(guardadas)); } catch (e) { /* sin almacenamiento */ }
    }
    return Object.assign({}, PREFERENCIAS, U.esObjeto(guardadas) ? guardadas : {});
  }

  // Mis tablas («exploracion-variantes») se repartió el 2026-12-10: el encuentro fue al Básico, «Crear un PNJ» al paquete PNJ
  // y lo demás a Exploración. Los atajos fijados (☆), los movidos de grupo y las secciones plegadas pasan a su paquete nuevo.
  // Devuelve si cambió algo.
  const PAQUETE_DE_MIS_TABLAS = { "Encuentro": "basico", "Dificultad": "basico", "Dinámica del encuentro": "basico", "Crear un PNJ": "pnj" };
  function mudarPrefsDeMisTablas(p) {
    const viejo = "exploracion-variantes:";
    const nueva = (k) => {
      // Los dos botones de Aventuras cambiaron de nombre el 2026-12-30: el de varios giros y el de uno solo.
      if (typeof k === "string" && k.indexOf("aventuras:") === 0) return k.indexOf("aventuras:Giro de la trama") === 0 ? "aventuras:Giro de la trama (5 giros)" : "aventuras:Giro";
      if (typeof k !== "string" || k.indexOf(viejo) !== 0) return k;
      const texto = k.slice(viejo.length);
      return (PAQUETE_DE_MIS_TABLAS[texto] || "exploracion") + ":" + texto;
    };
    let cambio = false;
    if (Array.isArray(p.favoritos) && p.favoritos.some((k) => nueva(k) !== k)) {
      const res = [];
      for (const k of p.favoritos) { const n = nueva(k); if (!res.includes(n)) res.push(n); }
      p.favoritos = res;
      cambio = true;
    }
    if (U.esObjeto(p.gruposAtajos) && Object.keys(p.gruposAtajos).some((k) => nueva(k) !== k)) {
      const res = {};
      for (const [k, v] of Object.entries(p.gruposAtajos)) { const n = nueva(k); if (!(n in res) || n === k) res[n] = v; }
      p.gruposAtajos = res;
      cambio = true;
    }
    if (U.esObjeto(p.plegadas) && "valores:exploracion-variantes" in p.plegadas) {
      if (!("valores:exploracion" in p.plegadas)) p.plegadas["valores:exploracion"] = p.plegadas["valores:exploracion-variantes"];
      delete p.plegadas["valores:exploracion-variantes"];
      cambio = true;
    }
    return cambio;
  }

  // Devuelve si se pudo (en la base de datos se escribe un instante después: ver N.almacen.listo).
  function guardarPreferencias() {
    try { N.almacen.escribir(CLAVE_PREFERENCIAS, JSON.stringify(App.prefs)); return true; } catch (e) { return false; /* sin almacenamiento */ }
  }

  // Un campo de «Preferencias de este navegador» (en Opciones): se guarda solo, sin tocar lo demás de la ventana.
  // Si el valor no sirve, queda el anterior y se muestra por qué. Devuelve ese motivo, o "".
  function guardarCampoPreferencia(campo) {
    const casilla = campo.type === "checkbox", ilegible = !!(campo.validity && campo.validity.badInput);
    const igual = casilla ? campo.checked === campo.defaultChecked : !ilegible && campo.value === campo.defaultValue;
    const r = igual ? {} : N.preferencias.cambiar(App.prefs, campo.name, casilla ? campo.checked : campo.value, ilegible);
    const fila = campo.closest(".opcion"), error = r.error || "";
    fila.querySelector(".pref-error").textContent = error ? T("app.no_se_guardo", { error }) : "";
    if (error) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
    if (error) fila.querySelector(".pref-guardado").textContent = "";
    if (igual || error) return error;
    App.prefs = r.prefs;
    if (casilla) campo.defaultChecked = r.valor; else campo.value = campo.defaultValue = r.valor;
    if (campo.name === "iaActiva" && !campo.checked) consultaIA.descartar();
    avisarPreferencia(fila, guardarPreferencias());
    repintarDiarioQuieto();   // las pistas abiertas se arman con los pesos nuevos, y el botón de la IA aparece o se va
    return "";
  }

  // «Guardado ✓» al lado del campo, por un momento y recién cuando quedó escrito.
  async function avisarPreferencia(fila, pudo) {
    await N.almacen.listo();
    if (!pudo || N.almacen.error()) {
      fila.querySelector(".pref-error").textContent = T("app.no_se_pudo_guardar_en_este");
      return;
    }
    const aviso = fila.querySelector(".pref-guardado");
    aviso.textContent = T("app.guardado");
    clearTimeout(aviso.espera);
    aviso.espera = setTimeout(() => { aviso.textContent = ""; }, 2000);
  }

  function conectarPreferencias() {
    const campoDe = (ev) => (ev.target.matches && ev.target.matches("#form-preferencias input") ? ev.target : null);
    // Las casillas, al tocarlas. Los demás, al salir: su «change» también salta con cada toque de las flechitas de un número.
    document.addEventListener("change", (ev) => { const c = campoDe(ev); if (c && c.type === "checkbox") guardarCampoPreferencia(c); });
    document.addEventListener("change", (ev) => { if (ev.target.id === "elegir-idioma") elegirIdioma(ev.target.value); });
    document.addEventListener("focusout", (ev) => { const c = campoDe(ev); if (c && c.type !== "checkbox") guardarCampoPreferencia(c); });
    // Cerrar la ventana también es salir del campo. Lo que no se pudo guardar se avisa acá, porque el motivo ya no se ve.
    $("#dialogo").addEventListener("close", () => {
      const mal = Array.from(document.querySelectorAll("#form-preferencias input")).map((c) => [c, guardarCampoPreferencia(c)]).filter(([, error]) => error);
      if (mal.length) alert(mal.map(([c, error]) => T("app.no_se_guardo_2", { closest: c.closest(".opcion").querySelector("label").textContent, error })).join("\n\n") + "\n\n" + T("app.sigue_el_valor_anterior"));
    });
  }

  // ---------- Arranque ----------

  async function iniciar() {
    document.documentElement.lang = N.idioma.actual;
    N.idioma.aplicar(document);
    // Primero, dónde está todo: la base de datos del navegador (y la carpeta, si se eligió una).
    await N.almacen.iniciar();
    N.almacen.alCambiarEstado = () => avisoGuardado();
    window.addEventListener("beforeunload", (ev) => { if (N.almacen.hayPendientes()) { ev.preventDefault(); ev.returnValue = ""; } });
    if (N.almacen.carpeta() && !N.almacen.carpeta().lista && N.almacen.ultimaEnCarpeta()) await pedirPermisoCarpeta();
    App.prefs = leerPreferencias();
    await N.paquetes.cargarTodo(["paquetes/indice.js"]);
    const ultima = N.Partida.ultimaId();
    let p = ultima ? N.Partida.abrir(ultima) : null;
    // Si la última no está (por ejemplo, en una carpeta sin permiso), la más reciente de las que hay.
    if (!p) { const otra = N.Partida.listarGuardadas()[0]; if (otra) p = N.Partida.abrir(otra.id); }
    usarPartida(p || nuevaPartida(T("app.mi_partida")));
    setInterval(copiaDuranteSiToca, 60 * 1000);
    conectarEventos();
    N.ayuda.alIniciar();
  }

  async function partidaNuevaEn(nombre, lugar) {
    const p = N.Partida.nueva(nombre, N.paquetes.ordenPorDefecto());
    if (lugar === "carpeta") await N.almacen.ponerLugar(p.datos.id, "carpeta");
    return nuevaPartida(nombre, p);
  }

  function nuevaPartida(nombre, p) {
    return p || N.Partida.nueva(nombre, N.paquetes.ordenPorDefecto());   // el diario arranca vacío: se ve la bienvenida
  }

  function usarPartida(p) {
    copiaAlAbrir(p);
    App.partida = p;
    consultaIA.descartar();
    p.alCambiar = () => { try { sincronizarPlanos(); } catch (e) { console.error(e); } pintarPanel(); refrescarLateral(); refrescarEnvioIA(); };
    p.alGuardar = () => avisoGuardado();
    avisoGuardado();
    // Lo abierto al lado del registro era de la partida anterior.
    if (App.lat) { App.lat.pila.length = 0; if ($("#lateral")) mostrarLateral(false); }
    p.guardar();
    reconstruir();
    App.copiaAuto = { id: p.datos.id, desde: Date.now(), actualizada: p.datos.actualizada };
    setTimeout(() => { if (App.partida === p) preguntarIdiomas(p); }, 60);   // después de los avisos de `reconstruir`, y con la ventana Partidas ya cerrada
  }

  // Una partida con paquetes en dos idiomas: con cuál seguir (ver `idiomasPorElegir` en js/partida.js). No se cierra sin
  // contestar, así se pregunta una sola vez: seguir con los dos es una respuesta más.
  function preguntarIdiomas(p) {
    const idiomas = p.idiomasPorElegir(), d = $("#dialogo");
    if (!idiomas.length) return;
    const nombre = (id) => new Intl.DisplayNames([N.idioma.actual], { type: "language" }).of(id);   // «inglés», dicho en el idioma de la interfaz
    const nombres = (ids) => ids.map(nombreCorto).join(", ");
    const opcion = (id, texto, nota) => '<div class="opcion"><button type="button" data-idioma-partida="' + id + '">' + texto + "</button><small>" + nota + "</small></div>";
    const html = "<h2>" + T("app.paquetes_en_dos_idiomas") + "</h2><p>" + T("app.con_que_idioma_seguir", { idioma: nombre(App.contenido.idioma) }) + "</p>" +
      '<div class="elegir-idiomas">' + idiomas.map((id) => opcion(id, T("app.dejar_solo_un_idioma", { idioma: nombre(id) }), T("app.se_desactivan", { paquetes: esc(nombres(p.paquetesDeOtroIdioma(id))) }))).join("") +
      opcion("todos", T("app.seguir_con_los_dos_idiomas"), T("app.no_cambia_nada")) + "</div>" +
      "<p><small>" + T("app.sobre_dejar_un_idioma") + "</small></p>";
    let contestada = false;
    const elegir = (idioma) => {
      contestada = true;
      cerrarDialogo();
      const fuera = p.elegirIdioma(idioma);
      if (!fuera) { alert(T("app.no_se_cambio_el_idioma")); return; }
      if (!fuera.length) return;
      const apagados = nombres(fuera);   // antes de `reconstruir`: después ya no están en el contenido
      reconstruir();
      alert(T("app.la_partida_sigue_en_un_idioma", { idioma: nombre(idioma), paquetes: apagados }) + "\n\n" + T("app.se_guardo_una_copia_de_la_2"));
    };
    const mostrar = () => abrirDialogo(html, (cont) => {
      cont.querySelector("[data-cerrar-dialogo]").remove();
      cont.querySelectorAll("[data-idioma-partida]").forEach((b) => b.addEventListener("click", () => elegir(b.dataset.idiomaPartida)));
    });
    // Chrome deja frenar Esc una vez; si se aprieta de nuevo, cierra igual: entonces se vuelve a abrir.
    const enEscape = (ev) => ev.preventDefault();
    const alCerrar = () => { if (!contestada) { mostrar(); return; } d.removeEventListener("cancel", enEscape); d.removeEventListener("close", alCerrar); };
    d.addEventListener("cancel", enEscape);
    d.addEventListener("close", alCerrar);
    mostrar();
  }

  // ---- Copias automáticas (pedido del jugador, por si borra o rompe algo sin querer) ----
  // Solo de las partidas en la carpeta, si no se apagaron en esa partida (vienen prendidas): una al abrirla y otra cada
  // 30 minutos de juego, si cambió algo. Van a «_copias automáticas», en la carpeta; quedan las últimas 3 de cada tipo.
  const MINUTOS_COPIA_AUTO = 30;
  function copiasAutoActivas(p) {
    const c = N.almacen.carpeta();
    return !!(p && c && c.lista) && p.datos.copiasAutomaticas !== false && N.almacen.lugarDe(p.datos.id) === "carpeta";
  }
  function hacerCopiaAuto(p, tipo, texto) {
    N.almacen.copiaAuto(p.datos.id, tipo, texto).catch((e) => console.warn("No se pudo hacer la copia automática:", e));
  }
  // Cómo estaba guardada antes de abrirla (abrir la guarda de nuevo y puede convertirla al formato nuevo).
  function copiaAlAbrir(p) {
    if (!copiasAutoActivas(p)) return;
    const t = N.almacen.leer("narrador.partida." + p.datos.id);
    if (t) hacerCopiaAuto(p, "abrir", t);
  }
  function copiaDuranteSiToca() {
    const p = App.partida, c = App.copiaAuto;
    if (!c || !p || c.id !== p.datos.id || !copiasAutoActivas(p)) return;
    if (Date.now() - c.desde < MINUTOS_COPIA_AUTO * 60 * 1000 || p.datos.actualizada === c.actualizada) return;
    c.desde = Date.now(); c.actualizada = p.datos.actualizada;
    hacerCopiaAuto(p, "sesion", JSON.stringify(p.datos));
  }

  // Combina los paquetes de la partida y arma el motor.
  function reconstruir() {
    const lista = App.partida.datos.paquetes;
    // Mis tablas se repartió entre Exploración, Básico y PNJ (2026-12-10): la partida lo suelta, una sola vez (aunque quede
    // una versión propia guardada en el navegador, que el jugador puede volver a tildar), y se queda con Exploración.
    const retirados = App.partida.datos.paquetes_retirados || [];
    if (!retirados.includes("exploracion-variantes")) {
      const i = lista.indexOf("exploracion-variantes");
      if (i >= 0) {
        if (lista.includes("exploracion")) lista.splice(i, 1); else lista[i] = "exploracion";
        setTimeout(() => alert(T("app.mis_tablas_ya_no_existe_su")), 60);
      }
      App.partida.datos.paquetes_retirados = retirados.concat("exploracion-variantes");
      App.partida.guardar();
    }
    // Paquetes nuevos que piden sumarse a las partidas existentes (ej. «Exploración», cuando reemplazó tablas de terceros).
    const yaVistos = App.partida.datos.paquetes_sumados || [];
    const antes = yaVistos.length, sumados = N.paquetes.sumarNuevos(lista, yaVistos);
    if (yaVistos.length !== antes) { App.partida.datos.paquetes_sumados = yaVistos; App.partida.guardar(); }
    if (sumados.length) setTimeout(() => alert(T("app.se_activo_en_esta_partida_un", { sumados: sumados.map((id) => N.paquetes.disponibles.get(id).datos.nombre_corto || id).join(", ") })), 50);
    App.contenido = N.paquetes.combinar(App.partida.datos.paquetes);
    N.idioma.jugar(App.contenido.idioma);
    alinearTerrenosMapa();
    // Listas que un paquete juntó en otra (ej. Relojes y Conflictos → Marcadores de progreso): se pasan una vez, con copia.
    const abs = App.partida.absorberListas(App.contenido);
    if (abs.movidos) {
      App.partida.guardar();
      setTimeout(() => alert(T("app.esta_partida_se_paso_al_formato", { movidos: abs.movidos }) +
        "\n\n" +
        (abs.respaldo ? T("app.se_guardo_una_copia_de_la")
          : T("app.no_se_pudo_guardar_una_copia"))), 50);
    }
    // Valores de campo que un paquete reemplazó (ej. las 7 relaciones de antes → las 5 de ahora): se pasan una vez, con copia.
    const conv = App.partida.convertirValores(App.contenido);
    if (conv.cambiados) {
      App.partida.guardar();
      setTimeout(() => alert(T("app.esta_partida_se_paso_al_formato_2", { cambiados: conv.cambiados }) +
        "\n\n" +
        (conv.respaldo ? T("app.se_guardo_una_copia_de_la")
          : T("app.no_se_pudo_guardar_una_copia_2"))), 50);
    }
    // Campos que un campo «relaciones» juntó (ej. Relación con el PJ, Amigos / aliados y Enemigos → Relaciones): una vez, con copia.
    const rels = App.partida.convertirRelaciones(App.contenido);
    if (rels.cambiados) {
      App.partida.guardar();
      setTimeout(() => alert(T("app.esta_partida_se_paso_al_formato_3", { cambiados: rels.cambiados, textos: rels.textos.map((t) => N.idioma.comillas(t)).join(", ") }) +
        "\n\n" +
        (rels.respaldo ? T("app.se_guardo_una_copia_de_la")
          : T("app.no_se_pudo_guardar_una_copia_2"))), 50);
    }
    App.motor = new N.Motor(App.contenido, App.partida, { preguntar: preguntarAlJugador, contexto: pedirContexto, ubicar: ubicarDesdeMotor });
    App.interp = null;
    // Una pregunta en curso era del motor anterior: se descarta (su promesa queda sin resolver, así no anota nada en la partida nueva).
    App.pregunta = null;
    App.ocupado = false;
    $("#interpretacion").hidden = true;
    completarDesdeNotas();
    pintarTodo();
    rehacerMazmorras().catch((e) => console.warn("No se pudieron rehacer las mazmorras:", e));
  }

  // Campos con `desde_notas` (ej. el tipo de locación, que antes no existía): al abrir la partida, los que están vacíos se
  // completan con lo que dice el principio de las notas (ver N.paquetes.valorDesdeNotas). Solo llena lo vacío.
  function completarDesdeNotas() {
    const p = App.partida;
    let cambio = false;
    for (const [lista, def] of Object.entries(App.contenido.estado.listas || {})) {
      const ks = Object.keys(def.campos || {}).filter((k) => def.campos[k].desde_notas);
      if (!ks.length) continue;
      for (const el of p.lista(lista)) for (const k of ks) {
        const v = (el.campos || {})[k];
        if (v !== undefined && v !== null && v !== "") continue;
        const x = N.paquetes.valorDesdeNotas(def, k, el.notas);
        if (x) { el.campos = Object.assign({}, el.campos, { [k]: x }); cambio = true; }
      }
    }
    if (cambio) p.guardar();
  }

  // Mazmorras que el paquete pide rehacer en las partidas que ya existen (`generador.mazmorras.rehacer`: una marca, ej. la
  // fecha en que cambiaron sus tablas): una sola vez por partida y por marca, al abrirla, con copia de antes (ver
  // N.mazmorra.rehacer). Las partidas nuevas solo guardan la marca (no tienen mazmorras).
  async function rehacerMazmorras() {
    const p = App.partida, datos = p.datos;
    const hechas = datos.mazmorras_rehechas || [];
    const pendientes = Object.entries(App.contenido.estado.listas || {}).filter(([k, def]) => {
      const gm = def.mapa && def.mapa.generador && def.mapa.generador.mazmorras;
      return gm && gm.rehacer && !hechas.includes(k + ":" + gm.rehacer);
    });
    if (!pendientes.length || !N.mazmorra) return;
    datos.mazmorras_rehechas = hechas.concat(pendientes.map(([k, def]) => k + ":" + def.mapa.generador.mazmorras.rehacer));
    let n = 0, respaldo = null;
    for (const [lista, def] of pendientes) {
      const gm = def.mapa.generador.mazmorras;
      const hay = p.lista(lista).some((it) => Object.entries(gm.campos || {}).every(([ck, v]) => String(((it.campos || {})[ck]) ?? "") === String(v))) ||
        !!(datos.mazmorras && datos.mazmorras.mapas.length);
      if (!hay) continue;
      if (respaldo === null) respaldo = p.guardarRespaldo(true);   // reemplaza la de un cambio anterior (pedido del jugador)
      n += await N.mazmorra.rehacer(p, lista, def, {
        ejecutar: async (proc, entrada) => (await App.motor.ejecutar(proc, entrada)).resultado,
        dibujar: (nombre, id, lote, terreno, campos) => dibujarEntradaMazmorra(gm.entrada, nombre, id, lote, terreno, campos),
        nuevoId: U.nuevoId,
      });
    }
    p.guardar();
    if (!n || App.partida !== p) return;
    pintarTodo();
    alert(T("app.las_mazmorras_de_esta_partida_se", { n }) +
      "\n\n" +
      (respaldo ? T("app.se_guardo_una_copia_de_la_2")
        : T("app.no_se_pudo_guardar_una_copia_2")));
  }

  // ---------- Pintado ----------

  function pintarTodo() {
    $("#titulo-partida").textContent = App.partida.datos.nombre;
    document.title = T("app.the_adventure_table", { nombre: App.partida.datos.nombre });
    pintarDiario();
    pintarPanel();
    pintarAtajos();
    pintarFichas();
    pintarInterpretacion();
    pintarAyudaEntrada();
    refrescarLateral();   // con otros paquetes, la ficha abierta puede cambiar (o ya no existir)
  }

  function resaltarMenciones(texto) {
    // Las menciones de elementos que existen en su lista son enlaces que abren la ficha (igual que en las notas de Contexto).
    if (App.contenido && App.partida) return htmlNota(texto).replace(/<br>/g, "\n");
    return esc(texto).replace(/(^|[^\p{L}\p{N}])([@#!%][\p{L}\p{N}_'-]+)/gu, '$1<span class="mencion">$2</span>');
  }

  // Una línea de tirada del diario (pedido del jugador): el nombre de la tabla al principio («Tipo de evento · d12: 9 → …»)
  // es un enlace que abre esa tabla en la ventana Tablas. La línea guarda el id de la tabla (`tabla`); en las tiradas
  // viejas, que no lo tienen, se busca una tabla activa con ese nombre (el más largo que encaje). Si la tabla ya no está, texto común.
  function tablaDeLinea(l) {
    const tablas = App.contenido.tablas || {};
    const texto = String(l.texto || "");
    const sigue = (n) => texto.startsWith(n) && (texto.length === n.length || /^ [·(]/.test(texto.slice(n.length)));
    let t = l.tabla && tablas[l.tabla];
    if (t && !sigue(t.nombre)) t = null;
    if (!t && !l.tabla && l.tipo === "mecanico") {
      for (const x of Object.values(tablas)) if (x.nombre && sigue(x.nombre) && (!t || x.nombre.length > t.nombre.length)) t = x;
    }
    return t || null;
  }
  const enlaceTabla = (t) => '<button type="button" class="enlace enlace-tabla" data-abrir-tabla="' + esc(t.id) + '" title="' + T("app.ver_la_tabla", { nombre: esc(t.nombre) }) + '">' + esc(t.nombre) + "</button>";
  function lineaConTabla(l) {
    const t = tablaDeLinea(l), texto = String(l.texto || "");
    return t ? enlaceTabla(t) + enlazarNombres(texto.slice(t.nombre.length)) : enlazarNombres(texto);
  }
  // Para el pie de un cuadro de las fichas y de la nota de la escena (pedido del jugador): las tablas en las que se tiró
  // en ese mensaje del diario, como enlaces que las abren (el cuadro es para corregir texto: adentro no puede haber enlaces).
  // «» si el mensaje no es una tirada o no tiene tablas activas.
  function tablasDeMensaje(id) {
    const e = id && App.partida.datos.diario.find((x) => x.id === id);
    if (!e || e.tipo !== "jugada") return "";
    const vistas = new Map();
    for (const l of e.lineas || []) { if (l.tipo !== "mecanico") continue; const t = tablaDeLinea(l); if (t && !vistas.has(t.id)) vistas.set(t.id, t); }
    if (!vistas.size) return "";
    return (vistas.size === 1 ? "tabla " : "tablas ") + Array.from(vistas.values()).map(enlaceTabla).join(", ") + " · ";
  }

  // Lo que escribe el sistema (resultados de tiradas): los nombres de elementos que existen en alguna lista (ej. un hilo
  // «AlgúnLugarDesconocido») pasan a ser enlaces que abren su ficha. Se busca el nombre tal cual, completo y con las mismas mayúsculas.
  function enlazarNombres(texto) {
    texto = String(texto || "");
    if (!App.partida || !texto) return esc(texto);
    const hallados = [];
    for (const k of Object.keys(App.contenido.estado.listas)) {
      for (const it of App.partida.lista(k)) {
        const n = String(it.nombre || "");
        if (n.length < 3) continue;
        let desde = texto.indexOf(n);
        while (desde !== -1) {
          const hasta = desde + n.length;
          if (!/[\p{L}\p{N}]/u.test(texto.charAt(desde - 1) + "") && !/[\p{L}\p{N}]/u.test(texto.charAt(hasta) + "")) hallados.push({ desde, hasta, k, id: it.id });
          desde = texto.indexOf(n, hasta);
        }
      }
    }
    // Los más largos primero; si dos se pisan, gana el más largo.
    hallados.sort((a, b) => (b.hasta - b.desde) - (a.hasta - a.desde) || a.desde - b.desde);
    const usados = [];
    for (const m of hallados) if (!usados.some((u) => m.desde < u.hasta && u.desde < m.hasta)) usados.push(m);
    usados.sort((a, b) => a.desde - b.desde);
    let h = "", ult = 0;
    for (const m of usados) {
      h += esc(texto.slice(ult, m.desde)) + '<a href="#" class="mencion etiqueta" data-ver-etiqueta="' + esc(m.k) + '" data-id="' + esc(m.id) + '" title="' + T("app.abrir_la_ficha") + '">' + esc(texto.slice(m.desde, m.hasta)) + "</a>";
      ult = m.hasta;
    }
    return h + esc(texto.slice(ult));
  }

  // La interpretación de una tirada, como etiqueta editable: al cambiarla se vuelve a tirar.
  function pintarEtiqueta(e) {
    const it = e.interp;
    if (e.descartada) return '<div class="interpretado">' + T("app.descartada", { interpretacion: esc(e.interpretacion || "") }) + "</div>";
    // Tirada lanzada con un atajo: el tipo de tirada no se cambia. Primero se elige lo que falta (y se aprieta «Tirar»);
    // una vez tirada, todo queda como texto y solo se puede volver a tirar con los mismos datos.
    if (it.desdeAtajo) {
      const actual = intencionDe(it.intencion);
      const titulo = it.soloGrupo || (actual && (actual.texto || actual.id)) || it.intencion;
      const previa = e.previa ? ' <span class="aprendido">' + esc(e.interpretacion || "") + "</span>" : "";
      if (!it.pendiente) return '<div class="interpretado etiqueta-editable"><span>' + esc(resumenInterpretacion(it, titulo)) + "</span>" + previa + "</div>";
      const selectores = selectoresDe(actual);
      let h = '<div class="interpretado etiqueta-editable" data-pendiente="' + esc(e.id) + '"><span>' + esc(titulo) + "</span>";
      for (const [k, def] of selectores) {
        const v = it.parametros[k];
        let ops = opcionesParametro(def, v);
        if (it.soloGrupo && def.catalogo) ops = ops.filter((o) => o.grupo === it.soloGrupo).map((o) => ({ id: o.id, texto: o.texto }));
        h += '<select data-pend="' + esc(e.id) + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + opcionVacia(def, v) +
          opcionesHtml(ops, v, sinTabla) + "</select>";
      }
      if (!tiraAlElegir(selectores)) h += '<button type="button" class="primario" data-tirar="' + esc(e.id) + '">' + T("app.tirar") + "</button>";
      return h + "</div>";
    }
    const actual = intencionDe(it.intencion);
    let h = '<div class="interpretado etiqueta-editable"><select data-reinterp="' + esc(e.id) + '" data-campo="intencion" title="' + T("app.que_entendi_cambialo_para_volver_a") + '">' +
      opcionesIntencion(it.intencion, grupoActual(it)) + "</select>";
    for (const [k, def] of Object.entries((actual && actual.parametros) || {})) {
      const v = it.parametros[k];
      const ops0 = opcionesParametro(def, v);
      if (!ops0) continue;
      const ops = filtrarPorGrupo(ops0, def, grupoActual(it));
      h += '<select data-reinterp="' + esc(e.id) + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + opcionVacia(def, v) +
        opcionesHtml(ops, v, sinTabla) + "</select>";
    }
    if (it.aprendido) h += '<span class="aprendido" title="' + T("app.interpretado_segun_una_correccion_tuya") + '">' + T("app.aprendido") + "</span>";
    if (e.previa) h += '<span class="aprendido">' + esc(e.interpretacion || "") + "</span>";
    h += pintarAprendizaje(e);
    return h + "</div>";
  }

  // «Tirar de nuevo», en naranja (antes iba chico en la etiqueta de arriba y no se veía). Va al lado de los botones de
  // la última sugerencia que espera respuesta (ej. «Anotar ×», «Marcar ×»), para no ocupar otro renglón; sin ninguna, en
  // un renglón propio al pie. Con `previa` (se ofreció la respuesta ya dada) tira por primera vez; si no, repite con los
  // mismos datos. No va en lo descartado, en una tirada de atajo que todavía espera datos ni en las intenciones no repetibles.
  function botonTirarDeNuevo(e) {
    const it = e.interp;
    if (!it || e.descartada || e.revelado || (it.desdeAtajo && it.pendiente)) return "";
    if (e.previa) return '<button type="button" class="primario tirar-de-nuevo" data-retirar="' + esc(e.id) + '">' + T("app.tirar_de_nuevo") + "</button>";
    const actual = intencionDe(it.intencion);
    if (actual && actual.repetible === false) return "";
    // Una tirada que dibujó en el plano de una mazmorra se rehace en su lugar (ver el clic en `data-reroll`); si después se
    // colocó otra cosa en ese plano, ya no se puede sacar lo suyo sin romper lo de después: no se ofrece.
    if (e.mazmorra && N.mazmorra && !N.mazmorra.deshacible(App.partida.datos, e.mazmorra)) return "";
    // Si la tirada mantiene una parte (`conservar_al_repetir`), el paquete puede decir qué hace el botón (ej. «Tirar otros datos del lugar»).
    const c = Object.values(e.conservados || {}).find((x) => x && x.boton);
    return '<button type="button" class="primario tirar-de-nuevo" data-reroll="' + esc(e.id) + '" title="' + esc(c ? c.ayuda || c.boton : T("app.tirar_de_nuevo_con_los_mismos")) + '">' + esc(c ? c.boton : T("app.tirar_de_nuevo")) + "</button>";
  }

  function sugerenciasYTirarDeNuevo(e) {
    const sug = pintarSugerencias(e), b = botonTirarDeNuevo(e);
    if (!b) return sug;
    const i = sug.lastIndexOf("</form>");
    if (i >= 0 && i === sug.length - 7) return sug.slice(0, i) + b + sug.slice(i);
    return sug + '<div class="botones-resultado">' + b + "</div>";
  }

  // Campos editables de una lista. Tres clases:
  //  - con `valores`: se elige de una lista fija (ej. la relación de un PNJ);
  //  - `tipo: "texto"`: un texto corto (ej. el código de una casilla);
  //  - `tipo: "lista"` + `lista`: se elige un elemento de otra lista (o de la misma: «dentro de»). Se guarda su id.
  //  - `tipo: "barra"`: un número de 0 al máximo (ej. el avance de un hilo); en el panel se ve como una barra con − y +.
  // El orden lo da `orden` de la lista (ids de campos); los que no figuran van después, en su orden de siempre.
  function camposElegibles(lista) {
    const def = App.contenido.estado.listas[lista];
    const res = Object.entries((def && def.campos) || {}).filter(([, d]) => d.tipo === "texto" || (d.tipo === "lista" && d.lista) || ((d.tipo === "varios" || d.tipo === "relaciones") && Array.isArray(d.listas) && d.listas.length) || d.tipo === "barra" || (Array.isArray(d.valores) && d.valores.length));
    const orden = (def && Array.isArray(def.orden)) ? def.orden : [];
    if (!orden.length) return res;
    const pos = (k) => { const i = orden.indexOf(k); return i < 0 ? orden.length : i; };
    return res.map((e, i) => ({ e, i })).sort((a, b) => pos(a.e[0]) - pos(b.e[0]) || a.i - b.i).map((x) => x.e);
  }

  // Los campos «varios» (tildar varios elementos de otras listas) y «relaciones» (un nivel con cada uno) solo se editan
  // en la ficha y al agregar; en el panel y las sugerencias se dejan afuera (ahí van los de elegir uno).
  function camposSimples(lista) {
    return camposElegibles(lista).filter(([, d]) => d.tipo !== "varios" && d.tipo !== "relaciones" && d.tipo !== "barra");
  }

  // Nivel de un campo «relaciones» con un elemento (el guardado o, si no hay, el `defecto` del campo) y su texto.
  function nivelRelacion(cd, valor, id) {
    const rel = U.esObjeto(valor) ? valor : {};
    return rel[id] !== undefined && rel[id] !== null && rel[id] !== "" ? String(rel[id]) : String(cd.defecto || "");
  }
  function textoNivel(cd, nivel) {
    const n = (cd.niveles || []).find((x) => x.id === nivel);
    return n ? n.texto : nivel;
  }

  // En el panel, un campo «relaciones» con `panel_con` (ej. la relación de un PNJ con los PJs): con un solo elemento en esa
  // lista, un desplegable al lado del nombre; con varios, una línea debajo («%Ana: Aliado · %Beto: Neutral»).
  function relacionPanel(lista, it, ck, cd) {
    const con = cd.panel_con;
    const otros = App.partida.activos(con).filter((x) => !(con === lista && x.id === it.id));
    if (!otros.length) return { sel: "", linea: "" };
    const valor = (it.campos || {})[ck];
    if (otros.length === 1) {
      const o = otros[0], v = nivelRelacion(cd, valor, o.id);
      const t = T("app.con", { texto: (cd.texto || ck), nombreVisible: nombreVisible(con, o) });
      return { linea: "", sel: '<select class="campo" data-rel-lista="' + esc(lista) + '" data-id="' + esc(it.id) + '" data-campo="' + esc(ck) + '" data-con="' + esc(o.id) + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' +
        (cd.niveles || []).map((n) => '<option value="' + esc(n.id) + '"' + (n.id === v ? " selected" : "") + ">" + esc(n.texto) + "</option>").join("") + "</select>" };
    }
    const marca = (App.contenido.estado.listas[con] || {}).mencion || "";
    const partes = otros.map((o) => marca + nombreVisible(con, o) + ": " + textoNivel(cd, nivelRelacion(cd, valor, o.id)));
    return { sel: "", linea: '<span class="notas rel" title="' + esc((cd.texto || ck) + ": " + partes.join(" · ")) + '">' + esc(partes.join(" · ")) + "</span>" };
  }

  // Elementos de las listas de un campo «varios» que están elegidos, como [{lista, el}] (ignora los que ya no existen).
  function elegidosVarios(cd, valor) {
    const ids = Array.isArray(valor) ? valor.map(String) : [];
    const res = [];
    for (const l of cd.listas || []) for (const el of App.partida.lista(l)) if (ids.indexOf(el.id) >= 0) res.push({ lista: l, el });
    return res;
  }

  // Campos que dependen de otros (ej. «Tipo de lugar» decide qué se pide; «Tamaño» solo si el rasgo principal es un asentamiento).
  // En la lista: `mostrar: { campo: {campo, valores} | [ …todas tienen que cumplirse ] }` e `inferir: { campo: [{campo, valor}] }`
  // (si el campo está vacío, se deduce de otro que ya tiene dato: así los elementos viejos, sin tipo, se ven bien).
  function valorEfectivo(lista, campos, k) {
    return N.paquetes.valorCampo(App.contenido.estado.listas[lista], campos, k);
  }

  // El elemento con sus campos como los muestra la ficha: lo que falta toma lo que se deduce (`inferir`) o el `defecto`
  // (ej. una casilla generada sin «Tipo» vale «casilla» porque tiene código). Lo usan las condiciones `si` de los botones.
  function conCamposEfectivos(lista, el) {
    const def = App.contenido.estado.listas[lista];
    const campos = Object.assign({}, el.campos || {});
    for (const k of Object.keys((def && def.campos) || {})) campos[k] = valorEfectivo(lista, el.campos, k);
    for (const [k, v] of Object.entries(el.campos || {})) if (v !== undefined && v !== null && v !== "") campos[k] = v;
    return Object.assign({}, el, { campos });
  }

  function campoVisible(lista, k, campos) {
    const def = App.contenido.estado.listas[lista];
    const m = def && def.mostrar && def.mostrar[k];
    if (!m) return true;
    // Todas las condiciones tienen que cumplirse; una `{ "alguna": [ … ] }` se cumple con cualquiera de las de adentro.
    const cumple = (c) => c && Array.isArray(c.alguna) ? c.alguna.some(cumple) : (((c || {}).valores) || []).map(String).indexOf(valorEfectivo(lista, campos, (c || {}).campo)) >= 0;
    return [].concat(m).every(cumple);
  }

  // Atributos para los controles de un formulario: dicen de qué lista y campo son y nacen ocultos si todavía no corresponden.
  function mostrarAttr(lista, k, campos) {
    const def = App.contenido.estado.listas[lista];
    const inf = !!(def && def.inferir && def.inferir[k]);
    if (!def || ((!def.mostrar || !def.mostrar[k]) && !inf)) return "";
    // Un campo con `inferir` lleva `data-inferir`: mientras no se lo toque (y no tenga dato propio), sigue a los otros
    // (ej. el largo de un marcador cambia al elegir otro subtipo).
    const v = (campos || {})[k], propio = v !== undefined && v !== null && v !== "";
    return 'data-lk="' + esc(lista) + '" data-ck="' + esc(k) + '"' + (inf ? ' data-inferir="1"' + (propio ? ' data-tocado="1"' : "") : "") + (campoVisible(lista, k, campos) ? "" : " hidden") + " ";
  }

  // Al cambiar un campo en un formulario, muestra u oculta los que dependen de él (los valores de los ocultos no se pierden),
  // y los campos con `inferir` que todavía no se tocaron toman lo que se deduce de los demás.
  function aplicarMostrar(form) {
    const porLista = new Map();
    form.querySelectorAll("[data-lk]").forEach((c) => {
      const l = c.dataset.lk;
      if (!porLista.has(l)) porLista.set(l, leerCampos(form, l));
      const vis = campoVisible(l, c.dataset.ck, porLista.get(l));
      c.hidden = !vis;
      const lb = c.closest("label");
      if (lb) lb.hidden = !vis;
      if (c.dataset.inferir && !c.dataset.tocado && (c.tagName === "SELECT" || c.tagName === "INPUT")) {
        const sin = Object.assign({}, porLista.get(l), { [c.dataset.ck]: "" });
        const v = valorEfectivo(l, sin, c.dataset.ck);
        if (c.tagName === "INPUT" || Array.prototype.some.call(c.options, (o) => o.value === v)) c.value = v;
      }
    });
  }

  // Debajo del selector de un campo cuyos valores tienen `descripcion` (ej. el subtipo de un marcador): un desplegable
  // «? Qué hace cada uno» con el texto y la descripción de cada valor (como el de los botones de la ficha).
  function queHaceValores(d) {
    const vals = (d.valores || []).filter((v) => U.esObjeto(v) && v.descripcion);
    if (!vals.length) return "";
    return '<details class="que-hace"' + (App.queHaceAbierto ? " open" : "") + "><summary>" + T("app.que_hace_cada_uno") + "</summary><ul>" +
      vals.map((v) => "<li><b>" + esc(v.texto || v.id) + ":</b> " + esc(v.descripcion) + "</li>").join("") + "</ul></details>";
  }

  // Nombre con lo que el paquete pide mostrar antes (campos con `antes_del_nombre`, ej. el código «1307 · Greenhaven»).
  function nombreVisible(lista, it) {
    const def = App.contenido.estado.listas[lista];
    const antes = Object.entries((def && def.campos) || {}).filter(([, d]) => d.antes_del_nombre).map(([k]) => String((it.campos || {})[k] || "").trim()).filter(Boolean);
    return (antes.length ? antes.join(" ") + " · " : "") + it.nombre;
  }

  // Campo de la lista que apunta a la misma lista (ej. «dentro de»): arma el árbol.
  function campoPadre(lista) {
    const e = camposElegibles(lista).find(([, d]) => d.tipo === "lista" && d.lista === lista);
    return e ? e[0] : null;
  }

  // El elemento y todo lo que está adentro suyo (para no ofrecerlos como su propio «dentro de»).
  function conDescendientes(lista, id) {
    const ck = campoPadre(lista), res = new Set([id]);
    if (!ck) return res;
    let crecio = true;
    while (crecio) {
      crecio = false;
      for (const it of App.partida.lista(lista)) if (!res.has(it.id) && res.has((it.campos || {})[ck])) { res.add(it.id); crecio = true; }
    }
    return res;
  }

  // Con nombreSiVacio, la opción "sin dato" muestra el nombre del campo (así se sabe qué es cada selector).
  // `propio` ({lista, id}) evita que un elemento se ofrezca como su propio padre.
  // Con `perezoso`, un campo que apunta a otra lista trae solo la opción elegida; las demás se cargan al tocarlo
  // (con cientos de lugares, un desplegable lleno por cada uno haría lento el panel).
  function selectCampo(k, d, valor, atributos, nombreSiVacio, propio, perezoso) {
    const nombre = esc(d.texto || k);
    if (d.tipo === "relaciones") {
      // Un cuadro: una fila por elemento de las listas del campo y una columna por nivel (ej. Aliado … Enemigo); una sola
      // marca por fila. Sin dato, la fila marca el `defecto`. Los tachados solo aparecen si tienen otro nivel.
      const niveles = d.niveles || [], def0 = String(d.defecto || "");
      let filas = "";
      for (const l of d.listas || []) {
        const ldef = App.contenido.estado.listas[l] || {};
        for (const it of App.partida.lista(l)) {
          const v = nivelRelacion(d, valor, it.id);
          if ((propio && propio.lista === l && propio.id === it.id) || (it.cerrado && v === def0)) continue;
          const quien = nombreVisible(l, it);
          filas += "<tr" + (it.cerrado ? ' class="cerrado" title="' + T("app.tachado") + '"' : "") + '><th scope="row">' + (ldef.mencion ? '<span class="marca">' + esc(ldef.mencion) + "</span>" : "") + esc(quien) + "</th>" +
            niveles.map((n) => '<td><input type="radio" name="campo-' + esc(k) + "-" + esc(it.id) + '" data-rel="' + esc(k) + '" data-id="' + esc(it.id) + '" value="' + esc(n.id) + '"' +
              (n.id === v ? " checked" : "") + ' title="' + esc(quien + ": " + n.texto) + '" aria-label="' + esc(quien + ": " + n.texto) + '"></td>').join("") + "</tr>";
        }
      }
      return '<fieldset class="varios relaciones"><legend>' + nombre + "</legend>" + (filas
        ? '<table class="tabla-rel"><thead><tr><th></th>' + niveles.map((n) => '<th scope="col">' + esc(n.texto) + "</th>").join("") + "</tr></thead><tbody>" + filas + "</tbody></table>"
        : '<span class="vacio">' + T("app.todavia_no_hay_con_quien") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "varios") {
      const elegidos = Array.isArray(valor) ? valor.map(String) : [];
      let ops = "";
      for (const l of d.listas || []) {
        const ldef = App.contenido.estado.listas[l] || {};
        for (const it of App.partida.lista(l)) {
          if ((propio && propio.lista === l && propio.id === it.id) || (it.cerrado && elegidos.indexOf(it.id) < 0)) continue;
          ops += '<label class="varios-op' + (it.cerrado ? ' cerrado" title="' + T("app.tachado") : "") + '"><input type="checkbox" name="campo-' + esc(k) + '" value="' + esc(it.id) + '"' + (elegidos.indexOf(it.id) >= 0 ? " checked" : "") + "> " +
            (ldef.mencion ? '<span class="marca">' + esc(ldef.mencion) + "</span>" : "") + esc(nombreVisible(l, it)) + "</label>";
        }
      }
      return '<fieldset class="varios"><legend>' + nombre + "</legend>" + (ops || '<span class="vacio">' + T("app.todavia_no_hay_a_quien_elegir") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "barra") {
      // En la ficha y al agregar: un número (en el panel, la barra con − y +; ver barraHtml).
      return '<input type="number" min="0" max="100" step="1" name="campo-' + esc(k) + '" ' + (atributos || "") + ' value="' + esc(valor === undefined || valor === null || valor === "" ? "0" : valor) + '" title="' + nombre + '" aria-label="' + nombre + '">';
    }
    if (d.tipo === "texto") {
      return '<input type="text" name="campo-' + esc(k) + '" ' + (atributos || "") + ' value="' + esc(valor === undefined || valor === null ? "" : valor) + '" placeholder="' + nombre + '" title="' + nombre + '" aria-label="' + nombre + '">';
    }
    if (d.tipo === "lista") {
      const v = valor !== undefined && valor !== null ? String(valor) : "";
      const fuera = propio && propio.lista === d.lista ? conDescendientes(d.lista, propio.id) : new Set();
      const ops = App.partida.lista(d.lista).filter((it) => !fuera.has(it.id) && (!it.cerrado || it.id === v) && (!perezoso || it.id === v));
      return '<select name="campo-' + esc(k) + '" ' + (atributos || "") + (perezoso ? ' data-perezoso="1"' : "") + ' title="' + nombre + '" aria-label="' + nombre + '">' +
        '<option value="">' + (nombreSiVacio ? nombre + "…" : T("app.sin_dato")) + "</option>" +
        ops.map((it) => '<option value="' + esc(it.id) + '"' + (it.id === v ? " selected" : "") + ">" + esc(nombreVisible(d.lista, it)) + (it.cerrado ? " " + T("app.tachado_2") : "") + "</option>").join("") + "</select>";
    }
    const v = valor !== undefined && valor !== null && valor !== "" ? String(valor) : d.defecto;
    // `libre`: además de los valores, «Otro (a mano)…» deja escribir uno (`"libre": "numero"`: solo números mayores que 0).
    // En los formularios el valor escrito va en un cuadro al lado; en el panel (sin lugar para el cuadro), se pide con un cartel.
    const libre = !!d.libre, propioV = libre && v !== undefined && v !== null && v !== "" && !d.valores.some((o) => o.id === v);
    const enPanel = /data-campo-lista/.test(atributos || "");
    let sel = '<select name="campo-' + esc(k) + '" ' + (atributos || "") + (libre ? ' data-libre="' + esc(String(d.libre)) + '" data-antes="' + esc(v || "") + '"' : "") + ' title="' + nombre + '" aria-label="' + nombre + '">' +
      d.valores.map((o) => '<option value="' + esc(o.id) + '"' + (o.id === v ? " selected" : "") + ">" +
        esc(nombreSiVacio && o.id === "" ? (d.texto || k) + "…" : o.texto) + "</option>").join("") +
      (propioV && enPanel ? '<option value="' + esc(v) + '" selected>' + esc(v) + "</option>" : "") +
      (libre ? '<option value="__otro__"' + (propioV && !enPanel ? " selected" : "") + ">" + T("app.otro_a_mano") + "</option>" : "") + "</select>";
    if (libre && !enPanel) {
      sel += '<input class="campo-libre-num" name="campo-' + esc(k) + '-libre" ' + (d.libre === "numero" ? 'type="number" min="1" step="1"' + (Number(d.max) > 0 ? ' max="' + Number(d.max) + '"' : "") : 'type="text"') +
        ' value="' + esc(propioV ? v : "") + '" aria-label="' + esc(T("app.a_mano", { texto: (d.texto || k) })) + '" placeholder="' + T("app.escribi") + '"' + (propioV ? "" : " hidden") + ">";
    }
    return sel;
  }

  // Valor escrito a mano en un campo `libre`: con "numero", un entero mayor que 0 (si no, null).
  function valorLibre(d, texto) {
    const t = String(texto === undefined || texto === null ? "" : texto).trim();
    if (!t) return null;
    if (d.libre === "numero") { const n = Math.round(Number(t.replace(",", "."))); return n > 0 ? String(Number(d.max) > 0 ? Math.min(n, Number(d.max)) : n) : null; }
    return t;
  }

  // Campo «barra» en el panel: casilleros llenos y vacíos, con − y + (ver N.barra en js/motor.js).
  function barraHtml(lista, it, ck, cd) {
    const b = N.barra(App.contenido, lista, it, ck);
    const rotulo = N.rotuloBarra(App.contenido, lista, it, ck);
    const nombre = rotulo || cd.texto || ck;
    const datos = ' data-barra="' + esc(lista) + '" data-id="' + esc(it.id) + '" data-campo="' + esc(ck) + '"';
    // Hasta 30 casilleros se dibujan uno por uno (estirados para llenar la fila); con más, una barra continua que se llena.
    let segs = "", continua = b.max > 30;
    if (continua) segs = '<i class="lleno" style="width:' + (Math.round((b.valor / b.max) * 1000) / 10) + '%"></i>';
    else for (let i = 1; i <= b.max; i++) segs += '<i class="' + (i <= b.valor ? "lleno" : "") + '"></i>';
    // `color` en el campo: el de los casilleros llenos de esa barra (ej. el lado en contra de un reloj enfrentado).
    const color = /^#[0-9a-f]{3,8}$/i.test(String(cd.color || "")) ? ' style="--sec:' + cd.color + '"' : "";
    return '<span class="barra' + (b.valor >= b.max ? " completa" : "") + '"' + color + ' title="' + esc(T("app.de", { nombre, valor: b.valor, max: b.max }) + (cd.descripcion ? " — " + cd.descripcion : "")) + '">' +
      (rotulo ? '<span class="rotulo">' + esc(rotulo) + "</span>" : "") +
      '<button type="button"' + datos + ' data-delta="-1" aria-label="' + esc(T("app.bajar", { nombre })) + '"' + (b.valor <= 0 ? " disabled" : "") + ">−</button>" +
      '<span class="segs' + (continua ? " continua" : "") + '">' + segs + "</span>" +
      '<span class="num">' + b.valor + "/" + b.max + "</span>" +
      '<button type="button"' + datos + ' data-delta="1" aria-label="' + esc(T("app.subir", { nombre })) + '"' + (b.valor >= b.max ? " disabled" : "") + ">+</button></span>";
  }

  // − / + de una barra del panel. Si se llena y el campo declara `al_llenarse`, corre ese procedimiento (deja su mensaje en el diario).
  // Con `al_mover` en el campo ({ procedimiento, entrada }), no lo mueve acá: corre ese procedimiento (que lo mueve con `avanzar`)
  // con `entrada.lista`, `entrada.id`, `entrada.campo` y `entrada.cuanto` (+1 o −1), más lo que diga su `entrada`.
  function moverBarra(lista, id, ck, delta) {
    if (App.ocupado) return;
    const el = App.partida.lista(lista).find((x) => x.id === id);
    const cd = el && ((App.contenido.estado.listas[lista] || {}).campos || {})[ck];
    if (!cd) return;
    const b = N.barra(App.contenido, lista, el, ck);
    const ahora = Math.max(0, Math.min(b.max, b.valor + delta));
    if (ahora === b.valor) return;
    const am = cd.al_mover && App.contenido.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
    if (am) {
      const nombre = N.rotuloBarra(App.contenido, lista, el, ck) || cd.texto || ck;
      correr(am.procedimiento, Object.assign({ texto: "" }, am.entrada || {}, { lista, id, campo: ck, cuanto: delta }), { texto: "", interpretacion: nombre + (delta > 0 ? " +1" : " −1") });
      return;
    }
    App.partida.editar(lista, id, { campos: Object.assign({}, el.campos, { [ck]: ahora }) });
    if (ahora >= b.max && cd.al_llenarse && App.contenido.procedimientos[cd.al_llenarse]) {
      correr(cd.al_llenarse, { texto: "", lista, id, nombre: el.nombre, campo: ck, antes: b.valor, ahora, max: b.max }, { texto: "", interpretacion: "" });
    }
  }

  function leerCampos(form, lista) {
    const campos = {};
    for (const [k, d] of camposElegibles(lista)) {
      if (d.tipo === "relaciones") {
        // Solo se guarda lo que no es el nivel por defecto: { id → nivel }.
        const rs = form.querySelectorAll('input[data-rel="' + k + '"]');
        if (!rs.length) continue;
        const rel = {};
        Array.prototype.forEach.call(rs, (r) => { if (r.checked && r.value !== String(d.defecto || "")) rel[r.dataset.id] = r.value; });
        campos[k] = rel;
        continue;
      }
      if (d.tipo === "varios") {
        const cs = form.querySelectorAll('input[name="campo-' + k + '"]');
        if (cs.length) campos[k] = Array.prototype.filter.call(cs, (c) => c.checked).map((c) => c.value);
        continue;
      }
      const c = form.elements["campo-" + k];
      if (c && c.value === "__otro__") {
        // «Otro (a mano)…»: el valor sale del cuadro de al lado; si quedó vacío o no vale, el campo queda sin dato (vale el defecto).
        const v = valorLibre(d, (form.elements["campo-" + k + "-libre"] || {}).value);
        campos[k] = v === null ? "" : v;
      } else if (c) campos[k] = d.tipo === "barra" ? Math.max(0, Math.round(Number(c.value) || 0)) : c.value;
    }
    return campos;
  }

  function pintarSugerencias(e) {
    let h = "";
    (e.sugerencias || []).forEach((s, i) => {
      const def = App.contenido.estado.listas[s.lista];
      const lista = esc(def ? def.texto : s.lista);
      if (s.tipo === "marcar") {
        if (s.estado === "anotada") h += '<div class="sugerencia hecha">' + T("app.simbolos_agregados") + " " + esc(s.marcas.map((m) => m.marca + m.nombre).join(", ")) + "</div>";
        else if (!s.estado) {
          h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.marcar_en_el_texto", { marcas: esc(s.marcas.map((m) => m.marca + m.nombre).join(", ")) }) + " " +
            '<button class="primario">' + T("app.marcar") + '</button><button type="button" data-descartar-sugerencia title="' + T("app.no_marcar") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "mover") {
        // «¿Mover !Hilo con esta nota?» con −1 / +1 por cada barra que se ve en el panel (un conflicto: Ganar y Perder).
        const it = App.partida.lista(s.lista).find((x) => x.id === s.id);
        const ficha = it ? ' <button type="button" data-editar="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.abrir_ficha") + "</button>" : "";
        const conEsta = e.tipo === "jugada" ? T("app.con_esta_tirada") : T("app.con_esta_nota");
        if (s.estado === "anotada") h += '<div class="sugerencia hecha">✓ ' + esc(it ? nombreVisible(s.lista, it) : s.nombre) + ": " + esc(s.hecho || "") + ", " + conEsta + ficha + "</div>";
        else if (!s.estado && it && !it.cerrado && def) {
          const barras = Object.entries(def.campos || {}).filter(([ck, cd]) => cd.tipo === "barra" && cd.al_mover && cd.panel !== false && campoVisible(s.lista, ck, it.campos));
          if (!barras.length) return;
          const mando = (ck, delta, nombre, no) => '<button type="button" data-mover-sug data-mover-campo="' + esc(ck) + '" data-delta="' + delta + '" aria-label="' + esc((delta > 0 ? T("app.subir_2") + " " : T("app.bajar_2") + " ") + nombre) + '"' + (no ? " disabled" : "") + ">" + (delta > 0 ? "+1" : "−1") + "</button>";
          h += '<form class="sugerencia sug-mover" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.mover", { x: esc((def.mencion || "") + nombreVisible(s.lista, it)), conEsta }) + " " +
            barras.map(([ck, cd]) => {
              const b = N.barra(App.contenido, s.lista, it, ck), nombre = N.rotuloBarra(App.contenido, s.lista, it, ck) || cd.texto || ck;
              return '<span class="mover-barra" title="' + esc(T("app.de", { nombre, valor: b.valor, max: b.max })) + '">' + esc(nombre) + " <small>" + b.valor + "/" + b.max + "</small> " + mando(ck, -1, nombre, b.valor <= 0) + mando(ck, 1, nombre, b.valor >= b.max) + "</span>";
            }).join(" ") +
            '<button type="button" data-descartar-sugerencia title="' + T("app.no_mover") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "registro") {
        if (s.estado === "anotada") h += '<div class="sugerencia hecha">' + T("app.agregado_al_registro_de", { nombre: esc(s.nombre) }) + "</div>";
        else if (!s.estado && def && def.registro) {
          const origenes = (def.registro.origenes || []).map((o) => (typeof o === "string" ? { id: o, texto: o } : o));
          h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.agregar_al_registro_de", { nombre: esc(s.nombre) }) + " " +
            '<input name="texto" class="con-menciones" value="' + esc(s.texto) + '" aria-label="' + T("app.texto_del_registro") + '">' +
            (origenes.length ? '<select name="origen" aria-label="' + T("app.de_donde_salio") + '">' + origenes.map((o) => '<option value="' + esc(o.id) + '"' + (o.id === "nota" ? " selected" : "") + ">" + esc(o.texto) + "</option>").join("") + "</select>" : "") +
            '<button class="primario">' + T("app.agregar") + '</button><button type="button" data-descartar-sugerencia title="' + T("app.no_agregar") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "nombre") {
        if (s.estado === "anotada") h += '<div class="sugerencia hecha">' + T("app.paso_a_llamarse", { nombre: esc(s.nombre), texto: esc(s.texto) }) + "</div>";
        else if (!s.estado && def) {
          h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.llamar_a_asi", { nombre: esc(s.nombre) }) + " " +
            '<input name="texto" value="' + esc(s.texto) + '" aria-label="' + T("app.nuevo_nombre") + '">' +
            '<button class="primario">' + T("app.renombrar") + '</button><button type="button" data-descartar-sugerencia title="' + T("app.no_renombrar") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "campos") {
        if (s.estado === "anotada") h += '<div class="sugerencia hecha">' + T("app.marcado_como", { nombre: esc(s.nombre), texto: esc(s.texto) }) + "</div>";
        else if (!s.estado && def) {
          h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.marcar_como", { nombre: esc(s.nombre), texto: esc(s.texto) }) + " " +
            '<button class="primario">' + T("app.marcar") + '</button><button type="button" data-descartar-sugerencia title="' + T("app.no_marcar") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "nota-en") {
        const it = App.partida.lista(s.lista).find((x) => x.id === s.id);
        const ficha = it ? ' <button type="button" data-editar="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.abrir_ficha") + "</button>" : "";
        if (s.estado === "anotada") {
          // Se muestra la nota misma en un cuadro (como las notas de escena). Si después se corrigió en la ficha, va el texto
          // de la ficha (el cuadro de notas o la línea del registro enlazada a este mensaje); si ya no está, el que se anotó.
          const enFicha = it ? (it.anotaciones || []).concat(it.registro || []).filter((a) => a.diario === e.id) : [];
          const a = enFicha.find((x) => x.texto === s.texto) || (enFicha.length === 1 ? enFicha[0] : null);
          const texto = a ? a.texto : s.texto;
          // Con un botón que se lleva la nota (ej. «Anotar y avanzar»), la nota quedó en el mensaje de ese botón (más abajo).
          if (!a && s.boton && texto) h += '<div class="sugerencia hecha">' + T("app.anotado_en_con_la_nota_esta", { x: esc(it ? nombreVisible(s.lista, it) : s.nombre), boton: esc(s.boton), ficha }) + "</div>";
          else h += texto
            ? '<div class="nota-en-diario"><div class="rotulo-ctx">' + T("app.nota_de", { x: esc(it ? nombreVisible(s.lista, it) : s.nombre), ficha }) + "</div>" +
              '<div class="texto-nota">' + resaltarMenciones(texto) + "</div></div>"
            : '<div class="sugerencia hecha">' + T("app.sin_nota", { nombre: esc(s.nombre), ficha }) + "</div>";
        }
        else if (!s.estado && it) {
          h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' + T("app.anotar_en", { nombreVisible: esc(nombreVisible(s.lista, it)), lista }) + " " +
            '<textarea name="notas" rows="1" class="nota-sug" placeholder="' + T("app.nota_opcional") + '" aria-label="' + T("app.nota") + '">' + esc(s.texto || "") + "</textarea>" +
            '<button class="primario">' + T("app.anotar") + "</button>" +
            (s.botones || []).map((b, j) => '<button data-boton-sug="' + j + '">' + esc(b.texto) + "</button>").join("") +
            '<button type="button" data-descartar-sugerencia title="' + T("app.no_anotar") + '">×</button></form>';
        }
        return;
      }
      if (s.estado === "anotada") {
        const it = s.nombre ? App.partida.buscar(s.lista, s.nombre) : null;
        h += '<div class="sugerencia hecha">' + T("app.anotado_en", { lista, nombre: esc(s.nombre) }) + (s.enSala ? T("app.en", { enSala: esc(s.enSala) }) : "") +
          (it ? ' <button type="button" data-editar="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.abrir_ficha") + "</button>" : "") + "</div>";
      }
      else if (!s.estado && def) {
        // Con `s.id` (sugerencia «sobre» algo que ya existe) se completa ese elemento: los campos parten de los suyos.
        const sobre = s.id ? App.partida.lista(s.lista).find((x) => x.id === s.id) : null;
        const vals = sobre ? Object.assign({}, sobre.campos, s.campos) : s.campos;
        if (sobre) for (const k of s.vaciar || []) vals[k] = "";
        h += '<form class="sugerencia" data-entrada="' + esc(e.id) + '" data-i="' + i + '">' +
          (s.pregunta ? '<span class="sug-pregunta">' + esc(s.pregunta) + "</span>" : sobre ? T("app.completar", { nombreVisible: esc(nombreVisible(s.lista, sobre)), lista }) + " " : T("app.anotar_en_2", { lista }) + " ") +
          '<input name="nombre" value="' + esc(s.nombre) + '" placeholder="' + T("app.nombre") + '" aria-label="' + T("app.nombre") + '">' +
          camposSimples(s.lista).map(([k, d]) => selectCampo(k, d, valorEfectivo(s.lista, vals, k), mostrarAttr(s.lista, k, vals))).join("") +
          '<textarea name="notas" rows="1" class="nota-sug" placeholder="' + T("app.nota_opcional") + '" aria-label="' + T("app.nota") + '">' + esc(s.notas || "") + "</textarea>" +
          '<button class="primario">' + T("app.anotar") + "</button>" +
          '<button type="button" data-descartar-sugerencia title="' + T("app.no_anotar") + '">×</button>' +
          (s.aviso ? '<span class="sug-aviso">' + esc(s.aviso) + "</span>" : "") + "</form>";
      }
    });
    return h;
  }

  // Formulario en línea para escribir (o corregir) una nota del diario o la interpretación de una tirada (`modo`:
  // "agregar", "editar" o "interpretar"). Ctrl+Enter guarda, Esc cancela.
  function pintarFormNota(e, modo) {
    const nueva = modo === "agregar", interpreta = modo === "interpretar";
    return '<form class="form-nota-diario" data-entrada="' + esc(e.id) + '" data-modo="' + modo + '">' +
      '<textarea name="texto" rows="2" placeholder="' + (interpreta ? T("app.que_significa_en_tu_historia") : nueva ? T("app.nota_sobre_esto") : T("app.nota")) + '" aria-label="' + (interpreta ? T("app.interpretacion") : T("app.texto_de_la_nota")) + '">' +
      esc(nueva ? "" : interpreta ? e.significado || "" : e.texto) + "</textarea>" +
      '<button class="primario">' + (nueva ? T("app.agregar_nota") : T("app.guardar")) + '</button><button type="button" data-cancelar-nota>' + T("app.cancelar") + "</button>" + (interpreta ? pintarIA(e.id) + pintarEnvioIA(e.id) : "") + "</form>";
  }

  // ---- Interpretar con IA (opcional; ver js/consulta.js) ----
  // Solo si está js/interpretacion.js y el jugador la prendió en Opciones.
  const opcionesIA = () => Object.assign({}, N.consulta.DEFECTO, App.prefs.ia);
  const iaPrendida = () => N.consulta.hay() && !!opcionesIA().activa;
  const consultaIA = N.consulta.crear((id) => {
    // Se cambia solo esta parte del cuadro: lo que el jugador esté escribiendo al lado no se toca.
    const nodo = document.querySelector('.form-nota-diario [data-ia-de="' + CSS.escape(id) + '"]');
    if (!nodo) return;
    const conFoco = nodo.contains(document.activeElement);
    nodo.outerHTML = pintarIA(id);
    if (!conFoco) return;
    // Si el jugador sigue acá, que la espera o la propuesta queden a la vista.
    const nuevo = document.querySelector('[data-ia-de="' + CSS.escape(id) + '"]'), boton = nuevo && nuevo.querySelector("button");
    if (boton) boton.focus({ preventScroll: true });
    if (nuevo) nuevo.scrollIntoView({ block: "nearest" });
  });

  // La parte de la IA en el cuadro de «Interpretación»: el botón, la espera, la propuesta o el error.
  function pintarIA(id) {
    if (!iaPrendida()) return "";
    const s = consultaIA.de(id);
    const boton = (op, texto, titulo) => '<button type="button" data-ia="' + op + '" data-id="' + esc(id) + '" title="' + esc(titulo) + '">' + texto + "</button>";
    const pedir = boton("pedir", T("app.interpretar_con_ia"), T("app.pedirle_una_idea_a_la_ia"));
    let h = "";
    if (s.esperando) h = '<p class="ia-espera">' + T("app.esperando_a_la_ia") + " " + boton("cancelar", T("app.cancelar_el_pedido"), T("app.dejar_de_esperar_la_respuesta")) + "</p>";
    else {
      if (s.error) h += '<p class="ia-error" role="alert">' + esc(s.error) + "</p>";
      if (s.propuesta) {
        h += '<div class="ia-propuesta"><small>' + T("app.propuesta_de_la_ia_sin_guardar") + '</small><div class="texto-nota">' + resaltarMenciones(s.propuesta) + "</div>" +
          boton("usar", T("app.usar"), T("app.guardarla_como_tu_interpretacion")) + boton("pedir", T("app.otra"), T("app.pedir_otra_propuesta")) + boton("descartar", T("app.descartar"), T("app.sacarla_sin_guardar_nada")) + "</div>";
      } else h += pedir;
    }
    return '<div class="ia' + (s.esperando || s.error || s.propuesta ? " ia-ancha" : "") + '" data-ia-de="' + esc(id) + '" aria-live="polite">' + h + "</div>";
  }

  // Lo que se le manda a la IA para esa entrada: lo mismo para el pedido y para «Ver qué se manda».
  const datosIA = (e) => N.consulta.datos(App.partida, App.contenido, e, App.prefs.pistas);

  // «Ver qué se manda», plegado: se arma recién al abrirlo y se actualiza con cada cambio de la partida.
  function pintarEnvioIA(id) {
    if (!iaPrendida()) return "";
    const abierto = App.envioIA === id;
    return '<details class="ia-envio" data-envio-ia="' + esc(id) + '"' + (abierto ? " open" : "") + "><summary>" + T("app.ver_que_se_manda") + "</summary><div>" + (abierto ? htmlEnvioIA(id) : "") + "</div></details>";
  }
  function htmlEnvioIA(id) {
    const e = App.partida.entradaDiario(id);
    if (!e) return "";
    const d = datosIA(e);
    const valor = (v) => (v === undefined ? "<i>" + T("app.no_se_manda") + "</i>" : !v.length ? "<i>" + T("app.vacio") + "</i>" : Array.isArray(v) ? "<ul>" + v.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : esc(v));
    return "<dl>" + [[T("app.tipo"), d.tipo], [T("app.idioma_de_la_partida"), d.idioma], [T("app.contexto"), d.contexto], [T("app.hechos"), d.hechos], [T("app.pregunta"), d.pregunta], [T("app.palabras"), d.palabras]]
      .map(([nombre, v]) => "<dt>" + nombre + "</dt><dd>" + valor(v) + "</dd>").join("") + "</dl>";
  }
  function refrescarEnvioIA() {
    const nodo = document.querySelector(".ia-envio[open]");
    if (nodo) nodo.lastElementChild.innerHTML = htmlEnvioIA(nodo.dataset.envioIa);
  }
  document.addEventListener("toggle", (ev) => {
    const t = ev.target;
    if (!t.classList || !t.classList.contains("ia-envio") || !t.isConnected) return;
    App.envioIA = t.open ? t.dataset.envioIa : null;
    if (t.open) refrescarEnvioIA();
  }, true);

  function accionIA(op, id) {
    if (op === "cancelar") consultaIA.cancelar();
    else if (op === "descartar") consultaIA.descartar();
    else if (op === "pedir") {
      const e = App.partida.entradaDiario(id);
      if (!e) return;
      refrescarEnvioIA();
      consultaIA.pedir(id, datosIA(e), opcionesIA());
    } else if (op === "usar") {
      const campo = document.querySelector('.form-nota-diario[data-entrada="' + CSS.escape(id) + '"] textarea');
      if (campo && campo.value.trim() && !confirm(T("app.reemplazar_lo_que_esta_escrito_en"))) return;
      App.partida.guardarSignificado(id, consultaIA.tomar(id));
      abrirEditorNota(null);
    }
  }

  // Lo que el jugador escribió con «Interpretación», debajo del resultado: con ✓ y una línea verde al costado (o el cuadro
  // para escribirlo). En una tirada descartada se ve, pero no se cambia.
  function pintarSignificado(e) {
    if (!e.descartada && App.editorNota && App.editorNota.id === e.id && App.editorNota.modo === "interpretar") return pintarFormNota(e, "interpretar");
    return htmlSignificado(e.significado, e.descartada ? "" : '<div class="significado-acciones"><button type="button" class="pistas-boton" data-interpretar="' + esc(e.id) + '" title="' + T("app.corregir_la_interpretacion") + '">' + T("app.editar") + "</button>" +
      '<button type="button" class="pistas-boton" data-borrar-significado="' + esc(e.id) + '" title="' + T("app.borrar_la_interpretacion_la_tirada") + '">' + T("app.borrar") + "</button></div>");
  }
  function htmlSignificado(texto, acciones) {
    return texto ? '<div class="significado"><span class="tilde" title="' + T("app.tu_interpretacion") + '" aria-label="' + T("app.interpretacion") + '">✓</span><div class="texto-nota">' + resaltarMenciones(texto) + "</div>" + (acciones || "") + "</div>" : "";
  }

  // El botón «Interpretación»: solo si la tirada da algo para interpretar (ver `seInterpreta` en js/pistas.js) y todavía
  // no tiene nada escrito (después se cambia con «Editar»).
  function botonInterpretar(e) {
    if (e.significado || (App.editorNota && App.editorNota.id === e.id && App.editorNota.modo === "interpretar") || !N.pistas.seInterpreta(App.contenido, e)) return "";
    return '<button type="button" class="pistas-boton" data-interpretar="' + esc(e.id) + '" title="' + T("app.escribir_que_significa_esto_en_tu") + '">' + T("app.interpretacion") + "</button>";
  }

  function pintarEntradaDiario(e) {
    const borrar = '<button class="borrar" title="' + T("app.borrar_del_diario") + '" data-borrar="' + esc(e.id) + '">×</button>';
    const ed = App.editorNota && App.editorNota.id === e.id ? App.editorNota.modo : null;
    // Botones al pasar el cursor: editar el texto (solo notas) y sumarle una nota a la entrada.
    const acc = e.descartada ? "" :
      (e.tipo === "nota" ? '<button class="acc-entrada acc-2" title="' + T("app.editar_esta_nota") + '" data-editar-nota="' + esc(e.id) + '">✎</button>' : "") +
      (e.tipo === "jugada" || e.tipo === "nota" || e.tipo === "escena" ? '<button class="acc-entrada acc-1" title="' + T("app.agregar_una_nota_sobre_esto") + '" data-nota-sobre="' + esc(e.id) + '">' + T("app.nota_2") + "</button>" : "");
    const agregando = ed === "agregar" ? pintarFormNota(e, "agregar") : "";
    if (e.tipo === "escena") {
      // El nombre abre la nota de la escena en Contexto (premisa y notas «>»).
      const nota = App.partida.notaDeEscena(e.escena);
      return '<div class="d-escena">' + borrar + acc + (nota ? '<button type="button" class="enlace" data-ctx-abrir="' + esc(nota.id) + '" title="' + T("app.abrir_la_nota_de_la_escena") + '"><strong>' + esc(e.texto) + "</strong></button>" : "<strong>" + esc(e.texto) + "</strong>") +
        (e.expectativa ? '<div class="expectativa">' + esc(e.expectativa) + "</div>" : "") + agregando + "</div>";
    }
    if (e.tipo === "sistema") return '<div class="d-sistema">' + borrar + esc(e.texto) + "</div>";
    if (e.tipo === "contexto") {
      // Si lo escrito quedó en un cuadro de la nota y después se corrigió allá, se ve el texto corregido.
      const nota = App.partida.notasContexto().find((n) => n.id === e.notaId);
      const cuadro = nota && (nota.anotaciones || []).find((a) => a.diario === e.id);
      return '<div class="d-contexto">' + borrar + '<div class="rotulo-ctx">' + T("app.contexto") + (e.titulo ? " · " + esc(e.titulo) : "") + "</div>" +
        '<div class="texto-nota">' + resaltarMenciones(cuadro ? cuadro.texto : e.texto) + "</div></div>";
    }
    if (e.tipo === "nota") {
      // Una nota que salió de interpretar el texto (no de la marca de nota) muestra la etiqueta: se puede corregir a otra cosa y tira.
      const etiqueta = e.interp && !e.descartada ? pintarEtiqueta(e) :
        (e.aprendizaje && !e.descartada ? '<div class="interpretado etiqueta-editable">' + pintarAprendizaje(e) + "</div>" : "");
      return '<div class="d-nota' + (e.sobre ? " colgada" : "") + (e.deEscena ? " de-escena" : "") + (e.descartada ? " descartada" : "") + '">' + borrar + acc +
        (e.deEscena ? '<div class="rotulo-ctx" title="' + T("app.se_ve_como_un_cuadro_en") + '">' + T("app.nota_de_escena") + "</div>" : "") +
        (ed === "editar" ? pintarFormNota(e, "editar") : '<div class="texto-nota">' + resaltarMenciones(e.texto) + (e.editada ? ' <span class="editada" title="' + T("app.se_corrigio_el_texto") + '">' + T("app.editada") + "</span>" : "") + "</div>") +
        etiqueta + sugerenciasYTirarDeNuevo(e) + agregando + "</div>";
    }
    let h = '<div class="d-jugada' + (e.descartada ? " descartada" : "") + '">' + borrar + acc;
    if (e.texto) h += '<div class="jugador">' + resaltarMenciones(e.texto) + "</div>";
    if (e.interp) h += pintarEtiqueta(e);
    else if (e.interpretacion) h += '<div class="interpretado">' + esc(e.interpretacion) + "</div>";
    // Resultado retenido (paso `ofrecer`, ej. «¿Pasa algo?» al entrar en una sala): primero se elige y, al tirar, se ve todo junto.
    if (e.retenida && !e.descartada) return h + pintarRetenida(e) + agregando + "</div>";
    h += '<div class="lineas">';
    const lineas = e.lineas || [];
    const linea = (l) => '<div class="l-' + esc(l.tipo) + '">' + lineaConTabla(l) + "</div>";
    // Las tiradas se pliegan (solo se ve el resultado); si la jugada no tiene otra cosa que mostrar, quedan a la vista.
    const plegar = lineas.some((l) => l.tipo !== "mecanico");
    for (let i = 0; i < lineas.length; i++) {
      if (!plegar || lineas[i].tipo !== "mecanico") { h += linea(lineas[i]); continue; }
      let j = i;
      while (j < lineas.length && lineas[j].tipo === "mecanico") j++;
      const grupo = lineas.slice(i, j);
      h += '<details class="tiradas"><summary>' + (grupo.length === 1 ? T("app.1_tirada") : T("app.tiradas", { nGrupo: grupo.length })) + "</summary>" + grupo.map(linea).join("") + "</details>";
      i = j - 1;
    }
    // Mensaje de cierre de escena: mientras siga siendo la última y esté cerrada, se puede reabrir.
    // Los cierres hechos antes de que existiera la marca se reconocen por la intención «Fin de escena» o ese texto (el último de esa escena).
    const ult = App.partida.escenaActual();
    const esCierre = (x) => x.tipo === "jugada" && !x.descartada && (x.cierraEscena || (ult && x.escena === ult.numero && (U.normalizar(x.texto || "") === "fin de escena" || U.normalizar(x.interpretacion || "") === "fin de escena" || (x.interp && x.interp.intencion === "fin_escena"))));
    if (e.tipo === "jugada" && esCierre(e) && ult && !ult.abierta && ult.numero === e.escena &&
        App.partida.datos.diario.filter(esCierre).pop() === e) {
      h += '<button type="button" class="reabrir-escena" data-reabrir-escena="' + esc(ult.numero) + '" title="' + T("app.cancela_el_cierre_la_escena_vuelve") + '">' + T("app.reabrir_escena") + "</button>";
    }
    return h + "</div>" + pintarSignificado(e) + (e.descartada ? "" : pintarBotonesEntrada(e) + pintarPistas(e) + pintarPlanoEnEntrada(e) + sugerenciasYTirarDeNuevo(e)) + agregando + "</div>";
  }

  // Valor de la opción que agrega la tarjeta de un resultado retenido a cada selector: no hacer esa tirada.
  const NO_TIRAR = "__no_tirar";

  // La tarjeta de un resultado retenido: cada tirada ofrecida con sus selectores (lo sugerido ya elegido, más «No hacer
  // esta tirada»), el «Tirar» y los avisos del paquete. Lo que salió en la tirada queda oculto hasta apretar «Tirar».
  function pintarRetenida(e) {
    let h = "";
    const avisos = [];
    (e.retenida.ofertas || []).forEach((o, i) => {
      const it = intencionDe(o.intencion, o.paquete);
      const titulo = it ? it.texto || it.id : o.intencion;
      h += '<div class="interpretado etiqueta-editable" data-retenida="' + esc(e.id) + '"><span>' + esc(titulo) + "</span>";
      for (const [k, def] of selectoresDe(it)) {
        const v = (o.parametros || {})[k];
        h += '<select data-ret-oferta="' + i + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' +
          opcionesHtml(opcionesParametro(def, v), v, sinTabla) +
          '<option value="' + NO_TIRAR + '">' + T("app.no_hacer_esta_tirada") + "</option></select>";
      }
      h += "</div>";
      if (o.aviso) avisos.push(o.aviso);
    });
    h += '<div class="lineas"><div class="l-ayuda">' + T("app.elegi_y_apreta_tirar_ahi_aparece") + "</div>" +
      avisos.map((a) => '<div class="l-ayuda">' + esc(a) + "</div>").join("") + "</div>";
    return h + '<div class="botones-resultado"><button type="button" class="primario" data-soltar="' + esc(e.id) + '">' + T("app.tirar") + "</button></div>";
  }

  // «Tirar» en un resultado retenido: corre las tiradas elegidas (salvo «No hacer esta tirada») y suma lo que dan a la
  // misma entrada, después de lo que ya había salido. Así todo aparece junto.
  async function soltarRetenida(id) {
    if (App.ocupado) return;
    const e = App.partida.entradaDiario(id);
    if (!e || !e.retenida) return;
    const elegidos = {};
    for (const s of document.querySelectorAll('[data-retenida="' + CSS.escape(id) + '"] select[data-ret-oferta]')) {
      (elegidos[s.dataset.retOferta] = elegidos[s.dataset.retOferta] || {})[s.dataset.param] = s.value;
    }
    await resolverRetenida(e, elegidos);
  }

  // `elegidos`: { índice de la oferta: { parámetro: valor } }; sin nada para una oferta, va lo sugerido. Con `sinTirar`, no se tira nada.
  async function resolverRetenida(e, elegidos, sinTirar) {
    const lineas = (e.lineas || []).slice();
    const rastro = { tiradas: ((e.rastro && e.rastro.tiradas) || []).slice(), elegidos: ((e.rastro && e.rastro.elegidos) || []).slice() };
    const sugerencias = (e.sugerencias || []).slice();
    if (!sinTirar) {
      App.ocupado = true;
      try {
        for (const [i, o] of (e.retenida.ofertas || []).entries()) {
          const params = Object.assign({}, o.parametros || {}, (elegidos || {})[i] || {});
          if (Object.values(params).includes(NO_TIRAR)) continue;
          const proc = N.interprete.procedimiento(intencionDe(o.intencion, o.paquete), params);
          if (!proc) continue;
          const r = await App.motor.ejecutar(proc, Object.assign({ texto: "" }, params));
          lineas.push(...r.lineas);
          rastro.tiradas.push(...(r.tiradas || []));
          rastro.elegidos.push(...(r.elegidos || []));
          sugerencias.push(...(r.sugerencias || []));
        }
      } catch (err) {
        lineas.push({ tipo: "aviso", texto: T("app.error", { message: err.message }) });
      }
      App.ocupado = false;
    }
    e.lineas = lineas;
    e.rastro = rastro.tiradas.length || rastro.elegidos.length ? rastro : undefined;
    e.sugerencias = sugerencias;
    delete e.retenida;
    App.partida.guardar();
    pintarDiario();
  }

  // Al retener un resultado nuevo, los anteriores que quedaron sin «Tirar» se muestran como están (sin esas tiradas).
  function soltarRetenidasAnteriores() {
    for (const x of App.partida.datos.diario) if (x.retenida && !x.descartada) delete x.retenida;
  }

  // Botones que dejó el paso `botones` de un procedimiento (ej. «Intercambio: Casi imposible … Casi seguro»).
  // Un grupo con `clave` solo se muestra en la última entrada del diario que tiene esa clave (las anteriores quedan sin botones).
  function pintarBotonesEntrada(e) {
    if (!e.botones || !e.botones.length) return "";
    const diario = App.partida.datos.diario;
    let h = "";
    e.botones.forEach((g, gi) => {
      if (g.plegado || !grupoVisible(e, g, diario)) return;
      h += '<div class="botones-resultado">' + (g.titulo ? '<span class="rotulo-botones">' + esc(g.titulo) + "</span>" : "") + botonesDeGrupo(e, g, gi) + cuadroDeGrupo(e, g, gi) + "</div>";
    });
    return h;
  }

  // `con_texto` de un grupo: un cuadro de texto opcional (ej. «¿Qué intentás?») debajo de sus botones. Lo escrito se
  // guarda mientras tanto en `App.textosBotones` (así no se pierde si el diario se repinta) y, al apretar un botón,
  // queda como el texto del jugador de esa tirada.
  function cuadroDeGrupo(e, g, gi) {
    if (!g.con_texto) return "";
    const clave = e.id + ":" + gi, valor = (App.textosBotones || {})[clave] || "";
    return '<input type="text" class="texto-botones" data-texto-botones="' + esc(clave) + '" placeholder="' + esc(g.con_texto) + '" aria-label="' + esc(g.con_texto) + '" value="' + esc(valor) + '">';
  }

  function botonesDeGrupo(e, g, gi) {
    return g.botones.map((b, bi) => '<button type="button" data-boton-entrada="' + esc(e.id) + '" data-g="' + gi + '" data-b="' + bi + '"' +
      (b.descripcion || b.atajo ? ' title="' + esc(descPlana(b.descripcion) || T("app.atajo_al_escribir", { atajo: b.atajo })) + '"' : "") + ">" + esc(b.texto) + "</button>").join("");
  }

  // Un grupo de botones se ve si tiene botones (o, plegado, una explicación) y, con `clave`, si esta es la última entrada que la usa.
  function grupoVisible(e, g, diario) {
    if (!(g.botones && g.botones.length) && !(g.plegado && g.explicacion)) return false;
    if (g.clave === null || g.clave === undefined) return true;
    const ultima = (diario || App.partida.datos.diario).filter((x) => !x.descartada && (x.botones || []).some((y) => y.clave === g.clave)).pop();
    return ultima === e;
  }

  // Texto de un grupo plegado: párrafos separados por una línea en blanco, **negrita** y saltos de línea.
  function htmlExplicacion(t) {
    return String(t || "").split(/\n{2,}/).map((p) => "<p>" + esc(p.trim()).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>") + "</p>").join("");
  }

  // Grupos plegados (paso `botones` con `plegado`): un botón al lado de «Pistas» que abre la explicación y sus botones.
  function pintarPlegados(e) {
    const res = { botones: "", cuerpos: "" };
    if (!e.botones || !e.botones.length || e.descartada) return res;
    e.botones.forEach((g, gi) => {
      if (!g.plegado || !grupoVisible(e, g)) return;
      res.botones += '<button type="button" class="pistas-boton" data-plegado="' + esc(e.id) + '" data-g="' + gi + '" aria-expanded="' +  !!g.abierto + '">' +
        (g.abierto ? "▾ " : "▸ ") + esc(g.titulo || T("app.mas")) + "</button>";
      if (g.abierto) res.cuerpos += '<div class="pistas-cuerpo plegado-cuerpo">' + htmlExplicacion(g.explicacion) +
        (g.botones && g.botones.length ? '<div class="botones-resultado">' + botonesDeGrupo(e, g, gi) + "</div>" : "") + "</div>";
    });
    return res;
  }

  function alternarPlegado(id, gi) {
    const e = App.partida.entradaDiario(id);
    const g = e && e.botones ? e.botones[gi] : null;
    if (!g) return;
    g.abierto = !g.abierto;
    App.partida.cambio();
    repintarDiarioQuieto();
  }

  // ---------- Pistas para interpretar una tirada (sin IA) ----------
  // Un desplegable debajo del resultado: junta lo que ya hay en la partida y señala por dónde conectarlo (ver js/pistas.js).
  // Se arma al abrirlo, con lo que hay en ese momento; queda abierto o cerrado en el diario.

  function enlaceElemento(lista, id, nombre) {
    return '<a href="#" class="mencion etiqueta" data-ver-etiqueta="' + esc(lista) + '" data-id="' + esc(id) + '" title="' + T("app.abrir_la_ficha") + '">' + esc(nombre) + "</a>";
  }

  function pistasSeccion(titulo, cuerpo, abierta, clase) {
    return '<details class="pistas-sec ' + (clase || "") + '"' + (abierta ? " open" : "") + "><summary>" + titulo + "</summary>" + cuerpo + "</details>";
  }

  // Arma las pistas con los pesos que el jugador ajustó (preferencia de este navegador).
  function armarPistas(e) {
    return N.pistas.armar(App.partida, App.contenido, e, App.prefs.pistas);
  }

  function pintarCuerpoPistas(d) {
    const L = (arr) => "<ul>" + arr.map((x) => "<li>" + x + "</li>").join("") + "</ul>";
    let h = "";

    // Lo más relevante, de más a menos
    if (d.relevantes.length) {
      h += pistasSeccion(T("app.lo_mas_relevante"), '<p class="suave"><small>' + T("app.ordenado_por_un_puntaje_involucrados") + "</small></p>" +
        '<ol class="pistas-relevantes">' + d.relevantes.map((x) => {
          const nombre = x.tipo === "nota"
            ? '<button type="button" class="enlace" data-ctx-abrir="' + esc(x.id) + '">' + esc(x.nombre) + "</button>"
            : enlaceElemento(x.lista, x.id, x.nombre);
          return "<li>" + nombre + ' <small class="suave">' + esc(x.listaTexto) + (x.cerrado ? " · " + T("app.tachado_3") : "") + '</small> <span class="pistas-puntaje" title="' + T("app.puntaje_de_relevancia") + '">' + x.puntaje + "</span>" +
            '<div class="pistas-motivos">' + esc(x.motivos.join(" · ")) + "</div>" +
            (x.campos && x.campos.length ? '<div class="pistas-campos">' + esc(x.campos.join(" · ")) + "</div>" : "") +
            (x.fragmento ? '<div class="pistas-frag">' + esc(x.fragmento).replace(/«([^»]*)»/g, "<mark>$1</mark>") + "</div>" : "") + "</li>";
        }).join("") + "</ol>" +
        (d.relevantesTotal > d.relevantes.length ? '<p class="suave"><small>' + T("app.y_mas_con_menos_puntaje_estan", { x: (d.relevantesTotal - d.relevantes.length) }) + "</small></p>" : ""), true, "pistas-top");
    }

    // Ganchos: lo más relevante cruzado con las palabras de la tirada (plantillas del paquete)
    if (d.ganchos.length) {
      h += pistasSeccion(T("app.ganchos", { nGanchos: d.ganchos.length }), '<p class="suave"><small>' + T("app.cruces_entre_lo_mas_relevante_y") + "</small></p>" +
        L(d.ganchos.map((g) => esc(g.texto).replace(/«[^»]*»|“[^”]*”/g, "<b>$&</b>"))), true, "pistas-ganchos");
    }

    // Preguntas guía
    if (d.preguntas.length) h += pistasSeccion(T("app.preguntas_para_pensarla"), L(d.preguntas.map(esc)), true, "pistas-preguntas");

    // Todo lo demás, plegado
    let resto = "";
    if (d.involucrados.length) {
      resto += pistasSeccion(T("app.involucrados", { nInvolucrados: d.involucrados.length }), d.involucrados.map((f) => {
        const cs = Object.values(f.campos).map((c) => esc(c.texto) + ": <b>" + esc(c.valor) + "</b>");
        let x = '<div class="pistas-ficha"><div>' + enlaceElemento(f.lista, f.id, f.nombre) + ' <small class="suave">' + esc(f.listaTexto) + (f.cerrado ? " · " + T("app.tachado_3") : "") + "</small></div>";
        if (cs.length) x += '<div class="pistas-campos">' + cs.join(" · ") + "</div>";
        if (f.notas) x += '<div class="pistas-texto">' + esc(f.notas).replace(/\n/g, "<br>") + "</div>";
        if (f.registro.length) x += '<div class="pistas-texto"><small class="suave">' + T("app.registro") + (f.registroTotal > f.registro.length ? " " + T("app.ultimas_de", { nRegistro: f.registro.length, registroTotal: f.registroTotal }) : "") + "</small>" + L(f.registro.map(esc)) + "</div>";
        if (f.conexiones.length) {
          x += '<div class="pistas-texto"><small class="suave">' + T("app.conexiones") + "</small>" + L(f.conexiones.map((c) =>
            enlaceElemento(c.lista, c.id, c.nombre) + ' <small class="suave">' + esc(c.listaTexto) + (c.cerrado ? " · " + T("app.tachado_3") : "") + "</small>" +
            (c.tipo ? " · " + esc(c.tipo) : "") + ' <span class="cx-puntos" title="' + T("app.intensidad_de_5", { fuerza: c.fuerza }) + '">' + puntos(c.fuerza) + "</span>" + (c.nota ? " · " + esc(c.nota) : ""))) + "</div>";
        }
        return x + "</div>";
      }).join(""), false);
    } else {
      resto += pistasSeccion(T("app.involucrados_2"), '<p class="vacio">' + T("app.esta_tirada_no_nombra_a_nadie") + "</p>", false);
    }
    const nm = d.escena.mensajes.length;
    let esc2 = nm ? '<ol class="pistas-escena">' + d.escena.mensajes.map((m) => '<li class="m-' + esc(m.tipo) + '">' + (m.tipo === "nota" ? "<small class=\"suave\">" + T("app.nota") + "</small> " : "") +
      (m.tipo === "jugada" ? [m.texto && "<b>" + esc(m.texto) + "</b>", esc(m.respuesta || ""), m.significado && '<span class="pistas-significado">' + esc(m.significado) + "</span>"].filter(Boolean).join(" → ") : esc(m.texto)) + "</li>").join("") + "</ol>"
      : '<p class="vacio">' + T("app.todavia_no_paso_nada_antes_de") + "</p>";
    if (d.escena.nombrados.length) esc2 += '<p><small class="suave">' + T("app.nombrados_en_la_escena") + "</small> " + d.escena.nombrados.map((n) => enlaceElemento(n.lista, n.id, n.nombre) + ' <small class="suave">(' + esc(n.listaTexto) + ")</small>").join(" · ") + "</p>";
    resto += pistasSeccion(T("app.escena_mensaje_hasta_aca", { x: (d.escena.numero || T("app.sin_escena")), nm }), esc2, false);
    if (d.relacionados.length) {
      resto += pistasSeccion(T("app.relacionados", { nRelacionados: d.relacionados.length }), L(d.relacionados.map((x) => enlaceElemento(x.lista, x.id, x.nombre) + ' <small class="suave">' + esc(x.listaTexto) + " · " + esc(x.motivos.join(", ")) + "</small>")), false);
    }
    const cx = d.contexto;
    if (cx.relacionadas.length || cx.otras.length) {
      let c = cx.relacionadas.map((n) => '<div class="pistas-ficha"><button type="button" class="enlace" data-ctx-abrir="' + esc(n.id) + '" title="' + T("app.abrir_la_nota_entera") + '">' + esc(n.titulo) + '</button> <small class="suave">' + esc(n.motivo) + '</small><div class="pistas-texto">' + htmlNota(n.fragmento || n.texto) + "</div></div>").join("");
      if (cx.otras.length) c += '<p><small class="suave">' + T("app.otras_notas_solo_el_titulo") + "</small> " + cx.otras.map((n) => '<button type="button" class="enlace" data-ctx-abrir="' + esc(n.id) + '">' + esc(n.titulo) + "</button>").join(" · ") + "</p>";
      resto += pistasSeccion(T("app.contexto_de_notas_relacionadas", { nRelacionadas: cx.relacionadas.length, x: (cx.relacionadas.length + cx.otras.length) }), c, false);
    }
    if (d.otros.length) resto += pistasSeccion(T("app.otros_abiertos"), d.otros.map((g) => "<p><small class=\"suave\">" + esc(g.listaTexto) + ":</small> " + esc(g.nombres.join(", ")) + "</p>").join(""), false);
    h += '<details class="pistas-sec pistas-resto"><summary>' + T("app.todo_lo_demas") + "</summary>" + resto + "</details>";

    // Pie: más palabras (una tirada que va al diario) y copiar
    h += '<div class="pistas-pie">';
    for (const i of d.inspiracion) h += '<button type="button" data-pistas-mas="' + i.atajo + '" data-entrada="' + esc(d.entrada) + '" title="' + T("app.tira_mas_palabras") + '" >' + T("app.tirar_mas", { texto: esc(i.texto) }) + "</button>";
    h += '<button type="button" data-pistas-copiar="' + esc(d.entrada) + '" title="' + T("app.copia_todo_esto_como_texto_plano") + '">' + T("app.copiar_como_texto") + "</button></div>";
    return '<div class="pistas-cuerpo">' + h + "</div>";
  }

  function pintarPistas(e) {
    const pl = pintarPlegados(e);
    let boton = "", cuerpo = "";
    if (e.tipo === "jugada" && !e.descartada && !e.previa && !(e.interp && e.interp.pendiente) && (e.lineas || []).some((l) => l.tipo !== "aviso")) {
      const abierta = !!e.pistas;
      if (abierta) {
        try { cuerpo = pintarCuerpoPistas(armarPistas(e)); }
        catch (err) { cuerpo = '<p class="vacio">' + T("app.no_pude_armar_las_pistas", { message: esc(err.message) }) + "</p>"; }
      }
      boton = '<button type="button" class="pistas-boton" data-pistas="' + esc(e.id) + '" aria-expanded="' + abierta + '" title="' + T("app.material_para_interpretar_esto") + '">' +
        (abierta ? "▾" : "▸") + " " + T("app.pistas") + "</button>";
    }
    boton = botonInterpretar(e) + boton;
    if (!boton && !pl.botones) return "";
    return '<div class="pistas"><div class="pistas-fila">' + boton + pl.botones + "</div>" + cuerpo + pl.cuerpos + "</div>";
  }

  function alternarPistas(id) {
    const e = App.partida.entradaDiario(id);
    if (!e) return;
    e.pistas = !e.pistas;
    App.partida.cambio();
    repintarDiarioQuieto();
  }

  function textoPistas(id) {
    const e = App.partida.entradaDiario(id);
    return e ? N.pistas.aTexto(armarPistas(e)) : "";
  }

  function copiarTexto(texto, alTerminar) {
    const manual = () => {
      const t = document.createElement("textarea");
      t.value = texto; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { /* sin permiso */ }
      t.remove();
      alTerminar(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(() => alTerminar(true), manual);
    else manual();
  }

  // «Tirar más palabras» desde las pistas: el PNJ (o lo que sea) principal se pasa como parámetro si la tirada lo admite.
  function pistasTirarMas(idAtajo, idEntrada) {
    const e = App.partida.entradaDiario(idEntrada);
    const a = App.contenido.interprete.atajos[idAtajo];
    if (!e || !a) return;
    const d = armarPistas(e);
    const extra = {};
    const intencion = a.intencion ? intencionDe(a.intencion) : null;
    if (d.principal && intencion) {
      for (const [k, def] of Object.entries(intencion.parametros || {})) if (def.mencion && listaDeMarca(def.mencion) === d.principal.lista) extra[k] = d.principal.nombre;
    }
    lanzarAtajo(idAtajo, extra);
  }

  // Abre (o cierra) el formulario de nota de una entrada; repinta sin saltar al final y deja el cursor ahí.
  function abrirEditorNota(id, modo) {
    App.editorNota = id ? { id, modo } : null;
    App.envioIA = null;
    consultaIA.descartar();   // el pedido a la IA es del cuadro que estaba abierto
    repintarDiarioQuieto();
    const t = id && document.querySelector('.form-nota-diario[data-entrada="' + CSS.escape(id) + '"] textarea');
    if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollIntoView({ block: "nearest" }); }
  }

  function guardarNotaDiario(f) {
    const texto = f.texto.value.trim();
    const id = f.dataset.entrada;
    if (!texto) return;
    App.editorNota = null;
    consultaIA.descartar();
    if (f.dataset.modo === "interpretar") {
      App.partida.guardarSignificado(id, texto);
      repintarDiarioQuieto();
      return;
    }
    if (f.dataset.modo === "agregar") {
      // Cuelga de esa entrada, justo debajo (y detrás de las notas que ya tenga).
      for (const m of N.interprete.menciones(texto, App.contenido, App.partida)) App.partida.mencionar(m.lista, m.nombre);
      App.partida.anotar({ tipo: "nota", texto, sobre: id, sugerencias: N.interprete.sugerencias(texto, App.contenido, App.partida).concat(sugerenciaMarcas(texto)) }, id);
      repintarDiarioQuieto();
      return;
    }
    const e = App.partida.entradaDiario(id);
    if (e && e.tipo === "nota" && texto !== e.texto) {
      for (const m of N.interprete.menciones(texto, App.contenido, App.partida)) App.partida.mencionar(m.lista, m.nombre);
      App.partida.editarNota(id, texto, N.interprete.sugerencias(texto, App.contenido, App.partida).concat(sugerenciaMarcas(texto)));
      // La etiqueta se rearma con el texto nuevo (sigue siendo una nota, pero ahora se puede corregir con la frase corregida).
      if (e.interp) {
        const it = interpretar(texto);
        it.intencion = "nota"; it.parametros = {}; it.aprendido = false;
        e.interp = guardable(it);
        App.partida.cambio();
      }
    }
    repintarDiarioQuieto();
  }

  // Si la tirada dibujó algo en un plano de mazmorra, se muestra ahí mismo (la más reciente de cada plano, con lo nuevo resaltado);
  // las anteriores dejan solo un botón para abrirlo.
  function pintarPlanoEnEntrada(e) {
    if (!e.mazmorra || !N.mazmorra) return "";
    return Object.keys(e.mazmorra.despues || {}).map((id) => pintarPlanoDeEntrada(e, id)).join("");
  }
  function pintarPlanoDeEntrada(e, id) {
    const mapa = N.mazmorra.buscar(App.partida.datos, id);
    if (!mapa) return "";
    const ultima = [...App.partida.datos.diario].reverse().find((x) => !x.descartada && x.mazmorra && x.mazmorra.despues && id in x.mazmorra.despues);
    if (ultima && ultima.id === e.id) {
      return '<div class="mz-en-linea"><div class="mz-foto" data-mz-abrir="' + esc(id) + '" role="button" tabindex="0" title="' + T("app.abrir_el_plano") + '">' + svgMazmorra(mapa, null, { compacto: true, desde: (e.mazmorra.desde || {})[id], grupo: e.mazmorra.grupo }) + "</div>" +
        '<p class="mz-pie">' + T("app.toca_la_imagen_para_abrir_el", { nombre: esc(mapa.nombre) }) + "</p></div>";
    }
    return '<p class="mz-pie"><button type="button" data-mz="plano" data-id="' + esc(id) + '">' + T("app.ver_el_plano_de", { nombre: esc(mapa.nombre) }) + "</button></p>";
  }

  // Vuelve a pintar el diario sin saltar al final (para cuando cambia un plano desde su ventana).
  function repintarDiarioQuieto() {
    const d = $("#diario"), y = d.scrollTop;
    pintarDiario();
    d.scrollTop = y;
    App.ubicarUltima = false;
  }

  function pintarDiario() {
    const d = $("#diario");
    const escrito = camposEscritos(d);
    const entradas = App.partida.datos.diario;
    d.innerHTML = entradas.length ? entradas.map(htmlEntradaDiario).join("") : N.ayuda.htmlBienvenida(App.contenido.paquetes.length > 0);
    $(".principal").classList.toggle("con-bienvenida", !entradas.length);   // en celular, más alto mientras se ve (ver estilo.css)
    if (!App.contenido.paquetes.length) {
      d.innerHTML += '<div class="d-sistema aviso">' + T("app.no_hay_paquetes_de_contenido_activos") + "</div>";
    }
    devolverEscrito(d, escrito);
    refrescarBusqueda();
    const u = medirUltima(d), id = u ? u.dataset.eid : "";
    if (App.ultimaVista !== id) { App.ultimaVista = id; usarPanel(false); }
    if (u) mostrarUltima(d, u); else d.scrollTop = 0;   // la bienvenida se lee desde arriba
    // Apenas termina esto, los cuadros de texto de las otras entradas toman su alto (ver ajustarAlto) y corren de lugar a la
    // última: en celular se la mide y se la ubica de nuevo.
    App.ubicarUltima = !!u && enCelular();
    if (App.ubicarUltima) queueMicrotask(() => {
      if (App.ubicarUltima && u.isConnected) { medirUltima(d); mostrarUltima(d, u); }
      App.ubicarUltima = false;
    });
  }

  // El mismo ancho que usan los estilos de celular.
  function enCelular() { return window.matchMedia("(max-width: 760px)").matches; }

  // Lleva el diario al final. En celular, si la última entrada no entra entera, se ve desde el principio.
  function mostrarUltima(d, u) {
    d.scrollTop = d.scrollHeight;
    if (enCelular() && u.offsetHeight > d.clientHeight) d.scrollTop += u.getBoundingClientRect().top - d.getBoundingClientRect().top;
  }

  // En celular, el diario tiene como mínimo el alto de su última entrada (`--alto-ultima`, ver estilo.css): así el resultado de una
  // tirada se ve entero. Se vuelve a medir si cambia de tamaño (ej. al desplegar «2 tiradas» o girar el teléfono).
  function medirUltima(d) {
    const u = Array.from(d.querySelectorAll(":scope > [data-eid]")).pop() || null;
    const medir = () => { if (!u || u.isConnected) d.style.setProperty("--alto-ultima", (u ? Math.ceil(u.getBoundingClientRect().height) : 0) + "px"); };
    if (App.vigiaUltima) App.vigiaUltima.disconnect();
    App.vigiaUltima = u && window.ResizeObserver ? new ResizeObserver(medir) : null;
    if (App.vigiaUltima) App.vigiaUltima.observe(u);
    medir();
    return u;
  }

  // En celular el panel puede quedar muy bajo para dejarle lugar al diario: al tocarlo recupera su alto, y lo devuelve al tocar
  // el registro o con la próxima entrada. En pantalla grande no cambia nada (la clase solo se usa en los estilos de celular).
  function usarPanel(si) { $(".principal").classList.toggle("usando-panel", si); }

  // Lo que el jugador estaba escribiendo en el diario y todavía no guardó (la nota de un «¿Anotar en…?», el nombre de una
  // sugerencia, una nota a medio corregir) no se pierde cuando el diario se vuelve a dibujar (ej. hizo una tirada en el
  // medio). Se guarda cada cuadro cambiado con una clave (mensaje, formulario, campo) y después se le devuelve a su cuadro
  // nuevo, solo si ese cuadro parte del mismo texto (si lo de abajo cambió, gana lo nuevo).
  function valorInicial(c) {
    if (c.tagName !== "SELECT") return c.defaultValue;
    const o = Array.from(c.options).find((x) => x.defaultSelected) || c.options[0];
    return o ? o.value : "";
  }
  function clavesDeCampos(raiz) {
    const vistas = {}, res = [];
    raiz.querySelectorAll("input, textarea, select").forEach((c) => {
      if (c.type === "button" || c.type === "submit" || c.type === "hidden" || c.type === "file") return;
      const ent = c.closest("[data-eid]"), f = c.closest("form");
      const datos = (el) => el ? Array.from(el.attributes).filter((a) => a.name.startsWith("data-")).map((a) => a.name + "=" + a.value).join(",") : "";
      let k = (ent ? ent.dataset.eid : "") + "|" + (f ? f.className + "[" + datos(f) + "]" : "") + "|" + c.tagName + ":" + (c.name || "") + "[" + datos(c) + "]";
      vistas[k] = (vistas[k] || 0) + 1;
      res.push([k + "#" + vistas[k], c]);
    });
    return res;
  }
  function camposEscritos(raiz) {
    const activo = document.activeElement, guardados = {};
    clavesDeCampos(raiz).forEach(([k, c]) => {
      const inicial = valorInicial(c);
      if (c.value === inicial && c !== activo) return;
      guardados[k] = { valor: c.value, inicial: inicial, foco: c === activo,
        sel: c === activo && typeof c.selectionStart === "number" ? [c.selectionStart, c.selectionEnd] : null };
    });
    return guardados;
  }
  function devolverEscrito(raiz, guardados) {
    if (!Object.keys(guardados).length) return;
    clavesDeCampos(raiz).forEach(([k, c]) => {
      const g = guardados[k];
      if (!g || valorInicial(c) !== g.inicial) return;
      if (c.tagName === "SELECT" && !Array.from(c.options).some((o) => o.value === g.valor)) return;
      c.value = g.valor;
      if (g.foco) {
        c.focus({ preventScroll: true });
        if (g.sel) try { c.setSelectionRange(g.sel[0], g.sel[1]); } catch (err) { /* campo sin selección */ }
      }
    });
  }

  function htmlEntradaDiario(e) {
    return pintarEntradaDiario(e).replace(/^<div /, '<div data-eid="' + esc(e.id) + '" ');
  }

  // Vuelve a dibujar un solo mensaje del diario, sin mover la lectura (ej. se corrigió en la ficha una nota que salió de ahí).
  function repintarEntrada(id) {
    const nodo = id && $("#diario").querySelector('[data-eid="' + CSS.escape(id) + '"]');
    const e = nodo && App.partida.datos.diario.find((x) => x.id === id);
    if (!e) return;
    const d = $("#diario"), escrito = camposEscritos(d);
    nodo.outerHTML = htmlEntradaDiario(e);
    devolverEscrito(d, escrito);
    refrescarBusqueda();
    medirUltima(d);
  }

  // La pregunta antes de borrar del diario: si de esa entrada salieron notas en fichas o en Contexto, avisa que se van con ella.
  function preguntaBorrarDiario(id) {
    const ent = App.partida.entradaDiario(id);
    if (ent && ent.tipo === "escena") return T("app.borrar_esta_escena_y_todo_lo");
    const donde = Array.from(new Set(App.partida.notasDeDiario(new Set([id])).map((x) => x.el ? T("app.la_ficha_de", { nombreVisible: nombreVisible(x.lista, x.el) }) : T("app.la_nota", { titulo: (x.nota.titulo || T("app.sin_titulo")) }))));
    return T("app.borrar_esta_entrada_del_diario") + (donde.length ? "\n" + T("app.tambien_se_borra_la_nota_que", { donde: donde.join(", ") }) : "");
  }

  // Enlace a la parte del diario donde pasó algo. Si ya no está esa entrada, lleva a la escena (o avisa).
  function enlaceDiario(diarioId, escena, texto) {
    if (!diarioId && !escena) return "";
    return '<a href="#" class="ver-diario" data-ir-diario="' + esc(diarioId || "") + '" data-escena="' + esc(escena || "") + '" title="' + T("app.volver_a_ese_momento_del_diario") + '">' + (texto || T("app.ver_en_el_diario")) + "</a>";
  }

  function irAlDiario(diarioId, escena) {
    const diario = App.partida.datos.diario;
    let ent = diarioId && diario.find((e) => e.id === diarioId);
    let aviso = "";
    if (!ent && escena) {
      ent = diario.find((e) => e.tipo === "escena" && String(e.escena) === String(escena));
      aviso = ent ? T("app.esa_entrada_ya_no_esta_en", { escena }) : "";
    }
    if (!ent) { alert(T("app.esa_parte_del_diario_ya_no")); return; }
    cerrarDialogo();
    const nodo = $("#diario").querySelector('[data-eid="' + CSS.escape(ent.id) + '"]');
    if (!nodo) return;
    // Centrada; si no entra entera (ej. con sugerencias abiertas), que se vea su comienzo.
    App.ubicarUltima = false;
    nodo.scrollIntoView({ block: nodo.offsetHeight > $("#diario").clientHeight ? "start" : "center" });
    nodo.classList.add("resaltada");
    setTimeout(() => nodo.classList.remove("resaltada"), 2500);
    if (aviso) setTimeout(() => alert(aviso), 50);
  }

  function paqueteDe(id) {
    return App.contenido.paquetes.find((d) => d.id === id) || null;
  }

  // Nombre para menús y secciones: nombre_corto, o el nombre hasta el primer paréntesis.
  function nombreCorto(id) {
    const d = paqueteDe(id);
    if (!d) return id;
    return d.nombre_corto || String(d.nombre || d.id).replace(/\s*\(.*$/, "");
  }

  function atributoTitulo(texto) {
    return texto ? ' title="' + esc(descPlana(texto)) + '"' : "";
  }

  // En las descripciones, `[[Nombre]]` marca el nombre de otra tabla, botón o tirada: se muestra en color (descHtml)
  // y, donde solo hay texto (los carteles al pasar el mouse), sin las marcas (descPlana).
  function descPlana(texto) {
    return String(texto || "").replace(/\[\[([^\]]+)\]\]/g, "$1");
  }
  function descHtml(texto) {
    return esc(String(texto || "")).replace(/\[\[([^\]]+)\]\]/g, '<span class="ref-nombre">$1</span>');
  }

  // ---------- Buscador del panel ----------
  // Un solo cuadro arriba del panel: deja ver solo lo que coincide en todas las listas y en las notas de Contexto.
  // Varias palabras = tienen que estar todas (sin distinguir mayúsculas ni tildes). Las marcas @ # ! del principio se ignoran.

  function palabrasBusqueda() {
    return U.normalizar(App.busqueda || "").split(/\s+/).map((p) => p.replace(/^[@#!%]+/, "")).filter(Boolean);
  }

  function coincideBusqueda(texto, palabras) {
    const t = U.normalizar(texto);
    return palabras.every((p) => t.includes(p));
  }

  // Todo el texto de un elemento de lista que vale la pena buscar: nombre con código, notas, campos (ya con el nombre de
  // lo que apuntan), registro y nombres de los elementos de otras listas que lo apuntan (ej. los PNJs de un lugar).
  function textoBusquedaItem(lista, it, campos, extra) {
    const partes = [nombreVisible(lista, it), N.Partida.textoNotas(it)];
    for (const [ck, cd] of campos) {
      let v = (it.campos || {})[ck];
      if (cd.tipo === "relaciones") {
        for (const [id, nv] of Object.entries(U.esObjeto(v) ? v : {})) {
          for (const l of cd.listas || []) { const o = App.partida.lista(l).find((x) => x.id === id); if (o) { partes.push(o.nombre, textoNivel(cd, String(nv))); break; } }
        }
        continue;
      }
      if (v === undefined || v === null || v === "") v = cd.defecto;
      if (v === undefined || v === null || v === "") continue;
      if (cd.tipo === "varios") {
        for (const x of elegidosVarios(cd, v)) partes.push(x.el.nombre);
      } else if (cd.tipo === "lista") {
        const o = App.partida.lista(cd.lista).find((x) => x.id === v);
        if (o) partes.push(nombreVisible(cd.lista, o));
      } else if (cd.tipo === "texto") partes.push(v);
      else { const o = (cd.valores || []).find((x) => x.id === v); partes.push(o ? o.texto : v); }
    }
    for (const r of it.registro || []) partes.push(r.texto);
    return partes.concat(extra || []).join(" ");
  }

  // Sección plegable del panel. El navegador recuerda cuáles plegó el jugador.
  // Con `forzada` (búsqueda activa) se muestra abierta sin tocar lo recordado.
  function seccionPanel(clave, titulo, contenido, op) {
    const plegadas = App.prefs.plegadas || {};
    const plegada = !op.forzada && (clave in plegadas ? plegadas[clave] : !!op.plegada);
    // Cada sección se puede abrir al lado del registro (⤢), más cómodo con listas largas.
    (App.secciones = App.secciones || {})[clave] = { titulo, contenido };
    const color = App.coloresPanel && App.coloresPanel[clave];
    return '<details class="seccion ' + (op.clase || "") + '" data-seccion="' + esc(clave) + '" data-plegada="' +  !!op.plegada + '"' + (color ? ' style="--sec:' + color + '"' : "") + (op.forzada ? ' data-forzada="1"' : "") + (plegada ? "" : " open") + ">" +
      "<summary" + atributoTitulo(op.titulo) + "><h2>" + titulo + "</h2>" + (op.resumen ? '<span class="resumen">' + op.resumen + "</span>" : "") +
      (op.mapa ? '<button type="button" class="mapa-cab" data-mapa="' + esc(op.mapa.lista) + '" data-mapa-cab="1" title="' + T("app.ver_las_casillas_en_un_mapa", { texto: esc(op.mapa.texto) }) + '" aria-label="' + esc(op.mapa.texto) + '">🗺</button>' : "") +
      (op.tachados ? (() => {
        const t = op.tachados, cuantos = t.n === 1 ? T("app.el_tachado") : T("app.los_tachados", { n: t.n });
        const txt = (t.ocultos ? T("app.mostrar") + " " : T("app.ocultar") + " ") + cuantos;
        // Un ojo (abierto: se ven; tachado: están ocultos), dibujado con el color del texto como el + y el ⤢.
        const ojo = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (t.ocultos ? '<line x1="3" y1="3" x2="21" y2="21"/>' : "") + "</svg>";
        return '<button type="button" class="tachados-btn' + (t.ocultos ? " ocultos" : "") + '" data-tachados-lista="' + esc(t.lista) + '" title="' + esc(txt) + '" aria-label="' + esc(txt) + '" aria-pressed="' + t.ocultos + '">' + ojo + "</button>";
      })() : "") +
      (op.agregar ? '<button type="button" class="agregar-btn" data-agregar-lista="' + esc(op.agregar) + '" title="' + T("app.agregar_un_elemento") + '" aria-label="' + T("app.agregar_un_elemento_a", { clave: esc(clave) }) + '">+</button>' : "") +
      '<button type="button" class="expandir" data-expandir="' + esc(clave) + '" title="' + T("app.abrir_al_lado_del_registro") + '" aria-label="' + T("app.abrir_al_lado_del_registro_2", { clave: esc(clave) }) + '">⤢</button></summary>' +
      contenido + "</details>";
  }

  // ---------- Contexto: notas de la partida ----------
  // Notas con título y texto libre (situación inicial, trama, cómo va todo, resúmenes de escena). Son del motor, no de un
  // paquete. Las marcas @/# de las listas de los paquetes activos funcionan como etiquetas dentro del texto.

  function etiquetasDe(texto) {
    return N.interprete.menciones(String(texto || ""), App.contenido, App.partida);
  }

  // Etiquetas de una nota (título y texto), sin repetir: Map clave → { marca, lista, nombre, existe }.
  function etiquetasNota(n) {
    const res = new Map();
    for (const m of etiquetasDe(n.titulo).concat(etiquetasDe(App.partida.textoNota(n)))) {
      const k = m.lista + "|" + U.normalizar(m.nombre);
      if (!res.has(k)) res.set(k, m);
    }
    return res;
  }

  // El texto de una nota con las etiquetas resaltadas; las que existen en una lista se pueden abrir.
  function htmlNota(texto) {
    texto = String(texto || "");
    let h = "", ult = 0;
    for (const m of etiquetasDe(texto)) {
      h += esc(texto.slice(ult, m.desde));
      const t = esc(texto.slice(m.desde, m.hasta));
      h += m.existe
        ? '<a href="#" class="mencion etiqueta" data-ver-etiqueta="' + esc(m.lista) + '" data-id="' + esc(m.existe.id) + '" title="' + T("app.abrir_la_ficha") + '">' + t + "</a>"
        : '<span class="mencion sin-anotar" title="' + T("app.todavia_no_esta_anotado_en_su") + '">' + t + "</span>";
      ult = m.hasta;
    }
    return (h + esc(texto.slice(ult))).replace(/\n/g, "<br>");
  }

  function extractoNota(n) {
    const t = App.partida.textoNota(n).replace(/\s+/g, " ").trim();
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  function nombreNota(n) {
    return n.titulo || extractoNota(n).slice(0, 40) || T("app.sin_titulo_2");
  }

  function notaCoincide(n, palabras) {
    return !palabras.length || coincideBusqueda((n.titulo || "") + " " + App.partida.textoNota(n), palabras);
  }

  function pintarSeccionContexto() {
    const todas = App.partida.notasContexto();
    const palabras = palabrasBusqueda();
    const notas = todas.filter((n) => notaCoincide(n, palabras));
    if (palabras.length && !notas.length) return "";
    if (palabras.length) App.coincidenciasPanel = (App.coincidenciasPanel || 0) + notas.length;
    let cont = notas.length
      ? "<ul>" + notas.map((n) => '<li><button type="button" class="enlace" data-ctx-abrir="' + esc(n.id) + '" title="' + T("app.abrir_en_contexto_al_lado_del") + '">' + esc(nombreNota(n)) + "</button>" +
        etiquetaEscena(n) +
        ((extractoNota(n) || premisaDe(n)) && n.titulo ? '<span class="notas">' + esc(extractoNota(n) || premisaDe(n)) + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="vacio">' + T("app.sin_notas_anota_aca_la_situacion") + "</p>";
    if (!palabras.length) cont += '<form class="ctx-nueva" autocomplete="off"><div class="fila"><input name="titulo" placeholder="' + T("app.nueva_nota_titulo") + '" aria-label="' + T("app.titulo_de_la_nota_nueva") + '"><button title="' + T("app.crear_la_nota_y_abrirla_para") + '">+</button></div></form>';
    return seccionPanel("contexto", T("app.contexto"), cont, { clase: "contexto", forzada: !!palabras.length, titulo: T("app.notas_de_la_partida_situacion_inicial"),
      resumen: palabras.length ? notas.length + "/" + todas.length : notas.length ? String(notas.length) : "" });
  }

  // «Auto tag» en una nota de Contexto: nombres que ya existen en las listas y están escritos sin su símbolo.
  function marcasContexto(nota, st) {
    if (!nota.texto || (st.ignoradas || {})[nota.id] === nota.texto) return "";
    const r = N.interprete.sugerirMarcas(nota.texto, App.contenido, App.partida);
    if (!r) return "";
    return '<div class="sugerencia ctx-marcar">' + T("app.marcar_en_el_texto", { marcas: esc(r.marcas.map((m) => m.marca + m.nombre).join(", ")) }) + " " +
      '<button type="button" class="primario" data-ctx-marcar="' + esc(nota.id) + '">' + T("app.marcar") + "</button>" +
      '<button type="button" data-ctx-marcar-no="' + esc(nota.id) + '" title="' + T("app.no_marcar") + '">×</button></div>';
  }

  // Contexto (al lado del registro): la nota elegida, para escribir. Sin índice: las notas se eligen en la sección
  // Contexto del panel (pedido del jugador, 2026-12-02); «↑ ↓» mueven la nota abierta en esa lista.
  function dialogoContexto(op) {
    const st = App.ctx = Object.assign({ sel: null, borrando: null, msg: "" }, App.ctx, op || {});
    const notas = App.partida.notasContexto();
    const sel = notas.find((n) => n.id === st.sel) || notas[0] || null;
    st.sel = sel ? sel.id : null;
    const i = sel ? notas.indexOf(sel) : -1;
    let h = '<div class="dlg-contexto"><h2>' + T("app.contexto") + "</h2>" +
      '<p class="ctx-barra"><button type="button" class="primario" data-ctx-nueva>' + T("app.nueva_nota") + "</button>" +
      (sel && notas.length > 1 ? '<span class="ctx-mover"><small class="suave">' + T("app.lugar_en_la_lista") + '</small> <button type="button" data-ctx-mover="' + esc(sel.id) + '" data-delta="-1" title="' + T("app.subir_esta_nota_en_la_lista") + '"' + (i === 0 ? " disabled" : "") + ' aria-label="' + T("app.subir_de_lugar") + '">↑</button>' +
        '<button type="button" data-ctx-mover="' + esc(sel.id) + '" data-delta="1" title="' + T("app.bajar_esta_nota_en_la_lista") + '"' + (i === notas.length - 1 ? " disabled" : "") + ' aria-label="' + T("app.bajar_de_lugar") + '">↓</button></span>' : "") +
      '</p><div class="ctx-cuerpo"><div class="ctx-editor">';
    if (sel) {
      const ets = Array.from(etiquetasNota(sel).values());
      const escSel = escenaDeNota(sel);
      const conCuadros = (sel.anotaciones || []).length || (escSel && App.partida.notasDeEscena(escSel.numero).length);
      h += '<form id="form-contexto" data-id="' + esc(sel.id) + '"' + (escSel ? ' data-escena="' + escSel.numero + '"' : "") + ">" + (escSel ? pintarCabeceraEscena(escSel) : "") +
        "<label>" + T("app.titulo") + '<input name="titulo" value="' + esc(sel.titulo) + '" placeholder="' + T("app.ej_situacion_inicial") + '"></label>' +
        (escSel ? "<label>" + T("app.premisa") + ' <small class="suave">' + T("app.lo_que_se_esperaba_al_empezar") + '</small><textarea name="premisa" rows="3" placeholder="' + T("app.que_esperabas_o_que_se_plantea") + '">' + esc(escSel.expectativa || "") + "</textarea></label>" : "") +
        // La nota de una escena no tiene Texto (se escribe con «> texto», que suma cuadros). El que tenía de antes (el
        // resumen que se hacía al cerrarla) queda guardado en la partida, pero no se muestra ni se usa.
        (!escSel ? "<label>" + T("app.texto") + '<textarea name="texto" rows="' + (conCuadros ? 6 : 14) + '" placeholder="' + T("app.escribi_con_libertad_usa_pnj_lugar") + '">' + esc(sel.texto) + "</textarea></label>" : "") +
        // Solo cambia lo que se le manda a la IA: apagada, no se muestra.
        (iaPrendida() ? '<label class="varios-op" title="' + T("app.si_no_marcas_ninguna_se_manda") + '"><input type="checkbox" name="siempre"' + (sel.siempre ? " checked" : "") +
          "><span>" + T("app.siempre_presente") + ' <small class="suave">' + T("app.se_le_manda_entera_a_la") + "</small></span></label>" : "") +
        pintarCuadrosContexto(sel, escSel) +
        '<div class="fila"><button class="primario">' + T("app.guardar") + "</button>" +
        (escSel ? ' <small class="suave">' + T("app.la_nota_de_una_escena_se") + "</small>" : st.borrando === sel.id
          ? " <b>" + T("app.borrar_esta_nota") + '</b> <button type="button" class="peligro" data-ctx-borrar-ok="' + esc(sel.id) + '">' + T("app.si_borrar") + '</button> <button type="button" data-ctx-borrar-no>' + T("app.cancelar") + "</button>"
          : ' <button type="button" data-ctx-borrar="' + esc(sel.id) + '">' + T("app.borrar") + "</button>") +
        (st.msg ? ' <span class="aprendido">' + esc(st.msg) + "</span>" : "") + "</div></form>" + marcasContexto(sel, st) +
        '<p class="ctx-etiquetas"><small class="suave">' + T("app.etiquetas_se_leen_al_guardar") + "</small> " +
        (ets.length ? ets.map((m) => m.existe
          ? '<a href="#" class="mencion etiqueta" data-ver-etiqueta="' + esc(m.lista) + '" data-id="' + esc(m.existe.id) + '" title="' + T("app.abrir_la_ficha") + '">' + esc(m.marca + m.nombre) + "</a>"
          : '<span class="mencion sin-anotar">' + esc(m.marca + m.nombre) + '</span> <button type="button" data-ctx-anotar="' + esc(m.lista) + '" data-nombre="' + esc(m.nombre) + '" title="' + T("app.agregarlo_a_la_lista") + '">' + T("app.anotar_2") + "</button>").join(" · ")
          : "<small class=\"suave\">" + T("app.ninguna") + "</small>") + "</p>";
    } else {
      h += '<p class="vacio">' + T("app.crea_una_nota_con_nueva_nota") + "</p>";
    }
    st.msg = "";
    const selId = st.sel;
    abrirLateral("contexto:" + (selId || ""), sel ? T("app.contexto_2", { nombreNota: nombreNota(sel) }) : T("app.contexto"), h + "</div></div></div>", () => dialogoContexto({ sel: selId }), () => {
      const t = $("#form-contexto input[name=titulo]");
      if (t && st.enfocar) { t.focus(); st.enfocar = false; }
    });
  }

  // «En el diario» de una nota de Contexto: lo que se le sumó desde la ventana de texto («>> Título: texto»,
  // «> Título: texto»), un cuadro editable por vez, del más viejo al más nuevo (se lee de arriba para abajo). Si es la nota de una escena (`escena`),
  // también sus notas «> texto» (son entradas del diario: se corrigen acá, y se borran desde el diario). Se guarda con «Guardar».
  function pintarCuadrosContexto(nota, escena) {
    const pos = new Map(App.partida.datos.diario.map((e, i) => [e.id, i]));
    const items = (nota.anotaciones || []).map((a) => ({ html: cuadroDiario(a, "actx-", "data-quitar-anot-ctx", T("app.sumada_a_esta_nota")), orden: pos.has(a.diario) ? pos.get(a.diario) : Infinity }));
    if (escena) {
      const avisoNesc = T("app.es_una_nota_del_diario_al");
      for (const e of App.partida.notasDeEscena(escena.numero)) {
        items.push({ orden: pos.get(e.id), html: '<div class="nota-escena"><textarea name="nesc-' + esc(e.id) + '" rows="3" aria-label="' + T("app.nota_de_escena") + '" data-aviso="' + esc(avisoNesc) + '">' + esc(e.texto) + "</textarea>" +
          '<small class="nota-escena-pie">' + T("app.nota_de_escena_texto", { enlaceDiario: enlaceDiario(e.id, e.escena) }) + "</small></div>" });
      }
      // Lo sumado a una ficha durante la escena (ej. «Nota de Dorvan») y las líneas del Registro (ej. de un lugar): es la
      // misma nota que en la ficha (se corrige en los dos lugares). Sin ×: se borra desde la ficha.
      for (const { lista, el, a, registro } of App.partida.anotacionesDeEscena(escena.numero)) {
        const nombre = nombreVisible(lista, el), que = registro ? T("app.registro_de") + " " : T("app.de_2", { de: textoDe(a.de) }) + " ";
        items.push({ orden: pos.has(a.diario) ? pos.get(a.diario) : Infinity, html: '<div class="nota-escena"><textarea name="' + (registro ? "freg-" : "fanot-") + esc(a.id) + '" data-lista="' + esc(lista) + '" data-el="' + esc(el.id) +
          '" rows="3" aria-label="' + esc(que + nombre) + '" data-aviso="' + esc(T("app.tambien_esta_en_la_ficha_de", { nombre })) + '">' + esc(a.texto) + "</textarea>" +
          '<small class="nota-escena-pie">' + T("app.en_su_ficha", { x: esc(que + nombre), tablasDeMensaje: tablasDeMensaje(a.diario), enlaceDiario: enlaceDiario(a.diario, a.escena) }) + "</small></div>" });
      }
      // Las tiradas que salen en «En el diario» de una ficha cuya lista lo pide (`diario_en_escena`, ej. los intercambios
      // de un conflicto). Se corrigen como en la ficha: el diario no cambia y la ficha se queda con el texto corregido
      // (desde ahí sale como lo sumado, de arriba).
      for (const { lista, el, m } of N.pistas.diarioEnEscena(App.partida, App.contenido, escena.numero, conCamposEfectivos)) {
        const nombre = nombreVisible(lista, el), que = T("app.tirada_de", { nombre });
        items.push({ orden: pos.get(m.id), html: '<div class="nota-escena"><textarea name="ecopia-' + esc(m.id) + '" data-lista="' + esc(lista) + '" data-el="' + esc(el.id) +
          '" rows="3" aria-label="' + esc(que) + '" data-aviso="' + esc(T("app.tambien_esta_en_la_ficha_de_2", { nombre })) + '">' +
          esc([m.texto, m.respuesta].filter(Boolean).join(" → ")) + "</textarea>" +
          '<small class="nota-escena-pie">' + T("app.en_su_ficha_2", { que: esc(que), tablasDeMensaje: tablasDeMensaje(m.id), enlaceDiario: enlaceDiario(m.id, m.escena) }) + "</small></div>" });
      }
    }
    if (!items.length) return "";
    items.sort((x, y) => x.orden - y.orden);
    return '<h3 class="anot-titulo">' + T("app.en_el_diario") + "</h3>" +
      '<ul class="registro en-diario">' + items.map((x) => '<li class="con-cuadro">' + x.html + "</li>").join("") + "</ul>";
  }

  // Si la nota es la de una escena, esa escena (si no, null).
  // De dónde salió un texto anotado en una ficha: `de` es "tirada" o no está (una nota).
  const textoDe = (de) => (de === "tirada" ? T("app.tirada") : de || T("app.nota_minuscula"));

  function escenaDeNota(n) {
    if (!n || !n.escena || App.partida.notaDeEscena(n.escena) !== n) return null;
    return App.partida.datos.escenas.find((s) => s.numero === n.escena) || null;
  }

  function premisaDe(n) {
    const s = escenaDeNota(n), t = s ? String(s.expectativa || "").replace(/\s+/g, " ").trim() : "";
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  // Al lado del nombre de una nota: «escena 2 · abierta» si es la nota de una escena (solo «abierta» si ya se llama
  // «Escena 2»); «escena 2» si solo es de esa escena.
  function etiquetaEscena(n, corta) {
    if (!n.escena) return "";
    const s = escenaDeNota(n), estado = s ? (s.abierta ? T("app.abierta") : T("app.cerrada")) : "";
    const yaDice = N.idioma.todos("app.escena", { escena: n.escena }).some((t) => U.normalizar(n.titulo || "") === U.normalizar(t));
    return ' <small class="suave">' + (yaDice && estado ? estado : (corta ? T("app.escena_corta", { escena: esc(n.escena) }) : T("app.escena_minuscula", { escena: esc(n.escena) })) + (estado ? " · " + estado : "")) + "</small>";
  }

  // Arriba de la nota de una escena: cómo empezó, si está abierta, cuándo y «↩ ver en el diario» al comienzo.
  function pintarCabeceraEscena(s) {
    const fecha = (iso) => { try { return new Date(iso).toLocaleString(N.idioma.region(), { dateStyle: "short", timeStyle: "short" }); } catch (_) { return ""; } };
    const apertura = App.partida.datos.diario.find((x) => x.tipo === "escena" && x.escena === s.numero);
    return '<p class="ctx-escena"><small class="suave">' + T("app.escena_2", { numero: esc(s.numero) }) + (s.tipo ? " · " + esc(s.tipo) : "") + " · " + (s.abierta ? T("app.abierta") : T("app.cerrada")) +
      (s.inicio ? " · " + T("app.empezo", { fecha: esc(fecha(s.inicio)) }) : "") + (s.fin ? " · " + T("app.termino", { fecha: esc(fecha(s.fin)) }) : "") + "</small>" +
      (apertura ? " " + enlaceDiario(apertura.id, s.numero, T("app.ver_en_el_diario")) : "") + "</p>";
  }

  // Corrige una nota del diario («> texto») con lo escrito en su cuadro (en Contexto o en una ficha). Vacía o sin
  // cambios, no hace nada (para borrarla, desde el diario). Devuelve si cambió.
  function corregirNotaDiario(n, campo) {
    const p = App.partida, texto = campo ? campo.value.trim() : "";
    if (!n || n.tipo !== "nota" || !texto || texto === n.texto) return false;
    for (const m of N.interprete.menciones(texto, App.contenido, p)) p.mencionar(m.lista, m.nombre);
    p.editarNota(n.id, texto, N.interprete.sugerencias(texto, App.contenido, p).concat(sugerenciaMarcas(texto)));
    return true;
  }

  // Un cuadro editable con algo sumado desde el diario (a una ficha o a una nota de Contexto): el texto, la escena,
  // «↩ ver en el diario» y una × para borrarlo. `prefijo`: comienzo del name del cuadro (se lee al guardar);
  // `quitar`: el atributo del botón ×; `marca`: qué es, al pie (ej. «sumada a la ficha»); `aviso`: el cartel que sale al
  // cambiar el texto, si la nota también está en otro lado; `significado`: la interpretación de la tirada de la que salió,
  // si hay que mostrarla (debajo del cuadro, solo para leer).
  function cuadroDiario(a, prefijo, quitar, marca, aviso, significado) {
    return '<div class="nota-escena"><textarea name="' + prefijo + esc(a.id) + '" rows="3" aria-label="' + T("app.nota_3", { marca: esc(marca) }) + '"' + (aviso ? ' data-aviso="' + esc(aviso) + '"' : "") + ">" + esc(a.texto) + "</textarea>" + htmlSignificado(significado) +
      '<small class="nota-escena-pie">' + (a.escena ? T("app.escena", { escena: esc(a.escena) }) + " · " : "") + esc(marca) + " · " + tablasDeMensaje(a.diario) + enlaceDiario(a.diario, a.escena) +
      ' <button type="button" class="borrar" ' + quitar + '="' + esc(a.id) + '" title="' + T("app.borrar_esta_nota_el_mensaje_del") + '">×</button></small></div>';
  }

  // «En el diario» de una ficha: todo lo del diario que tiene que ver con el elemento, del más viejo al más nuevo (como
  // en Contexto: se lee de arriba para abajo). Los más viejos quedan plegados arriba, en «Ver N anteriores».
  // Lo que se le sumó a propósito («@PNJ: texto», «¿Anotar en…?», un evento) es un cuadro editable (va dentro del
  // formulario de la ficha: se guarda con «Guardar»); los demás mensajes que lo nombran, un cuadro igual pero sin ×
  // (las notas se corrigen ahí; las tiradas y lo demás, de solo lectura).
  // La interpretación de una tirada se ve debajo de su cuadro, fuera de él: así, al corregir el cuadro, no se copia a la
  // ficha. Vive solo en la entrada del diario, y se cambia ahí.
  function pintarEnDiario(lista, el) {
    const p = App.partida, diario = p.datos.diario;
    const pos = new Map(diario.map((e, i) => [e.id, i])), porId = new Map(diario.map((e) => [e.id, e]));
    const apariciones = N.pistas.apariciones(p, App.contenido, lista, el.id);
    const items = [], vistos = new Set();
    // Un cuadro que salió de una tirada muestra también su interpretación si lo nombra (o si el cuadro es la tirada
    // corregida). Una sola vez, aunque de esa tirada hayan salido varios cuadros.
    const enSignificado = new Set(apariciones.filter((m) => m.enSignificado).map((m) => m.id));
    for (const a of el.anotaciones || []) {
      const e = porId.get(a.diario);
      const significado = e && !e.descartada && !vistos.has(e.id) && (a.de === "tirada" || enSignificado.has(e.id)) ? e.significado : "";
      items.push({ cuadro: a, significado, orden: e ? pos.get(e.id) : Infinity });
      if (a.diario) vistos.add(a.diario);
    }
    // Lo sumado antes de que existieran los cuadros y que no se pudo separar de las notas (ej. porque se editó).
    for (const e of diario) {
      if (e.notaDe && e.notaDe.lista === lista && e.notaDe.id === el.id && !e.descartada && !vistos.has(e.id)) { items.push({ viejo: e, orden: pos.get(e.id) }); vistos.add(e.id); }
    }
    // Un mensaje que propone «¿Anotar en…?» este elemento (ej. un evento que afecta al hilo) no sale solo por nombrarlo:
    // entra recién cuando se anota (como cuadro sumado). Si se descarta con ×, tampoco. Si lo nombra la interpretación, sí
    // sale: eso lo escribió el jugador.
    // Una nota que movió este marcador («¿Mover !Hilo con esta nota?») ya está en la nota del avance: no se repite.
    const propone = (id) => { const e = diario[pos.get(id)]; return !!(e && (e.sugerencias || []).some((s) => s.lista === lista && s.id === el.id && (s.tipo === "nota-en" || (s.tipo === "mover" && s.estado === "anotada")))); };
    for (const m of apariciones) if (!vistos.has(m.id) && (m.enSignificado || !propone(m.id))) items.push({ m, orden: pos.get(m.id) });
    // Lo sumado a la ficha de otro (ej. una nota de Dorvan que dice «@Ilvar») o a su Registro: no está en el diario.
    for (const o of N.pistas.anotacionesQueNombran(p, App.contenido, lista, el.id)) items.push({ otra: o, orden: pos.has(o.a.diario) ? pos.get(o.a.diario) : Infinity });
    if (!items.length) return "";
    items.sort((x, y) => x.orden - y.orden);
    // Todo se ve como el cuadro de lo sumado: el texto entero y, al pie, la escena, qué es y «↩ ver en el diario».
    // Las notas del jugador que lo nombran se corrigen acá (cambia el mensaje del diario, como las notas de escena en
    // Contexto); lo demás (tiradas, avisos, lo de Contexto, lo sumado antes de los cuadros) es de solo lectura. Sin ×:
    // salen porque el mensaje lo nombra.
    const pie = (escena, marca, id) => '<small class="nota-escena-pie">' + (escena ? T("app.escena", { escena: esc(escena) }) + " · " : "") + esc(marca) + " · " + tablasDeMensaje(id) + enlaceDiario(id, escena) + "</small>";
    // Lo que no es una nota del jugador (una tirada, un comienzo, lo de Contexto) también se corrige acá, pero el diario
    // no cambia: al guardar, la ficha se queda con una copia corregida (un cuadro «sumado», con su ×; ver «copia-»).
    const avisoCopia = T("app.el_diario_no_cambia_al_guardar");
    const lectura = (texto, escena, marca, id, significado) => '<div class="nota-escena"><textarea name="copia-' + esc(id) + '" data-escena="' + esc(escena || "") + '" data-de="' + esc(marca) +
      '" rows="3" aria-label="' + esc(marca) + '" data-aviso="' + esc(avisoCopia) + '">' + esc(texto) + "</textarea>" + htmlSignificado(significado) + pie(escena, marca, id) + "</div>";
    const tipoTexto = (m) => (m.tipo === "nota" ? T("app.nota_que_lo_nombra") : m.tipo === "jugada" ? T("app.tirada") : m.tipo === "escena" ? T("app.comienzo") : T("app.contexto_3", { titulo: m.titulo }));
    // El cartel de los cuadros que también están en otro lado (sale al cambiar el texto).
    const enEscena = (n) => (n && p.notaDeEscena(n) ? T("app.la_nota_de_la_escena_contexto", { n }) : "");
    const avisoAnot = (a) => (enEscena(a.escena) ? T("app.tambien_esta_en_al_guardar_cambia", { enEscena: enEscena(a.escena) }) : "");
    const avisoNota = (e) => (e.deEscena && enEscena(e.escena) ? T("app.tambien_esta_en_el_diario_y", { enEscena: enEscena(e.escena) }) : T("app.es_una_nota_del_diario_al_2"));
    const li = (x) => {
      if (x.cuadro) return '<li class="con-cuadro">' + cuadroDiario(x.cuadro, "anot-", "data-quitar-anotacion", x.cuadro.de ? T("app.texto_corregido_en_la_ficha", { de: textoDe(x.cuadro.de) }) : T("app.sumada_a_la_ficha"), avisoAnot(x.cuadro), x.significado) + "</li>";
      if (x.viejo) return '<li class="con-cuadro">' + lectura(x.viejo.agregado, x.viejo.escena, T("app.nota_sumada"), x.viejo.id) + "</li>";
      if (x.otra) {
        // Es la misma nota que en la otra ficha (y en la nota de su escena): se corrige acá y cambia en todos lados.
        const { lista: lo, el: eo, a, registro } = x.otra, nombre = nombreVisible(lo, eo), que = (registro ? T("app.registro_de") + " " : T("app.nota_de_2") + " ") + nombre;
        const aviso = T("app.tambien_esta_en_la_ficha_de_3", { nombre, x: (enEscena(a.escena) ? " " + T("app.y_en", { enEscena: enEscena(a.escena) }) : "") });
        return '<li class="con-cuadro"><div class="nota-escena"><textarea name="' + (registro ? "freg-" : "fanot-") + esc(a.id) + '" data-lista="' + esc(lo) + '" data-el="' + esc(eo.id) +
          '" rows="3" aria-label="' + esc(que) + '" data-aviso="' + esc(aviso) + '">' + esc(a.texto) + "</textarea>" + pie(a.escena, T("app.en_su_ficha_3", { que }), a.diario) + "</div></li>";
      }
      const m = x.m, e = porId.get(m.id);
      if (m.tipo === "nota" && e && e.tipo === "nota" && !e.aviso) {
        return '<li class="con-cuadro"><div class="nota-escena"><textarea name="ndia-' + esc(m.id) + '" rows="3" aria-label="' + T("app.nota_del_diario_que_lo_nombra") + '" data-aviso="' + esc(avisoNota(e)) + '">' + esc(e.texto) + "</textarea>" +
          pie(m.escena, tipoTexto(m), m.id) + "</div></li>";
      }
      return '<li class="con-cuadro">' + lectura(m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto, m.escena, tipoTexto(m), m.id, m.significado) + "</li>";
    };
    // Dos grupos: «Sobre…» es lo sumado a la ficha y lo que lo nombra con su símbolo («@Ilvar», «#Valdura»: el jugador lo
    // marcó porque habla de él); «Lo nombran» es lo que solo dice el nombre, plegado (suele ser relleno para esta ficha).
    const marca = (t) => N.pistas.loMarca(p, App.contenido, t, lista, el.id);
    const esSobre = (x) => {
      if (x.viejo) return true;
      if (x.cuadro) return !x.cuadro.de || marca(x.cuadro.texto) || marca(x.significado);   // una copia corregida de una tirada sigue la regla de su texto
      if (x.otra) return marca(x.otra.a.texto);
      return marca(x.m.tipo === "jugada" ? [x.m.texto, x.m.respuesta, x.m.significado].filter(Boolean).join(" → ") : [x.m.titulo, x.m.texto].filter(Boolean).join(" "));
    };
    const sobre = items.filter(esSobre), nombran = items.filter((x) => !esSobre(x));
    const VISIBLES = 8;
    const corte = Math.max(0, sobre.length - VISIBLES);
    const resto = sobre.slice(0, corte), cuadrosResto = resto.filter((x) => x.cuadro).length;
    return '<h3 class="anot-titulo">' + T("app.sobre", { nombreVisible: esc(nombreVisible(lista, el)) }) + "</h3>" +
      (sobre.length ? "" : '<p class="anot-vacio suave"><small>' + T("app.nada_todavia_aca_va_lo_que") + "</small></p>") +
      (resto.length ? "<details><summary>" + T("app.ver_anterior", { nResto: resto.length }) + (cuadrosResto ? " (" + cuadrosResto + (cuadrosResto === 1 ? " " + T("app.nota_sumada") : " " + T("app.notas_sumadas")) + ")" : "") +
        '</summary><ul class="registro en-diario">' + resto.map(li).join("") + "</ul></details>" : "") +
      (sobre.length ? '<ul class="registro en-diario">' + sobre.slice(corte).map(li).join("") + "</ul>" : "") +
      (nombran.length ? '<details class="lo-nombran"><summary title="' + T("app.mensajes_que_dicen_el_nombre_sin") + '">' + T("app.lo_nombran", { nNombran: nombran.length }) + "</summary>" +
        '<ul class="registro en-diario">' + nombran.map(li).join("") + "</ul></details>" : "");
  }

  // Las notas de contexto que nombran a un elemento de una lista (para su ficha).
  function pintarNotasQueNombran(lista, el) {
    const notas = App.partida.notasContexto().filter((n) => Array.from(etiquetasNota(n).values()).some((m) => m.lista === lista && m.existe && m.existe.id === el.id));
    if (!notas.length) return "";
    return "<h3>" + T("app.en_el_contexto") + '</h3><ul class="ctx-nombran">' + notas.map((n) => '<li><button type="button" class="enlace" data-ctx-abrir="' + esc(n.id) + '">' + esc(nombreNota(n)) + "</button></li>").join("") + "</ul>";
  }

  // El paso `contexto` de un procedimiento: ventana con un borrador para corregir y guardar (o omitir).
  function pedirContexto({ titulo, texto }) {
    return new Promise((resolver) => {
      const d = $("#dialogo");
      let hecho = false;
      const fin = (r) => { if (hecho) return; hecho = true; d.removeEventListener("close", alCerrar); App.pedirCtx = null; resolver(r); };
      const alCerrar = () => fin(null);
      const ayuda = T("app.este_borrador_junta_lo_anotado_sin");
      abrirDialogo('<div class="dlg-ctx-pedir"><h2>' + T("app.guardar_en_contexto") + '</h2><p class="ayuda">' + ayuda + "</p>" +
        '<form id="form-ctx-pedir"><label>' + T("app.titulo") + '<input name="titulo" value="' + esc(titulo) + '"></label>' +
        "<label>" + T("app.texto") + '<textarea name="texto" rows="12">' + esc(texto) + '</textarea></label>' +
        '<div class="fila"><button class="primario">' + T("app.guardar_en_contexto") + '</button> <button type="button" data-ctx-omitir>' + T("app.omitir") + "</button></div></form></div>",
      () => { const t = $("#form-ctx-pedir textarea"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
      d.addEventListener("close", alCerrar);
      App.pedirCtx = { fin };
    });
  }

  // Una sección del panel abierta al lado del registro (⤢). Se actualiza sola cuando cambia la partida.
  function expandirSeccion(clave) {
    if (clave === "contexto") { dialogoContexto(); return; }
    if (clave === "conexiones") { dialogoConexiones(); return; }
    const s = (App.secciones || {})[clave];
    if (!s) return false;
    const tmp = document.createElement("div");
    tmp.innerHTML = s.titulo;
    tmp.querySelectorAll(".marca, button").forEach((x) => x.remove());   // sin la marca (@) ni el botón «?»
    abrirLateral("seccion:" + clave, (tmp.textContent || clave).trim(), '<div class="dlg-seccion" data-clave="' + esc(clave) + '"><h2>' + s.titulo + "</h2>" + s.contenido + "</div>", () => expandirSeccion(clave));
  }

  // Colores de los paneles de los paquetes. Si el paquete declara `color` (#rrggbb) en la lista, o en el paquete para sus valores, se usa.
  // Si no, se reparte la paleta en orden y, al terminarse, se vuelve a empezar. Se calcula sobre todos los paneles (no solo los
  // visibles), así la búsqueda no cambia los colores.
  const PALETA_PANELES = ["#7fc4e4", "#f0a060", "#9ed36a", "#e68ac0", "#e0b25a", "#b9a5e8", "#6fd0c0", "#e08a8a"];
  function asignarColoresPanel(c) {
    const claves = [];
    const pids = new Set(Object.values(c.estado.valores).map((d) => d.paquete));
    for (const pid of pids) { const d = paqueteDe(pid); claves.push(["valores:" + pid, d && d.color]); }
    for (const [k, def] of Object.entries(c.estado.listas)) claves.push(["lista:" + k, def.color]);
    const valido = (x) => typeof x === "string" && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(x);
    const res = {};
    let i = 0;
    for (const [clave, declarado] of claves) res[clave] = valido(declarado) ? declarado : PALETA_PANELES[i++ % PALETA_PANELES.length];
    return res;
  }

  // Lista con `agrupar` (ej. los Marcadores de progreso por subtipo): los elementos van en el orden de los valores de ese
  // campo, con una línea fina con el nombre del grupo (`grupo` del valor, o su `texto`) antes de cada uno.
  function pintarAgrupados(lista, def, items, pintar) {
    const cd = (def.campos || {})[def.agrupar] || {};
    const vals = (cd.valores || []).map((v) => U.esObjeto(v) ? v : { id: String(v), texto: String(v) });
    const pos = (it) => { const i = vals.findIndex((v) => String(v.id) === valorEfectivo(lista, it.campos, def.agrupar)); return i < 0 ? vals.length : i; };
    const orden = items.map((it, i) => ({ it, i, g: pos(it) })).sort((a, b) => a.g - b.g || a.i - b.i);
    let h = "", ant = null;
    for (const x of orden) {
      if (x.g !== ant) {
        const v = vals[x.g];
        h += '<li class="separador-grupo" aria-hidden="true"><span>' + esc(v ? v.grupo || v.texto || v.id : T("app.otros")) + "</span></li>";
        ant = x.g;
      }
      h += pintar(x.it);
    }
    return h;
  }

  function pintarPanel() {
    const c = App.contenido, p = App.partida;
    App.coloresPanel = asignarColoresPanel(c);
    App.secciones = {};
    App.coincidenciasPanel = 0;
    const palabras = palabrasBusqueda(); // con una búsqueda activa solo se ven las secciones con coincidencias
    let h = "";
    h += pintarSeccionContexto();
    h += pintarSeccionConexiones();

    // Los valores, agrupados por el paquete que los declara.
    const grupos = new Map();
    for (const def of palabras.length ? [] : Object.values(c.estado.valores)) {
      if (!grupos.has(def.paquete)) grupos.set(def.paquete, []);
      grupos.get(def.paquete).push(def);
    }
    for (const [pid, defs] of grupos) {
      let cont = "";
      for (const def of defs) {
        const k = def.id, nombre = def.texto || k;
        // Un valor de la mazmorra donde estás, si no hay ninguna o todavía no se tiró: no hay nada que subir o bajar.
        const sin = p.sinValor(k), no = sin ? " disabled" : "";
        cont += '<div class="valor"><span class="nombre-valor"' + atributoTitulo(def.descripcion) + ">" + esc(nombre) + '</span><div class="contador">' +
          '<button data-valor="' + esc(k) + '" data-delta="-1" title="' + T("app.bajar_2") + '" aria-label="' + T("app.bajar", { nombre: esc(nombre) }) + '"' + no + '>−</button>' +
          '<span class="numero">' + esc(sin ? "—" : p.valor(k, def)) + "</span>" +
          '<button data-valor="' + esc(k) + '" data-delta="1" title="' + T("app.subir_2") + '" aria-label="' + T("app.subir", { nombre: esc(nombre) }) + '"' + no + '>+</button></div></div>';
      }
      const d = paqueteDe(pid);
      h += seccionPanel("valores:" + pid, esc(nombreCorto(pid)), cont, { clase: "valores", titulo: d && d.nombre, plegada: defs.every((x) => x.plegado) });
    }

    for (const [k, def] of Object.entries(c.estado.listas)) {
      // Los tachados van al final (en cada grupo y entre los hijos), sin cambiar el orden de los demás.
      const todos = p.lista(k).slice().sort((a, b) => (a.cerrado ? 1 : 0) - (b.cerrado ? 1 : 0));
      // El jugador puede ocultar los tachados de cada lista (botón de la cabecera, se recuerda). Buscando se ven igual.
      const nTachados = todos.filter((x) => x.cerrado).length;
      const ocultos = !!nTachados && !palabras.length && !!(App.prefs.ocultarTachados || {})[k];
      const items = ocultos ? todos.filter((x) => !x.cerrado) : todos;
      const campos = camposElegibles(k);
      const ckPadre = campoPadre(k);
      // Otras listas que apuntan a esta (ej. los PNJs que tienen a un lugar como «Lugar»): se muestran en cada elemento.
      const apuntan = [];
      for (const [k2, def2] of Object.entries(c.estado.listas)) {
        for (const [ck2, cd2] of Object.entries(def2.campos || {})) {
          if (cd2.tipo === "lista" && cd2.lista === k && k2 !== k) apuntan.push({ lista: k2, campo: ck2, texto: def2.texto || k2 });
        }
      }
      const nombresQueApuntan = (a, it) => p.lista(a.lista).filter((x) => !x.cerrado && (x.campos || {})[a.campo] === it.id).map((x) => x.nombre);
      // Búsqueda: los que coinciden, más los lugares que los contienen (para que se vea dónde están).
      let visibles = null;
      if (palabras.length) {
        visibles = new Set(items.filter((it) => coincideBusqueda(textoBusquedaItem(k, it, campos, apuntan.flatMap((a) => nombresQueApuntan(a, it))), palabras)).map((it) => it.id));
        if (!visibles.size) continue;
        App.coincidenciasPanel += visibles.size;
        if (ckPadre) {
          for (const id of Array.from(visibles)) {
            let el = items.find((x) => x.id === id);
            const visto = new Set();
            while (el && !visto.has(el.id)) {
              visto.add(el.id);
              el = items.find((x) => x.id === (el.campos || {})[ckPadre]);
              if (el) visibles.add(el.id);
            }
          }
        }
      }
      // (Los campos de texto libre —ej. «Cómo es»— no se ven en el panel: se editan en la ficha.)
      const pintarItem = (it, visitados) => {
        const relPanel = campos.filter(([, cd]) => cd.tipo === "relaciones" && cd.panel_con && cd.panel !== false && !it.cerrado).map(([ck, cd]) => relacionPanel(k, it, ck, cd));
        let li = '<li class="' + (it.cerrado ? "cerrado" : "") + '"><span class="nombre" data-editar="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + T("app.editar") + '">' + esc(nombreVisible(k, it)) + "</span>" +
          campos.filter(([ck, cd]) => cd.tipo === "barra" && cd.panel !== false && !it.cerrado && campoVisible(k, ck, it.campos)).map(([ck, cd]) => barraHtml(k, it, ck, cd)).join("") +
          relPanel.map((r) => r.sel).join("") +
          campos.filter(([ck, cd]) => cd.tipo !== "varios" && cd.tipo !== "relaciones" && cd.tipo !== "texto" && cd.tipo !== "barra" && cd.panel !== false && !cd.antes_del_nombre && campoVisible(k, ck, it.campos)).map(([ck, cd]) => {
            const v = (it.campos || {})[ck];
            const sinDato = (v === undefined || v === null || v === "") && !cd.defecto;
            return selectCampo(ck, cd, valorEfectivo(k, it.campos, ck),'class="campo' + (sinDato ? " sin-dato" : "") + '" data-campo-lista="' + esc(k) + '" data-id="' + esc(it.id) + '" data-campo="' + esc(ck) + '"', true, { lista: k, id: it.id }, items.length > 40);
          }).join("") +
          (def.registro && def.registro.texto ? '<button class="reg' + ((it.registro || []).length ? "" : " sin-dato") + '" data-editar="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + esc(def.registro.texto || T("app.registro")) + '">' + ((it.registro || []).length || "+") + " 📖</button>" : "") +
          '<span class="acciones"><button data-cerrar="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + (it.cerrado ? T("app.reabrir") : T("app.tachar_sale_de_la_lista")) + '">' + (it.cerrado ? "↺" : "✓") + "</button></span>";
        // Las notas y las conexiones (amigos, enemigos, etc.) de cada elemento no se muestran en el panel: se ven y editan en su ficha.
        // Solo quedan las líneas de «quién está acá» (ej. los PNJs de un lugar) y la relación con varios PJs.
        for (const r of relPanel) li += r.linea;
        for (const a of apuntan) {
          const nombres = nombresQueApuntan(a, it);
          if (nombres.length) li += '<span class="notas rel" title="' + esc(a.texto) + ": " + esc(nombres.join(", ")) + '">' + esc(a.texto) + ": " + esc(nombres.join(", ")) + "</span>";
        }
        // Capacidad declarada por el paquete (ej. «Puntos de interés: 3/12» en un asentamiento con tamaño).
        const cap = def.capacidad && !it.cerrado ? App.partida.capacidad(k, it, def) : null;
        if (cap) li += '<span class="notas rel' + (cap.llena ? " llena" : "") + '" title="' + esc((def.capacidad.texto || T("app.capacidad")) + (cap.llena ? T("app.llena_tacha_un_lugar_de_adentro") : T("app.quedan", { libres: cap.libres }))) + '">' + esc(def.capacidad.texto || T("app.capacidad")) + ": " + cap.usados + "/" + cap.max + (cap.llena ? " · llena" : "") + "</span>";
        const hijos =ckPadre ? items.filter((x) => (x.campos || {})[ckPadre] === it.id && !visitados.has(x.id) && (!visibles || visibles.has(x.id))) : [];
        if (hijos.length) {
          const v2 = new Set(visitados).add(it.id);
          li += '<ul class="hijos">' + hijos.map((x) => pintarItem(x, v2)).join("") + "</ul>";
        }
        return li + "</li>";
      };
      // Con jerarquía, arriba van los que no están dentro de otro que exista (o que quedó huérfano).
      const enLista = visibles ? items.filter((x) => visibles.has(x.id)) : items;
      const raices = ckPadre ? enLista.filter((x) => !enLista.some((y) => y.id !== x.id && y.id === (x.campos || {})[ckPadre])) : enLista;
      // El botón del mapa va arriba: con la lista larga, abajo habría que desplazarse mucho.
      let cont = (def.mapa && def.mapa.texto && def.mapa.campo ? '<button type="button" class="mapa-btn" data-mapa="' + esc(k) + '" title="' + T("app.ver_las_casillas_con_codigo_en") + '">🗺 ' + esc(def.mapa.texto || T("app.mapa")) + "</button>" : "") +
        "<ul>" + (def.agrupar && !ckPadre ? pintarAgrupados(k, def, raices, (it) => pintarItem(it, new Set([it.id]))) : raices.map((it) => pintarItem(it, new Set([it.id]))).join(""));
      // Con los tachados ocultos no se agrega un aviso: ya lo dice el ojo tachado de la cabecera (pedido del jugador).
      if (!todos.length) cont += '<li class="vacio">' + T("app.vacia") + "</li>";
      cont += "</ul>";
      const abiertos = items.filter((it) => !it.cerrado).length;
      h += seccionPanel("lista:" + k, esc(def.texto || k) + (def.mencion ? ' <span class="marca">' + esc(def.mencion) + "</span>" : "") + N.ayuda.boton("lista:" + k), cont,
        { clase: "lista", forzada: !!visibles, mapa: def.mapa && def.mapa.texto && def.mapa.campo ? { lista: k, texto: def.mapa.texto || T("app.mapa") } : null, agregar: visibles ? "" : k, titulo: def.descripcion || (def.mencion ? T("app.escribi_nombre_en_un_mensaje_para", { mencion: def.mencion }) : ""),
          resumen: visibles ? enLista.length + "/" + items.length : abiertos ? String(abiertos) : "",
          tachados: nTachados && !visibles ? { lista: k, n: nTachados, ocultos } : null });
    }
    if (palabras.length && !App.coincidenciasPanel) h += '<p class="vacio">' + T("app.nada_coincide_con", { busqueda: esc(App.busqueda.trim()) }) + "</p>";

    if (c.avisos.length && !palabras.length) {
      h += '<section class="avisos"><h2>' + T("app.avisos_de_paquetes") + "</h2><p>" + T("app.aviso_s", { nAvisos: c.avisos.length }) + ' <button data-accion="paquetes">' + T("app.ver") + "</button></p></section>";
    }
    $("#panel-cuerpo").innerHTML = h;
    // Una sección abierta al lado del registro (⤢) se mantiene al día con los cambios (también con la búsqueda del panel).
    const ex = document.querySelector("#lateral:not([hidden]) .dlg-seccion");
    if (ex && App.secciones[ex.dataset.clave] && !ex.closest("#lateral-contenido").querySelector("form[data-sucio]")) ex.innerHTML = "<h2>" + App.secciones[ex.dataset.clave].titulo + "</h2>" + App.secciones[ex.dataset.clave].contenido;
  }

  // ---------- Atajos: un menú por paquete, más los fijados en la barra ----------

  function claveAtajo(a) {
    return a.paquete + ":" + a.texto;
  }

  function descripcionAtajo(a) {
    const it = a.intencion ? intencionDe(a.intencion) : null;
    return a.descripcion || (it && (it.descripcion || it.texto)) || "";
  }

  // Lo que tira un atajo (sale del procedimiento, ver N.tiradasDe): las tablas y los procedimientos que usa, en orden.
  function tiradasAtajo(a) {
    const it = a.intencion ? intencionDe(a.intencion) : null;
    const proc = a.procedimiento || (it && it.procedimiento);
    if (!proc) return [];
    try { return N.tiradasDe(App.contenido, proc, App.partida ? App.partida.datos.opciones : null); } catch (e) { return []; }
  }

  // Desplegable (cerrado) debajo del atajo; va fuera de su botón para que abrirlo no lo lance.
  function tiradasHtml(a) {
    const l = tiradasAtajo(a);
    if (!l.length) return "";
    return '<details class="tira"><summary>' + T("app.que_tira", { nL: l.length }) + "</summary><div>" + l.map(fichaTira).join(" ") + "</div></details>";
  }
  // Una ficha de «Qué tira»: las tablas se abren en la ventana Tablas; los procedimientos (borde punteado) despliegan
  // debajo qué hacen y qué tiran ellos (ver alternarTiraProc).
  function fichaTira(x) {
    return '<span class="ref-ficha' + (x.tipo === "procedimiento" ? " ref-proc" : " ref-tabla") + '"' +
      (x.tipo === "procedimiento" ? ' data-ver-proc="' + esc(x.id) + '" title="' + T("app.otro_procedimiento_toca_para_ver_que") + '"' : ' data-abrir-tabla="' + esc(x.id) + '" title="' + T("app.ver_la_tabla_2") + '"') + ">" + esc(x.nombre) +
      (x.siempre ? "" : " <em>" + T("app.a_veces") + "</em>") + "</span>";
  }
  function alternarTiraProc(ficha) {
    const id = ficha.dataset.verProc, caja = ficha.parentElement;
    const ya = [...caja.children].find((e) => e.classList.contains("tira-sub") && e.dataset.de === id);
    if (ya) { ya.remove(); ficha.classList.remove("abierta"); return; }
    const p = App.contenido.procedimientos[id];
    if (!p) return;
    let l = [];
    try { l = N.tiradasDe(App.contenido, id, App.partida ? App.partida.datos.opciones : null); } catch (e) { l = []; }
    const div = document.createElement("div");
    div.className = "tira-sub";
    div.dataset.de = id;
    div.innerHTML = "<b>" + esc(p.nombre || id) + "</b>" + (p.descripcion ? ": " + descHtml(p.descripcion) : "") +
      "<div>" + (l.length ? l.map(fichaTira).join(" ") : '<span class="suave">' + T("app.no_tira_tablas") + "</span>") + "</div>";
    // Debajo de la fila de fichas (o del último desplegado), así se pueden abrir varios niveles.
    caja.appendChild(div);
    ficha.classList.add("abierta");
  }

  function tiradasTexto(a) {
    const l = tiradasAtajo(a);
    return l.length ? T("app.tira") + " " + l.map((x) => x.nombre + (x.siempre ? "" : " " + T("app.a_veces_2"))).join(" · ") : "";
  }

  // Cartel al pasar el mouse por un botón de la barra: la descripción y lo que tira.
  function tituloAtajo(a) {
    return [descripcionAtajo(a), tiradasTexto(a)].filter(Boolean).join("\n\n");
  }

  // Claves de los atajos fijados. Mientras el jugador no eligió ninguno, los que el paquete marca como destacados.
  function clavesFijas() {
    if (Array.isArray(App.prefs.favoritos)) return App.prefs.favoritos;
    return App.contenido.interprete.atajos.filter((a) => a.destacado).map(claveAtajo);
  }

  function cerrarMenus(salvo) {
    for (const m of document.querySelectorAll(".menu-atajos[open]")) if (m !== salvo) m.open = false;
  }

  // Grupo de un atajo en la «Vista por grupos»: el que eligió el jugador (preferencia de este navegador; "" = Otros)
  // o, si no eligió, el `grupo` que declara el paquete. Sin ninguno: "" (se muestra como «Otros»).
  const NOMBRE_OTROS = T("app.otros");

  function grupoDeAtajo(a) {
    const m = App.prefs.gruposAtajos;
    const k = claveAtajo(a);
    if (m && Object.prototype.hasOwnProperty.call(m, k)) return m[k];
    return a.grupo || "";
  }

  function vistaAtajos() {
    return App.prefs.vistaAtajos === "grupos" ? "grupos" : "fuente";
  }

  // Un atajo dentro de un menú. `origen`: en la vista por grupos, de qué paquete viene.
  function itemAtajo(a, i, fijo, origen) {
    const mover = App.moviendo === i;
    return '<div class="item"><button type="button" data-atajo="' + i + '"><span>' + esc(a.texto) +
      (origen ? ' <em class="origen">' + esc(nombreCorto(a.paquete)) + "</em>" : "") + "</span><small>" + descHtml(descripcionAtajo(a)) + "</small></button>" +
      '<button type="button" class="fijar' + (fijo ? " activa" : "") + '" data-fijar="' + i + '" aria-pressed="' + fijo + '" title="' +
      (fijo ? T("app.sacar_de_la_barra") : T("app.fijar_en_la_barra_a_un")) + '">' + (fijo ? "★" : "☆") + "</button>" +
      '<button type="button" class="fijar' + (mover ? " activa" : "") + '" data-mover="' + i + '" aria-pressed="' + mover + '" title="' + T("app.cambiar_de_grupo") + '">⇄</button></div>' + tiradasHtml(a) +
      (mover ? selectorGrupo(a, i) : "");
  }

  // Desplegable para pasar un atajo a otro grupo (existente, «Otros», uno nuevo o el original del paquete).
  function selectorGrupo(a, i) {
    const atajos = App.contenido.interprete.atajos;
    const nombres = [];
    for (const x of atajos) { const g = grupoDeAtajo(x); if (g && !nombres.includes(g)) nombres.push(g); }
    if (a.grupo && !nombres.includes(a.grupo)) nombres.push(a.grupo);
    const actual = grupoDeAtajo(a);
    const m = App.prefs.gruposAtajos;
    const cambiado = !!m && Object.prototype.hasOwnProperty.call(m, claveAtajo(a));
    const op = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? " selected" : "") + ">" + esc(t) + "</option>";
    let h = nombres.map((g) => op("g:" + g, g, g === actual)).join("") + op("otros", T("app.sin_grupo", { NOMBRE_OTROS }), !actual) + op("nuevo", T("app.grupo_nuevo"), false);
    if (cambiado) h += op("orig", T("app.volver_al_original", { grupo: (a.grupo || NOMBRE_OTROS) }), false);
    return '<div class="mover"><label>' + T("app.grupo") + ' <select data-mover-sel="' + i + '" aria-label="' + T("app.grupo_de", { texto: esc(a.texto) }) + '">' + h + "</select></label></div>";
  }

  function pintarAtajos(abierto) {
    if (abierto === undefined) abierto = App.menuAbierto;
    const atajos = App.contenido.interprete.atajos;
    const fijas = clavesFijas();
    const fijos = fijas.map((k) => atajos.findIndex((a) => claveAtajo(a) === k)).filter((i) => i >= 0);
    const vista = vistaAtajos();
    let h = fijos.map((i) => '<button type="button" data-atajo="' + i + '"' + atributoTitulo(tituloAtajo(atajos[i])) + ">" + esc(atajos[i].texto) + "</button>").join("");
    const menus = new Map(); // clave del menú → { titulo, tip, indices }
    const meter = (clave, titulo, tip, i) => {
      if (!menus.has(clave)) menus.set(clave, { titulo, tip, indices: [] });
      menus.get(clave).indices.push(i);
    };
    atajos.forEach((a, i) => {
      if (vista === "grupos") { const g = grupoDeAtajo(a); meter("g:" + g, g || NOMBRE_OTROS, g ? T("app.grupo_2", { g }) : T("app.atajos_sin_grupo"), i); }
      else { const d = paqueteDe(a.paquete); meter("f:" + a.paquete, nombreCorto(a.paquete), (d && d.nombre) || a.paquete, i); }
    });
    // Por grupos, «Otros» va al final.
    const claves = [...menus.keys()];
    if (vista === "grupos" && menus.has("g:")) { claves.splice(claves.indexOf("g:"), 1); claves.push("g:"); }
    if (fijos.length && menus.size) h += '<span class="separador" aria-hidden="true"></span>';
    for (const clave of claves) {
      const m = menus.get(clave);
      h += '<details class="menu-atajos" data-menu="' + esc(clave) + '"' + (clave === abierto ? " open" : "") + '><summary title="' + esc(m.tip) + '">' + esc(m.titulo) + '</summary><div class="menu">';
      // Filtro del menú: deja solo las opciones con esas palabras (en el nombre, el grupo, la descripción o lo que tira).
      h += '<input type="search" class="filtro-menu" data-filtro-menu placeholder="' + T("app.filtrar_ej_lugar", { titulo: esc(m.titulo) }) + '" aria-label="' + T("app.filtrar_las_opciones_de", { titulo: esc(m.titulo) }) +
        '" autocomplete="off" value="' + esc((App.filtrosMenu || {})[clave] || "") + '">';
      // En la vista por fuente, la guía y los tutoriales del paquete están a un clic, arriba de sus opciones.
      if (vista === "fuente" && clave.indexOf("f:") === 0 && N.ayuda.hayAyuda(clave.slice(2))) {
        h += '<div class="item-guia"><button type="button" data-ayuda-op="guia" data-ayuda-v="' + esc(clave.slice(2)) + '" title="' + T("app.como_se_usa_esta_herramienta_ejemplos") + '">' + T("app.guia_y_tutoriales_de", { titulo: esc(m.titulo) }) + "</button></div>";
      }
      let grupo = null;
      // Por fuente, las opciones de un mismo grupo van juntas aunque el paquete las declare separadas
      // (si no, un grupo aparecía dos veces, ej. «Asentamiento» en Exploración). Se respeta el orden del primero de cada grupo.
      let indices = m.indices;
      if (vista === "fuente") {
        const orden = [];
        for (const i of m.indices) { const g = atajos[i].grupo || ""; if (!orden.includes(g)) orden.push(g); }
        indices = m.indices.slice().sort((x, y) => orden.indexOf(atajos[x].grupo || "") - orden.indexOf(atajos[y].grupo || "") || m.indices.indexOf(x) - m.indices.indexOf(y));
      }
      for (const i of indices) {
        // Por fuente, el `grupo` del paquete separa las opciones dentro del menú; por grupos, el menú ya es el grupo.
        if (vista === "fuente") {
          if (atajos[i].grupo && atajos[i].grupo !== grupo) h += '<div class="grupo">' + esc(atajos[i].grupo) + "</div>";
          grupo = atajos[i].grupo || null;
        }
        h += '<div class="op" data-filtro="' + esc(textoFiltroAtajo(atajos[i])) + '">' + itemAtajo(atajos[i], i, fijos.includes(i), vista === "grupos") + "</div>";
      }
      h += '<p class="vacio filtro-vacio" data-filtro-vacio hidden>' + T("app.ninguna_opcion_de_este_menu_coincide") + "</p>";
      h += "</div></details>";
    }
    if (atajos.length) {
      h += '<span class="vista-atajos" role="group" aria-label="' + T("app.como_se_ordenan_los_menus") + '"><span>' + T("app.ver_por") + "</span>" +
        [["fuente", T("app.fuente"), T("app.un_menu_por_paquete")], ["grupos", T("app.grupos"), T("app.un_menu_por_grupo_juntando_las")]].map(([v, t, tip]) =>
          '<button type="button" data-vista-atajos="' + v + '" class="' + (v === vista ? "activa" : "") + '" aria-pressed="' + (v === vista) + '" title="' + tip + '">' + t + "</button>").join("") + "</span>";
      // Lupa: abre un cuadro para buscar una opción de los menús o una tabla por nombre.
      const bm = App.buscaMenu || {};
      h += '<span class="buscar-menu"><button type="button" data-buscar-menu class="lupa' + (bm.abierto ? " activa" : "") + '" aria-pressed="' +  !!bm.abierto +
        '" title="' + T("app.buscar_una_opcion_de_los_menus") + '" aria-label="' + T("app.buscar_una_opcion_o_tabla") + '">🔍</button>' +
        (bm.abierto ? '<input type="search" data-buscar-menu-campo placeholder="' + T("app.buscar_opcion_o_tabla") + '" aria-label="' + T("app.buscar_opcion_o_tabla_2") + '" autocomplete="off" value="' + esc(bm.q || "") + '">' +
          '<div class="menu-halladas" data-menu-halladas' + (bm.q && bm.q.trim() ? "" : " hidden") + ">" + htmlHalladasMenu(bm.q || "") + "</div>" : "") + "</span>";
    }
    $("#atajos").innerHTML = h;
    for (const c of document.querySelectorAll("#atajos [data-filtro-menu]")) if (c.value) aplicarFiltroMenu(c);
    if (App.buscaMenu && App.buscaMenu.enfocar) { App.buscaMenu.enfocar = false; const c = $("#atajos [data-buscar-menu-campo]"); if (c) c.focus(); }
  }

  // Texto en el que busca el filtro de un menú: nombre, grupo (el del jugador y el del paquete), descripción
  // (sin las marcas [[ ]]) y los nombres de lo que tira. Ya normalizado.
  function textoFiltroAtajo(a) {
    const partes = [a.texto, grupoDeAtajo(a), a.grupo || "", descripcionAtajo(a).replace(/\[\[|\]\]/g, "")];
    for (const x of tiradasAtajo(a)) partes.push(x.nombre);
    return U.normalizar(partes.join(" "));
  }

  // ¿Todas las palabras de `q` empiezan alguna palabra de `texto`? (como la lupa: «lug» encuentra «lugar» y «lugares»).
  function coincideFiltro(q, texto) {
    const palabras = U.normalizar(q || "").split(/\s+/).filter(Boolean);
    if (!palabras.length) return true;
    const ws = U.normalizar(texto || "").split(/[^a-z0-9ñ]+/).filter(Boolean);
    return palabras.every((p) => ws.some((w) => w.startsWith(p)));
  }

  // Oculta las opciones del menú que no coinciden con lo escrito en su filtro, y los títulos de grupo que quedan vacíos.
  function aplicarFiltroMenu(campo) {
    const menu = campo.closest(".menu"), det = campo.closest(".menu-atajos");
    if (!menu) return;
    const q = campo.value;
    const filtros = App.filtrosMenu || (App.filtrosMenu = {});
    if (det && det.dataset.menu) { if (q.trim()) filtros[det.dataset.menu] = q; else delete filtros[det.dataset.menu]; }
    let alguna = false, grupo = null, enGrupo = false;
    const cerrarGrupo = () => { if (grupo) grupo.hidden = !enGrupo; };
    for (const el of menu.children) {
      if (el.classList.contains("grupo")) { cerrarGrupo(); grupo = el; enGrupo = false; }
      else if (el.classList.contains("op")) {
        const ve = coincideFiltro(q, el.dataset.filtro);
        el.hidden = !ve;
        if (ve) { alguna = true; enGrupo = true; }
      }
    }
    cerrarGrupo();
    const vacio = menu.querySelector("[data-filtro-vacio]");
    if (vacio) vacio.hidden = alguna;
  }

  // Resultados de la lupa: opciones de los menús (nombre, grupo o descripción) y tablas (nombre, tema o sinónimos),
  // con las palabras escritas al comienzo de alguna palabra del texto.
  function htmlHalladasMenu(q) {
    const palabras = U.normalizar(q).split(/\s+/).filter(Boolean);
    if (!palabras.length) return "";
    const coincide = (texto) => { const ws = U.normalizar(texto).split(/[^a-z0-9ñ]+/).filter(Boolean); return palabras.every((p) => ws.some((w) => w.startsWith(p))); };
    const atajos = App.contenido.interprete.atajos;
    const ops = [];
    atajos.forEach((a, i) => { if (coincide([a.texto, grupoDeAtajo(a) || ""].join(" "))) ops.push('<li><button type="button" data-atajo="' + i + '">' + esc(a.texto) + ' <small class="suave">' + T("app.menu", { nombreCorto: esc(nombreCorto(a.paquete)) }) + "</small></button></li>"); });
    const tabs = Object.values(App.contenido.tablas).filter((t) => coincide([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" ")))
      .map((t) => '<li><button type="button" data-tirar-tabla-menu="' + esc(t.id) + '">' + esc(t.nombre) + (t.grupo ? ' <small class="suave">' + T("app.tabla", { grupo: esc(t.grupo) }) + "</small>" : ' <small class="suave">' + T("app.tabla_2") + "</small>") + "</button></li>");
    const todos = ops.concat(tabs);
    if (!todos.length) return '<p class="vacio">' + T("app.nada_coincide") + "</p>";
    return "<ul>" + todos.slice(0, 30).join("") + "</ul>" + (todos.length > 30 ? '<p class="suave"><small>' + T("app.y_mas_escribi_algo_mas_preciso", { x: (todos.length - 30) }) + "</small></p>" : "");
  }

  function alternarBuscaMenu() {
    const bm = App.buscaMenu || (App.buscaMenu = { abierto: false, q: "" });
    bm.abierto = !bm.abierto;
    if (!bm.abierto) bm.q = "";
    bm.enfocar = bm.abierto;
    cerrarMenus();
    pintarAtajos();
  }

  // Lanza un atajo como si se hubiera tocado su botón. `extra`: valores de parámetros que se suman a los del atajo
  // (ej. el PNJ sobre el que se tira más palabras desde las «Pistas»).
  function lanzarAtajo(i, extra) {
    lanzarAccion(App.contenido.interprete.atajos[i], extra);
  }

  // Corre algo con forma de atajo ({ texto, intencion | procedimiento, parametros, solo_grupo }): un atajo del menú,
  // una tirada sugerida de una ficha, o lo que se pidió con `$Nombre`.
  function lanzarAccion(a, extra) {
    if (App.ocupado || !a) return;
    const params = Object.assign({}, a.parametros || {}, extra || {});
    const intencion = a.intencion ? intencionDe(a.intencion, a.paquete) : null;
    if (intencion && !a.procedimiento) {
      // Como si se hubiera escrito: así la tirada queda con su etiqueta editable (ej. elegir el PNJ).
      const it = interpretar("");
      // `texto_jugador`: lo escrito en el cuadro de un grupo de botones (ej. «Me escondo entre los barriles»): queda
      // arriba del resultado, como si se hubiera escrito la pregunta, y con él la tirada sale en la ficha de lo que nombra.
      if (a.texto_jugador) it.texto = String(a.texto_jugador);
      it.intencion = intencion.id;
      it.parametros = Object.assign(N.interprete.parametros(intencion, "", undefined, null, [], App.contenido, { partida: App.partida }), params);
      // `defecto_opcion` en un parámetro: si el atajo no trae valor, arranca con lo que diga esa opción de la partida (ej. la probabilidad de Opciones).
      // El atajo puede cambiar qué opción usa: `defecto_opcion: { probabilidad: "otra_opcion" }` (ej. el «¿Pasa algo?» de una casilla de mar).
      const ops = App.motor ? App.motor.opciones() : {};
      for (const [k, def] of Object.entries(intencion.parametros || {})) {
        const op = (a.defecto_opcion && a.defecto_opcion[k]) || def.defecto_opcion;
        if (op && !params[k] && ops[op]) it.parametros[k] = ops[op];
      }
      it.aprendido = false;
      it.desdeAtajo = true;
      it.soloGrupo = a.solo_grupo || null;
      it.propuesta = N.interprete.resumenAprendible(it, App.contenido);
      // Con texto del jugador, como al escribirlo: se ofrece anotar un @PNJ o #lugar nuevo que nombre.
      it.sugerencias = a.texto_jugador ? N.interprete.sugerencias(it.texto, App.contenido, App.partida).concat(sugerenciaMarcas(it.texto)) : [];
      // Si hay algo para elegir sin valor por defecto, no se tira todavía: se elige primero.
      // Con `elegir_antes: true` tampoco: los selectores se muestran con el valor que traiga (o el por defecto) ya elegido.
      const selectores = selectoresDe(intencion);
      if ((a.elegir_antes && selectores.length) || selectores.some(([k, def]) => def.defecto === undefined && !params[k])) {
        it.pendiente = true;
        const lineas = [{ tipo: "ayuda", texto: tiraAlElegir(selectores) ? T("app.elegi_una_opcion_de_la_lista") : T("app.elegi_lo_que_quieras_y_apreta") }];
        // `aviso`: texto del paquete que acompaña la elección (ej. qué puede cambiar la probabilidad sugerida). Se va con el cartel al tirar.
        if (a.aviso) lineas.push({ tipo: "ayuda", texto: String(a.aviso) });
        registrar({ tipo: "jugada", texto: "", interpretacion: "", interp: guardable(it), lineas, sugerencias: [] });
        return;
      }
      return ejecutarInterp(it, {});
    }
    const proc = a.procedimiento || N.interprete.procedimiento(intencion, params);
    if (proc) return correr(proc, Object.assign({ texto: "" }, params), { texto: "", interpretacion: a.texto });
  }

  function alternarFijo(i) {
    const a = App.contenido.interprete.atajos[i];
    const clave = claveAtajo(a);
    const fijas = clavesFijas().slice();
    const j = fijas.indexOf(clave);
    if (j >= 0) fijas.splice(j, 1); else fijas.push(clave);
    App.prefs.favoritos = fijas;
    guardarPreferencias();
    pintarAtajos();
  }

  function cambiarVistaAtajos(v) {
    App.prefs.vistaAtajos = v === "grupos" ? "grupos" : "fuente";
    App.moviendo = null;
    App.menuAbierto = null;
    guardarPreferencias();
    pintarAtajos();
  }

  // Pasa un atajo a otro grupo. `v`: valor del desplegable (g:<nombre> | otros | nuevo | orig).
  function moverAtajo(i, v) {
    const a = App.contenido.interprete.atajos[i];
    if (!a) return;
    const k = claveAtajo(a);
    const m = Object.assign({}, App.prefs.gruposAtajos);
    if (v === "orig") delete m[k];
    else if (v === "otros") m[k] = "";
    else if (v === "nuevo") {
      const n = (prompt(T("app.nombre_del_grupo_nuevo")) || "").trim();
      if (!n) { pintarAtajos(); return; }
      m[k] = n;
    } else if (v.startsWith("g:")) m[k] = v.slice(2);
    // Igual al del paquete: no hace falta guardarlo.
    if (Object.prototype.hasOwnProperty.call(m, k) && m[k] === (a.grupo || "")) delete m[k];
    App.prefs.gruposAtajos = m;
    App.moviendo = null;
    guardarPreferencias();
    pintarAtajos();
  }

  function ejeFichas() {
    const ref = App.contenido.interprete.fichas;
    if (!ref) return null;
    const [t, e] = ref.split(".");
    const tabla = App.contenido.tablas[t];
    return tabla && tabla.ejes ? tabla.ejes.find((x) => x.id === e) || null : null;
  }

  // Botón de ayuda con los atajos del eje que declare el paquete (ej. la probabilidad).
  function pintarFichas() {
    const caja = $("#fichas");
    if (!ejeFichas()) { caja.hidden = true; caja.innerHTML = ""; return; }
    caja.innerHTML = '<button type="button" data-accion="ayuda" title="' + T("app.atajos_y_convenciones") + '">?</button>';
    caja.hidden = false;
  }

  // Las opciones de un eje, para preguntarlas con botones (con su atajo, si lo tiene).
  function opcionesDeEje(ref) {
    const [t, e] = String(ref).split(".");
    const tabla = App.contenido.tablas[t];
    const eje = tabla && tabla.ejes ? tabla.ejes.find((x) => x.id === e) : null;
    return eje ? eje.valores.map((v) => { const a = [].concat(v.atajo || [])[0]; return { id: v.id, texto: v.texto + (a ? " (" + a + ")" : "") }; }) : [];
  }

  function pintarAyudaEntrada() {
    $("#texto-entrada").placeholder = T("app.pregunta_o_accion_toca_para_ver");
  }

  // ---------- Interpretación ----------

  // Con `paquete` (el del botón que la pide), prefiere la intención de ese paquete (ver N.interprete.buscar).
  function intencionDe(id, paquete) {
    return N.interprete.buscar(App.contenido, id, paquete) || undefined;
  }

  function listaDeMarca(marca) {
    const listas = App.contenido.estado.listas;
    return Object.keys(listas).find((k) => listas[k].mencion === marca) || null;
  }

  // `v`: el valor actual (una mención editable que no está en la lista se ofrece igual).
  function opcionesParametro(def, v) {
    const c = App.contenido;
    if (def.mencion && def.editable) {
      // Cada opción con su nombre visible (ej. «0304 · Ohn»), y la de dónde estás (📍) primero. Si dos se llaman
      // igual (varias casillas «Pradera»), el valor es su código, para no confundirlas.
      const lista = listaDeMarca(def.mencion);
      const aqui = lista ? App.partida.ubicacion(lista) : null;
      let els = lista ? App.partida.activos(lista).slice() : [];
      // Con `filtro` ({ campo, valores }, ej. solo los marcadores de subtipo «conflicto»), solo los que lo cumplen.
      if (lista && def.filtro && def.filtro.campo) {
        const ldef = c.estado.listas[lista], vals = (def.filtro.valores || []).map(String);
        els = els.filter((e) => vals.includes(N.paquetes.valorCampo(ldef, e.campos, def.filtro.campo)));
      }
      if (aqui && els.includes(aqui)) { els.splice(els.indexOf(aqui), 1); els.unshift(aqui); }
      const ops = els.map((e) => ({ id: App.partida.nombreUnico(lista, e), texto: (e === aqui ? "📍 " : "") + nombreVisible(lista, e) }));
      if (v && !ops.some((o) => U.normalizar(o.id) === U.normalizar(v))) {
        const el = lista ? App.partida.buscar(lista, v) : null;
        const igual = el ? ops.find((o) => o.id === App.partida.nombreUnico(lista, el)) : null;
        if (igual) igual.id = v; else ops.unshift({ id: v, texto: v });
      }
      return ops;
    }
    if (def.eje) {
      const [t, e] = def.eje.split(".");
      const eje = c.tablas[t] && c.tablas[t].ejes ? c.tablas[t].ejes.find((x) => x.id === e) : null;
      return eje ? eje.valores.map((v) => ({ id: v.id, texto: v.texto })) : [];
    }
    if (def.catalogo) {
      // Con `grupo`, solo las tablas de ese tema (ej. "Palabras al azar ·", o una lista de comienzos: ["Palabras por tema ·", "PNJ"]);
      // sin él, todas las tablas y procedimientos nombrables.
      const grupos = [].concat(def.grupo || []);
      const l = Object.values(c.tablas).filter((t) => !grupos.length || grupos.some((g) => String(t.grupo || "").startsWith(g)))
        .map((t) => ({ id: t.id, texto: T("app.tabla_3", { nombre: t.nombre }), grupo: t.grupo, paquete: t.paquete }));
      if (!def.grupo) for (const p of Object.values(c.procedimientos)) if (p.sinonimos) l.push({ id: p.id, texto: p.nombre || p.id, paquete: p.paquete });
      return l;
    }
    return null;
  }

  // <option> de un select. Las que traen `grupo` (ej. las de Palabras por tema) van en <optgroup>,
  // después de las que no tienen. Las que traen `paquete` (las tablas) se agrupan por paquete, en el orden de los
  // paquetes, como la lista para corregir: primero «Paquete» con las sueltas y después «Paquete · tema» por cada tema.
  function opcionesHtml(ops, v, texto) {
    const fila = (o) => '<option value="' + esc(o.id) + '"' + (o.id === v ? " selected" : "") + ">" + esc(texto ? texto(o.texto) : o.texto) + "</option>";
    const grupos = new Map();
    const orden = App.contenido.paquetes.map((d) => d.id);
    const conPaquete = ops.filter((o) => o.paquete).sort((a, b) => orden.indexOf(a.paquete) - orden.indexOf(b.paquete));
    const poner = (g, o) => { if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(o); };
    let h = "";
    for (const o of ops) {
      if (o.paquete) continue;
      if (!o.grupo) h += fila(o); else poner(o.grupo, o);
    }
    for (const pid of new Set(conPaquete.map((o) => o.paquete))) {
      const p = nombreCorto(pid), del = conPaquete.filter((o) => o.paquete === pid);
      for (const o of del) if (!o.grupo) poner(p, o);
      for (const o of del) {
        if (!o.grupo) continue;
        const g = String(o.grupo).replace(/\s*·\s*$/, "");
        poner(g === p || g.startsWith(p + " ·") ? g : p + " · " + g, o);
      }
    }
    for (const [g, l] of grupos) h += '<optgroup label="' + esc(g) + '">' + l.map(fila).join("") + "</optgroup>";
    return h;
  }

  // La opción "sin valor" de un select de parámetro: con `vacio` (ej. "Relación guardada") siempre se ofrece.
  function opcionVacia(def, v) {
    if (def.vacio) return '<option value=""' + (v ? "" : " selected") + ">" + esc(def.vacio) + "</option>";
    return v ? "" : '<option value="">—</option>';
  }

  // <option> de todas las intenciones para corregir lo entendido, agrupadas por paquete (la nota sin tirar, primero).
  // Si el menú ofrece una intención en varias opciones (atajos con `solo_grupo`, ej. Palabras al azar por tema: Aventura, Personajes…),
  // el desplegable ofrece las mismas en lugar de la intención genérica. `grupo`: el tema actual de la tirada.
  const SEP_GRUPO = "::";
  function atajosDeGrupo(idIntencion) {
    const id = N.interprete.idBase(idIntencion);
    return App.contenido.interprete.atajos.filter((a) => a.intencion === id && a.solo_grupo);
  }
  function partirIntencion(valor) {
    const k = String(valor).indexOf(SEP_GRUPO);
    return k < 0 ? { id: valor, grupo: null } : { id: valor.slice(0, k), grupo: valor.slice(k + SEP_GRUPO.length) };
  }
  // El tema de una tirada: el que eligió con el menú o, si no, el de la tabla que tiene elegida.
  function grupoActual(it) {
    if (it.soloGrupo) return it.soloGrupo;
    const intencion = intencionDe(it.intencion);
    if (!intencion || !atajosDeGrupo(intencion.id).length) return null;
    for (const [k, def] of Object.entries(intencion.parametros || {})) {
      const tabla = def.catalogo && it.parametros[k] ? App.contenido.tablas[it.parametros[k]] : null;
      if (tabla && tabla.grupo) return tabla.grupo;
    }
    return null;
  }
  // Las tablas de ese tema (para el selector de tabla); sin tema, todas.
  function filtrarPorGrupo(ops, def, grupo) {
    return grupo && def.catalogo ? ops.filter((o) => o.grupo === grupo) : ops;
  }
  // `sin`: una intención que no se ofrece (ej. la pregunta abierta, al elegir cómo resolverla).
  function opcionesIntencion(elegida, grupo, sin) {
    const op = (valor, texto, sel) => '<option value="' + esc(valor) + '"' + (sel ? " selected" : "") + ">" + esc(texto) + "</option>";
    const filas = (i) => {
      const as = atajosDeGrupo(i.id);
      if (!as.length) return op(i.id, i.texto || i.id, i.id === elegida);
      const coincide = i.id === elegida && as.some((a) => a.solo_grupo === grupo);
      return (i.id === elegida && !coincide ? op(i.id, i.texto || i.id, true) : "") +
        as.map((a) => op(i.id + SEP_GRUPO + a.solo_grupo, a.texto, i.id === elegida && a.solo_grupo === grupo)).join("");
    };
    const grupos = new Map();
    let h = "";
    for (const i of N.interprete.intenciones(App.contenido)) {
      if (i.oculta && i.id !== elegida) continue; // las ocultas no se ofrecen (solo se ve la que ya está elegida)
      if (sin && i.id === sin) continue;
      if (!i.paquete) { h = filas(i) + h; continue; }
      if (!grupos.has(i.paquete)) grupos.set(i.paquete, []);
      grupos.get(i.paquete).push(i);
    }
    for (const [pid, l] of grupos) h += '<optgroup label="' + esc(nombreCorto(pid)) + '">' + l.map(filas).join("") + "</optgroup>";
    return h;
  }

  // Los parámetros de una intención que se eligen en un desplegable: [[clave, definición], …].
  function selectoresDe(intencion) {
    return Object.entries((intencion && intencion.parametros) || {}).filter(([, def]) => opcionesParametro(def));
  }

  // Con un único selector y obligatorio (ej. la tabla), se tira apenas se elige; si no, hace falta apretar «Tirar».
  function tiraAlElegir(selectores) {
    return selectores.length === 1 && !!selectores[0][1].obligatorio;
  }

  // Elegir lo que falta en una tirada pendiente y tirar. Con `alCambiar`, solo si el selector es el único y obligatorio.
  function tirarPendiente(id, alCambiar) {
    if (App.ocupado) return;
    const e = App.partida.entradaDiario(id);
    if (!e || !e.interp || !e.interp.pendiente) return;
    const nuevo = U.clonar(e.interp);
    const intencion = intencionDe(nuevo.intencion);
    if (alCambiar && !tiraAlElegir(selectoresDe(intencion))) return;
    const caja = document.querySelector('[data-pendiente="' + CSS.escape(id) + '"]');
    if (!caja) return;
    let falta = null;
    for (const s of caja.querySelectorAll("select[data-pend]")) {
      nuevo.parametros[s.dataset.param] = s.value || null;
      if (!s.value && intencion.parametros[s.dataset.param].obligatorio && !falta) falta = s;
    }
    if (falta) { falta.focus(); return; }
    nuevo.pendiente = false;
    App.partida.borrarDelDiario(id);
    ejecutarInterp(nuevo, { forzar: true });
  }

  // `cabecera`: reemplaza el nombre de la intención (ej. el tema de un atajo).
  function resumenInterpretacion(interp, cabecera) {
    const it = intencionDe(interp.intencion);
    const partes = [cabecera || (it ? it.texto || it.id : interp.intencion)];
    for (const [k, def] of Object.entries((it && it.parametros) || {})) {
      const v = interp.parametros[k];
      if (v === null || v === undefined || v === "" || def.resto) continue;
      const ops = opcionesParametro(def);
      const o = ops ? ops.find((x) => x.id === v) : null;
      partes.push(o ? sinTabla(o.texto) : String(v));
    }
    return partes.join(" · ");
  }

  function interpretar(texto) {
    return N.interprete.interpretar(texto, App.contenido, App.partida, { aprendizaje: N.aprendizaje });
  }

  // Lo que se guarda en el diario para poder corregirlo después.
  function guardable(it) {
    return {
      texto: it.texto, textoCompleto: it.textoCompleto || null, base: it.base, clave: it.clave,
      intencion: it.intencion, parametros: Object.assign({}, it.parametros), ejes: Object.assign({}, it.ejes),
      menciones: it.menciones.map((m) => ({ marca: m.marca, lista: m.lista, nombre: m.nombre })),
      aprendido: !!it.aprendido, propuesta: it.propuesta, desdeAtajo: !!it.desdeAtajo, soloGrupo: it.soloGrupo || null, pendiente: !!it.pendiente,
    };
  }

  // Si el jugador cambió el tipo de pregunta o la tabla, se recuerda para frases parecidas.
  function aprenderCorreccion(it, final) {
    const corregida = N.interprete.resumenAprendible(final, App.contenido);
    const propuesta = it.propuesta || N.interprete.resumenAprendible(it, App.contenido);
    if (JSON.stringify(corregida) === JSON.stringify(propuesta)) return null;
    return N.aprendizaje.registrar({ texto: it.texto, clave: it.clave, propuesta, corregida, paquetes: App.partida.datos.paquetes.slice() });
  }

  // Aviso en la tirada corregida: se aprendió (o no) y un clic cambia la decisión.
  function pintarAprendizaje(e) {
    const a = e.aprendizaje;
    if (!a || e.descartada) return "";
    return a.activo
      ? '<span class="aprendido" title="' + T("app.la_proxima_vez_que_escribas_algo") + '">' + T("app.se_recordara_esta_correccion") + '</span><button type="button" data-aprender="' + esc(e.id) + '" data-valor="0">' + T("app.no_aprender") + "</button>"
      : '<span class="aprendido">' + T("app.no_se_recordara") + '</span><button type="button" data-aprender="' + esc(e.id) + '" data-valor="1">' + T("app.aprender") + "</button>";
  }

  function cambiarAprendizaje(id, activar) {
    const e = App.partida.entradaDiario(id);
    if (!e || !e.aprendizaje) return;
    const a = e.aprendizaje;
    if (activar && !a.activo) {
      const r = N.aprendizaje.registrar(a.ejemplo);
      if (r) a.anterior = r.anterior;
    } else if (!activar && a.activo) {
      N.aprendizaje.olvidar({ ejemplo: a.ejemplo, anterior: a.anterior });
    }
    a.activo = activar;
    App.partida.cambio();
    pintarDiario();
  }

  // Modo con confirmación: la interpretación se muestra antes de tirar.
  function pintarInterpretacion() {
    const caja = $("#interpretacion");
    if (App.pregunta) return; // la caja la usa una pregunta en curso
    const it = App.interp;
    if (!it) { caja.hidden = true; caja.innerHTML = ""; return; }
    const actual = intencionDe(it.intencion);
    let h = "";
    if (it.contexto) h += '<div class="fila">' + T("app.primero_se_anota_como_nota", { contexto: esc(it.contexto) }) + "</div>";
    h += '<div class="fila"><span class="etiqueta">' + T("app.entendi") + '</span><select data-campo="intencion">' + opcionesIntencion(it.intencion, grupoActual(it)) + "</select>";
    for (const [k, def] of Object.entries((actual && actual.parametros) || {})) {
      const v = it.parametros[k];
      const ops0 = opcionesParametro(def, v);
      const ops = ops0 ? filtrarPorGrupo(ops0, def, grupoActual(it)) : ops0;
      if (ops) {
        h += '<select data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + opcionVacia(def, v) + opcionesHtml(ops, v) + "</select>";
      } else {
        h += '<input data-param="' + esc(k) + '" value="' + esc(v || "") + '" placeholder="' + esc(def.texto || k) + '">';
      }
    }
    if (it.aprendido) h += '<span class="aprendido">' + T("app.aprendido") + "</span>";
    h += "</div>";
    const previa = actual && actual.recordar ? App.partida.preguntaPrevia(it.base) : null;
    if (previa) {
      h += '<div class="fila previa">' + T("app.ya_se_respondio_escena", { escena: esc(previa.escena), resultado: esc(previa.resultado) }) + ' <button type="button" data-usar-previa>' + T("app.usar_esa_respuesta") + "</button></div>";
    }
    h += '<div class="fila"><button type="button" class="primario" data-confirmar>' + (previa ? T("app.tirar_de_nuevo") : T("app.confirmar")) + " " + T("app.enter") + '</button><button type="button" data-cancelar>' + T("app.cancelar_esc") + "</button></div>";
    caja.innerHTML = h;
    caja.hidden = false;
  }

  // Al elegir un tema, una tabla de otro tema deja de valer: se vuelve a elegir.
  function soltarTablaDeOtroGrupo(intencion, parametros, grupo) {
    if (!grupo || !intencion) return;
    for (const [k, def] of Object.entries(intencion.parametros || {})) {
      const tabla = def.catalogo && parametros[k] ? App.contenido.tablas[parametros[k]] : null;
      if (def.catalogo && (!tabla || tabla.grupo !== grupo)) parametros[k] = null;
    }
  }

  function cambiarIntencion(valor) {
    const it = App.interp;
    const { id, grupo } = partirIntencion(valor);
    it.intencion = id;
    it.soloGrupo = grupo;
    it.parametros = N.interprete.parametros(intencionDe(id), it.base, undefined, undefined, it.menciones, App.contenido, { ejes: it.ejes, partida: App.partida });
    soltarTablaDeOtroGrupo(intencionDe(id), it.parametros, grupo);
    it.aprendido = false;
    pintarInterpretacion();
  }

  // ---------- Envío ----------

  function limpiarEntrada() {
    $("#texto-entrada").value = "";
    App.interp = null;
    pintarInterpretacion();
  }

  // Una pregunta de la bienvenida: es lo mismo que escribirla y enviarla. Si había algo a medio escribir en el cuadro, vuelve.
  function preguntarEjemplo(texto) {
    if (App.ocupado || !texto) return;
    const caja = $("#texto-entrada"), escrito = caja.value;
    caja.value = texto;
    enviar(false);
    if (escrito && !caja.value) caja.value = escrito;
  }

  // Enter: se interpreta y se tira directo. Ctrl+Enter, el botón Nota o la marca de nota: solo se anota.
  function enviar(comoNota) {
    if (App.ocupado) return;
    const crudo = $("#texto-entrada").value.trim();
    if (!crudo) return;
    if (App.prefs.confirmar && !comoNota && App.interp && App.interp.textoCompleto === crudo) { confirmar(); return; }

    // «>> Título: texto» → nota de Contexto (se suma a la que tenga el mismo título). No tira nada.
    if (!comoNota && crudo.startsWith(">>")) {
      const r = App.partida.anotarContexto(crudo.slice(2));
      if (!r) return;
      limpiarEntrada();
      // El texto queda en un cuadro de la nota, enlazado a esta entrada del diario (la que se escribe ahora).
      App.partida.anotar({ tipo: "contexto", titulo: nombreNota(r.nota), texto: r.agregado, notaId: r.nota.id });
      pintarDiario();
      return;
    }
    // «$Nombre» → tira en esa tabla o corre esa opción de los menús (ej. «$Buscar lugar»). Ver `buscarComando`.
    if (!comoNota && crudo.startsWith("$")) {
      const r = buscarComando(crudo.slice(1));
      if (!r) { alert(T("app.no_hay_ninguna_tabla_ni_opcion", { crudo: crudo.slice(1).trim() })); return; }
      limpiarEntrada();
      if (r.atajo) lanzarAccion(r.atajo);
      else correr(r.id, { texto: "" }, { texto: crudo, interpretacion: T("app.tabla_3", { nombre: r.texto }) });
      return;
    }
    // «> Título: texto» → suma el texto a la nota de Contexto con ese título (si no existe, la crea). «> texto» (sin título)
    // → nota de la escena: queda en el diario y se ve como un cuadro en la nota de la escena (Contexto). Si no hay una escena abierta,
    // pregunta qué hacer (iniciar una escena, hacerlo un Contexto nuevo o dejarlo como nota). No tira nada.
    if (!comoNota && /^>(?!>)/.test(crudo)) {
      let cuerpo = crudo.slice(1).trim();
      if (!cuerpo) return;
      // «> Escena N: texto» (o «Escena actual: texto») es lo mismo que «> texto»: nota de la escena.
      const mEsc = /^([^:\n]{1,60}):\s*(\S[\s\S]*)$/.exec(cuerpo);
      const escNum = App.partida.escenaActual();
      const tituloEsc = mEsc ? U.normalizar(mEsc[1].trim()) : "";
      const comoEscena = [].concat(escNum ? N.idioma.todos("app.escena_2", { numero: escNum.numero }) : [], N.idioma.todos("app.escena_actual"), N.idioma.todos("app.escena_sola"));
      const esEscena = mEsc && comoEscena.some((t) => tituloEsc === U.normalizar(t));
      if (esEscena) cuerpo = mEsc[2].trim();
      if (!esEscena && /^[^:\n]{1,60}:\s*\S/.test(cuerpo)) {
        const r = App.partida.anotarContexto(cuerpo);
        if (!r) return;
        limpiarEntrada();
        App.partida.anotar({ tipo: "contexto", titulo: nombreNota(r.nota), texto: r.agregado, notaId: r.nota.id });
        pintarDiario();
        return;
      }
      const escAct = App.partida.escenaActual();
      if (!escAct || !escAct.abierta) { dialogoSinEscena(cuerpo); return; }
      limpiarEntrada();
      notaDeEscena(cuerpo);
      return;
    }
    // Marca doble («!! Título: notas», «@@ Nombre», «## Lugar», «%% PJ»): anota un elemento nuevo en la lista de esa marca,
    // enlazado al momento del diario en que se escribió (la ficha trae «↩ ver en el diario»). No tira nada.
    // Marca simple con dos puntos («!Título: texto»): si ese elemento ya existe, le suma el texto a sus notas (abajo de las que tenga);
    // si no existe, sigue como siempre (no crea nada: para crear, marca doble).
    let dbl = !comoNota && /^([^\s\w])\1\s*(\S[\s\S]*)$/.exec(crudo);
    if (!dbl && !comoNota) {
      const uno = /^([^\s\w])\s*([^:\n]+?)\s*:\s*(\S[\s\S]*)$/.exec(crudo), lu = uno ? listaDeMarca(uno[1]) : null;
      if (lu && App.partida.buscar(lu, uno[2])) dbl = [crudo, uno[1], uno[2] + ": " + uno[3]];
    }
    const listaDbl = dbl ? listaDeMarca(dbl[1]) : null;
    if (listaDbl) {
      const i = dbl[2].indexOf(":"), nombre = (i < 0 ? dbl[2] : dbl[2].slice(0, i)).trim(), notas = i < 0 ? "" : dbl[2].slice(i + 1).trim();
      if (!nombre) return;
      const existe = App.partida.buscar(listaDbl, nombre);
      limpiarEntrada();
      const rotulo = App.contenido.estado.listas[listaDbl].texto || listaDbl;
      if (existe) {
        // `notaDe` y `agregado`: de quién es la nota (así «En el diario», en la ficha, no la repite).
        // `aviso`: la línea la escribe el sistema; para «En el diario» de la ficha solo cuentan las palabras del jugador (`agregado`).
        const ent = App.partida.anotar(Object.assign({ tipo: "nota", texto: T("app.ya_existe_en", { rotulo, x: dbl[1], nombre: existe.nombre }) + (notas ? " " + T("app.nota_sumada_2") : "."), sobre: null, sugerencias: [], aviso: true },
          notas ? { notaDe: { lista: listaDbl, id: existe.id }, agregado: notas } : {}));
        // La nota va en un cuadro aparte de la ficha, con «↩ ver en el diario» a este mensaje.
        if (notas) App.partida.anotarEn(listaDbl, existe.id, { texto: notas, diario: ent.id });
      } else {
        const antes = App.partida.ultimo(listaDbl), nuevo = App.partida.agregar(listaDbl, { nombre, notas }), en = ligarSiEnMazmorra(listaDbl, nuevo, antes);
        App.partida.anotar(Object.assign({ tipo: "nota", texto: T("app.anotado_en_desde_su_ficha_ver", { rotulo, x: dbl[1], nombre, x2: (en ? T("app.en_2", { en }) : ""), x3: (notas ? " — " + notas : "") }), sobre: null, sugerencias: [], aviso: true }, notas ? { agregado: notas } : {}));
      }
      pintarDiario();
      return;
    }
    const marcada = N.interprete.marcaNota(crudo, App.prefs.marcaNota);
    if (comoNota || marcada !== null) {
      const texto = marcada !== null ? marcada : crudo;
      limpiarEntrada();
      if (texto) anotarNota(texto, N.interprete.sugerencias(texto, App.contenido, App.partida).concat(sugerenciaMarcas(texto), sugerenciasMover(texto)));
      return;
    }

    let sep = N.interprete.separar(crudo, App.contenido.idioma);
    // Una intención con `entera: true` (ej. «intercambio ¿llego al bote?») se lleva el texto completo: no se separa en nota + pregunta.
    if (sep.contexto) {
      const ie = intencionDe(interpretar(crudo).intencion);
      if (ie && ie.entera) sep = { contexto: "", pregunta: crudo };
    }
    const it = interpretar(sep.pregunta);
    it.textoCompleto = crudo;
    it.contexto = sep.contexto;
    it.sugerencias = N.interprete.sugerencias(crudo, App.contenido, App.partida).concat(sugerenciaMarcas(it.texto));
    // Una frase sin signos de pregunta que nombra un lugar con registro («Hay una aldea en #1307») es una afirmación, no una pregunta
    // al oráculo: queda en el diario y ofrece sumarla al registro. Para preguntarle al oráculo por ese lugar, usar «?».
    const intencionIt = intencionDe(it.intencion);
    if (intencionIt && intencionIt.afirmable && !/[?¿]/.test(crudo)) {
      const sr = sugerenciasRegistro(crudo);
      if (sr.length) { limpiarEntrada(); anotarNota(crudo, it.sugerencias.concat(sr, sugerenciasMover(crudo, it.sugerencias)), null, true); return; }   // suelta: no cuelga de la tirada anterior
    }
    if (App.prefs.confirmar) { App.interp = it; pintarInterpretacion(); return; }
    limpiarEntrada(it);
    App.textoEnviado = crudo;   // si se cancela una pregunta de la tirada, vuelve al cuadro (ver cancelarPregunta)
    ejecutarInterp(it, {});
  }

  // «Auto tag»: si el texto nombra algo que ya está en las listas sin su símbolo (@ # ! %), propone ponérselo.
  function sugerenciaMarcas(texto) {
    const r = N.interprete.sugerirMarcas(texto, App.contenido, App.partida);
    return r ? [{ tipo: "marcar", texto: r.texto, marcas: r.marcas }] : [];
  }

  // Una nota o tirada que nombra un marcador de progreso con su símbolo («!El pasado de Ilvar») ofrece moverlo con ese mensaje
  // como texto del avance (ver I.marcadoresMovibles). `ya`: las sugerencias que ya tiene el mensaje (no repite un elemento, ni
  // uno que el procedimiento ya propone anotar). `movio`: los ids que la tirada ya movió sola (ej. un intercambio): esos no.
  function sugerenciasMover(texto, ya, movio) {
    return N.interprete.marcadoresMovibles(texto, App.contenido, App.partida)
      .filter((m) => !(ya || []).some((s) => (s.tipo === "mover" || s.tipo === "nota-en") && s.lista === m.lista && s.id === m.id) && !(movio || []).includes(m.id))
      .map((m) => ({ tipo: "mover", lista: m.lista, id: m.id, nombre: m.nombre }));
  }

  // Cómo están las barras de los elementos de las listas con barras que se mueven con nota (para saber qué movió una tirada).
  function fotoBarras() {
    const foto = new Map();
    for (const [k, def] of Object.entries(App.contenido.estado.listas)) {
      const cks = Object.entries(def.campos || {}).filter(([, cd]) => cd && cd.tipo === "barra" && cd.al_mover && cd.al_mover.nota_como).map(([ck]) => ck);
      if (cks.length) for (const el of App.partida.lista(k)) foto.set(el.id, cks.map((ck) => String((el.campos || {})[ck] || 0)).join("|"));
    }
    return foto;
  }

  function confirmar() {
    const it = App.interp;
    if (!it || App.ocupado) return;
    const aprendio = aprenderCorreccion(it, it);
    limpiarEntrada(it);
    App.textoEnviado = it.textoCompleto || it.texto;
    ejecutarInterp(it, { aprendio });
  }

  // Una afirmación que nombra algo que tiene registro (ej. «Hay una universidad en #Greenhaven») ofrece sumarla a ese registro.
  // Las notas explícitas (//) no hacen nada: no llaman a esto. Si el paquete trae `registro.deducir` (patrones → campos) y la
  // frase nombra un solo elemento, también ofrece marcarlo (ej. «una aldea» → Tamaño: Aldea).
  function sugerenciasRegistro(texto) {
    const res = [], menciones = N.interprete.menciones(texto, App.contenido, App.partida);
    // El texto del registro: la frase con cada mención reemplazada por el nombre (sin @/#; «#1307» pasa a ser el nombre del lugar).
    let limpio = texto;
    for (const m of menciones.slice().reverse()) limpio = limpio.slice(0, m.desde) + m.nombre + limpio.slice(m.hasta);
    const registrables = menciones.filter((m) => { const d = App.contenido.estado.listas[m.lista]; return m.existe && d && d.registro && d.registro.texto; });
    for (const m of registrables) {
      if (res.some((s) => s.id === m.existe.id)) continue;
      res.push({ tipo: "registro", lista: m.lista, id: m.existe.id, nombre: m.existe.nombre, texto: limpio });
    }
    if (new Set(registrables.map((m) => m.existe.id)).size === 1) {
      // Se mira la frase sin las menciones: el nombre del lugar («#Pueblo_Roca») no cuenta como palabra de tamaño.
      let sin = texto;
      for (const x of menciones.slice().reverse()) sin = sin.slice(0, x.desde) + " " + sin.slice(x.hasta);
      // Mismo orden que `normalizar` (sin ¿¡, espacios simples), para que las posiciones de `norm` valgan también sobre `sin`.
      sin = sin.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim();
      const m = registrables[0], reg = App.contenido.estado.listas[m.lista].registro, norm = U.normalizar(sin);
      for (const d of reg.deducir || []) {
        let re;
        try { re = new RegExp(d.patron); } catch (e) { continue; }
        if (!re.test(norm)) continue;
        if (!Object.entries(d.campos || {}).every(([k, v]) => String((m.existe.campos || {})[k] || "") === String(v))) {
          res.push({ tipo: "campos", lista: m.lista, id: m.existe.id, nombre: m.existe.nombre, texto: d.texto, campos: d.campos });
        }
        break;
      }
      // «… se llama Ohn»: ofrece ponerle ese nombre al elemento (con el nombre cargado y editable).
      for (const r of reg.renombrar || []) {
        let re;
        try { re = new RegExp(r.patron, "d"); } catch (e) { continue; }
        const mm = re.exec(norm);
        if (!mm || !mm.indices || !mm.indices[1]) continue;
        const nuevo = sin.slice(mm.indices[1][0], mm.indices[1][1]).trim();
        if (nuevo && nuevo !== m.existe.nombre) res.push({ tipo: "nombre", lista: m.lista, id: m.existe.id, nombre: m.existe.nombre, texto: nuevo });
        break;
      }
    }
    return res;
  }

  // suelta = no cuelga de la tirada anterior (ej. la afirmación que precede a una pregunta).
  // aprendio: lo que se aprendió si la nota sale de corregir una tirada a «Nota» (muestra «se recordará / No aprender»).
  // interp: la interpretación que dio una nota (cuando no la marcó el jugador): permite corregirla desde la etiqueta.
  // extra: campos que se suman a la entrada (ej. { deEscena: true } para las notas que se ven en la nota de la escena, en Contexto).
  function anotarNota(texto, sugerencias, reemplaza, suelta, aprendio, interp, extra) {
    for (const m of N.interprete.menciones(texto, App.contenido, App.partida)) App.partida.mencionar(m.lista, m.nombre);
    if (reemplaza) App.partida.descartar(reemplaza);
    const ancla = suelta ? null : App.partida.ultimaAnotable();
    const e = Object.assign({ tipo: "nota", texto, sobre: ancla ? ancla.id : null, sugerencias: (sugerencias || []).slice() }, extra || {});
    if (interp) e.interp = interp;
    if (aprendio) e.aprendizaje = { ejemplo: aprendio.ejemplo, anterior: aprendio.anterior, activo: true };
    App.partida.anotar(e, reemplaza);
    pintarDiario();
  }

  function notaDeEscena(cuerpo) {
    anotarNota(cuerpo, N.interprete.sugerencias(cuerpo, App.contenido, App.partida).concat(sugerenciaMarcas(cuerpo), sugerenciasMover(cuerpo)), null, false, null, null, { deEscena: true });
  }

  // «> texto» sin una escena abierta: cartel con las tres salidas. El texto sigue en el cuadro hasta que se elige.
  function dialogoSinEscena(cuerpo) {
    App.sinEscena = cuerpo;
    abrirDialogo("<h2>" + T("app.no_hay_una_escena_abierta") + "</h2><p>" + T("app.texto_es_una_nota_de_la") + "</p>" +
      '<blockquote>' + esc(cuerpo) + '</blockquote>' +
      '<div class="fila"><button class="primario" data-sin-escena="escena">' + T("app.iniciar_una_escena") + "</button> " +
      '<button data-sin-escena="contexto">' + T("app.convertirlo_en_un_contexto_nuevo") + "</button> " +
      '<button data-sin-escena="nota">' + T("app.anotarlo_como_nota") + "</button> " +
      "<button data-cerrar-dialogo>" + T("app.cancelar") + "</button></div>");
  }

  async function resolverSinEscena(modo, titulo) {
    const cuerpo = App.sinEscena;
    if (cuerpo == null) return;
    App.sinEscena = null;
    cerrarDialogo();
    limpiarEntrada();
    if (modo === "escena") {
      // Se inicia igual que con el botón «Nueva escena» del menú (pregunta qué esperás y corre su procedimiento); la nota entra después.
      const ns = buscarComando(T("app.nueva_escena")), antes = App.partida.numeroEscena();
      if (ns && ns.atajo) await lanzarAccion(ns.atajo); else App.partida.abrirEscena({});
      const e = App.partida.escenaActual();
      if (e && e.abierta && e.numero !== antes) notaDeEscena(cuerpo);
      else { $("#texto-entrada").value = "> " + cuerpo; $("#texto-entrada").focus(); } // se canceló: el texto vuelve al cuadro
    }
    else if (modo === "contexto") {
      // Viene del diario: va en un cuadro de la nota nueva (el Texto queda para escribir a mano).
      const n = App.partida.agregarContexto({ titulo, texto: "" });
      App.partida.anotarEnContexto(n.id, { texto: cuerpo, diario: "proximo" });
      App.partida.anotar({ tipo: "contexto", titulo: nombreNota(n), texto: cuerpo, notaId: n.id });
      pintarDiario();
    } else anotarNota(cuerpo, N.interprete.sugerencias(cuerpo, App.contenido, App.partida).concat(sugerenciaMarcas(cuerpo)));
  }

  // Ejecuta una interpretación. opciones: { reemplaza: id de la tirada que se corrige, forzar: tirar aunque ya haya respuesta }.
  async function ejecutarInterp(it, opciones) {
    const intencion = intencionDe(it.intencion);
    const sugerencias = it.sugerencias || [];
    for (const m of it.menciones) App.partida.mencionar(m.lista, m.nombre);
    // Un PNJ nombrado sin @ (o elegido en la etiqueta) también cuenta como el último mencionado.
    for (const [k, def] of Object.entries((intencion && intencion.parametros) || {})) {
      const lista = def.mencion ? listaDeMarca(def.mencion) : null;
      if (lista && it.parametros[k]) App.partida.mencionar(lista, it.parametros[k]);
    }
    // Una intención que necesita una tabla («{tabla}» en su procedimiento) pero el texto no nombra ninguna
    // (ej. «Tirar en una tabla por nombre» elegida a mano): se pregunta en cuál. «Tirar de nuevo» no vuelve a preguntar.
    if (intencion && intencion.procedimiento) {
      for (const [k, def] of Object.entries(intencion.parametros || {})) {
        if (!def.catalogo || it.parametros[k] || !String(intencion.procedimiento).includes("{" + k + "}")) continue;
        App.ocupado = true;
        const elegida = await preguntarAlJugador({ texto: T("app.en_que_tabla_tiro"), opciones: [], otra: { ayuda: T("app.elegi_la_tabla"), intencion: intencion.id, parametro: k }, directo: true });
        App.ocupado = false;
        it.parametros[k] = elegida;
      }
    }
    const proc = N.interprete.procedimiento(intencion, it.parametros);
    if (!proc) {
      App.textoEnviado = null;
      const texto = opciones.reemplaza ? it.texto : it.textoCompleto || it.texto;
      const regs = sugerenciasRegistro(texto);
      // Sin marca de nota: ofrece sumar al registro y, si lo hace, la frase queda suelta (una afirmación no es un comentario de la tirada anterior).
      anotarNota(texto, sugerencias.concat(regs, sugerenciasMover(texto, sugerencias)), opciones.reemplaza, regs.length > 0, opciones.aprendio, it.desdeAtajo ? null : guardable(it));
      return;
    }
    const previa = intencion.recordar && !opciones.forzar ? App.partida.preguntaPrevia(it.base) : null;
    // Un eje que el texto no dijo (y que el paquete marca con `preguntar`, ej. la probabilidad): se pregunta antes de tirar.
    // La elección queda en la etiqueta, así que «Tirar de nuevo» no vuelve a preguntar.
    if (!previa) {
      for (const [k, def] of Object.entries(intencion.parametros || {})) {
        if (!def.eje || !def.preguntar || it.parametros[k]) continue;
        const ops = opcionesDeEje(def.eje);
        if (!ops.length) continue;
        App.ocupado = true;
        const elegida = await preguntarAlJugador({ texto: def.texto || k, opciones: ops });
        App.ocupado = false;
        it.parametros[k] = elegida;
      }
    }
    if (it.contexto && !opciones.reemplaza) {
      anotarNota(it.contexto, sugerenciasRegistro(it.contexto).concat(sugerenciasMover(it.contexto)), null, true);
      if (App.textoEnviado) App.textoEnviado = it.texto;   // la parte de contexto ya quedó anotada: si se cancela, vuelve solo la pregunta
    }

    const info = { texto: it.texto, interp: guardable(it), sugerencias, reemplaza: opciones.reemplaza, libresPrevios: opciones.libres || null,
      aprendizaje: opciones.aprendio ? { ejemplo: opciones.aprendio.ejemplo, anterior: opciones.aprendio.anterior, activo: true } : null };
    if (previa) {
      App.textoEnviado = null;
      registrar({ tipo: "jugada", texto: it.texto, interp: info.interp, previa: true, interpretacion: previa.escena ? T("app.ya_respondida_en_la_escena", { escena: previa.escena }) : T("app.ya_respondida_antes"),
        lineas: [{ tipo: "narrado", texto: previa.resultado }], sugerencias: sugerencias.slice(), aprendizaje: info.aprendizaje || undefined }, opciones.reemplaza);
      return;
    }
    const entrada = Object.assign({ texto: it.base, menciones: it.menciones.map((m) => m.nombre) }, it.parametros);
    // Lo que dice la etiqueta manda sobre «el último mencionado»: si elegiste «Sin PNJ», la tirada no usa el último PNJ.
    const fijos = {};
    for (const [k, def] of Object.entries(intencion.parametros || {})) {
      const lista = def.mencion && def.ultimo ? listaDeMarca(def.mencion) : null;
      if (lista) fijos[lista] = it.parametros[k] || null;
    }
    if (Object.keys(fijos).length) entrada.__ultimos = fijos;
    // «Tirar de nuevo»: lo que la tirada anterior marcó para mantener (`conservar_al_repetir`, ej. «Buscar lugar» ya encontrado).
    if (opciones.conservados) entrada.__conservados = opciones.conservados;
    info.interpretacion = resumenInterpretacion(it);
    info.recordar = intencion.recordar ? it.base : null;
    await correr(proc, entrada, info);
  }

  function registrar(entrada, reemplaza) {
    if (reemplaza) App.partida.descartar(reemplaza);
    const e = App.partida.anotar(entrada, reemplaza);
    pintarDiario();
    return e;
  }

  async function correr(proc, entrada, info) {
    // En una mazmorra generada, «Tras una puerta», «Pasillo»… no tiran: revelan lo que ya estaba (pedido del jugador).
    const av = !info.reemplaza && avanceGenerado(proc);
    if (av && revelarGrupo(av.mapa, av.grupo.id, info)) { App.textoEnviado = null; pintarInterpretacion(); return; }
    App.ocupado = true;
    let lineas, sugerencias = (info.sugerencias || []).slice(), error = null, cambioMapa = null, avisosAyuda = [], rastro = null, botones = null, conservados = null, ofertas = [];
    // Al reemplazar una tirada, lo que dibujó en el mapa de mazmorra se saca antes de volver a tirar (así no queda duplicado).
    if (info.reemplaza) App.partida.descartar(info.reemplaza);
    const marcaMapa = N.mazmorra ? N.mazmorra.marca(App.partida.datos) : null;
    App.marcaMapa = marcaMapa;   // lo que dibuje el mapa al crecer en el medio no es de esta tirada (ver dibujarEntradaMazmorra)
    // Si esta jugada cierra la escena abierta, se anota cuál (el diario ofrece «Reabrir escena» en ese mensaje).
    const escenaAntes = App.partida.escenaActual(), abiertaAntes = !!(escenaAntes && escenaAntes.abierta);
    App.corriendo = info;   // la tirada en curso (la usa «Otra…» de la pregunta abierta)
    info.libres = [];       // lo que se escribe en los carteles de texto libre, en orden (para precargarlo al «Tirar de nuevo»)
    const barrasAntes = info.texto ? fotoBarras() : null;   // para no ofrecer «¿Mover…?» de lo que la tirada ya movió
    let movio = [];
    try {
      const r = await App.motor.ejecutar(proc, entrada);
      if (marcaMapa) cambioMapa = N.mazmorra.diferencia(marcaMapa, App.partida.datos);
      lineas = r.lineas;
      avisosAyuda = r.avisos || [];
      rastro = { tiradas: r.tiradas || [], elegidos: r.elegidos || [] };   // qué salió, para las «Pistas»
      botones = r.botones && r.botones.length ? r.botones : null;          // paso `botones`: se muestran debajo del resultado
      conservados = r.conservados || null;                                   // lo que «Tirar de nuevo» mantiene (`conservar_al_repetir`)
      ofertas = r.ofertas || [];                                             // paso `ofrecer`: tiradas para elegir, debajo del resultado
      // Si el procedimiento ya propone anotar en una lista, se descarta lo que el intérprete dedujo de la frase para esa lista
      // (ej. «Entro a la Mazmorra» → «Mazmorra», cuando el procedimiento propone el tipo de mazmorra).
      const listasProp = new Set(r.sugerencias.map((s) => s.lista));
      sugerencias = sugerencias.filter((x) => !(x.deFrase && listasProp.has(x.lista)));
      for (const s of r.sugerencias) {
        const igual = s.nombre ? sugerencias.find((x) => x.lista === s.lista && U.normalizar(x.nombre) === U.normalizar(s.nombre)) : null;
        if (!igual) sugerencias.push(s);
        else if (s.campos) igual.campos = Object.assign({}, igual.campos, s.campos); // ej. la relación elegida en la etiqueta
      }
      // Lo escrito por el jugador que nombra un marcador con «!» ofrece moverlo con la tirada (salvo que ya lo haya movido).
      if (barrasAntes) {
        const despues = fotoBarras();
        movio = [...despues.keys()].filter((id) => barrasAntes.get(id) !== despues.get(id));
        sugerencias = sugerencias.concat(sugerenciasMover(info.texto, sugerencias, movio));
      }
    } catch (e) {
      error = e;
      lineas = [{ tipo: "aviso", texto: T("app.error", { message: e.message }) }];
    }
    App.ocupado = false;
    App.pregunta = null;
    App.corriendo = null;
    App.marcaMapa = null;
    App.textoEnviado = null;
    const cierraEscena = abiertaAntes && !error && !escenaAntes.abierta ? escenaAntes.numero : undefined;
    // Con tiradas ofrecidas (paso `ofrecer`, ej. «¿Pasa algo?»), el resultado queda retenido: primero se elige y después se ve todo junto.
    const retenida = !error && ofertas.length ? { ofertas } : undefined;
    if (retenida) soltarRetenidasAnteriores();
    const reg = registrar({ retenida, tipo: "jugada", cierraEscena, texto: info.texto || "", interpretacion: info.interpretacion || "", interp: info.interp || null, lineas, sugerencias, movio: movio.length ? movio : undefined, aprendizaje: info.aprendizaje || App.aprendioEnPregunta || undefined, mazmorra: cambioMapa || undefined, libres: info.libres.some(Boolean) ? info.libres.slice() : undefined, rastro: rastro && (rastro.tiradas.length || rastro.elegidos.length) ? rastro : undefined, botones: botones || undefined, conservados: conservados || undefined }, info.reemplaza);
    App.aprendioEnPregunta = null;
    if (info.recordar && !error) {
      const narrada = lineas.find((l) => l.tipo === "narrado");
      const mec = lineas.find((l) => l.tipo === "mecanico");
      App.partida.recordarPregunta(info.recordar, (mec ? mec.texto.split("→").pop().trim() : "") + (narrada ? " — " + narrada.texto : ""), reg.id);
    }
    pintarInterpretacion();
    $("#texto-entrada").focus();
    if (!error) {
      N.ayuda.evento("jugada", { procedimiento: proc && proc.id, intencion: info.interp && info.interp.intencion });
      for (const a of avisosAyuda) N.ayuda.evento(a);   // avisos que pidió el propio procedimiento (paso `ayuda_evento`)
    }
  }



  // Corregir la etiqueta de una tirada del diario: la anterior queda tachada y se vuelve a tirar.
  function reinterpretar(id, campo, valor) {
    // Si había una pregunta sin responder (ej. una pregunta abierta), cambiar la etiqueta la cancela y sigue con lo nuevo.
    if (App.pregunta) cancelarPregunta();
    if (App.ocupado) return;
    const e = App.partida.entradaDiario(id);
    if (!e || !e.interp || e.descartada) return;
    const viejo = e.interp;
    let nuevo;
    if (campo === "intencion") nuevo = interpConIntencion(viejo, valor);
    else { nuevo = U.clonar(viejo); nuevo.parametros[campo] = valor; }
    nuevo.aprendido = false;
    const aprendio = viejo.texto ? aprenderCorreccion(viejo, nuevo) : null; // lo lanzado con un botón no tiene frase de la que aprender
    ejecutarInterp(nuevo, { reemplaza: id, forzar: true, aprendio });
  }

  // La misma frase, entendida con otra intención (`valor` como en el desplegable de corrección: «id» o «id::tema»).
  function interpConIntencion(viejo, valor) {
    const nuevo = U.clonar(viejo);
    const elegida = partirIntencion(valor);
    nuevo.soloGrupo = elegida.grupo;
    const ejes = Object.assign({}, viejo.ejes);
    const anterior = intencionDe(viejo.intencion);
    for (const [k, def] of Object.entries((anterior && anterior.parametros) || {})) {
      if (def.eje && viejo.parametros[k]) ejes[def.eje] = viejo.parametros[k];
    }
    nuevo.intencion = elegida.id;
    nuevo.ejes = ejes;
    nuevo.parametros = N.interprete.parametros(intencionDe(elegida.id), viejo.base, undefined, undefined, viejo.menciones, App.contenido, { ejes, partida: App.partida });
    soltarTablaDeOtroGrupo(intencionDe(elegida.id), nuevo.parametros, elegida.grupo);
    nuevo.aprendido = false;
    return nuevo;
  }

  // «Otra…» de la pregunta abierta: se elige de la lista de corrección cómo resolver la frase. Es como corregir la
  // etiqueta: la pregunta se cancela, la frase se tira con lo elegido y se recuerda para frases parecidas.
  function resolverConIntencion(valor) {
    const info = App.corriendo;
    if (!valor || !info || !info.interp) return;
    cancelarPregunta();
    const viejo = info.interp;
    const nuevo = interpConIntencion(viejo, valor);
    nuevo.sugerencias = info.sugerencias || [];
    const aprendio = viejo.texto ? aprenderCorreccion(viejo, nuevo) : null;
    ejecutarInterp(nuevo, { forzar: true, aprendio });
  }

  function usarPrevia() {
    const it = App.interp;
    const previa = App.partida.preguntaPrevia(it.base);
    if (it.contexto) anotarNota(it.contexto, [], null, true);
    limpiarEntrada(it);
    registrar({ tipo: "jugada", texto: it.texto, interp: guardable(it), previa: true, interpretacion: previa.escena ? T("app.ya_respondida_en_la_escena", { escena: previa.escena }) : T("app.ya_respondida_antes"),
      lineas: [{ tipo: "narrado", texto: previa.resultado }], sugerencias: it.sugerencias || [] });
  }

  // Un procedimiento le pide algo al jugador: se muestra en la caja de interpretación.
  // Con `directo` (y `otra`) se abre ya la lista de todas las tablas, sin botones previos.
  function preguntarAlJugador({ texto, opciones, libre, omitir, proponer, otra, directo }) {
    return new Promise((resolver) => {
      const q = App.pregunta = { resolver, texto, libre, omitir, otra, proponer, directo: !!(directo && otra), aprender: {}, opciones: [] };
      // Cartel de texto libre: al «Tirar de nuevo», trae escrito lo que se puso en el mismo cartel la vez anterior.
      const enCurso = libre && App.corriendo && App.corriendo.libres;
      if (enCurso) {
        q.libreN = App.corriendo.libres.length;
        App.corriendo.libres.push("");
        q.valor = (App.corriendo.libresPrevios || [])[q.libreN] || "";
      }
      q.opciones = proponer ? opcionesSugeridas(opciones, proponer) : opciones;
      for (const o of q.opciones) if (o.aprender) q.aprender[o.id] = o.aprender;
      pintarPregunta(q.directo);
    });
  }

  // Las `cantidad` opciones que más se acercan a la frase: primero lo que el jugador ya corrigió en frases
  // parecidas, después las tablas cuyos temas coinciden y, si faltan, las opciones fijas del paquete.
  function opcionesSugeridas(fijas, proponer) {
    const c = App.contenido, tablas = proponer.tablas;
    const n = proponer.cantidad || 3;
    const salida = [], vistas = new Set();
    const poner = (o) => { if (o && !vistas.has(o.id) && salida.length < n) { vistas.add(o.id); salida.push(o); } };
    const deTabla = (id) => {
      const t = c.tablas[id];
      return t ? { id, texto: T("app.tabla_3", { nombre: t.nombre }), aprender: { intencion: tablas.intencion, parametros: { [tablas.parametro]: id } } } : null;
    };
    for (const e of N.aprendizaje.parecidas(N.interprete.clave(proponer.texto, c, App.partida), c)) {
      const co = e.corregida;
      const fija = fijas.find((o) => o.aprender && o.aprender.intencion === co.intencion);
      if (fija) poner(fija);
      else if (tablas && co.intencion === tablas.intencion) poner(deTabla((co.parametros || {})[tablas.parametro]));
    }
    if (tablas) for (const id of N.interprete.tablasCercanas(proponer.texto, c, App.partida)) poner(deTabla(id));
    for (const o of fijas) poner(o);
    return salida;
  }

  // La pregunta en la caja de interpretación. Con «otra», se elige entre todas las tablas.
  function pintarPregunta(modoOtra) {
    const q = App.pregunta;
    if (!q) return;
    const caja = $("#interpretacion");
    let h = '<div class="fila pregunta"><span>' + esc(q.texto) + "</span></div><div class=\"fila\">";
    // Con `intenciones`, la lista es la misma que la de corregir la etiqueta (sin la intención que se está tirando).
    const enCurso = q.otra && q.otra.intenciones && App.corriendo && App.corriendo.interp;
    if (modoOtra) {
      h += '<span class="etiqueta">' + esc(q.otra.ayuda || T("app.elegi_de_la_lista_la_tabla")) + '</span>' +
        (enCurso
          ? '<select data-otra-intencion><option value="">' + T("app.elegi_como_resolverlo") + "</option>" + opcionesIntencion(null, null, enCurso.intencion) + "</select>"
          : '<select data-otra><option value="">' + T("app.elegi_una_tabla") + "</option>" + opcionesHtml(opcionesParametro({ catalogo: true }, ""), "", sinTabla) + "</select>") +
        (q.directo ? "" : '<button type="button" data-volver-opciones>' + T("app.volver") + "</button>");
    } else {
      if (q.libre) h += '<input id="respuesta-libre" class="ancho" placeholder="' + T("app.escribi_aca") + '" value="' + esc(q.valor || "") + '"><button type="button" class="primario" data-responder-libre>' + T("app.aceptar") + '</button><button type="button" data-responder="">' + esc(q.omitir || T("app.omitir")) + "</button>";
      for (const o of q.opciones) h += '<button type="button" data-responder="' + esc(o.id) + '">' + esc(o.texto) + "</button>";
      if (q.otra) h += '<button type="button" data-otra-tabla title="' + (q.otra.intenciones ? T("app.elegir_de_la_lista_de_correccion") : T("app.elegir_entre_todas_las_tablas")) + '">' + esc(q.otra.texto || T("app.otra_2")) + "</button>";
    }
    h += '<button type="button" class="cancelar" data-cancelar-pregunta title="' + T("app.dejar_sin_hacer_no_se_anota") + '">' + T("app.cancelar") + "</button>";
    caja.innerHTML = h + "</div>";
    caja.hidden = false;
    const campo = modoOtra ? caja.querySelector("select[data-otra], select[data-otra-intencion]") : $("#respuesta-libre");
    if (campo) { campo.focus(); if (!modoOtra && q.valor) campo.select(); } // precargado: Enter lo repite, escribir lo reemplaza
  }

  // Lo que se elige en una pregunta con sugerencias se recuerda como corrección de esa frase.
  function aprenderEleccion(q, valor) {
    const ap = q.proponer && q.aprender[valor];
    if (!ap) return;
    const c = App.contenido;
    const r = N.aprendizaje.registrar({
      texto: q.proponer.texto, clave: N.interprete.clave(q.proponer.texto, c, App.partida), propuesta: null,
      corregida: { intencion: ap.intencion, parametros: ap.parametros || {} }, paquetes: App.partida.datos.paquetes.slice(),
    });
    // La tirada que sale de esta pregunta lleva el aviso «se recordará… / No aprender» (ver correr).
    App.aprendioEnPregunta = r ? { ejemplo: r.ejemplo, anterior: r.anterior, activo: true } : null;
  }

  // Cancelar: el procedimiento queda sin terminar (su promesa no se resuelve) y no se anota nada.
  // Si la tirada salió de lo escrito en el cuadro, el texto vuelve al cuadro (si el cuadro está vacío), para corregirlo o reenviarlo.
  function cancelarPregunta() {
    if (!App.pregunta) return;
    App.pregunta = null;
    App.aprendioEnPregunta = null;
    App.ocupado = false;
    App.corriendo = null;
    $("#interpretacion").hidden = true;
    const entrada = $("#texto-entrada");
    if (App.textoEnviado && !entrada.value.trim()) entrada.value = App.textoEnviado;
    App.textoEnviado = null;
    entrada.focus();
  }

  // deTexto: la respuesta salió del campo de texto libre (no de un botón).
  function responder(valor, deTexto) {
    if (!App.pregunta) return;
    const q = App.pregunta;
    const r = q.resolver;
    if (q.libreN !== undefined && App.corriendo && App.corriendo.libres) App.corriendo.libres[q.libreN] = deTexto ? valor : "";
    aprenderEleccion(q, valor);
    App.pregunta = null;
    $("#interpretacion").hidden = true;
    r(valor);
  }

  // ---------- Sugerencias de anotación ----------

  // `boton`: el botón con que se mandó el formulario (para los botones extra de una sugerencia de nota).
  async function aceptarSugerencia(form, boton) {
    const e = App.partida.entradaDiario(form.dataset.entrada);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    if (s.tipo === "nombre") {
      const nuevo = form.texto.value.trim();
      if (!nuevo) { form.texto.focus(); return; }
      const el = App.partida.lista(s.lista).find((x) => x.id === s.id);
      if (el) { s.nombre = el.nombre; s.texto = nuevo; App.partida.editar(s.lista, el.id, { nombre: nuevo }); App.partida.mencionar(s.lista, nuevo, el.id); }
      s.estado = "anotada";
      App.partida.cambio();
      pintarDiario();
      return;
    }
    if (s.tipo === "marcar") {
      e.texto = s.texto;
      for (const m of s.marcas) App.partida.mencionar(m.lista, m.nombre);
      s.estado = "anotada";
      // En una nota o tirada, un marcador recién marcado («!Hilo») ofrece moverlo con ese mensaje (si la tirada no lo movió ya).
      if ((e.tipo === "nota" && !e.aviso) || e.tipo === "jugada") e.sugerencias = e.sugerencias.concat(sugerenciasMover(e.texto, e.sugerencias, e.movio));
      App.partida.cambio();
      pintarDiario();
      return;
    }
    if (s.tipo === "mover") {
      // Mueve una barra del marcador con su `al_mover` (como el − / + del panel), con el texto del mensaje (el de ahora, por si
      // se corrigió; una tirada, «pregunta → respuesta») como `entrada.<nota_como>`: no pregunta «¿Qué pasó?». Queda hecho;
      // para mover más, el panel o la ficha.
      const el = App.partida.lista(s.lista).find((x) => x.id === s.id);
      const ck = boton && boton.dataset.moverCampo, delta = boton ? Number(boton.dataset.delta) : 0;
      const cd = el && ck && ((App.contenido.estado.listas[s.lista] || {}).campos || {})[ck];
      const am = cd && cd.al_mover && App.contenido.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
      if (!am || !delta || App.ocupado) return;
      const nombre = N.rotuloBarra(App.contenido, s.lista, el, ck) || cd.texto || ck;
      s.estado = "anotada";
      s.hecho = nombre + (delta > 0 ? " +1" : " −1");
      App.partida.cambio();
      pintarDiario();
      const entrada = Object.assign({ texto: "" }, am.entrada || {}, { lista: s.lista, id: el.id, campo: ck, cuanto: delta });
      // (De la pregunta de una tirada se sacan los atajos que escribió el jugador, ej. el «+» de la probabilidad.)
      const msj = e.tipo === "jugada" && e.texto ? Object.assign({}, e, { texto: N.interprete.extraerAtajos(e.texto, App.contenido).texto.trim() }) : e;
      if (am.nota_como) entrada[am.nota_como] = N.pistas.textoDeEntrada(App.partida, msj);
      await correr(am.procedimiento, entrada, { texto: "", interpretacion: nombreVisible(s.lista, el) + ": " + s.hecho });
      return;
    }
    if (s.tipo === "campos") {
      const el = App.partida.lista(s.lista).find((x) => x.id === s.id);
      if (el) App.partida.editar(s.lista, el.id, { campos: Object.assign({}, el.campos, s.campos) });
      s.estado = "anotada";
      App.partida.cambio();
      pintarDiario();
      return;
    }
    if (s.tipo === "nota-en") {
      const texto = form.notas.value.trim();
      const el = App.partida.lista(s.lista).find((x) => x.id === s.id);
      const def = App.contenido.estado.listas[s.lista];
      // Si la lista tiene registro, la nota va ahí; si no, en un cuadro aparte de la ficha (con «↩ ver en el diario»).
      const anotar = () => {
        if (!el || !texto) return;
        if (def && def.registro && def.registro.texto) App.partida.agregarRegistro(s.lista, s.id, { texto, origen: "nota", diario: form.dataset.entrada });
        else App.partida.anotarEn(s.lista, el.id, { texto, diario: form.dataset.entrada });
      };
      // Un botón extra de la sugerencia (ej. «Anotar y avanzar»): además de anotar, corre su procedimiento sobre el elemento.
      // Con `nota_como`, el texto va dentro de lo que anote el procedimiento (una sola nota, ej. la del avance).
      const b = boton && boton.dataset.botonSug !== undefined && s.botones ? s.botones[Number(boton.dataset.botonSug)] : null;
      const corre = b && el && !App.ocupado;
      const adentro = corre && b.nota_como && texto;
      if (!adentro) anotar();
      s.texto = texto;
      s.estado = "anotada";
      if (b) s.boton = b.texto;
      App.partida.cambio();
      pintarDiario();
      if (!corre) return;
      const cuantas = () => { const x = App.partida.lista(s.lista).find((y) => y.id === s.id) || {}; return (x.anotaciones || []).length + (x.registro || []).length; };
      const antes = cuantas();
      const entrada = Object.assign({ texto: "" }, b.entrada || {}, { lista: s.lista, id: el.id });
      if (adentro) entrada[b.nota_como] = texto;
      await correr(b.procedimiento, entrada, { texto: "", interpretacion: b.texto });
      // Si el procedimiento no anotó nada (ej. el hilo ya estaba lleno), lo escrito no se pierde: se anota aparte.
      if (adentro && cuantas() === antes) { anotar(); App.partida.cambio(); pintarDiario(); }
      return;
    }
    if (s.tipo === "registro") {
      const texto = form.texto.value.trim();
      if (!texto) { form.texto.focus(); return; }
      App.partida.agregarRegistro(s.lista, s.id, { texto, origen: form.origen ? form.origen.value : "", diario: form.dataset.entrada });
      s.estado = "anotada";
      App.partida.cambio();
      pintarDiario();
      return;
    }
    const nombre = form.nombre.value.trim();
    if (!nombre) { form.nombre.focus(); return; }
    const campos = leerCampos(form, s.lista);
    const notas = form.notas ? form.notas.value.trim() : (s.notas || "");
    const sobre = s.id ? App.partida.lista(s.lista).find((x) => x.id === s.id) : null;
    const previo = sobre || App.partida.buscar(s.lista, nombre);
    if (sobre) {
      // Completa el elemento que ya existía (ej. la casilla): nombre, campos y notas nuevos; lo que no se toca se conserva.
      const notaVieja = String(sobre.notas || "");
      const nuevos = Object.assign({}, sobre.campos, campos);
      for (const k of s.vaciar || []) if (!(k in campos)) nuevos[k] = "";
      // Un solo terreno por casilla: si el rasgo nuevo es también un terreno (colinas, pantano…), ese pasa a ser el terreno.
      const defL = App.contenido.estado.listas[s.lista], gen = defL && defL.mapa && defL.mapa.generador, tr = terrenoDelRasgo(defL, nuevos);
      if (gen && tr) nuevos[gen.campo_terreno] = tr;
      // Si el rasgo cambió, las notas viejas hablaban del anterior: se reemplazan por las nuevas.
      const cambioRasgo = gen && gen.campo_principal && String(sobre.campos[gen.campo_principal] || "") !== String(nuevos[gen.campo_principal] || "");
      const notaBase = cambioRasgo ? "" : notaVieja;
      App.partida.editar(s.lista, sobre.id, { nombre, campos: nuevos, notas: notas && !notaBase.includes(notas) ? (notaBase ? notaBase + "\n" + notas : notas) : notaBase });
    }
    const antes = App.partida.ultimo(s.lista);
    const nuevo = !sobre && !previo ? App.partida.agregar(s.lista, { nombre, notas, campos, diario: form.dataset.entrada }) : null;
    // Si estás en una mazmorra, el lugar nuevo queda adentro, en la sala donde estás.
    if (nuevo) { const en = ligarSiEnMazmorra(s.lista, nuevo, antes); if (en) s.enSala = en; }
    if (!sobre && previo && notas && !N.Partida.textoNotas(previo).includes(notas)) App.partida.anotarEn(s.lista, previo.id, { texto: notas, diario: form.dataset.entrada });
    s.notas = notas;
    // Una casilla se menciona por su nombre o, si otra se llama igual (ej. dos «Lago»), por su código.
    App.partida.mencionar(s.lista, sobre ? App.partida.nombreUnico(s.lista, App.partida.lista(s.lista).find((x) => x.id === sobre.id) || sobre) : nombre, (sobre || nuevo || previo).id);
    s.nombre = nombre;
    s.campos = campos;
    s.estado = "anotada";
    App.partida.cambio();
    pintarDiario();
  }

  function descartarSugerencia(form) {
    const e = App.partida.entradaDiario(form.dataset.entrada);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    s.estado = "descartada";
    App.partida.cambio();
    pintarDiario();
  }

  // ---------- Diálogos ----------

  function abrirDialogo(html, alPintar) {
    $("#dialogo-contenido").innerHTML = '<button class="cerrar-dialogo" data-cerrar-dialogo aria-label="' + T("app.cerrar") + '">×</button>' + html;
    const d = $("#dialogo");
    if (!d.open) d.showModal();
    if (alPintar) alPintar($("#dialogo-contenido"));
  }

  function cerrarDialogo() { $("#dialogo").close(); }

  // Cierra la ventana y pone el texto en el cuadro de entrada (en el cursor); deja marcada la primera palabra a completar.
  function insertarEnEntrada(texto) {
    cerrarDialogo();
    const e = $("#texto-entrada");
    const ini = e.selectionStart == null ? e.value.length : e.selectionStart, fin = e.selectionEnd == null ? ini : e.selectionEnd;
    const sep = ini > 0 && !/\s/.test(e.value[ini - 1]) ? " " : "";
    e.value = e.value.slice(0, ini) + sep + texto + e.value.slice(fin);
    const m = new RegExp(T("app.para_completar")).exec(texto);
    const base = ini + sep.length;
    e.focus();
    if (m) e.setSelectionRange(base + m.index, base + m.index + m[0].length);
    else e.setSelectionRange(base + texto.length, base + texto.length);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ---------- Ficha al lado del registro ----------
  // Las fichas (y Contexto, el Mapa de relaciones y las secciones ⤢) se abren al lado del registro, no en una ventana:
  // quedan abiertas hasta que el jugador las cierra con ×. «← Atrás» vuelve a la vista anterior.
  // Cada vista de la pila: { clave, titulo, reabrir }. `reabrir()` la vuelve a pintar (devuelve false si ya no existe).
  App.lat = { pila: [], refrescando: false };

  function lateralAbierto() { return !$("#lateral").hidden; }
  function vistaLateral() { const p = App.lat.pila; return lateralAbierto() ? p[p.length - 1] || null : null; }

  // Formularios con cambios sin guardar: si se cambia de vista, se pregunta antes de perderlos.
  function lateralSucio() {
    return !!$("#lateral-contenido").querySelector("form[data-sucio]:is(#form-editar, #form-contexto, .agregar-ficha)");
  }
  function puedeDejarLateral() {
    return !lateralSucio() || confirm(T("app.la_ficha_tiene_cambios_sin_guardar"));
  }

  function abrirLateral(clave, titulo, html, reabrir, alPintar) {
    const pila = App.lat.pila, top = vistaLateral();
    const misma = !!top && top.clave === clave;
    if (!misma && !App.lat.refrescando && top && !puedeDejarLateral()) return;
    if (!lateralAbierto()) pila.length = 0;   // al reabrir después de cerrar, el historial empieza de nuevo
    const c = $("#lateral-contenido");
    const arriba = misma ? c.scrollTop : App.lat.refrescando && top ? top.scroll || 0 : 0;
    if (top && !misma && !App.lat.refrescando) top.scroll = c.scrollTop;   // para volver atrás al mismo lugar
    // Al repintar (o volver atrás), la vista reemplaza a la de arriba aunque haya cambiado (ej. la nota elegida ya no se ve).
    if (misma || (App.lat.refrescando && top)) Object.assign(top, { clave, titulo, reabrir });
    else { pila.push({ clave, titulo, reabrir }); if (pila.length > 60) pila.shift(); }
    // Una ventana abierta (ej. el mapa, desde donde se pidió la ficha) se cierra, como antes al reemplazarla por la ficha.
    if (!App.lat.refrescando) cerrarDialogo();
    // Si se repinta la misma vista, lo escrito y no guardado se conserva (y el foco, si estaba en un campo).
    const foco = misma && document.activeElement && c.contains(document.activeElement) && document.activeElement.form ? document.activeElement : null;
    const focoClave = foco && foco.name ? [claveForm(foco.form, c), foco.name] : null;
    const guardados = misma ? Array.from(c.querySelectorAll("form[data-sucio]")).map((f) => ({ clave: claveForm(f, c), valores: valoresForm(f) })) : [];
    // Lo plegable con nombre propio (ej. «Lo nombran» de la ficha) sigue abierto si lo estaba.
    const abiertas = misma ? Array.from(c.querySelectorAll("details[class][open]")).map((x) => x.className) : [];
    c.innerHTML = html;
    for (const k of abiertas) { const x = Array.from(c.querySelectorAll("details[class]")).find((y) => y.className === k); if (x) x.open = true; }
    for (const g of guardados) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => claveForm(x, c) === g.clave);
      if (f) { ponerValoresForm(f, g.valores); f.dataset.sucio = "1"; aplicarMostrar(f); }
    }
    c.scrollTop = arriba;
    mostrarLateral(true);
    const atras = $("[data-lateral-atras]"), prev = pila[pila.length - 2];
    atras.disabled = !prev;
    atras.title = prev ? T("app.volver_a", { titulo: prev.titulo }) : T("app.no_hay_una_ficha_anterior");
    $("#lateral-extra").innerHTML = "";   // botones propios de una vista (ej. el mapa): los vuelve a poner `alPintar`
    if (alPintar) alPintar(c);
    if (focoClave && !c.contains(document.activeElement)) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => claveForm(x, c) === focoClave[0]);
      const campo = f && f.elements[focoClave[1]];
      if (campo && campo.focus) campo.focus();
    }
  }

  function mostrarLateral(si) {
    $("#lateral").hidden = !si;
    $("#divisor").hidden = !si;
    $(".principal").classList.toggle("con-lateral", si);
    const ancho = Number(App.prefs && App.prefs.anchoLateral);
    if (ancho) $(".principal").style.setProperty("--ancho-lateral", ancho + "px");
  }

  function ponerAnchoPanel() {
    const ancho = Number(App.prefs && App.prefs.anchoPanel);
    if (ancho) $(".principal").style.setProperty("--ancho-panel", ancho + "px");
  }

  function cerrarLateral() {
    if (!lateralAbierto() || !puedeDejarLateral()) return;
    mostrarLateral(false);
    App.lat.pila.length = 0;
    $("#lateral-contenido").innerHTML = "";
    $("#lateral-extra").innerHTML = "";
  }

  // Vuelve a la vista anterior; las que ya no existen (ej. un elemento borrado) se saltean.
  function atrasLateral(sinPreguntar) {
    const p = App.lat.pila;
    if (p.length < 2 || (!sinPreguntar && !puedeDejarLateral())) return;
    p.pop();
    while (p.length) {
      App.lat.refrescando = true;   // la vista anterior queda arriba de la pila: se repinta, no se agrega
      App.lat.volviendo = true;
      let ok;
      try { ok = p[p.length - 1].reabrir(); } finally { App.lat.refrescando = false; App.lat.volviendo = false; }
      if (ok !== false) return;
      p.pop();
    }
    mostrarLateral(false);
  }

  // Pinta otra vista en lugar de la de arriba de la pila (sin sumarla al historial).
  function reemplazarLateral(pintar) {
    App.lat.refrescando = true;
    try { pintar(); } finally { App.lat.refrescando = false; }
  }

  // Cuando cambia la partida, la vista abierta se repinta (lo escrito y no guardado se conserva).
  function refrescarLateral() {
    const v = vistaLateral();
    if (!v) return;
    App.lat.refrescando = true;
    let ok;
    try { ok = v.reabrir(); } finally { App.lat.refrescando = false; }
    if (ok === false) {
      // Lo que mostraba ya no existe (ej. se borró): se vuelve a la anterior o se cierra.
      if (App.lat.pila.length > 1) atrasLateral(true); else { mostrarLateral(false); App.lat.pila.length = 0; }
    }
  }

  function claveForm(f, c) { return f.id || "form#" + Array.from(c.querySelectorAll("form")).indexOf(f); }

  function valoresForm(f) {
    return Array.from(f.elements).filter((x) => x.name).map((x) => x.type === "checkbox" || x.type === "radio" ? [x.name, x.value, x.checked] : [x.name, null, x.value]);
  }

  function ponerValoresForm(f, valores) {
    const usados = new Map();
    for (const [nombre, valor, dato] of valores) {
      if (valor !== null) {
        const x = Array.from(f.elements).find((e) => e.name === nombre && e.value === valor);
        if (x) x.checked = dato;
      } else {
        const i = usados.get(nombre) || 0;
        usados.set(nombre, i + 1);
        const x = Array.from(f.elements).filter((e) => e.name === nombre)[i];
        if (x) x.value = dato;
      }
    }
  }

  // Arrastrar la línea entre el registro y la ficha, o entre la ficha (o el registro) y el panel, cambia su ancho
  // (se recuerda en este navegador). La columna crece hacia la izquierda: arrastrar a la izquierda la ensancha.
  // El registro conserva al menos 260 px; la ficha, 240 px; el panel, 224 px.
  function conectarDivisores() {
    const ancho = (sel) => { const e = $(sel); return e && !e.hidden ? e.getBoundingClientRect().width : 0; };
    const div = (sel, col, variable, pref, minimo, otros) => {
      const d = $(sel);
      let arrastre = null;
      d.addEventListener("pointerdown", (ev) => {
        arrastre = { x: ev.clientX, ancho: $(col).getBoundingClientRect().width, otros: otros() };
        d.setPointerCapture(ev.pointerId);
        d.classList.add("arrastrando");
        ev.preventDefault();
      });
      d.addEventListener("pointermove", (ev) => {
        if (!arrastre) return;
        const total = $(".principal").getBoundingClientRect().width;
        const a = Math.round(Math.max(minimo, Math.min(total - arrastre.otros - 260, arrastre.ancho + arrastre.x - ev.clientX)));
        $(".principal").style.setProperty(variable, a + "px");
        App.prefs[pref] = a;
      });
      const soltar = () => {
        if (!arrastre) return;
        arrastre = null;
        d.classList.remove("arrastrando");
        guardarPreferencias();
      };
      d.addEventListener("pointerup", soltar);
      d.addEventListener("pointercancel", soltar);
    };
    // Lo que ocupan las otras columnas (y las líneas) mientras se arrastra una.
    div("#divisor", "#lateral", "--ancho-lateral", "anchoLateral", 280, () => ancho("#panel") + 12);
    div("#divisor-panel", "#panel", "--ancho-panel", "anchoPanel", 224, () => (ancho("#lateral") ? Math.max(240, ancho("#lateral")) + 12 : 6));
  }

  // Ventana para agregar un elemento a una lista (el «+» junto al título de su sección del panel).
  function dialogoAgregar(lista) {
    const def = App.contenido.estado.listas[lista];
    if (!def) return false;
    // Misma ficha que «Editar», pero vacía: nombre, campos, aliados/enemigos y notas en un solo paso.
    abrirLateral("agregar:" + lista, T("app.agregar_a", { texto: (def.texto || lista) }), "<h2>" + T("app.agregar_a", { texto: esc(def.texto || lista) }) + '</h2><form class="agregar agregar-ficha" data-lista="' + esc(lista) + '" data-cerrar="1" autocomplete="off">' +
      "<label>" + T("app.nombre") + '<input name="nombre" required></label>' +
      camposElegibles(lista).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? selectCampo(k, d, undefined, "", false) : "<label" + (campoVisible(lista, k, {}) ? "" : " hidden") + ">" + esc(d.texto || k) + selectCampo(k, d, valorEfectivo(lista, {}, k), mostrarAttr(lista, k, {}), false) + "</label>" + queHaceValores(d)).join("") +
      "<label>" + T("app.notas") + '<textarea name="notas" rows="3"></textarea></label><button class="primario">' + T("app.agregar") + "</button></form>",
      () => dialogoAgregar(lista),
      (c) => { const i = c.querySelector("input[name=nombre]"); if (i && !App.lat.refrescando) i.focus(); });
  }

  function dialogoAyuda() {
    let h = "<h2>" + T("app.atajos_y_convenciones") + "</h2><table class=\"tabla\"><tbody>";
    // Con `ins`, tocar la fila cierra la ventana y deja ese texto en el cuadro de entrada.
    const fila = (a, b, ins = true) => { h += "<tr" + (ins ? ' class="insertable" data-insertar="' + esc(typeof ins === "string" ? ins : a) + '" title="' + T("app.toca_para_ponerlo_en_el_cuadro") + '"' : "") + "><td><code>" + esc(a) + "</code></td><td>" + b + "</td></tr>"; };
    fila(T("app.enter_2"), T("app.envia_the_adventure_table_entiende_el"), false);
    fila(T("app.shift_enter"), T("app.salto_de_linea"), false);
    fila(T("app.titulo_texto"), T("app.nota_de_contexto_no_se_tira"));
    fila(T("app.titulo_texto_2"), T("app.suma_el_texto_al_final_de"));
    fila(T("app.texto_2"), T("app.nota_de_la_escena_tambien_vale"));
    if (App.prefs.marcaNota) fila(T("app.texto_3", { marcaNota: App.prefs.marcaNota }), T("app.nota_personal_no_se_tira_nada"));
    fila(T("app.ctrl_enter"), T("app.igual_que_el_boton_nota_guarda"), false);
    fila(T("app.afirmacion_pregunta"), T("app.si_el_mensaje_tiene_algo_antes"));
    fila(T("app.nombretabla"), T("app.tira_en_una_tabla_o_usa"));
    // Convenciones que declaran las intenciones de los paquetes (`convencion: { escribir, descripcion, ejemplo }`), ej. las tiradas de dados.
    for (const it of N.interprete.intenciones(App.contenido)) {
      if (it.sombra || !it.convencion || !it.convencion.escribir) continue;
      fila(it.convencion.escribir, it.convencion.descripcion || "", it.convencion.ejemplo || true);
    }
    // Por cada lista con marca: nombrar, sumar notas a uno que existe y anotar uno nuevo (ver `enviar`).
    for (const [k, def] of Object.entries(App.contenido.estado.listas)) {
      if (!def.mencion) continue;
      const m = def.mencion, r = esc(def.texto || k), ej = def.ejemplo || T("app.nombre");
      fila(m + ej + "", T("app.nombra_algo_de_dentro_de_una", { r, x: esc(m + ej), m: esc(m) }));
      fila(T("app.notas_2", { x: m + ej }), T("app.suma_notas_a_algo_que_ya", { r, x: esc(m + m) }));
      fila(T("app.notas_2", { x: m + m + ej }), T("app.anota_uno_nuevo_en_lo_de", { r }));
    }
    h += "</tbody></table>";
    h += "<h3>" + T("app.botones_de_herramientas") + "</h3><p>" + T("app.cada_paquete_tiene_su_menu_arriba") + "</p>";
    const atajos = N.interprete.atajosDisponibles(App.contenido);
    const claves = Object.keys(atajos);
    if (claves.length) {
      h += "<h3>" + T("app.probabilidad_y_otros_ejes") + "</h3><p>" + T("app.escribilos_como_palabra_suelta_en") + "</p><table class=\"tabla\"><tbody>";
      for (const a of claves) h += "<tr class=\"insertable\" data-insertar=\"" + esc(a) + "\" title=\"" + T("app.toca_para_ponerlo_en_el_cuadro") + "\"><td><code>" + esc(a) + "</code></td><td>" + esc(atajos[a].texto) + "</td></tr>";
      h += "</tbody></table>";
    }
    abrirDialogo(h);
  }

  function dialogoPartidas() {
    const lista = N.Partida.listarGuardadas();
    let h = '<div class="dlg-partidas"><h2>' + T("app.partidas") + "</h2>";
    const c = N.almacen.carpeta(), conCarpeta = !!(c && c.lista);
    const lugarAbierta = N.almacen.lugarDe(App.partida.datos.id);
    h += '<form id="form-nueva" class="nueva-partida"><input name="nombre" placeholder="' + T("app.nombre_de_la_partida_nueva") + '" required>' +
      (conCarpeta ? '<select name="lugar" aria-label="' + T("app.donde_se_guarda_la_partida_nueva") + '" title="' + T("app.donde_se_guarda_la_partida_nueva") + '"><option value="chrome"' + (lugarAbierta === "chrome" ? " selected" : "") + ">" + T("app.en_chrome") + '</option><option value="carpeta"' + (lugarAbierta === "carpeta" ? " selected" : "") + ">" + T("app.en_la_carpeta") + "</option></select>" : "") +
      '<button class="primario">' + T("app.nueva_partida") + "</button></form>";
    h += pintarCarpeta(c);
    h += '<ul class="partidas">';
    for (const p of lista) {
      const actual = p.id === App.partida.datos.id;
      const fecha = new Date(p.actualizada);
      const cuando = isNaN(fecha) ? "" : " · " + fecha.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      // Cada partida es una tarjeta de dos renglones: a la izquierda el nombre (entero, o el cuadro para renombrar la
      // abierta) y debajo los datos, con «mover» como enlace chico al lado de dónde está; a la derecha, los botones.
      // La copia de antes del cambio no va acá: se baja o se borra en «Espacio usado» (decidido por el jugador).
      h += '<li class="partida' + (actual ? " abierta" : "") + '"><div class="partida-cabeza">';
      if (actual) {
        h += '<form id="form-renombrar" class="renombrar"><input name="nombre" value="' + esc(p.nombre) + '" aria-label="' + T("app.nombre_de_la_partida_abierta") + '" required><button title="' + T("app.guardar_el_nombre_nuevo") + '">' + T("app.renombrar") + "</button></form>";
      } else {
        h += '<b class="partida-nombre" title="' + esc(p.nombre) + '">' + esc(p.nombre) + "</b>";
      }
      const enCarpeta = p.lugar === "carpeta", archivo = enCarpeta ? N.almacen.archivoDe(p.id) : null;
      const mover = conCarpeta ? ' <button type="button" class="enlace" data-mover-partida="' + esc(p.id) + '" data-a="' + (enCarpeta ? "chrome" : "carpeta") + '" title="' + (enCarpeta ? T("app.guardarla_en_chrome_y_sacarla_de") : T("app.guardarla_como_archivo_en_la_carpeta", { nombre: esc(c.nombre) })) + '">' + (enCarpeta ? T("app.mover_a_chrome") : T("app.mover_a_la_carpeta")) + "</button>" : "";
      const copias = enCarpeta && conCarpeta ? ' · <button type="button" class="enlace" data-copias-partida="' + esc(p.id) + '" title="' + T("app.ver_las_copias_automaticas_de_esta") + '">' + T("app.copias") + (p.copiasAutomaticas ? "" : " " + T("app.apagadas")) + "</button>" : "";
      const donde = c ? '<span class="partida-lugar" title="' + (enCarpeta ? esc(T("app.archivo_en_la_carpeta", { archivo: (archivo || ""), nombre: c.nombre })) : T("app.guardada_en_chrome")) + '">' + (enCarpeta ? T("app.en_la_carpeta_2") : T("app.en_chrome_2")) + "</span>" + (mover ? " ·" + mover : "") + copias : "";
      h += '</div><small class="partida-datos">' + T("app.escena_s", { escenas: esc(p.escenas), cuando: esc(cuando) }) + (donde ? " · " + donde : "") + "</small>";
      h += '<div class="partida-acciones">' + (actual ? '<span class="insignia">' + T("app.abierta_2") + "</span>"
        : '<button class="primario" data-abrir-partida="' + esc(p.id) + '">' + T("app.abrir") + '</button><button class="peligro" data-borrar-partida="' + esc(p.id) + '" title="' + T("app.borrar_esta_partida") + '">' + T("app.borrar") + "</button>") + "</div>";
      h += "</li>";
    }
    if (!lista.length) h += '<li class="vacia"><small>' + T("app.todavia_no_hay_partidas_guardadas") + "</small></li>";
    h += "</ul>" + pintarPapelera(c) + pintarEspacio(lista) + "</div>";
    abrirDialogo(h);
    rellenarCuota();
  }

  // ---- Papelera (ventana Partidas) ----
  // Borrar una partida la manda acá (pedido del jugador); queda hasta que se restaura o se borra para siempre.
  function pintarPapelera(c) {
    const lista = N.Partida.listarPapelera();
    if (!lista.length) return "";
    let h = '<details id="papelera" class="papelera"><summary>' + T("app.papelera", { nLista: lista.length }) + '</summary><p class="suave">' + T("app.las_partidas_que_borraste_quedan_aca") + '</p><ul class="partidas">';
    for (const p of lista) {
      const f = new Date(p.enPapelera), cuando = isNaN(f) ? "" : " · " + T("app.borrada_el") + " " + f.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      const donde = c ? " · " + (p.lugar === "carpeta" ? T("app.en_la_carpeta_2") : T("app.en_chrome_2")) : "";
      h += '<li class="partida"><div class="partida-cabeza"><b class="partida-nombre" title="' + esc(p.nombre) + '">' + esc(p.nombre) + '</b></div><small class="partida-datos">' + T("app.escena_s_2", { escenas: esc(p.escenas), x: esc(cuando + donde) }) + "</small>" +
        '<div class="partida-acciones"><button type="button" class="primario" data-restaurar-papelera="' + esc(p.id) + '" title="' + T("app.volver_a_ponerla_en_la_lista") + '">' + T("app.restaurar") + '</button><button type="button" class="peligro" data-borrar-papelera="' + esc(p.id) + '">' + T("app.borrar_para_siempre") + "</button></div></li>";
    }
    return h + '</ul><button type="button" class="peligro" data-vaciar-papelera>' + T("app.vaciar_papelera") + "</button></details>";
  }

  // Borra para siempre (con sus copias automáticas, si estaba en la carpeta).
  async function borrarDePapelera(ids) {
    for (const id of ids) {
      if (N.almacen.lugarDe(id) === "carpeta") { try { await N.almacen.borrarCopiasAuto(id); } catch (e) { console.warn(e); } }
      N.Partida.borrarParaSiempre(id);
    }
    liberado();
  }

  // ---- Copias automáticas de una partida (ventana aparte, desde Partidas) ----
  const fechaCopia = (f) => f.slice(8, 10) + "/" + f.slice(5, 7) + "/" + f.slice(0, 4) + " " + f.slice(11).replace(".", ":");

  async function dialogoCopiasAuto(id) {
    const p = N.Partida.listarGuardadas().find((x) => x.id === id);
    if (!p) { dialogoPartidas(); return; }
    let copias = [], error = "";
    try { copias = await N.almacen.copiasAuto(id); } catch (e) { error = (e && e.message) || String(e); }
    let h = '<div class="dlg-partidas"><h2>' + T("app.copias_automaticas_de", { nombre: esc(p.nombre) }) + "</h2>";
    h += "<p>" + T("app.mientras_esten_prendidas_se_guarda_una", { MINUTOS_COPIA_AUTO }) + "</p>";
    h += '<div class="carpeta-guardado"><span>' + (p.copiasAutomaticas ? T("app.prendidas_en_esta_partida") : T("app.apagadas_en_esta_partida")) + '</span><button type="button" data-copias-auto="' + esc(id) + '" data-si="' + (p.copiasAutomaticas ? "no" : "si") + '">' + (p.copiasAutomaticas ? T("app.apagar") : T("app.prender")) + "</button></div>";
    if (error) h += '<p class="espacio-aviso">' + T("app.no_se_pudieron_leer_las_copias", { error: esc(error) }) + "</p>";
    else if (!copias.length) h += '<p class="suave">' + T("app.todavia_no_hay_copias_de_esta") + "</p>";
    else {
      h += '<p class="suave">' + T("app.restaurar_una_copia_la_suma_como") + '</p><ul class="partidas">';
      for (const k of copias) {
        h += '<li class="partida"><div class="partida-cabeza"><b class="partida-nombre">' + (k.tipo === "abrir" ? T("app.al_abrir") : T("app.durante_la_sesion")) + '</b></div><small class="partida-datos">' + T("app.ultimo_cambio", { fechaCopia: esc(fechaCopia(k.fecha)) }) + '</small><div class="partida-acciones">' +
          '<button type="button" class="enlace" data-descargar-copia="' + esc(k.archivo) + '" title="' + T("app.bajarla_como_archivo_se_importa_con") + '">' + T("app.descargar") + "</button>" +
          '<button type="button" class="primario" data-restaurar-copia="' + esc(id) + '" data-archivo="' + esc(k.archivo) + '" data-fecha="' + esc(k.fecha) + '">' + T("app.restaurar_como_partida_nueva") + "</button></div></li>";
      }
      h += "</ul>";
    }
    h += '<p><button type="button" data-volver-partidas>' + T("app.volver_a_partidas") + "</button></p></div>";
    abrirDialogo(h);
  }

  function ponerCopiasAuto(id, si) {
    if (id === App.partida.datos.id) {
      if (si) delete App.partida.datos.copiasAutomaticas; else App.partida.datos.copiasAutomaticas = false;
      App.partida.guardar();
    } else N.Partida.ponerCopiasAutomaticas(id, si);
    dialogoCopiasAuto(id);
  }

  async function restaurarCopiaAuto(archivo, fecha) {
    let t = null;
    try { t = await N.almacen.leerCopiaAuto(archivo); } catch (e) { /* abajo */ }
    if (!t) { alert(T("app.no_se_pudo_leer_esa_copia")); return; }
    let nombre = "";
    try { nombre = JSON.parse(t).nombre; } catch (e) { /* sin nombre */ }
    // Con «-» y «.» (no «/» ni «:», que no van en los nombres de archivo: la partida va a la carpeta).
    nombre = T("app.copia_del", { nombre: (nombre || T("app.partida")), fecha: fecha.slice(8, 10), fecha2: fecha.slice(5, 7), fecha3: fecha.slice(0, 4), fecha4: fecha.slice(11) });
    const id = U.nuevoId();
    try {
      await N.almacen.ponerLugar(id, "carpeta");
      N.Partida.guardarComoNueva(t, nombre, id);
      await N.almacen.listo();
    } catch (e) { alert(T("app.no_se_pudo_restaurar_la_copia", { x: (e && e.message) })); return; }
    dialogoPartidas();
    alert(T("app.listo_la_copia_quedo_como_otra", { nombre }));
  }

  async function descargarCopiaAuto(archivo) {
    let t = null;
    try { t = await N.almacen.leerCopiaAuto(archivo); } catch (e) { /* abajo */ }
    if (t) descargar(archivo, JSON.stringify(JSON.parse(t), null, 2)); else alert(T("app.no_se_pudo_leer_esa_copia"));
  }

  // ---- Carpeta para guardar partidas (ventana Partidas) ----
  // Cada partida se guarda en Chrome (su base de datos) o, si el jugador eligió una carpeta, puede ir ahí como archivo.
  // Solo en los navegadores que dejan usar carpetas (Chrome, Edge en la compu; no en el celular).
  function pintarCarpeta(c) {
    if (!N.almacen.hayCarpetaPosible()) return "";
    let h = '<div class="carpeta-guardado">';
    if (!c) h += "<span>" + T("app.las_partidas_se_guardan_en_chrome") + '</span><button type="button" data-elegir-carpeta>' + T("app.elegir_carpeta") + "</button>";
    else if (!c.lista) h += "<span>" + T("app.carpeta_chrome_necesita_tu_permiso_para", { nombre: esc(c.nombre) }) + '</span><button type="button" class="primario" data-permiso-carpeta>' + T("app.dar_permiso") + '</button><button type="button" data-elegir-carpeta>' + T("app.elegir_otra") + "</button>";
    else {
      const enCarpeta = (p) => p.lugar === "carpeta", vacia = !N.Partida.listarGuardadas().some(enCarpeta) && !N.Partida.listarPapelera().some(enCarpeta);
      h += "<span>" + T("app.carpeta_cada_partida_puede_estar_en", { nombre: esc(c.nombre) }) + '</span><button type="button" data-elegir-carpeta>' + T("app.cambiar") + "</button>" +
        (vacia ? '<button type="button" data-olvidar-carpeta title="' + T("app.las_partidas_siguen_en_chrome_los") + '">' + T("app.dejar_de_usarla") + "</button>" : "");
    }
    return h + "</div>";
  }

  async function elegirCarpeta() {
    const c = N.almacen.carpeta();
    if (c && c.lista && N.Partida.listarGuardadas().some((p) => p.lugar === "carpeta") &&
      !confirm(T("app.las_partidas_que_estan_en_la", { nombre: c.nombre }))) return;
    App.partida.guardar();
    try { await N.almacen.elegirCarpeta(); }
    catch (e) { if (!e || e.name !== "AbortError") alert(T("app.no_se_pudo_usar_esa_carpeta", { x: (e && e.message) })); return; }
    // Con la carpeta nueva pueden cambiar las partidas y los datos compartidos: se vuelve a abrir todo.
    await N.almacen.listo();
    location.reload();
  }

  async function darPermisoCarpeta() {
    let r;
    try { r = await N.almacen.darPermiso(); } catch (e) { alert(T("app.no_se_pudo_abrir_la_carpeta", { x: (e && e.message) })); return; }
    if (r === "conectada") { App.partida.guardar(); await N.almacen.listo(); location.reload(); }
    else avisoGuardado();
  }

  async function moverPartida(id, a) {
    const c = N.almacen.carpeta();
    if (!c) return;
    if (!confirm(a === "carpeta"
      ? T("app.mover_esta_partida_a_la_carpeta", { nombre: c.nombre })
      : T("app.mover_esta_partida_a_chrome_se", { nombre: c.nombre }))) return;
    if (id === App.partida.datos.id) App.partida.guardar();
    try { await N.almacen.mover(id, a); }
    catch (e) { alert(T("app.no_se_pudo_mover_la_partida", { x: (e && e.message) })); }
    liberado();
  }

  // Al abrir el Narrador, si la última partida está en la carpeta y Chrome no recuerda el permiso.
  function pedirPermisoCarpeta() {
    return new Promise((fin) => {
      const c = N.almacen.carpeta();
      let hecho = false;
      const d = $("#dialogo");
      let alEscape = null; // qué hace la tecla Esc en el cartel que se está viendo
      let saliendo = false;
      // Chrome deja frenar Esc una vez; si se aprieta de nuevo sin hacer clic en el medio, cierra la ventana igual:
      // entonces se vuelve a abrir (en `alCerrar`) con lo mismo que haría Esc.
      const enEscape = (ev) => { ev.preventDefault(); if (ev.cancelable && alEscape) alEscape(); };
      const alCerrar = () => { if (saliendo) terminar(); else if (alEscape) alEscape(); };
      const terminar = () => { if (!hecho) { hecho = true; d.removeEventListener("cancel", enEscape); d.removeEventListener("close", alCerrar); fin(); } };
      const salir = () => { saliendo = true; cerrarDialogo(); terminar(); };
      // Primer cartel: pedir el permiso. Cerrarlo sin darlo (×, Esc o «Seguir sin la carpeta») pide confirmación.
      const preguntar = () => {
        alEscape = confirmarSalida;
        abrirDialogo("<h2>" + T("app.tu_partida_esta_en_una_carpeta") + "</h2><p>" + T("app.la_ultima_partida_que_usaste_esta", { nombre: esc(c.nombre) }) +
          "</p>" +
          '<div class="carpeta-guardado"><button type="button" class="primario" data-x="si">' + T("app.abrir_la_carpeta") + '</button><button type="button" data-x="no">' + T("app.seguir_sin_la_carpeta") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="si"]').addEventListener("click", async () => { try { await N.almacen.darPermiso(); } catch (e) { /* sigue sin carpeta */ } salir(); });
          cont.querySelector('[data-x="no"]').addEventListener("click", confirmarSalida);
          cont.querySelector("[data-cerrar-dialogo]").addEventListener("click", confirmarSalida);
          cont.querySelector('[data-x="si"]').focus();
        });
      };
      // Segundo cartel: qué pasa si sigue sin la carpeta y cómo volver atrás. Cancelar (o × o Esc) vuelve al primero.
      const confirmarSalida = () => {
        alEscape = preguntar;
        abrirDialogo("<h2>" + T("app.seguir_sin_la_carpeta_2") + "</h2><p>" + T("app.si_seguis_sin_la_carpeta_no", { nombre: esc(c.nombre) }) +
          "</p>" +
          "<p>" + T("app.para_verlas_mas_tarde_toca_partidas") + "</p>" +
          '<div class="carpeta-guardado"><button type="button" class="primario" data-x="aceptar">' + T("app.aceptar") + '</button><button type="button" data-x="cancelar">' + T("app.cancelar") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="aceptar"]').addEventListener("click", salir);
          cont.querySelector('[data-x="cancelar"]').addEventListener("click", preguntar);
          cont.querySelector("[data-cerrar-dialogo]").addEventListener("click", preguntar);
          cont.querySelector('[data-x="cancelar"]').focus();
        });
      };
      d.addEventListener("cancel", enEscape);
      d.addEventListener("close", alCerrar);
      preguntar();
    });
  }

  // ---- Espacio usado (ventana Partidas) ----
  // El navegador da unos 5 MB para todo lo guardado (se cuenta en caracteres). Si se llena, la partida no se puede guardar.
  const LIMITE_ESPACIO = 5 * 1024 * 1024;
  const tamTexto = (n) => n >= 1024 * 1024 * 1024 ? N.idioma.decimal((n / 1024 / 1024 / 1024).toFixed(1)) + " GB" : n >= 1024 * 1024 ? N.idioma.decimal((n / 1024 / 1024).toFixed(1)) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // Lo guardado en el navegador agrupado por qué es, de lo más grande a lo más chico, con botones para liberar lugar.
  function filasEspacio(lista) {
    const nombres = new Map(lista.map((p) => [p.id, p.nombre])), enPapelera = new Map(N.Partida.listarPapelera().map((p) => [p.id, p.nombre]));
    const filas = [];
    let propios = 0, otros = 0;
    const otrasClaves = [];
    for (const it of N.Partida.espacio()) {
      const k = it.clave;
      if (k.startsWith("narrador.partida.")) {
        const id = k.slice("narrador.partida.".length), abierta = id === App.partida.datos.id;
        filas.push({ tam: it.tam, texto: T("app.partida_2", { x: (nombres.get(id) || id) }) + (abierta ? " " + T("app.la_abierta") : ""), nota: abierta ? "" : T("app.se_borra_arriba_con_su_boton") });
      } else if (k.startsWith("narrador.papelera.")) {
        const id = k.slice("narrador.papelera.".length);
        filas.push({ tam: it.tam, texto: T("app.en_la_papelera", { x: (enPapelera.get(id) || id) }), nota: T("app.se_restaura_o_se_borra_para") });
      } else if (k.startsWith("narrador.respaldo.")) {
        const id = k.slice("narrador.respaldo.".length);
        filas.push({ tam: it.tam, texto: nombres.has(id) ? T("app.copia_de_de_antes_del_cambio", { get: nombres.get(id) }) : T("app.copia_de_antes_del_cambio_de"),
          botones: '<button type="button" class="enlace" data-respaldo-partida="' + esc(id) + '" title="' + T("app.bajarla_como_archivo_sirve_para") + '">' + T("app.descargar") + '</button> · <button type="button" class="enlace peligro" data-borrar-respaldo="' + esc(id) + '">' + T("app.borrar_2") + "</button>" });
      } else if (k === "narrador.paquetes.importados" || k === "narrador.paquetes.editados") {
        let d = {};
        try { d = JSON.parse(N.almacen.leer(k)) || {}; } catch (e) { /* dañado: cuenta entero abajo */ }
        let suma = 0;
        for (const [id, v] of Object.entries(d)) {
          const t = JSON.stringify(v).length; suma += t;
          filas.push({ tam: t, texto: (k.endsWith("importados") ? T("app.paquete_importado_o_creado") : T("app.tu_version_del_paquete")) + " " + N.idioma.comillas((v && v.nombre) || id), nota: T("app.se_maneja_en_la_ventana_paquetes") });
        }
        propios += Math.max(0, it.tam - suma);
      } else if (Object.values(N.aprendizaje.CLAVES).includes(k)) {
        const id = Object.keys(N.aprendizaje.CLAVES).find((x) => N.aprendizaje.CLAVES[x] === k);
        filas.push({ tam: it.tam, texto: T("app.lo_aprendido_de_tus_correcciones") + (id === "es" ? "" : " (" + N.idioma.DISPONIBLES.find((x) => x.id === id).texto + ")"), nota: T("app.sirve_en_todas_las_partidas_si"),
          botones: '<button type="button" class="enlace peligro" data-borrar-aprendizaje="' + k + '">' + T("app.borrar_2") + "</button>" });
      } else if (k.startsWith("narrador.")) propios += it.tam;
      else { otros += it.tam; otrasClaves.push(it); }
    }
    if (propios) filas.push({ tam: propios, texto: T("app.preferencias_y_otros_datos_de_the") });
    if (otros) {
      // Los nombres con que las otras páginas guardaron sus datos, de lo más grande a lo más chico: suelen decir de qué página son.
      const claves = otrasClaves.sort((a, b) => b.tam - a.tam), max = 15;
      const detalle = '<details class="espacio-otras"><summary>' + T("app.ver_que_es_dato", { nClaves: claves.length }) + "</summary>" +
        '<p class="suave">' + T("app.las_paginas_que_abris_con_doble") + "</p><ul>" +
        claves.slice(0, max).map((c) => "<li><span>" + esc(c.clave.length > 60 ? c.clave.slice(0, 57) + "…" : c.clave) + "</span><b>" + tamTexto(c.tam) + "</b></li>").join("") +
        (claves.length > max ? '<li class="suave">' + T("app.y_mas_mas_chicos", { x: (claves.length - max) }) + "</li>" : "") + "</ul></details>";
      filas.push({ tam: otros, texto: T("app.de_otras_paginas"), nota: T("app.datos_de_otras_paginas_abiertas_desde"), detalle });
    }
    return filas.sort((a, b) => b.tam - a.tam);
  }

  // Un renglón parejo por cosa: nombre, tamaño y enlaces chicos; la aclaración va en el cartel al pasar el cursor
  // (decidido por el jugador: sin las aclaraciones repetidas debajo de cada una).
  function filaEspacio(f) {
    return '<li' + (f.nota ? ' title="' + esc(f.nota) + '"' : "") + '><span class="espacio-nombre">' + esc(f.texto) + "</span><b>" + tamTexto(f.tam) + '</b><span class="espacio-botones">' + (f.botones || "") + "</span>" + (f.detalle || "") + "</li>";
  }

  function pintarEspacio(lista) {
    const filas = filasEspacio(lista), total = filas.reduce((s, f) => s + f.tam, 0);
    // En la base de datos de Chrome el lugar sobra: se muestra lo que ocupa, sin barra.
    if (N.almacen.modo === "chrome") {
      const e = N.almacen.error(), mal = !!(e && e.lugar === "chrome");
      let h = '<details id="espacio-usado" class="espacio-usado' + (mal ? " lleno" : "") + '"' + (mal ? " open" : "") + "><summary>" + T("app.espacio_usado_en_chrome", { tamTexto: tamTexto(total) }) + "</summary>";
      h += '<p class="suave" id="espacio-cuota"></p>';
      if (mal) h += '<p class="espacio-aviso">' + T("app.chrome_no_pudo_guardar_lo_ultimo") + "</p>";
      h += '<ul class="espacio-lista">';
      for (const f of filas) h += filaEspacio(f);
      return h + "</ul></details>";
    }
    const pct = Math.min(100, Math.round(100 * total / LIMITE_ESPACIO)), lleno = App.partida.sinLugar || pct >= 90;
    let h = '<details id="espacio-usado" class="espacio-usado' + (lleno ? " lleno" : "") + '"' + (lleno ? " open" : "") + "><summary>" + T("app.espacio_usado_de_unos_5_mb", { tamTexto: tamTexto(total), pct }) + "</summary>";
    h += '<div class="espacio-barra"><span style="width:' + pct + '%"></span></div>';
    if (App.partida.sinLugar) h += '<p class="espacio-aviso">' + T("app.el_navegador_se_quedo_sin_lugar") + "</p>";
    h += '<ul class="espacio-lista">';
    for (const f of filas) h += filaEspacio(f);
    return h + "</ul></details>";
  }

  // Cuánto deja guardar Chrome (lo dice el navegador, aproximado).
  function rellenarCuota() {
    const p = $("#espacio-cuota");
    if (!p || !navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then((e) => { if (e && e.quota) p.textContent = T("app.chrome_deja_guardar_hasta_unos_las", { tamTexto: tamTexto(e.quota) }); }).catch(() => {});
  }

  // Después de borrar algo en la ventana Partidas: si la partida no se había podido guardar, lo intenta de nuevo, y
  // vuelve a pintar la ventana (con «Espacio usado» abierto si lo estaba).
  function liberado() {
    const abiertos = ["#espacio-usado", "#papelera"].filter((s) => { const e = $(s); return !!(e && e.open); });
    if (App.partida.sinLugar) App.partida.guardar();
    N.almacen.reintentar();
    dialogoPartidas();
    for (const s of abiertos) { const e = $(s); if (e) e.open = true; }
  }

  // Arriba de todo mientras no se esté guardando: sin lugar en la cajita chica del navegador (modo de antes), o
  // un error al escribir en la base de datos de Chrome o en la carpeta.
  function avisoGuardado() {
    const e = N.almacen.error(), sinLugar = !!(App.partida && App.partida.sinLugar);
    let a = $("#aviso-sin-lugar");
    if (!e && !sinLugar) { if (a) a.remove(); return; }
    let h;
    if (sinLugar) h = T("app.no_se_esta_guardando_el_navegador") + ' <button type="button" data-ver-espacio>' + T("app.libera_lugar") + "</button>.";
    else if (e.lugar === "carpeta") {
      const c = N.almacen.carpeta();
      h = T("app.no_se_esta_guardando_en_la", { x: (c ? " " + N.idioma.comillas(esc(c.nombre)) : ""), x2: (e.nombre === "NotAllowedError" ? T("app.falta_el_permiso_para_usarla") : T("app.no_se_pudo_escribir_la_moviste")) }) +
        ' <button type="button" data-permiso-carpeta>' + T("app.volver_a_intentar") + "</button> · " + T("app.por_las_dudas_exporta_la_partida");
    } else h = T("app.no_se_esta_guardando_y_lo", { x: (e.nombre === "QuotaExceededError" ? T("app.chrome_se_quedo_sin_lugar") : T("app.chrome_no_pudo_guardar", { mensaje: esc(e.mensaje) })) }) +
      ' <button type="button" data-reintentar-guardado>' + T("app.volver_a_intentar") + "</button> · " + T("app.por_las_dudas_exporta_la_partida");
    if (!a) {
      a = document.createElement("div");
      a.id = "aviso-sin-lugar";
      a.className = "aviso-sin-lugar";
      const barra = $("header.barra");
      if (barra) barra.after(a); else document.body.prepend(a);
    }
    a.innerHTML = h;
  }

  function dialogoPaquetes() {
    const activos = App.partida.datos.paquetes;
    const todos = Array.from(N.paquetes.disponibles.values());
    let h = "<h2>" + T("app.paquetes_de_contenido") + "</h2><p>" + T("app.se_combinan_segun_este_orden_si") + "</p><ul class=\"paquetes\">";
    const nombreDe = (id) => { const x = N.paquetes.disponibles.get(id); return x ? x.datos.nombre_corto || x.datos.nombre || id : id; };
    // Avisos de dependencias, a la vista junto a cada paquete: qué le falta, y a quiénes rompería si se lo apaga.
    const notaDependencias = (id, on) => {
      if (!on) return "";
      const d = N.paquetes.disponibles.get(id).datos;
      const faltan = (d.requiere || []).filter((q) => !activos.includes(q) && !activos.some((x) => (N.paquetes.disponibles.get(x) || { datos: {} }).datos.reemplaza === q));
      const lo_usan = activos.filter((x) => x !== id && ((N.paquetes.disponibles.get(x) || { datos: {} }).datos.requiere || []).includes(id));
      let n = "";
      if (faltan.length) n += '<div class="paq-dep paq-dep-falta">' + T("app.necesita_que_no_esta_activo_puede", { faltan: faltan.map((q) => esc(nombreDe(q))).join(", ") }) + "</div>";
      if (lo_usan.length) n += '<div class="paq-dep">' + T("app.lo_necesitan_si_lo_desactivas_esos", { lo_usan: lo_usan.map((q) => esc(nombreDe(q))).join(", ") }) + "</div>";
      return n;
    };
    // Se muestra al revés de como se guarda: arriba el que gana (el último de la lista).
    const ordenados = activos.filter((id) => N.paquetes.disponibles.has(id)).reverse().concat(
      todos.filter((r) => !activos.includes(r.datos.id)).sort((a, b) => N.paquetes.deOtroIdioma(a.datos, App.contenido.idioma) - N.paquetes.deOtroIdioma(b.datos, App.contenido.idioma)).map((r) => r.datos.id));
    const idiomaDe = (d) => (N.idioma.DISPONIBLES.find((x) => x.id === N.idioma.reconocer(d.idioma)) || { texto: d.idioma || "" }).texto;
    for (const id of ordenados) {
      const r = N.paquetes.disponibles.get(id), d = r.datos, on = activos.includes(id);
      const origen = r.editado ? T("app.de_la_app_modificado_por_vos") : r.origen === "importado" ? T("app.propio_importado") : T("app.de_la_app");
      h += '<li><label><input type="checkbox" data-paquete="' + esc(id) + '"' + (on ? " checked" : "") + "> <b>" + esc(d.nombre || id) + "</b></label> <small>" + esc(id) + " v" + esc(d.version || "?") + (d.idioma ? " · " + esc(idiomaDe(d)) : "") + " · " + origen + (d.licencia ? " · " + esc(d.licencia) : "") + "</small>" +
        (on ? ' <button data-subir="' + esc(id) + '" title="' + T("app.subir_de_lugar") + '">↑</button><button data-bajar="' + esc(id) + '" title="' + T("app.bajar_de_lugar") + '">↓</button>' : "") +
        ' <button data-editar-paquete="' + esc(id) + '" title="' + T("app.cambiar_tablas_procedimientos_opciones") + '">' + T("app.editar") + "</button>" +
        '<button data-exportar-paquete="' + esc(id) + '" title="' + T("app.bajar_el_paquete_como_archivo_js") + '">' + T("app.exportar") + "</button>" +
        (r.editado ? '<button data-restaurar-paquete="' + esc(id) + '" title="' + T("app.descartar_tu_version_y_volver_al") + '">' + T("app.restaurar_original") + "</button>" : "") +
        (r.origen === "importado" ? ' <button data-borrar-paquete="' + esc(id) + '">' + T("app.quitar") + "</button>" : "") + notaDependencias(id, on) + "</li>";
    }
    if (!ordenados.length) h += '<li class="vacio">' + T("app.no_hay_paquetes_cargados") + "</li>";
    h += '</ul><p><button data-accion="importar-paquete">' + T("app.importar_paquete_json_o_js") + "</button></p>";
    // Crear uno vacío, o una copia propia de cualquiera (para modificarlo sin tocar el original).
    h += "<h3>" + T("app.crear_un_paquete") + '</h3><form id="form-paquete-nuevo"><label>' + T("app.partir_de") + '<select name="desde"><option value="">' + T("app.un_paquete_vacio") + "</option>" +
      todos.map((x) => '<option value="' + esc(x.datos.id) + '">' + T("app.copia_de", { nombre: esc(x.datos.nombre || x.datos.id) }) + "</option>").join("") + "</select></label>" +
      "<label>" + T("app.id_minusculas_sin_tildes_ni_espacios") + '<input name="idpaquete" required pattern="[a-z0-9][a-z0-9_\\-]*" placeholder="' + T("app.ejemplo_id_paquete") + '"></label>' +
      "<label>" + T("app.nombre") + '<input name="nombre" placeholder="' + T("app.mis_tablas") + '"></label><button class="primario">' + T("app.crear_y_editar") + "</button></form>" +
      "<p><small>" + T("app.una_copia_reemplaza_en_esta_partida") + "</small></p>";
    const avisos = App.contenido.avisos.concat(N.paquetes.errores);
    if (avisos.length) h += "<h3>" + T("app.avisos") + '</h3><ul class="avisos-lista">' + avisos.map((a) => "<li>" + esc(a) + "</li>").join("") + "</ul>";
    abrirDialogo(h);
  }

  // El editor trabaja con una copia y escribe en el navegador al guardar; después se rearma el motor de la partida.
  function abrirEditorPaquete(id) {
    N.editor.abrir(id, { activos: App.partida.datos.paquetes.slice(), alGuardar: () => { reconstruir(); dialogoPaquetes(); } });
  }

  function dialogoOpciones() {
    const ops = Object.values(App.contenido.opciones);
    const valores = App.motor.opciones();
    let h = "<h2>" + T("app.opciones_de_la_partida") + "</h2>";
    if (!ops.length) h += '<p class="vacio">' + T("app.los_paquetes_activos_no_tienen_opciones") + "</p>";
    h += '<form id="form-opciones">';
    for (const o of ops) {
      const v = valores[o.id];
      h += '<div class="opcion"><label>' + esc(o.texto || o.id) + "</label>";
      if (o.tipo === "si_no") {
        h += '<input type="checkbox" name="' + esc(o.id) + '"' + (v ? " checked" : "") + ">";
      } else if (o.tipo === "procedimiento" || o.tipo === "tabla" || o.tipo === "eleccion") {
        const lista = o.tipo === "procedimiento" ? Object.values(App.contenido.procedimientos).map((p) => ({ id: p.id, texto: p.nombre || p.id }))
          : o.tipo === "tabla" ? Object.values(App.contenido.tablas).map((t) => ({ id: t.id, texto: t.nombre }))
          : (o.valores || []).map((x) => (U.esObjeto(x) ? x : { id: x, texto: x }));
        h += '<select name="' + esc(o.id) + '">' + lista.map((x) => '<option value="' + esc(x.id) + '"' + (String(x.id) === String(v) ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select>";
      } else if (o.tipo === "pesos") {
        // Un número por cada entrada de la tabla (ej. cuánto pesa cada Tema).
        h += '<span class="pesos">' + entradasPesos(o).map((e) => {
          const peso = U.esObjeto(v) && v[e.id] !== undefined ? v[e.id] : e.peso;
          return "<label>" + esc(e.texto) + ' <input type="number" min="0" step="1" name="' + esc(o.id + "." + e.id) + '" value="' + esc(peso) + '"></label>';
        }).join("") + "</span>";
      } else {
        h += '<input name="' + esc(o.id) + '" type="' + (o.tipo === "numero" ? "number" : "text") + '" value="' + esc(v) + '">';
      }
      if (o.nota) h += "<small>" + esc(o.nota) + "</small>";
      h += "</div>";
    }
    if (ops.length) h += '<button class="primario">' + T("app.guardar") + '</button> <button type="button" data-restablecer>' + T("app.volver_a_los_valores_del_paquete") + "</button>";
    h += "</form>";

    h += "<h2>" + T("app.preferencias_de_este_navegador") + "</h2><p><small>" + T("app.se_guardan_solas_al_cambiarlas") + '</small></p><form id="form-preferencias">' +
      htmlIdioma() +
      filaPreferencia(T("app.confirmar_la_interpretacion_antes_de"), '<input type="checkbox" name="confirmar"' + (App.prefs.confirmar ? " checked" : "") + ">") +
      filaPreferencia(T("app.marca_de_nota_al_principio_del"), '<input name="marcaNota" maxlength="3" size="4" value="' + esc(App.prefs.marcaNota) + '">') +
      htmlOpcionesIA() +
      "<h3>" + T("app.pistas_para_interpretar_que_pesa_mas") + "</h3><p><small>" + T("app.cada_dato_suma_puntos_segun_estas") + "</small></p>" +
      Object.keys(N.pistas.PESOS).map((k) => filaPreferencia(N.pistas.TEXTOS_PESOS[k], '<input type="number" min="0" step="' + (k === "decaimiento" ? "0.05" : "1") + '" name="pp-' + k + '" placeholder="' + N.pistas.PESOS[k] + '" value="' + esc(((App.prefs.pistas || {})[k] === undefined) ? "" : App.prefs.pistas[k]) + '">')).join("") + "</form>";

    const ejemplos = N.aprendizaje.datos().ejemplos;
    h += "<h2>" + T("app.correcciones_aprendidas", { nEjemplos: ejemplos.length }) + "</h2><p><small>" + T("app.cuando_corregis_que_tipo_de_pregunta") + "</small></p>";
    if (ejemplos.length) {
      h += '<ul class="paquetes">' + ejemplos.slice().reverse().slice(0, 50).map((e) => {
        const it = intencionDe(e.corregida.intencion);
        const tabla = Object.values(e.corregida.parametros || {}).map((v) => { const t = App.contenido.tablas[v]; return t ? t.nombre : v; }).join(", ");
        return "<li><span>" + N.idioma.comillas(esc(e.texto)) + " → <b>" + esc(it ? it.texto : e.corregida.intencion) + "</b>" + (tabla ? " · " + esc(tabla) : "") + '</span><button data-olvidar="' + esc(e.clave) + '" title="' + T("app.olvidar") + '">×</button></li>';
      }).join("") + "</ul>";
      h += '<p><button data-accion="exportar-aprendizaje">' + T("app.exportar_json") + '</button> <button data-accion="olvidar-todo">' + T("app.olvidar_todas") + "</button></p>";
    }
    abrirDialogo(h);
  }

  // Un renglón de las preferencias, con lugar para el «Guardado ✓» y para el motivo si el valor no sirve.
  function filaPreferencia(texto, campo) {
    return '<div class="opcion"><label>' + esc(texto) + '</label><span class="pref-campo">' + campo + '<span class="pref-guardado" role="status"></span></span><small class="pref-error" role="alert"></small></div>';
  }

  // El idioma de la app. El rótulo va en los dos, para encontrarlo aunque haya quedado en uno que no se entiende.
  function htmlIdioma() {
    const rotulo = Array.from(new Set(N.idioma.todos("app.idioma"))).join(" · ");
    return '<div class="opcion"><label for="elegir-idioma">' + esc(rotulo) + '</label><select id="elegir-idioma">' +
      N.idioma.DISPONIBLES.map((x) => '<option value="' + x.id + '"' + (x.id === N.idioma.actual ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") +
      "</select><small>" + T("app.el_idioma_cambia_la_interfaz") + "</small></div>";
  }

  // Los textos se leen al abrir la página: para cambiarlos todos hay que recargarla, cuando ya quedó escrito lo pendiente.
  async function elegirIdioma(id) {
    if (!puedeDejarLateral()) { $("#elegir-idioma").value = N.idioma.actual; return; }
    if (!N.idioma.guardar(id)) { alert(T("app.no_se_pudo_guardar_el_idioma")); return; }
    await N.almacen.listo();
    location.reload();
  }

  // Las opciones de la IA, con la guía para preparar LM Studio. Sin js/interpretacion.js no hay nada que elegir.
  function htmlOpcionesIA() {
    if (!N.consulta.hay()) return "";
    const o = opcionesIA(), D = N.consulta.DEFECTO;
    return "<h3>" + T("app.interpretar_con_ia") + "</h3><p><small>" + T("app.suma_un_boton_al_cuadro_de") +
      "</small></p>" +
      filaPreferencia(T("app.interpretar_con_ia_experimental"), '<input type="checkbox" name="iaActiva"' + (o.activa ? " checked" : "") + ">") +
      filaPreferencia(T("app.direccion"), '<input name="iaDireccion" size="26" spellcheck="false" placeholder="' + esc(D.direccion) + '" value="' + esc(o.direccion) + '">') +
      filaPreferencia(T("app.modelo"), '<input name="iaModelo" size="26" spellcheck="false" placeholder="' + esc(D.modelo) + '" value="' + esc(o.modelo) + '">') +
      '<details class="ayuda-guia"><summary>' + T("app.como_preparar_lm_studio") + "</summary><ol>" +
      "<li>" + T("app.carga_el_modelo_en_lm_studio") + "</li>" +
      "<li>" + T("app.encende_el_servidor_en_la_parte") + "</li>" +
      "<li>" + T("app.activa_cors_enable_cors_en_los") + "</li>" +
      "<li>" + T("app.al_terminar_desactiva_cors_y_apaga") + "</li>" +
      "</ol><p>" + T("app.la_primera_respuesta_puede_tardar_mas") + "</p></details>";
  }

  // Entradas de la tabla que pesa una opción de tipo `pesos`.
  function entradasPesos(o) {
    const t = App.contenido.tablas[o.tabla];
    return t && t.entradas ? t.entradas : [];
  }

  function pintarTabla(t) {
    let h = "<h3>" + esc(t.nombre) + " <small>(" + esc(t.id) + " · " + esc(t.dado) + " · " + esc(t.paquete) + ")</small></h3>";
    if (t.nota) h += "<p>" + esc(t.nota) + "</p>";
    const filaEntradas = (es) => es.map((e) => "<tr><td>" + (e.rango ? (e.rango[0] === e.rango[1] ? e.rango[0] : e.rango[0] + "–" + e.rango[1]) : e.peso !== undefined ? T("app.peso", { peso: esc(e.peso) }) : "") + "</td><td>" + esc(e.texto) + (e.nota ? '<br><small>' + esc(e.nota) + "</small>" : "") + "</td></tr>").join("");
    // Listas largas de un número por entrada: en columnas, como suelen estar impresas.
    if (t.tipo === "simple" && t.entradas.length > 24 && t.entradas.every((e) => e.rango && e.rango[0] === e.rango[1])) {
      return h + '<ol class="columnas">' + t.entradas.map((e) => "<li><b>" + e.rango[0] + ":</b> " + esc(e.texto) + "</li>").join("") + "</ol>";
    }
    if (t.tipo === "simple") return h + '<table class="tabla"><tbody>' + filaEntradas(t.entradas) + "</tbody></table>";
    // Celdas «por condición» (ej. el oráculo): qué números del dado dan cada resultado (ver N.rangosCelda).
    const ops = App.motor ? App.motor.opciones() : {};
    const rangosTexto = (rs) => rs.map((r) => r[0] === r[1] ? r[0] : r[0] + "–" + r[1]).join(", ");
    const rangosDe = (c) => c && c.modo === "condicion" ? N.rangosCelda(t, c.valores, ops) : null;
    // El `detalle` (ej. «15% sí») solo si sale de la celda: sin tirada no hay nada que mostrar.
    const detalleDe = (c) => { try { return t.detalle && !/\btirada\b/.test(t.detalle) ? N.expresiones.interpolar(t.detalle, Object.assign(Object.create(null), { celda: c.valores })) : ""; } catch (e) { return ""; } };
    if (t.ejes.length === 1 && t.resultados.length) {
      const filas = t.ejes[0].valores.map((v) => ({ v, c: t.celdasN[v.id], rs: rangosDe(t.celdasN[v.id]) }));
      if (filas.every((f) => f.rs)) {
        const celdaHtml = (r) => "<td>" + (r.rangos.length ? esc(rangosTexto(r.rangos)) : '<span class="suave">—</span>') + "</td>";
        const ejeHtml = (f) => { const det = detalleDe(f.c); return esc(f.v.texto) + (det ? ' <small class="suave">' + esc(det) + "</small>" : ""); };
        // Resultados cortos (ej. «Sí, pero») van de columnas; si alguno es una frase larga, el cuadro se da vuelta
        // (un resultado por fila) para que no quede demasiado ancho.
        if (t.resultados.every((r) => String(r.texto || "").length <= 20)) {
          h += '<table class="tabla cruzada rangos"><thead><tr><th>' + esc(t.ejes[0].texto) + " \\ " + esc(t.dado) + "</th>" +
            t.resultados.map((r) => "<th>" + esc(r.texto) + "</th>").join("") + "</tr></thead><tbody>";
          for (const f of filas) h += "<tr><th>" + ejeHtml(f) + "</th>" + f.rs.map(celdaHtml).join("") + "</tr>";
        } else {
          h += '<table class="tabla cruzada rangos girada"><thead><tr><th>' + esc(t.dado) + " \\ " + esc(t.ejes[0].texto) + "</th>" +
            filas.map((f) => "<th>" + ejeHtml(f) + "</th>").join("") + "</tr></thead><tbody>";
          t.resultados.forEach((r, i) => { h += "<tr><th>" + esc(r.texto) + "</th>" + filas.map((f) => celdaHtml(f.rs[i])).join("") + "</tr>"; });
        }
        return h + "</tbody></table>";
      }
    }
    if (t.ejes.length === 2) {
      const [a, b] = t.ejes;
      h += '<table class="tabla cruzada"><thead><tr><th>' + esc(a.texto) + " \\ " + esc(b.texto) + "</th>" + b.valores.map((v) => "<th>" + esc(v.texto) + "</th>").join("") + "</tr></thead><tbody>";
      for (const va of a.valores) {
        h += "<tr><th>" + esc(va.texto) + "</th>";
        for (const vb of b.valores) {
          const c = t.celdasN[va.id + "|" + vb.id];
          // Al pasar el mouse, los rangos de cada resultado (la celda muestra los números como en el libro).
          const rs = rangosDe(c);
          const tit = rs ? rs.filter((r) => r.rangos.length).map((r) => r.texto + ": " + rangosTexto(r.rangos)).join(" · ") : "";
          h += "<td" + (tit ? ' title="' + esc(tit) + '"' : "") + ">" + (!c ? "?" : c.modo === "condicion" ? c.valores.map(esc).join(" / ") : T("app.entradas", { nEntradas: c.entradas.length })) + "</td>";
        }
        h += "</tr>";
      }
      h += "</tbody></table>";
      if (t.resultados.length) h += "<p><small>" + T("app.resultados") + " " + t.resultados.map((r) => esc(r.texto) + (r.si ? " " + T("app.si", { si: esc(r.si) }) : " " + T("app.si_no"))).join(" · ") + "</small></p>";
      return h;
    }
    for (const v of t.ejes[0].valores) {
      const c = t.celdasN[v.id];
      h += "<h4>" + esc(t.ejes[0].texto) + ": " + esc(v.texto) + "</h4>";
      h += c && c.modo === "rangos" ? '<table class="tabla"><tbody>' + filaEntradas(c.entradas) + "</tbody></table>" : "<p>" + esc(c ? c.valores.join(" / ") : "?") + "</p>";
    }
    return h;
  }

  function dialogoTablas(idElegida) {
    const tablas = Object.values(App.contenido.tablas);
    if (!tablas.length) return abrirDialogo("<h2>" + T("app.tablas") + '</h2><p class="vacio">' + T("app.no_hay_tablas_en_los_paquetes") + "</p>");
    const t = App.contenido.tablas[idElegida] || tablas[0];
    let h = "<h2>" + T("app.tablas") + '</h2><p class="buscar-tabla"><input type="search" data-buscar-tabla placeholder="' + T("app.buscar_tabla_por_nombre_o_tema") + '" aria-label="' + T("app.buscar_tabla") + '" autocomplete="off"></p><div class="tablas-halladas" hidden></div>' +
      '<p><select data-ver-tabla>' + opcionesHtml(tablas.map((x) => ({ id: x.id, texto: x.nombre, grupo: x.grupo, paquete: x.paquete })), t.id) + "</select> ";
    h += (t.tipo === "simple" ? '<button data-tirar-tabla="' + esc(t.id) + '">' + T("app.tirar_en_esta_tabla") + "</button>" : "") + "</p>";
    abrirDialogo(h + pintarTabla(t));
  }

  // Tiradas sugeridas en la ficha (`acciones` de la lista, pedido del jugador): botones que corren una intención o un
  // procedimiento con este elemento ya elegido. `si` (expresión con `el`, el elemento con sus campos) decide en qué fichas aparece.
  // También ven `aqui` (es dónde estás en el mapa) y `ultimo` (es el último mencionado de su lista, ej. el conflicto en curso).
  // Las mazmorras (según `mapa.mazmorra` de la lista) que hay dentro de un elemento (ej. una casilla), sin las tachadas.
  function mazmorrasEn(lista, el) {
    const def = App.contenido.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !el) return [];
    const ids = conDescendientes(lista, el.id);
    return App.partida.lista(lista).filter((x) => x.id !== el.id && ids.has(x.id) && !x.cerrado && (cond.valores || []).includes(String((x.campos || {})[cond.campo] || "")));
  }
  // `mazmorra` en las expresiones `si` de las acciones: el nombre de la mazmorra que hay dentro («» si no hay), para cambiar «Agregar» por «Cambiar».
  const nombreMazmorraEn = (lista, el) => { const m = mazmorrasEn(lista, el)[0]; return m ? App.partida.nombreUnico(lista, m) : ""; };

  function accionesFicha(lista, el) {
    const def = App.contenido.estado.listas[lista];
    const esUltimo = !!el && (App.partida.ultimo(lista) || {}).id === el.id;
    const ctx = { el: conCamposEfectivos(lista, el), aqui: App.partida.ubicacion(lista) === el, ultimo: esUltimo, mazmorra: nombreMazmorraEn(lista, el) };
    return ((def && def.acciones) || []).map((a, i) => [a, i]).filter(([a]) => {
      if (!a.si) return true;
      try { return !!N.expresiones.evaluar(a.si, ctx); } catch (e) { return false; }
    }).map(([a, i]) => [a, i, esPrincipal(a, ctx)]);
  }
  // ¿El botón de una acción va en naranja (recomendado ahora)? `principal` es true/false o una condición, con el mismo
  // contexto que `si` (ej. «Explorar» solo si la casilla todavía no tiene rasgo). Pueden ir varios en naranja, o ninguno.
  function esPrincipal(a, ctx) {
    if (a.secundaria) return false;
    if (typeof a.principal === "string") { try { return !!N.expresiones.evaluar(a.principal, ctx); } catch (e) { return false; } }
    return a.principal === true;
  }
  function pintarAccionesFicha(lista, el) {
    const l = accionesFicha(lista, el);
    if (!l.length) return "";
    // `con_nota` en alguna acción (ej. «Avanzar +1» de un hilo): un cuadro de texto debajo de los botones; lo escrito le
    // llega a esas acciones como `entrada.nota` (el texto de `con_nota` es lo que se ve en el cuadro vacío).
    const conNota = l.map(([a]) => a.con_nota).find(Boolean);
    // El título lo pone la lista (`acciones_titulo`, ej. «Tiradas sugeridas»); si no, «Acciones» (no todos los botones tiran algo).
    const def = App.contenido.estado.listas[lista];
    return '<h3>' + esc((def && def.acciones_titulo) || T("app.acciones")) + '</h3><div class="acciones-ficha-caja"><p class="acciones-ficha">' + l.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primario"' : "") + ' data-accion-ficha="' + i + '" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '" title="' + esc(descPlana(a.descripcion)) + '">' + esc(a.texto) + "</button>").join(" ") + "</p>" +
      (conNota ? '<textarea class="nota-accion" rows="2" data-nota-accion placeholder="' + esc(typeof conNota === "string" ? conNota : T("app.nota_opcional")) + '" aria-label="' + T("app.nota_para_el_boton") + '"></textarea>' : "") + "</div>" +
      queHaceCadaUno(l.map(([a]) => a));
  }
  // Debajo de los botones de una ficha, un «? Qué hace cada uno» que despliega el `texto` y la `descripcion` de cada uno
  // (pedido del jugador: el cartelito al pasar el mouse no se nota, y en pantalla táctil no sale). Abierto o cerrado,
  // queda igual en todas las fichas mientras la app esté abierta.
  function queHaceCadaUno(botones) {
    const l = botones.filter((b) => b && b.descripcion);
    if (!l.length) return "";
    return '<details class="que-hace"' + (App.queHaceAbierto ? " open" : "") + "><summary>" + T("app.que_hace_cada_uno") + "</summary><ul>" +
      l.map((b) => "<li><b>" + esc(b.texto || b.procedimiento || "") + "</b>: " + descHtml(b.descripcion) + "</li>").join("") + "</ul></details>";
  }
  document.addEventListener("toggle", (e) => {
    if (e.target && e.target.classList && e.target.classList.contains("que-hace")) App.queHaceAbierto = e.target.open;
  }, true);
  // El elemento pasa a ser «el último mencionado» de su lista y, si la intención tiene un parámetro de esa lista, va ahí
  // (así la etiqueta lo muestra); a un procedimiento le llega como `entrada.<como>` (si la acción declara `como`).
  // `nota`: lo escrito en el cuadro de debajo de los botones (solo llega a las acciones con `con_nota`).
  function lanzarAccionFicha(lista, el, a, nota) {
    const nombre = App.partida.nombreUnico(lista, el);
    App.partida.mencionar(lista, nombre, el.id);
    // `ficha_lista` y `ficha_id`: de qué ficha se lanzó (ej. un PNJ creado desde un lugar puede quedar anotado ahí).
    const extra = { ficha_lista: lista, ficha_id: el.id };
    if (a.con_nota && nota && nota.trim()) extra.nota = nota.trim();
    const mz = nombreMazmorraEn(lista, el);
    if (mz) extra.mazmorra = mz;   // el procedimiento sabe cuál es (ej. «Cambiar mazmorra»)
    const intencion = a.intencion && !a.procedimiento ? intencionDe(a.intencion, a.paquete) : null;
    if (intencion) {
      for (const [k, def] of Object.entries(intencion.parametros || {})) if (def.mencion && listaDeMarca(def.mencion) === lista) extra[k] = nombre;
    } else if (a.como) { extra[a.como] = nombre; extra[a.como + "_id"] = el.id; }   // el id sirve si hay dos con el mismo nombre
    lanzarAccion(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }), extra);
  }

  // `al_agregar` de una lista ({ procedimiento, si, como }): al agregar un elemento a mano («Agregar a…» o el campo del panel),
  // si cumple `si` (expresión con `el`), queda como el último mencionado y corre ese procedimiento, que deja su mensaje en el
  // diario (ej. un conflicto creado a mano muestra sus botones de intercambio). Le llegan `lista`, `id` y `nombre`
  // (y, con `como`, también `entrada.<como>` y `entrada.<como>_id`, como en las acciones de la ficha).
  function alAgregar(lista, el) {
    const aa = (App.contenido.estado.listas[lista] || {}).al_agregar;
    if (!el || !U.esObjeto(aa) || !App.contenido.procedimientos[aa.procedimiento]) return;
    if (aa.si) { try { if (!N.expresiones.evaluar(aa.si, { el: conCamposEfectivos(lista, el) })) return; } catch (e) { return; } }
    const nombre = App.partida.nombreUnico(lista, el);
    App.partida.mencionar(lista, nombre, el.id);
    const entrada = { texto: "", lista, id: el.id, nombre };
    if (aa.como) { entrada[aa.como] = nombre; entrada[aa.como + "_id"] = el.id; }
    correr(aa.procedimiento, entrada, { texto: "", interpretacion: "" });
  }

  // Buscador de la ventana Tablas: las tablas cuyo nombre, tema (grupo) o sinónimos tienen una palabra que empieza así.
  function buscarTablas(q) {
    const palabras = U.normalizar(q).split(/\s+/).filter(Boolean);
    if (!palabras.length) return [];
    return Object.values(App.contenido.tablas).filter((t) => {
      const texto = U.normalizar([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" "));
      const ws = texto.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return palabras.every((p) => ws.some((w) => w.startsWith(p)));
    });
  }
  function pintarTablasHalladas(campo) {
    const caja = campo.closest(".dialogo, dialog, body").querySelector(".tablas-halladas");
    if (!caja) return;
    const l = buscarTablas(campo.value);
    caja.hidden = !campo.value.trim();
    caja.innerHTML = !l.length ? '<p class="vacio">' + T("app.ninguna_tabla_coincide") + "</p>" :
      "<ul>" + l.slice(0, 30).map((t) => '<li><a href="#" data-abrir-tabla="' + esc(t.id) + '">' + esc(t.nombre) + "</a>" + (t.grupo ? ' <small class="suave">' + esc(t.grupo) + "</small>" : "") + "</li>").join("") + "</ul>" +
      (l.length > 30 ? '<p class="suave"><small>' + T("app.y_mas_escribi_algo_mas_preciso", { x: (l.length - 30) }) + "</small></p>" : "");
  }

  // En la ficha de una mazmorra (según `mapa.mazmorra` del paquete): su plano de salas y pasillos.
  function pintarPlanoFicha(lista, el) {
    return pintarSalaFicha(lista, el) + pintarPlanoAsentamientoFicha(lista, el) + pintarInteriorFicha(lista, el) + pintarPlanoMazmorraFicha(lista, el);
  }

  // ---- Plano de un asentamiento (opcional; el motor está en js/asentamiento.js, el paquete dice cuánto de cada cosa en
  // `mapa.asentamiento` de la lista: campo del tamaño, campo del terreno, tamaños, terrenos y colores).
  // Devuelve { cfg, def, tamano, terreno } si el elemento puede tener plano (su tamaño está entre los del paquete), si no null.
  function infoAsentamiento(lista, el) {
    const def = App.contenido.estado.listas[lista], cfg = def && def.mapa && def.mapa.asentamiento;
    if (!cfg || !N.asentamiento || !el) return null;
    const campos = conCamposEfectivos(lista, el).campos;
    const tamano = String(campos[cfg.campo || "tamano"] || "");
    if (!tamano || !(cfg.tamanos || {})[tamano]) return null;
    return { cfg, def, tamano, terreno: String(campos[cfg.terreno || "terreno"] || "") };
  }

  // Los puntos de interés de un asentamiento: los lugares de su misma lista cuyo campo «dentro» (el de `capacidad.dentro`) lo nombra.
  function puntosDeAsentamiento(lista, el, inf) {
    const dentro = (inf.def.capacidad && inf.def.capacidad.dentro) || "dentro";
    const todos = App.partida.lista(lista).filter((x) => x.id !== el.id && String((x.campos || {})[dentro] || "") === el.id);
    return { dentro, vivos: todos.filter((x) => !x.cerrado), tachados: todos.filter((x) => x.cerrado) };
  }

  // Pone al día los espacios del plano de un asentamiento (a cada punto de interés que no tenía le da un espacio libre al azar;
  // los borrados, tachados o que se fueron a otro lado liberan el suyo) y devuelve { inf, plano, pt, sinLugar }, o null si no tiene plano.
  function espaciosDeAsentamiento(lista, el) {
    const inf = infoAsentamiento(lista, el), plano = inf && N.asentamiento.deLugar(App.partida.datos, el.id);
    if (!plano) return null;
    const pt = puntosDeAsentamiento(lista, el, inf);
    const r = N.asentamiento.sincronizar(plano, pt.vivos.map((x) => x.id), pt.tachados.map((x) => x.id));
    if (r.cambio) App.partida.guardar();
    return { inf, plano, pt, sinLugar: r.sinLugar };
  }

  // Después de cada cambio de la partida: los puntos de interés nuevos toman su espacio y los que ya no están lo dejan.
  function sincronizarPlanos() {
    // Los planos interiores de los lugares que se borraron (los tachados lo conservan).
    const mz = App.partida && App.partida.datos.mazmorras;
    if (mz && N.interior && App.contenido) {
      const ids = new Set(Object.keys(App.contenido.estado.listas).flatMap((lk) => App.partida.lista(lk).map((x) => x.id)));
      for (const m of mz.mapas.filter((x) => x.interior && !x.base && x.lugar && !ids.has(x.lugar))) N.interior.borrar(App.partida.datos, m.lugar);
      // Los puntos de interés que se borraron dejan su sala.
      if (N.mazmorra.olvidarPuntos(App.partida.datos, (id) => ids.has(id))) App.partida.guardar();
    }
    const st = App.partida && App.partida.datos.asentamientos;
    if (!st || !Array.isArray(st.planos) || !st.planos.length || !App.contenido) return;
    for (const pl of st.planos.slice()) {
      for (const [lk, def] of Object.entries(App.contenido.estado.listas)) {
        if (!def.mapa || !def.mapa.asentamiento) continue;
        const el = App.partida.lista(lk).find((x) => x.id === pl.lugar);
        if (el) { espaciosDeAsentamiento(lk, el); break; }
      }
    }
  }

  // Si el plano quedó de otro tamaño o con otra cantidad de espacios que lo que admite el asentamiento ahora: un aviso (si no, "").
  function avisoPlanoAsentamiento(lista, el, inf, plano) {
    const cap = inf.def.capacidad ? App.partida.capacidad(lista, el, inf.def) : null;
    const nEsp = N.asentamiento.numerosDeEspacios(plano).length;
    const otroTam = plano.tamano && plano.tamano !== inf.tamano, otraCant = cap && cap.max !== nEsp;
    if (!otroTam && !otraCant) return "";
    return T("app.el_plano_se_hizo_cuando_era", { textoValorCampo: textoValorCampo(inf.def, inf.cfg.campo || "tamano", plano.tamano || inf.tamano).toLowerCase(), nEsp, x: (cap ? " " + T("app.y_ahora_admite_puntos_de_interes", { max: cap.max }) : "") });
  }

  // En la ficha de un punto de interés (un lugar «dentro» de un asentamiento con plano): en qué espacio del plano está, y para cambiarlo.
  function pintarEspacioFicha(lista, el) {
    const def = App.contenido.estado.listas[lista], cap = def && def.capacidad;
    if (!cap || !N.asentamiento || !el) return "";
    const padreId = String((el.campos || {})[cap.dentro || "dentro"] || ""), padre = padreId && App.partida.lista(lista).find((x) => x.id === padreId);
    const es = padre && espaciosDeAsentamiento(lista, padre);
    if (!es) return "";
    const AS = N.asentamiento, titulo = "<h3>" + T("app.espacio_en_el_plano_de", { nombreVisible: esc(nombreVisible(lista, padre)) }) + "</h3>";
    if (el.cerrado) return titulo + '<p class="suave"><small>' + T("app.esta_tachado_no_ocupa_ningun_espacio") + "</small></p>";
    const mio = AS.espacioDe(es.plano, el.id), ocupa = {};
    for (const x of es.pt.vivos) { const n = AS.espacioDe(es.plano, x.id); if (n) ocupa[n] = x; }
    const opciones = (mio ? "" : '<option value="" selected>' + T("app.sin_espacio_el_plano_esta_lleno") + "</option>") + AS.numerosDeEspacios(es.plano).map((n) => {
      const o = ocupa[n];
      const txt = T("app.espacio", { n }) + (!o ? " " + T("app.libre") : o.id === el.id ? " " + T("app.aca") : " " + T("app.se_intercambian", { nombreVisible: nombreVisible(lista, o) }));
      return '<option value="' + n + '"' + (n === mio ? " selected" : "") + ">" + esc(txt) + "</option>";
    }).join("");
    return titulo + '<p class="suave"><small>' + T("app.ocupa_un_espacio_del_plano_del") + '</small></p><p><select data-as-espacio-de="' + esc(el.id) + '" data-lista="' + esc(lista) + '" data-padre="' + esc(padre.id) + '" aria-label="' + T("app.espacio_en_el_plano") + '">' + opciones + "</select> " +
      '<button type="button" data-as="abrir" data-lista="' + esc(lista) + '" data-id="' + esc(padre.id) + '" data-espacio="' + mio + '">' + T("app.ver_en_el_plano") + "</button></p>";
  }

  function pintarPlanoAsentamientoFicha(lista, el) {
    const inf = infoAsentamiento(lista, el);
    if (!inf) return pintarEspacioFicha(lista, el);
    const es = espaciosDeAsentamiento(lista, el), plano = es && es.plano;
    const titulo = inf.cfg.texto || T("app.plano_del_asentamiento");
    let estado = T("app.todavia_no_tiene_plano_es_opcional");
    if (plano) {
      const nEsp = N.asentamiento.numerosDeEspacios(plano).length, nOcup = es.pt.vivos.length - es.sinLugar.length, aviso = avisoPlanoAsentamiento(lista, el, inf, plano);
      estado = T("app.ya_tiene_plano_de_espacio_ocupado", { nOcup, nEsp }) +
        (es.sinLugar.length ? " " + T("app.sin_espacio_por_falta_de_lugar", { sinLugar: es.sinLugar.map((id) => { const x = es.pt.vivos.find((v) => v.id === id); return esc(x ? nombreVisible(lista, x) : id); }).join(", ") }) : "") +
        (aviso ? '</p><p class="aviso">' + esc(aviso) : "");
    }
    return pintarEspacioFicha(lista, el) + "<h3>" + esc(titulo) + "</h3><p>" + estado + "</p>" +
      '<p><button type="button" data-as="' + (plano ? "abrir" : "generar") + '" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '"' +
      atributoTitulo(plano ? T("app.abre_el_dibujo_del_asentamiento") : T("app.dibuja_el_asentamiento_segun_su_tamano")) + ">" +
      (plano ? T("app.abrir_el_plano_2") : T("app.generar_plano")) + "</button></p>";
  }

  function generarPlanoAsentamiento(lista, el) {
    const inf = infoAsentamiento(lista, el);
    if (!inf) return null;
    const AS = N.asentamiento;
    const cap = inf.def.capacidad ? App.partida.capacidad(lista, el, inf.def) : null;
    const plano = AS.generar(AS.parametros(inf.cfg, inf.tamano, inf.terreno), cap ? cap.max : 0);
    plano.tamano = inf.tamano;
    plano.terreno = inf.terreno;
    // Las fichas del jugador pasan al plano nuevo (si el plano es más chico, las que quedaban afuera van al borde).
    const viejo = AS.deLugar(App.partida.datos, el.id);
    if (viejo && (viejo.fichas || []).length) {
      const den = (v) => Math.min(plano.lado - 0.5, Math.max(0.5, v));
      plano.fichas = viejo.fichas.map((q) => Object.assign({}, q, { x: den(q.x), y: den(q.y) }));
      plano.fsig = viejo.fsig;
    }
    AS.guardar(App.partida.datos, el.id, plano);
    espaciosDeAsentamiento(lista, el);   // los puntos de interés que ya estaban anotados se ubican en los espacios nuevos
    App.partida.guardar();
    return plano;
  }

  // ---- Plano interior de un punto de interés (parte 3 de los planos de asentamientos; el motor está en js/interior.js, el paquete
  // dice qué habitaciones tiene cada tipo en `mapa.asentamiento.interiores` de la lista). Se guarda y se ve como un plano de mazmorra.
  // Devuelve { lista, def, cfg } (de la lista `lista`, o de la primera que lo tenga) o null.
  function configInteriores(lista) {
    for (const [lk, def] of Object.entries(App.contenido.estado.listas || {})) {
      if (lista && lk !== lista) continue;
      const cfg = def.mapa && def.mapa.asentamiento && def.mapa.asentamiento.interiores;
      if (cfg && cfg.tipos) return { lista: lk, def, cfg };
    }
    return null;
  }
  // ¿Puede tener plano interior? Los elementos en los que se ve el campo del tipo (ej. el tipo de punto de interés, solo en los
  // puntos de interés), salvo los que están dentro de una mazmorra o de otro interior (esos son una sala de ese plano).
  function puedeTenerInterior(lista, el) {
    const ci = configInteriores(lista);
    return !!(ci && N.interior && el && !padreConPlano(lista, el) && ci.def.campos && ci.def.campos[ci.cfg.campo] && campoVisible(lista, ci.cfg.campo, conCamposEfectivos(lista, el).campos));
  }
  // El asentamiento donde está un punto de interés (subiendo por «dentro de» hasta uno con tamaño), su plano y el edificio que ocupa.
  function edificioDe(lista, el) {
    const def = App.contenido.estado.listas[lista], dentro = (def.capacidad && def.capacidad.dentro) || "dentro";
    let padre = el, info = null;
    for (let i = 0; i < 6 && padre; i++) {
      const pid = String((padre.campos || {})[dentro] || "");
      padre = pid ? App.partida.lista(lista).find((x) => x.id === pid) : null;
      if (padre && (info = infoAsentamiento(lista, padre))) break;
    }
    if (!info) return { tamano: "" };
    const plano = N.asentamiento.deLugar(App.partida.datos, padre.id), n = plano && N.asentamiento.espacioDe(plano, el.id);
    const e = n && (plano.edificios || []).find((x) => x.destacado && x.espacio === n);
    return { tamano: info.tamano, plano, edificio: e || null };
  }

  function pintarInteriorFicha(lista, el) {
    if (!puedeTenerInterior(lista, el)) return "";
    const r = N.interior.deLugar(App.partida.datos, el.id);
    if (!r) return "<h3>" + T("app.plano_interior") + "</h3><p>" + T("app.todavia_no_tiene_es_opcional") + '</p><p><button type="button" data-int="generar" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '"' +
      atributoTitulo(T("app.divide_el_edificio_en_habitaciones")) + ">" + T("app.generar_plano_interior") + "</button></p>";
    return "<h3>" + T("app.plano_interior") + "</h3><p>" + esc(r.resumen || "") + '</p><p><button type="button" data-int="abrir" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.abrir_el_plano_interior") + "</button> " +
      '<button type="button" data-int="otro" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '"' + atributoTitulo(T("app.tira_otro_interior_el_de_ahora")) + ">" + T("app.otro_interior") + "</button></p>";
  }

  // Genera el interior (oculto, salvo la habitación de entrada) y anota en el diario lo de la entrada. Para cada habitación se corre
  // el procedimiento del paquete (nombre, cómo es, quién hay): lo de las demás va al diario al revelarlas.
  async function generarInterior(lista, el) {
    const ci = configInteriores(lista), I = N.interior, datos = App.partida.datos;
    if (!ci || !I || App.ocupado) return null;
    const campos = conCamposEfectivos(lista, el).campos;
    const tipo = String(campos[ci.cfg.campo] || "") || N.paquetes.valorDesdeNotas(ci.def, ci.cfg.campo, el.notas);
    const ed = edificioDe(lista, el), e = ed.edificio;
    I.borrar(datos, el.id);
    const res = I.generar(datos, { nombre: nombreVisible(lista, el), lugar: el.id, cfg: ci.cfg, tipo, tamano: ed.tamano, w: e ? e.w : 1, h: e ? e.h : 1, frente: e ? I.frente(ed.plano, e) : 2 });
    if (!res) return null;
    const raiz = res.raiz, gen = raiz.gen, ui = App.motor.ui;
    const nHab = res.habitaciones.length;
    raiz.resumen = (tipo ? textoValorCampo(ci.def, ci.cfg.campo, tipo) + " · " : "") + nHab + (nHab === 1 ? " " + T("app.habitacion") : " " + T("app.habitaciones")) + (res.pisos > 1 ? " " + T("app.en_pisos", { pisos: res.pisos }) : "");
    let entrada = null;
    App.ocupado = true;
    App.motor.ui = Object.assign({}, ui, { preguntar: async () => null, contexto: async () => null });
    try {
      for (const h of res.habitaciones) {
        if (!ci.cfg.procedimiento || !App.contenido.procedimientos[ci.cfg.procedimiento]) break;
        const r = await App.motor.ejecutar(ci.cfg.procedimiento, { habitacion: h.nombre, medidas: h.medidas, entrada: h.entrada, lugar: nombreVisible(lista, el), ficha_lista: lista, ficha_id: el.id });
        const x = { lineas: (r.lineas || []).filter((l) => l.tipo !== "ayuda"), rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [] };
        if (h.g) Object.assign(gen.grupos[h.g - 1], x); else entrada = x;
      }
    } finally { App.motor.ui = ui; App.ocupado = false; }
    const lineas = [{ tipo: "mecanico", texto: T("app.plano_interior_de_entras_por_la", { nombreVisible: nombreVisible(lista, el), resumen: raiz.resumen }) }]
      .concat(entrada ? entrada.lineas : []);
    registrar({ tipo: "jugada", texto: "", interpretacion: T("app.entrar_en", { nombreVisible: nombreVisible(lista, el) }), lineas, sugerencias: entrada ? entrada.sugerencias : [], rastro: entrada ? entrada.rastro : undefined, revelado: true,
      mazmorra: { actualAntes: raiz.id, creados: [], pasos: {}, despues: { [raiz.id]: raiz.cambios || 0 }, desde: {} } });
    App.partida.guardar();
    return raiz;
  }

  function abrirInterior(lista, el) {
    const r = N.interior.deLugar(App.partida.datos, el.id);
    if (!r) return false;
    N.mazmorra.estado(App.partida.datos).actual = r.id;
    App.mz = Object.assign(App.mz || {}, { zoomManual: false });
    dialogoMazmorra({ sel: null });
    return true;
  }

  // Clic en un punto de interés del plano del asentamiento: abre su interior; si no tiene, pregunta si generarlo (si no, abre su
  // ficha, y no vuelve a preguntar por ese lugar: queda en el plano del asentamiento, `noPreguntar`).
  async function clicPuntoDeInteres(lista, el, planoAs) {
    if (!puedeTenerInterior(lista, el)) { dialogoEditar(lista, el.id); return; }
    if (abrirInterior(lista, el)) return;
    const np = planoAs.noPreguntar = planoAs.noPreguntar || {};
    if (np[el.id] || !confirm(T("app.generar_el_plano_interior_de_aceptar", { nombreVisible: nombreVisible(lista, el) }))) {
      if (!np[el.id]) { np[el.id] = true; App.partida.guardar(); }
      dialogoEditar(lista, el.id);
      return;
    }
    if (await generarInterior(lista, el)) abrirInterior(lista, el);
  }

  const AYUDA_FICHAS = T("app.las_fichas_se_arrastran_siempre_para");

  function dialogoAsentamiento(lista, id, op) {
    const el = App.partida.lista(lista).find((x) => x.id === id), inf = infoAsentamiento(lista, el);
    const st = App.as = Object.assign({ zoom: null }, App.as && App.as.id === id ? App.as : {}, { id, lista, msg: "" }, op || {});
    const plano = inf && N.asentamiento.deLugar(App.partida.datos, id);
    const reabrir = () => { if (App.partida.lista(lista).some((x) => x.id === id)) dialogoAsentamiento(lista, id); else return false; };
    if (!inf || !plano) { abrirLateral("asentamiento:" + id, T("app.plano"), '<div class="dlg-asentamiento"><h2>' + T("app.plano_del_asentamiento") + '</h2><p class="vacio">' + T("app.este_lugar_no_tiene_plano") + "</p></div>", reabrir); return; }
    const nombre = nombreVisible(lista, el);
    const tamTxt = textoValorCampo(inf.def, inf.cfg.campo || "tamano", inf.tamano);
    const es = espaciosDeAsentamiento(lista, el), AS = N.asentamiento;
    const ocupan = {};
    for (const x of es.pt.vivos) { const n = AS.espacioDe(plano, x.id); if (n) ocupan[n] = nombreVisible(lista, x); }
    const nEsp = AS.numerosDeEspacios(plano).length, nOcup = Object.keys(ocupan).length;
    const sub = T("app.de_espacio_ocupado_por_puntos_de", { tamTxt, nOcup, nEsp });
    const aviso = avisoPlanoAsentamiento(lista, el, inf, plano);
    const colores = Object.assign({}, inf.cfg.colores || {}, ((inf.cfg.terrenos || {})[plano.terreno] || {}).colores || {});
    const W = plano.lado * N.asentamiento.C, z = st.zoom || 1;
    const P = st.paneles = st.paneles || {};
    const h = '<div class="dlg-asentamiento con-lienzo"><div class="mapa-cab"><h2>' + esc(nombre) + '</h2><span class="suave">' + esc(sub) + "</span>" +
      '<span class="mz-grupo"><button type="button" data-as="otro" data-lista="' + esc(lista) + '" data-id="' + esc(id) + '" title="' + T("app.tira_un_plano_nuevo_para_este") + '">' + T("app.otro_plano") + "</button></span>" +
      '<span class="mz-grupo mapa-zoom"><button type="button" data-as="zoom" data-paso="menos" title="' + T("app.alejar") + '" aria-label="' + T("app.alejar") + '">−</button> <span class="mz-zoom-txt">' + Math.round(z * 100) + '%</span> <button type="button" data-as="zoom" data-paso="mas" title="' + T("app.acercar") + '" aria-label="' + T("app.acercar") + '">+</button> <button type="button" data-as="zoom" data-paso="ajustar" title="' + T("app.que_se_vea_todo_el_plano") + '">' + T("app.ajustar") + "</button></span></div>" +
      '<div class="mapa-panel" data-as-caja="fichas"' + (P.fichas ? "" : " hidden") + ">" + panelFichasHtml('data-as="ficha-nueva"', T("app.en_la_plaza")) + "</div>" +
      '<div class="mapa-panel" data-as-caja="piezas"' + (P.piezas ? "" : " hidden") + ">" + panelPiezasAsHtml() + "</div>" +
      '<div class="mapa-panel" data-as-caja="ayuda"' + (P.ayuda ? "" : " hidden") + '><p class="ayuda">' + esc(((inf.cfg.ayuda || "") + " " + AYUDA_FICHAS).trim()) + "</p></div>" +
      '<div class="mapa-panel" data-as-caja="notas"' + (P.notas ? "" : " hidden") + ">" + (es.pt.vivos.length
        ? es.pt.vivos.map((x) => '<p class="as-nota-pt"><b>' + esc(nombreVisible(lista, x)) + '</b><textarea class="mz-nota-jug" rows="2" data-as-nota="' + esc(x.id) + '" data-lista="' + esc(lista) + '" aria-label="' + T("app.notas_de", { nombreVisible: esc(nombreVisible(lista, x)) }) + '" placeholder="' + T("app.notas_de_2", { nombreVisible: esc(nombreVisible(lista, x)) }) + '">' + esc(x.notas || "") + "</textarea></p>").join("")
        : '<p class="vacio">' + T("app.todavia_no_hay_puntos_de_interes") + "</p>") + "</div>" +
      (aviso ? '<p class="aviso">' + esc(aviso) + "</p>" : "") +
      (st.pieza ? '<p class="mz-msg mz-colocar" role="status">' + (st.pieza.p.tipo === "terreno" ? T("app.toca_o_arrastra_sobre_el_plano") + " " : st.pieza.p.tipo === "elegir" ? T("app.toca_una_construccion_para_elegirla") + " " : st.pieza.p.tipo === "quitar" ? T("app.toca_la_construccion_que_queres_sacar") + " " : T("app.toca_el_plano_donde_va") + " ") + "<b>" + esc(st.pieza.nombre) + '</b>. <button type="button" data-as="pieza-no">' + (st.pieza.p.tipo === "terreno" || st.pieza.p.tipo === "quitar" || st.pieza.p.tipo === "elegir" ? T("app.listo") : T("app.cancelar")) + "</button></p>" : "") +
      (st.msg ? '<p class="mz-msg" role="status">' + esc(st.msg) + "</p>" : "") +
      controlesObjetoAs(plano, st) +
      // Las fichas del jugador van encima del dibujo (dentro del mismo svg, para que se muevan y escalen con él).
      '<div class="as-lienzo' + (st.pieza ? " as-colocando" + (st.pieza.p.tipo === "terreno" ? " as-pintando" : "") : "") + '">' + AS.svg(plano, { colores, titulo: nombre, subtitulo: tamTxt, ancho: W * z, espacios: ocupan, resaltar: st.resaltar || 0 }).replace(/<\/svg>$/, marcoObjetoAs(plano, st.osel) + svgFichas(plano.fichas, AS.C, st.fsel) + "</svg>") + "</div></div>";
    const previo = $(".as-lienzo"), pos = previo ? [previo.scrollLeft, previo.scrollTop] : null;
    abrirLateral("asentamiento:" + id, T("app.plano_2", { nombre }), h, reabrir, () => {
      $("#lateral-extra").innerHTML = [["fichas", T("app.fichas"), T("app.agregar_y_borrar_fichas_de_jugador")], ["piezas", T("app.piezas"), T("app.pintar_el_terreno_y_poner_casas")], ["notas", T("app.notas"), T("app.notas_de_cada_punto_de_interes")], ["ayuda", T("app.ayuda"), T("app.como_se_usa_el_plano")]]
        .map(([c, t, tt]) => '<button type="button" data-as-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const nuevo = $(".as-lienzo");
    if (nuevo && pos) { nuevo.scrollLeft = pos[0]; nuevo.scrollTop = pos[1]; }
    if (!st.zoom) ajustarAsentamiento();
  }

  // Piezas para el plano del asentamiento (pedido del jugador, 2026-12-13): el terreno se pinta; las construcciones se ponen y
  // después se eligen para moverlas o cambiarles el tamaño. Los nombres del terreno son los tipos de cuadrado que sabe dibujar el plano.
  function piezasAsentamiento() {
    return [
      [T("app.terreno"), [[".", T("app.pasto")], ["=", T("app.calle")], ["o", T("app.plaza")], ["~", T("app.agua")], ["T", T("app.bosque")], ["t", T("app.arbol")], ["r", T("app.roca")], ["c", T("app.charco")]].map(([letra, n]) => ({ nombre: n, boton: n, p: { tipo: "terreno", letra } }))],
      [T("app.construcciones"), [["casa", T("app.casa")], ["carpa", T("app.carpa")], ["espacio", T("app.punto_de_interes")], ["cultivo", T("app.cultivo")], ["muelle", T("app.muelle")]].map(([tipo, n]) => ({ nombre: n, boton: n, p: { tipo } }))],
      [T("app.herramientas"), [{ nombre: T("app.elegir"), boton: T("app.elegir_mover_o_cambiar_el_tamano"), p: { tipo: "elegir" } }, { nombre: T("app.quitar"), boton: T("app.quitar"), p: { tipo: "quitar" } }]],
    ];
  }
  function panelPiezasAsHtml() {
    const arm = App.as && App.as.pieza, hist = App.asHist && App.as && App.asHist[App.as.id];
    return '<div class="mz-piezas">' + piezasAsentamiento().map(([grupo, ps], g) => '<p class="mz-barra"><b>' + esc(grupo) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-as="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (arm && arm.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<p class="mz-barra"><button type="button" data-as="deshacer" title="' + T("app.vuelve_atras_lo_ultimo_que_pusiste") + '"' + (hist && hist.length ? "" : " disabled") + ">" + T("app.deshacer") + "</button></p>" +
      '<details class="que-hace"><summary>' + T("app.como_se_usa") + '</summary><p class="ayuda">' + T("app.el_terreno_se_pinta_elegilo_y") + "</p></details></div>";
  }
  const nombreObjetoAs = (ref, o) => ref.tipo === "cultivos" ? T("app.cultivo") : ref.tipo === "muelles" ? T("app.muelle") : o.destacado ? T("app.espacio_punto_de_interes", { espacio: o.espacio }) : o.forma === "carpa" ? T("app.carpa") : T("app.casa");
  // La construcción elegida: un marco en el dibujo y, arriba, los botones para moverla, cambiarle el tamaño o quitarla.
  function marcoObjetoAs(plano, ref) {
    const AS = N.asentamiento, o = ref && AS.objeto(plano, ref), C = AS.C;
    if (!o) return "";
    let x0 = o.x, y0 = o.y, x1 = o.x + (o.w || 1), y1 = o.y + (o.h || 1);
    if (ref.tipo === "muelles") { const v = AS.DIR[o.d], fx = o.x + v[0] * (o.largo || 1), fy = o.y + v[1] * (o.largo || 1); x0 = Math.min(o.x, fx); y0 = Math.min(o.y, fy); x1 = Math.max(o.x, fx) + 1; y1 = Math.max(o.y, fy) + 1; }
    return '<rect class="as-sel" x="' + (x0 * C - 2) + '" y="' + (y0 * C - 2) + '" width="' + ((x1 - x0) * C + 4) + '" height="' + ((y1 - y0) * C + 4) + '" fill="none" stroke="#c2362b" stroke-width="2.5" stroke-dasharray="6 4"/>';
  }
  function controlesObjetoAs(plano, st) {
    const AS = N.asentamiento, ref = st.osel, o = ref && AS.objeto(plano, ref);
    if (!o) return "";
    const ejeX = ref.tipo === "muelles" ? AS.DIR[o.d][0] !== 0 : null;
    return '<p class="mz-mover as-elegido">' + T("app.mover_2", { nombreObjetoAs: esc(nombreObjetoAs(ref, o)) }) + " " + [["◀", -1, 0, T("app.a_la_izquierda")], ["▲", 0, -1, T("app.hacia_arriba")], ["▼", 0, 1, T("app.hacia_abajo")], ["▶", 1, 0, T("app.a_la_derecha")]].map(([t, dx, dy, tt]) => '<button type="button" data-as="omover" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.un_cuadrado", { tt }) + '" aria-label="' + T("app.mover_3", { tt }) + '">' + t + "</button>").join("") +
      ' <span class="mz-tamano">' + T("app.tamano") + " " + [["+x", "x", 1], ["−x", "x", -1], ["+y", "y", 1], ["−y", "y", -1]].map(([t, eje, k]) => {
        const no = ejeX !== null && (eje === "x") !== ejeX;
        return '<button type="button" data-as="otamano" data-eje="' + eje + '" data-cambio="' + k + '"' + (no ? ' disabled title="' + T("app.este_muelle_va_a_lo", { x: (ejeX ? T("app.a_lo_ancho") : T("app.a_lo_alto")) }) + '"' : ' title="' + (ref.tipo === "muelles" ? (k > 0 ? T("app.un_cuadrado_mas_largo") : T("app.un_cuadrado_mas_corto")) : k > 0 ? (eje === "x" ? T("app.un_cuadrado_mas_ancho_crece_hacia") : T("app.un_cuadrado_mas_alto_crece_hacia")) : (eje === "x" ? T("app.un_cuadrado_menos_ancho") : T("app.un_cuadrado_menos_alto"))) + '"') + ">" + t + "</button>";
      }).join("") + '</span> <button type="button" data-as="oquitar">' + T("app.quitar") + '</button> <button type="button" data-as="olisto" title="' + T("app.deja_de_tenerla_elegida") + '">' + T("app.listo") + "</button></p>";
  }
  // Un toque en el plano del asentamiento con una pieza elegida. El terreno se pinta en pintarAsentamiento (también arrastrando).
  function celdaAsentamiento(ev) {
    const svg = $(".as-lienzo svg");
    if (!svg || !svg.getScreenCTM()) return null;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.floor(q.x / N.asentamiento.C), Math.floor(q.y / N.asentamiento.C)];
  }
  function pasoAsentamiento(plano) {
    const h = (App.asHist = App.asHist || {}), pila = (h[App.as.id] = h[App.as.id] || []);
    pila.push(N.asentamiento.foto(plano));
    if (pila.length > 30) pila.shift();
  }
  function usarPiezaAs(ev) {
    const AS = N.asentamiento, st = App.as, pl = st && AS.deLugar(App.partida.datos, st.id), pz = st && st.pieza, c = celdaAsentamiento(ev);
    if (!pl || !pz || !c) return;
    const [x, y] = c, repintar = (op) => dialogoAsentamiento(st.lista, st.id, op);
    if (pz.p.tipo === "elegir") { const ref = AS.objetoEn(pl, x, y); repintar({ osel: ref, msg: ref ? "" : T("app.ahi_no_hay_ninguna_construccion") }); return; }
    if (pz.p.tipo === "quitar") {
      const ref = AS.objetoEn(pl, x, y);
      if (!ref) { repintar({ msg: T("app.ahi_no_hay_ninguna_construccion") }); return; }
      const nom = nombreObjetoAs(ref, AS.objeto(pl, ref));
      pasoAsentamiento(pl); AS.quitarObjeto(pl, ref); App.partida.guardar();
      repintar({ osel: null, msg: T("app.se_quito", { nom: nom.toLowerCase() }) });
      return;
    }
    pasoAsentamiento(pl);
    const r = AS.colocar(pl, pz.p, x, y);
    if (r.error) { App.asHist[st.id].pop(); repintar({ msg: r.error }); return; }
    App.partida.guardar();
    repintar({ pieza: null, osel: r.ref, msg: T("app.listo_con_los_botones_de_arriba", { nombre: pz.nombre.toLowerCase() }) });
  }

  // El texto de un valor de un campo con opciones (ej. «pueblo» → «Pueblo»); si no está entre las opciones, el valor tal cual.
  function textoValorCampo(def, campo, valor) {
    const d = def && def.campos && def.campos[campo];
    const v = d && (d.valores || []).find((x) => U.esObjeto(x) && String(x.id) === String(valor));
    return v ? String(v.texto || valor) : String(valor || "");
  }

  function ajustarAsentamiento() {
    const l = $(".as-lienzo"), sv = l && l.querySelector("svg");
    if (!sv || !App.as) return;
    const vb = sv.viewBox.baseVal;
    const z = Math.min(2, Math.max(0.2, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    dialogoAsentamiento(App.as.lista, App.as.id, { zoom: z });
  }

  function pintarPlanoMazmorraFicha(lista, el) {
    const def = App.contenido.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !N.mazmorra || !(cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""))) return "";
    const m = N.mazmorra.deLugar(App.partida.datos, el, false);
    const n = m ? m.elementos.length : 0;
    return "<h3>" + T("app.plano_de_la_mazmorra") + "</h3><p>" + (n ? T("app.sala_s_pasillo_s_o_escalera", { n }) : T("app.todavia_no_hay_nada_dibujado")) + " " + T("app.las_tiradas_de_sala_y_pasillo") + "</p>" +
      '<p><button type="button" data-mz="ficha" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.abrir_el_plano_3") + "</button></p>";
  }

  // ---- Puntos de interés en una mazmorra (pedido del jugador, 2026-12-16): un lugar «dentro» de una mazmorra (o de un punto de
  // interés con plano interior) se liga a una de sus salas, pasillos o escaleras (el motor lo guarda en el elemento, ver
  // N.mazmorra.ligarPunto). El paquete dice qué datos lleva el lugar en `mapa.mazmorra.puntos` de la lista: `campos` (ej. el
  // tipo de lugar) y `dentro` (el campo que nombra el lugar de afuera).
  function configPuntosMz(lista) {
    const def = App.contenido.estado.listas[lista], p = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.puntos;
    return p ? { campos: p.campos || {}, dentro: p.dentro || (def.capacidad && def.capacidad.dentro) || "dentro" } : null;
  }
  // El plano de entrada de un lugar de afuera: el de su mazmorra (según `mapa.mazmorra`) o su plano interior. null si no tiene.
  function planoDePadre(lista, padre) {
    if (!padre || !N.mazmorra) return null;
    const datos = App.partida.datos, def = App.contenido.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    const esMz = cond && (cond.valores || []).includes(String(conCamposEfectivos(lista, padre).campos[cond.campo] || ""));
    return N.mazmorra.planoDeLugar(datos, padre.id) || (esMz ? N.mazmorra.deLugar(datos, padre, false) : null);
  }
  // El lugar de afuera (el de «dentro») de un elemento, y su plano, si lo tiene: { padre, plano } o null.
  function padreConPlano(lista, el) {
    const cfg = configPuntosMz(lista);
    const pid = cfg && el ? String((el.campos || {})[cfg.dentro] || "") : "", padre = pid && App.partida.lista(lista).find((x) => x.id === pid);
    const plano = padre && planoDePadre(lista, padre);
    return plano ? { padre, plano } : null;
  }
  // Un lugar recién anotado mientras estás en una mazmorra (el último lugar mencionado, `antes`, es la mazmorra o algo ligado a
  // ella): queda dentro de la mazmorra, con los datos de `mapa.mazmorra.puntos`, y ligado a donde «Estás acá». Si ya trae
  // otro tipo u otro «dentro», no se toca. Devuelve «S2 de «Cueva»» (para el aviso) o "".
  function ligarSiEnMazmorra(lista, el, antes) {
    const cfg = configPuntosMz(lista), MZ = N.mazmorra, datos = App.partida.datos;
    if (!cfg || !el || !antes || antes.id === el.id) return "";
    const ligado = MZ.puntoDe(datos, antes.id);
    const raiz = MZ.raiz(datos, planoDePadre(lista, antes) || (ligado && ligado.mapa));
    const a = raiz && raiz.aqui, mapa = a && MZ.buscar(datos, a.mapa), aquiId = mapa && MZ.aqui(datos, mapa);
    if (!aquiId || !raiz.lugar) return "";
    const campos = el.campos || {}, libre = (k, v) => !String(campos[k] || "") || String(campos[k]) === String(v);
    if (!Object.entries(cfg.campos).every(([k, v]) => libre(k, v)) || !libre(cfg.dentro, raiz.lugar)) return "";
    App.partida.editar(lista, el.id, { campos: Object.assign({}, campos, cfg.campos, { [cfg.dentro]: raiz.lugar }) });
    MZ.ligarPunto(datos, el.id, mapa.id, aquiId);
    const e = mapa.elementos.find((x) => x.id === aquiId);
    return (e ? e.etiqueta : "") + " " + T("app.de_3", { nombre: raiz.nombre.replace(/ · .*$/, "") });
  }
  // Los lugares (vivos) ligados a un elemento del plano: [{ lista, el }].
  function puntosDelElemento(e) {
    const ids = (e && e.puntos) || [], r = [];
    if (!ids.length) return r;
    for (const lk of Object.keys(App.contenido.estado.listas)) for (const x of App.partida.lista(lk)) if (ids.includes(x.id) && !x.cerrado) r.push({ lista: lk, el: x });
    return r;
  }
  // En la ficha de un punto de interés dentro de una mazmorra: en qué sala está, y para cambiarla.
  function pintarSalaFicha(lista, el) {
    const pp = padreConPlano(lista, el);
    if (!pp) return "";
    const MZ = N.mazmorra, datos = App.partida.datos, raiz = MZ.raiz(datos, pp.plano), interior = !!raiz.interior;
    const titulo = "<h3>" + (interior ? T("app.habitacion_2") : T("app.sala")) + " " + T("app.en_el_plano_de", { nombreVisible: esc(nombreVisible(lista, pp.padre)) }) + "</h3>";
    const p = MZ.puntoDe(datos, el.id), mio = p && MZ.raiz(datos, p.mapa) === raiz ? p.mapa.id + "|" + p.el.id : "";
    const niveles = MZ.niveles(datos, raiz), varios = niveles.length > 1;
    const nombreNivel = (n) => interior ? N.interior.nombrePiso(n) : MZ.nombreNivel(n);
    const tipo = { sala: interior ? T("app.habitacion") : T("app.sala_2"), pasillo: T("app.pasillo"), escalera: T("app.escaleras") };
    let opciones = '<option value=""' + (mio ? "" : " selected") + ">" + T("app.ninguna_2") + "</option>";
    for (const m of niveles) {
      const vis = MZ.vista(datos, m), els = vis.elementos.filter((e) => !e.apagado && !e.sigue);
      if (mio && mio.startsWith(m.id + "|") && !els.some((e) => m.id + "|" + e.id === mio)) els.push(p.el);
      if (!els.length) continue;
      const ops = els.map((e) => '<option value="' + esc(m.id + "|" + e.id) + '"' + (m.id + "|" + e.id === mio ? " selected" : "") + ">" + esc(e.etiqueta + " (" + tipo[e.tipo] + ")") + "</option>").join("");
      opciones += varios ? '<optgroup label="' + esc(nombreNivel(m.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '">' + ops + "</optgroup>" : ops;
    }
    return titulo + '<p class="suave"><small>' + (el.cerrado ? T("app.esta_tachado_en_el_plano_ya") + " " : "") + T("app.se_ve_en_dorado_en_el") + "</small></p>" +
      '<p><select data-mz-punto-de="' + esc(el.id) + '" aria-label="' + T("app.sala_en_el_plano") + '">' + opciones + "</select> " +
      (mio ? '<button type="button" data-mz="ver-punto" data-id="' + esc(el.id) + '">' + T("app.ver_en_el_plano_2") + "</button>" : "") + "</p>";
  }

  // En la ficha de un elemento: lo que está «dentro» de él, o sea todo elemento de cualquier lista cuyo campo
  // apunta a este (Lugares → «Dentro de», PNJs → «Lugar», etc.). Cada uno es un link a su ficha.
  function pintarContenidoFicha(lista, el) {
    const defLista = App.contenido.estado.listas[lista];
    const cap = defLista && defLista.capacidad ? App.partida.capacidad(lista, el, defLista) : null;
    const capHtml = cap ? "<h3>" + T("app.de_4", { texto: esc(defLista.capacidad.texto || T("app.capacidad")), usados: cap.usados, max: cap.max }) + "</h3><p class=\"suave\"><small>" +
      (cap.llena ? T("app.esta_llena_para_sumar_otro_primero") : T("app.quedan_libres_los_que_tachas_dejan", { libres: cap.libres })) + "</small></p>" : "";
    const grupos = [];
    for (const [lk, def] of Object.entries(App.contenido.estado.listas)) {
      for (const [campo, d] of Object.entries(def.campos || {})) {
        if (d.lista !== lista) continue;
        const items = App.partida.lista(lk).filter((x) => {
          if (lk === lista && x.id === el.id) return false;
          const v = (x.campos || {})[campo];
          return Array.isArray(v) ? v.includes(el.id) : v === el.id;
        });
        if (items.length) grupos.push({ lk, campo, texto: d.texto || campo, items });
      }
    }
    if (!grupos.length) return capHtml;
    return capHtml + "<h3>" + T("app.dentro_de", { nombreVisible: esc(nombreVisible(lista, el)) }) + "</h3>" + grupos.map((g) =>
      '<p class="suave"><small>' + esc(textoLista(g.lk)) + " · " + esc(g.texto) + "</small></p><ul>" +
      g.items.map((x) => '<li><a href="#" class="mencion etiqueta" data-ver-etiqueta="' + esc(g.lk) + '" data-id="' + esc(x.id) + '" title="' + T("app.abrir_la_ficha") + '">' + esc(nombreVisible(g.lk, x)) + "</a></li>").join("") + "</ul>").join("");
  }

  function dialogoEditar(lista, id) {
    const el = App.partida.lista(lista).find((x) => x.id === id);
    if (!el) return false;
    const def = App.contenido.estado.listas[lista];
    if (!def) return false;
    const reg0 = def.registro;
    const reg = reg0 && reg0.texto ? reg0 : null;
    const nombre = nombreVisible(lista, el);
    const msg = App.lat.msgFicha === lista + ":" + id ? '<p class="ficha-msg" role="status">' + T("app.guardado") + "</p>" : "";
    App.lat.msgFicha = null;
    abrirLateral("ficha:" + lista + ":" + id, nombre, '<h2 class="ficha-titulo' + (el.cerrado ? " cerrado" : "") + '"><span class="nombre">' + esc(nombre) + '</span> <small class="suave">' + esc(def.texto || lista) + (el.cerrado ? " · " + T("app.tachado_3") : "") + "</small></h2>" + msg + (el.escena || el.diario ? '<p class="suave"><small>' + T("app.aparecio_en_la_escena", { escena: esc(el.escena || "?"), enlaceDiario: enlaceDiario(el.diario, el.escena) }) + "</small></p>" : "") + '<form id="form-editar" data-lista="' + esc(lista) + '" data-id="' + esc(id) + '">' +
      "<label>" + T("app.nombre") + '<input name="nombre" value="' + esc(el.nombre) + '" required></label>' +
      camposElegibles(lista).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? selectCampo(k, d, (el.campos || {})[k], "", false, { lista, id }) : "<label" + (campoVisible(lista, k, el.campos) ? "" : " hidden") + ">" + esc(d.texto || k) + selectCampo(k, d, valorEfectivo(lista, el.campos, k), mostrarAttr(lista, k, el.campos), false, { lista, id }) + "</label>" + queHaceValores(d)).join("") +
      "<label>" + T("app.notas") + '<textarea name="notas" rows="3">' + esc(el.notas) + "</textarea></label>" +
      pintarEnDiario(lista, el) +
      '<button class="primario">' + T("app.guardar") + '</button> <button type="button" data-quitar-elemento>' + T("app.borrar_del_todo") + "</button></form>" +
      pintarAccionesFicha(lista, el) + (reg ? pintarRegistro(lista, el, reg) : "") + pintarContenidoFicha(lista, el) + pintarPlanoFicha(lista, el) + pintarConexionesFicha(lista, el) + pintarNotasQueNombran(lista, el),
      () => dialogoEditar(lista, id));
  }

  // Al tildar a alguien en un campo «varios» (aliados, enemigos…), ofrece tildar también al revés: en la ficha del otro,
  // el campo equivalente (mismo nombre, o mismo tipo de conexión) para el elemento que se está editando.
  // En un campo «relaciones» (un nivel con cada uno), ofrece el mismo nivel del otro lado (accion "fijar"); volver al nivel
  // por defecto solo se ofrece si del otro lado estaba igual que acá. Con `soloUnLado` (revisar toda la partida), solo lo
  // que del otro lado está sin dato: las relaciones distintas de cada lado pueden ser a propósito.
  function reciprocosRelaciones(lista, id, k, d, antes, despues, soloUnLado) {
    const defs = App.contenido.estado.listas, res = [];
    const pre = U.esObjeto(antes[k]) ? antes[k] : {}, act = U.esObjeto(despues[k]) ? despues[k] : {};
    const def0 = String(d.defecto || "");
    const ids = Array.from(new Set(Object.keys(pre).concat(Object.keys(act))));
    const yo = App.partida.lista(lista).find((x) => x.id === id) || {};
    for (const l of d.listas || []) {
      const dl = (defs[l] && defs[l].campos) || {};
      const ck = dl[k] && dl[k].tipo === "relaciones" && (dl[k].listas || []).includes(lista) ? k
        : Object.keys(dl).find((x) => dl[x].tipo === "relaciones" && (dl[x].listas || []).includes(lista)) || null;
      if (!ck) continue;
      const d0 = String(dl[ck].defecto || "");
      for (const nid of ids) {
        const viejo = nivelRelacion(d, pre, nid), nuevo = nivelRelacion(d, act, nid);
        if (viejo === nuevo) continue;
        const t = App.partida.lista(l).find((x) => x.id === nid);
        if (!t || (l === lista && nid === id) || (nuevo !== def0 && t.cerrado)) continue;
        const actual = nivelRelacion(dl[ck], (t.campos || {})[ck], id);
        if (actual === nuevo || (nuevo === def0 && actual !== viejo) || (soloUnLado && actual !== d0)) continue;
        res.push({ lista: l, id: nid, campo: ck, accion: "fijar", valor: nuevo, nivel: textoNivel(dl[ck], nuevo), texto: dl[ck].texto || ck, nombre: nombreVisible(l, t), origen: id, nombreOrigen: nombreVisible(lista, yo) });
      }
    }
    return res;
  }

  function reciprocosPosibles(lista, id, antes, despues, soloUnLado) {
    const defs = App.contenido.estado.listas;
    const res = [];
    for (const [k, d] of Object.entries((defs[lista] && defs[lista].campos) || {})) {
      if (d.tipo === "relaciones") { res.push(...reciprocosRelaciones(lista, id, k, d, antes, despues, soloUnLado)); continue; }
      if (d.tipo !== "varios") continue;
      const previos = Array.isArray(antes[k]) ? antes[k] : [];
      const actuales = Array.isArray(despues[k]) ? despues[k] : [];
      const cambios = actuales.filter((x) => previos.indexOf(x) < 0).map((x) => [x, "agregar"])
        .concat(previos.filter((x) => actuales.indexOf(x) < 0).map((x) => [x, "quitar"]));
      for (const l of d.listas || []) {
        const dl = (defs[l] && defs[l].campos) || {};
        let ck = dl[k] && dl[k].tipo === "varios" && (dl[k].listas || []).includes(lista) ? k : null;
        if (!ck && d.conexion) ck = Object.keys(dl).find((x) => dl[x].tipo === "varios" && (dl[x].listas || []).includes(lista) && dl[x].conexion && dl[x].conexion.tipo === d.conexion.tipo) || null;
        if (!ck) continue;
        for (const [nid, accion] of cambios) {
          const t = App.partida.lista(l).find((x) => x.id === nid);
          if (!t || (accion === "agregar" && t.cerrado) || (l === lista && nid === id)) continue;
          const ya = (t.campos || {})[ck];
          const esta = Array.isArray(ya) && ya.includes(id);
          if ((accion === "agregar") === esta) continue;   // del otro lado ya coincide
          res.push({ lista: l, id: nid, campo: ck, accion, texto: dl[ck].texto || ck, nombre: nombreVisible(l, t), origen: id, nombreOrigen: nombreVisible(lista, App.partida.lista(lista).find((x) => x.id === id) || {}) });
        }
      }
    }
    return res;
  }

  // Revisa toda la partida: lo que está tildado de un lado y falta del otro (como si cada ficha se guardara de nuevo).
  function desparejados() {
    const res = [];
    for (const lk of Object.keys(App.contenido.estado.listas)) {
      for (const e of App.partida.lista(lk)) {
        if (e.cerrado) continue;
        res.push(...reciprocosPosibles(lk, e.id, {}, e.campos || {}, true));
      }
    }
    return res;
  }

  function dialogoRevisarEmparejados() {
    const recip = desparejados();
    if (!recip.length) { abrirDialogo("<h2>" + T("app.revisar_emparejamientos") + '</h2><p class="ayuda">' + T("app.todo_coincide_no_hay_relaciones_que") + '</p><button type="button" data-cerrar-dialogo>' + T("app.cerrar") + "</button>"); return; }
    abrirDialogo("<h2>" + T("app.revisar_emparejamientos") + '</h2><form id="form-reciprocos" data-lista="" data-id="">' +
      '<p class="ayuda">' + T("app.estas_relaciones_estan_cargadas_de_un") + "</p>" +
      recip.map((r) => '<label class="varios-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, r.origen, r.valor])) + '"> ' +
        T("app.en_la_ficha_de", { nombre: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.marcar_a_como_en", { nombreOrigen: esc(r.nombreOrigen), nivel: esc(r.nivel), texto: esc(r.texto) })
          : T("app.agregar_a_en", { nombreOrigen: esc(r.nombreOrigen), texto: esc(r.texto) })) + "</label>").join("") +
      '<div class="fila"><button class="primario">' + T("app.actualizar") + '</button> <button type="button" data-cerrar-dialogo>' + T("app.dejar_como_esta") + "</button></div></form>");
  }

  function dialogoReciprocos(lista, id, recip) {
    const el = App.partida.lista(lista).find((x) => x.id === id);
    const yo = el ? nombreVisible(lista, el) : T("app.este_elemento");
    abrirDialogo("<h2>" + T("app.reflejar_el_cambio_en_la_otra") + '</h2><form id="form-reciprocos" data-lista="' + esc(lista) + '" data-id="' + esc(id) + '">' +
      '<p class="ayuda">' + T("app.cambiaste_las_relaciones_o_conexiones", { yo: esc(yo) }) + "</p>" +
      recip.map((r) => '<label class="varios-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, null, r.valor])) + '"> ' +
        T("app.en_la_ficha_de", { nombre: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.marcar_a_como_en_2", { yo: esc(yo), nivel: esc(r.nivel), texto: esc(r.texto) }) : r.accion === "agregar" ? T("app.agregar_a_en_2", { yo: esc(yo), texto: esc(r.texto) }) : T("app.quitar_a_de", { yo: esc(yo), texto: esc(r.texto) })) + "</label>").join("") +
      '<div class="fila"><button class="primario">' + T("app.actualizar") + '</button> <button type="button" data-cerrar-dialogo>' + T("app.dejar_como_esta") + "</button></div></form>");
  }

  // ---------- Conexiones: el mapa mental de la partida ----------
  // Une elementos de las listas (PNJs, lugares, hilos, PJs…) con una intensidad de 1 a 5 y un tipo. La lógica está en
  // js/conexiones.js; acá solo se dibuja y se editan. Sirve, por ejemplo, para pensar «el PNJ más lógico» para algo:
  // se ven los vecinos de un elemento ordenados por intensidad, y «Elegir uno» tira un dado ponderado por esa intensidad.

  const CX = N.conexiones;
  const COLORES_LISTA = ["#d08a5a", "#7fc4e4", "#9ad07f", "#d9c35f", "#c79be0", "#e08f9c", "#8fd1c4"];

  function claveRef(r) { return r.lista + ":" + r.id; }
  function leerRef(t) { const i = String(t || "").indexOf(":"); return i < 0 ? null : { lista: t.slice(0, i), id: t.slice(i + 1) }; }
  function nombreRef(r) {
    const el = CX.elemento(App.partida, r);
    return el ? nombreVisible(r.lista, el) : T("app.borrado");
  }
  function textoLista(l) { const d = App.contenido.estado.listas[l]; return (d && d.texto) || l; }
  function colorLista(l) { return COLORES_LISTA[Math.max(0, Object.keys(App.contenido.estado.listas).indexOf(l)) % COLORES_LISTA.length]; }
  function puntos(f) { return "●".repeat(f) + "○".repeat(CX.FUERZA_MAX - f); }

  function todasConexiones() { return CX.todas(App.partida, App.contenido); }

  // Todos los elementos que se pueden conectar, agrupados por lista, como <option value="lista:id">.
  function opcionesElementos(seleccionado, excluir) {
    let h = "";
    for (const [lk, def] of Object.entries(App.contenido.estado.listas)) {
      const items = App.partida.lista(lk).filter((e) => !e.cerrado && !(excluir && excluir.lista === lk && excluir.id === e.id));
      if (!items.length) continue;
      h += '<optgroup label="' + esc(def.texto || lk) + '">' + items.map((e) => '<option value="' + esc(lk + ":" + e.id) + '"' + (lk + ":" + e.id === seleccionado ? " selected" : "") + ">" + esc(nombreVisible(lk, e)) + "</option>").join("") + "</optgroup>";
    }
    return h;
  }

  function pintarSeccionConexiones() {
    if (palabrasBusqueda().length) return "";
    const todas = todasConexiones();
    const cont = '<p class="ayuda">' + (todas.length ? T("app.conexion_es_entre_elementos", { nTodas: todas.length }) : T("app.todavia_no_hay_conexiones")) + " " + T("app.se_arman_desde_el_mapa_o") + "</p>" +
      '<button type="button" data-cx="abrir" title="' + T("app.ver_el_mapa_mental_conectar_elementos") + '">' + T("app.abrir_el_mapa_de_relaciones") + "</button> " +
      '<button type="button" data-cx="emparejar" title="' + T("app.busca_relaciones_aliados_enemigos_hilos") + '">' + T("app.revisar_emparejamientos") + "</button>";
    return seccionPanel("conexiones", T("app.conexiones"), cont, { clase: "conexiones", plegada: true, resumen: todas.length ? String(todas.length) : "",
      titulo: T("app.mapa_mental_que_elementos_estan") });
  }

  // En la ficha de un elemento: sus conexiones más fuertes y un acceso al mapa.
  function pintarConexionesFicha(lista, el) {
    const nodo = { lista, id: el.id };
    const vec = CX.vecinos(todasConexiones(), nodo, nombreRef);
    return "<h3>" + T("app.conexiones") + "</h3>" + (vec.length
      ? '<ul class="cx-ficha">' + vec.slice(0, 8).map((v) => '<li><span class="cx-puntos" title="' + esc(CX.NOMBRES_FUERZA[v.conexion.fuerza]) + '">' + puntos(v.conexion.fuerza) + "</span> " + esc(nombreRef(v.con)) +
        (v.conexion.tipo ? ' <small class="suave">' + esc(v.conexion.tipo) + "</small>" : "") + "</li>").join("") + (vec.length > 8 ? '<li class="suave">' + T("app.y_mas", { x: (vec.length - 8) }) + "</li>" : "") + "</ul>"
      : '<p class="vacio">' + T("app.sin_conexiones_todavia") + "</p>") +
      '<p><button type="button" data-cx="abrir" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.abrir_el_mapa_de_relaciones") + "</button></p>";
  }

  // Posiciones del mapa centrado: el elemento al medio, sus vecinos en un óvalo y, con dos saltos, los vecinos de los vecinos.
  function disponerCentro(centro, todas, prof) {
    const W = 760, H = 560, cx = W / 2, cy = H / 2;
    const pos = new Map();
    pos.set(claveRef(centro), { ref: centro, x: cx, y: cy, centro: true });
    const v1 = CX.vecinos(todas, centro, nombreRef).slice(0, 18);
    const n = v1.length;
    v1.forEach((v, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
      pos.set(claveRef(v.con), { ref: v.con, x: cx + 190 * Math.cos(ang), y: cy + 130 * Math.sin(ang), ang });
    });
    if (prof >= 2) {
      let total = 0;
      for (const p of Array.from(pos.values()).filter((q) => !q.centro)) {
        const hijos = CX.vecinos(todas, p.ref, nombreRef).filter((v) => !pos.has(claveRef(v.con))).slice(0, 5);
        hijos.forEach((v, j) => {
          if (total >= 24 || pos.has(claveRef(v.con))) return;
          total++;
          const ang = p.ang + (j - (hijos.length - 1) / 2) * (0.5 / Math.max(1, Math.sqrt(n / 3)));
          pos.set(claveRef(v.con), { ref: v.con, x: cx + 320 * Math.cos(ang), y: cy + 225 * Math.sin(ang), ang });
        });
      }
    }
    for (const p of pos.values()) { p.x = Math.min(W - 70, Math.max(70, p.x)); p.y = Math.min(H - 25, Math.max(25, p.y)); }
    return { W, H, pos };
  }

  // Todo el mapa: un reparto simple por fuerzas (se atraen los conectados, se rechazan todos). Determinista: sin azar.
  function disponerTodo(todas) {
    const W = 760, H = 560;
    const nodos = new Map();
    for (const c of todas) for (const r of [c.a, c.b]) if (!nodos.has(claveRef(r))) nodos.set(claveRef(r), { ref: r });
    const lista = Array.from(nodos.values());
    lista.forEach((p, i) => { const ang = (2 * Math.PI * i) / lista.length; p.x = W / 2 + 230 * Math.cos(ang); p.y = H / 2 + 170 * Math.sin(ang); });
    for (let it = 0; it < 220; it++) {
      for (const p of lista) { p.fx = 0; p.fy = 0; }
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        const a = lista[i], b = lista[j];
        let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = 1; dy = 0; d2 = 1; }
        const d = Math.sqrt(d2), f = 5200 / d2;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const c of todas) {
        const a = nodos.get(claveRef(c.a)), b = nodos.get(claveRef(c.b));
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 110) * 0.012 * c.fuerza;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const p of lista) {
        p.fx += (W / 2 - p.x) * 0.004; p.fy += (H / 2 - p.y) * 0.004;
        p.x = Math.min(W - 70, Math.max(70, p.x + Math.max(-12, Math.min(12, p.fx))));
        p.y = Math.min(H - 25, Math.max(25, p.y + Math.max(-12, Math.min(12, p.fy))));
      }
    }
    return { W, H, pos: nodos };
  }

  function recorte(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; }

  function svgConexiones(dis, todas, centro) {
    // Se encuadra a lo que hay (con un mínimo), para que pocos elementos no queden chicos en el lienzo.
    const ps = Array.from(dis.pos.values());
    const x0 = Math.min(...ps.map((p) => p.x)) - 90, x1 = Math.max(...ps.map((p) => p.x)) + 90;
    const y0 = Math.min(...ps.map((p) => p.y)) - 40, y1 = Math.max(...ps.map((p) => p.y)) + 40;
    const vw = Math.max(420, x1 - x0), vh = Math.max(300, y1 - y0);
    let s = '<svg class="cx-mapa" viewBox="' + ((x0 + x1) / 2 - vw / 2).toFixed(0) + " " + ((y0 + y1) / 2 - vh / 2).toFixed(0) + " " + vw.toFixed(0) + " " + vh.toFixed(0) + '" role="img" aria-label="' + T("app.mapa_de_relaciones") + '">';
    for (const c of todas) {
      const a = dis.pos.get(claveRef(c.a)), b = dis.pos.get(claveRef(c.b));
      if (!a || !b) continue;
      const color = CX.colorDeTipo(c.tipo), grosor = 1 + c.fuerza * 1.6;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s += '<g class="cx-linea"><title>' + esc(T("app.intensidad", { nombreRef: nombreRef(c.a), nombreRef2: nombreRef(c.b), tipo: (c.tipo || T("app.sin_tipo")), fuerza: c.fuerza, x: CX.NOMBRES_FUERZA[c.fuerza] })) + "</title>" +
        '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + color + '" stroke-width="' + grosor.toFixed(1) + '" stroke-linecap="round" opacity=".8"/>' +
        '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" class="cx-fuerza" text-anchor="middle">' + c.fuerza + "</text></g>";
    }
    for (const p of dis.pos.values()) {
      const t = recorte(nombreRef(p.ref), 20), w = Math.max(60, t.length * 7.4 + 18);
      const es = centro && claveRef(centro) === claveRef(p.ref);
      s += '<g class="cx-nodo' + (es ? " centro" : "") + '" data-cx-nodo="' + esc(claveRef(p.ref)) + '" tabindex="0"><title>' + esc(T("app.clic_para_centrar", { textoLista: textoLista(p.ref.lista), nombreRef: nombreRef(p.ref) })) + "</title>" +
        '<rect x="' + (p.x - w / 2).toFixed(1) + '" y="' + (p.y - 13).toFixed(1) + '" width="' + w.toFixed(1) + '" height="26" rx="13" stroke="' + colorLista(p.ref.lista) + '" stroke-width="' + (es ? 3 : 1.8) + '"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4.5).toFixed(1) + '" text-anchor="middle">' + esc(t) + "</text></g>";
    }
    return s + "</svg>";
  }

  function elementoPorDefecto(todas) {
    const cuenta = new Map();
    for (const c of todas) for (const r of [c.a, c.b]) cuenta.set(claveRef(r), (cuenta.get(claveRef(r)) || 0) + 1);
    let mejor = null;
    for (const [k, n] of cuenta) if (!mejor || n > mejor.n) mejor = { k, n };
    if (mejor) return leerRef(mejor.k);
    for (const lk of Object.keys(App.contenido.estado.listas)) { const e = App.partida.lista(lk).find((x) => !x.cerrado); if (e) return { lista: lk, id: e.id }; }
    return null;
  }

  // ---- Mapa de mazmorra ----
  // El dibujo y las reglas de colocación están en js/mazmorra.js; acá solo se pinta el plano y se atienden los clics.
  const MZ_C = 32;   // lado de un cuadrado en el dibujo

  // Estilo del dibujo del plano: «piedra» (paredes de bloques) o «cueva» (borde irregular, rayado por fuera). Lo dice el paquete en
  // `mapa.mazmorra.estilos: { campo, valores: { valor del campo: estilo }, defecto }`, según la ficha del lugar del plano; sin eso, piedra.
  function estiloMazmorra(mapa) {
    if (N.interior && N.interior.es(App.partida.datos, mapa)) return "interior";   // el plano interior de un punto de interés
    const l = lugarDeMazmorra(mapa), def = l && App.contenido.estado.listas[l.lista];
    const cfg = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.estilos;
    if (!cfg) return "piedra";
    const v = l.el ? String(conCamposEfectivos(l.lista, l.el).campos[cfg.campo] || "") : "";
    return ((cfg.valores || {})[v] || cfg.defecto) === "cueva" ? "cueva" : "piedra";
  }

  // Metros por cuadrado: 3 en las mazmorras; en el plano interior de un punto de interés, lo que dice el paquete (ej. 1,5).
  function escalaMazmorra(mapa) {
    const r = mapa && N.mazmorra.raiz(App.partida.datos, mapa);
    return (r && r.interior && Number(r.interior.escala)) || 3;
  }
  const metrosMz = (n, esc) => N.idioma.decimal(Math.round(n * esc * 10) / 10);

  // `op.compacto`: versión chica para el diario (sin clics ni zoom); `op.desde`: los elementos con id desde ahí se resaltan (lo que puso la tirada).
  let mzSeq = 0;
  // Fichas del jugador sobre un plano (el de la mazmorra o el del asentamiento): `C`, lado de un cuadrado en el dibujo (el tamaño
  // de la ficha va en proporción al cuadrado de la mazmorra); `fsel`, la elegida; `compacto`, sin poder tocarlas (miniaturas).
  // Si hay más de una del mismo color, llevan su número.
  function svgFichas(fichas, C, fsel, compacto) {
    const MZ = N.mazmorra, f = (n) => n.toFixed(1), k = C / MZ_C;
    let s = "";
    for (const fi of fichas || []) {
      const col = MZ.COLORES.find((c) => c.id === fi.color) || MZ.COLORES[0], tam = MZ.TAMANOS.find((t) => t.id === fi.tam) || MZ.TAMANOS[1], r = tam.r * k;
      const varias = fichas.filter((q) => q.color === fi.color).length > 1, nom = col.nombre + (varias ? " " + (fi.n || 1) : "");
      const claro = col.id === "blanco" || col.id === "amarillo";
      s += '<g class="mz-ficha-g' + (fsel === fi.id && !compacto ? " mz-ficha-sel" : "") + '"' + (compacto ? "" : ' data-mz-ficha="' + fi.id + '" tabindex="0"') + '><title>' + esc(T("app.ficha", { nom: nom.toLowerCase(), nombre: tam.nombre.toLowerCase() })) + '</title>' +
        '<circle cx="' + f(fi.x * C) + '" cy="' + f(fi.y * C) + '" r="' + f(r) + '" fill="' + col.hex + '"/>' +
        (varias ? '<text class="mz-ficha-n' + (claro ? " mz-ficha-oscuro" : "") + '" x="' + f(fi.x * C) + '" y="' + f(fi.y * C) + '" text-anchor="middle" dominant-baseline="central" style="font-size:' + f(Math.max(8 * k, r * 1.1)) + 'px">' + (fi.n || 1) + "</text>" : "") + "</g>";
    }
    return s;
  }

  // El plano con fichas que se está viendo (o el de la ficha `t`): el del asentamiento o el de la mazmorra (también el interior).
  // Devuelve { mapa (donde están `fichas`), C (lado del cuadrado en el dibujo), st (donde se guarda la elegida, `fsel`), repintar(op) }.
  function tableroFichas(t) {
    const enAs = t ? !!t.closest(".as-lienzo") : !!$(".as-lienzo");
    if (enAs) {
      const pl = App.as && N.asentamiento.deLugar(App.partida.datos, App.as.id);
      return pl ? { mapa: pl, C: N.asentamiento.C, st: App.as, repintar: (op) => dialogoAsentamiento(App.as.lista, App.as.id, op) } : null;
    }
    if (t ? !t.closest(".mz-lienzo") : !$(".mz-lienzo")) return null;
    const mp = N.mazmorra.actual(App.partida.datos);
    return mp ? { mapa: mp, C: MZ_C, st: App.mz = App.mz || {}, repintar: (op) => dialogoMazmorra(op) } : null;
  }

  // Piezas que el jugador coloca a mano en el plano de la mazmorra (pedido del jugador, 2026-12-13): lo mismo que puede salir en las
  // tiradas. Las formas de sala son las que sabe dibujar el plano (N.mazmorra.silueta); en un plano interior, solo habitaciones.
  function piezasMazmorra(interior) {
    const salas = interior ? [["rectangular", T("app.habitacion_2")]]
      : [["rectangular", T("app.rectangular")], ["circular", T("app.circular")], ["triangular", T("app.triangular")], ["trapezoidal", T("app.trapezoidal")], ["pentagonal", T("app.pentagonal")], ["hexagonal", T("app.hexagonal")], ["octogonal", T("app.octogonal")], ["irregular", T("app.irregular_cueva")]];
    return [
      [T("app.salas"), salas.map(([forma, nombre]) => ({ nombre: interior ? nombre : T("app.sala_3", { nombre: nombre.toLowerCase() }), boton: nombre, p: { tipo: "sala", forma } }))],
      [T("app.pasillos"), [["recto", T("app.recto")], ["izq", T("app.dobla_a_la_izquierda")], ["der", T("app.dobla_a_la_derecha")], ["T", T("app.cruce_en_t")], ["4", T("app.cruce_de_4")], ["ciego", T("app.sin_salida")]].map(([forma, nombre]) => ({ nombre: T("app.pasillo_2", { nombre: nombre.toLowerCase() }), boton: nombre, p: { tipo: "pasillo", forma } }))],
      [T("app.escaleras_2"), [["", T("app.escaleras_2"), T("app.escaleras_2")], ["baja", T("app.que_bajan"), T("app.escaleras_que_bajan")], ["sube", T("app.que_suben"), T("app.escaleras_que_suben")]].map(([sentido, boton, nombre]) => ({ nombre, boton, p: { tipo: "escalera", sentido, suelta: !!interior } }))],
      [T("app.puertas_y_salidas"), [{ nombre: T("app.puerta"), boton: T("app.puerta"), p: { tipo: "puerta" } }, { nombre: T("app.salida_sin_explorar"), boton: T("app.salida_sin_explorar"), p: { tipo: "salida" } }, { nombre: T("app.pasaje_secreto"), boton: T("app.pasaje_secreto"), p: { tipo: "salida", secreta: true } }]],
    ];
  }
  function panelPiezasMzHtml(interior) {
    const arm = App.mz && App.mz.pieza;
    return '<div class="mz-piezas">' + piezasMazmorra(interior).map(([grupo, ps], g) => '<p class="mz-barra"><b>' + esc(grupo) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-mz="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (arm && arm.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<details class="que-hace"><summary>' + T("app.como_se_usa") + '</summary><p class="ayuda">' + T("app.elegi_una_pieza_y_toca_el") + "</p></details></div>";
  }

  // Tocar el plano con una pieza elegida: la pone en el cuadrado tocado; `lado` es el borde de ese cuadrado más cerca del toque.
  function colocarPiezaMz(ev, svg) {
    const MZ = N.mazmorra, datos = App.partida.datos, mp = MZ.actual(datos), pz = App.mz.pieza;
    if (!mp || !pz || !svg.getScreenCTM()) return;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse()), gx = q.x / MZ_C, gy = q.y / MZ_C, fx = gx - Math.floor(gx), fy = gy - Math.floor(gy);
    let x = Math.floor(gx), y = Math.floor(gy);
    const dist = [fy, 1 - fx, 1 - fy, fx], lado = dist.indexOf(Math.min(...dist));
    // El círculo de una salida está sobre el borde: tocarlo es salir de ahí (para una sala, un pasillo o unas escaleras).
    const ts = ev.target.closest("[data-mz-salida]"), sal = ts && pz.p.tipo !== "puerta" && pz.p.tipo !== "salida" && mp.salidas.find((z) => String(z.id) === ts.dataset.mzSalida);
    if (sal) { x = sal.x; y = sal.y; }
    const r = MZ.colocarPieza(datos, mp, pz.p, x, y, lado);
    if (r.error) { dialogoMazmorra({ msg: r.error }); return; }
    App.partida.guardar();
    App.mz.ajusteMapa = mp.id; App.mz.ajusteCant = MZ.vista(datos, mp).elementos.length;   // sin reajustar el zoom: la vista queda donde estaba
    if (r.el) dialogoMazmorra({ pieza: null, sel: r.el.id, libre: true, msg: T("app.listo_con_los_botones_de_abajo", { nombre: pz.nombre.toLowerCase(), etiqueta: r.el.etiqueta }) + (r.el.aviso ? " " + T("app.se", { aviso: r.el.aviso.replace(/^se /, "") }) : "") });
    else dialogoMazmorra({ pieza: null, msg: T("app.listo_se_puede_deshacer", { nombre: pz.nombre.toLowerCase(), x: (r.salida ? T("app.la_proxima_tirada_sale_de_ahi") : "") }) });
    repintarDiarioQuieto();
  }

  // El panel «Fichas» de un plano: color y tamaño de la ficha nueva, el botón para agregarla (`boton`: sus atributos data-) y el tacho.
  function panelFichasHtml(boton, donde) {
    const MZ = N.mazmorra, z = App.mz || {};
    return '<p class="mz-barra mz-fichas"><label>' + T("app.color") + ' <select data-mz-fcolor aria-label="' + T("app.color_de_la_ficha_nueva") + '">' + MZ.COLORES.map((c) => '<option value="' + c.id + '"' + (c.id === (z.fcolor || "rojo") ? " selected" : "") + ">" + c.nombre + "</option>").join("") + "</select></label> " +
      "<label>" + T("app.tamano_2") + ' <select data-mz-ftam aria-label="' + T("app.tamano_de_la_ficha_nueva") + '">' + MZ.TAMANOS.map((t) => '<option value="' + t.id + '"' + (t.id === (Number(z.ftam) || 2) ? " selected" : "") + ">" + t.nombre + "</option>").join("") + "</select></label> " +
      '<button type="button" ' + boton + ' title="' + T("app.pone_una_ficha_despues_se_arrastra", { donde }) + '">' + T("app.agregar_ficha") + "</button> " +
      '<span class="mz-tacho" title="' + T("app.arrastra_una_ficha_hasta_aca_para") + '">' + T("app.tacho") + "</span></p>";
  }

  function svgMazmorra(mapa, sel, op) {
    op = op || {};
    const MZ = N.mazmorra, DIR = MZ.DIR, C = MZ_C, idGrilla = "mz-grilla" + (++mzSeq);
    const estilo = estiloMazmorra(mapa);   // «piedra», «cueva» (según el tipo de la ficha, lo dice el paquete) o «interior»
    const escM = escalaMazmorra(mapa);
    const aqui = op.compacto ? null : MZ.aqui(App.partida.datos, mapa);   // dónde está el jugador (solo en el plano grande)
    mapa = MZ.vista(App.partida.datos, mapa);   // en una mazmorra generada, sin lo que todavía no exploraste (o apagado, con «Revelar»)
    const nuevo = (el) => (op.desde && el.id >= op.desde) || (op.grupo && el.g === op.grupo) ? " mz-nuevo" : "";
    const apagado = (el) => (el.apagado ? " mz-apagado" : "");
    // Con una pieza elegida para colocar (panel «Piezas»), más margen alrededor: lugar libre donde tocar.
    const lim = MZ.limites(mapa), m = op.compacto ? 1 : App.mz && App.mz.pieza ? 6 : 2;
    const atEl = (id) => (op.compacto ? "" : ' data-mz-el="' + id + '" tabindex="0"');
    const x0 = (lim.x0 - m) * C, y0 = (lim.y0 - m) * C, w = (lim.x1 - lim.x0 + 1 + 2 * m) * C, h = (lim.y1 - lim.y0 + 1 + 2 * m) * C;
    const zoom = (App.mz && App.mz.zoom) || 1;
    const f = (n) => n.toFixed(1);
    // Convierte coordenadas locales de una sala (u a lo ancho, v hacia el fondo) a puntos del dibujo.
    const local = (el, bx, by, bw, bh) => (u, v) => {
      switch (el.d) {
        case 0: return [bx + u * bw, by + (1 - v) * bh];
        case 1: return [bx + v * bw, by + u * bh];
        case 2: return [bx + (1 - u) * bw, by + v * bh];
        default: return [bx + (1 - v) * bw, by + (1 - u) * bh];
      }
    };
    // Dos estilos de dibujo (el paquete dice cuál según el tipo de la ficha, ver estiloMazmorra): «piedra», paredes gruesas de
    // bloques; «cueva», borde irregular con rayado por fuera. En los dos, el piso lleva la grilla y los pasillos tienen su ancho real.
    const cueva = estilo === "cueva", WV = cueva ? 4 : estilo === "interior" ? 2 : 3, HV = 13, idRayado = idGrilla + "r";   // WV: mitad del grosor de la pared (en piedra va centrada en el borde del cuadrado);  HV: del rayado
    const sw = (n) => ' stroke-width="' + f(n) + '"';
    const P = (ps) => ps.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
    const ext = (p, v, n) => [p[0] + v[0] * n, p[1] + v[1] * n];
    // Ruido fijo según el lugar (el mismo punto siempre se corre igual, así el plano no cambia al redibujarlo), entre -1 y 1.
    const ruido = (x, y) => {
      let h = Math.imul(Math.round(x * 4) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(Math.round(y * 4) + 0x297a2d39, 0xc2b2ae35);
      h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
      return ((h >>> 0) % 20001) / 10000 - 1;
    };
    // Curva suave que pasa por los puntos (abierta o cerrada).
    const curva = (ps, cerrada) => {
      const n = ps.length, Q = (i) => (cerrada ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
      let d = "M" + f(ps[0][0]) + " " + f(ps[0][1]);
      for (let i = 0; i < (cerrada ? n : n - 1); i++) {
        const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
        d += " C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
      }
      return d + (cerrada ? " Z" : "");
    };
    // Parte cada lado en tramos de medio cuadrado; `mover(x, y, nx, ny)` corre cada punto intermedio (nx, ny: hacia afuera del lado).
    const partir = (ps, cerrada, mover) => {
      const out = [];
      for (let i = 0; i < (cerrada ? ps.length : ps.length - 1); i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length], lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(lg / (C * 0.5)));
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
          out.push(cerrada || i > 0 || k > 0 ? mover(x, y, (b[1] - a[1]) / lg, -(b[0] - a[0]) / lg) : [x, y]);
        }
      }
      if (!cerrada) out.push(ps[ps.length - 1]);
      return out;
    };
    let s = '<svg class="mz-mapa mz-' + estilo + (op.compacto ? " mz-chico" : "") + '" viewBox="' + [x0, y0, w, h].map(f).join(" ") + '"' + (op.compacto ? "" : ' width="' + Math.round(w * zoom) + '" height="' + Math.round(h * zoom) + '"') + ' role="img" aria-label="' + T("app.plano_de_la_mazmorra_2", { nombre: esc(mapa.nombre) }) + '">';
    s += '<defs><pattern id="' + idGrilla + '" width="' + C + '" height="' + C + '" patternUnits="userSpaceOnUse"><rect width="' + C + '" height="' + C + '" class="mz-baldosa"/><path d="M ' + C + " 0 L 0 0 0 " + C + '" class="mz-linea"/></pattern>' +
      (cueva ? '<pattern id="' + idRayado + '" width="24" height="24" patternUnits="userSpaceOnUse"><path class="mz-raya" d="M1 8 L8 2 M3 11 L11 4 M6 13 L12 8 M15 1 L17 10 M18 1 L20 9 M21 2 L23 10 M2 17 L11 15 M3 20 L12 18 M4 23 L13 21 M15 14 L22 21 M14 18 L19 23 M18 13 L23 18"/></pattern>' : "") + "</defs>";
    s += '<rect class="mz-fondo" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '"/>';
    const ocupado = {}, salaEn = {}, dentroDe = {};   // qué elemento ocupa cada cuadrado (y qué sala); por sala: ¿este punto cae dentro de su silueta?
    for (const el of mapa.elementos) for (const [cx, cy] of el.celdas) { ocupado[cx + "," + cy] = el.id; if (el.tipo === "sala") salaEn[cx + "," + cy] = el.id; }
    const lleno = (px, py) => ocupado[Math.floor(px / C) + "," + Math.floor(py / C)] !== undefined;
    // Puntos del borde de un cuadrado con una salida o una puerta: ahí un pasillo no se cierra con pared.
    const abiertos = new Set(), borde = (x, y, d) => { const v = DIR[d]; return [(x + 0.5) * C - (v[0] * C) / 2, (y + 0.5) * C - (v[1] * C) / 2]; };
    for (const q of mapa.salidas) abiertos.add(P([borde(q.x, q.y, q.d)]));
    for (const q of mapa.puertas) abiertos.add(P([borde(q.x, q.y, (q.d + 2) % 4)]));
    // Los puntos de interés ligados (un pasillo de varios tramos los guarda en el primero): en dorado, con sus nombres al pasar el mouse.
    const puntosCache = new Map(), puntos = (el) => {
      if (op.compacto) return [];
      const r = MZ.primerTramo(mapa, el);
      if (!puntosCache.has(r.id)) puntosCache.set(r.id, puntosDelElemento(r).map((p) => nombreVisible(p.lista, p.el)));
      return puntosCache.get(r.id);
    };
    const tituloPuntos = (el) => { const n = puntos(el); return n.length ? " · " + T("app.punto_de_interes_2", { x: (n.length > 1 ? "s" : ""), n: n.join(", ") }) : ""; };
    const estados = (el) => (el.superpone ? " mz-choque" : "") + (sel === el.id ? " mz-sel" : "") + nuevo(el) + apagado(el) + (aqui === el.id ? " mz-aqui" : "") + (puntos(el).length ? " mz-punto" : "");
    // Capas: con piedra, cada elemento entero (pared y piso) en orden, así la pared del que se dibuja después separa los que se tocan;
    // con cueva, todo el rayado, después toda la roca y después todo el piso, así lo que se toca se une en una sola cueva. Lo no
    // explorado (con «Revelar») va en sus propias capas, que se apagan juntas (si no, cada pieza se aclararía por separado y se verían encimadas).
    const capas = { "": { r: "", o: "", p: "", t: "" }, " mz-apagado": { r: "", o: "", p: "", t: "" } };
    // Los nombres van arriba de todo (si no, el piso de lo que se dibuja después los tapa); `data-mz-txt`: para moverlos al arrastrar.
    // `sinNombre`: un tramo de un pasillo que lleva el nombre en otro tramo (solo va «Estás acá», si es ahí).
    const rotulo = (el, x, y, chico, flecha, sinNombre) => { piso(el).t += (sinNombre ? "" : '<text class="mz-txt' + (chico ? " mz-txt-chico" : "") + apagado(el) + '" data-mz-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle" dominant-baseline="middle">' + esc(el.etiqueta) + (flecha || "") + "</text>") +
      (aqui === el.id ? '<text class="mz-aqui-txt" data-mz-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y + (chico ? 12 : 16)) + '" text-anchor="middle" dominant-baseline="middle">' + T("app.estas_aca") + "</text>" : ""); return ""; };
    const piso = (el) => capas[apagado(el)];   // dónde va el piso (y el grupo que se toca) de un elemento
    // Una forma cerrada (sala): `sh(clase, extra)` la dibuja.
    const area = (sh, ap) => {
      if (cueva) { capas[ap].r += sh("mz-rayado", sw(2 * (WV + HV)) + ' stroke="url(#' + idRayado + ')"'); capas[ap].o += sh("mz-roca", sw(2 * WV)); return sh("mz-piso", "") + sh("mz-grilla", ' fill="url(#' + idGrilla + ')"'); }
      // Piedra: la pared (fina) va después del piso y centrada en el borde del cuadrado: la mitad queda adentro de la sala, así no tapa a las vecinas.
      return sh("mz-piso", "") + sh("mz-grilla", ' fill="url(#' + idGrilla + ')"') + sh("mz-muro-borde", sw(2 * WV + 2)) + sh("mz-muro", sw(2 * WV)) + sh("mz-junta", sw(2 * WV));
    };
    // Un tramo de ancho `an` por los puntos `pts` (pasillo, escalera, unión con una sala), con las puntas en el borde de un cuadrado;
    // `v0` / `v1`: hacia afuera en cada punta. Si del otro lado de una punta hay algo, el piso se estira para tapar su pared (quedan
    // unidos); si no hay nada ni una salida, la pared la cierra. `cierra`: [inicio, fin], la punta da contra algo pero no está unida
    // a eso (ver unidos): va con pared. Unida, el piso se estira un poco más que lo que sobresale el borde de la pared (WV + 1,5): si
    // no, en un pasillo que dobla justo después de otro tramo asomaba una raya de pared sobre el piso. Devuelve el piso; con
    // `marca`, también la marca de selección.
    const tramo = (pts, v0, v1, an, ap, marca, cierra) => {
      const punta = (p, v, k) => (lleno(p[0] + (v[0] * C) / 2, p[1] + (v[1] * C) / 2) ? (k && !abiertos.has(P([p])) ? "cerrada" : "unida") : abiertos.has(P([p])) ? "abierta" : "cerrada");
      const a = punta(pts[0], v0, cierra && cierra[0]), z = punta(pts[pts.length - 1], v1, cierra && cierra[1]), largo = (k) => (k === "unida" ? (cueva ? C * 0.3 : WV + 2.5) : 0);
      const pp = pts.slice(), n = pts.length - 1;
      pp[0] = ext(pts[0], v0, largo(a)); pp[n] = ext(pts[n], v1, largo(z));
      if (cueva) {
        // Línea del centro un poco corrida y, en cada punto, un ensanche de tamaño variable: un pasillo de cueva, de ancho desparejo.
        const ps = partir(pp, false, (x, y, nx, ny) => { const r = ruido(x, y) * C * 0.13; return [x + nx * r, y + ny * r]; });
        const d = curva(ps, false), bultos = ps.slice(1, -1).map(([x, y]) => [x, y, an / 2 + ruido(y + 3, x + 5) * C * 0.1]);
        const linea = (cls, ancho, extra) => '<path class="' + cls + '" d="' + d + '"' + sw(ancho) + (extra || "") + "/>";
        const bulto = (cls, mas, extra) => bultos.map(([x, y, r]) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + mas) + '"' + (extra || "") + "/>").join("");
        capas[ap].r += linea("mz-rayado", an + 2 * (WV + HV), ' stroke="url(#' + idRayado + ')"') + bulto("mz-rayado-c", WV + HV, ' fill="url(#' + idRayado + ')"');
        capas[ap].o += linea("mz-roca", an + 2 * WV) + bulto("mz-roca-c", WV);
        return linea("mz-piso-l", an) + bulto("mz-piso", 0) + linea("mz-grilla-l", an, ' stroke="url(#' + idGrilla + ')"') + bulto("mz-grilla", 0, ' fill="url(#' + idGrilla + ')"') + (marca ? linea("mz-marca mz-marca-linea", an - 4) : "");
      }
      // Pared centrada en el borde del piso: el piso es más angosto (2 * WV) y, donde la punta se cierra, más corto (WV).
      const ps = pts.slice(), ang = Math.max(2, an - 2 * WV);
      if (a === "cerrada") { ps[0] = ext(pts[0], v0, WV); pp[0] = ext(pts[0], v0, -WV); }
      if (z === "cerrada") { ps[n] = ext(pts[n], v1, WV); pp[n] = ext(pts[n], v1, -WV); }
      const lin = (q, cls, extra) => '<polyline class="' + cls + '" points="' + P(q) + '"' + extra + "/>";
      return lin(ps, "mz-muro-borde", sw(an + 2 * WV + 2)) + lin(ps, "mz-muro", sw(an + 2 * WV)) + lin(ps, "mz-junta", sw(an + 2 * WV)) +
        lin(pp, "mz-piso-l", sw(ang)) + lin(pp, "mz-grilla-l", sw(ang) + ' stroke="url(#' + idGrilla + ')"') + (marca ? lin(pts, "mz-marca mz-marca-linea", sw(an - 4)) : "");
    };
    // Las puertas de una sala: en cada borde de sus cuadrados que da afuera, si ahí hay una puerta o una salida, o si de ahí sale un
    // pasillo o unas escaleras. Para cada una: el punto del medio del borde y hacia dónde corre la pared ([x, y, px, py]).
    const puertasDe = (el) => {
      const suyas = new Set(el.celdas.map(([x, y]) => x + "," + y)), out = [];
      for (const [x, y] of el.celdas) for (let d = 0; d < 4; d++) {
        const v = DIR[d], nx = x + v[0], ny = y + v[1];
        if (suyas.has(nx + "," + ny)) continue;
        const pt = [(x + 0.5) * C + (v[0] * C) / 2, (y + 0.5) * C + (v[1] * C) / 2];
        const sale = mapa.elementos.some((o) => o.celdas[0][0] === nx && o.celdas[0][1] === ny && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d)));
        if (abiertos.has(P([pt])) || sale) out.push([pt[0], pt[1], -v[1], v[0]]);
      }
      return out;
    };
    // Una sala irregular (cueva) es más chica que su caja: su silueta se estira hasta cada puerta (el punto más cercano pasa a ser
    // el borde entero de la puerta). Si no, desde la puerta salía un tramo largo que unía, y se veía como un pasillo más (al lado
    // de otros pasillos, como si corriera pegado a ellos).
    const hastaLasPuertas = (poly, puertas) => {
      const tomado = new Map();
      for (const [x, y, px, py] of puertas) {
        let mejor = -1, dm = Infinity;
        poly.forEach(([a, b], i) => { const dd = (a - x) ** 2 + (b - y) ** 2; if (!tomado.has(i) && dd < dm) { dm = dd; mejor = i; } });
        if (mejor < 0) break;
        const h = C / 2, p1 = [x - px * h, y - py * h], p2 = [x + px * h, y + py * h], ant = poly[(mejor + poly.length - 1) % poly.length];
        const d1 = (p1[0] - ant[0]) ** 2 + (p1[1] - ant[1]) ** 2, d2 = (p2[0] - ant[0]) ** 2 + (p2[1] - ant[1]) ** 2;
        tomado.set(mejor, d1 <= d2 ? [p1, p2] : [p2, p1]);
      }
      return poly.flatMap((q, i) => tomado.get(i) || [q]);
    };
    // Salas
    for (const el of mapa.elementos.filter((e) => e.tipo === "sala")) {
      const b = MZ.caja(el), bx = b.x * C, by = b.y * C, bw = b.w * C, bh = b.h * C, L = local(el, bx, by, bw, bh), sil = MZ.silueta(el.forma, el.id);
      const ecx = bx + bw / 2, ecy = by + bh / 2;
      const poly = sil.elipse ? null : sil.irregular ? hastaLasPuertas(sil.puntos.map(([u, v]) => L(u, v)), puertasDe(el)) : sil.puntos.map(([u, v]) => L(u, v));
      if (sil.elipse) dentroDe[el.id] = (px, py) => ((px - ecx) / (bw / 2)) ** 2 + ((py - ecy) / (bh / 2)) ** 2 <= 1;
      else {
        dentroDe[el.id] = (px, py) => {
          let d = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [xi, yi] = poly[i], [xj, yj] = poly[j];
            if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) d = !d;
          }
          return d;
        };
      }
      let sh;
      if (cueva) {
        const pc = sil.elipse ? Array.from({ length: 20 }, (_, i) => [ecx + (bw / 2) * Math.cos((i * Math.PI) / 10), ecy + (bh / 2) * Math.sin((i * Math.PI) / 10)]) : poly;
        const d = curva(partir(pc, true, (x, y, nx, ny) => { const r = ruido(x, y) * C * 0.15; return [x + nx * r, y + ny * r]; }), true);
        sh = (cls, extra) => '<path class="' + cls + '" d="' + d + '"' + extra + "/>";
      } else if (sil.elipse) sh = (cls, extra) => '<ellipse class="' + cls + '" cx="' + f(ecx) + '" cy="' + f(ecy) + '" rx="' + f(bw / 2) + '" ry="' + f(bh / 2) + '"' + extra + "/>";
      else { const pts = P(poly); sh = (cls, extra) => '<polygon class="' + cls + '" points="' + pts + '"' + extra + "/>"; }
      const medida = (el.ancho === el.alto ? metrosMz(el.ancho, escM) + " m" : metrosMz(el.ancho, escM) + "×" + metrosMz(el.alto, escM) + " m");
      piso(el).p += '<g class="mz-el mz-sala' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(el.etiqueta + ": " + el.forma + ", " + medida + (el.superpone ? " " + T("app.se_superpone") : "") + tituloPuntos(el)) + "</title>" +
        area(sh, apagado(el)) + sh("mz-marca mz-marca-area", "") + rotulo(el, ecx, ecy) + "</g>";
    }
    // Si la silueta de una sala (triángulo, pentágono, cueva…) no llega hasta donde está la puerta, se dibuja un tramo corto de pasillo
    // que las une. `px, py`: punto en el borde del cuadrado; `v`: hacia dónde se entra a la sala.
    const conector = (px, py, v, ap) => {
      const id = salaEn[Math.floor((px + (v[0] * C) / 2) / C) + "," + Math.floor((py + (v[1] * C) / 2) / C)], dentro = dentroDe[id];
      if (!dentro) return;
      for (let t = 0; t <= C * 8; t += 1) {
        if (!dentro(px + v[0] * (t + 0.5), py + v[1] * (t + 0.5))) continue;
        if (t < 2) return;
        const pz = tramo([[px, py], ext([px, py], v, t)], [-v[0], -v[1]], v, C * (cueva ? 0.55 : 0.6), ap);
        capas[ap].p += cueva ? pz : '<g class="mz-conector">' + pz + "</g>";
        return;
      }
    };
    for (const q of mapa.salidas) { const v = DIR[q.d]; conector((q.x + 0.5) * C - (v[0] * C) / 2, (q.y + 0.5) * C - (v[1] * C) / 2, [-v[0], -v[1]], ""); }
    for (const q of mapa.puertas) {
      const v = DIR[(q.d + 2) % 4], px = (q.x + 0.5) * C - (v[0] * C) / 2, py = (q.y + 0.5) * C - (v[1] * C) / 2;
      conector(px, py, [-v[0], -v[1]], apagado(q));
      conector(px, py, v, apagado(q));
    }
    // ¿Están unidos de verdad el elemento `el` (en su cuadrado `[x, y]`) y lo que hay del otro lado de su borde hacia `d`? Sí si lo de
    // allá se colocó saliendo por ese borde (un pasillo o unas escaleras que empiezan ahí), si uno de los dos es un pasillo que se cortó
    // justo contra el otro, o si alguno se acomodó a mano. Una puerta o una salida en ese borde también los une (eso lo mira `tramo`).
    // Si no, solo se tocan: un pasillo sin salida que termina contra una sala no se dibuja como si entrara en ella.
    const porId = new Map(mapa.elementos.map((e) => [e.id, e]));
    const unidos = (el, [x, y], d, choca) => {
      const v = DIR[d], gx = x + v[0], gy = y + v[1], o = porId.get(ocupado[gx + "," + gy]);
      if (!o || choca || el.movido || o.movido) return true;
      const empieza = o.celdas[0][0] === gx && o.celdas[0][1] === gy;
      if (empieza && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d))) return true;
      const u = o.celdas[o.celdas.length - 1];
      return !!o.choca && o.tipo === "pasillo" && u[0] === gx && u[1] === gy && o.d1 === (d + 2) % 4;
    };
    // Los tramos de un mismo pasillo (ver N.mazmorra.primerTramo) llevan el nombre una sola vez, en el cuadrado del medio de lo
    // que se ve de todo el pasillo, y su largo es el de todo el pasillo.
    const tramos = new Map();
    for (const el of mapa.elementos.filter((e) => e.tipo === "pasillo")) {
      const r = MZ.primerTramo(mapa, el).id;
      if (!tramos.has(r)) tramos.set(r, []);
      tramos.get(r).push(el);
    }
    const nombreEn = new Map(), largoDe = new Map();
    for (const els of tramos.values()) {
      const todas = els.flatMap((e) => e.celdas.map((c) => [e, c])), [dueno, celda] = todas[Math.floor((todas.length - 1) / 2)];
      nombreEn.set(dueno.id, celda);
      for (const e of els) largoDe.set(e.id, todas.length);
    }
    // Pasillos: de borde a borde por los centros de sus cuadrados
    for (const el of mapa.elementos.filter((e) => e.tipo === "pasillo")) {
      const cs = el.celdas.map(([x, y]) => [(x + 0.5) * C, (y + 0.5) * C]), a = DIR[el.d0], z = DIR[el.d1];
      const m = nombreEn.get(el.id) || el.celdas[Math.floor((el.celdas.length - 1) / 2)];
      const pts = [ext(cs[0], a, -C / 2), ...cs, ext(cs[cs.length - 1], z, C / 2)];   // con los centros, así un pasillo de un cuadrado que dobla no sale en diagonal
      const cierra = [false, !unidos(el, el.celdas[el.celdas.length - 1], el.d1, el.choca || /acort|shorten/.test(el.aviso || ""))];
      piso(el).p += '<g class="mz-el mz-pasillo' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.pasillo_de_m", { etiqueta: el.etiqueta, x: (largoDe.get(el.id) || el.celdas.length) * 3, x2: (el.superpone ? " " + T("app.se_superpone") : ""), tituloPuntos: tituloPuntos(el) })) + "</title>" +
        tramo(pts, [-a[0], -a[1]], z, C * (cueva ? 0.78 : 1), apagado(el), true, cierra) + rotulo(el, (m[0] + 0.5) * C, (m[1] + 0.5) * C, true, "", !nombreEn.has(el.id)) + "</g>";
    }
    // Escaleras: un tramo derecho con peldaños de lado a lado
    // ↑ si sube de nivel, ↓ si baja (la de llegada, al revés de la que se cruzó); sin flecha si no cambia de nivel.
    const flechaEscalera = (el) => {
      const s = el.sentido || (el.conecta && (() => { const o = MZ.buscar(App.partida.datos, el.conecta.mapa); return o ? ((o.nivel || 0) < (mapa.nivel || 0) ? "baja" : "sube") : null; })());
      return s === "sube" ? " ↑" : s === "baja" ? " ↓" : "";
    };
    for (const el of mapa.elementos.filter((e) => e.tipo === "escalera")) {
      const [x, y] = el.celdas[0], cx = (x + 0.5) * C, cy = (y + 0.5) * C, v = DIR[el.d], p = DIR[(el.d + 1) % 4], an = C * (cueva ? 0.78 : 1);
      let peldanos = "";
      for (let k = -3; k <= 3; k++) { const ox = cx + (v[0] * k * C) / 7, oy = cy + (v[1] * k * C) / 7; peldanos += '<line class="mz-peldano" x1="' + f(ox - p[0] * an * 0.46) + '" y1="' + f(oy - p[1] * an * 0.46) + '" x2="' + f(ox + p[0] * an * 0.46) + '" y2="' + f(oy + p[1] * an * 0.46) + '"/>'; }
      piso(el).p += '<g class="mz-el mz-escalera' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.escaleras_3", { etiqueta: el.etiqueta, tituloPuntos: tituloPuntos(el) })) + "</title>" +
        // `suelta` (en un plano interior): en el rincón de una habitación, sin paredes; solo el fondo y los peldaños.
        (el.suelta ? '<rect class="mz-escalon-fondo" x="' + f(x * C + 2) + '" y="' + f(y * C + 2) + '" width="' + f(C - 4) + '" height="' + f(C - 4) + '" rx="2"/><rect class="mz-marca" x="' + f(x * C) + '" y="' + f(y * C) + '" width="' + f(C) + '" height="' + f(C) + '"/>'
          : tramo([ext([cx, cy], v, -C / 2), ext([cx, cy], v, C / 2)], [-v[0], -v[1]], v, an, apagado(el), true, [!!el.llegada && !unidos(el, el.celdas[0], (el.d + 2) % 4), !unidos(el, el.celdas[0], el.d)])) + peldanos + rotulo(el, cx, cy, true, flechaEscalera(el)) + "</g>";
    }
    const V = capas[""], A = capas[" mz-apagado"];
    s += V.r + V.o + V.p + (A.p ? '<g class="mz-apagado">' + A.r + A.o + A.p + A.t + "</g>" : "") + V.t;
    // Puertas: una hoja atravesada en el borde por donde se entra al cuadrado
    const marca = (x, y, d, clase) => {
      const [cx, cy] = borde(x, y, d), lg = C * (cueva ? 0.4 : 0.5), gr = C * 0.2, horiz = DIR[d][1] !== 0;
      const ww = horiz ? lg : gr, hh = horiz ? gr : lg;
      return '<rect class="' + clase + '" x="' + f(cx - ww / 2) + '" y="' + f(cy - hh / 2) + '" width="' + f(ww) + '" height="' + f(hh) + '" rx="1.5"/>';
    };
    // Cada puerta se puede elegir (pedido del jugador, 2026-12-13): un recuadro invisible más grande que la hoja, para tocarla fácil.
    const psel = !op.compacto && App.mz && App.mz.psel;
    for (const q of mapa.puertas) {
      if (q.abertura) continue;   // (una abertura es un paso sin puerta)
      const hoja = marca(q.x, q.y, (q.d + 2) % 4, "mz-puerta" + (q.secreta ? " mz-secreta" : "") + apagado(q));
      if (op.compacto) { s += hoja; continue; }
      const k = q.x + "," + q.y + "," + q.d, [bx, by] = borde(q.x, q.y, (q.d + 2) % 4), horiz = DIR[q.d][1] !== 0, tw = horiz ? C * 0.8 : C * 0.5, th = horiz ? C * 0.5 : C * 0.8;
      s += '<g data-mz-puerta="' + k + '" tabindex="0" class="mz-puerta-g' + (psel === k ? " mz-sel" : "") + '"><title>' + (q.secreta ? T("app.puerta_secreta") : T("app.puerta")) + " " + T("app.toca_para_elegirla") + "</title>" + hoja +
        '<rect class="mz-puerta-toque" x="' + f(bx - tw / 2) + '" y="' + f(by - th / 2) + '" width="' + f(tw) + '" height="' + f(th) + '"/></g>';
    }
    // Salidas sin usar (clic = la próxima tirada sale de ahí); la elegida lleva un círculo más grande
    for (const q of mapa.salidas) {
      const actual = q.x === mapa.cursor.x && q.y === mapa.cursor.y;
      const v = DIR[q.d], cx = (q.x + 0.5) * C - v[0] * C / 2, cy = (q.y + 0.5) * C - v[1] * C / 2;
      const tt = (q.secreta ? T("app.pasaje_secreto_2") + " " : "") + (q.grupo ? T("app.sin_explorar_toca_para_ver_que") + (actual ? " " + T("app.es_la_que_sigue_con_los") : "") : actual ? T("app.por_aca_sigue_la_proxima_tirada") : T("app.salida_sin_explorar_clic_para_que"));
      s += '<g' + (op.compacto ? "" : ' data-mz-salida="' + q.id + '" tabindex="0"') + ' class="mz-salida' + (actual ? " mz-actual" : "") + (q.secreta ? " mz-secreta" : "") + '"><title>' + esc(tt) + "</title>" +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + (actual ? 10 : 8) + '"/>' +
        '<text x="' + f(cx) + '" y="' + f(cy) + '" text-anchor="middle" dominant-baseline="central">' + ["▲", "▶", "▼", "◀"][q.d] + "</text></g>";
    }
    // Fichas del jugador (encima de todo).
    s += svgFichas(mapa.fichas, C, App.mz && App.mz.fsel, op.compacto);
    const calle = estilo === "interior" && mapa.puertas.find((q) => q.calle);   // en un plano interior, la entrada es la puerta de la calle
    if (calle) { const v = DIR[calle.d], [ex, ey] = borde(calle.x, calle.y, (calle.d + 2) % 4); s += '<text class="mz-entrada" x="' + f(ex + v[0] * C * 0.9) + '" y="' + f(ey + v[1] * C * 0.7 + 4) + '" text-anchor="middle">' + T("app.entrada") + "</text>"; }
    else if (!mapa.base && estilo !== "interior") s += '<text class="mz-entrada" x="' + f(0.5 * C) + '" y="' + f(-0.12 * C - WV - (cueva ? HV : 0) - 3) + '" text-anchor="middle">' + T("app.entrada") + "</text>";
    return s + "</svg>";
  }

  // Ajusta el zoom para que se vea todo el plano en la ventana (sin pasar de 1,5 veces el tamaño normal).
  function ajustarMazmorra() {
    const l = $(".mz-lienzo"), sv = l && l.querySelector("svg");
    if (!sv) return;
    const vb = sv.viewBox.baseVal, z = (App.mz && App.mz.zoom) || 1;
    const ajustado = Math.min(1.5, Math.max(0.3, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    if (Math.abs(ajustado - z) > 0.01) dialogoMazmorra({ zoom: ajustado });
  }

  // El lugar de una lista con `mapa.mazmorra` al que pertenece este plano (sin atarlo: solo mira). Si el plano no está atado
  // a ninguno (ej. «Mapa nuevo»), `el` es null y las condiciones de los botones ven un lugar de mentira de ese tipo.
  function lugarDeMazmorra(mapa) {
    mapa = N.mazmorra.raiz(App.partida.datos, mapa);   // los otros niveles usan el lugar del plano de entrada
    for (const [lista, def] of Object.entries(App.contenido.estado.listas)) {
      const cond = def.mapa && def.mapa.mazmorra;
      if (!cond || !(cond.valores || []).length) continue;
      const esMz = (x) => (cond.valores || []).includes(String(conCamposEfectivos(lista, x).campos[cond.campo] || ""));
      const els = App.partida.lista(lista);
      const el = mapa.lugar ? els.find((x) => x.id === mapa.lugar) : els.find((x) => esMz(x) && U.normalizar(x.nombre) === U.normalizar(mapa.nombre));
      return { lista, el: el || null, filtro: el || { id: "", nombre: mapa.nombre, campos: { [cond.campo]: cond.valores[0] } } };
    }
    return null;
  }
  // Línea bajo el nombre del plano: tipo y tamaño de la mazmorra, de la ficha de su lugar (campo del tipo y notas «Mazmorra: tipo. Tamaño»).
  function resumenMazmorra(mapa) {
    const raiz = N.mazmorra.raiz(App.partida.datos, mapa);
    if (raiz && raiz.resumen) return '<p class="mz-resumen suave">' + esc(raiz.resumen) + "</p>";
    const l = lugarDeMazmorra(mapa), el = l && l.el;
    if (!el) return "";
    const def = App.contenido.estado.listas[l.lista], campos = conCamposEfectivos(l.lista, el).campos || {};
    const cd = def && def.campos && def.campos.mz_tipo, id = String(campos.mz_tipo || "");
    const v = cd && (cd.valores || []).find((x) => x.id === id);
    const tipo = id && v ? v.texto : "";
    const m = /^(?:Mazmorra|Dungeon): [^.]*\.\s*(.+)$/s.exec(String(el.notas || ""));
    const tam = m ? m[1].trim().split("\n")[0] : "";
    const partes = [tipo && T("app.tipo_2", { tipo }), tam && T("app.tamano_3", { tam })].filter(Boolean);
    return partes.length ? '<p class="mz-resumen suave">' + esc(partes.join(" · ")) + "</p>" : "";
  }
  // ---- Mazmorra generada entera (ver N.mazmorra.generar) ----
  // Qué dice el paquete para generar la mazmorra de este plano (`mapa.mazmorra.generar` de su lista), o null.
  function configGenerar(mapa) {
    if (N.interior && N.interior.es(App.partida.datos, mapa)) return null;   // un plano interior ya nace generado
    const l = mapa && lugarDeMazmorra(mapa), def = l && App.contenido.estado.listas[l.lista];
    const g = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.generar;
    return g && g.procedimiento && App.contenido.procedimientos[g.procedimiento] ? g : null;
  }

  // «Generar»: corre el procedimiento del paquete (el tamaño: cuántas salas) y arma todo lo que falta, oculto. Desde cada salida
  // se corre el procedimiento que dice `desde` según de qué sale (sala, pasillo, escalera). Al diario va solo el tamaño.
  async function generarMazmorra(mapa) {
    const MZ = N.mazmorra, datos = App.partida.datos, cfg = configGenerar(mapa), st = MZ.estado(datos);
    if (!cfg || App.ocupado || MZ.generada(datos, mapa)) return;
    const raiz = MZ.raiz(datos, mapa), estabaEn = st.actual, ui = App.motor.ui;
    App.ocupado = true;
    App.motor.planoActual = true;
    // Mientras se genera no se le pregunta nada al jugador (las tiradas de mazmorra no preguntan; si alguna lo hiciera, no sale).
    App.motor.ui = Object.assign({}, ui, { preguntar: async () => null, contexto: async () => null });
    dialogoMazmorra({ msg: T("app.generando_la_mazmorra") });
    let ini = null, res = null, error = null;
    try {
      st.actual = raiz.id;
      ini = await App.motor.ejecutar(cfg.procedimiento, {});
      const r0 = ini.resultado || {}, tipo = r0.mz_tipo || "";
      const desde = cfg.desde || {}, porDefecto = desde.sala || Object.values(desde)[0];
      res = await MZ.generar(datos, raiz, {
        salas: Number(r0.salas) || 0, tope: cfg.tope,
        foto: () => JSON.stringify(datos.valores || {}),
        restaurar: (f) => { datos.valores = JSON.parse(f); },
        correr: async (m, salida) => {
          const de = m.elementos.find((e) => e.id === salida.de);
          const r = await App.motor.ejecutar((de && desde[de.tipo]) || porDefecto, tipo ? { mz_tipo: tipo } : {});
          return { lineas: r.lineas, rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [], ofertas: r.ofertas || [] };
        },
      });
    } catch (e) { error = e; }
    finally { App.motor.planoActual = false; App.motor.ui = ui; App.ocupado = false; }
    if (MZ.buscar(datos, estabaEn) && MZ.raiz(datos, MZ.buscar(datos, estabaEn)) === MZ.raiz(datos, MZ.buscar(datos, raiz.id))) st.actual = estabaEn;
    const lineas = (ini ? ini.lineas : []).slice();
    if (error) lineas.push({ tipo: "aviso", texto: T("app.error", { message: error.message }) });
    else if (res) lineas.push({ tipo: "mecanico", texto: T("app.mazmorra_generada") + " " + (res.grupos ? res.salas + (res.salas === 1 ? " " + T("app.sala_nueva") : " " + T("app.salas_nuevas")) + (res.niveles > 1 ? " " + T("app.en_niveles", { niveles: res.niveles }) : "") + T("app.ocultas_hasta_que_las_explores_toca") : T("app.no_quedaba_ninguna_salida_sin_explorar")) });
    registrar({ tipo: "jugada", texto: "", interpretacion: T("app.generar", { nombre: raiz.nombre }), lineas, revelado: true });
    App.partida.guardar();
    dialogoMazmorra({ sel: null, msg: error ? T("app.no_se_pudo_generar", { message: error.message }) : "" });
    ajustarMazmorra();
  }

  // Avanzar en una mazmorra generada: se revela lo que había en esa salida y al diario va lo que hubiera dado la tirada
  // (con el plano chico, lo revelado resaltado). `info`: la jugada que lo pidió (texto, interpretación), si la hay.
  function revelarGrupo(mapa, gid, info) {
    const MZ = N.mazmorra, datos = App.partida.datos, actualAntes = MZ.estado(datos).actual;
    const r = MZ.revelar(datos, mapa, gid);
    if (!r) return false;
    const despues = {};
    for (const m of MZ.niveles(datos, mapa)) if (m.elementos.some((e) => e.g === gid)) despues[m.id] = m.cambios || 0;
    const els = MZ.niveles(datos, mapa).flatMap((m) => m.elementos.filter((e) => e.g === gid && !e.auto));
    const nombres = els.some((e) => e.tipo !== "escalera") ? els.filter((e) => e.tipo !== "escalera").map((e) => e.etiqueta) : [T("app.escaleras")];
    // Lo que la tirada hubiera dejado para elegir (ej. «¿Pasa algo?» al entrar): se elige ahora, al llegar, y recién ahí se ve todo.
    const ofertas = r.grupo.ofertas && r.grupo.ofertas.length ? r.grupo.ofertas : null;
    if (ofertas) soltarRetenidasAnteriores();
    registrar({ tipo: "jugada", revelado: true, retenida: ofertas ? { ofertas } : undefined, texto: (info && info.texto) || "", interp: (info && info.interp) || null,
      interpretacion: (info && info.interpretacion) || T("app.explorar", { x: (nombres.join(", ") || T("app.lo_que_sigue")) }),
      lineas: (r.grupo.lineas || []).slice(), sugerencias: (r.grupo.sugerencias || []).slice(), rastro: r.grupo.rastro || undefined,
      mazmorra: { actualAntes, creados: [], pasos: {}, despues, desde: {}, grupo: gid } });
    App.partida.guardar();
    if (App.lat && $(".dlg-mazmorra")) dialogoMazmorra({ sel: null });
    return true;
  }

  // ¿Esta tirada avanza en una mazmorra generada? (los procedimientos de `generar.desde`, más los de `generar.avanzar`).
  // Devuelve el plano y el grupo que hay que revelar en vez de tirar, o null.
  function avanceGenerado(proc) {
    const MZ = N.mazmorra;
    if (!MZ || !proc || !App.motor) return null;
    const mp = App.motor.mapaMazmorra(false), cfg = mp && configGenerar(mp);
    if (!cfg || !MZ.generada(App.partida.datos, mp)) return null;
    const procs = Object.values(cfg.desde || {}).concat(cfg.avanzar || []);
    if (!procs.includes(proc)) return null;
    const gr = MZ.grupoParaAvanzar(App.partida.datos, mp);
    return gr ? { mapa: mp, grupo: gr } : null;
  }

  // En la ventana del plano, las mismas tiradas sugeridas que la ficha de la mazmorra (Sala, Pasillo, Puerta…).
  function pintarAccionesMazmorra(mapa) {
    const l = lugarDeMazmorra(mapa), acc = l ? accionesFicha(l.lista, l.filtro) : [];
    if (!acc.length) return "";
    return '<div class="mz-acciones"><p class="mapa-acciones">' + acc.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primario"' : "") + ' data-accion-mz="' + i + '"' + atributoTitulo(a.descripcion || "") + ">" + esc(a.texto) + "</button>").join(" ") + "</p>" +
      queHaceCadaUno(acc.map(([a]) => a)) + "</div>";
  }

  function dialogoMazmorra(op) {
    const MZ = N.mazmorra, datos = App.partida.datos, st = MZ.estado(datos);
    App.mz = Object.assign({ sel: null, msg: "", zoom: 1 }, App.mz, { msg: "" }, op || {});
    const mapa = MZ.actual(datos);
    if (!mapa) {
      abrirLateral("mazmorra:", T("app.mapa_de_mazmorra"), '<div class="dlg-mazmorra"><h2>' + T("app.mapa_de_mazmorra") + '</h2><p class="vacio">' + T("app.todavia_no_hay_ninguna_mazmorra") + "</p></div>", () => dialogoMazmorra({}));
      return;
    }
    // Al lado del registro. Al repintarse muestra el plano actual (una tirada puede dibujar en otro); con «Atrás», vuelve a este.
    const mapaId = mapa.id;
    const reabrir = () => {
      if (App.lat.volviendo) { if (!MZ.buscar(datos, mapaId)) return false; MZ.estado(datos).actual = mapaId; }
      dialogoMazmorra({});
    };
    const vis = MZ.vista(datos, mapa), gen = MZ.generada(datos, mapa), cfgGen = !gen && configGenerar(mapa);
    const sel = vis.elementos.some((e) => e.id === App.mz.sel) ? App.mz.sel : null;
    const aquiId = MZ.aqui(datos, mapa);
    const el = sel ? vis.elementos.find((e) => e.id === sel) : null;
    // Una puerta elegida en el plano (App.mz.psel = "x,y,d"): qué une y, con el candado abierto, correrla, hacerla secreta o quitarla.
    const pq = !el && App.mz.psel ? (() => { const [x, y, d] = App.mz.psel.split(",").map(Number); return vis.puertas.find((q) => !q.abertura && q.x === x && q.y === y && q.d === d) || null; })() : null;
    const fichaPuerta = () => {
      const lados = MZ.ladosPuerta(vis, pq).filter(Boolean), k = 'data-pos="' + App.mz.psel + '"';
      const une = lados.length === 2 ? " " + T("app.entre_y", { x: lados[0].etiqueta, x2: lados[1].etiqueta }) : lados.length ? " " + T("app.de_5", { x: lados[0].etiqueta }) + (pq.calle ? T("app.a_la_calle") : T("app.da_afuera")) : "";
      const flechas = MZ.DIR[pq.d][0] !== 0 ? [["▲", 0, -1, T("app.hacia_arriba")], ["▼", 0, 1, T("app.hacia_abajo")]] : [["◀", -1, 0, T("app.a_la_izquierda")], ["▶", 1, 0, T("app.a_la_derecha")]];
      return '<div class="mz-ficha"><b>' + (pq.secreta ? T("app.puerta_secreta") : T("app.puerta")) + "</b>" + esc(une) + "." +
        (!App.mz.libre ? ' <small class="suave">' + T("app.abri_el_candado_para_correrla_cambiarla") + "</small>"
          : '<p class="mz-mover">' + T("app.correr") + " " + flechas.map(([t, dx, dy, tt]) => '<button type="button" data-mz="puerta-mover" ' + k + ' data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.un_cuadrado_sobre_la_misma_pared", { tt }) + '" aria-label="' + T("app.correr_la_puerta", { tt }) + '">' + t + "</button>").join("") +
            ' <button type="button" data-mz="puerta-secreta" ' + k + ' data-si="' + (pq.secreta ? "" : "1") + '">' + (pq.secreta ? T("app.que_no_sea_secreta") : T("app.hacerla_secreta")) + "</button>" +
            (lados.length === 2 ? ' <button type="button" data-mz="puerta-quitar" ' + k + ' data-abierta="1" title="' + T("app.queda_un_paso_abierto_sin_puerta") + '">' + T("app.sin_puerta_paso_abierto") + "</button>" : "") +
            (pq.calle ? "" : ' <button type="button" data-mz="puerta-quitar" ' + k + ' title="' + T("app.donde_estaba_queda_pared") + '">' + T("app.quitar_del_mapa") + "</button>") + "</p>") + "</div>";
    };
    const nombreTipo ={ sala: T("app.sala"), pasillo: T("app.pasillo_3"), escalera: T("app.escaleras_2") };
    // Un pasillo hecho de varios tramos (ver N.mazmorra.primerTramo) sale una vez en la lista, con el largo de lo que se ve de todo él.
    const primero = (e) => e.tipo === "pasillo" ? MZ.primerTramo(vis, e) : e;
    const aquiRaiz = (() => { const a = vis.elementos.find((x) => x.id === aquiId); return a ? primero(a) : null; })();
    const largoPasillo = (e) => { const r = primero(e); return vis.elementos.filter((x) => x.tipo === "pasillo" && primero(x) === r).reduce((n, x) => n + x.celdas.length, 0); };
    const escM = escalaMazmorra(mapa), mt = (n) => metrosMz(n, escM), interior = N.interior && N.interior.es(datos, mapa);
    const detalle = (e) => e.tipo === "sala" ? (interior ? "" : e.forma + ", ") + (e.ancho === e.alto ? mt(e.ancho) + " m" : mt(e.ancho) + " × " + mt(e.alto) + " m") + (e.salidas ? T("app.salida_s", { salidas: e.salidas }) : "")
      : e.tipo === "pasillo" ? mt(largoPasillo(e)) + " m"
      : e.tipo === "escalera" && e.conecta ? (() => { const o = MZ.buscar(datos, e.conecta.mapa), oe = o && o.elementos.find((x) => x.id === e.conecta.el); return o ? (e.llegada ? T("app.vienen_de", { nombre: o.nombre }) : T("app.llevan_a", { nombre: o.nombre })) + (oe ? " (" + oe.etiqueta + ")" : "") : ""; })() : "";
    // Lo que salió al dibujarlo (contenido de la sala, detalles…); un pasillo de varios tramos lo guarda en alguno de ellos.
    const notasDe = (e) => {
      const grupo = e.tipo === "pasillo" ? vis.elementos.filter((x) => x.tipo === "pasillo" && primero(x) === primero(e)) : [e];
      const g = grupo.find((x) => x.notas && x.notas.length);
      const propias = g ? g.notas : [];
      // Lo de «Entrada de la mazmorra» va con lo primero que se dibujó (lo que está en la entrada), en el plano de entrada.
      const primeroMapa = !mapa.base && mapa.elementos[0], enEntrada = primeroMapa && (e === primeroMapa || (e.tipo === "pasillo" && primero(e) === primero(primeroMapa)));
      const ent = enEntrada && mapa.notas && mapa.notas.length ? [T("app.entrada_2", { notas: mapa.notas.join(" ") })] : [];
      return ent.concat(propias).map((t) => " · " + esc(t)).join("");
    };
    // Los puntos de interés de esa sala, pasillo o escalera, con su ficha.
    const puntosHtml = (e) => {
      const ps = puntosDelElemento(mapa.elementos.find((x) => x.id === primero(e).id) || primero(e));
      return ps.length ? '<p class="mz-puntos">' + (ps.length > 1 ? T("app.puntos_de_interes") + " " : T("app.punto_de_interes_3") + " ") + ps.map((p) => "<b>" + esc(nombreVisible(p.lista, p.el)) + '</b> <button type="button" data-editar="' + esc(p.lista) + '" data-id="' + esc(p.el.id) + '">' + T("app.abrir_ficha") + "</button>").join(" · ") + "</p>" : "";
    };
    // Un espacio para las notas del jugador en cada sala, pasillo o escalera (un pasillo de varios tramos tiene una sola).
    const cajaNota = (e) => {
      const r = primero(e), real = mapa.elementos.find((x) => x.id === r.id) || r;
      return '<textarea class="mz-nota-jug" rows="2" data-mz-nota="' + esc(real.id) + '" data-mapa="' + esc(mapa.id) + '" aria-label="' + T("app.tus_notas_de", { etiqueta: esc(e.etiqueta) }) + '" placeholder="' + T("app.tus_notas_de_2", { etiqueta: esc(e.etiqueta) }) + '">' + esc(real.nota || "") + "</textarea>";
    };
    // Con el candado abierto: agrandar o achicar lo elegido de a un cuadrado (pedido del jugador, 2026-12-13). Una sala crece por la
    // derecha (x) o por abajo (y); un pasillo, por su punta, solo en el eje en el que va. Las escaleras no cambian de tamaño.
    const botonesTamano = (e) => {
      if (e.tipo === "escalera") return "";
      const ejeX = e.tipo === "pasillo" ? N.mazmorra.DIR[e.d0][0] !== 0 : null;
      return ' <span class="mz-tamano">' + T("app.tamano") + " " + [["+x", "x", 1, T("app.un_cuadrado_mas_ancho_crece_hacia")], ["−x", "x", -1, T("app.un_cuadrado_menos_de_ancho_se")], ["+y", "y", 1, T("app.un_cuadrado_mas_alto_crece_hacia")], ["−y", "y", -1, T("app.un_cuadrado_menos_de_alto_se")]]
        .map(([t, eje, k, tt]) => {
          const no = ejeX !== null && (eje === "x") !== ejeX;
          return '<button type="button" data-mz="tamano" data-id="' + e.id + '" data-eje="' + eje + '" data-cambio="' + k + '"' + (no ? ' disabled title="' + T("app.este_pasillo_va_a_lo_se", { x: (ejeX ? T("app.a_lo_ancho") : T("app.a_lo_alto")) }) + " " + (ejeX ? "+x / −x" : "+y / −y") + '"' : ' title="' + (e.tipo === "pasillo" ? (k > 0 ? T("app.un_cuadrado_mas_largo_por_la") : T("app.un_cuadrado_mas_corto_por_la")) : tt) + '"') + ">" + t + "</button>";
        }).join("") + "</span>";
    };
    const lista = vis.elementos.length
      ? '<ul class="mz-lista">' + vis.elementos.filter((e) => primero(e) === e || e.id === sel).map((e) => '<li><button type="button" class="enlace' + (e.id === sel ? " activo" : "") + '" data-mz-el="' + e.id + '">' + esc(e.etiqueta) + "</button> " + esc(nombreTipo[e.tipo] + (detalle(e) ? ": " + detalle(e) : "")) + (e.id === aquiId || e === aquiRaiz ? ' <span class="mz-aqui-lista">· ' + T("app.estas_aca_2") + "</span>" : "") + (e.superpone ? ' <span class="mz-aviso">' + T("app.se_superpone_2") + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="vacio">' + T("app.todavia_no_hay_nada_dibujado_tira") + "</p>";
    const niveles = MZ.niveles(datos, mapa).filter((x) => x === mapa || MZ.vista(datos, x).elementos.length), hayNivel = (dir) => niveles.some((x) => (x.nivel || 0) === (mapa.nivel || 0) + dir);
    const P = App.mz.paneles = App.mz.paneles || {};
    const panel = (cual, html) => '<div class="mapa-panel" data-mz-caja="' + cual + '"' + (P[cual] ? "" : " hidden") + ">" + html + "</div>";
    const nombreNivel = (n) => interior ? N.interior.nombrePiso(n) : MZ.nombreNivel(n);
    const cfgInt = interior ? configInteriores() : null;
    const h = '<div class="dlg-mazmorra con-lienzo"><div class="mapa-cab"><h2>' + (interior ? T("app.plano_interior") : T("app.mapa_de_mazmorra")) + '</h2>' +
      '<label class="mz-sel-mapa">' + T("app.mazmorra") + ' <select data-mz-mapa aria-label="' + T("app.que_mazmorra_ver") + '">' + st.mapas.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === mapa.id ? " selected" : "") + ">" + esc(x.nombre) + "</option>").join("") + "</select></label>" +
      (niveles.length > 1 ? '<span class="mz-grupo mz-nivel" title="' + T("app.niveles_ya_explorados_de_esta_mazmorra") + '"><button type="button" data-mz="nivel" data-dir="1" title="' + T("app.subir_al_nivel_de_arriba") + '" aria-label="' + T("app.subir_de_nivel") + '"' + (hayNivel(1) ? "" : " disabled") + '>＋</button> <span class="mz-nivel-txt">' + esc(nombreNivel(mapa.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '</span> <button type="button" data-mz="nivel" data-dir="-1" title="' + T("app.bajar_al_nivel_de_abajo") + '" aria-label="' + T("app.bajar_de_nivel") + '"' + (hayNivel(-1) ? "" : " disabled") + '>－</button></span>' : "") +
      (gen ? '<span class="mz-grupo"><button type="button" data-mz="ver" aria-pressed="' + (gen.ver ? "true" : "false") + '" title="' + (gen.ver ? T("app.vuelve_a_ocultar_lo_que_no") : T("app.muestra_toda_la_mazmorra_aunque_no")) + '">' + (gen.ver ? T("app.ocultar") : T("app.revelar")) + "</button></span>"
        : cfgGen ? '<span class="mz-grupo"><button type="button" data-mz="generar" title="' + T("app.arma_toda_la_mazmorra_de_una") + '">' + T("app.generar_2") + "</button></span>" : "") +
      '<span class="mz-grupo"><button type="button" data-mz="deshacer" title="' + T("app.quita_lo_ultimo_que_se_coloco") + '"' + (mapa.historial.length ? "" : " disabled") + ">" + T("app.deshacer") + "</button> " +
      '<button type="button" data-mz="candado" aria-pressed="' + (App.mz.libre ? "true" : "false") + '" title="' + (App.mz.libre ? T("app.se_pueden_arrastrar_salas_y_puertas") : T("app.salas_y_puertas_bloqueadas_arrastrar")) + '">' + (App.mz.libre ? T("app.mover_4") : T("app.bloqueado")) + "</button></span>" +
      '<span class="mz-grupo mapa-zoom"><button type="button" data-mz="zoom" data-paso="menos" title="' + T("app.alejar") + '" aria-label="' + T("app.alejar") + '">−</button> <button type="button" class="mz-zoom-txt" data-mz="zoom" data-paso="uno" title="' + T("app.tamano_normal_100_y_centrado_donde") + '" aria-label="' + T("app.tamano_normal_centrado_donde_estas") + '">' + Math.round(((App.mz.zoom) || 1) * 100) + '%</button> <button type="button" data-mz="zoom" data-paso="mas" title="' + T("app.acercar") + '" aria-label="' + T("app.acercar") + '">+</button> <button type="button" data-mz="zoom" data-paso="ajustar" title="' + T("app.que_se_vea_todo_el_plano") + '">' + T("app.ajustar") + "</button></span></div>" +
      panel("fichas", panelFichasHtml('data-mz="ficha-nueva"', T("app.en_el_origen"))) +
      panel("piezas", panelPiezasMzHtml(interior)) +
      panel("elementos", lista) +
      panel("opciones", '<p><button type="button" data-mz="nuevo" title="' + T("app.empieza_un_mapa_vacio_por_ejemplo") + '">' + T("app.mapa_nuevo") + '</button> <small class="suave">' + T("app.empieza_un_plano_vacio_para_otra") + "</small></p>") +
      panel("ayuda", interior ? '<p class="ayuda">' + esc((cfgInt && cfgInt.cfg.ayuda) || T("app.cada_cuadrado_son_m", { mt: mt(1) })) + "</p>" : '<p class="ayuda">' + T("app.cada_cuadrado_son_3_m_generar", { AYUDA_FICHAS }) + '</p>') +
      (App.mz.pieza ? '<p class="mz-msg mz-colocar" role="status">' + T("app.toca_el_plano_donde_va_2", { nombre: esc(App.mz.pieza.nombre) }) + ' <button type="button" data-mz="pieza-no">' + T("app.cancelar") + "</button></p>" : "") +
      (App.mz.msg ? '<p class="mz-msg" role="status">' + esc(App.mz.msg) + "</p>" : "") +
      '<div class="mz-lienzo' + (App.mz.libre ? " mz-libre" : "") + (App.mz.pieza ? " mz-colocando" : "") + '">' + svgMazmorra(mapa, sel) + '</div><div class="mz-lado mapa-info"><h3>' + esc(mapa.nombre) + "</h3>" + resumenMazmorra(mapa) + pintarAccionesMazmorra(mapa) +
      // Sin nada elegido se muestra lo de donde estás (así se ve el contenido apenas entrás a una sala o un pasillo).
      (pq ? fichaPuerta() : "") +
      (!el && !pq && aquiRaiz ? '<div class="mz-ficha"><b>' + esc(aquiRaiz.etiqueta) + "</b> " + esc(nombreTipo[aquiRaiz.tipo] + (detalle(aquiRaiz) ? ": " + detalle(aquiRaiz) : "")) + notasDe(aquiRaiz) + puntosHtml(aquiRaiz) + cajaNota(aquiRaiz) + "</div>" : "") +
      (el ? '<div class="mz-ficha"><b>' + esc(el.etiqueta) + "</b> " + esc(nombreTipo[el.tipo] + (detalle(el) ? ": " + detalle(el) : "")) + notasDe(el) + puntosHtml(el) + cajaNota(el) + (!App.mz.libre ? "" : '<p class="mz-mover">' + T("app.mover_5") + " " + [["◀", -1, 0, T("app.a_la_izquierda")], ["▲", 0, -1, T("app.hacia_arriba")], ["▼", 0, 1, T("app.hacia_abajo")], ["▶", 1, 0, T("app.a_la_derecha")]].map(([t, dx, dy, tt]) => '<button type="button" data-mz="mover" data-id="' + el.id + '" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.un_cuadrado_con_sus_salidas", { tt }) + '" aria-label="' + T("app.mover_3", { tt }) + '">' + t + "</button>").join("") + ' <button type="button" data-mz="girar" data-id="' + el.id + '" title="' + T("app.girar_90_a_la_derecha") + '">' + T("app.girar") + "</button>" + botonesTamano(el) + ' <button type="button" data-mz="borrar" data-id="' + el.id + '">' + T("app.quitar_del_mapa") + "</button></p>") +
"</div>" : "") +
      "</div></div>";
    // Al redibujar, lo que se veía queda en el mismo lugar aunque el dibujo crezca hacia arriba o a la izquierda (otro margen, algo nuevo).
    const previo = $(".mz-lienzo"), svA = previo && previo.querySelector("svg"), vbA = svA && svA.viewBox.baseVal;
    const pos = previo ? [previo.scrollLeft, previo.scrollTop, vbA ? vbA.x : null, vbA ? vbA.y : null, Number(previo.dataset.zoom) || null, previo.dataset.mapa] : null;
    abrirLateral("mazmorra:" + mapa.id, T("app.plano_2", { nombre: mapa.nombre }), h, reabrir, () => {
      // En la barra de «Atrás»: los botones que abren cada panel (como en el mapa de casillas).
      $("#lateral-extra").innerHTML = [["fichas", T("app.fichas"), T("app.agregar_y_borrar_fichas_de_jugador")], ["piezas", T("app.piezas"), T("app.colocar_a_mano_salas_pasillos_escaleras")], ["elementos", T("app.elementos", { nElementos: vis.elementos.length }), T("app.lista_de_salas_pasillos_y_escaleras")], ["opciones", T("app.opciones"), T("app.mapa_nuevo")], ["ayuda", T("app.ayuda"), T("app.como_se_usa_el_plano")]]
        .map(([c, t, tt]) => '<button type="button" data-mz-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const nuevo = $(".mz-lienzo"), svN = nuevo && nuevo.querySelector("svg"), vbN = svN && svN.viewBox.baseVal, zN = App.mz.zoom || 1;
    if (nuevo) { nuevo.dataset.zoom = zN; nuevo.dataset.mapa = mapa.id; }
    if (nuevo && pos) {
      const corre = vbN && pos[2] !== null && pos[4] === zN && pos[5] === mapa.id;
      nuevo.scrollLeft = pos[0] + (corre ? (pos[2] - vbN.x) * zN : 0);
      nuevo.scrollTop = pos[1] + (corre ? (pos[3] - vbN.y) * zN : 0);
    }
    // Al abrir un plano (o cuando le salen más salas) se ajusta solo para que se vea entero, salvo que hayas puesto el zoom a mano.
    const cant = vis.elementos.length;
    if (!App.mz.zoomManual && (App.mz.ajusteMapa !== mapa.id || App.mz.ajusteCant !== cant)) { App.mz.ajusteMapa = mapa.id; App.mz.ajusteCant = cant; ajustarMazmorra(); }
  }

  function dialogoConexiones(op) {
    const st = App.cx = Object.assign({ centro: null, modo: "centro", prof: 1, filtroLista: "", filtroTipo: "", resultado: null, msg: "" }, App.cx, op || {});
    const todas = todasConexiones();
    if (!st.centro || !CX.elemento(App.partida, st.centro)) st.centro = elementoPorDefecto(todas);
    if (!st.centro) {
      abrirLateral("relaciones:", T("app.mapa_de_relaciones"), '<div class="dlg-conexiones"><h2>' + T("app.mapa_de_relaciones") + '</h2><p class="vacio">' + T("app.todavia_no_hay_pnjs_lugares_hilos") + "</p></div>", () => dialogoConexiones());
      return;
    }
    const centro = st.centro;
    const vec = CX.vecinos(todas, centro, nombreRef);
    const dis = st.modo === "todo" && todas.length ? disponerTodo(todas) : disponerCentro(centro, todas, st.prof);
    const tiposUsados = Array.from(new Set(vec.map((v) => v.conexion.tipo).filter(Boolean)));
    const listasUsadas = Array.from(new Set(vec.map((v) => v.con.lista)));
    if (st.filtroLista && !listasUsadas.includes(st.filtroLista)) st.filtroLista = "";
    if (st.filtroTipo && !tiposUsados.includes(st.filtroTipo)) st.filtroTipo = "";
    const filtrados = vec.filter((v) => (!st.filtroLista || v.con.lista === st.filtroLista) && (!st.filtroTipo || v.conexion.tipo === st.filtroTipo));
    const sel = (valor, actual) => (valor === actual ? " selected" : "");
    const opcionesFuerza = (f) => [1, 2, 3, 4, 5].map((x) => '<option value="' + x + '"' + (x === f ? " selected" : "") + ">" + x + " · " + CX.NOMBRES_FUERZA[x] + "</option>").join("");

    let h = '<div class="dlg-conexiones"><h2>' + T("app.mapa_de_relaciones") + "</h2>" +
      '<p class="cx-barra"><label>' + T("app.elemento") + ' <select data-cx-centro aria-label="' + T("app.elemento_en_el_centro") + '">' + opcionesElementos(claveRef(centro)) + "</select></label> " +
      "<label>" + T("app.ver") + ' <select data-cx-modo aria-label="' + T("app.que_se_ve") + '"><option value="centro"' + sel("centro", st.modo) + ">" + T("app.alrededor_de_este_elemento") + '</option><option value="todo"' + sel("todo", st.modo) + ">" + T("app.todo_el_mapa") + "</option></select></label> " +
      (st.modo === "centro" ? "<label>" + T("app.hasta") + ' <select data-cx-prof aria-label="' + T("app.hasta_cuantos_saltos") + '"><option value="1"' + (st.prof === 1 ? " selected" : "") + ">" + T("app.sus_conexiones_directas") + '</option><option value="2"' + (st.prof === 2 ? " selected" : "") + ">" + T("app.dos_saltos") + "</option></select></label> " : "") +
      '<button type="button" data-cx="ficha" title="' + T("app.abrir_la_ficha_del_elemento") + '">' + T("app.abrir_ficha") + "</button></p>" +
      '<div class="cx-cuerpo"><div class="cx-lienzo">' + (todas.length ? svgConexiones(dis, todas, centro) : '<p class="vacio">' + T("app.todavia_no_hay_conexiones_usa_conectar") + "</p>") +
      '<p class="cx-leyenda"><small class="suave">' + T("app.cuanto_mas_gruesa_la_linea_y", { TIPOS: CX.TIPOS.map((t) => '<span class="cx-tipo" style="--c:' + t.color + '">' + esc(t.texto) + "</span>").join(" ") }) +
      "</small></p></div>" +
      '<div class="cx-lateral"><h3>' + esc(nombreRef(centro)) + ' <small class="suave">' + esc(textoLista(centro.lista)) + "</small></h3>";

    // Vecinos ordenados por intensidad.
    if (vec.length) {
      h += '<p class="cx-filtros"><label>' + T("app.lista") + ' <select data-cx-filtro-lista><option value="">' + T("app.todas") + "</option>" + listasUsadas.map((l) => '<option value="' + esc(l) + '"' + sel(l, st.filtroLista) + ">" + esc(textoLista(l)) + "</option>").join("") + "</select></label> " +
        "<label>" + T("app.tipo") + ' <select data-cx-filtro-tipo><option value="">' + T("app.todos") + "</option>" + tiposUsados.map((t) => '<option value="' + esc(t) + '"' + sel(t, st.filtroTipo) + ">" + esc(t) + "</option>").join("") + "</select></label></p>";
      h += '<ul class="cx-vecinos">' + filtrados.map((v) => {
        const c = v.conexion;
        const par = ' data-a="' + esc(claveRef(c.a)) + '" data-b="' + esc(claveRef(c.b)) + '"';
        return '<li><button type="button" class="enlace" data-cx="centrar" data-lista="' + esc(v.con.lista) + '" data-id="' + esc(v.con.id) + '" title="' + T("app.centrar_el_mapa_en_este_elemento") + '">' + esc(nombreRef(v.con)) + "</button> " +
          '<small class="suave">' + esc(textoLista(v.con.lista)) + "</small><br>" +
          '<select class="cx-fuerza-sel" data-cx-fuerza' + par + ' aria-label="' + T("app.intensidad_2") + '">' + opcionesFuerza(c.fuerza) + "</select> " +
          '<input class="cx-tipo-in" list="cx-tipos" data-cx-tipo' + par + ' value="' + esc(c.tipo || "") + '" placeholder="tipo" aria-label="' + T("app.tipo_de_conexion") + '"> ' +
          (c.derivada
            ? '<small class="suave" title="' + T("app.viene_de_un_campo_de_la") + '">' + T("app.de_la_ficha", { de: esc(c.de) }) + "</small>"
            : '<button type="button" data-cx="borrar" data-id="' + esc(c.id) + '" title="' + T("app.quitar_esta_conexion") + '" aria-label="' + T("app.quitar_conexion") + '">×</button>') + "</li>";
      }).join("") + (filtrados.length ? "" : '<li class="vacio">' + T("app.ninguna_con_ese_filtro") + "</li>") + "</ul>";
    } else h += '<p class="vacio">' + T("app.este_elemento_no_tiene_conexiones") + "</p>";

    // Conectar con otro.
    h += '<form id="form-conexion" class="cx-nueva"><h4>' + T("app.conectar_con") + "</h4><label>" + T("app.con_2") + ' <select name="con" required><option value="">' + T("app.elegir_2") + "</option>" + opcionesElementos("", centro) + "</select></label> " +
      "<label>" + T("app.intensidad_2") + ' <select name="fuerza">' + opcionesFuerza(CX.FUERZA_DEFECTO) + "</select></label> " +
      "<label>" + T("app.tipo") + ' <input name="tipo" list="cx-tipos" placeholder="' + T("app.aliado_enemigo_familia") + '"></label> <button class="primario">' + T("app.conectar") + "</button></form>" +
      '<datalist id="cx-tipos">' + CX.TIPOS.map((t) => '<option value="' + esc(t.id) + '">').join("") + "</datalist>";

    // Elegir uno con un dado ponderado por la intensidad.
    h += '<div class="cx-elegir"><h4>' + T("app.elegir_uno") + '</h4><p class="ayuda">' + T("app.tira_un_dado_entre_los_de") + "</p>" +
      '<button type="button" class="primario" data-cx="elegir"' + (filtrados.length ? "" : " disabled") + ">" + T("app.elegir_uno_de", { nFiltrados: filtrados.length }) + "</button>";
    if (st.resultado) {
      const r = st.resultado;
      h += '<div class="cx-resultado"><p><b>' + esc(r.nombre) + '</b> <small class="suave">' + T("app.tirada_de_2", { tirada: r.tirada, total: r.total }) + '</small></p><table class="tabla"><tbody>' +
        r.candidatos.map((c) => "<tr" + (c.elegido ? ' class="elegido"' : "") + "><td>" + esc(c.nombre) + "</td><td>" + (c.desde === c.hasta ? c.desde : c.desde + "-" + c.hasta) + "</td><td>" + Math.round(c.prob * 100) + " %</td></tr>").join("") + "</tbody></table></div>";
    }
    h += "</div>" + (st.msg ? '<p class="aprendido">' + esc(st.msg) + "</p>" : "") + "</div></div></div>";
    st.msg = "";
    const centroVista = Object.assign({}, centro);
    abrirLateral("relaciones:" + claveRef(centro), T("app.relaciones", { nombreRef: nombreRef(centro) }), h, () => dialogoConexiones({ centro: centroVista }));
  }

  function elegirPorConexion() {
    const st = App.cx;
    const vec = CX.vecinos(todasConexiones(), st.centro, nombreRef).filter((v) => (!st.filtroLista || v.con.lista === st.filtroLista) && (!st.filtroTipo || v.conexion.tipo === st.filtroTipo));
    const r = CX.elegir(vec);
    if (!r) return;
    const nombre = nombreRef(r.elegido.con);
    st.resultado = { nombre, tirada: r.tirada, total: r.total, candidatos: r.candidatos.map((c) => ({ nombre: nombreRef(c.vecino.con), desde: c.desde, hasta: c.hasta, prob: c.probabilidad, elegido: c === r.candidatos.find((x) => x.vecino === r.elegido) })) };
    App.partida.anotar({ tipo: "sistema", texto: T("app.conexiones_de_elegido_tirada_de_segun", { nombreRef: nombreRef(st.centro), nombre, tirada: r.tirada, total: r.total }) });
  }

  // Cambia la intensidad o el tipo de una conexión (la deriva de una ficha queda fijada a mano).
  function cambiarConexion(a, b, cambios) {
    const ra = leerRef(a), rb = leerRef(b);
    if (!ra || !rb) return;
    const actual = todasConexiones().find((c) => CX.clavePar(c.a, c.b) === CX.clavePar(ra, rb));
    if (!actual) return;
    CX.guardar(App.partida, Object.assign({ a: ra, b: rb, fuerza: actual.fuerza, tipo: actual.tipo }, cambios));
  }

  // ---------- Mapa de hexágonos ----------
  // Una lista con `mapa: { campo, color_por }` dibuja sus elementos en una grilla de hexágonos según el código del campo
  // (columna + fila, ej. 1307 = columna 13, fila 07). No guarda nada aparte: sale de los códigos.

  const HEX = 30;

  // Códigos de casilla (en utiles.js): admiten negativos, ej. -01-05 (el mapa crece más allá del 00).
  const leerCodigo = U.leerCodigo, codigoCasilla = U.codigoCasilla, cifras = U.cifras;
  // Columnas o filas que bajan medio hexágono (también con números negativos: −1 es impar).
  function bajaHex(n, cfg) { const impar = Math.abs(n % 2) === 1; return cfg.desplazadas === "pares" ? !impar : impar; }

  function configMapa(lista) {
    const todos = App.partida.datos.mapas = App.partida.datos.mapas || {};
    // Siempre el mismo objeto: quien lo guardó (ej. al generar, que espera y mientras tanto el mapa se repinta) sigue escribiendo en el de la partida.
    const cfg = todos[lista] = todos[lista] || {};
    if (!cfg.orientacion) cfg.orientacion = "plano";
    if (!cfg.desplazadas) cfg.desplazadas = "impares";
    return cfg;
  }

  // Centro de un hexágono. `col` y `fila` son los números reales del código (de ellos depende cuáles bajan);
  // `o` ({ c0, f0 }) es la esquina visible, para no dejar espacio vacío a la izquierda y arriba.
  function centroHex(col, fila, cfg, o) {
    o = o || { c0: 0, f0: 0 };
    const alto = Math.sqrt(3) * HEX;
    const baja = (n) => bajaHex(n, cfg);
    const dc = col - o.c0, df = fila - o.f0;
    if (cfg.orientacion === "punta") return { x: alto / 2 + dc * alto + (baja(fila) ? alto / 2 : 0), y: HEX + df * 1.5 * HEX };
    return { x: HEX + dc * 1.5 * HEX, y: alto / 2 + df * alto + (baja(col) ? alto / 2 : 0) };
  }

  function puntosHex(cx, cy, punta, radio) {
    const p = [], r = radio || HEX;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 180) * (60 * k + (punta ? 30 : 0));
      p.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    return p.join(" ");
  }

  // Lugares con código: Map "col,fila" → { col, fila, ancho, items }. `sinLeer` = los que tienen un código que no se entiende.
  function celdasMapa(lista) {
    const campo = App.contenido.estado.listas[lista].mapa.campo;
    const celdas = new Map(), sinLeer = [];
    for (const it of App.partida.lista(lista)) {
      const bruto = (it.campos || {})[campo];
      if (it.cerrado || !bruto) continue;
      const cod = leerCodigo(bruto);
      if (!cod) { sinLeer.push(it); continue; }
      const k = cod.col + "," + cod.fila;
      if (!celdas.has(k)) celdas.set(k, Object.assign(cod, { items: [] }));
      celdas.get(k).items.push(it);
    }
    return { celdas, sinLeer };
  }

  // ¿Se sabe algo de esta casilla? Con «lo que sé» (color_por) vacío hay niebla: la casilla se ve gris y sin título.
  function seSabe(def, it) {
    const k = def.mapa.color_por;
    return !k || !!String((it.campos || {})[k] || "");
  }

  // Color según el rasgo principal (paleta del paquete).
  function colorCasilla(def, it) {
    const col = def.mapa.colores;
    if (!col) return "var(--acento)";
    return col.paleta[String((it.campos || {})[col.campo] || "")] || col.defecto || "var(--acento)";
  }

  // Descubrir al recorrer (`mapa.descubrir`): qué se sabe de cada casilla se guarda en el mapa de la partida
  // (`datos.mapas.<lista>.conocidas`), no en la ficha. "todo" = se ve como siempre; "terreno" = solo su terreno; nada = niebla.
  const NIVELES_VISTO = ["", "terreno", "todo"];
  function hayNieblaMapa(def, cfg) { return !!cfg.niebla && !!(def.mapa.color_por || def.mapa.descubrir); }
  function campoTerrenoMapa(def) { return (def.mapa.descubrir || {}).campo_terreno || (def.mapa.generador || {}).campo_terreno || ""; }
  function nivelVisto(def, cfg, k, it) {
    if (def.mapa.descubrir) return cfg.aqui === k ? "todo" : String((cfg.conocidas || {})[k] || "");
    return seSabe(def, it) ? "todo" : "";
  }
  function subirVisto(cfg, k, nivel) {
    if (NIVELES_VISTO.indexOf(nivel) < 1) return;
    cfg.conocidas = cfg.conocidas || {};
    if (NIVELES_VISTO.indexOf(nivel) > NIVELES_VISTO.indexOf(String(cfg.conocidas[k] || ""))) cfg.conocidas[k] = nivel;
  }
  function terrenoDe(def, it) {
    const campo = campoTerrenoMapa(def), id = String(((it && it.campos) || {})[campo] || "");
    const v = ((def.campos[campo] || {}).valores || []).find((x) => x.id === id);
    return { id, texto: v ? v.texto : id, color: (def.mapa.colores && def.mapa.colores.paleta[id]) || "var(--suave)" };
  }

  // Dónde está el jugador: lo que guardó o, por defecto, el centro del mapa.
  function posicionActual(cfg, c0, c1, f0, f1) {
    if (cfg.aqui) { const [c, f] = cfg.aqui.split(",").map(Number); return { c, f }; }
    return { c: Math.round((c0 + c1) / 2), f: Math.round((f0 + f1) / 2) };
  }

  const ZOOM_MIN = 0.1, ZOOM_MAX = 3;

  function aplicarZoom(lista, z, punto) {
    const l = $(".mapa-lienzo"), s = l && l.querySelector("svg");
    if (!s) return;
    z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
    const W = Number(s.dataset.w), H = Number(s.dataset.h);
    // El zoom se centra en la vista, o en el punto (px dentro del lienzo) donde está el puntero.
    const mx = punto ? punto.x : l.clientWidth / 2, my = punto ? punto.y : l.clientHeight / 2;
    const cx = (l.scrollLeft + mx) / (s.clientWidth || 1), cy = (l.scrollTop + my) / (s.clientHeight || 1);
    s.setAttribute("width", Math.ceil(W * z)); s.setAttribute("height", Math.ceil(H * z));
    l.scrollLeft = cx * W * z - mx; l.scrollTop = cy * H * z - my;
    $("#zoom-txt").textContent = Math.round(z * 100) + "%";
    configMapa(lista).zoom = z;
    App.partida.guardar();
  }

  function zoomDelMapa(lista) { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, configMapa(lista).zoom || 1)); }

  function cambiarZoom(lista, orden) {
    const l = $(".mapa-lienzo"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = zoomDelMapa(lista);
    if (orden === "+") aplicarZoom(lista, z * 1.25);
    else if (orden === "-") aplicarZoom(lista, z / 1.25);
    else if (orden === "ajustar") aplicarZoom(lista, Math.min(l.clientWidth / Number(s.dataset.w), l.clientHeight / Number(s.dataset.h)) * 0.98);
    else aplicarZoom(lista, Number(orden) || 1);
  }

  function centrarEnAqui(lista) {
    const l = $(".mapa-lienzo"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = zoomDelMapa(lista);
    l.scrollLeft = Number(s.dataset.ax) * z - l.clientWidth / 2;
    l.scrollTop = Number(s.dataset.ay) * z - l.clientHeight / 2;
  }

  // Paneles del mapa que se abren desde la barra (opciones, leyenda): se recuerdan al repintar.
  function pintarPanelesMapa(m, paneles) {
    if (!m) return;
    for (const p of m.querySelectorAll(".mapa-panel")) p.hidden = !paneles[p.dataset.panel];
    for (const b of document.querySelectorAll("#lateral-extra [data-mapa-panel]")) b.setAttribute("aria-pressed", paneles[b.dataset.mapaPanel] ? "true" : "false");
  }

  function alternarPanelMapa(cual) {
    const m = $("#lateral-contenido .dlg-mapa");
    if (!m) return;
    const recuerdo = (App.lat.mapas || {})[m.dataset.lista];
    if (!recuerdo) return;
    const paneles = recuerdo.paneles = recuerdo.paneles || {};
    paneles[cual] = !paneles[cual];
    pintarPanelesMapa(m, paneles);
  }

  function dialogoMapa(lista, sel, mensaje) {
    const def = App.contenido.estado.listas[lista];
    if (!def || !def.mapa || !def.mapa.campo) return false;
    // Al lado del registro: al repintarse (cambió la partida, o «Atrás») conserva la casilla elegida y el desplazamiento.
    const claveVista = "mapa:" + lista, tituloVista = def.mapa.texto || T("app.mapa");
    // (Si se vuelve con «Atrás» desde otra vista, lo recuerda `App.lat.mapas`.)
    App.lat.mapas = App.lat.mapas || {};
    const recuerdo = App.lat.mapas[lista] = App.lat.mapas[lista] || {};
    const previo = $("#lateral-contenido .dlg-mapa[data-lista='" + CSS.escape(lista) + "']");
    if (sel === undefined && App.lat.refrescando) sel = (previo && previo.dataset.sel) || recuerdo.sel;
    const lienzoPrevio = App.lat.refrescando && previo && previo.querySelector(".mapa-lienzo");
    const scrollPrevio = lienzoPrevio ? [lienzoPrevio.scrollLeft, lienzoPrevio.scrollTop] : App.lat.refrescando ? recuerdo.scroll : null;
    const reabrir = () => dialogoMapa(lista);
    const cfg = configMapa(lista), punta = cfg.orientacion === "punta";
    const { celdas, sinLeer } = celdasMapa(lista);
    const niebla = hayNieblaMapa(def, cfg), zoom = zoomDelMapa(lista);
    const guia = def.mapa.guia_rapida;
    const titulo = '<h2>' + esc(def.mapa.texto || T("app.mapa")) + N.ayuda.boton("mapa:" + lista) +
      (guia && guia.texto ? ' <button type="button" class="mapa-guia" data-ayuda-op="nota" data-ayuda-v="mapa-guia:' + esc(lista) + '" title="' + T("app.abre_o_cierra_un_resumen_de") + '">' + esc(guia.boton || T("app.como_se_usa_2")) + "</button>" : "") + "</h2>";
    // Cómo se numera, generar y deshacer: con el mapa ya dibujado van en un panel que se abre desde la barra de arriba.
    const opciones = '<p class="mapa-config">' + T("app.hexagonos") + ' <select data-mapa-cfg="orientacion" aria-label="' + T("app.orientacion") + '"><option value="plano"' + (punta ? "" : " selected") + ">" + T("app.con_lado_plano_arriba") + '</option><option value="punta"' + (punta ? " selected" : "") + ">" + T("app.con_punta_arriba") + "</option></select> " +
      "<select data-mapa-cfg=\"desplazadas\" aria-label=\"" + T("app.cuales_bajan_medio_hexagono") + "\"><option value=\"impares\"" + (cfg.desplazadas === "impares" ? " selected" : "") + ">" + (punta ? T("app.filas_impares") : T("app.columnas_impares")) + " " + T("app.bajan") + "</option><option value=\"pares\"" + (cfg.desplazadas === "pares" ? " selected" : "") + ">" + (punta ? T("app.filas_pares") : T("app.columnas_pares")) + " " + T("app.bajan") + "</option></select> " +
      "<small>" + T("app.como_numera_tu_mapa_se_recuerda") + "</small> " +
      (def.mapa.generador ? '<button type="button" class="primario" data-generar-mapa="' + esc(lista) + '" title="' + T("app.crear_un_mapa_nuevo_con_terreno") + '">' + T("app.generar_un_mapa") + "</button>" : "") + "</p>" +
      pintarLote(lista, cfg);
    const barraZoom = '<p class="mapa-config"><span class="mapa-zoom"><button type="button" data-zoom="-" title="' + T("app.alejar_tambien_con_la_rueda_del") + '" aria-label="' + T("app.alejar") + '">−</button> <span id="zoom-txt">' + Math.round(zoom * 100) + '%</span> ' +
      '<button type="button" data-zoom="+" title="' + T("app.acercar_tambien_con_la_rueda_del") + '" aria-label="' + T("app.acercar") + '">+</button> <button type="button" data-zoom="ajustar" title="' + T("app.que_entre_todo_el_mapa_en") + '">' + T("app.ajustar") + '</button> <button type="button" data-zoom="1" title="' + T("app.tamano_normal") + '">100 %</button> ' +
      '<button type="button" data-ir-aqui title="' + T("app.centrar_el_mapa_en_tu_ubicacion") + '">' + T("app.mi_ubicacion") + "</button></span> " +
      (def.mapa.color_por || def.mapa.descubrir ? '<label class="mapa-ver" title="' + (def.mapa.descubrir ? T("app.las_casillas_que_todavia_no_recorriste") : T("app.las_casillas_de_las_que_todavia")) + " " + T("app.niebla_ocultar_lo_que_no_conozco") + '"><input type="checkbox" data-mapa-cfg="niebla"' + (cfg.niebla ? " checked" : "") + "> " + T("app.niebla") + "</label>" : "") + "</p>";
    const tam = cfg.tam;
    if (!celdas.size && !tam) {
      abrirLateral(claveVista, tituloVista, '<div class="dlg-mapa" data-lista="' + esc(lista) + '">' + titulo + opciones + '<p class="vacio">' + T("app.todavia_no_hay_lugares_con_un") + "</p>" +
        (sinLeer.length ? "<p><small>" + T("app.sin_entender", { sinLeer: sinLeer.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>", reabrir);
      return;
    }
    let c0 = Infinity, c1 = -Infinity, f0 = Infinity, f1 = -Infinity, ancho = 2;
    for (const c of celdas.values()) { c0 = Math.min(c0, c.col); c1 = Math.max(c1, c.col); f0 = Math.min(f0, c.fila); f1 = Math.max(f1, c.fila); ancho = Math.max(ancho, c.ancho); }
    // Sin mapa generado se deja una casilla de margen (sin pasar del 00 si tus códigos no son negativos: un mapa de papel empieza en 00 o 01).
    if (celdas.size && !tam) { c0 = c0 === 0 ? 0 : c0 - 1; f0 = f0 === 0 ? 0 : f0 - 1; c1 += 1; f1 += 1; }
    if (tam) { c0 = Math.min(c0, tam.c0); f0 = Math.min(f0, tam.f0); c1 = Math.max(c1, tam.c0 + tam.cols - 1); f1 = Math.max(f1, tam.f0 + tam.filas - 1); ancho = Math.max(ancho, cifras(c0, c1, f0, f1)); }
    c1 = Math.min(c1, c0 + 79); f1 = Math.min(f1, f0 + 79);
    const aqui = posicionActual(cfg, c0, c1, f0, f1), aquiK = aqui.c + "," + aqui.f;
    // La intensidad dice cuánto se sabe (campo `color_por`): del más tenue al más fuerte.
    const cc = def.campos && def.campos[def.mapa.color_por];
    const estados = ((cc && cc.valores) || []).filter((v) => v.id !== "");
    const intensidad = (it) => {
      if (!estados.length) return 0.85;
      const i = estados.findIndex((v) => v.id === String(((it.campos || {})[def.mapa.color_por]) || ""));
      return i < 0 ? 0.6 : 0.45 + 0.55 * (estados.length > 1 ? i / (estados.length - 1) : 1);
    };
    const colores = def.mapa.colores, presentes = new Map();
    // Marcas (`mapa.marcas`, ej. 💀 en las casillas con una mazmorra): lo que hay en la casilla o dentro de ella (no tachado)
    // con ese valor en ese campo. Se ven solo en las casillas que conocés del todo.
    const marcas = Array.isArray(def.mapa.marcas) ? def.mapa.marcas : [], marcasVistas = new Map();
    const marcasDe = (celda) => {
      if (!marcas.length || !celda) return [];
      const todos = new Set();
      for (const it of celda.items) for (const id of conDescendientes(lista, it.id)) todos.add(id);
      const els = App.partida.lista(lista).filter((x) => todos.has(x.id) && !x.cerrado);
      return marcas.map((m) => ({ m, els: els.filter((x) => (m.valores || []).includes(String((x.campos || {})[m.campo] || ""))) })).filter((x) => x.els.length);
    };
    // Dibujo de una marca (`marca.svg`: lista de { d, c } = trazo en una grilla de 24×24 y su color), con contorno oscuro para que se lea.
    const trazosMarca = (m) => Array.isArray(m.svg) ? m.svg.filter((p) => p && typeof p.d === "string").map((p) =>
      '<path d="' + esc(p.d) + '" fill="' + esc(String(p.c || "#ccc")) + '" stroke="#15151a" stroke-width="1.3" stroke-linejoin="round"/>').join("") : "";
    let svg = "", pin = "", anchoSvg = 0, altoSvg = 0, ax = 0, ay = 0, hayNiebla = false;
    for (let f = f0; f <= f1; f++) {
      for (let c = c0; c <= c1; c++) {
        const { x, y } = centroHex(c, f, cfg, { c0, f0 });
        anchoSvg = Math.max(anchoSvg, x + HEX); altoSvg = Math.max(altoSvg, y + HEX);
        const k = c + "," + f, celda = celdas.get(k);
        const codigo = codigoCasilla(c, f, ancho);
        const it = celda && celda.items[0];
        const visto = !celda ? "" : niebla ? nivelVisto(def, cfg, k, it) : "todo";
        const sabe = visto === "todo", soloTerreno = visto === "terreno";
        const terr = soloTerreno ? terrenoDe(def, it) : null;
        let estilo = "", interior = "", terreno2 = "";
        if (celda && sabe) {
          // Borde (el anillo de afuera): el color del terreno. Interior: el del rasgo principal. Si son el mismo, se ve
          // de un solo color. Sin terreno anotado, todo del color del rasgo.
          const tc = terrenoDe(def, it), op = intensidad(it).toFixed(2), rasgo = String((it.campos || {})[colores ? colores.campo : ""] || "");
          estilo = "fill:" + (tc.id ? tc.color : colorCasilla(def, it)) + ";fill-opacity:" + op;
          interior = "fill:" + colorCasilla(def, it) + ";fill-opacity:" + op;
          if (colores) presentes.set(rasgo, colorCasilla(def, it));
          if (colores && tc.id) presentes.set(tc.id, tc.color);
          if (tc.id && rasgo && rasgo !== tc.id) terreno2 = tc.texto.split(" / ")[0];   // «Bosque / jungla» → «Bosque»
        } else if (soloTerreno) {
          estilo = "fill:" + terr.color + ";fill-opacity:.5";
          if (colores && terr.id) presentes.set(terr.id, terr.color);
        } else if (celda) { estilo = "fill:var(--suave);fill-opacity:.22"; hayNiebla = true; }
        const nombre = sabe ? it.nombre : soloTerreno ? terr.texto : "";
        const esAqui = k === aquiK;
        if (esAqui) { ax = x; ay = y; }
        const mc = sabe ? marcasDe(celda) : [];
        for (const { m } of mc) marcasVistas.set(m.icono, { t: m.texto || "", c: m.color || "", m });
        svg += '<g class="hx' + (celda ? " lleno" : "") + (celda && !sabe && !soloTerreno ? " niebla" : "") + (soloTerreno ? " solo-terreno" : "") + (esAqui ? " aqui" : "") + (k === sel ? " sel" : "") + '" data-hx="' + k + '"><title>' +
          esc(codigo + (sabe ? " · " + celda.items.map((z) => z.nombre).join(" / ") : soloTerreno ? " · " + T("app.solo_conoces_el_terreno", { texto: terr.texto }) : celda ? " · " + T("app.sin_conocer") : " " + T("app.sin_anotar")) + (esAqui ? " · " + T("app.estas_aca_2") : "") + mc.map(({ m, els }) => " · " + (m.texto || m.icono) + ": " + els.map((z) => z.nombre).join(", ")).join("")) + "</title>" +
          '<polygon points="' + puntosHex(x, y, punta) + '"' + (estilo ? ' style="' + estilo + '"' : "") + "/>" +
          (interior ? '<polygon class="hx-interior" points="' + puntosHex(x, y, punta, HEX - 6) + '" style="' + interior + '"/>' : "") +
          '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) - (terreno2 ? 9 : nombre ? 5 : 0)).toFixed(1) + '" class="hx-cod">' + codigo + "</text>" +
          (nombre ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + (terreno2 ? 2 : 8)).toFixed(1) + '" class="hx-nom">' + esc(nombre.length > 11 ? nombre.slice(0, 10) + "…" : nombre) + (sabe && celda.items.length > 1 ? " +" + (celda.items.length - 1) : "") + "</text>" : "") +
          // Si el rasgo no es el terreno, debajo va el terreno: «<Ártico>».
          (terreno2 ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + 11).toFixed(1) + '" class="hx-ter">' + esc("<" + (terreno2.length > 10 ? terreno2.slice(0, 9) + "…" : terreno2) + ">") + "</text>" : "") +
          // Cada marca va en una insignia redonda oscura con borde claro, para que se lea sobre cualquier color de casilla.
          mc.map(({ m }, i) => {
            const bx = x + (i - (mc.length - 1) / 2) * 21, by = y - (terreno2 ? 21 : 19);
            // Con dibujo propio (`svg` en la marca): ícono a color, sin insignia.
            if (trazosMarca(m)) return '<g transform="translate(' + (bx - 11).toFixed(1) + " " + (by - 11).toFixed(1) + ') scale(.9167)" pointer-events="none">' + trazosMarca(m) + "</g>";
            return '<circle class="hx-marca-fondo"' + (m.color ? ' style="fill:' + esc(m.color) + ';fill-opacity:1"' : "") + ' cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="9"/><text x="' + bx.toFixed(1) + '" y="' + (by + 4.2).toFixed(1) + '" class="hx-marca">' + esc(m.icono) + "</text>";
          }).join("") +
          "</g>";
        // «Estás acá»: el 📍 pegado a la derecha del número de la casilla, un poco inclinado, para que no se confunda con la de abajo.
        // Se dibuja al final (arriba de todo): si no, las casillas que se dibujan después le tapan la cabeza.
        if (esAqui) {
          const px = x + codigo.length * 2.4 + 1.5, py = y + (mc.length ? 3 : 0) - (terreno2 ? 9 : nombre ? 5 : 0) - 1;
          pin = '<g class="hx" pointer-events="none"><text x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" transform="rotate(20 ' + px.toFixed(1) + " " + py.toFixed(1) + ')" class="hx-aqui">📍</text></g>';
        }
      }
    }
    svg += pin;
    // Leyenda: los colores que hay en pantalla y qué significa la intensidad.
    const campoColor = colores && def.campos[colores.campo];
    const nombreTipo = (id) => { const v = campoColor && (campoColor.valores || []).find((x) => x.id === id); return v ? v.texto : id || T("app.sin_rasgo"); };
    const leyenda = '<p class="mapa-leyenda">' + Array.from(presentes).map(([id, color]) => '<span><i style="background:' + color + '"></i>' + esc(nombreTipo(id)) + "</span>").join("") +
      (hayNiebla ? '<span><i style="background:var(--suave);opacity:.4"></i>' + T("app.sin_conocer_2") + "</span>" : "") +
      Array.from(marcasVistas).map(([ic, v]) => (trazosMarca(v.m) ? '<span><svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:middle">' + trazosMarca(v.m) + "</svg> " + esc(v.t) + "</span>" : '<span><b class="hx-ley-marca"' + (v.c ? ' style="background:' + esc(v.c) + '"' : "") + ">" + esc(ic) + "</b> " + esc(v.t) + "</span>")).join("") +
      (estados.length ? "<span><small>" + T("app.mas_intenso_sabes_mas_de_la") + "</small></span>" : "") + "</p>";
    const paneles = recuerdo.paneles = recuerdo.paneles || {};
    const panel = (cual, html) => '<div class="mapa-panel" data-panel="' + cual + '"' + (paneles[cual] ? "" : " hidden") + ">" + html + "</div>";
    // `con-lienzo`: el mapa se estira para ocupar el alto que dejan libre el título y la ficha de la casilla.
    abrirLateral(claveVista, tituloVista, '<div class="dlg-mapa con-lienzo" data-lista="' + esc(lista) + '" data-ancho="' + ancho + '" data-aqui="' + aquiK + '">' +
      '<div class="mapa-cab">' + titulo + barraZoom + "</div>" + panel("opciones", opciones) + panel("leyenda", leyenda) +
      '<div class="mapa-lienzo"><svg data-w="' + Math.ceil(anchoSvg) + '" data-h="' + Math.ceil(altoSvg) + '" data-ax="' + ax.toFixed(1) + '" data-ay="' + ay.toFixed(1) + '" width="' + Math.ceil(anchoSvg * zoom) + '" height="' + Math.ceil(altoSvg * zoom) +
      '" viewBox="0 0 ' + Math.ceil(anchoSvg) + " " + Math.ceil(altoSvg) + '" role="img" aria-label="' + T("app.mapa_de_hexagonos") + '">' + svg + "</svg></div>" +
      '<div id="mapa-info" class="mapa-info"></div>' +
      (sinLeer.length ? "<p><small>" + T("app.codigos_que_no_se_entienden", { sinLeer: sinLeer.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>",
    reabrir,
    (c) => {
      // En la barra de «Atrás»: los botones que abren las opciones y la leyenda (se vacía sola al cambiar de vista).
      $("#lateral-extra").innerHTML =
        '<button type="button" data-mapa-panel="opciones" title="' + T("app.como_se_numeran_los_hexagonos_generar") + '">' + T("app.opciones_del_mapa") + "</button>" +
        '<button type="button" data-mapa-panel="leyenda" title="' + T("app.que_significa_cada_color_e_icono") + '">' + T("app.leyenda") + "</button>";
      pintarPanelesMapa(c.querySelector(".dlg-mapa"), paneles);
      if (sel) {
        pintarInfoHex(lista, sel, ancho);
        if (mensaje) $("#mapa-info").insertAdjacentHTML("afterbegin", '<p class="mapa-msg">' + esc(mensaje) + "</p>");
      } else $("#mapa-info").innerHTML = (mensaje ? '<p class="mapa-msg">' + esc(mensaje) + "</p>" : "") + '<p class="vacio">' + T("app.toca_un_hexagono_si_ya_esta") + "</p>";
      const lienzo = $(".mapa-lienzo");
      lienzo.addEventListener("wheel", (ev) => {
        ev.preventDefault();
        const r = lienzo.getBoundingClientRect();
        aplicarZoom(lista, zoomDelMapa(lista) * (ev.deltaY < 0 ? 1.15 : 1 / 1.15), { x: ev.clientX - r.left, y: ev.clientY - r.top });
      }, { passive: false });
      if (scrollPrevio) { lienzo.scrollLeft = scrollPrevio[0]; lienzo.scrollTop = scrollPrevio[1]; }
      else centrarEnAqui(lista);
      recuerdo.sel = sel || null;
      recuerdo.scroll = [lienzo.scrollLeft, lienzo.scrollTop];
      lienzo.addEventListener("scroll", () => { recuerdo.scroll = [lienzo.scrollLeft, lienzo.scrollTop]; }, { passive: true });
    });
  }

  // ---------- Generar un mapa ----------
  // El paquete declara `mapa.generador`: un procedimiento (recibe `entrada.terreno` y `entrada.nivel`, devuelve
  // { notable, titulo, detalle }), el campo del terreno y los niveles que se ofrecen. El motor reparte el terreno por
  // regiones y llama al procedimiento por casilla; no conoce ninguna tabla.

  function pintarLote(lista, cfg) {
    const l = cfg.ultimoLote;
    if (!l) return "";
    const n = App.partida.lista(lista).filter((x) => x.generado === l.id).length;
    // La confirmación es propia (no un aviso del navegador, que se puede bloquear sin que se note).
    if (l.confirmando) {
      return '<p class="mapa-lote mapa-confirmar"><b>' + T("app.borrar_3", { x: (n ? T("app.las_casillas_de_la_ultima_generacion", { n }) : T("app.el_mapa_generado")) }) + "</b> " +
        (n ? T("app.las_que_ya_tienen_registro_se") + " " : "") + '<button type="button" class="peligro" data-deshacer-ok="' + esc(l.id) + '">' + T("app.si_borrar") + '</button> <button type="button" data-deshacer-no>' + T("app.cancelar") + "</button></p>";
    }
    return '<p class="mapa-lote">' + T("app.ultima_generacion") + " " + (n ? T("app.casilla_s", { n }) + " " : T("app.mapa_vacio") + " ") +
      '<button type="button" data-deshacer-lote="' + esc(l.id) + '" title="' + T("app.borra_lo_que_se_genero_y") + '">' + T("app.deshacer_2") + "</button></p>";
  }

  function dialogoGenerarMapa(lista) {
    const def = App.contenido.estado.listas[lista], g = def.mapa.generador;
    // El mar (si el paquete lo tiene como terreno) no se ofrece como región de tierra: sale con la opción del mar.
    // La costa tampoco: es la tierra pegada al mar, sale sola.
    const costa = g.mar && g.mar.costa;
    const terr = ((def.campos[g.campo_terreno] || {}).valores || []).filter((v) => v.id !== "" && v.id !== terrenoMar(def) && v.id !== costa);
    const cEstado = def.campos[def.mapa.color_por];
    const estados = ((cEstado && cEstado.valores) || []);
    const niveles = g.niveles || [];
    const num = (n, texto, valor, min, max) => '<label class="gen-num">' + texto + '<input type="number" name="' + n + '" value="' + valor + '" min="' + min + '" max="' + max + '" required></label>';
    abrirDialogo('<div class="dlg-mapa" data-lista="' + esc(lista) + '"><h2>' + T("app.generar_un_mapa_2", { boton: N.ayuda.boton("generador:" + lista) }) + "</h2>" +
      '<form id="form-mapa-generar" data-lista="' + esc(lista) + '">' +
      '<p class="gen-ayuda">' + T("app.se_crean_casillas_con_codigo_de") +
      "</p>" +
      '<div class="gen-fila">' + num("cols", T("app.columnas"), 15, 1, 60) + num("filas", T("app.filas"), 15, 1, 60) + num("cc", T("app.columna_del_centro"), 0, -99, 99) + num("fc", T("app.fila_del_centro"), 0, -99, 99) + "</div>" +
      "<fieldset><legend>" + T("app.cuanto_se_completa_de_cada_casilla") + "</legend>" +
      niveles.map((n) => '<label class="gen-opcion"><input type="radio" name="nivel" value="' + esc(n.id) + '"' + (n.defecto ? " checked" : "") + "><span><b>" + esc(n.texto) + "</b>" + (n.descripcion ? "<br><small>" + esc(n.descripcion) + "</small>" : "") + "</span></label>").join("") + "</fieldset>" +
      '<div class="gen-fila"><label class="gen-num">' + T("app.regiones_de_terreno") + '<select name="regiones"><option value="chicas">' + T("app.chicas") + '</option><option value="medianas" selected>' + T("app.medianas") + '</option><option value="grandes">' + T("app.grandes") + '</option><option value="mezcladas">' + T("app.todo_mezclado_cada_casilla_al_azar") + "</option></select></label>" +
      '<label class="gen-num">' + T("app.rasgos_notables") + '<select name="frecuencia"><option value="1">' + T("app.todos_los_que_salgan_en_la") + '</option><option value="0.5">' + T("app.la_mitad_1_de_cada_4") + '</option><option value="0.25" selected>' + T("app.pocos_1_de_cada_8_casillas") + "</option></select></label>" +
      (g.asentamiento && (g.asentamiento.opciones || []).length ? '<label class="gen-num">' + esc(g.asentamiento.texto_opciones || T("app.asentamientos")) + '<select name="asentamientos">' +
        g.asentamiento.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (g.mazmorras && (g.mazmorras.opciones || []).length ? '<label class="gen-num">' + esc(g.mazmorras.texto || T("app.mazmorras")) + '<select name="mazmorras">' +
        g.mazmorras.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (estados.length ? '<label class="gen-num">' + T("app.lo_que_se_de_lo_generado") + '<select name="estado">' + estados.map((v) => '<option value="' + esc(v.id) + '">' + esc(v.id === "" ? T("app.nada_sin_dato") : v.texto) + "</option>").join("") + "</select></label>" : "") + "</div>" +
      (g.mar || g.rio ? '<div class="gen-fila">' +
        (g.mar ? '<label class="gen-num">' + esc(g.mar.texto || T("app.mar")) + '<select name="mar"><option value="no" selected>' + T("app.sin", { x: esc((g.mar.texto || T("app.mar")).toLowerCase()) }) + '</option><option value="arriba">' + T("app.arriba_norte") + '</option><option value="abajo">' + T("app.abajo_sur") + '</option><option value="izquierda">' + T("app.a_la_izquierda_oeste") + '</option><option value="derecha">' + T("app.a_la_derecha_este") + '</option><option value="azar">' + T("app.un_lado_al_azar") + "</option></select></label>" +
          '<label class="gen-num">' + T("app.tamano_del_mar") + '<select name="tamMar"><option value="0.12">' + T("app.chico") + '</option><option value="0.2" selected>' + T("app.mediano") + '</option><option value="0.35">' + T("app.grande") + "</option></select></label>" : "") +
        (g.rio ? '<label class="gen-num">' + T("app.rios") + '<select name="rios"><option value="0">' + T("app.ninguno") + '</option><option value="0.005" selected>' + T("app.pocos_1_cada_200_casillas") + '</option><option value="0.01">' + T("app.varios_1_cada_100") + '</option><option value="0.02">' + T("app.muchos_1_cada_50") + "</option></select></label>" : "") + "</div>" : "") +
      (g.mar || g.rio ? '<p class="gen-ayuda">' + (g.mar ? T("app.la_tierra_pegada_al_mar_pasa") + " " : "") + (g.rio ? T("app.los_rios_nacen_en_terreno_alto", { x: (g.mar ? T("app.mar_o_el_borde_del_mapa") : T("app.borde_del_mapa")) }) : "") + "</p>" : "") +
      "<fieldset><legend>" + T("app.terrenos_que_pueden_salir") + '</legend><div class="gen-terrenos">' + terr.map((v) => '<label class="gen-opcion"><input type="checkbox" name="terreno" value="' + esc(v.id) + '" checked> ' + esc(v.texto) + "</label>").join("") + "</div></fieldset>" +
      '<div class="gen-botones"><button class="primario">' + T("app.generar_2") + '</button> <button type="button" data-mapa="' + esc(lista) + '">' + T("app.volver_al_mapa") + "</button></div></form></div>");
  }

  async function generarMapa(lista, o) {
    const def = App.contenido.estado.listas[lista], g = def.mapa.generador, cfg = configMapa(lista);
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    const tamAntes = cfg.tam || null, generacionAntes = cfg.generacion ? JSON.parse(JSON.stringify(cfg.generacion)) : null;
    // La costa no es una región de tierra: sale sola junto al mar (abajo).
    if (g.mar && g.mar.costa && Array.isArray(o.terrenos) && o.terrenos.some((t) => t !== g.mar.costa)) o.terrenos = o.terrenos.filter((t) => t !== g.mar.costa);
    cfg.tam = { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas };
    if (o.nivel === "nada") { cfg.ultimoLote = { id: U.nuevoId(), tamAntes, generacionAntes }; cfg.generacion = { nivel: "nada", area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] }; App.partida.cambio(); return { creadas: 0, notables: 0, conservadas: 0, mar: 0, rios: 0 }; }
    const ancho = Math.max(2, cifras(o.c0, o.c0 + o.cols - 1, o.f0, o.f0 + o.filas - 1));
    const existentes = celdasMapa(lista).celdas, esquina = { c0: o.c0, f0: o.f0 };
    const alto = Math.sqrt(3) * HEX;

    // La grilla completa, con el centro de cada hexágono.
    const grilla = new Map();
    for (let f = o.f0; f < o.f0 + o.filas; f++) {
      for (let c = o.c0; c < o.c0 + o.cols; c++) {
        const k = c + "," + f, p = centroHex(c, f, cfg, esquina);
        grilla.set(k, { k, c, f, x: p.x, y: p.y, existe: existentes.has(k), terreno: null, mar: false, rio: 0 });
      }
    }
    const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const vecinos = (h) => {
      const res = [];
      for (let dc = -2; dc <= 2; dc++) for (let df = -2; df <= 2; df++) {
        const v = grilla.get((h.c + dc) + "," + (h.f + df));
        if (v && v !== h && distancia(v, h) < alto * 1.1) res.push(v);
      }
      return res;
    };

    // Terreno por regiones: semillas al azar; cada casilla toma el terreno de la más cercana (con ruido para que no queden rectas).
    const tamRegion = { chicas: 5, medianas: 12, grandes: 30 }[o.regiones];
    const semillas = [];
    if (tamRegion) {
      for (let i = 0, n = Math.max(1, Math.round((o.cols * o.filas) / tamRegion)); i < n; i++) {
        const s = { col: o.c0 + U.azar(o.cols) - 1, fila: o.f0 + U.azar(o.filas) - 1, terreno: o.terrenos[U.azar(o.terrenos.length) - 1] };
        semillas.push(Object.assign(s, centroHex(s.col, s.fila, cfg, esquina)));
      }
    }
    for (const h of grilla.values()) {
      if (!semillas.length) { h.terreno = o.terrenos[U.azar(o.terrenos.length) - 1]; continue; }
      let mejor = null, md = Infinity;
      for (const s of semillas) {
        const d = distancia(s, h) * (0.75 + (0.5 * U.azar(1000)) / 1000);
        if (d < md) { md = d; mejor = s; }
      }
      h.terreno = mejor.terreno;
    }

    // Mar: una franja irregular pegada a un lado; la tierra que la toca pasa a ser costa.
    let nMar = 0;
    if (g.mar && o.mar && o.mar !== "no") {
      const lado = o.mar === "azar" ? ["arriba", "abajo", "izquierda", "derecha"][U.azar(4) - 1] : o.mar;
      const horizontal = lado === "arriba" || lado === "abajo";   // la costa recorre las columnas
      const largo = horizontal ? o.cols : o.filas, fondo = horizontal ? o.filas : o.cols;
      const base = Math.max(1, Math.round(fondo * o.tamMar)), minimo = Math.max(1, Math.ceil(base * 0.5)), maximo = Math.max(1, Math.ceil(base * 1.5));
      let prof = base;
      for (let i = 0; i < largo; i++) {
        prof = Math.min(Math.max(prof + U.azar(3) - 2, minimo), maximo);
        for (let j = 0; j < prof && j < fondo; j++) {
          const c = horizontal ? o.c0 + i : lado === "izquierda" ? o.c0 + j : o.c0 + o.cols - 1 - j;
          const f = horizontal ? (lado === "arriba" ? o.f0 + j : o.f0 + o.filas - 1 - j) : o.f0 + i;
          const h = grilla.get(c + "," + f);
          if (h) h.mar = true;
        }
      }
      for (const h of grilla.values()) if (!h.mar && g.mar.costa && vecinos(h).some((v) => v.mar)) h.terreno = g.mar.costa;
      nMar = Array.from(grilla.values()).filter((h) => h.mar && !h.existe).length;
    }

    // Ríos: nacen en el terreno que diga el paquete (montañas, colinas…) y bajan hacia el mar (o hacia un punto del borde);
    // si se topan con otro río, se le unen.
    const rios = [], riosAbiertos = [];
    if (g.rio && o.rios > 0 && o.nivel !== "terreno") {
      const todas = Array.from(grilla.values());
      const tierra = todas.filter((h) => !h.mar && !h.existe);
      const altos = tierra.filter((h) => (g.rio.nacimiento || []).includes(h.terreno));
      const fuentes = altos.length ? altos : tierra;
      const mares = todas.filter((h) => h.mar);
      const borde = todas.filter((h) => h.c === o.c0 || h.c === o.c0 + o.cols - 1 || h.f === o.f0 || h.f === o.f0 + o.filas - 1);
      const cuantos = Math.max(1, Math.round(o.cols * o.filas * o.rios));
      for (let i = 0; i < cuantos && fuentes.length; i++) {
        const origen = fuentes[U.azar(fuentes.length) - 1];
        if (origen.rio) continue;
        const meta = mares.length ? mares.reduce((m, h) => (distancia(h, origen) < distancia(m, origen) ? h : m)) : borde[U.azar(borde.length) - 1];
        const n = rios.length + 1, camino = [origen], visto = new Set([origen.k]);
        origen.rio = n;
        let actual = origen;
        for (let paso = 0; paso < 400 && actual !== meta; paso++) {
          const vec = vecinos(actual).filter((v) => !visto.has(v.k));
          if (!vec.length || vec.some((v) => v.mar || v.rio)) break;   // llegó al mar o se une a otro río
          vec.sort((a, b) => distancia(a, meta) - distancia(b, meta));
          const t = U.azar(10);
          const sig = vec[t <= 6 ? 0 : t <= 9 ? Math.min(1, vec.length - 1) : Math.min(2, vec.length - 1)];
          sig.rio = n; visto.add(sig.k); camino.push(sig); actual = sig;
        }
        if (camino.length < 2) { origen.rio = 0; continue; }   // un «río» de una casilla no sirve
        const rio = { n, camino, detalle: "" };
        // Sin mar, el río que llegó al borde queda «abierto»: cuando el mapa crezca por ahí, sigue en la misma dirección.
        if (!mares.length && actual === meta) {
          const d = Math.hypot(meta.x - origen.x, meta.y - origen.y) || 1;
          riosAbiertos.push({ n, punta: actual.c + "," + actual.f, dx: (meta.x - origen.x) / d, dy: (meta.y - origen.y) / d });
        }
        if (g.rio.procedimiento && o.nivel === "completo") rio.detalle = detalleDe(await App.motor.ejecutar(g.rio.procedimiento, { nivel: o.nivel }));
        rios.push(rio);
      }
    }

    // Las casillas.
    const lote = U.nuevoId(), nuevos = [];
    let notables = 0, conservadas = 0, mazmorras = 0;
    for (const h of grilla.values()) {
      if (h.existe) { conservadas++; continue; }
      const r = await nuevaCasilla(def, o, h, ancho, lote, rios, lista);
      if (r.notable) notables++;
      if (r.item) nuevos.push(r.item);
      if (r.dentro) { nuevos.push(...r.dentro); mazmorras += r.dentro.length; }
    }
    App.partida.agregarVarios(lista, nuevos);
    cfg.ultimoLote = { id: lote, tamAntes, generacionAntes };
    // Cómo se generó, para seguir igual cuando el mapa crece al moverte al borde.
    cfg.generacion = { nivel: o.nivel, regiones: o.regiones, frecuencia: o.frecuencia, estado: o.estado || "", terrenos: o.terrenos.slice(), mazmorras: o.mazmorras || 0,
      rios: o.rios || 0, riosAbiertos, proximoRio: rios.length + 1,
      area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] };
    if (typeof o.asentamientos === "number") cfg.generacion.asentamientos = o.asentamientos;
    App.partida.cambio();
    return { creadas: nuevos.length - mazmorras, notables, conservadas, mar: nMar, rios: rios.length, mazmorras };
  }

  // Una casilla del generador: `h` = { c, f, terreno, mar, rio }. Devuelve { item, notable } (item null si no se anota).
  async function nuevaCasilla(def, o, h, ancho, lote, rios, lista) {
    const g = def.mapa.generador;
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    const campos = { [def.mapa.campo]: codigoCasilla(h.c, h.f, ancho) };
    if (o.estado) campos[def.mapa.color_por] = o.estado;
    if (h.mar) {
      if (g.campo_principal) campos[g.campo_principal] = g.mar.tipo || "";
      if (terrenoMar(def)) campos[g.campo_terreno] = terrenoMar(def);
      return { item: o.nivel !== "notable" ? { nombre: g.mar.texto || T("app.mar"), notas: "", campos, extra: { generado: lote } } : null, notable: false };
    }
    campos[g.campo_terreno] = h.terreno;
    let titulo = textoTerreno(h.terreno), notas = "", notable = false, principal = h.terreno;
    if (o.nivel !== "terreno") {
      const r = await App.motor.ejecutar(g.procedimiento, { terreno: h.terreno, nivel: o.nivel });
      const res = r.resultado || {};
      notable = !!res.notable && (o.frecuencia >= 1 || U.azar(1000) / 1000 <= o.frecuencia);
      // Asentamientos con cantidad propia (`asentamiento.opciones` y una probabilidad elegida): los que da la tabla no
      // cuentan (la casilla queda como su terreno) y cada casilla de tierra tiene esa probabilidad de tener uno.
      const ga = g.asentamiento, propios = !!(ga && Array.isArray(ga.opciones) && typeof o.asentamientos === "number");
      if (notable && propios && rasgoPrincipal(g, res.titulo || "") === ga.tipo) notable = false;
      if (notable) {
        titulo = res.titulo || titulo;
        principal = rasgoPrincipal(g, titulo) || h.terreno;
        if (o.nivel === "completo") notas = detalleDe(r);
      }
      if (propios && o.asentamientos > 0 && (o.asentamientos >= 1 || U.azar(1000) / 1000 <= o.asentamientos)) {
        notable = true; titulo = ga.texto || T("app.asentamiento"); principal = ga.tipo; notas = "";
        if (o.nivel === "completo" && g.detalle) notas = detalleDe(await App.motor.ejecutar(g.detalle, { terreno: h.terreno, tipo: ga.tipo }));
      }
      const rio = h.rio ? (rios || []).find((x) => x.n === h.rio) : null;
      if (rio) {
        const nombreRio = (g.rio.texto || T("app.rio")) + " " + rio.n;
        if (notable) notas = (notas ? notas + " · " : "") + T("app.lo_cruza", { nombreRio });
        else { titulo = nombreRio; notable = true; principal = g.rio.tipo || principal; notas = rio.camino[0] === h ? rio.detalle : ""; }
      }
    }
    if (o.nivel === "notable" && !notable) return { item: null, notable: false };
    if (g.campo_principal) campos[g.campo_principal] = principal;
    campos[g.campo_terreno] = terrenoDelRasgo(def, campos) || h.terreno;
    if (g.asentamiento && principal === g.asentamiento.tipo) campos[g.asentamiento.campo_tamano] = tamanoAsentamiento(g, titulo + " " + notas);
    const item = { nombre: titulo, notas, campos, extra: { generado: lote } };
    // Mazmorras (`generador.mazmorras`): en las casillas que la soportan (`si`, con `el` = la casilla nueva), con la
    // probabilidad elegida, se corre `procedimiento` (devuelve { nombre, notas }) y queda anotada «dentro de» la casilla con los `campos` fijos que declara (ej. tipo = mazmorra).
    const gm = g.mazmorras, padre = campoPadre(lista);
    let dentro = null;
    if (gm && gm.procedimiento && padre && o.mazmorras > 0 && (o.mazmorras >= 1 || U.azar(1000) / 1000 <= o.mazmorras)) {
      let sirve = true;
      if (gm.si) { try { sirve = !!N.expresiones.evaluar(gm.si, { el: conCamposEfectivos(lista, { nombre: titulo, notas, campos }) }); } catch (e) { sirve = false; } }
      if (sirve) {
        const res = ((await App.motor.ejecutar(gm.procedimiento, { terreno: h.terreno })).resultado) || {};
        item.extra.id = U.nuevoId();
        const idMz = U.nuevoId();
        // Lo demás que devuelve el procedimiento, si es un campo de la lista (ej. el tipo de mazmorra), también se anota.
        const defL = App.contenido.estado.listas[lista], extra = {};
        for (const [k, v] of Object.entries(res)) if (k !== "nombre" && k !== "notas" && defL && defL.campos && defL.campos[k] && v !== null && v !== undefined && v !== "") extra[k] = v;
        dentro = [{ nombre: res.nombre || T("app.mazmorra"), notas: res.notas || "", campos: Object.assign({}, gm.campos || {}, extra, { [padre]: item.extra.id }), extra: { generado: lote, id: idMz } }];
        // Como en «Agregar mazmorra»: el plano ya tiene su primera zona (la entrada), atado a esta mazmorra.
        if (gm.entrada && N.mazmorra) await dibujarEntradaMazmorra(gm.entrada, res.nombre || T("app.mazmorra"), idMz, lote, h.terreno, extra);
      }
    }
    return { item, notable, dentro };
  }

  // Arma el plano de una mazmorra que acaba de generar el mapa: abre su mapa (atado a la mazmorra) y corre el procedimiento
  // de entrada del paquete (`generador.mazmorras.entrada`), que dibuja la primera zona. No cambia el plano que el jugador tenía abierto.
  // Si pasa en medio de una tirada (el mapa crece al entrar en una casilla), ese plano no es de la tirada: no sale en su mensaje.
  // `campos` (opcional): los campos que devolvió el procedimiento de la mazmorra (ej. su tipo); llegan como parte de `entrada`.
  async function dibujarEntradaMazmorra(proc, nombre, lugarId, lote, terreno, campos) {
    const MZ = N.mazmorra, datos = App.partida.datos, st = MZ.estado(datos), antes = { actual: st.actual, visto: st.visto };
    const marcaAntes = MZ.marca(datos);
    const mapa = MZ.nuevo(datos, nombre, lugarId);
    mapa.generado = lote;
    App.motor.mapaFijo = mapa;
    try { await App.motor.ejecutar(proc, Object.assign({}, campos || {}, { terreno })); }
    catch (e) { console.warn("No se pudo dibujar la entrada de la mazmorra:", e); }
    finally { App.motor.mapaFijo = null; st.actual = antes.actual; st.visto = antes.visto; MZ.absorber(App.marcaMapa, marcaAntes, datos); }
  }

  // El mapa crece (pedido del jugador: seguir explorando al llegar al límite): al moverte a una casilla cuyas vecinas
  // quedan fuera del mapa generado, se generan esas vecinas con la misma configuración. El terreno sigue al de las
  // casillas de al lado (3 de cada 4 veces) o sale al azar entre los terrenos elegidos; el mar, según `generador.mar.sigue`.
  // Devuelve cuántas se anotaron.
  async function extenderMapa(lista, k) {
    const def = App.contenido.estado.listas[lista], g = def.mapa.generador, cfg = configMapa(lista);
    if (!g || !cfg.tam) return 0;
    const { celdas } = celdasMapa(lista);
    const ids = ((def.campos[g.campo_terreno] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const terrenoDeCelda = (cel) => String(((cel.items[0] || {}).campos || {})[g.campo_terreno] || "");
    const esMar = (cel) => !!g.mar && String(((cel.items[0] || {}).campos || {})[g.campo_principal] || "") === (g.mar.tipo || "");
    // Mapas generados antes de que se guardara la configuración: terrenos los que ya hay; lo principal y pocos rasgos.
    // El mar no se cuenta: sale por su cuenta (copiando una vecina de mar), no como terreno de tierra al azar.
    // La costa tampoco: sale sola en la tierra pegada al mar, nunca como región ni copiada tierra adentro.
    const costa = g.mar && g.mar.costa ? g.mar.costa : null, deTierra = (t) => t !== terrenoMar(def) && t !== costa;
    const vistos = [...new Set([...celdas.values()].map(terrenoDeCelda).filter((t) => ids.includes(t) && deTierra(t)))];
    const o = Object.assign({ nivel: "principal", frecuencia: 0.25, estado: "", terrenos: vistos.length ? vistos : ids }, cfg.generacion || {});
    if (!o.terrenos || !o.terrenos.length) o.terrenos = ids;
    o.terrenos = o.terrenos.filter(deTierra);
    if (!o.terrenos.length) o.terrenos = ids.filter(deTierra);
    // Con «solo lo notable», lo que generó el generador (`area`) no se toca: ahí las casillas vacías son a propósito, y
    // afuera cada casilla se tira una sola vez (`extendidas`), aunque no haya salido nada.
    const gen = cfg.generacion = Object.assign({}, cfg.generacion);
    // Mazmorras y asentamientos: si el mapa no guardó cuántos (mapas viejos) o guardó un valor que el paquete ya no ofrece
    // (cambió sus opciones), se usa la opción por defecto del paquete, y queda guardada.
    for (const [clave, grupo] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
      const ops = (grupo && Array.isArray(grupo.opciones) && grupo.opciones) || [], def0 = ops.find((x) => x.defecto);
      if (def0 && !ops.some((x) => x.prob === o[clave])) o[clave] = gen[clave] = def0.prob;
      else if (!ops.length && typeof o[clave] !== "number" && clave === "mazmorras") o[clave] = 0;
    }
    if (!gen.area) gen.area = Object.assign({}, cfg.tam);
    const hechas = new Set(gen.extendidas || []);
    const t = cfg.tam, a = gen.area, dentro = (c, f) => c >= a.c0 && c < a.c0 + a.cols && f >= a.f0 && f < a.f0 + a.filas;
    const [c, f] = k.split(",").map(Number);
    // Salvo con «solo lo notable», el generador anota todas las casillas: una vacía es una que el jugador borró (ej. para
    // volver a explorarla), y se vuelve a generar como si fuera nueva, también dentro de `area`.
    const todoAnotado = o.nivel !== "notable";
    const faltan = vecinasHex(c, f, cfg).concat([[c, f]]).filter(([vc, vf]) => Math.abs(vc) <= 99 && Math.abs(vf) <= 99 && !celdas.has(vc + "," + vf) &&
      (todoAnotado || (!dentro(vc, vf) && !hechas.has(vc + "," + vf))));
    if (!faltan.length) return 0;
    let ancho = 2;
    for (const cel of celdas.values()) ancho = Math.max(ancho, cel.ancho);
    // Primero se agranda la grilla (también con «nada», que solo dibuja la grilla).
    let c0 = t.c0, f0 = t.f0, c1 = t.c0 + t.cols - 1, f1 = t.f0 + t.filas - 1;
    for (const [vc, vf] of faltan) { c0 = Math.min(c0, vc); f0 = Math.min(f0, vf); c1 = Math.max(c1, vc); f1 = Math.max(f1, vf); }
    cfg.tam = { c0, f0, cols: c1 - c0 + 1, filas: f1 - f0 + 1 };
    if (o.nivel === "nada") { App.partida.cambio(); return 0; }
    const lote = U.nuevoId(), nuevos = [];
    // Regiones: cuanto más grandes las elegidas, más seguido una casilla nueva copia el terreno de una de al lado.
    const pCopia = { chicas: 2 / 3, medianas: 0.8, grandes: 0.9, mezcladas: 0 }[o.regiones];
    const copiar = () => U.azar(1000) / 1000 <= (pCopia === undefined ? 0.75 : pCopia);
    const nuevas = new Map();
    for (const [vc, vf] of faltan) {
      hechas.add(vc + "," + vf);
      const lado = vecinasHex(vc, vf, cfg).map(([a, b]) => celdas.get(a + "," + b)).filter(Boolean);
      // Mar: con `generador.mar.sigue` (ej. 0.9), una casilla con todas sus vecinas de mar sigue siendo mar con esa chance;
      // con algunas, en proporción (la mitad de vecinas de mar, la mitad de chance). Sin `sigue`, copia una vecina de mar
      // y la mitad de las veces aparece costa.
      const sigue = g.mar && typeof g.mar.sigue === "number" ? g.mar.sigue : null, nMar = lado.filter(esMar).length;
      let mar = false;
      if (sigue !== null) mar = nMar > 0 && U.azar(1000) / 1000 <= sigue * nMar / lado.length;
      else if (g.mar && lado.length && copiar()) mar = esMar(lado[U.azar(lado.length) - 1]) && (!costa || U.azar(2) === 1);
      // El terreno copia el de una vecina de tierra (nunca la costa: esa depende de tener el mar al lado) o sale al azar.
      const fuentes = lado.filter((cel) => !esMar(cel) && ids.includes(terrenoDeCelda(cel)) && deTierra(terrenoDeCelda(cel)));
      const copia = fuentes.length && copiar() ? fuentes[U.azar(fuentes.length) - 1] : null;
      const h = { k: vc + "," + vf, c: vc, f: vf, mar, rio: 0, terreno: copia ? terrenoDeCelda(copia) : o.terrenos[U.azar(o.terrenos.length) - 1] };
      Object.assign(h, centroHex(vc, vf, cfg));
      nuevas.set(h.k, h);
    }
    // La tierra pegada al mar (el que ya estaba o el que acaba de salir) es costa.
    if (costa) {
      for (const h of nuevas.values()) {
        if (h.mar) continue;
        const alMar = vecinasHex(h.c, h.f, cfg).some(([a, b]) => { const kv = a + "," + b, n = nuevas.get(kv); return n ? n.mar : celdas.has(kv) && esMar(celdas.get(kv)); });
        if (alMar) h.terreno = costa;
      }
    }
    const rios = g.rio && o.nivel !== "terreno" ? await extenderRios(lista, def, o, gen, cfg, celdas, nuevas, esMar) : [];
    for (const h of nuevas.values()) {
      const r = await nuevaCasilla(def, o, h, ancho, lote, rios, lista);
      if (r.item) nuevos.push(r.item);
      if (r.dentro) nuevos.push(...r.dentro);
    }
    gen.extendidas = [...hechas];
    if (nuevos.length) App.partida.agregarVarios(lista, nuevos);
    else App.partida.cambio();
    return nuevos.length;
  }

  // Ríos cuando el mapa crece. Los abiertos (`generacion.riosAbiertos`: { n, punta, dx, dy }) avanzan por las casillas
  // nuevas (`nuevas`: clave → { k, c, f, x, y, terreno, mar, rio }) siguiendo su dirección; en las de terreno alto pueden
  // nacer ríos nuevos con la frecuencia elegida (`generacion.rios`, por casilla), que van hacia el mar conocido más cercano
  // o, si no hay, alejándose del centro del mapa. Un río termina al tocar el mar o al unirse a otro; si no tiene casillas
  // nuevas hacia adelante, queda abierto para la próxima vez. Marca `h.rio` y devuelve los ríos para `nuevaCasilla`.
  async function extenderRios(lista, def, o, gen, cfg, celdas, nuevas, esMar) {
    const g = def.mapa.generador;
    const abiertos = (gen.riosAbiertos || []).map((r) => Object.assign({}, r));
    const usados = new Map();
    const usar = (n, origen, detalle) => { if (!usados.has(n)) usados.set(n, { n, camino: [origen || null], detalle: detalle || "" }); };
    const esAgua = (key) => { const h = nuevas.get(key); if (h) return h.mar; const cel = celdas.get(key); return !!(cel && esMar(cel)); };
    const avanzar = (rio) => {
      for (let paso = 0; paso < 200 && !rio.fin; paso++) {
        const [pc, pf] = rio.punta.split(",").map(Number);
        const vec = vecinasHex(pc, pf, cfg).map(([a, b]) => a + "," + b);
        if (vec.some(esAgua)) { rio.fin = true; return; }   // llegó al mar
        const p = centroHex(pc, pf, cfg), avance = (h) => (h.x - p.x) * rio.dx + (h.y - p.y) * rio.dy;
        const adelante = vec.map((key) => nuevas.get(key)).filter((h) => h && avance(h) > 0);
        if (adelante.some((h) => h.rio && h.rio !== rio.n)) { rio.fin = true; return; }   // se une a otro río
        const libres = adelante.filter((h) => !h.rio).sort((a, b) => avance(b) - avance(a));
        if (!libres.length) return;   // sigue abierto: crece cuando explores por ahí
        const t = U.azar(10);
        const sig = libres[t <= 6 ? 0 : t <= 9 ? Math.min(1, libres.length - 1) : Math.min(2, libres.length - 1)];
        sig.rio = rio.n; rio.punta = sig.k; usar(rio.n);
      }
    };
    for (const rio of abiertos) avanzar(rio);
    if (o.rios > 0) {
      const nac = g.rio.nacimiento || [];
      const altos = (o.terrenos || []).filter((t) => nac.includes(t)).length;
      // La frecuencia es por casilla del mapa; como solo nacen en terreno alto, en esas casillas es proporcionalmente mayor.
      const p = Math.min(1, o.rios / (altos ? altos / o.terrenos.length : 1));
      const mares = [...celdas.keys()].filter((key) => esMar(celdas.get(key))).map((key) => { const [a, b] = key.split(",").map(Number); return centroHex(a, b, cfg); })
        .concat([...nuevas.values()].filter((h) => h.mar));
      const a = gen.area || cfg.tam, e1 = centroHex(a.c0, a.f0, cfg), e2 = centroHex(a.c0 + a.cols - 1, a.f0 + a.filas - 1, cfg);
      const centro = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 };
      let prox = gen.proximoRio;
      if (!prox) {   // mapas viejos: el siguiente número después de los ríos que ya tienen nombre
        const re = new RegExp("^" + (g.rio.texto || T("app.rio")).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " (\\d+)$");
        prox = 1 + App.partida.lista(lista).reduce((m, x) => { const r = re.exec(x.nombre || ""); return r ? Math.max(m, Number(r[1])) : m; }, 0);
      }
      for (const h of nuevas.values()) {
        if (h.mar || h.rio || (altos && !nac.includes(h.terreno)) || U.azar(1000) / 1000 > p) continue;
        const mar = mares.length ? mares.reduce((m, x) => (Math.hypot(x.x - h.x, x.y - h.y) < Math.hypot(m.x - h.x, m.y - h.y) ? x : m)) : null;
        let dx = mar ? mar.x - h.x : h.x - centro.x, dy = mar ? mar.y - h.y : h.y - centro.y;
        if (!dx && !dy) { const ang = (U.azar(360) * Math.PI) / 180; dx = Math.cos(ang); dy = Math.sin(ang); }
        const d = Math.hypot(dx, dy), n = prox++;
        h.rio = n;
        usar(n, h, g.rio.procedimiento && o.nivel === "completo" ? detalleDe(await App.motor.ejecutar(g.rio.procedimiento, { nivel: o.nivel })) : "");
        const rio = { n, punta: h.k, dx: dx / d, dy: dy / d };
        abiertos.push(rio);
        avanzar(rio);
      }
      gen.proximoRio = prox;
    }
    gen.riosAbiertos = abiertos.filter((r) => !r.fin).map(({ n, punta, dx, dy }) => ({ n, punta, dx, dy }));
    return [...usados.values()];
  }

  // Te ubica en una casilla del mapa (📍): el mapa crece si llegaste al borde, la casilla queda conocida y sus vecinas
  // reveladas (según `mapa.descubrir`), y lo que hay en ella pasa a ser dónde estás y «el último mencionado».
  // `k` = "columna,fila". Devuelve cuántas casillas nuevas se generaron.
  async function moverseA(lista, k) {
    const def = App.contenido.estado.listas[lista];
    const nuevas = await extenderMapa(lista, k);
    const cfg = configMapa(lista);   // después de extender: configMapa arma el objeto de nuevo en cada llamada
    cfg.aqui = k;
    const { celdas } = celdasMapa(lista), celda = celdas.get(k);
    const desc = def.mapa.descubrir;
    if (desc) {
      subirVisto(cfg, k, desc.al_llegar || "todo");
      const [mc, mf] = k.split(",").map(Number);
      if (desc.vecinas) for (const [vc, vf] of vecinasHex(mc, mf, cfg)) if (celdas.has(vc + "," + vf)) subirVisto(cfg, vc + "," + vf, desc.vecinas);
    }
    cfg.aquiId = celda ? celda.items[0].id : null;
    if (celda) {
      // El lugar de llegada pasa a ser «el último mencionado» (así «Exploro» usa su terreno) y, si el paquete lo pide, queda al menos como visitado.
      // Si otra casilla se llama igual (ej. varias «Asentamiento» sin nombre), se menciona por su código para no confundirlas.
      App.partida.mencionar(lista, App.partida.nombreUnico(lista, celda.items[0]), celda.items[0].id);
      const ck = def.mapa.color_por, llegar = def.mapa.al_llegar, vs = ((def.campos[ck] || {}).valores || []).map((v) => v.id);
      for (const it of celda.items) {
        if (ck && llegar && vs.indexOf(String((it.campos || {})[ck] || "")) < vs.indexOf(llegar)) it.campos = Object.assign({}, it.campos, { [ck]: llegar });
      }
    }
    App.partida.cambio();
    return nuevas;
  }

  // Cambiar a mano el terreno o el rasgo principal de una casilla (ficha o panel). Mientras la casilla sea solo terreno,
  // los dos van juntos y el nombre los sigue si era el de por defecto («Pantano», «Ártico»…):
  //  · rasgo cambiado: si el rasgo nuevo es un terreno, el terreno pasa a ese; el nombre, al del rasgo nuevo.
  //  · terreno cambiado: si el rasgo era ese terreno (o no había), el rasgo pasa al nuevo; el nombre, al del terreno nuevo.
  // Una casilla con otro rasgo (un río que la cruza) conserva su terreno. Si se cambiaron los dos a la vez, mandan los dos.
  // Devuelve { nombre, campos }.
  function seguirTerreno(lista, el, antes, campos, nombre) {
    const def = App.contenido.estado.listas[lista], g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal || !el) return { nombre, campos };
    const ct = g.campo_terreno, cp = g.campo_principal;
    const t0 = String(antes[ct] || ""), t1 = String(campos[ct] || ""), p0 = String(antes[cp] || ""), p1 = String(campos[cp] || "");
    const valores = (k) => ((def.campos[k] || {}).valores || []);
    const texto = (k, id) => (valores(k).find((v) => v.id === id) || { texto: id }).texto;
    const esTerreno = (id) => !!id && valores(ct).some((v) => v.id === id);
    const nombrePorDefecto = [t0 && texto(ct, t0), p0 && texto(cp, p0)].filter(Boolean).map((x) => U.normalizar(x)).includes(U.normalizar(nombre));
    campos = Object.assign({}, campos);
    if (p1 !== p0 && p1) {
      if (t1 === t0 && esTerreno(p1)) campos[ct] = p1;
      if (nombrePorDefecto) nombre = texto(cp, p1);
    } else if (t1 !== t0 && t1) {
      if (!p0 || p0 === t0) campos[cp] = t1;
      if (nombrePorDefecto && (!p0 || p0 === t0)) nombre = texto(ct, t1);
    }
    return { nombre, campos };
  }

  // El paso «ubicar» de un procedimiento (ej. «Entrar en la casilla #0304»): te mueve a la casilla de ese elemento.
  // Un elemento sin código (una posada) te ubica en la casilla donde está («dentro de»).
  async function ubicarDesdeMotor(lista, el) {
    const def = App.contenido.estado.listas[lista];
    if (!def || !def.mapa) return;
    const padre = campoPadre(lista);
    let x = el;
    const vistos = new Set();
    while (x && !vistos.has(x.id)) {
      const cod = leerCodigo((x.campos || {})[def.mapa.campo]);
      if (cod) {
        const k = cod.col + "," + cod.fila;
        if (configMapa(lista).aqui !== k) await moverseA(lista, k);
        return;
      }
      vistos.add(x.id);
      const id = padre ? (x.campos || {})[padre] : null;
      x = id ? App.partida.lista(lista).find((e) => e.id === id) : null;
    }
  }

  // Tamaño de un asentamiento a partir de su descripción (patrones `asentamiento.tamanos` del paquete; si no encaja, el `defecto`).
  function tamanoAsentamiento(g, texto) {
    const a = g.asentamiento;
    if (!a) return null;
    const n = U.normalizar(texto);
    for (const t of a.tamanos || []) {
      try { if (new RegExp(t.patron).test(n)) return t.tamano; } catch (e) { /* patrón mal escrito: se ignora */ }
    }
    return a.defecto || null;
  }

  // Las seis casillas vecinas de (c, f) según cómo está dibujado el mapa.
  function vecinasHex(c, f, cfg) {
    const baja = (n) => bajaHex(n, cfg);
    if (cfg.orientacion === "punta") {
      const lados = baja(f) ? [[c, f - 1], [c + 1, f - 1], [c, f + 1], [c + 1, f + 1]] : [[c - 1, f - 1], [c, f - 1], [c - 1, f + 1], [c, f + 1]];
      return lados.concat([[c - 1, f], [c + 1, f]]);
    }
    const lados = baja(c) ? [[c - 1, f], [c - 1, f + 1], [c + 1, f], [c + 1, f + 1]] : [[c - 1, f - 1], [c - 1, f], [c + 1, f - 1], [c + 1, f]];
    return lados.concat([[c, f - 1], [c, f + 1]]);
  }

  // «Completar esta casilla»: en una casilla vacía tira su rasgo; en una con terreno corriente, también; en una que ya tiene un
  // rasgo (asentamiento, río…) tira el detalle de ese rasgo. Los asentamientos quedan con su tamaño. Devuelve un mensaje.
  async function completarCasilla(lista, k, itemId, terrenoElegido) {
    const def = App.contenido.estado.listas[lista], g = def.mapa.generador;
    const celda = celdasMapa(lista).celdas.get(k);
    const it = celda ? celda.items.find((x) => x.id === itemId) || celda.items[0] : null;
    const campos = Object.assign({}, it ? it.campos : {});
    const terreno = terrenoElegido || campos[g.campo_terreno];
    if (!terreno) return T("app.elegi_primero_el_terreno_de_la");
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    campos[g.campo_terreno] = terreno;
    let principal = (g.campo_principal && campos[g.campo_principal]) || terreno;
    let titulo = it ? it.nombre : textoTerreno(terreno), notas = it ? it.notas || "" : "", msg = "";
    if (principal === terreno && terreno === terrenoMar(def)) {
      // Mar: como en el generador, no se tira rasgo (la tabla de rasgos es de tierra); queda anotada como mar.
      if (!it) titulo = g.mar.texto || titulo;
      msg = T("app.en_el_mar_no_se_tira", { textoTerreno: textoTerreno(terreno).toLowerCase() });
    } else if (principal === terreno) {
      const r = await App.motor.ejecutar(g.procedimiento, { terreno, nivel: "completo" });
      const res = r.resultado || {};
      if (res.notable) {
        titulo = res.titulo || titulo;
        principal = rasgoPrincipal(g, titulo) || terreno;
        notas = [notas, detalleDe(r)].filter(Boolean).join(" · ");
        msg = T("app.salio", { titulo });
      } else msg = T("app.no_salio_nada_notable_en_esta", { textoTerreno: textoTerreno(terreno).toLowerCase() });
    } else if (g.detalle) {
      const d = detalleDe(await App.motor.ejecutar(g.detalle, { terreno, tipo: principal }));
      if (d) { notas = [notas, d].filter(Boolean).join(" · "); msg = T("app.se_tiro_el_detalle_de", { titulo }); }
      else msg = T("app.no_tiene_tablas_de_detalle", { titulo });
    }
    if (g.campo_principal) campos[g.campo_principal] = principal;
    campos[g.campo_terreno] = terrenoDelRasgo(def, campos) || terreno;
    const a = g.asentamiento;
    if (a && principal === a.tipo && (!campos[a.campo_tamano] || campos[a.campo_tamano] === a.defecto)) campos[a.campo_tamano] = tamanoAsentamiento(g, titulo + " " + notas);
    if (it) App.partida.editar(lista, it.id, { nombre: titulo, notas, campos });
    else {
      const [c, f] = k.split(",").map(Number), ancho = Number(($(".dlg-mapa") || { dataset: {} }).dataset.ancho) || 2;
      campos[def.mapa.campo] = codigoCasilla(c, f, ancho);
      App.partida.agregar(lista, { nombre: titulo, notas, campos });
    }
    if (a && principal === a.tipo && campos[a.campo_tamano]) msg += " " + T("app.tamano_4", { x: (((def.campos[a.campo_tamano] || {}).valores || []).find((v) => v.id === campos[a.campo_tamano]) || { texto: campos[a.campo_tamano] }).texto.toLowerCase() });
    return msg;
  }

  // A qué clase de rasgo corresponde un título (según los patrones `rasgos` del paquete; el primero que encaje).
  function rasgoPrincipal(g, titulo) {
    const n = U.normalizar(titulo);
    for (const r of g.rasgos || []) {
      try { if (new RegExp(r.patron).test(n)) return r.tipo; } catch (e) { /* patrón mal escrito: se ignora */ }
    }
    return null;
  }

  // Un solo terreno por casilla: si el rasgo principal es también uno de los terrenos (un pantano, unas colinas…), ese pasa a
  // ser el terreno de la casilla. Devuelve ese terreno, o null si el rasgo no es un terreno (un río, un asentamiento…).
  function terrenoDelRasgo(def, campos) {
    const g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal) return null;
    const p = (campos || {})[g.campo_principal];
    return p && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === p) ? p : null;
  }

  // El terreno de las casillas de mar del generador: el `tipo` de `generador.mar`, si el paquete también lo tiene como
  // valor del terreno (entonces el mar cuenta como terreno: tiempo de viaje, exploración…). Si no, null (sin terreno).
  function terrenoMar(def) {
    const g = def && def.mapa && def.mapa.generador, t = g && g.mar && g.mar.tipo;
    return t && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === t) ? t : null;
  }

  // Partidas anteriores a esa regla: el generador titulaba la casilla con el rasgo («Pantano») pero le dejaba el terreno de
  // fondo («Pradera»). Al abrir la partida se corrigen esas casillas (solo las generadas cuyo título es ese rasgo).
  function alinearTerrenosMapa() {
    let n = 0;
    for (const [lista, def] of Object.entries(App.contenido.estado.listas || {})) {
      const g = def.mapa && def.mapa.generador;
      if (!g || !g.campo_terreno || !App.partida.datos.listas[lista]) continue;
      n += reclasificarRasgosMapa(lista, def, g);
      n += quitarCostaTierraAdentro(lista, def, g);
      for (const it of App.partida.lista(lista)) {
        const t = it.generado && terrenoDelRasgo(def, it.campos);
        if (t && it.campos[g.campo_terreno] !== t && rasgoPrincipal(g, it.nombre) === t) { it.campos[g.campo_terreno] = t; n++; }
        // Casillas sin terreno cuyo rasgo sí es un terreno (ej. las de mar, de antes de que el mar fuera un terreno):
        // toman ese terreno.
        const tv = !String((it.campos || {})[g.campo_terreno] || "") && terrenoDelRasgo(def, it.campos);
        if (tv) { it.campos[g.campo_terreno] = tv; n++; }
      }
    }
    if (n) App.partida.guardar();
    return n;
  }

  // Cuando el paquete cambia sus patrones `rasgos` (ej. «Bosquecillo» antes se guardaba como el terreno Bosque y ahora es un
  // rasgo propio), las casillas generadas con el patrón viejo se reclasifican una sola vez por versión de los patrones
  // (la firma queda en el mapa de la partida, así un cambio hecho a mano después no se vuelve a pisar). Solo se tocan las
  // casillas generadas que eran «solo terreno» (rasgo = terreno) y cuyo título ahora da otro rasgo. Si el rasgo nuevo no es
  // un terreno, el terreno de fondo se perdió con la regla vieja: queda el que estaba si alguna vecina lo comparte; si no,
  // pasa al que más se repite entre las 6 vecinas (si ninguna tiene, queda el que estaba). Devuelve cuántas casillas cambió.
  function reclasificarRasgosMapa(lista, def, g) {
    const cfg = configMapa(lista), firma = JSON.stringify(g.rasgos || []);
    if (cfg.firma_rasgos === firma || !g.campo_principal) { cfg.firma_rasgos = firma; return 0; }
    const ct = g.campo_terreno, cp = g.campo_principal;
    const terrenos = ((def.campos[ct] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const { celdas } = celdasMapa(lista);
    const cambiar = [];
    for (const [k, cel] of celdas) {
      for (const it of cel.items) {
        const c = it.campos || {}, p = String(c[cp] || ""), nuevo = it.generado ? rasgoPrincipal(g, it.nombre) : null;
        if (nuevo && nuevo !== p && terrenos.includes(p) && c[ct] === p) cambiar.push({ k, cel, it, nuevo });
      }
    }
    const dudosas = new Set(cambiar.map((x) => x.k));
    for (const { cel, it, nuevo } of cambiar) {
      const campos = Object.assign({}, it.campos, { [cp]: nuevo });
      if (terrenos.includes(nuevo)) campos[ct] = nuevo;
      else {
        const cuenta = {};
        for (const [c, f] of vecinasHex(cel.col, cel.fila, cfg)) {
          const kv = c + "," + f, vec = celdas.get(kv);
          if (!vec || dudosas.has(kv)) continue;
          const t = String(((vec.items[0] || {}).campos || {})[ct] || "");
          if (terrenos.includes(t) && t !== terrenoMar(def)) cuenta[t] = (cuenta[t] || 0) + 1;   // el mar no es fondo de tierra
        }
        // Si alguna vecina comparte el terreno que tiene, se queda (un claro sigue en el bosque aunque esté en el borde).
        const max = Math.max(0, ...Object.values(cuenta));
        if (max && !cuenta[campos[ct]]) campos[ct] = Object.keys(cuenta).find((t) => cuenta[t] === max);
      }
      it.campos = campos;
    }
    cfg.firma_rasgos = firma;
    return cambiar.length;
  }

  // Antes la costa se podía elegir como terreno de tierra: formaba regiones y, al crecer el mapa, se copiaba tierra adentro.
  // Una sola vez por mapa (`cfg.costa_revisada`), las casillas generadas de costa sin mar al lado que el jugador todavía no
  // pisó (las que pisó ya las jugó así) pasan al terreno que más se repite entre sus vecinas de tierra (sin contar la costa);
  // las que solo tienen costa alrededor, en otra vuelta, cuando sus vecinas ya cambiaron; si no queda ninguna, uno al azar
  // de los terrenos del generador. Si la casilla era «solo terreno», cambia también su título. En la misma revisión, el mapa
  // toma las cantidades por defecto de asentamientos y mazmorras del paquete para cuando crezca. Devuelve cuántas casillas cambió.
  function quitarCostaTierraAdentro(lista, def, g) {
    const cfg = configMapa(lista), costa = g.mar && g.mar.costa;
    if (cfg.costa_revisada) return 0;
    cfg.costa_revisada = true;
    App.partida.guardar();   // la marca queda guardada aunque no cambie nada (así no se pisa una costa puesta a mano después)
    if (!costa || !g.campo_terreno) return 0;
    const ct = g.campo_terreno, cp = g.campo_principal, mar = terrenoMar(def);
    const valores = (def.campos[ct] || {}).valores || [], ids = valores.map((v) => v.id).filter(Boolean);
    const texto = (id) => (valores.find((v) => v.id === id) || { texto: id }).texto;
    const { celdas } = celdasMapa(lista);
    const terr = (cel) => String(((cel.items[0] || {}).campos || {})[ct] || "");
    const esMar = (cel) => { const c = (cel.items[0] || {}).campos || {}; return (!!mar && c[ct] === mar) || (!!cp && !!g.mar.tipo && c[cp] === g.mar.tipo); };
    const pisada = (k) => cfg.aqui === k || String((cfg.conocidas || {})[k] || "") === "todo";
    let pendientes = [...celdas].filter(([k, cel]) => {
      const it = cel.items[0];
      if (!it || !it.generado || terr(cel) !== costa || pisada(k)) return false;
      return !vecinasHex(cel.col, cel.fila, cfg).some(([c, f]) => { const v = celdas.get(c + "," + f); return v && esMar(v); });
    });
    const nuevo = new Map();
    const cambiar = (k, cel, t) => {
      const it = cel.items[0], campos = Object.assign({}, it.campos, { [ct]: t });
      if (cp && campos[cp] === costa) { campos[cp] = t; if (it.nombre === texto(costa)) it.nombre = texto(t); }
      it.campos = campos;
      nuevo.set(k, t);
    };
    const deTierra = (t) => ids.includes(t) && t !== costa && t !== mar;
    while (pendientes.length) {
      const resto = [];
      for (const [k, cel] of pendientes) {
        const cuenta = {};
        for (const [c, f] of vecinasHex(cel.col, cel.fila, cfg)) {
          const kv = c + "," + f, v = celdas.get(kv), t = nuevo.get(kv) || (v ? terr(v) : "");
          if (deTierra(t)) cuenta[t] = (cuenta[t] || 0) + 1;
        }
        const max = Math.max(0, ...Object.values(cuenta));
        if (max) cambiar(k, cel, Object.keys(cuenta).find((t) => cuenta[t] === max));
        else resto.push([k, cel]);
      }
      if (resto.length === pendientes.length) {   // ninguna vecina de tierra: al azar entre los terrenos del generador
        const opciones = ((cfg.generacion || {}).terrenos || []).filter(deTierra);
        const lista0 = opciones.length ? opciones : ids.filter(deTierra);
        for (const [k, cel] of resto) if (lista0.length) cambiar(k, cel, lista0[U.azar(lista0.length) - 1]);
        break;
      }
      pendientes = resto;
    }
    if (cfg.generacion) {
      // El generador ya no la elige como región: se saca de los terrenos guardados.
      if (Array.isArray(cfg.generacion.terrenos) && cfg.generacion.terrenos.some((t) => t !== costa))
        cfg.generacion.terrenos = cfg.generacion.terrenos.filter((t) => t !== costa);
      // En la misma revisión (pedido del jugador: asentamientos y mazmorras igual de seguido), el mapa que ya crecía toma
      // las cantidades por defecto del paquete para lo que genere de acá en adelante.
      for (const [clave, grupo] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
        const d0 = ((grupo && grupo.opciones) || []).find((x) => x.defecto);
        if (d0 && cfg.generacion.nivel !== "nada") cfg.generacion[clave] = d0.prob;
      }
    }
    return nuevo.size;
  }

  // Lo que dejó un procedimiento del generador: su `detalle` y lo que salió de las tablas encadenadas (lo que va después de la flecha).
  function detalleDe(r) {
    const res = r.resultado || {};
    return [res.detalle].concat(r.lineas.map((l) => String(l.texto).split(" → ").pop())).filter(Boolean).join(" · ");
  }

  // Qué botones de la casilla van en naranja. Si el paquete pone `principal` (true o una condición) en alguna acción,
  // manda eso (pueden ser varias o ninguna); si no lo pone en ninguna, la primera (como antes). `secundaria` nunca.
  function destacadasCasilla(acciones, ctx) {
    if (acciones.some((a) => a.principal !== undefined)) return acciones.map((a) => esPrincipal(a, ctx));
    return acciones.map((a, n) => n === 0 && !a.secundaria);
  }

  function pintarInfoHex(lista, k, ancho) {
    const def = App.contenido.estado.listas[lista], cfg = configMapa(lista), cont = $(".dlg-mapa");
    const { celdas } = celdasMapa(lista);
    const celda = celdas.get(k);
    const [c, f] = k.split(",").map(Number);
    const cod = codigoCasilla(c, f, ancho);
    const niebla = hayNieblaMapa(def, cfg);
    cont.dataset.sel = k;
    if (App.lat.mapas && App.lat.mapas[lista]) App.lat.mapas[lista].sel = k;   // para volver con «Atrás» a la misma casilla
    for (const g of document.querySelectorAll(".dlg-mapa .hx")) g.classList.toggle("sel", g.dataset.hx === k);
    const aqui = cont.dataset.aqui === k;
    const botonAqui = aqui ? '<span class="mapa-aqui">' + T("app.estas_aca_3") + "</span>" : '<button type="button" data-moverme="' + k + '" title="' + T("app.poner_tu_ubicacion_en_esta_casilla") + '">' + T("app.moverme_aca") + "</button>";
    const cc = def.campos && def.campos[def.mapa.color_por];
    // «Tirar esta casilla» (casilla vacía): se elige el terreno (por defecto el que más se repite entre sus vecinas).
    const gen = def.mapa.generador;
    const valsTerreno = gen ? ((def.campos[gen.campo_terreno] || {}).valores || []).filter((v) => v.id !== "") : [];
    const selTerreno = () => {
      const cuenta = {};
      for (const [vc, vf] of vecinasHex(c, f, cfg)) { const v = celdas.get(vc + "," + vf); const t = v && (v.items[0].campos || {})[gen.campo_terreno]; if (t) cuenta[t] = (cuenta[t] || 0) + 1; }
      const mejor = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || (valsTerreno[0] && valsTerreno[0].id);
      return mejor;
    };
    let h = "";
    const terrenoVecinas = !celda && gen && valsTerreno.length ? selTerreno() : "";
    // Todos los botones de la casilla van en una sola fila: las acciones del paquete primero (las recomendadas, en naranja).
    const fila = (botones) => '<p class="mapa-acciones">' + botones.filter(Boolean).join(" ") + "</p>";
    if (!celda) {
      h = '<h3>' + T("app.sin_anotar_2", { cod: esc(cod) }) + "</h3>";
      const otros = [gen && valsTerreno.length ? '<button type="button" data-completar="' + k + '" data-terreno="' + esc(terrenoVecinas) + '" title="' + T("app.tira_el_rasgo_de_esta_casilla") + '">' + T("app.tirar_esta_casilla") + "</button>" : "", botonAqui];
      // Acciones del paquete que valen en cualquier casilla (ej. «Entrar en la casilla»): se ven igual que en una casilla anotada,
      // pero antes se tira y anota la casilla (con el terreno elegido) y después se corre la acción.
      // Las condiciones se evalúan como si la casilla ya existiera (con su código y el terreno de las vecinas, y lo demás por defecto).
      const ctxVacia = gen && valsTerreno.length ? { el: conCamposEfectivos(lista, { campos: { [def.mapa.campo]: cod, [gen.campo_terreno]: terrenoVecinas } }), aqui, conocida: true, mazmorra: "" } : null;
      let accionesVacia = ctxVacia ? (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i]).filter(([a]) => a.donde === "todas" && (!a.si || (() => {
          try { return !!N.expresiones.evaluar(a.si, ctxVacia); } catch (e) { return false; }
        })())) : [];
      // Solo van las que el paquete marca con `sin_anotar: true`; si ninguna lo marca, solo la primera (la principal).
      if (accionesVacia.some(([a]) => a.sin_anotar)) accionesVacia = accionesVacia.filter(([a]) => a.sin_anotar);
      else accionesVacia = accionesVacia.slice(0, 1);
      const nota = " " + T("app.en_una_casilla_sin_anotar_antes");
      const naranjaVacia = destacadasCasilla(accionesVacia.map(([a]) => a), ctxVacia);
      h += fila(accionesVacia.map(([a, i], n) => '<button type="button"' + (naranjaVacia[n] ? ' class="primario"' : "") + ' data-completar-accion="' + i + '" data-terreno="' + esc(terrenoVecinas) + '"' + atributoTitulo((a.descripcion || "") + nota) + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(otros));
      if (accionesVacia.length) h += queHaceCadaUno([{ texto: T("app.tirar_esta_casilla"), descripcion: T("app.tira_lo_que_hay_en_la") }]
          .concat(accionesVacia.map(([a]) => Object.assign({}, a, { descripcion: (a.descripcion || "") + nota }))));
    } else {
      // Con `descubrir`, lo que se sabe es de la casilla (no de cada lugar) y se cambia acá mismo.
      const visto = niebla ? nivelVisto(def, cfg, k, celda.items[0]) : "todo";
      const selVisto = def.mapa.descubrir && niebla && !aqui ? '<label class="mapa-saber">' + T("app.lo_que_sabes") + ' <select data-mapa-visto="' + k + '">' +
        [["", T("app.nada_sin_conocer")], ["terreno", T("app.solo_el_terreno")], ["todo", T("app.todo")]].map(([id, t]) => '<option value="' + id + '"' + (id === visto ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label> " : "";
      // Lo que va al final de la fila de botones (después de las acciones del paquete).
      let extras = [];
      const varios = celda.items.length > 1;
      for (const it of celda.items) {
        const actual = String((it.campos || {})[def.mapa.color_por] || "");
        const selector = def.mapa.descubrir ? selVisto : cc ? '<label class="mapa-saber">' + esc(cc.texto || T("app.lo_que_se")) + ' <select data-mapa-saber="' + esc(it.id) + '">' +
          (cc.valores || []).map((v) => '<option value="' + esc(v.id) + '"' + (v.id === actual ? " selected" : "") + ">" + esc(v.id === "" ? T("app.nada_sin_conocer") : v.texto) + "</option>").join("") + "</select></label>" : "";
        if (visto === "") {
          h += "<h3>" + T("app.sin_conocer_3", { cod: esc(cod) }) + "</h3><p class=\"vacio\">" + T("app.todavia_no_sabes_nada_de_esta") + "</p>";
          extras = [selector, botonAqui];
          break;
        }
        if (visto === "terreno") {
          h += "<h3>" + esc(cod) + " · " + esc(terrenoDe(def, it).texto) + "</h3><p class=\"vacio\">" + T("app.solo_conoces_su_terreno_lo_que") + "</p>";
          extras = [selector, botonAqui];
          break;
        }
        const estado = cc && (cc.valores || []).find((v) => v.id === actual);
        const dentro = Array.from(conDescendientes(lista, it.id)).filter((id) => id !== it.id).map((id) => App.partida.lista(lista).find((x) => x.id === id)).filter(Boolean);
        const abrir = '<button type="button" data-editar="' + esc(lista) + '" data-id="' + esc(it.id) + '">' + T("app.abrir_ficha") + "</button>";
        // Título, «Dentro: …» y (si hay varios lugares en la casilla) su «Abrir ficha», en la misma línea.
        h += '<div class="mapa-info-cab"><h3>' + esc(nombreVisible(lista, it)) + (estado && estado.id ? " <small>· " + esc(estado.texto) + "</small>" : "") + "</h3>" +
          (dentro.length ? '<small class="mapa-dentro">' + T("app.dentro", { dentro: dentro.map((x) => esc(x.nombre)).join(", ") }) + "</small>" : "") +
          (varios ? (def.mapa.descubrir ? "" : selector) + abrir : "") + "</div>" +
          (N.Partida.textoNotas(it) ? "<p>" + esc(N.Partida.textoNotas(it)) + "</p>" : "") +
          // Los campos de texto que se ven en la ficha (ej. «Cómo es»), salvo el código, que ya va en el título.
          Object.entries(def.campos || {}).filter(([ck, cd]) => cd.tipo === "texto" && !cd.antes_del_nombre && String((it.campos || {})[ck] || "").trim() && campoVisible(lista, ck, it.campos))
            .map(([ck, cd]) => "<p><small><b>" + esc(cd.texto || ck) + ":</b> " + esc(String(it.campos[ck])) + "</small></p>").join("") +
          ((it.registro || []).length ? '<ul class="registro">' + it.registro.slice(-4).map((r) => "<li>" + esc(r.texto) + "</li>").join("") + "</ul>" : "");
        // «📍 Moverme acá / Estás acá» siempre al final de la fila.
        extras = varios ? [def.mapa.descubrir ? selector : "", botonAqui] : [selector, abrir, botonAqui];
      }
      // Lo que el paquete propone hacer en una casilla (`mapa.al_llegar_acciones`): por defecto solo donde estás; con
      // `donde: "todas"`, en cualquier casilla elegida. `si` filtra con `el` (lo que hay en la casilla), `aqui` (¿estás acá?)
      // y `conocida` (¿sabés qué hay?, con niebla).
      const ctxA = { el: conCamposEfectivos(lista, celda.items[0]), aqui, conocida: !niebla || nivelVisto(def, cfg, k, celda.items[0]) === "todo", mazmorra: nombreMazmorraEn(lista, celda.items[0]) };
      // «Entrar en la mazmorra»: abre la ficha de la mazmorra de esta casilla y su plano (solo en casillas que conocés del todo).
      // Va en naranja según `mapa.mazmorra.principal` (true/false o condición); si el paquete no lo dice, cuando estás en la casilla.
      const pmz = def.mapa.mazmorra && def.mapa.mazmorra.principal !== undefined ? def.mapa.mazmorra.principal : "aqui";
      const mzNaranja = esPrincipal({ principal: pmz }, ctxA);
      const entrarMz = ctxA.conocida ? celda.items.flatMap((it) => mazmorrasEn(lista, it)).map((x, _i, todas) =>
        '<button type="button"' + (mzNaranja ? ' class="primario"' : "") + ' data-entrar-mz="' + esc(lista) + '" data-id="' + esc(x.id) + '" title="' + T("app.abre_la_ficha_de_la_mazmorra") + '">' + T("app.entrar_en_2") + " " + (todas.length > 1 ? N.idioma.comillas(esc(nombreVisible(lista, x))) : T("app.la_mazmorra")) + "</button>") : [];
      const acciones = (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i])
        .filter(([a]) => (aqui || a.donde === "todas") && (!a.si || (() => { try { return !!N.expresiones.evaluar(a.si, ctxA); } catch (e) { return false; } })()));
      const naranja = destacadasCasilla(acciones.map(([a]) => a), ctxA);
      h += fila(acciones.map(([a, i], n) => '<button type="button"' + (naranja[n] ? ' class="primario"' : "") + ' data-accion-mapa="' + i + '"' + atributoTitulo(a.descripcion || "") + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(entrarMz, extras));
      if (acciones.length) h +=
        // «Moverme acá» es del motor, pero se confunde con las acciones del paquete: va primero en la explicación.
        queHaceCadaUno((aqui ? [] : [{ texto: T("app.moverme_aca"), descripcion: T("app.pone_tu_en_esta_casilla_sin") }]).concat(acciones.map(([a]) => a)));
    }
    $("#mapa-info").innerHTML = h;
  }

  // Registro de lo que se va sabiendo de un elemento (ej. un lugar): una línea por dato, con la escena y de dónde salió.
  function pintarRegistro(lista, el, reg) {
    const origenes = (reg.origenes || []).map((o) => (typeof o === "string" ? { id: o, texto: o } : o));
    const textoOrigen = (id) => { const o = origenes.find((x) => x.id === id); return o ? o.texto : ""; };
    // Cada línea es un cuadro editable, como lo sumado a la ficha: va con el formulario de la ficha (atributo `form`) y se
    // guarda con su «Guardar». Si es de una escena, también está en la nota de esa escena (cartel al cambiarla).
    const p = App.partida;
    const lineas = (el.registro || []).map((r) => {
      const aviso = r.escena && p.notaDeEscena(r.escena) ? ' data-aviso="' + esc(T("app.tambien_esta_en_la_nota_de", { escena: r.escena })) + '"' : "";
      return '<li class="con-cuadro"><div class="nota-escena"><textarea form="form-editar" name="reg-' + esc(r.id) + '" rows="2" aria-label="' + T("app.linea_del_registro") + '"' + aviso + ">" + esc(r.texto) + "</textarea>" +
        '<small class="nota-escena-pie">' + [r.escena ? T("app.escena", { escena: esc(r.escena) }) : "", esc(textoOrigen(r.origen))].filter(Boolean).join(" · ") + (r.escena || r.origen ? " · " : "") + enlaceDiario(r.diario, r.escena) +
        ' <button type="button" class="borrar" data-quitar-registro="' + esc(r.id) + '" title="' + T("app.borrar_esta_linea") + '">×</button></small></div></li>';
    }).join("");
    return '<h3>' + esc(reg.texto || T("app.registro")) + "</h3>" +
      '<ul class="registro en-diario">' + (lineas || '<li class="vacio">' + T("app.todavia_no_anotaste_nada") + "</li>") + "</ul>" +
      (lineas ? '<button form="form-editar" class="primario" title="' + T("app.guarda_las_correcciones_del_registro_y") + '">' + T("app.guardar") + "</button>" : "") +
      '<form id="form-registro" data-lista="' + esc(lista) + '" data-id="' + esc(el.id) + '">' +
      '<input name="texto" class="con-menciones" placeholder="' + T("app.algo_que_te_enteraste") + '" aria-label="' + T("app.nuevo_dato") + '" required>' +
      (origenes.length ? '<select name="origen" aria-label="' + T("app.de_donde_salio") + '">' + origenes.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.texto) + "</option>").join("") + "</select>" : "") +
      '<button class="primario">' + T("app.anotar") + "</button></form>";
  }

  // ---------- Archivos ----------

  const descargar = U.descargar;

  let alElegirArchivo = null;
  function elegirArchivo(fn) {
    alElegirArchivo = fn;
    const f = $("#archivo");
    f.value = "";
    f.click();
  }

  function importarPartida(texto) {
    const p = N.Partida.desdeJson(texto);
    const existe = N.Partida.abrir(p.datos.id);
    if (existe && !confirm(T("app.ya_tenes_una_partida_con_este", { nombre: existe.datos.nombre }))) {
      p.datos.id = U.nuevoId();
      p.datos.nombre += " " + T("app.copia");
    }
    usarPartida(p);
  }

  // ---------- Comando $ (tablas y opciones de los menús por nombre) ----------

  // Lo que se puede pedir con «$Nombre»: las opciones de los menús (atajos) y las tablas (por nombre y sinónimos).
  // Si dos opciones se llaman igual (ej. «Nueva escena» en dos paquetes), queda la del último paquete, como con las intenciones.
  function comandosDisponibles() {
    const res = new Map();
    const poner = (texto, item) => { const k = U.normalizar(texto); if (k) res.set(k, Object.assign({ texto }, item)); };
    for (const t of Object.values(App.contenido.tablas)) {
      poner(t.nombre, { id: t.id, tipo: "tabla" });
      for (const s of t.sinonimos || []) if (!res.has(U.normalizar(s))) res.set(U.normalizar(s), { texto: t.nombre, id: t.id, tipo: "tabla", alias: s });
    }
    for (const a of App.contenido.interprete.atajos) poner(a.texto, { atajo: a, tipo: T("app.menu_2") });
    return res;
  }
  // El comando escrito: igual (sin mayúsculas ni tildes) a una opción o tabla; si no, la única que empieza así.
  function buscarComando(q) {
    const n = U.normalizar(String(q || "").trim()).replace(/_/g, " ");
    if (!n) return null;
    const todos = comandosDisponibles();
    if (todos.has(n)) return todos.get(n);
    const empiezan = [...new Map([...todos.values()].filter((x) => U.normalizar(x.texto).startsWith(n)).map((x) => [x.atajo ? "a:" + x.texto : "t:" + x.id, x])).values()];
    return empiezan.length === 1 ? empiezan[0] : null;
  }
  // Para el autocompletado: los nombres que empiezan así (o tienen una palabra que empieza así), sin repetir.
  function comandosQueEmpiezan(q) {
    const n = U.normalizar(q).replace(/_/g, " ");
    const vistos = new Set(), res = [];
    for (const x of comandosDisponibles().values()) {
      const t = U.normalizar(x.texto);
      if (vistos.has(t)) continue;
      const orden = t.startsWith(n) ? 0 : t.split(/\s+/).some((p) => p.startsWith(n)) ? 1 : -1;
      if (orden < 0) continue;
      vistos.add(t);
      res.push({ nombre: x.texto, orden, tipo: x.tipo });
    }
    return res.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre)).slice(0, 15);
  }

  // ---------- Autocompletar menciones (@PNJ, #lugar, !hilo) ----------

  const AC = { el: null, campo: null, desde: 0, items: [], idx: 0, tipos: null };
  // Todos los cuadros de texto de la partida (no los del editor de paquetes), el cuadro de los botones (`con_texto`)
  // y los renglones de registro: en todos se puede escribir @PNJ, #lugar, !hilo…
  const AC_CAMPOS = "textarea, input[data-texto-botones], input.con-menciones";
  const esCampoAC = (el) => !!(el && el.matches && el.matches(AC_CAMPOS) && !el.closest("#editor-paquete"));

  function acCerrar() {
    if (AC.el) AC.el.hidden = true;
    AC.campo = null;
    AC.items = [];
    AC.soloTab = false;
  }

  // «>> Título» y «> Título»: ofrece los títulos de las notas de Contexto. Con «>» solo se elige con Tab o clic
  // (Enter sigue enviando: «> texto» es una nota de escena y no hay que pisarla).
  function acContextos(campo, texto, pos) {
    if (campo.id !== "texto-entrada" || !texto.startsWith(">")) return false;
    const m = /^(>>?)(\s?)([^:\n]*)$/.exec(texto.slice(0, pos));
    if (!m) return false;
    const q = U.normalizar(m[3].trim());
    if (m[1] === ">" && m[2] && !q) return false; // «> » a secas: ya eligió la escena, no reabrir la lista
    const hallados = [];
    for (const n of App.partida.notasContexto()) {
      const t = String(n.titulo || "").trim();
      if (!t) continue;
      const nt = U.normalizar(t);
      const orden = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (orden >= 0) hallados.push({ t, orden });
    }
    // «>» solo: además de los Contextos, la escena abierta («> Escena N: texto» = «> texto»).
    const esc0 = m[1] === ">" ? App.partida.escenaActual() : null;
    const tEsc = esc0 && esc0.abierta ? T("app.escena_2", { numero: esc0.numero }) : "";
    if (tEsc) {
      const nt = U.normalizar(tEsc);
      const orden = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (orden >= 0) hallados.push({ t: tEsc, orden: -1, escena: true });
    }
    if (!hallados.length || (hallados.length === 1 && U.normalizar(hallados[0].t) === q)) return false;
    hallados.sort((a, b) => a.orden - b.orden);
    AC.campo = campo; AC.desde = 0; AC.items = hallados.map((h) => h.t); AC.tipos = hallados.map((h) => h.escena ? T("app.nota_de_la_escena") : "contexto"); AC.idx = 0;
    AC.valores = null;
    AC.ini = m[1].length + m[2].length; AC.suf = ": "; AC.marca = m[1]; AC.soloTab = m[1] === ">";
    acPintar();
    return true;
  }

  // Atajos de los ejes (++, --…): se escriben como palabra suelta; se ofrecen al empezar una palabra con un símbolo.
  function acAtajos(campo, texto, pos) {
    if (campo.id !== "texto-entrada" || !N.interprete.atajosDisponibles) return false;
    const m = /(^|\s)(\S+)$/.exec(texto.slice(0, pos));
    if (!m || !/^[^\p{L}\p{N}]/u.test(m[2]) || /^[>$]/.test(m[2]) || m[2].startsWith(App.prefs.marcaNota || "\u0000")) return false;
    const w = m[2], atajos = N.interprete.atajosDisponibles(App.contenido);
    const claves = Object.keys(atajos).filter((k) => k.startsWith(w)).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 15);
    if (!claves.length || (claves.length === 1 && claves[0] === w)) return false;
    AC.campo = campo; AC.desde = pos - w.length; AC.items = claves; AC.tipos = claves.map((k) => atajos[k].texto); AC.idx = 0;
    AC.ini = pos - w.length; AC.suf = " "; AC.marca = ""; AC.soloTab = true;
    acPintar();
    return true;
  }

  // Mira el texto antes del cursor: si hay una marca (@, #…) sin cerrar, propone los nombres que empiezan así.
  function acActualizar(campo) {
    if (!App.contenido || !App.partida || campo.selectionStart !== campo.selectionEnd) return acCerrar();
    const marcas = {};
    for (const [k, d] of Object.entries(App.contenido.estado.listas)) if (d.mencion) marcas[d.mencion] = k;
    const pos = campo.selectionStart, texto = campo.value;
    AC.ini = AC.suf = AC.marca = undefined; AC.soloTab = false; AC.valores = null; AC.cerrados = null;
    if (acContextos(campo, texto, pos)) return;
    // «$Nombre» al principio del mensaje: tablas y opciones de los menús (el nombre puede tener espacios).
    if (campo.id === "texto-entrada" && texto.startsWith("$") && pos >= 1 && !texto.slice(0, pos).includes("\n")) {
      const consulta = texto.slice(1, pos);
      const hallados = comandosQueEmpiezan(consulta);
      if (!hallados.length || (hallados.length === 1 && U.normalizar(hallados[0].nombre) === U.normalizar(consulta.trim()))) return acCerrar();
      AC.campo = campo; AC.desde = 0; AC.items = hallados.map((h) => h.nombre); AC.tipos = hallados.map((h) => h.tipo); AC.idx = 0;
      return acPintar();
    }
    AC.tipos = null;
    let i = pos - 1;
    while (i >= 0 && pos - i <= 41 && texto[i] !== "\n" && !marcas[texto[i]]) i--;
    if (i < 0 || !marcas[texto[i]] || (i > 0 && /[\p{L}\p{N}]/u.test(texto[i - 1]))) {
      if (!acAtajos(campo, texto, pos)) acCerrar();
      return;
    }
    const consulta = texto.slice(i + 1, pos);
    if (/^\s/.test(consulta)) return acCerrar();
    const lista = marcas[texto[i]], q = U.normalizar(consulta);
    const hallados = [];
    for (const el of App.partida.lista(lista)) {
      const nombres = [el.nombre].concat(App.partida.aliasDe ? App.partida.aliasDe(lista, el) : []).map((n) => U.normalizar(String(n)));
      const empieza = nombres.some((n) => n.startsWith(q));
      const contiene = !empieza && nombres.some((n) => n.split(/\s+/).some((p) => p.startsWith(q)));
      if (empieza || contiene) hallados.push({ nombre: el.nombre, orden: (el.cerrado ? 2 : 0) + (empieza ? 0 : 1), cerrado: !!el.cerrado });
    }
    // Si ya está escrito completo (y es lo único), no hace falta seguir ofreciéndolo.
    if (!hallados.length || (hallados.length === 1 && U.normalizar(hallados[0].nombre) === q)) return acCerrar();
    hallados.sort((a, b) => a.orden - b.orden);
    AC.campo = campo; AC.desde = i; AC.items = hallados.map((h) => h.nombre); AC.idx = 0;
    AC.cerrados = hallados.map((h) => h.cerrado);
    acPintar();
  }

  function acPintar() {
    if (!AC.el) {
      AC.el = document.createElement("div");
      AC.el.className = "autocompletar";
      AC.el.setAttribute("role", "listbox");
      // mousedown (y no click) para que el campo no pierda el foco.
      AC.el.addEventListener("mousedown", (ev) => {
        const b = ev.target.closest("[data-i]");
        if (!b) return;
        ev.preventDefault();
        AC.idx = Number(b.dataset.i);
        acElegir();
      });
    }
    // Dentro de una ventana (diálogo modal) la lista va en la ventana: si no, quedaría detrás.
    const casa = AC.campo.closest("dialog[open]") || document.body;
    if (AC.el.parentNode !== casa) casa.appendChild(AC.el);
    const marca = AC.marca !== undefined ? AC.marca : AC.campo.value[AC.desde];
    AC.el.innerHTML = AC.items.map((n, k) => '<div role="option" data-i="' + k + '" class="' + (k === AC.idx ? "activo" : "") + (AC.cerrados && AC.cerrados[k] ? ' cerrado" title="' + T("app.tachado") : "") + '"><span class="marca">' + esc(marca) + "</span>" + esc(n) + (AC.tipos && AC.tipos[k] ? ' <small class="suave">' + esc(AC.tipos[k]) + "</small>" : "") + "</div>").join("");
    AC.el.hidden = false;
    const r = AC.campo.getBoundingClientRect();
    AC.el.style.left = Math.max(4, r.left) + "px";
    AC.el.style.minWidth = Math.min(r.width, 260) + "px";
    if (r.top > 200) { AC.el.style.top = ""; AC.el.style.bottom = (window.innerHeight - r.top + 2) + "px"; }
    else { AC.el.style.bottom = ""; AC.el.style.top = (r.bottom + 2) + "px"; }
    const act = AC.el.querySelector(".activo");
    if (act) act.scrollIntoView({ block: "nearest" });
  }

  function acElegir() {
    const campo = AC.campo, nombre = AC.items[AC.idx];
    if (!campo || nombre === undefined) return acCerrar();
    const pos = campo.selectionStart;
    const ini = AC.ini !== undefined ? AC.ini : AC.desde + 1;
    let suf = AC.suf !== undefined ? AC.suf : " ";
    let ins = AC.valores ? AC.valores[AC.idx] : nombre;
    if (ins === "") { ins = " "; suf = ""; } // «Escena N»: queda «> » (nota de la escena)
    campo.value = campo.value.slice(0, ini) + ins + suf + campo.value.slice(pos);
    const nueva = ini + ins.length + suf.length;
    campo.setSelectionRange(nueva, nueva);
    acCerrar();
    campo.focus();
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function conectarAutocompletar() {
    // Captura: se adelanta al Enter que envía y al Escape que cierra menús.
    document.addEventListener("keydown", (ev) => {
      if (!AC.items.length || ev.target !== AC.campo) return;
      const k = ev.key;
      if (AC.soloTab && k === "Enter") return; // «> texto» y los atajos de ejes: Enter envía igual
      if (k === "ArrowDown" || k === "ArrowUp") AC.idx = (AC.idx + (k === "ArrowDown" ? 1 : AC.items.length - 1)) % AC.items.length;
      else if (k === "Enter" || k === "Tab") { acElegir(); }
      else if (k === "Escape") acCerrar();
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (AC.items.length) acPintar();
    }, true);
    document.addEventListener("input", (ev) => {
      if (!ev.target.matches) return;
      if (esCampoAC(ev.target)) acActualizar(ev.target);
      else if (ev.target.matches("[data-buscar-tabla]")) pintarTablasHalladas(ev.target);
      else if (ev.target.matches("[data-filtro-menu]")) aplicarFiltroMenu(ev.target);
      else if (ev.target.matches("[data-buscar-menu-campo]")) {
        App.buscaMenu.q = ev.target.value;
        const caja = $("#atajos [data-menu-halladas]");
        if (caja) { caja.hidden = !ev.target.value.trim(); caja.innerHTML = htmlHalladasMenu(ev.target.value); }
      }
    });
    // Escape en el cuadro de la lupa lo cierra.
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && ev.target.matches && ev.target.matches("[data-buscar-menu-campo]")) alternarBuscaMenu();
    });
    document.addEventListener("click", (ev) => { if (esCampoAC(ev.target)) acActualizar(ev.target); else if (!AC.el || !AC.el.contains(ev.target)) acCerrar(); });
    document.addEventListener("keyup", (ev) => {
      if (esCampoAC(ev.target) && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) acActualizar(ev.target);
    });
    document.addEventListener("focusout", (ev) => { if (ev.target === AC.campo) acCerrar(); });
  }

  // ---------- Buscar en el diario (la lupa junto al título) ----------
  // Como el Ctrl+F del navegador, pero solo en el diario: pinta cada coincidencia y salta de una a otra (Enter o ↑ va a la
  // de más arriba, más vieja; Mayús + Enter o ↓, a la de más abajo). Arranca por la más nueva (la de abajo de todo).
  // Sin distinguir mayúsculas ni tildes («valdura» encuentra «Valdura»), pero la ñ cuenta. Busca en lo que dice el diario,
  // no en sus botones, menús, sugerencias («¿Marcar…?»), cuadros de texto ni Pistas; sí en las tiradas plegadas (al
  // llegar a una, se despliega). Si el diario se vuelve a dibujar, la búsqueda se vuelve a pintar sola.
  const BUSQ = { texto: "", marcas: [], actual: -1 };
  const NO_BUSCAR = "button:not(.enlace-tabla), select, textarea, input, summary, .sugerencia, .pistas";
  function plegarTexto(t) {
    let r = "";
    for (const c of String(t)) {
      if (c === "ñ" || c === "Ñ") { r += "ñ"; continue; }
      if (/\s/.test(c)) { r += " ".repeat(c.length); continue; }
      const n = c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      r += n.length === c.length ? n : c;   // la misma cantidad de letras, para que las posiciones sigan valiendo
    }
    return r;
  }
  function limpiarBusqueda() {
    const padres = new Set();
    for (const m of $("#diario").querySelectorAll("mark.busq")) { padres.add(m.parentNode); m.replaceWith(document.createTextNode(m.textContent)); }
    for (const p of padres) p.normalize();
    BUSQ.marcas = [];
  }
  // Pinta las coincidencias de BUSQ.texto. Devuelve [[marks de la 1.ª], [marks de la 2.ª], …] (una coincidencia puede
  // cruzar de un texto a otro, ej. «aldea de #Valdura»: cada pedazo va en su propia marca).
  function pintarBusqueda() {
    limpiarBusqueda();
    const q = plegarTexto(BUSQ.texto.trim()).replace(/ +/g, " ");
    if (q.length < 2) return;
    for (const ent of $("#diario").querySelectorAll(":scope > [data-eid]")) {
      const nodos = [];
      let total = 0, texto = "";
      const w = document.createTreeWalker(ent, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(NO_BUSCAR) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      for (let n = w.nextNode(); n; n = w.nextNode()) { const t = plegarTexto(n.nodeValue); nodos.push({ n, desde: total, hasta: total + t.length }); texto += t; total += t.length; }
      const rangos = [];
      for (let i = texto.indexOf(q); i !== -1; i = texto.indexOf(q, i + q.length)) rangos.push([i, i + q.length]);
      const deEsta = [];
      // De atrás para adelante: al partir un texto, lo de antes queda en el mismo nodo y sus posiciones siguen valiendo.
      for (let r = rangos.length - 1; r >= 0; r--) {
        const [a, b] = rangos[r], piezas = [];
        for (let k = nodos.length - 1; k >= 0; k--) {
          const { n, desde, hasta } = nodos[k];
          if (hasta <= a || desde >= b) continue;
          const ini = Math.max(a, desde) - desde, fin = Math.min(b, hasta) - desde;
          const medio = n.splitText(ini);
          medio.splitText(fin - ini);
          const m = document.createElement("mark");
          m.className = "busq";
          medio.replaceWith(m);
          m.appendChild(medio);
          piezas.unshift(m);
        }
        deEsta.unshift(piezas);
      }
      BUSQ.marcas.push(...deEsta);
    }
  }
  function contarBusqueda() {
    const n = BUSQ.marcas.length, q = BUSQ.texto.trim();
    $("#buscar-diario-cuenta").textContent = !q ? "" : plegarTexto(q).replace(/ +/g, " ").length < 2 ? T("app.escribi_2_letras_o_mas") : !n ? T("app.no_esta_en_el_diario") : T("app.de_6", { x: BUSQ.actual + 1, n });
    for (const b of document.querySelectorAll("[data-busq='ant'], [data-busq='sig']")) b.disabled = n < 2;
  }
  // Marca la coincidencia i como la actual y la muestra (desplegando las tiradas que la tengan adentro).
  function irABusqueda(i, mostrar) {
    for (const m of $("#diario").querySelectorAll("mark.busq.actual")) m.classList.remove("actual");
    const n = BUSQ.marcas.length;
    BUSQ.actual = n ? ((i % n) + n) % n : -1;
    contarBusqueda();
    if (!n) return;
    const piezas = BUSQ.marcas[BUSQ.actual];
    for (const m of piezas) m.classList.add("actual");
    if (!mostrar) return;
    for (let d = piezas[0].closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    piezas[0].scrollIntoView({ block: "center" });
  }
  // Después de que el diario se vuelve a dibujar: la misma búsqueda, en la misma coincidencia, sin mover la lectura.
  function refrescarBusqueda() {
    if (!BUSQ.texto.trim()) return;
    pintarBusqueda();
    irABusqueda(Math.min(BUSQ.actual, BUSQ.marcas.length - 1), false);
  }
  function buscarEnDiario(texto) {
    BUSQ.texto = texto;
    pintarBusqueda();
    irABusqueda(BUSQ.marcas.length - 1, true);   // la más nueva
  }
  function abrirBusqueda(abrir) {
    const caja = $("#buscar-diario"), campo = $("#buscar-diario-texto");
    caja.hidden = !abrir;
    $("#lupa-diario").setAttribute("aria-expanded", String(abrir));
    if (abrir) { campo.focus(); campo.select(); if (campo.value.trim()) buscarEnDiario(campo.value); return; }
    BUSQ.texto = "";
    BUSQ.actual = -1;
    limpiarBusqueda();
  }
  function conectarBusqueda() {
    const campo = $("#buscar-diario-texto");
    let espera = null;
    $("#lupa-diario").addEventListener("click", () => abrirBusqueda($("#buscar-diario").hidden));
    campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(() => { espera = null; buscarEnDiario(campo.value); }, 200); });
    campo.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); abrirBusqueda(false); $("#lupa-diario").focus(); }
      else if (ev.key === "Enter") {
        ev.preventDefault();
        if (espera || BUSQ.texto !== campo.value) { clearTimeout(espera); espera = null; buscarEnDiario(campo.value); return; }
        irABusqueda(BUSQ.actual + (ev.shiftKey ? 1 : -1), true);
      }
    });
    $("#buscar-diario").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-busq]");
      if (!b) return;
      if (b.dataset.busq === "cerrar") abrirBusqueda(false);
      else irABusqueda(BUSQ.actual + (b.dataset.busq === "sig" ? 1 : -1), true);
    });
  }

  // ---------- Eventos ----------

  function conectarEventos() {
    conectarBusqueda();
    conectarAutocompletar();
    conectarDivisores();
    conectarPreferencias();
    ponerAnchoPanel();
    const entrada = $("#texto-entrada");

    // Lo que se escribe en la ficha abierta al lado queda marcado «sin guardar» (para no perderlo al repintarla).
    const marcarSucio = (ev) => {
      const f = ev.target && ev.target.form;
      if (f && f.closest("#lateral-contenido")) f.dataset.sucio = "1";
    };
    document.addEventListener("input", marcarSucio);
    document.addEventListener("change", marcarSucio);
    // Un cuadro con una nota que también está en otro lado (ficha, nota de la escena, diario): al cambiar su texto, un
    // cartel debajo avisa dónde más cambia al guardar. Si se vuelve al texto de antes, se va.
    document.addEventListener("input", (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !t.matches("textarea[data-aviso]")) return;
      let c = t.nextElementSibling && t.nextElementSibling.classList.contains("aviso-compartida") ? t.nextElementSibling : null;
      if (!c) {
        c = document.createElement("small");
        c.className = "aviso-compartida";
        c.setAttribute("role", "status");
        t.insertAdjacentElement("afterend", c);
      }
      c.textContent = "⚠ " + t.dataset.aviso;
      c.hidden = t.value === t.defaultValue;
    });

    // Cuadros de texto sin barra de desplazamiento: crecen con el texto (las filas de `rows` quedan como alto mínimo).
    // Quedan afuera el cuadro de entrada y el editor de paquetes (sus tablas largas sí conviene verlas con barra).
    const AUTO_ALTO_FUERA = "#texto-entrada, .ed-campo textarea, #ed-pegar, #ed-adv-texto";
    const anchoVisto = new WeakMap();
    const ajustarAlto = (t) => {
      if (!t.isConnected || t.matches(AUTO_ALTO_FUERA) || !t.offsetParent) return;
      // Al achicarlo un instante para medir, lo que lo contiene puede saltar de lugar: se guarda dónde estaba.
      const desplazados = [];
      for (let p = t.parentElement; p; p = p.parentElement) if (p.scrollTop) desplazados.push([p, p.scrollTop]);
      const cs = getComputedStyle(t);
      const bordes = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      t.style.height = "auto";
      t.style.height = t.scrollHeight + bordes + "px";
      desplazados.forEach(([p, y]) => { p.scrollTop = y; });
      anchoVisto.set(t, t.clientWidth);
    };
    // Si cambia el ancho (ventana, panel) o el cuadro aparece (estaba oculto), el texto se acomoda distinto: volver a medir.
    const vigilaAncho = typeof ResizeObserver === "function" ? new ResizeObserver((obs) => {
      obs.forEach((o) => { if (anchoVisto.get(o.target) !== o.target.clientWidth) ajustarAlto(o.target); });
    }) : null;
    const prepararAutoAlto = (t) => {
      if (t.matches(AUTO_ALTO_FUERA) || t.classList.contains("auto-alto")) return;
      t.classList.add("auto-alto");
      if (vigilaAncho) vigilaAncho.observe(t);
      ajustarAlto(t);
    };
    const buscarCuadros = (raiz) => {
      if (raiz.nodeType !== 1) return;
      if (raiz.tagName === "TEXTAREA") prepararAutoAlto(raiz);
      else raiz.querySelectorAll("textarea").forEach(prepararAutoAlto);
    };
    buscarCuadros(document.body);
    new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach(buscarCuadros)))
      .observe(document.body, { childList: true, subtree: true });
    document.addEventListener("input", (ev) => { if (ev.target.tagName === "TEXTAREA") ajustarAlto(ev.target); });
    // Si el texto se cambió desde el programa (sin «input»), al tocarlo se acomoda.
    document.addEventListener("focusin", (ev) => { if (ev.target.tagName === "TEXTAREA") ajustarAlto(ev.target); });

    // «Otro (a mano)…» en un campo `libre`: en un formulario muestra el cuadro de al lado; en el panel lo pide con un cartel
    // (va antes que los demás avisos de cambio, así el panel guarda lo escrito y no «__otro__»).
    document.addEventListener("change", (ev) => {
      const s = ev.target;
      if (!s || s.tagName !== "SELECT" || !s.dataset.libre) return;
      const caja = s.parentElement && s.parentElement.querySelector('input[name="' + s.name + '-libre"]');
      if (s.value !== "__otro__") { if (caja) caja.hidden = true; s.dataset.antes = s.value; return; }
      if (caja) { caja.hidden = false; caja.focus(); return; }
      const lista = s.dataset.campoLista, d = lista && (((App.contenido.estado.listas[lista] || {}).campos || {})[s.dataset.campo]);
      const v = d ? valorLibre(d, prompt((d.texto || T("app.valor")) + (d.libre === "numero" ? " " + T("app.un_numero_mayor_que_0", { x: (Number(d.max) > 0 ? T("app.hasta_2", { Number: Number(d.max) }) : "") }) : ":"), "")) : null;
      if (v === null) { s.value = s.dataset.antes || ""; ev.stopImmediatePropagation(); return; }
      if (![...s.options].some((o) => o.value === v)) s.add(new Option(v, v), s.options[s.options.length - 1]);
      s.value = v;
      s.dataset.antes = v;
    }, true);

    $("#form-entrada").addEventListener("submit", (ev) => {
      ev.preventDefault();
      enviar(false);
    });

    entrada.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); enviar(true); }
      else if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); enviar(false); }
      if (ev.key === "Escape" && App.interp) { App.interp = null; pintarInterpretacion(); }
    });
    entrada.addEventListener("input", () => {
      if (App.interp && App.interp.textoCompleto !== entrada.value.trim()) { App.interp = null; pintarInterpretacion(); }
    });

    const caja = $("#interpretacion");
    caja.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.otraIntencion !== undefined) { resolverConIntencion(t.value); return; } // «Otra…» de la pregunta abierta
      if (t.dataset.otra !== undefined) { // «Otra»: la tabla elegida de la lista completa
        const q = App.pregunta;
        if (q && t.value) {
          q.aprender[t.value] = { intencion: q.otra.intencion, parametros: { [q.otra.parametro]: t.value } };
          responder(t.value);
        }
        return;
      }
      if (!App.interp) return;
      if (t.dataset.campo === "intencion") cambiarIntencion(t.value);
      else if (t.dataset.param) App.interp.parametros[t.dataset.param] = t.value;
    });
    caja.addEventListener("input", (ev) => {
      const t = ev.target;
      if (App.interp && t.dataset.param && t.tagName === "INPUT") App.interp.parametros[t.dataset.param] = t.value;
    });
    caja.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.id === "respuesta-libre") { ev.preventDefault(); responder(ev.target.value.trim(), true); }
    });

    // Etiquetas editables del diario.
    $("#diario").addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.pend) tirarPendiente(t.dataset.pend, true);
      else if (t.dataset.reinterp) reinterpretar(t.dataset.reinterp, t.dataset.campo === "intencion" ? "intencion" : t.dataset.param, t.value);
    });
    // El cuadro de texto de un grupo de botones (`con_texto`): se recuerda lo escrito por si el diario se repinta.
    // Enter no hace nada (falta elegir el botón: ej. la probabilidad del intercambio).
    $("#diario").addEventListener("input", (ev) => {
      const k = ev.target.dataset && ev.target.dataset.textoBotones;
      if (k !== undefined) (App.textosBotones = App.textosBotones || {})[k] = ev.target.value;
    });
    $("#diario").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.dataset && ev.target.dataset.textoBotones !== undefined) ev.preventDefault();
    });

    // Menús de atajos: uno abierto a la vez; se cierran con un clic afuera o Escape.
    $("#atajos").addEventListener("toggle", (ev) => {
      // Solo los menús: los desplegables de adentro («Qué tira») no cierran nada.
      if (!ev.target.classList || !ev.target.classList.contains("menu-atajos")) return;
      const k = ev.target.dataset && ev.target.dataset.menu;
      const filtro = ev.target.querySelector("[data-filtro-menu]");
      if (ev.target.open) {
        App.menuAbierto = k || null; cerrarMenus(ev.target);
        // Con mouse, el filtro queda listo para escribir (en pantallas táctiles no, para no abrir el teclado).
        if (filtro && window.matchMedia && window.matchMedia("(pointer: fine)").matches) filtro.focus({ preventScroll: true });
      } else {
        if (k && App.menuAbierto === k) { App.menuAbierto = null; App.moviendo = null; }
        // Al cerrarse, el filtro se vacía: al volver a abrirlo se ven todas las opciones.
        if (filtro && filtro.value) { filtro.value = ""; aplicarFiltroMenu(filtro); }
      }
    }, true);
    $("#atajos").addEventListener("change", (ev) => {
      if (ev.target.dataset && ev.target.dataset.moverSel !== undefined) moverAtajo(Number(ev.target.dataset.moverSel), ev.target.value);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      // Escape en el filtro de un menú con algo escrito: primero lo borra; otro Escape cierra el menú.
      if (ev.target.matches && ev.target.matches("[data-filtro-menu]") && ev.target.value) { ev.preventDefault(); ev.target.value = ""; aplicarFiltroMenu(ev.target); return; }
      cerrarMenus();
    });

    // Buscador del panel (con una pequeña espera para no redibujar en cada letra).
    const buscar = $("#buscar-panel");
    let esperaBusqueda = null;
    buscar.addEventListener("input", () => {
      clearTimeout(esperaBusqueda);
      esperaBusqueda = setTimeout(() => { App.busqueda = buscar.value; pintarPanel(); }, 120);
    });

    // Secciones del panel: recordar solo las que el jugador dejó distinto de como vienen.
    for (const [zona, si] of [["#panel", true], [".juego", false]]) for (const ev of ["click", "touchmove"]) $(zona).addEventListener(ev, () => usarPanel(si), { passive: true });
    $("#panel").addEventListener("toggle", (ev) => {
      const s = ev.target.dataset || {};
      if (!s.seccion || s.forzada) return; // las abiertas por la búsqueda no cuentan como una elección del jugador
      const plegadas = Object.assign({}, App.prefs.plegadas);
      const plegada = !ev.target.open;
      if (plegada === (s.plegada === "true")) delete plegadas[s.seccion]; else plegadas[s.seccion] = plegada;
      App.prefs.plegadas = plegadas;
      guardarPreferencias();
    }, true);

    // Completa las opciones de un desplegable «perezoso» (ver selectCampo) justo antes de usarlo.
    const llenarPerezoso = (ev) => {
      const s = ev.target;
      if (!s || !s.dataset || !s.dataset.perezoso) return;
      const lista = s.dataset.campoLista, def = App.contenido.estado.listas[lista], cd = def && def.campos[s.dataset.campo];
      const el = cd && App.partida.lista(lista).find((x) => x.id === s.dataset.id);
      if (!el) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = selectCampo(s.dataset.campo, cd, (el.campos || {})[s.dataset.campo], "", true, { lista, id: el.id }, false);
      s.innerHTML = tmp.querySelector("select").innerHTML;
      delete s.dataset.perezoso;
    };
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      // Cualquier campo del formulario puede ser del que otros dependen (ej. «Tipo»), tenga o no condición propio.
      if (t && t.name && t.name.indexOf("campo-") === 0) {
        if (t.dataset && t.dataset.inferir) t.dataset.tocado = "1"; // elegido a mano: ya no sigue a los otros campos
        const f = t.closest("form"); if (f) aplicarMostrar(f);
      }
    });
    document.addEventListener("mousedown", llenarPerezoso, true);
    document.addEventListener("focusin", llenarPerezoso, true);

    // Arrastrar con el mouse (o el dedo) las salas, pasillos y escaleras del plano de la mazmorra, y correr las puertas sin usar
    // a lo largo de su pared. Se mueve de a cuadrados enteros; las puertas solo quedan sobre la pared de la que salen.
    // Mover cualquier mapa (plano de mazmorra y mapa de casillas) haciendo clic y arrastrando el fondo. Con el dedo ya se desplaza solo.
    // Si se arrastró, el clic que sigue a soltar no abre nada (ej. una casilla).
    let pan = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || ev.pointerType === "touch") return;
      const l = ev.target.closest && ev.target.closest(".mz-lienzo, .mapa-lienzo, .as-lienzo");
      if (!l || (l.classList.contains("as-pintando")) || ev.target.closest(".mz-lienzo [data-mz-ficha], .as-lienzo [data-mz-ficha]") || (App.mz && App.mz.libre && ev.target.closest(".mz-lienzo [data-mz-el], .mz-lienzo [data-mz-salida], .mz-lienzo [data-mz-puerta]"))) return;
      pan = { l, x: ev.clientX, y: ev.clientY, sl: l.scrollLeft, st: l.scrollTop, mov: false };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!pan) return;
      const dx = ev.clientX - pan.x, dy = ev.clientY - pan.y;
      if (!pan.mov && Math.hypot(dx, dy) < 6) return;
      pan.mov = true;
      pan.l.classList.add("arrastrando");
      pan.l.scrollLeft = pan.sl - dx;
      pan.l.scrollTop = pan.st - dy;
      ev.preventDefault();
    });
    const soltarPan = () => {
      if (!pan) return;
      pan.l.classList.remove("arrastrando");
      if (pan.mov) { App.panArrastro = true; setTimeout(() => { App.panArrastro = false; }, 50); }
      pan = null;
    };
    document.addEventListener("pointerup", soltarPan);
    document.addEventListener("pointercancel", soltarPan);

    // Zoom con la rueda del mouse (o el pellizco del touchpad), centrado en donde está el puntero.
    document.addEventListener("wheel", (ev) => {
      const la = ev.target.closest && ev.target.closest(".as-lienzo");
      if (la && App.as) {
        ev.preventDefault();
        const z = App.as.zoom || 1, nz = Math.min(3, Math.max(0.2, z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
        if (nz === z) return;
        const r = la.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, px = mx + la.scrollLeft, py = my + la.scrollTop;
        dialogoAsentamiento(App.as.lista, App.as.id, { zoom: nz });
        const n = $(".as-lienzo");
        if (n) { n.scrollLeft = px * (nz / z) - mx; n.scrollTop = py * (nz / z) - my; }
        return;
      }
      const l = ev.target.closest && ev.target.closest(".mz-lienzo");
      if (!l) return;
      ev.preventDefault();
      const z = (App.mz && App.mz.zoom) || 1, nz = Math.min(3, Math.max(0.3, z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
      if (nz === z) return;
      const r = l.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
      const px = mx + l.scrollLeft, py = my + l.scrollTop;
      dialogoMazmorra({ zoom: nz, zoomManual: true });
      const n = $(".mz-lienzo");
      if (n) { n.scrollLeft = px * (nz / z) - mx; n.scrollTop = py * (nz / z) - my; }
    }, { passive: false });

    // Pintar el terreno del asentamiento (panel «Piezas»): tocando o arrastrando sobre los cuadrados (con el dedo también).
    let asPinta = null;
    const pintarAs = (ev) => {
      const AS = N.asentamiento, pl = App.as && AS.deLugar(App.partida.datos, App.as.id), c = celdaAsentamiento(ev);
      if (!pl || !c || c.join() === asPinta.ultima) return;
      asPinta.ultima = c.join();
      if (!AS.pintar(pl, c[0], c[1], App.as.pieza.p.letra)) return;
      asPinta.cambio = true;
      dialogoAsentamiento(App.as.lista, App.as.id, {});
    };
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.as && App.as.pieza && App.as.pieza.p.tipo === "terreno") || !ev.target.closest || !ev.target.closest(".as-lienzo") || ev.target.closest("[data-mz-ficha]")) return;
      const pl = N.asentamiento.deLugar(App.partida.datos, App.as.id);
      if (!pl) return;
      pasoAsentamiento(pl);
      asPinta = { ultima: "", cambio: false };
      ev.preventDefault();
      pintarAs(ev);
    });
    document.addEventListener("pointermove", (ev) => { if (asPinta) { ev.preventDefault(); pintarAs(ev); } });
    const soltarPinta = () => {
      if (!asPinta) return;
      if (asPinta.cambio) App.partida.guardar(); else if (App.asHist && App.asHist[App.as.id]) App.asHist[App.as.id].pop();
      asPinta = null;
      if (App.as) dialogoAsentamiento(App.as.lista, App.as.id, {});   // (repinta el botón «Deshacer» del panel)
    };
    document.addEventListener("pointerup", soltarPinta);
    document.addEventListener("pointercancel", soltarPinta);

    let mzArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.mz && App.mz.libre)) return;
      const t = ev.target.closest(".mz-lienzo [data-mz-el], .mz-lienzo [data-mz-salida], .mz-lienzo [data-mz-puerta]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      mzArr = { t, aSvg, ini: aSvg(ev), mov: false, dx: 0, dy: 0 };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!mzArr) return;
      const p = mzArr.aSvg(ev), dx = p.x - mzArr.ini.x, dy = p.y - mzArr.ini.y;
      if (!mzArr.mov && Math.hypot(dx, dy) < 8) return;
      mzArr.mov = true; mzArr.dx = dx; mzArr.dy = dy;
      mzArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      if (mzArr.t.dataset.mzEl !== undefined) for (const tx of mzArr.t.closest("svg").querySelectorAll('[data-mz-txt="' + mzArr.t.dataset.mzEl + '"]')) tx.setAttribute("transform", mzArr.t.getAttribute("transform"));
      ev.preventDefault();
    });
    const soltarMz = () => {
      if (!mzArr) return;
      const a = mzArr;
      mzArr = null;
      if (!a.mov) return;
      App.mzArrastro = true;
      setTimeout(() => { App.mzArrastro = false; }, 50);   // el clic que sigue a soltar no debe seleccionar
      const MZ = N.mazmorra, mp = MZ.actual(App.partida.datos);
      const cx = Math.round(a.dx / MZ_C), cy = Math.round(a.dy / MZ_C);
      let msg = "", sel = null;
      if (mp && (cx || cy)) {
        if (a.t.dataset.mzEl !== undefined) { sel = Number(a.t.dataset.mzEl); MZ.mover(mp, sel, cx, cy); msg = T("app.movido_se_puede_deshacer"); }
        else if (a.t.dataset.mzPuerta !== undefined) {   // una puerta se corre solo a lo largo de su pared
          const [px, py, pd] = a.t.dataset.mzPuerta.split(",").map(Number), vert = MZ.DIR[pd][0] !== 0;
          const q = MZ.moverPuerta(mp, px, py, pd, vert ? 0 : cx, vert ? cy : 0);
          msg = q ? T("app.puerta_corrida_se_puede_deshacer") : T("app.la_puerta_tiene_que_seguir_sobre");
          App.partida.guardar();
          dialogoMazmorra({ msg, sel: null, psel: q ? q.x + "," + q.y + "," + q.d : a.t.dataset.mzPuerta });
          repintarDiarioQuieto();
          return;
        }
        else {
          const q = mp.salidas.find((z) => z.id === Number(a.t.dataset.mzSalida));
          msg = q && MZ.moverSalida(mp, q.id, q.x + cx, q.y + cy) ? T("app.puerta_corrida") : T("app.la_puerta_tiene_que_quedar_sobre");
        }
        App.partida.guardar();
      }
      dialogoMazmorra({ msg, sel });
      repintarDiarioQuieto();
    };
    document.addEventListener("pointerup", soltarMz);
    document.addEventListener("pointercancel", soltarMz);

    // Fichas: se arrastran siempre (sin importar el candado); soltarlas sobre el tacho las borra. Un clic sin arrastrar la elige (Supr la borra).
    // Van en el plano de la mazmorra (y el interior) y en el del asentamiento: `tableroFichas` dice de cuál se trata.
    let fiArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const t = ev.target.closest && ev.target.closest(".mz-lienzo [data-mz-ficha], .as-lienzo [data-mz-ficha]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      fiArr = { t, aSvg, ini: aSvg(ev), mov: false, dx: 0, dy: 0 };
    });
    const sobreTacho = (ev) => { const e = document.elementFromPoint(ev.clientX, ev.clientY); return !!(e && e.closest && e.closest(".mz-tacho")); };
    document.addEventListener("pointermove", (ev) => {
      if (!fiArr) return;
      const p = fiArr.aSvg(ev), dx = p.x - fiArr.ini.x, dy = p.y - fiArr.ini.y;
      if (!fiArr.mov && Math.hypot(dx, dy) < 5) return;
      fiArr.mov = true; fiArr.dx = dx; fiArr.dy = dy;
      fiArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      const tacho = $(".mz-tacho");
      if (tacho) tacho.classList.toggle("mz-tacho-sobre", sobreTacho(ev));
      ev.preventDefault();
    });
    const soltarFicha = (ev) => {
      if (!fiArr) return;
      const a = fiArr;
      fiArr = null;
      const tacho = $(".mz-tacho");
      if (tacho) tacho.classList.remove("mz-tacho-sobre");
      if (!a.mov) return;
      App.mzArrastro = true;
      setTimeout(() => { App.mzArrastro = false; }, 50);
      const MZ = N.mazmorra, tb = tableroFichas(a.t), mp = tb && tb.mapa, id = Number(a.t.dataset.mzFicha), f = mp && (mp.fichas || []).find((q) => q.id === id);
      if (!tb) return;
      let msg = "", fsel = tb.st.fsel;
      if (f) {
        if (ev.type === "pointerup" && sobreTacho(ev)) { MZ.quitarFicha(mp, id); if (fsel === id) fsel = null; msg = T("app.ficha_borrada"); }
        else { MZ.moverFicha(mp, id, f.x + a.dx / tb.C, f.y + a.dy / tb.C); fsel = id; }
        App.partida.guardar();
      }
      tb.repintar({ msg, fsel });
      repintarDiarioQuieto();
    };
    document.addEventListener("pointerup", soltarFicha);
    document.addEventListener("pointercancel", soltarFicha);
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Delete") return;
      const tb = tableroFichas();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      if (N.mazmorra.quitarFicha(tb.mapa, tb.st.fsel)) { ev.preventDefault(); App.partida.guardar(); tb.repintar({ fsel: null, msg: T("app.ficha_borrada") }); repintarDiarioQuieto(); }
    });
    // Flechas del teclado: mueven la ficha elegida un cuadrado (con Mayús, medio).
    document.addEventListener("keydown", (ev) => {
      const flecha = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!flecha || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      const tb = tableroFichas();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const MZ = N.mazmorra, f = (tb.mapa.fichas || []).find((q) => q.id === tb.st.fsel);
      if (!f) return;
      ev.preventDefault();
      const paso = ev.shiftKey ? 0.5 : 1;
      MZ.moverFicha(tb.mapa, f.id, f.x + flecha[0] * paso, f.y + flecha[1] * paso);
      App.partida.guardar();
      tb.repintar({});
      repintarDiarioQuieto();
    });
    // Atajos del teclado en los planos (mazmorra y asentamiento): Ctrl+Z deshace; Supr quita lo elegido y las flechas lo
    // mueven. Hacen lo mismo que tocar el botón que se ve: si no está (nada elegido, o el candado cerrado), no hacen nada.
    // Van después de los de las fichas: con una ficha elegida, Supr y las flechas son para ella.
    document.addEventListener("keydown", (ev) => {
      if (ev.defaultPrevented || ev.altKey || !lateralAbierto()) return;
      const c = $("#lateral-contenido");
      if (!c || !c.querySelector(".mz-lienzo, .as-lienzo")) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const mod = ev.ctrlKey || ev.metaKey, k = ev.key;
      let b = null;
      if (mod && !ev.shiftKey && (k === "z" || k === "Z")) b = c.querySelector('[data-mz="deshacer"], [data-as="deshacer"]');
      else if (mod) return;
      else {
        const tb = tableroFichas();
        if (tb && tb.st.fsel != null) return;
        const fl = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (k === "Delete") b = c.querySelector('[data-mz="borrar"], [data-mz="puerta-quitar"]:not([data-abierta]), [data-as="oquitar"]');
        else if (fl) { const dd = '[data-dx="' + fl[0] + '"][data-dy="' + fl[1] + '"]'; b = c.querySelector('[data-mz="mover"]' + dd + ', [data-mz="puerta-mover"]' + dd + ', [data-as="omover"]' + dd); }
      }
      if (!b || b.disabled) return;
      ev.preventDefault();
      b.click();
    });
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      if (!t || !t.matches) return;
      if (t.matches("[data-as-espacio-de]")) {   // mover un punto de interés a otro espacio del plano
        const padre = App.partida.lista(t.dataset.lista).find((x) => x.id === t.dataset.padre), n = Number(t.value);
        const es = padre && n && espaciosDeAsentamiento(t.dataset.lista, padre);
        if (es && N.asentamiento.mover(es.plano, t.dataset.asEspacioDe, n, es.pt.vivos.map((x) => x.id))) { App.as = Object.assign(App.as || {}, { resaltar: n }); App.partida.cambio(); }
        return;
      }
      if (t.matches("[data-mz-punto-de]")) {   // ligar un punto de interés a otra sala del plano de su mazmorra
        const [m, e] = t.value ? t.value.split("|") : [null, null];
        if (N.mazmorra.ligarPunto(App.partida.datos, t.dataset.mzPuntoDe, m, e)) App.partida.cambio();
        return;
      }
      if (t.matches("[data-mz-nota]")) {   // notas del jugador en una sala o pasillo del plano
        const mp = N.mazmorra.buscar(App.partida.datos, t.dataset.mapa), ne = mp && mp.elementos.find((x) => String(x.id) === t.dataset.mzNota);
        if (ne) { if (t.value.trim()) ne.nota = t.value; else delete ne.nota; App.partida.cambio(); }
        return;
      }
      if (t.matches("[data-as-nota]")) {   // notas de un punto de interés, desde el plano del asentamiento
        App.partida.editar(t.dataset.lista, t.dataset.asNota, { notas: t.value.trim() });
        return;
      }
      if (t.matches("[data-mz-fcolor]")) (App.mz = App.mz || {}).fcolor = t.value;
      else if (t.matches("[data-mz-ftam]")) (App.mz = App.mz || {}).ftam = Number(t.value);
    });

    document.addEventListener("click", (ev) => {
      if (App.panArrastro) return;
      if (!ev.target.closest(".menu-atajos")) cerrarMenus();
      const hx = ev.target.closest("[data-hx]");
      if (hx) {
        const m = hx.closest(".dlg-mapa");
        if (m) pintarInfoHex(m.dataset.lista, hx.dataset.hx, Number(m.dataset.ancho) || 2);
        return;
      }
      const mzFoto = ev.target.closest("[data-mz-abrir]");
      if (mzFoto) {
        const st = N.mazmorra.estado(App.partida.datos);
        if (N.mazmorra.buscar(App.partida.datos, mzFoto.dataset.mzAbrir)) { st.actual = mzFoto.dataset.mzAbrir; dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); }
        return;
      }
      const mzFi = ev.target.closest(".mz-lienzo [data-mz-ficha], .as-lienzo [data-mz-ficha]");
      if (mzFi) { const tb = tableroFichas(mzFi); if (tb && !App.mzArrastro) tb.repintar({ fsel: Number(mzFi.dataset.mzFicha) }); return; }
      const mzPon = App.mz && App.mz.pieza && !App.mzArrastro && ev.target.closest(".mz-lienzo"), mzPonSvg = mzPon && mzPon.querySelector("svg");
      if (mzPonSvg) { colocarPiezaMz(ev, mzPonSvg); return; }
      if (App.as && App.as.pieza && ev.target.closest(".as-lienzo")) { if (App.as.pieza.p.tipo !== "terreno") usarPiezaAs(ev); return; }   // (el terreno se pinta al apretar)
      const mzPu = ev.target.closest(".mz-lienzo [data-mz-puerta]");
      if (mzPu) { if (!App.mzArrastro) dialogoMazmorra({ sel: null, psel: App.mz && App.mz.psel === mzPu.dataset.mzPuerta ? null : mzPu.dataset.mzPuerta }); return; }
      const mzSvg = ev.target.closest("[data-mz-el], [data-mz-salida]");
      if (mzSvg && App.mzArrastro) return;
      if (mzSvg) {
        if (mzSvg.dataset.mzSalida !== undefined) {
          const mp = N.mazmorra.actual(App.partida.datos), sid = mzSvg.dataset.mzSalida;
          if (mp && /^g\d+$/.test(sid)) { if (!App.ocupado) revelarGrupo(mp, Number(sid.slice(1)), null); }
          else if (mp && N.mazmorra.elegirOrigen(mp, Number(sid))) { App.partida.guardar(); dialogoMazmorra({ msg: T("app.la_proxima_tirada_saldra_de_esa") }); }
        }
        else {
          // En el dibujo (con el candado cerrado), tocar algo ya visto también dice que estás ahí; en la lista, solo lo elige.
          const MZ = N.mazmorra, mp = MZ.actual(App.partida.datos), id = Number(mzSvg.dataset.mzEl), el = mp && mp.elementos.find((e) => e.id === id);
          let msg = "";
          if (el && mzSvg.closest(".mz-lienzo") && !(App.mz && App.mz.libre) && MZ.aqui(App.partida.datos, mp) !== id && MZ.ponerAqui(App.partida.datos, mp, id)) { App.partida.guardar(); msg = T("app.estas_en", { etiqueta: el.etiqueta }); }
          dialogoMazmorra(msg ? { sel: id, psel: null, msg } : { sel: id, psel: null });
        }
        return;
      }
      const nodoCx = ev.target.closest("[data-cx-nodo]");
      if (nodoCx) { dialogoConexiones({ centro: leerRef(nodoCx.dataset.cxNodo), resultado: null }); return; }
      const et = ev.target.closest("[data-ver-etiqueta]");
      if (et) { ev.preventDefault(); dialogoEditar(et.dataset.verEtiqueta, et.dataset.id); return; }
      const esp = ev.target.closest && ev.target.closest(".as-ocupado[data-as-espacio]");
      if (esp && App.as) {   // un punto de interés en el plano: abre su ficha
        const pl = N.asentamiento.deLugar(App.partida.datos, App.as.id), pid = pl && pl.espacios && pl.espacios[esp.dataset.asEspacio];
        const pel = pid && App.partida.lista(App.as.lista).find((x) => x.id === pid);
        if (pel) { ev.preventDefault(); clicPuntoDeInteres(App.as.lista, pel, pl); return; }
      }
      const ab = ev.target.closest("[data-abrir-tabla]");
      if (ab) { ev.preventDefault(); cerrarMenus(); dialogoTablas(ab.dataset.abrirTabla); return; }
      const vp = ev.target.closest("[data-ver-proc]");
      if (vp) { ev.preventDefault(); alternarTiraProc(vp); return; }
      const vd = ev.target.closest("[data-ir-diario]");
      if (vd) { ev.preventDefault(); irAlDiario(vd.dataset.irDiario, vd.dataset.escena); return; }
      const ins = ev.target.closest("tr[data-insertar]");
      if (ins && !ev.target.closest("a, button")) { insertarEnEntrada(ins.dataset.insertar); return; }
      const b = ev.target.closest("button, [data-editar]");
      if (!b) return;
      const d = b.dataset;
      if (d.asPanel !== undefined) {
        ev.preventDefault();
        const P = (App.as = App.as || {}).paneles = (App.as.paneles || {});
        P[d.asPanel] = !P[d.asPanel];
        b.setAttribute("aria-pressed", P[d.asPanel] ? "true" : "false");
        const caja = document.querySelector('[data-as-caja="' + d.asPanel + '"]');
        if (caja) caja.hidden = !P[d.asPanel];
        return;
      }
      if (d.int !== undefined) {   // plano interior de un punto de interés (botones de su ficha)
        ev.preventDefault();
        const el = App.partida.lista(d.lista).find((x) => x.id === d.id);
        if (!el || App.ocupado) return;
        if (d.int === "otro" && !confirm(T("app.tirar_otro_interior_para_el_de", { nombreVisible: nombreVisible(d.lista, el) }))) return;
        if (d.int === "abrir") { abrirInterior(d.lista, el); return; }
        (async () => { if (!puedeDejarLateral()) return; if (await generarInterior(d.lista, el)) abrirInterior(d.lista, el); })();
        return;
      }
      if (d.as !== undefined) {
        ev.preventDefault();
        if (d.as === "zoom") {
          if (!App.as) return;
          if (d.paso === "ajustar") { ajustarAsentamiento(); return; }
          const z = App.as.zoom || 1;
          dialogoAsentamiento(App.as.lista, App.as.id, { zoom: Math.min(3, Math.max(0.2, d.paso === "mas" ? z * 1.25 : z / 1.25)) });
          return;
        }
        if (d.as === "ficha-nueva") {
          const pl = App.as && N.asentamiento.deLugar(App.partida.datos, App.as.id);
          if (!pl) return;
          const pz = pl.plaza || [Math.floor(pl.lado / 2), Math.floor(pl.lado / 2)];
          const fi = N.mazmorra.agregarFicha(pl, (App.mz && App.mz.fcolor) || "rojo", (App.mz && App.mz.ftam) || 2, { x: pz[0], y: pz[1] });
          App.partida.guardar();
          dialogoAsentamiento(App.as.lista, App.as.id, { fsel: fi.id, msg: T("app.ficha_agregada_en_la_plaza_arrastrala") });
          return;
        }
        // Piezas puestas a mano (panel «Piezas»).
        const asPl = App.as && N.asentamiento.deLugar(App.partida.datos, App.as.id), AS = N.asentamiento, asRe = (op) => dialogoAsentamiento(App.as.lista, App.as.id, op);
        if (d.as === "pieza") {
          const pz = (piezasAsentamiento()[Number(d.g)] || [])[1][Number(d.i)];
          asRe({ pieza: pz && !(App.as.pieza && App.as.pieza.nombre === pz.nombre) ? pz : null });
          return;
        }
        if (d.as === "pieza-no") { asRe({ pieza: null }); return; }
        if (d.as === "olisto") { asRe({ osel: null }); return; }
        if (d.as === "deshacer") {
          const pila = App.asHist && App.asHist[App.as.id];
          if (asPl && pila && pila.length) { AS.volverA(asPl, pila.pop()); App.partida.guardar(); asRe({ osel: null, msg: T("app.se_deshizo_el_ultimo_cambio") }); }
          return;
        }
        if (d.as === "omover" || d.as === "otamano" || d.as === "oquitar") {
          const ref = App.as.osel;
          if (!asPl || !AS.objeto(asPl, ref)) return;
          pasoAsentamiento(asPl);
          const ok = d.as === "omover" ? AS.moverObjeto(asPl, ref, Number(d.dx), Number(d.dy)) : d.as === "otamano" ? AS.redimensionarObjeto(asPl, ref, d.eje, Number(d.cambio)) : AS.quitarObjeto(asPl, ref);
          if (!ok) { App.asHist[App.as.id].pop(); asRe({ msg: d.as === "omover" ? T("app.no_se_puede_salir_del_plano") : T("app.no_se_puede_no_queda_mas") }); return; }
          App.partida.guardar();
          asRe(d.as === "oquitar" ? { osel: null, msg: T("app.quitado_se_puede_deshacer_desde_piezas") } : {});
          return;
        }
        const el = App.partida.lista(d.lista).find((x) => x.id === d.id);
        if (!el) return;
        if (d.as === "otro" && !confirm(T("app.tirar_otro_plano_para_el_de", { nombreVisible: nombreVisible(d.lista, el) }))) return;
        if (d.as === "generar" || d.as === "otro") generarPlanoAsentamiento(d.lista, el);
        dialogoAsentamiento(d.lista, d.id, d.as === "otro" ? { resaltar: 0 } : { zoom: null, resaltar: Number(d.espacio) || 0 });
        return;
      }
      if (d.mzPanel !== undefined) {
        ev.preventDefault();
        const P = App.mz.paneles = App.mz.paneles || {};
        P[d.mzPanel] = !P[d.mzPanel];
        b.setAttribute("aria-pressed", P[d.mzPanel] ? "true" : "false");
        const caja = document.querySelector('[data-mz-caja="' + d.mzPanel + '"]');
        if (caja) caja.hidden = !P[d.mzPanel];
        return;
      }
      if (d.mz !== undefined) {
        ev.preventDefault();
        const MZ = N.mazmorra, datos = App.partida.datos, mp = MZ.actual(datos);
        if (d.mz === "abrir") { dialogoMazmorra({ libre: false }); ajustarMazmorra(); }
        else if (d.mz === "plano") { const st = MZ.estado(datos); if (MZ.buscar(datos, d.id)) { st.actual = d.id; dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); } }
        else if (d.mz === "ver-punto") {   // desde la ficha de un punto de interés: el plano con su sala elegida
          const p = MZ.puntoDe(datos, d.id);
          if (p) { MZ.estado(datos).actual = p.mapa.id; App.partida.guardar(); dialogoMazmorra({ sel: p.el.id, libre: false }); }
        }
        else if (d.mz === "ficha") {
          const el = App.partida.lista(d.lista).find((x) => x.id === d.id);
          if (el) { const m = MZ.deLugar(datos, el, true); const st = MZ.estado(datos); st.actual = m.id; st.visto = el.id; App.partida.guardar(); dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); }
        }
        else if (d.mz === "nivel") {
          const dest = mp && MZ.niveles(datos, mp).find((x) => (x.nivel || 0) === (mp.nivel || 0) + Number(d.dir));
          // Cambiar de nivel no toca el zoom: se marca el nivel como ya ajustado para que no se reajuste solo.
          if (dest) { MZ.estado(datos).actual = dest.id; App.partida.guardar(); dialogoMazmorra({ sel: null, ajusteMapa: dest.id, ajusteCant: MZ.vista(datos, dest).elementos.length }); }
        }
        else if (d.mz === "deshacer") { const ok = mp && MZ.deshacer(mp); App.partida.guardar(); dialogoMazmorra({ sel: null, msg: ok ? T("app.se_deshizo_la_ultima_colocacion") : T("app.no_hay_nada_que_deshacer") }); repintarDiarioQuieto(); }
        else if (d.mz === "puerta-mover" || d.mz === "puerta-secreta" || d.mz === "puerta-quitar") {
          const [px, py, pd] = String(d.pos).split(",").map(Number);
          if (d.mz === "puerta-mover") {
            const q = mp && MZ.moverPuerta(mp, px, py, pd, Number(d.dx), Number(d.dy));
            if (q) App.partida.guardar();
            dialogoMazmorra(q ? { psel: q.x + "," + q.y + "," + q.d } : { msg: T("app.la_puerta_tiene_que_seguir_sobre") });
          } else if (d.mz === "puerta-secreta") { if (mp && MZ.puertaSecreta(mp, px, py, pd, !!d.si)) App.partida.guardar(); dialogoMazmorra({}); }
          else { if (mp && MZ.quitarPuerta(mp, px, py, pd, !!d.abierta)) App.partida.guardar(); dialogoMazmorra({ psel: null, msg: d.abierta ? T("app.quedo_un_paso_abierto_sin_puerta") : T("app.puerta_quitada_se_puede_deshacer") }); }
          repintarDiarioQuieto();
        }
        else if (d.mz === "borrar") { if (mp && MZ.borrar(mp, Number(d.id))) App.partida.guardar(); dialogoMazmorra({ sel: null, msg: T("app.quitado_del_mapa_se_puede_deshacer") }); repintarDiarioQuieto(); }
        else if (d.mz === "mover") { if (mp && MZ.mover(mp, Number(d.id), Number(d.dx), Number(d.dy))) App.partida.guardar(); dialogoMazmorra({}); repintarDiarioQuieto(); }
        else if (d.mz === "girar") { if (mp && MZ.girar(mp, Number(d.id))) App.partida.guardar(); dialogoMazmorra({}); repintarDiarioQuieto(); }
        else if (d.mz === "tamano") {
          const ok = mp && MZ.redimensionar(mp, Number(d.id), d.eje, Number(d.cambio));
          if (ok) App.partida.guardar();
          dialogoMazmorra({ msg: ok ? "" : T("app.no_se_puede_achicar_mas") });
          repintarDiarioQuieto();
        }
        else if (d.mz === "pieza") {
          const pz = ((piezasMazmorra(mp && N.interior && N.interior.es(datos, mp))[Number(d.g)] || [])[1] || [])[Number(d.i)];
          dialogoMazmorra({ pieza: pz && !(App.mz.pieza && App.mz.pieza.nombre === pz.nombre) ? pz : null });
        }
        else if (d.mz === "pieza-no") dialogoMazmorra({ pieza: null });
        else if (d.mz === "ficha-nueva") { if (mp) { const fi = MZ.agregarFicha(mp, App.mz.fcolor || "rojo", App.mz.ftam || 2); App.partida.guardar(); dialogoMazmorra({ fsel: fi.id, msg: T("app.ficha_agregada_arrastrala_adonde") }); repintarDiarioQuieto(); } }
        else if (d.mz === "nuevo") { MZ.nuevo(datos, ""); App.partida.guardar(); dialogoMazmorra({ sel: null, msg: T("app.mapa_nuevo_vacio_la_proxima_sala") }); }
        else if (d.mz === "zoom" && d.paso === "uno") {
          // 100 % y centrado en «Estás acá» (si este nivel no lo tiene, en el medio del plano).
          dialogoMazmorra({ zoom: 1, zoomManual: true });
          const n = $(".mz-lienzo"), sv = n && n.querySelector("svg");
          const obj = n && (n.querySelector(".mz-aqui") || sv);
          if (obj) { const r = obj.getBoundingClientRect(), rn = n.getBoundingClientRect(); n.scrollLeft = n.scrollLeft + (r.left + r.width / 2 - rn.left) - n.clientWidth / 2; n.scrollTop = n.scrollTop + (r.top + r.height / 2 - rn.top) - n.clientHeight / 2; }
        }
        else if (d.mz === "zoom" && d.paso === "ajustar") { App.mz.zoomManual = false; ajustarMazmorra(); }
        else if (d.mz === "candado") dialogoMazmorra({ libre: !App.mz.libre });
        else if (d.mz === "generar") { if (mp) generarMazmorra(mp); }
        else if (d.mz === "ver") { const gen = mp && MZ.generada(datos, mp); if (gen) { gen.ver = !gen.ver; App.partida.guardar(); dialogoMazmorra({ sel: null, msg: gen.ver ? T("app.se_ve_toda_la_mazmorra_lo") : T("app.lo_que_no_exploraste_vuelve_a") }); repintarDiarioQuieto(); } }
        else if (d.mz === "zoom") { const z = (App.mz && App.mz.zoom) || 1; dialogoMazmorra({ zoomManual: true, zoom: Math.min(3, Math.max(0.3, d.paso === "mas" ? z * 1.25 : z / 1.25)) }); }
        return;
      }
      if (d.cx !== undefined) {
        ev.preventDefault();
        if (d.cx === "emparejar") dialogoRevisarEmparejados();
        else if (d.cx === "abrir") dialogoConexiones(d.lista ? { centro: { lista: d.lista, id: d.id }, resultado: null } : { resultado: null });
        else if (d.cx === "centrar") dialogoConexiones({ centro: { lista: d.lista, id: d.id }, resultado: null });
        else if (d.cx === "ficha") { if (App.cx && App.cx.centro) dialogoEditar(App.cx.centro.lista, App.cx.centro.id); }
        else if (d.cx === "borrar") { CX.borrar(App.partida, d.id); dialogoConexiones({ resultado: null, msg: T("app.conexion_quitada") }); }
        else if (d.cx === "elegir") { elegirPorConexion(); dialogoConexiones(); }
        return;
      }
      if (d.lateralAtras !== undefined) atrasLateral();
      else if (d.lateralCerrar !== undefined) cerrarLateral();
      else if (d.agregarLista !== undefined) { ev.preventDefault(); dialogoAgregar(d.agregarLista); } // dentro de un <summary>: que no pliegue
      else if (d.tachadosLista !== undefined) { // dentro de un <summary>: que no pliegue
        ev.preventDefault();
        const o = Object.assign({}, App.prefs.ocultarTachados);
        if (o[d.tachadosLista]) delete o[d.tachadosLista]; else o[d.tachadosLista] = true;
        App.prefs.ocultarTachados = o;
        guardarPreferencias();
        pintarPanel();
      }
      else if (d.expandir !== undefined) { ev.preventDefault(); expandirSeccion(d.expandir); } // dentro de un <summary>: que no pliegue
      else if (d.ctxAbrir !== undefined) dialogoContexto({ sel: d.ctxAbrir, borrando: null });
      else if (d.ctxNueva !== undefined) { const n = App.partida.agregarContexto({ titulo: "", texto: "" }); dialogoContexto({ sel: n.id, borrando: null, enfocar: true }); }
      else if (d.ctxMover !== undefined) { App.partida.moverContexto(d.ctxMover, Number(d.delta)); dialogoContexto(); }
      else if (d.ctxBorrar !== undefined) dialogoContexto({ borrando: d.ctxBorrar });
      else if (d.ctxBorrarNo !== undefined) dialogoContexto({ borrando: null });
      else if (d.ctxBorrarOk !== undefined) { App.partida.borrarContexto(d.ctxBorrarOk); dialogoContexto({ sel: null, borrando: null }); }
      else if (d.ctxMarcar !== undefined) {
        const n = App.partida.notasContexto().find((x) => x.id === d.ctxMarcar);
        const r = n ? N.interprete.sugerirMarcas(n.texto, App.contenido, App.partida) : null;
        if (r) {
          const antes = n.texto;
          App.partida.editarContexto(n.id, { texto: r.texto });
          for (const m of r.marcas) App.partida.mencionar(m.lista, m.nombre);
          // Si el registro tiene esa misma nota, también queda con los símbolos.
          const ent = App.partida.datos.diario.slice().reverse().find((x) => x.tipo === "contexto" && x.notaId === n.id && x.texto === antes);
          if (ent) { ent.texto = r.texto; App.partida.cambio(); pintarDiario(); }
        }
        dialogoContexto({ msg: T("app.simbolos_agregados_2") });
      }
      else if (d.ctxMarcarNo !== undefined) { const n = App.partida.notasContexto().find((x) => x.id === d.ctxMarcarNo); App.ctx.ignoradas = Object.assign({}, App.ctx.ignoradas, { [d.ctxMarcarNo]: n ? n.texto : "" }); dialogoContexto(); }
      else if (d.ctxAnotar !== undefined) { App.partida.agregar(d.ctxAnotar, { nombre: d.nombre }); dialogoContexto(); }
      else if (d.ctxOmitir !== undefined) { if (App.pedirCtx) App.pedirCtx.fin(null); cerrarDialogo(); }
      else if (d.confirmar !== undefined) confirmar();
      else if (d.cancelar !== undefined) { App.interp = null; pintarInterpretacion(); entrada.focus(); }
      else if (d.usarPrevia !== undefined) usarPrevia();
      else if (d.cancelarPregunta !== undefined) cancelarPregunta();
      else if (d.otraTabla !== undefined) pintarPregunta(true);
      else if (d.volverOpciones !== undefined) pintarPregunta(false);
      else if (d.responder !== undefined) responder(d.responder);
      else if (d.responderLibre !== undefined) responder(($("#respuesta-libre").value || "").trim(), true);
      else if (b.id === "enviar-nota") enviar(true);
      else if (d.fijar !== undefined) alternarFijo(Number(d.fijar));
      else if (d.mover !== undefined) { App.moviendo = App.moviendo === Number(d.mover) ? null : Number(d.mover); pintarAtajos(); }
      else if (d.vistaAtajos !== undefined) cambiarVistaAtajos(d.vistaAtajos);
      else if (d.retirar !== undefined) {
        const e = App.partida.entradaDiario(d.retirar);
        if (e && e.interp && !App.ocupado) ejecutarInterp(U.clonar(e.interp), { reemplaza: e.id, forzar: true });
      }
      else if (d.aprender !== undefined) cambiarAprendizaje(d.aprender, d.valor === "1");
      else if (d.editarNota !== undefined) abrirEditorNota(d.editarNota, "editar");
      else if (d.notaSobre !== undefined) abrirEditorNota(d.notaSobre, "agregar");
      else if (d.interpretar !== undefined) abrirEditorNota(d.interpretar, "interpretar");
      else if (d.ia !== undefined) accionIA(d.ia, d.id);
      else if (d.borrarSignificado !== undefined) {
        if (confirm(T("app.borrar_esta_interpretacion_la_tirada"))) { App.partida.borrarSignificado(d.borrarSignificado); repintarDiarioQuieto(); }
      }
      else if (d.reabrirEscena !== undefined) { App.partida.reabrirEscena(Number(d.reabrirEscena)); pintarDiario(); }
      else if (d.botonEntrada !== undefined) {
        const e = App.partida.entradaDiario(d.botonEntrada);
        const g = e && e.botones ? e.botones[Number(d.g)] : null;
        const bt = g && g.botones ? g.botones[Number(d.b)] : null;
        if (bt) {
          // Con el nombre de hoy de cada elemento nombrado (por si se renombró después de dejar el botón).
          const parametros = Object.assign({}, bt.parametros);
          for (const [k, r] of Object.entries(bt.refs || {})) {
            const el = App.partida.lista(r.lista).find((x) => x.id === r.id);
            if (el) parametros[k] = App.partida.nombreUnico(r.lista, el);
          }
          // Lo escrito en el cuadro del grupo (`con_texto`), si hay: va arriba del resultado, como lo que hace el jugador.
          const clave = d.botonEntrada + ":" + d.g;
          const campo = g.con_texto ? b.closest(".botones-resultado").querySelector("[data-texto-botones]") : null;
          const textoJugador = ((campo ? campo.value : (App.textosBotones || {})[clave]) || "").trim();
          if (App.textosBotones) delete App.textosBotones[clave];
          lanzarAccion(Object.assign({}, bt, { parametros, texto_jugador: textoJugador || undefined }));
        }
      }
      else if (d.pistas !== undefined) alternarPistas(d.pistas);
      else if (d.plegado !== undefined) alternarPlegado(d.plegado, Number(d.g));
      else if (d.pistasCopiar !== undefined) {
        copiarTexto(textoPistas(d.pistasCopiar), (ok) => { b.textContent = ok ? T("app.copiado") : T("app.no_se_pudo_copiar"); setTimeout(() => { b.textContent = T("app.copiar_como_texto"); }, 1800); });
      }
      else if (d.pistasMas !== undefined) pistasTirarMas(Number(d.pistasMas), d.entrada);
      else if (d.cancelarNota !== undefined) abrirEditorNota(null);
      else if (d.tirar !== undefined) tirarPendiente(d.tirar, false);
      else if (d.soltar !== undefined) soltarRetenida(d.soltar);
      else if (d.reroll !== undefined) {
        // Otra tirada en la misma tabla, debajo; la anterior queda en el diario.
        // Pedido del jugador (2026-12-16): si la tirada dibujó en el plano de una mazmorra (una sala, un pasillo…), no se tira
        // otra desde lo nuevo (era abrir la puerta siguiente): se saca lo que dibujó y se vuelve a tirar desde el mismo lugar;
        // la anterior queda tachada, como al corregir la etiqueta.
        const e = App.partida.entradaDiario(d.reroll);
        if (e && e.interp && !App.ocupado) {
          const it = U.clonar(e.interp);
          it.contexto = null; // la nota previa ya está en el diario: no repetirla
          const enPlano = !!(e.mazmorra && N.mazmorra && N.mazmorra.deshacible(App.partida.datos, e.mazmorra));
          // Lo escrito en los carteles de texto vuelve precargado, y lo que la tirada marcó para mantener se mantiene.
          ejecutarInterp(it, { forzar: true, libres: e.libres || null, conservados: e.conservados || null, reemplaza: enPlano ? e.id : undefined });
        }
      }
      else if (d.descartarSugerencia !== undefined) descartarSugerencia(b.closest("form"));
      else if (d.moverSug !== undefined) aceptarSugerencia(b.closest("form"), b);
      else if (d.buscarMenu !== undefined) alternarBuscaMenu();
      else if (d.tirarTablaMenu !== undefined) {
        const t = App.contenido.tablas[d.tirarTablaMenu];
        if (t && !App.ocupado) {
          if (App.buscaMenu) { App.buscaMenu.abierto = false; App.buscaMenu.q = ""; pintarAtajos(); }
          correr(t.id, { texto: "" }, { texto: "$" + t.nombre, interpretacion: T("app.tabla_3", { nombre: t.nombre }) });
        }
      }
      else if (d.atajo !== undefined) {
        cerrarMenus();
        if (App.buscaMenu && App.buscaMenu.abierto) { App.buscaMenu.abierto = false; App.buscaMenu.q = ""; pintarAtajos(); }
        lanzarAtajo(Number(d.atajo));
      }
      else if (d.barra !== undefined) moverBarra(d.barra, d.id, d.campo, Number(d.delta));
      else if (d.valor !== undefined) {
        const def = App.contenido.estado.valores[d.valor];
        App.partida.fijarValor(d.valor, App.partida.valor(d.valor, def) + Number(d.delta), def);
      }
      else if (d.cerrar !== undefined) {
        const el = App.partida.lista(d.cerrar).find((x) => x.id === d.id);
        App.partida.editar(d.cerrar, d.id, { cerrado: !el.cerrado });
      }
      else if (d.editar !== undefined) dialogoEditar(d.editar, d.id);
      else if (d.borrar !== undefined) { if (confirm(preguntaBorrarDiario(d.borrar))) { App.partida.borrarDelDiario(d.borrar); pintarDiario(); } }
      else if (d.sinEscena !== undefined) {
        if (d.sinEscena === "contexto") abrirDialogo("<h2>" + T("app.contexto_nuevo") + '</h2><form class="sin-escena-ctx"><label>' + T("app.titulo_del_contexto") + '<input name="titulo" required autocomplete="off"></label><blockquote>' + esc(App.sinEscena) + '</blockquote><div class="fila"><button class="primario">' + T("app.crear") + '</button> <button type="button" data-cerrar-dialogo>' + T("app.cancelar") + "</button></div></form>", (c) => c.querySelector("input").focus());
        else resolverSinEscena(d.sinEscena);
      }
      else if (d.cerrarDialogo !== undefined) cerrarDialogo();
      else if (d.bienvenida !== undefined) preguntarEjemplo(N.ayuda.bienvenida.preguntas[Number(d.bienvenida)]);
      else if (d.accion === "partidas") dialogoPartidas();
      else if (d.accion === "paquetes") dialogoPaquetes();
      else if (d.accion === "opciones") dialogoOpciones();
      else if (d.accion === "tablas") dialogoTablas();
      else if (d.accion === "ayuda") dialogoAyuda();
      else if (d.accion === "guias") N.ayuda.dialogo();
      else if (d.accion === "exportar") {
        const n = App.partida.datos.nombre.replace(/[^\p{L}\p{N}_-]+/gu, "-");
        descargar("the-adventure-table-" + n + "-" + new Date().toISOString().slice(0, 10) + ".json", App.partida.exportar());
      }
      else if (d.accion === "exportar-aprendizaje") descargar("the-adventure-table-correcciones-" + (N.idioma.partida === "es" ? "" : N.idioma.partida + "-") + new Date().toISOString().slice(0, 10) + ".json", N.aprendizaje.exportar());
      else if (d.accion === "olvidar-todo") { if (confirm(T("app.olvidar_todas_las_correcciones"))) { N.aprendizaje.borrarTodo(); dialogoOpciones(); } }
      else if (d.olvidar) { N.aprendizaje.borrar(d.olvidar); dialogoOpciones(); }
      else if (d.accion === "importar-partida") elegirArchivo((t) => importarPartida(t));
      else if (d.accion === "importar-paquete") elegirArchivo((t) => {
        const p = N.paquetes.importar(t);
        if (!App.partida.datos.paquetes.includes(p.id)) App.partida.datos.paquetes.push(p.id);
        App.partida.guardar();
        reconstruir();
        dialogoPaquetes();
      });
      else if (d.abrirPartida) { usarPartida(N.Partida.abrir(d.abrirPartida)); cerrarDialogo(); }
      else if (d.respaldoPartida) { const t = N.almacen.leer("narrador.respaldo." + d.respaldoPartida); if (t) descargar("narrador-copia-de-antes-" + d.respaldoPartida + ".json", t); }
      else if (d.borrarPartida) {
        if (confirm(T("app.mandar_esta_partida_a_la_papelera"))) { N.Partida.borrar(d.borrarPartida); liberado(); }
      }
      else if (d.restaurarPapelera) {
        if (!N.Partida.restaurar(d.restaurarPapelera)) alert(T("app.no_se_pudo_restaurar_ya_hay"));
        liberado();
      }
      else if (d.borrarPapelera) {
        const p = N.Partida.listarPapelera().find((x) => x.id === d.borrarPapelera);
        if (p && confirm(T("app.borrar_para_siempre_no_se_puede", { nombre: p.nombre }) + (p.lugar === "carpeta" ? "\n\n" + T("app.se_borran_su_archivo_de_la") : ""))) borrarDePapelera([p.id]);
      }
      else if (d.vaciarPapelera !== undefined) {
        const ps = N.Partida.listarPapelera();
        if (ps.length && confirm(T("app.vaciar_la_papelera_se_borran_para", { x: (ps.length === 1 ? T("app.1_partida") : T("app.partidas_2", { nPs: ps.length })) }))) borrarDePapelera(ps.map((p) => p.id));
      }
      else if (d.copiasPartida) dialogoCopiasAuto(d.copiasPartida);
      else if (d.copiasAuto) ponerCopiasAuto(d.copiasAuto, d.si === "si");
      else if (d.restaurarCopia) restaurarCopiaAuto(d.archivo, d.fecha);
      else if (d.descargarCopia) descargarCopiaAuto(d.descargarCopia);
      else if (d.volverPartidas !== undefined) dialogoPartidas();
      else if (d.moverPartida) moverPartida(d.moverPartida, d.a);
      else if (d.elegirCarpeta !== undefined) elegirCarpeta();
      else if (d.permisoCarpeta !== undefined) darPermisoCarpeta();
      else if (d.reintentarGuardado !== undefined) N.almacen.reintentar();
      else if (d.olvidarCarpeta !== undefined) N.almacen.olvidarCarpeta().then(() => dialogoPartidas(), (e) => alert(e.message));
      else if (d.borrarRespaldo !== undefined) {
        if (confirm(T("app.borrar_la_copia_de_antes_del"))) { N.almacen.quitar("narrador.respaldo." + d.borrarRespaldo); liberado(); }
      }
      else if (d.borrarAprendizaje !== undefined) {
        if (confirm(T("app.borrar_lo_aprendido_de_tus_correcciones"))) { N.almacen.quitar(d.borrarAprendizaje); liberado(); }
      }
      else if (d.verEspacio !== undefined) { dialogoPartidas(); const e = $("#espacio-usado"); if (e) { e.open = true; e.scrollIntoView({ block: "start" }); } }
      else if (d.editarPaquete) abrirEditorPaquete(d.editarPaquete);
      else if (d.exportarPaquete) descargar(d.exportarPaquete + ".js", N.paquetes.exportar(d.exportarPaquete), "text/javascript");
      else if (d.restaurarPaquete) {
        if (confirm(T("app.descartar_tu_version_de_y_volver", { restaurarPaquete: d.restaurarPaquete }))) {
          N.paquetes.restaurar(d.restaurarPaquete);
          reconstruir();
          dialogoPaquetes();
        }
      }
      else if (d.subir || d.bajar) {
        const l = App.partida.datos.paquetes, id = d.subir || d.bajar, i = l.indexOf(id), j = d.subir ? i + 1 : i - 1; // la lista guardada va al revés de lo que se ve
        if (i >= 0 && j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; App.partida.guardar(); reconstruir(); dialogoPaquetes(); }
      }
      else if (d.borrarPaquete) {
        if (confirm(T("app.quitar_el_paquete_de_este_navegador", { borrarPaquete: d.borrarPaquete }))) {
          const reemplazaba = (N.paquetes.disponibles.get(d.borrarPaquete) || { datos: {} }).datos.reemplaza;
          N.paquetes.borrarImportado(d.borrarPaquete);
          // Que la partida no quede apuntando a un paquete que ya no está: vuelve al que la copia reemplazaba.
          const l = App.partida.datos.paquetes, i = l.indexOf(d.borrarPaquete);
          if (i >= 0) {
            if (reemplazaba && N.paquetes.disponibles.has(reemplazaba) && !l.includes(reemplazaba)) l[i] = reemplazaba; else l.splice(i, 1);
            App.partida.guardar();
          }
          reconstruir();
          dialogoPaquetes();
        }
      }
      else if (d.restablecer !== undefined) { App.partida.datos.opciones = {}; App.partida.guardar(); dialogoOpciones(); }
      else if (d.tirarTabla) { cerrarDialogo(); correr(d.tirarTabla, { texto: "" }, { texto: "", interpretacion: T("app.tirada_en_tabla") }); }
      else if (d.mapa !== undefined) {
        if (d.mapaCab) ev.preventDefault();   // en el título de la sección: que no la pliegue
        const cfgM = configMapa(d.mapa);
        if (cfgM.ultimoLote) delete cfgM.ultimoLote.confirmando;   // una confirmación que quedó a medias no se arrastra
        dialogoMapa(d.mapa);
        N.ayuda.evento("mapa-abierto", { lista: d.mapa });
      }
      else if (d.generarMapa !== undefined) dialogoGenerarMapa(d.generarMapa);
      else if (d.completar !== undefined) {
        const m = b.closest(".dlg-mapa");
        if (!m || App.ocupado) return;
        const terr = $("#mapa-info select[data-mapa-terreno]"), lista = m.dataset.lista;
        App.ocupado = true;
        completarCasilla(lista, d.completar, d.item, terr ? terr.value : d.terreno || null)
          .then((msg) => { App.ocupado = false; dialogoMapa(lista, d.completar, msg); })
          .catch((e) => { App.ocupado = false; alert(T("app.no_se_pudo_completar_la_casilla", { message: e.message })); });
      }
      else if (d.completarAccion !== undefined) {
        // «Tirar y entrar» en una casilla sin anotar: se completa la casilla y se corre la acción del paquete sobre ella.
        const m = b.closest(".dlg-mapa");
        if (!m || App.ocupado) return;
        const lista = m.dataset.lista, k = m.dataset.sel, def = App.contenido.estado.listas[lista];
        const a = (def.mapa.al_llegar_acciones || [])[Number(d.completarAccion)];
        const terr = $("#mapa-info select[data-mapa-terreno]");
        if (!a || !a.procedimiento) return;
        App.ocupado = true;
        completarCasilla(lista, k, null, terr ? terr.value : d.terreno || null)
          .then((msg) => {
            App.ocupado = false;
            const celda = celdasMapa(lista).celdas.get(k);
            if (!celda) { dialogoMapa(lista, k, msg); return; }
            App.partida.mencionar(lista, App.partida.nombreUnico(lista, celda.items[0]), celda.items[0].id);
            cerrarDialogo();
            correr(a.procedimiento, Object.assign({ texto: "" }, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
          })
          .catch((e) => { App.ocupado = false; alert(T("app.no_se_pudo_completar_la_casilla", { message: e.message })); });
      }
      else if (d.zoom !== undefined) { const m = b.closest(".dlg-mapa"); if (m) cambiarZoom(m.dataset.lista, d.zoom); }
      else if (d.mapaPanel !== undefined) alternarPanelMapa(d.mapaPanel);
      else if (d.irAqui !== undefined) { const m = b.closest(".dlg-mapa"); if (m) centrarEnAqui(m.dataset.lista); }
      else if (d.moverme !== undefined) {
        const m = b.closest(".dlg-mapa");
        if (m && !App.ocupado) {
          const lista = m.dataset.lista;
          App.ocupado = true;
          moverseA(lista, d.moverme)
            .then((n) => { App.ocupado = false; dialogoMapa(lista, d.moverme, n ? T("app.el_mapa_crecio_casilla_s_nueva", { n }) : undefined); N.ayuda.evento("ubicacion-cambiada", { lista }); })
            .catch((e) => { App.ocupado = false; alert(T("app.no_se_pudo_mover", { message: e.message })); });
        }
      }
      else if (d.accionFicha !== undefined) {
        const def = App.contenido.estado.listas[d.lista], el = App.partida.lista(d.lista).find((x) => x.id === d.id);
        const a = def && (def.acciones || [])[Number(d.accionFicha)];
        const caja = b.closest(".acciones-ficha-caja"), nota = caja && caja.querySelector("[data-nota-accion]");
        if (a && el && !App.ocupado) { cerrarDialogo(); lanzarAccionFicha(d.lista, el, a, nota ? nota.value : ""); }
      }
      else if (d.accionMz !== undefined) {
        // Desde el plano de una mazmorra: el plano queda abierto al lado y se repinta; el resultado sale en el diario (con el plano chico).
        const mapa = N.mazmorra.actual(App.partida.datos), l = mapa && lugarDeMazmorra(mapa);
        const a = l && (App.contenido.estado.listas[l.lista].acciones || [])[Number(d.accionMz)];
        if (a && !App.ocupado) {
          cerrarDialogo();
          if (l.el) lanzarAccionFicha(l.lista, l.el, a);
          else lanzarAccion(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }));
        }
      }
      else if (d.entrarMz !== undefined) {
        // «Entrar en la mazmorra» (desde la casilla del mapa): la ficha de la mazmorra y, encima, su plano.
        const el = App.partida.lista(d.entrarMz).find((x) => x.id === d.id);
        if (el) {
          dialogoEditar(d.entrarMz, el.id);
          const m = N.mazmorra.deLugar(App.partida.datos, el, true), st = N.mazmorra.estado(App.partida.datos);
          st.actual = m.id; st.visto = el.id;
          // Al entrar por primera vez, el jugador queda en lo primero que se ve del plano de entrada (la entrada).
          const raiz = N.mazmorra.raiz(App.partida.datos, m);
          if (!raiz.aqui) {
            const pri = raiz.elementos.find((e) => !N.mazmorra.oculto(App.partida.datos, raiz, e, true));
            if (pri) N.mazmorra.ponerAqui(App.partida.datos, raiz, pri.id);
          }
          App.partida.guardar();
          dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra();
        }
      }
      else if (d.accionMapa !== undefined) {
        // Una acción al llegar (ej. «Entrar en la casilla»): el mapa queda abierto al lado; el resultado sale en el diario.
        const m = b.closest(".dlg-mapa"), def = m && App.contenido.estado.listas[m.dataset.lista];
        const a = def && (def.mapa.al_llegar_acciones || [])[Number(d.accionMapa)];
        if (a && (a.procedimiento || a.intencion) && !App.ocupado) {
          // Lo que hay en la casilla elegida pasa a ser el último mencionado (puede no ser donde estás, ej. «Entrar en la casilla»).
          const celda = celdasMapa(m.dataset.lista).celdas.get(m.dataset.sel);
          // Con `intencion` (ej. «Buscar lugar») corre como el botón de la ficha: la casilla es el lugar y se eligen los parámetros que falten.
          if (!a.procedimiento && celda) { cerrarDialogo(); lanzarAccionFicha(m.dataset.lista, celda.items[0], a); return; }
          if (celda) App.partida.mencionar(m.dataset.lista, App.partida.nombreUnico(m.dataset.lista, celda.items[0]), celda.items[0].id);
          const mzCasilla = celda ? nombreMazmorraEn(m.dataset.lista, celda.items[0]) : "";   // para «Cambiar mazmorra»
          cerrarDialogo();
          if (!a.procedimiento) return;
          correr(a.procedimiento, Object.assign({ texto: "" }, mzCasilla ? { mazmorra: mzCasilla } : {}, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
        }
      }
      else if (d.deshacerLote !== undefined || d.deshacerNo !== undefined) {
        // Primer clic: pide confirmación en el mismo diálogo; «Cancelar» la quita.
        const m = b.closest(".dlg-mapa"), cfg = m && configMapa(m.dataset.lista);
        if (cfg && cfg.ultimoLote) { cfg.ultimoLote.confirmando = d.deshacerLote !== undefined; dialogoMapa(m.dataset.lista, m.dataset.sel); }
      }
      else if (d.deshacerOk !== undefined) {
        const m = b.closest(".dlg-mapa");
        if (m) {
          const lista = m.dataset.lista, cfg = configMapa(lista), l = cfg.ultimoLote;
          const n = App.partida.quitarLote(lista, d.deshacerOk);
          if (N.mazmorra) N.mazmorra.quitarGenerados(App.partida.datos, d.deshacerOk, (id) => App.partida.lista(lista).some((x) => x.id === id));
          // Se vuelve al tamaño de mapa y a la configuración de generación que había antes (o a ninguno). La ubicación (📍)
          // vuelve a la de por defecto solo si su casilla era de lo deshecho.
          if (l && l.tamAntes) cfg.tam = l.tamAntes; else delete cfg.tam;
          if (l && l.generacionAntes) cfg.generacion = l.generacionAntes; else delete cfg.generacion;
          delete cfg.ultimoLote;
          if (!cfg.aqui || !celdasMapa(lista).celdas.has(cfg.aqui)) { delete cfg.aqui; delete cfg.aquiId; }
          App.partida.cambio();
          dialogoMapa(lista, null, n ? T("app.se_borraron_casilla_s_y_el", { n }) : T("app.se_quito_el_mapa_generado"));
        }
      }
      else if (d.quitarAnotCtx !== undefined) {
        const f = $("#form-contexto");
        if (f && confirm(T("app.borrar_esta_nota_no_se_puede"))) {
          App.partida.quitarAnotacionContexto(f.dataset.id, d.quitarAnotCtx);
          pintarDiario();
          dialogoContexto({ sel: f.dataset.id });
        }
      }
      else if (d.quitarAnotacion !== undefined) {
        const f = $("#form-editar");
        if (f && confirm(T("app.borrar_esta_nota_no_se_puede"))) {
          App.partida.quitarAnotacion(f.dataset.lista, f.dataset.id, d.quitarAnotacion);
          dialogoEditar(f.dataset.lista, f.dataset.id);
        }
      }
      else if (d.quitarRegistro !== undefined) {
        const f = $("#form-registro");
        if (f) { App.partida.quitarRegistro(f.dataset.lista, f.dataset.id, d.quitarRegistro); dialogoEditar(f.dataset.lista, f.dataset.id); }
      }
      else if (d.quitarElemento !== undefined) {
        const f = $("#form-editar");
        // Al borrarlo, la ficha vuelve sola a la anterior (o se cierra): ver refrescarLateral.
        if (confirm(T("app.borrar_del_todo_para_sacarlo_de"))) { delete f.dataset.sucio; App.partida.quitar(f.dataset.lista, f.dataset.id); }
      }
    });

    document.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.paquete) {
        const l = App.partida.datos.paquetes;
        if (t.checked && !l.includes(t.dataset.paquete)) l.push(t.dataset.paquete);
        if (!t.checked) App.partida.datos.paquetes = l.filter((x) => x !== t.dataset.paquete);
        App.partida.guardar();
        reconstruir();
        dialogoPaquetes();
      } else if (t.dataset.mzMapa !== undefined) {
        N.mazmorra.estado(App.partida.datos).actual = t.value;
        App.partida.guardar();
        dialogoMazmorra({ sel: null });
      } else if (t.dataset.cxCentro !== undefined) {
        dialogoConexiones({ centro: leerRef(t.value), resultado: null });
      } else if (t.dataset.cxModo !== undefined) {
        dialogoConexiones({ modo: t.value });
      } else if (t.dataset.cxProf !== undefined) {
        dialogoConexiones({ prof: Number(t.value) === 2 ? 2 : 1 });
      } else if (t.dataset.cxFiltroLista !== undefined) {
        dialogoConexiones({ filtroLista: t.value, resultado: null });
      } else if (t.dataset.cxFiltroTipo !== undefined) {
        dialogoConexiones({ filtroTipo: t.value, resultado: null });
      } else if (t.dataset.cxFuerza !== undefined) {
        cambiarConexion(t.dataset.a, t.dataset.b, { fuerza: Number(t.value) });
        dialogoConexiones({ resultado: null });
      } else if (t.dataset.cxTipo !== undefined) {
        cambiarConexion(t.dataset.a, t.dataset.b, { tipo: t.value });
        dialogoConexiones({ resultado: null });
      } else if (t.dataset.verTabla !== undefined) {
        dialogoTablas(t.value);
      } else if (t.dataset.mapaCfg) {
        const m = t.closest(".dlg-mapa");
        if (m) { configMapa(m.dataset.lista)[t.dataset.mapaCfg] = t.type === "checkbox" ? t.checked : t.value; App.partida.cambio(); dialogoMapa(m.dataset.lista, m.dataset.sel); }
      } else if (t.dataset.mapaVisto) {
        // Descubrir al recorrer: cambiar a mano qué se sabe de una casilla.
        const m = t.closest(".dlg-mapa");
        if (m) {
          const cfg = configMapa(m.dataset.lista);
          cfg.conocidas = cfg.conocidas || {};
          if (t.value) cfg.conocidas[t.dataset.mapaVisto] = t.value; else delete cfg.conocidas[t.dataset.mapaVisto];
          App.partida.cambio();
          dialogoMapa(m.dataset.lista, m.dataset.sel);
        }
      } else if (t.dataset.mapaSaber) {
        // Cambiar qué se sabe de una casilla desde el mapa.
        const m = t.closest(".dlg-mapa");
        const def = m && App.contenido.estado.listas[m.dataset.lista];
        const el = def && App.partida.lista(m.dataset.lista).find((x) => x.id === t.dataset.mapaSaber);
        if (el) {
          App.partida.editar(m.dataset.lista, el.id, { campos: Object.assign({}, el.campos, { [def.mapa.color_por]: t.value }) });
          dialogoMapa(m.dataset.lista, m.dataset.sel);
        }
      } else if (t.dataset.relLista) {
        // Relación cambiada desde el panel (ej. la de un PNJ con el único PJ): ofrece lo mismo en la otra ficha.
        const lista = t.dataset.relLista, el = App.partida.lista(lista).find((x) => x.id === t.dataset.id);
        const cd = el && ((App.contenido.estado.listas[lista] || {}).campos || {})[t.dataset.campo];
        if (el && cd) {
          const antes = Object.assign({}, el.campos || {});
          const rel = Object.assign({}, U.esObjeto(antes[t.dataset.campo]) ? antes[t.dataset.campo] : {});
          if (t.value === String(cd.defecto || "")) delete rel[t.dataset.con]; else rel[t.dataset.con] = t.value;
          const campos = Object.assign({}, el.campos, { [t.dataset.campo]: rel });
          App.partida.editar(lista, el.id, { nombre: el.nombre, campos });
          const recip = reciprocosPosibles(lista, el.id, antes, campos);
          if (recip.length) dialogoReciprocos(lista, el.id, recip);
        }
      } else if (t.dataset.campoLista) {
        // Campo editado desde el panel (ej. el tipo de un lugar).
        const el = App.partida.lista(t.dataset.campoLista).find((x) => x.id === t.dataset.id);
        if (el) {
          const sinc = seguirTerreno(t.dataset.campoLista, el, el.campos || {}, Object.assign({}, el.campos, { [t.dataset.campo]: t.value }), el.nombre);
          App.partida.editar(t.dataset.campoLista, el.id, { nombre: sinc.nombre, campos: sinc.campos });
        }
      }
    });

    // Ctrl+Enter guarda la nota que se está escribiendo en el diario; Escape la cancela.
    document.addEventListener("keydown", (ev) => {
      const f = ev.target && ev.target.closest && ev.target.closest(".form-nota-diario");
      if (!f) return;
      if (ev.key === "Escape") { ev.preventDefault(); abrirEditorNota(null); }
      else if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); guardarNotaDiario(f); }
    });

    document.addEventListener("submit", (ev) => {
      const f = ev.target;
      if (f.closest("#lateral-contenido")) delete f.dataset.sucio;   // lo que se envía ya no está «sin guardar»
      if (f.classList.contains("form-nota-diario")) { ev.preventDefault(); guardarNotaDiario(f); return; }
      if (f.classList.contains("agregar")) {
        ev.preventDefault();
        const nombre = f.nombre.value.trim();
        const enLateral = !!f.closest("#lateral"); // el formulario del panel y el de su sección abierta al lado (⤢) son el mismo
        let nuevoEl = null;
        if (nombre) {
          const antes = App.partida.ultimo(f.dataset.lista);
          nuevoEl = App.partida.agregar(f.dataset.lista, { nombre, notas: f.notas ? f.notas.value : "", campos: leerCampos(f, f.dataset.lista) });
          ligarSiEnMazmorra(f.dataset.lista, nuevoEl, antes);   // si estás en una mazmorra, queda en la sala donde estás
          pintarDiario(); // los selectores de PNJ de las etiquetas ofrecen el nuevo
          alAgregar(f.dataset.lista, nuevoEl);
        }
        if (f.dataset.cerrar) {
          // «Agregar a…» deja en su lugar la ficha del nuevo (así «Atrás» no vuelve al formulario vacío).
          if (nuevoEl) reemplazarLateral(() => dialogoEditar(f.dataset.lista, nuevoEl.id)); else f.nombre.focus();
          return;
        }
        const sel = "form.agregar[data-lista='" + f.dataset.lista + "'] input";
        const nuevo = $(sel, enLateral ? $("#lateral") : $("#panel"));
        if (nuevo) nuevo.focus();
      } else if (f.classList.contains("sin-escena-ctx")) {
        ev.preventDefault();
        resolverSinEscena("contexto", f.titulo.value);
      } else if (f.classList.contains("ctx-nueva")) {
        ev.preventDefault();
        const n = App.partida.agregarContexto({ titulo: f.titulo.value, texto: "" });
        dialogoContexto({ sel: n.id, borrando: null, enfocar: !f.titulo.value.trim() });
        const t = $("#form-contexto textarea");
        if (t && f.titulo.value.trim()) t.focus();
      } else if (f.id === "form-contexto") {
        ev.preventDefault();
        const previa = App.partida.notasContexto().find((x) => x.id === f.dataset.id);
        // La nota de una escena puede no tener el campo Texto: entonces el texto no cambia.
        const textoForm = f.elements.texto ? f.elements.texto.value : previa ? previa.texto || "" : "";
        const cambio = !previa || previa.texto !== textoForm || previa.titulo !== f.titulo.value.trim();
        // Los cuadros de «En el diario» se leen todos antes de guardar (guardar repinta). Uno vaciado no se borra (para eso, ×).
        const cuadros = (previa ? previa.anotaciones || [] : []).map((a) => [a.id, f.elements["actx-" + a.id] ? f.elements["actx-" + a.id].value : ""]);
        let corregido = false;
        for (const [aid, t] of cuadros) if (App.partida.editarAnotacionContexto(f.dataset.id, aid, t)) corregido = true;
        // La nota de una escena: su premisa (se guarda en la escena) y sus notas «> texto» (son entradas del diario).
        if (f.dataset.escena) {
          const p = App.partida, num = Number(f.dataset.escena), s = p.datos.escenas.find((x) => x.numero === num);
          if (s && f.premisa && f.premisa.value.trim() !== (s.expectativa || "")) { s.expectativa = f.premisa.value.trim(); corregido = true; }
          for (const n of p.notasDeEscena(num)) if (corregirNotaDiario(n, f.elements["nesc-" + n.id])) corregido = true;
          // Lo sumado a fichas durante la escena: se corrige en la ficha (es la misma nota).
          f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
            if (p.editarAnotacion(c.dataset.lista, c.dataset.el, c.name.slice(6), c.value)) corregido = true;
          });
          f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
            if (p.editarRegistro(c.dataset.lista, c.dataset.el, c.name.slice(5), c.value)) corregido = true;
          });
          // Una tirada de la ficha de otro (ej. un intercambio de un conflicto): si cambió, esa ficha se queda con el
          // texto corregido (como al corregirla en la ficha); el diario no cambia.
          f.querySelectorAll('textarea[name^="ecopia-"]').forEach((c) => {
            const t = c.value.trim();
            if (t && t !== c.defaultValue.trim()) p.anotarEn(c.dataset.lista, c.dataset.el, { texto: t, diario: c.name.slice(7), escena: num, de: "tirada" });
          });
        }
        const nota = App.partida.editarContexto(f.dataset.id, { titulo: f.titulo.value, texto: textoForm, siempre: f.elements.siempre ? f.elements.siempre.checked : undefined });
        if (corregido) pintarDiario(); // el diario muestra el texto corregido de cada cuadro
        // Lo que se guarda en Contexto queda también en el registro (con su propio formato).
        if (nota && cambio && nota.texto.trim()) App.partida.anotar({ tipo: "contexto", titulo: nombreNota(nota), texto: nota.texto, notaId: nota.id });
        pintarDiario();
        dialogoContexto({ sel: f.dataset.id, msg: T("app.guardado_2") });
      } else if (f.id === "form-conexion") {
        ev.preventDefault();
        const con = leerRef(f.con.value);
        if (!con || !App.cx || !App.cx.centro) return;
        CX.guardar(App.partida, { a: App.cx.centro, b: con, fuerza: Number(f.fuerza.value), tipo: f.tipo.value });
        dialogoConexiones({ resultado: null, msg: T("app.conectado_con", { nombreRef: nombreRef(con) }) });
      } else if (f.id === "form-ctx-pedir") {
        ev.preventDefault();
        if (App.pedirCtx) App.pedirCtx.fin({ titulo: f.titulo.value, texto: f.texto.value });
        cerrarDialogo();
      } else if (f.classList.contains("sugerencia")) {
        ev.preventDefault();
        aceptarSugerencia(f, ev.submitter);
      } else if (f.id === "form-nueva") {
        ev.preventDefault();
        const nombre = f.nombre.value.trim(), lugar = f.elements.lugar ? f.elements.lugar.value : "chrome";
        partidaNuevaEn(nombre, lugar).then((p) => { usarPartida(p); cerrarDialogo(); N.ayuda.evento("partida-nueva"); });
      } else if (f.id === "form-renombrar") {
        ev.preventDefault();
        App.partida.datos.nombre = f.nombre.value.trim() || App.partida.datos.nombre;
        App.partida.guardar();
        pintarTodo();
        dialogoPartidas();
      } else if (f.id === "form-paquete-nuevo") {
        ev.preventDefault();
        const idNuevo = f.elements.idpaquete.value.trim(), nombre = f.elements.nombre.value.trim(), desde = f.elements.desde.value;
        try {
          if (desde) N.paquetes.duplicar(desde, idNuevo, nombre || undefined); else N.paquetes.nuevo(idNuevo, nombre || undefined);
        } catch (e) { alert(e.message); return; }
        // La copia ocupa el lugar del original en esta partida; uno nuevo se agrega al final.
        const l = App.partida.datos.paquetes, i = desde ? l.indexOf(desde) : -1;
        if (i >= 0) l[i] = idNuevo; else l.push(idNuevo);
        App.partida.guardar();
        reconstruir();
        dialogoPaquetes();
        abrirEditorPaquete(idNuevo);
      } else if (f.id === "form-opciones") {
        ev.preventDefault();
        for (const o of Object.values(App.contenido.opciones)) {
          if (o.tipo === "pesos") {
            const pesos = {};
            for (const e of entradasPesos(o)) {
              const c = f.elements[o.id + "." + e.id];
              if (c) pesos[e.id] = Math.max(0, Number(c.value) || 0);
            }
            App.partida.datos.opciones[o.id] = pesos;
            continue;
          }
          const campo = f.elements[o.id];
          if (!campo) continue;
          App.partida.datos.opciones[o.id] = o.tipo === "si_no" ? campo.checked : o.tipo === "numero" ? Number(campo.value) : campo.value;
        }
        App.partida.guardar();
        cerrarDialogo();
      } else if (f.id === "form-mapa-generar") {
        ev.preventDefault();
        const num = (n) => Math.floor(Number(f.elements[n].value));
        const o = {
          cols: Math.min(60, Math.max(1, num("cols"))), filas: Math.min(60, Math.max(1, num("filas"))),
          c0: 0, f0: 0,
          nivel: f.elements.nivel.value, regiones: f.elements.regiones.value, frecuencia: Number(f.elements.frecuencia.value),
          estado: f.elements.estado ? f.elements.estado.value : "",
          mar: f.elements.mar ? f.elements.mar.value : "no", tamMar: f.elements.tamMar ? Number(f.elements.tamMar.value) : 0.2,
          rios: f.elements.rios ? Number(f.elements.rios.value) : 0,
          terrenos: Array.from(f.querySelectorAll('input[name="terreno"]:checked')).map((x) => x.value),
          mazmorras: f.elements.mazmorras ? Number(f.elements.mazmorras.value) : 0,
        };
        if (f.elements.asentamientos) o.asentamientos = Number(f.elements.asentamientos.value);
        // La esquina sale del centro elegido (por defecto 0000), sin pasarse de −99 / 99.
        const esquina = (centro, n) => Math.min(99 - n + 1, Math.max(-99, (Math.floor(Number(centro)) || 0) - Math.floor(n / 2)));
        o.c0 = esquina(f.elements.cc.value, o.cols); o.f0 = esquina(f.elements.fc.value, o.filas);
        if (!o.nivel) { alert(T("app.elegi_cuanto_se_completa_de_cada")); return; }
        if (!o.terrenos.length && o.nivel !== "nada") { alert(T("app.elegi_al_menos_un_terreno")); return; }
        const lista = f.dataset.lista;
        generarMapa(lista, o).then((r) => {
          dialogoMapa(lista, null, o.nivel === "nada" ? T("app.mapa_de_listo_sin_nada_anotado", { cols: o.cols, filas: o.filas }) :
            T("app.se_anotaron_casilla_s_para_deshacerlo", { creadas: r.creadas, x: (o.nivel === "terreno" ? "" : " " + T("app.con_algo_notable", { notables: r.notables })), x2: (r.mar ? T("app.de_mar", { mar: r.mar }) : ""), x3: (r.rios ? T("app.rio_s", { rios: r.rios }) : ""), x4: (r.mazmorras ? T("app.mazmorra_s", { mazmorras: r.mazmorras }) : ""), x5: (r.conservadas ? T("app.ya_estaban_anotadas_y_no_se", { conservadas: r.conservadas }) : "") }));
          N.ayuda.evento("mapa-generado", { lista });
        }).catch((e) => alert(T("app.no_se_pudo_generar_el_mapa", { message: e.message })));
      } else if (f.id === "form-mapa-nuevo") {
        ev.preventDefault();
        const lista = f.dataset.lista, nombre = f.nombre.value.trim();
        if (nombre) {
          App.partida.agregar(lista, { nombre, campos: { [App.contenido.estado.listas[lista].mapa.campo]: f.dataset.codigo } });
          const cod = leerCodigo(f.dataset.codigo);
          dialogoMapa(lista, cod.col + "," + cod.fila);
        }
      } else if (f.id === "form-registro") {
        ev.preventDefault();
        App.partida.agregarRegistro(f.dataset.lista, f.dataset.id, { texto: f.texto.value, origen: f.origen ? f.origen.value : "" });
        dialogoEditar(f.dataset.lista, f.dataset.id);
        const campoNuevo = $("#form-registro input");
        if (campoNuevo) campoNuevo.focus();
      } else if (f.id === "form-editar") {
        ev.preventDefault();
        const el = App.partida.lista(f.dataset.lista).find((x) => x.id === f.dataset.id);
        const antes = el ? el.campos || {} : {};
        const sinc = seguirTerreno(f.dataset.lista, el, antes, Object.assign({}, antes, leerCampos(f, f.dataset.lista)), f.nombre.value.trim());
        const campos = sinc.campos;
        // La ficha queda abierta: se repinta sola con lo guardado (y un «Guardado ✓»).
        // Los cuadros de «En el diario»: se leen todos antes de guardar (guardar repinta la ficha). Uno vaciado no se borra (para eso, ×).
        const anots = (el ? el.anotaciones || [] : []).map((a) => [a.id, f.elements["anot-" + a.id] ? f.elements["anot-" + a.id].value : ""]);
        // Los mensajes del diario de donde salieron las notas corregidas muestran la nota: se redibujan con el texto nuevo.
        const corregidas = (el ? el.anotaciones || [] : []).filter((a) => anots.some(([aid, t]) => aid === a.id && t.trim() && t.trim() !== a.texto)).map((a) => a.diario);
        for (const [aid, t] of anots) App.partida.editarAnotacion(f.dataset.lista, f.dataset.id, aid, t);
        corregidas.forEach(repintarEntrada);
        // Las líneas del Registro (cuadros «reg-», fuera del formulario pero asociados a él con `form`).
        const regs = (el ? el.registro || [] : []).map((r) => [r, f.elements["reg-" + r.id] ? f.elements["reg-" + r.id].value : ""]);
        for (const [r, t] of regs) if (App.partida.editarRegistro(f.dataset.lista, f.dataset.id, r.id, t) && r.diario) repintarEntrada(r.diario);
        // Las notas del diario que lo nombran (cuadros «ndia-»): se corrigen en el diario mismo.
        let notasCorregidas = false;
        f.querySelectorAll('textarea[name^="ndia-"]').forEach((campo) => {
          const n = App.partida.datos.diario.find((x) => x.id === campo.name.slice(5));
          if (n && corregirNotaDiario(n, campo)) notasCorregidas = true;
        });
        if (notasCorregidas) pintarDiario();
        // Las tiradas y demás mensajes que lo nombran (cuadros «copia-»): si se cambió el texto, la ficha se queda con
        // una copia corregida, enlazada al mensaje (el diario no cambia; con × se vuelve al original).
        f.querySelectorAll('textarea[name^="copia-"]').forEach((c) => {
          const t = c.value.trim();
          if (!t || t === c.defaultValue.trim()) return;
          const escena = c.dataset.escena ? Number(c.dataset.escena) : null;
          App.partida.anotarEn(f.dataset.lista, f.dataset.id, { texto: t, diario: c.name.slice(6), escena, de: c.dataset.de });
        });
        // Lo sumado a la ficha de otro que lo nombra (cuadros «fanot-» y «freg-»): se corrige en esa ficha.
        f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
          const otro = App.partida.lista(c.dataset.lista).find((x) => x.id === c.dataset.el);
          const a = otro && (otro.anotaciones || []).find((x) => x.id === c.name.slice(6));
          if (App.partida.editarAnotacion(c.dataset.lista, c.dataset.el, c.name.slice(6), c.value) && a && a.diario) repintarEntrada(a.diario);
        });
        f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
          const otro = App.partida.lista(c.dataset.lista).find((x) => x.id === c.dataset.el);
          const r = otro && (otro.registro || []).find((x) => x.id === c.name.slice(5));
          if (App.partida.editarRegistro(c.dataset.lista, c.dataset.el, c.name.slice(5), c.value) && r && r.diario) repintarEntrada(r.diario);
        });
        App.lat.msgFicha = f.dataset.lista + ":" + f.dataset.id;
        App.partida.editar(f.dataset.lista, f.dataset.id, { nombre: sinc.nombre, notas: f.notas.value.trim(), campos });
        if (App.lat.msgFicha) dialogoEditar(f.dataset.lista, f.dataset.id);
        const recip = reciprocosPosibles(f.dataset.lista, f.dataset.id, antes, campos);
        if (recip.length) dialogoReciprocos(f.dataset.lista, f.dataset.id, recip);
      } else if (f.id === "form-reciprocos") {
        ev.preventDefault();
        const origen = { lista: f.dataset.lista, id: f.dataset.id };
        f.querySelectorAll('input[name="recip"]:checked').forEach((c) => {
          const [lt, idt, campo, accion, oid, valor] = JSON.parse(c.value);
          const t = App.partida.lista(lt).find((x) => x.id === idt);
          if (!t) return;
          const cs = Object.assign({}, t.campos || {});
          if (accion === "fijar") {
            const cd = ((App.contenido.estado.listas[lt] || {}).campos || {})[campo] || {};
            const rel = Object.assign({}, U.esObjeto(cs[campo]) ? cs[campo] : {});
            if (String(valor) === String(cd.defecto || "")) delete rel[oid || origen.id]; else rel[oid || origen.id] = String(valor);
            cs[campo] = rel;
            App.partida.editar(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
            return;
          }
          let actual = Array.isArray(cs[campo]) ? cs[campo].slice() : [];
          if (accion === "quitar") actual = actual.filter((x) => x !== (oid || origen.id));
          else if (actual.indexOf(oid || origen.id) < 0) actual.push(oid || origen.id);
          cs[campo] = actual;
          App.partida.editar(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
        });
        cerrarDialogo();
      }
    });

    $("#archivo").addEventListener("change", async (ev) => {
      const archivo = ev.target.files[0];
      if (!archivo || !alElegirArchivo) return;
      try { alElegirArchivo(await archivo.text()); }
      catch (e) { alert(T("app.no_se_pudo_importar", { message: e.message })); }
    });

    N.ayuda.iniciar();   // al final: sus clics se procesan después de los de la app
    entrada.focus();
  }

  // Lo que la ayuda (js/ayuda.js) necesita de la app.
  App.abrirDialogo = abrirDialogo;
  App.cerrarDialogo = cerrarDialogo;
  App.guardarPreferencias = guardarPreferencias;
  // Abre una vista por nombre: mapa:<lista>, generar-mapa:<lista>, tablas, paquetes, opciones, ayuda, guias, partidas, mazmorra, conexiones o cerrar.
  App.abrirVista = function (que) {
    const [tipo, ...r] = String(que).split(":");
    const id = r.join(":");
    switch (tipo) {
      case "mapa": dialogoMapa(id); break;
      case "generar-mapa": dialogoGenerarMapa(id); break;
      case "tablas": dialogoTablas(); break;
      case "paquetes": dialogoPaquetes(); break;
      case "opciones": dialogoOpciones(); break;
      case "ayuda": dialogoAyuda(); break;
      case "guias": N.ayuda.dialogo(); break;
      case "partidas": dialogoPartidas(); break;
      case "mazmorra": dialogoMazmorra({}); break;
      case "conexiones": dialogoConexiones({}); break;
      case "cerrar": {
        // Cierra la ventana abierta y, si al lado del registro quedó un mapa o un plano (los abre un tutorial), vuelve a lo anterior.
        cerrarDialogo();
        const v = vistaLateral();
        if (v && /^(mapa|mazmorra):/.test(v.clave)) { if (App.lat.pila.length > 1) atrasLateral(true); else { mostrarLateral(false); App.lat.pila.length = 0; } }
        break;
      }
      default: break;
    }
  };
  App.lateralAbierto = () => !!vistaLateral();

  // Para los botones «[[tirar:procedimiento|Texto]]» de las guías y notas (js/ayuda.js).
  App.lanzarProcedimiento = (procedimiento, texto) => lanzarAccion({ texto: texto || procedimiento, procedimiento });
  N.app = App;
  document.addEventListener("DOMContentLoaded", iniciar);
})(Narrador);
