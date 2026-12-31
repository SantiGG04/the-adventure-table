// Editor de paquetes de contenido, dentro de la app. Trabaja sobre una copia del paquete y recién al guardar
// lo escribe en el navegador (ver paquetes.js). Todo lo que edita es el formato de docs/formato-paquetes.md.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils, P = N.paquetes;
  const esc = U.escapeHtml;
  const $ = (s) => document.querySelector(s);

  const Ed = {
    datos: null,      // copia que se está editando
    pestana: "general",
    sel: { tabla: null, proc: null, celda: null },
    avanzado: { seccion: "todo" },
    ctx: { activeItems: [], alGuardar: null },
    comb: null,       // contenido combinado de los paquetes activos con este cambio (para avisos y sugerencias)
    sucio: false,
    temporizador: null,
    probar: "",
  };

  const PESTANAS = [
    ["general", T("editor.general")], ["estado", T("editor.estado")], ["opciones", T("editor.opciones")], ["tablas", T("editor.tablas")],
    ["procedimientos", T("editor.procedimientos")], ["textos", T("editor.textos")], ["atajos", T("editor.atajos")], ["interprete", T("editor.interprete")], ["reformulaciones", T("editor.reformulaciones")], ["ayuda", T("editor.ayuda")], ["avanzado", T("editor.avanzado_json")],
  ];

  // ---------- Acceso a los datos por ruta ----------

  const rt = (r) => esc(JSON.stringify(r));

  function leer(r) {
    let x = Ed.datos;
    for (const k of r) { if (x === null || x === undefined) return undefined; x = x[k]; }
    return x;
  }

  // Lleva hasta la ruta creando lo que falte; lo último es un arreglo o un objeto según `arreglo`.
  function contenedor(r, arreglo) {
    let x = Ed.datos;
    r.forEach((k, i) => {
      if (x[k] === null || x[k] === undefined || typeof x[k] !== "object") x[k] = i === r.length - 1 && arreglo ? [] : {};
      x = x[k];
    });
    return x;
  }

  function fijar(r, v) {
    const padre = r.length > 1 ? contenedor(r.slice(0, -1), false) : Ed.datos;
    const k = r[r.length - 1];
    if (v === undefined) { if (Array.isArray(padre)) padre.splice(k, 1); else delete padre[k]; }
    else padre[k] = v;
  }

  function claveLibre(obj, base) {
    let k = base, n = 2;
    while (obj && Object.prototype.hasOwnProperty.call(obj, k)) k = base + n++;
    return k;
  }

  // ---------- Piezas de formulario ----------

  function opcionesSel(valores, actual, vacio) {
    let h = vacio !== undefined ? '<option value="">' + esc(vacio) + "</option>" : "";
    for (const v of valores) {
      const id = U.isObject(v) ? v.id : v, tx = U.isObject(v) ? v.texto : v;
      h += '<option value="' + esc(id) + '"' + (String(id) === String(actual) ? " selected" : "") + ">" + esc(tx) + "</option>";
    }
    return h;
  }

  function lineasDe(v) {
    return (Array.isArray(v) ? v : []).map((x) => (U.isObject(x) ? x.id + " = " + (x.texto || "") : x)).join("\n");
  }

  // Un campo ligado a una ruta de los datos. Tipos: texto, numero, check, area, lineas, valores, lista, json, select, cruzada.
  function campo(etiqueta, r, tipo, o) {
    o = o || {};
    let v = leer(r);
    if (tipo === "cruzada") {
      const t = leer(r.slice(0, -1)) || {};
      v = {};
      for (const k of ["ejes", "resultados", "celdas"]) if (t[k] !== undefined) v[k] = t[k];
    }
    const at = ' data-ed-r="' + rt(r) + '" data-ed-t="' + tipo + '"' + (o.req ? ' data-ed-req="1"' : "") + (o.re ? ' data-ed-re="1"' : "") + (o.falso ? ' data-ed-f="1"' : "");
    let ctl;
    if (tipo === "checkInv") ctl = '<input type="checkbox"' + at + (v === false ? "" : " checked") + ">";
    else if (tipo === "check") ctl = '<input type="checkbox"' + at + (v ? " checked" : "") + ">";
    else if (tipo === "numero") ctl = '<input type="number" step="any"' + at + ' value="' + esc(v === undefined ? "" : v) + '">';
    else if (tipo === "select") ctl = "<select" + at + ">" + opcionesSel(o.valores || [], v, o.vacio) + "</select>";
    else if (tipo === "area") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '">' + esc(v === undefined ? "" : v) + "</textarea>";
    else if (tipo === "lineas" || tipo === "valores") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '" placeholder="' + esc(o.marca || T("editor.uno_por_linea")) + '">' + esc(lineasDe(v)) + "</textarea>";
    else if (tipo === "json" || tipo === "cruzada") ctl = '<textarea class="ed-json"' + at + ' rows="' + (o.filas || (tipo === "cruzada" ? 16 : 3)) + '" spellcheck="false">' + esc(v === undefined ? "" : JSON.stringify(v, null, 1)) + "</textarea>";
    else if (tipo === "lista") ctl = '<input type="text"' + at + ' value="' + esc(Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "") + '">';
    else ctl = '<input type="text"' + at + (o.dl ? ' list="ed-dl-' + o.dl + '"' : "") + (o.solo ? " readonly" : "") + ' value="' + esc(v === undefined ? "" : v) + '">';
    return '<label class="ed-campo ed-c-' + tipo + (o.ancho ? " ed-ancho" : "") + '"><span>' + esc(etiqueta) + "</span>" + ctl +
      (o.ayuda ? "<small>" + esc(o.ayuda) + "</small>" : "") + '<small class="ed-error" hidden></small></label>';
  }

  const btn = (op, texto, extra, titulo) => '<button type="button" data-ed-op="' + op + '"' + (extra || "") + (titulo ? ' title="' + esc(titulo) + '"' : "") + ">" + texto + "</button>";
  const datos = (o) => Object.entries(o).map(([k, v]) => " data-ed-" + k + '="' + esc(v) + '"').join("");

  // Encabezado de un elemento con clave (id editable + borrar).
  function cabClave(rObj, k, confirmar) {
    return '<div class="ed-clave"><label>' + T("editor.id") + ' <input type="text" data-ed-ren="' + rt(rObj) + '" data-ed-k="' + esc(k) + '" value="' + esc(k) + '"></label>' +
      btn("borrar", T("editor.borrar"), ' data-ed-r="' + rt(rObj) + '" data-ed-i="' + esc(k) + '" data-ed-c="' + esc(confirmar || T("editor.borrar_2", { k })) + '"') + "</div>";
  }

  const botonNuevo = (tipo, r, texto) => btn("nuevo", texto, ' data-ed-v="' + tipo + '" data-ed-r="' + rt(r) + '"');

  // Barra de ↑ ↓ × de un elemento de un arreglo.
  function barraFila(r, i, n) {
    const a = ' data-ed-r="' + rt(r) + '" data-ed-i="' + i + '"';
    return '<span class="ed-mover">' + btn("subir", "↑", a + (i === 0 ? " disabled" : ""), T("editor.subir")) + btn("bajar", "↓", a + (i === n - 1 ? " disabled" : ""), T("editor.bajar")) + btn("borrar", "×", a, T("editor.borrar_3")) + "</span>";
  }

  // ---------- Pestaña General ----------

  function tabGeneral() {
    const reg = P.disponibles.get(Ed.datos.id);
    let h = "";
    if (reg && reg.editado) h += '<p class="ed-nota">' + T("editor.es_tu_version_de_un_paquete") + "</p>";
    h += '<div class="ed-fila">' + campo(T("editor.id_no_se_cambia"), ["id"], "texto", { solo: 1 }) + campo(T("editor.nombre"), ["nombre"], "texto", { req: 1 }) + campo(T("editor.nombre_corto_menu_de_atajos_y"), ["nombre_corto"], "texto") + "</div>";
    h += '<div class="ed-fila">' + campo(T("editor.version"), ["version"], "texto") + campo(T("editor.idioma"), ["idioma"], "texto") + campo(T("editor.licencia"), ["licencia"], "texto") + "</div>";
    h += campo(T("editor.fuente_de_donde_sale_el_contenido"), ["fuente"], "texto");
    h += campo(T("editor.reemplaza_al_paquete_id"), ["reemplaza"], "texto", { dl: "paquetes", ayuda: T("editor.lo_pone_solo_una_copia_asi") });
    h += campo(T("editor.requiere_ids_de_otros_paquetes"), ["requiere"], "lista", { ayuda: T("editor.solo_avisa_si_falta_alguno_no"), dl: "paquetes" });
    h += campo(T("editor.apagado_en_las_partidas_nuevas"), ["apagado_en_partidas_nuevas"], "check", { ayuda: T("editor.una_partida_nueva_arranca_sin_este") });
    h += campo(T("editor.activarlo_en_las_partidas_existentes"), ["activar_en_partidas_existentes"], "check", { ayuda: T("editor.al_abrir_una_partida_que_no") });
    h += '<p class="ed-ayuda">' + T("editor.al_duplicar_o_crear_un_paquete") + "</p>";
    return h;
  }

  // ---------- Pestaña Estado ----------

  function tabEstado() {
    const est = Ed.datos.estado || {};
    let h = "<h3>" + T("editor.valores") + '</h3><p class="ed-ayuda">' + T("editor.numeros_que_la_partida_recuerda_ej") + "</p>";
    for (const k of Object.keys(est.valores || {})) {
      const r = ["estado", "valores", k];
      h += '<div class="ed-tarjeta">' + cabClave(["estado", "valores"], k) +
        '<div class="ed-fila">' + campo(T("editor.texto"), r.concat("texto"), "texto") + campo(T("editor.inicial"), r.concat("inicial"), "numero") + campo(T("editor.minimo"), r.concat("min"), "numero") + campo(T("editor.maximo"), r.concat("max"), "numero") + "</div>" +
        campo(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") + campo(T("editor.empieza_plegado_en_el_panel"), r.concat("plegado"), "check") +
        campo(T("editor.ayuda_boton_explicacion_mas_larga"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) + "</div>";
    }
    h += botonNuevo("valor", ["estado", "valores"], T("editor.valor"));
    h += "<h3>" + T("editor.listas") + '</h3><p class="ed-ayuda">' + T("editor.cosas_que_la_partida_anota_pnjs") + "</p>";
    for (const k of Object.keys(est.listas || {})) {
      const r = ["estado", "listas", k];
      h += '<div class="ed-tarjeta">' + cabClave(["estado", "listas"], k) +
        '<div class="ed-fila">' + campo(T("editor.texto"), r.concat("texto"), "texto") + campo(T("editor.marca_para_mencionarla"), r.concat("mencion"), "texto", { ayuda: T("editor.ej_o") }) + "</div>" +
        campo(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") +
        campo(T("editor.ayuda_boton_junto_al_titulo_de"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) +
        (((est.listas[k] || {}).mapa || {}).texto ? campo(T("editor.ayuda_del_mapa_boton_dentro_del"), r.concat("mapa", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        (((est.listas[k] || {}).mapa || {}).generador ? campo(T("editor.ayuda_de_generar_un_mapa_boton"), r.concat("mapa", "generador", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        '<div class="ed-fila">' + campo(T("editor.registro_titulo_vacio_sin_registro"), r.concat("registro", "texto"), "texto", { ayuda: T("editor.cada_elemento_guarda_lineas_con_lo") }) +
        campo(T("editor.registro_de_donde_sale_cada_dato"), r.concat("registro", "origenes"), "valores", { marca: T("editor.uno_por_linea_id_texto"), filas: 2 }) + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.mapa_de_hexagonos_titulo_vacio_sin"), r.concat("mapa", "texto"), "texto") + campo(T("editor.mapa_campo_con_el_codigo_id"), r.concat("mapa", "campo"), "texto", { ayuda: T("editor.un_campo_de_texto_con_columna") }) +
        campo(T("editor.mapa_campo_que_da_la_intensidad"), r.concat("mapa", "color_por"), "texto") + "</div>";
      const campos = (est.listas[k] || {}).campos || {};
      h += "<h4>" + T("editor.campos_de_cada_elemento") + "</h4>" +
        campo(T("editor.orden_de_los_campos_json_lista"), r.concat("orden"), "json", { ayuda: T("editor.ej_tipo_codigo_dentro_los_que") }) +
        campo(T("editor.campos_que_dependen_de_otro_json"), r.concat("mostrar"), "json", { ayuda: T("editor.ej_con_una_lista_de_condiciones") }) +
        campo(T("editor.deducir_un_campo_vacio_desde_otro"), r.concat("inferir"), "json", { ayuda: T("editor.ej_sirve_para_elementos_viejos_que") });
      for (const ck of Object.keys(campos)) {
        const rc = r.concat("campos", ck);
        h += '<div class="ed-subtarjeta">' + cabClave(r.concat("campos"), ck) +
          '<div class="ed-fila">' + campo(T("editor.texto"), rc.concat("texto"), "texto") + campo(T("editor.valor_por_defecto_id"), rc.concat("defecto"), "texto") + "</div>" +
          '<div class="ed-fila">' + campo(T("editor.clase_de_campo"), rc.concat("tipo"), "select", { valores: [{ id: "texto", texto: T("editor.texto_corto") }, { id: "lista", texto: T("editor.elegir_un_elemento_de_una_lista") }, { id: "varios", texto: T("editor.tildar_varios_elementos_de_una_o") }, { id: "relaciones", texto: T("editor.un_nivel_con_cada_elemento_de") }, { id: "barra", texto: T("editor.barra_de_avance_un_numero_de") }], vacio: T("editor.elegir_de_valores_fijos_abajo") }) +
          campo(T("editor.lista_a_la_que_apunta"), rc.concat("lista"), "texto", { dl: "listas", ayuda: T("editor.solo_para_elegir_un_elemento_puede") }) +
          campo(T("editor.mostrar_antes_del_nombre"), rc.concat("antes_del_nombre"), "check") + "</div>" +
          campo(T("editor.listas_de_las_que_se_tilda"), rc.concat("listas"), "json", { ayuda: T("editor.ej_pnjs_pjs_se_guarda_una") }) +
          '<div class="ed-fila">' + campo(T("editor.maximo_solo_barra"), rc.concat("max"), "numero") + campo(T("editor.maximo_desde_otro_campo_solo_barra"), rc.concat("max_campo"), "texto", { ayuda: T("editor.id_de_otro_campo_del_elemento") }) +
          campo(T("editor.al_llenarse_procedimiento_solo_barra"), rc.concat("al_llenarse"), "texto", { dl: "procs" }) + "</div>" +
          campo(T("editor.valores_posibles"), rc.concat("valores"), "valores", { marca: T("editor.uno_por_linea_id_texto_o"), ayuda: T("editor.si_hay_valores_el_campo_se") }) + "</div>";
      }
      h += botonNuevo("campo", r.concat("campos"), T("editor.campo")) + "</div>";
    }
    h += botonNuevo("lista", ["estado", "listas"], T("editor.lista"));
    return h;
  }

  // ---------- Pestaña Opciones ----------

  const TIPOS_OPCION = [["si_no", T("editor.si_no")], ["numero", T("editor.numero")], ["texto", T("editor.texto")], ["procedimiento", T("editor.procedimiento")], ["tabla", T("editor.tabla")], ["eleccion", T("editor.elegir_de_una_lista")], ["pesos", T("editor.pesos_de_una_tabla")]].map(([id, texto]) => ({ id, texto }));

  function tabOpciones() {
    let h = '<p class="ed-ayuda">' + T("editor.variantes_que_el_jugador_cambia_por") + "</p>";
    const ops = Ed.datos.opciones || {};
    for (const k of Object.keys(ops)) {
      const r = ["opciones", k], o = ops[k] || {};
      h += '<div class="ed-tarjeta">' + cabClave(["opciones"], k) +
        '<div class="ed-fila">' + campo(T("editor.texto"), r.concat("texto"), "texto") + campo(T("editor.tipo"), r.concat("tipo"), "select", { valores: TIPOS_OPCION, re: 1 }) + "</div>";
      if (o.tipo === "si_no") h += campo(T("editor.valor_por_defecto"), r.concat("valor"), "check", { falso: 1 });
      else if (o.tipo === "numero") h += campo(T("editor.valor_por_defecto"), r.concat("valor"), "numero");
      else if (o.tipo === "procedimiento") h += campo(T("editor.valor_por_defecto_id_del_procedimiento"), r.concat("valor"), "texto", { dl: "procs" });
      else if (o.tipo === "tabla") h += campo(T("editor.valor_por_defecto_id_de_la"), r.concat("valor"), "texto", { dl: "tablas" });
      else if (o.tipo === "eleccion") h += campo(T("editor.valores_posibles"), r.concat("valores"), "valores", { marca: T("editor.uno_por_linea_id_texto_o") }) + campo(T("editor.valor_por_defecto"), r.concat("valor"), "texto");
      else if (o.tipo === "pesos") h += campo(T("editor.tabla_por_pesos"), r.concat("tabla"), "texto", { dl: "tablas" }) + campo(T("editor.pesos_por_defecto_json_id_de"), r.concat("valor"), "json");
      else h += campo(T("editor.valor_por_defecto"), r.concat("valor"), "texto");
      h += campo(T("editor.nota"), r.concat("nota"), "texto") + "</div>";
    }
    return h + botonNuevo("opcion", ["opciones"], T("editor.opcion"));
  }

  // ---------- Pasos (procedimientos y «luego» de las tablas) ----------

  const ORDEN_PASOS = ["tirar", "dado", "si", "repetir", "elegir", "buscar", "fijar", "agregar", "sugerir", "sugerir_nota", "llamar", "reformular", "preguntar", "decir", "escena", "contexto", "ayuda_evento", "devolver"];
  // [clave, etiqueta, tipo, opciones]. `req`: la clave no se borra aunque quede vacía.
  const PASOS = {
    tirar: { texto: T("editor.tirar_en_una_tabla"), campos: [["tirar", T("editor.tabla"), "texto", { dl: "tablas", req: 1 }], ["guardar", T("editor.guardar_como"), "texto"], ["ejes", T("editor.ejes_de_una_tabla_cruzada_json"), "json"], ["quedarse", T("editor.tirar_dos_veces_y_quedarse_con"), "texto"], ["repetir_si", T("editor.volver_a_tirar_si_expresion"), "texto"], ["motivo", T("editor.por_que_se_vuelve_a_tirar"), "texto"], ["conservar_al_repetir", T("editor.tirar_de_nuevo_mantiene_lo_que"), "texto"], ["boton_repetir", T("editor.texto_del_boton_cuando_se_mantiene"), "texto"], ["ayuda_repetir", T("editor.que_dice_ese_boton_al_pasar"), "texto"], ["silencioso", T("editor.no_mostrar_la_linea_de_la"), "check"]] },
    dado: { texto: T("editor.tirar_un_dado_suelto"), campos: [["dado", T("editor.dado_ej_1d10_o_1d7_2d4"), "texto", { req: 1 }], ["detalle", T("editor.mostrar_cada_dado_en_la_linea"), "check"], ["texto", T("editor.etiqueta_de_la_linea"), "texto"], ["guardar", T("editor.guardar_como"), "texto"], ["repetir_si", T("editor.volver_a_tirar_si_expresion"), "texto"], ["motivo", T("editor.por_que_se_vuelve_a_tirar"), "texto"], ["silencioso", T("editor.no_mostrar_la_linea_de_la"), "check"]] },
    si: { texto: T("editor.si_entonces_si_no"), campos: [["si", T("editor.condicion_expresion"), "texto", { req: 1 }], ["entonces", T("editor.entonces"), "pasos"], ["sino", T("editor.si_no_2"), "pasos"]] },
    repetir: { texto: T("editor.repetir_pasos"), campos: [["repetir", T("editor.cuantas_veces_expresion_maximo_50"), "texto", { req: 1 }], ["variable", T("editor.nombre_de_la_vuelta_por_defecto"), "texto"], ["pasos", T("editor.pasos"), "pasos"]] },
    elegir: { texto: T("editor.elegir_al_azar_de_una_lista"), campos: [["elegir", T("editor.lista_2"), "texto", { dl: "listas", req: 1 }], ["guardar", T("editor.guardar_como"), "texto"], ["si_vacia", T("editor.si_la_lista_esta_vacia"), "pasos"]] },
    buscar: { texto: T("editor.buscar_por_nombre_en_una_lista"), campos: [["buscar", T("editor.lista_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.nombre_a_buscar"), "texto"], ["guardar", T("editor.guardar_como"), "texto"]] },
    fijar: { texto: T("editor.cambiar_un_valor"), campos: [["fijar", T("editor.que_ej_estado_tension"), "texto", { dl: "fijables", req: 1 }], ["valor", T("editor.nuevo_valor_expresion"), "texto"], ["silencioso", T("editor.no_mostrar_la_linea_del_cambio"), "check"]] },
    agregar: { texto: T("editor.agregar_a_una_lista"), campos: [["agregar", T("editor.lista_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.nombre"), "texto"], ["notas", T("editor.notas"), "texto"]] },
    sugerir: { texto: T("editor.sugerir_anotar_en_una_lista"), campos: [["sugerir", T("editor.lista_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.nombre"), "texto"], ["notas", T("editor.notas"), "texto"], ["campos", T("editor.campos_json_campo_expresion"), "json"], ["sobre", T("editor.sobre_expresion_un_elemento_que_ya"), "texto"], ["vaciar", T("editor.con_sobre_campos_que_quedan_en"), "texto"], ["pregunta", T("editor.pregunta_en_lugar_de_anotar_en"), "texto"], ["aviso", T("editor.aclaracion_al_lado_de_anotar"), "texto"]] },
    sugerir_nota: { texto: T("editor.sugerir_una_nota_en_algo_que"), campos: [["sugerir_nota", T("editor.lista_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.nombre_del_elemento"), "texto", { req: 1 }], ["texto", T("editor.texto_de_la_nota_el_jugador"), "texto"], ["acciones", T("editor.otros_botones_ademas_de_anotar_json"), "json"]] },
    llamar: { texto: T("editor.llamar_a_otro_procedimiento"), campos: [["llamar", T("editor.procedimiento"), "texto", { dl: "procs", req: 1 }], ["con", T("editor.le_paso_json_variable_expresion"), "json"], ["guardar", T("editor.guardar_como"), "texto"]] },
    reformular: { texto: T("editor.reformular_un_texto"), campos: [["reformular", T("editor.texto_expresion"), "texto", { req: 1 }], ["reglas", T("editor.reglas_ids_separados_por_coma"), "lista"], ["guardar", T("editor.guardar_como"), "texto"]] },
    preguntar: { texto: T("editor.preguntarle_al_jugador"), campos: [["preguntar", T("editor.pregunta"), "texto", { req: 1 }], ["opciones", T("editor.opciones_json"), "json"], ["libre", T("editor.respuesta_libre_texto"), "check"], ["guardar", T("editor.guardar_como"), "texto"]] },
    decir: { texto: T("editor.decir_agregar_una_linea"), campos: [["decir", T("editor.clave_de_texto_pestana_textos"), "texto", { dl: "textos", req: 1 }], ["tipo", T("editor.tipo_de_linea"), "select", { valores: ["mecanico", "narrado"], vacio: T("editor.normal") }]] },
    escena: { texto: T("editor.abrir_o_cerrar_una_escena"), campos: [["escena", T("editor.accion"), "select", { valores: ["abrir", "cerrar"], req: 1 }], ["tipo", T("editor.tipo_de_escena"), "texto"], ["expectativa", T("editor.expectativa"), "texto"]] },
    contexto: { texto: T("editor.ofrecer_una_nota_de_contexto"), campos: [["contexto", T("editor.titulo_de_la_nota"), "texto", { req: 1 }], ["borrador", T("editor.texto_inicial_un_texto_con"), "texto"], ["avisar", T("editor.clave_de_texto_para_avisar_que"), "texto", { dl: "textos" }]] },
    ayuda_evento: { texto: T("editor.mostrar_un_aviso_de_ayuda"), campos: [["ayuda_evento", T("editor.nombre_del_evento_el_aviso_lo"), "texto", { req: 1 }]] },
    devolver: { texto: T("editor.devolver_un_valor"), campos: [["devolver", T("editor.valor_2"), "devolver"]] },
  };
  const NUEVO_PASO = {
    tirar: { tirar: "" }, dado: { dado: "1d6" }, si: { si: "", entonces: [] }, repetir: { repetir: "2", pasos: [] }, elegir: { elegir: "" },
    buscar: { buscar: "", nombre: "" }, fijar: { fijar: "", valor: "" }, agregar: { agregar: "", nombre: "" }, sugerir: { sugerir: "", nombre: "" }, sugerir_nota: { sugerir_nota: "", nombre: "" },
    llamar: { llamar: "" }, reformular: { reformular: "", reglas: [] }, preguntar: { preguntar: "", libre: true }, decir: { decir: "" }, escena: { escena: "abrir" }, contexto: { contexto: "", borrador: "" }, ayuda_evento: { ayuda_evento: "" }, devolver: { devolver: "" },
  };

  const tipoPaso = (p) => (U.isObject(p) ? ORDEN_PASOS.find((k) => k in p) || null : null);

  function htmlPasos(r) {
    const pasos = leer(r);
    const lista = Array.isArray(pasos) ? pasos : [];
    let h = '<div class="ed-pasos">';
    lista.forEach((p, i) => { h += htmlPaso(r.concat(i), p, r, i, lista.length); });
    h += '<div class="ed-nuevo-paso"><select data-ed-nuevo-paso>' + opcionesSel(ORDEN_PASOS.map((k) => ({ id: k, texto: PASOS[k].texto })), "tirar") + "</select>" +
      btn("paso", T("editor.agregar_paso"), ' data-ed-r="' + rt(r) + '"') + "</div></div>";
    return h;
  }

  function htmlPaso(rp, p, rLista, i, n) {
    const k = tipoPaso(p);
    let h = '<div class="ed-paso"><div class="ed-paso-cab"><span class="ed-n">' + (i + 1) + "</span>";
    if (k) h += '<select data-ed-paso-tipo="' + rt(rp) + '">' + opcionesSel(ORDEN_PASOS.map((x) => ({ id: x, texto: PASOS[x].texto })), k) + "</select>";
    else h += "<b>" + T("editor.paso_no_reconocido") + "</b>";
    h += barraFila(rLista, i, n) + "</div>";
    if (!k) return h + campo(T("editor.paso_json"), rp, "json", { filas: 4, ancho: 1 }) + "</div>";
    h += '<div class="ed-paso-cuerpo">';
    for (const [clave, etiqueta, tipo, o] of PASOS[k].campos) {
      const r = rp.concat(clave);
      if (tipo === "pasos") h += '<div class="ed-anidado"><div class="ed-titulo-anidado">' + esc(etiqueta) + "</div>" + htmlPasos(r) + "</div>";
      else if (tipo === "devolver") {
        const v = p.devolver;
        h += U.isObject(v)
          ? campo(T("editor.valores_con_nombre_json_nombre"), r, "json", { filas: 3, ancho: 1 }) + btn("devolver-uno", T("editor.devolver_un_solo_valor"))
          : campo(T("editor.expresion", { etiqueta }), r, "texto", { req: 1 }) + btn("devolver-varios", T("editor.devolver_varios_valores_con_nombre"));
      } else h += campo(etiqueta, r, tipo, o);
    }
    return h + "</div></div>";
  }

  // ---------- Pestaña Procedimientos ----------

  function tabProcedimientos() {
    const procs = Ed.datos.procedimientos || {};
    const claves = Object.keys(procs);
    if (!claves.includes(Ed.sel.proc)) Ed.sel.proc = claves[0] || null;
    let h = '<div class="ed-barra"><select data-ed-sel="proc">' + opcionesSel(claves.map((k) => ({ id: k, texto: (procs[k] && procs[k].nombre ? procs[k].nombre + " · " : "") + k })), Ed.sel.proc) + "</select>" +
      btn("nuevo", T("editor.procedimiento_2"), ' data-ed-v="proc" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.proc) return h + '<p class="vacio">' + T("editor.este_paquete_no_tiene_procedimientos") + "</p>";
    const r = ["procedimientos", Ed.sel.proc];
    h += '<div class="ed-tarjeta">' + cabClave(["procedimientos"], Ed.sel.proc, T("editor.borrar_el_procedimiento", { proc: Ed.sel.proc })) +
      '<div class="ed-fila">' + campo(T("editor.nombre_para_pedirlo_por_nombre"), r.concat("nombre"), "texto") + campo(T("editor.sinonimos_separados_por_coma"), r.concat("sinonimos"), "lista") + "</div>" +
      "<h4>" + T("editor.pasos") + "</h4>" + htmlPasos(r.concat("pasos")) + "</div>";
    return h;
  }

  // ---------- Pestaña Tablas ----------

  const DADOS = ["d4", "d6", "d8", "d10", "d12", "d20", "d100", "2d6", "pesos"];

  // «1-6 | texto», «7: texto» o solo «texto» (se numera a continuación) → entradas.
  function filasDesdeTexto(texto, desde, porPesos) {
    let sig = desde;
    const out = [];
    for (const linea of String(texto).split(/\r?\n/)) {
      if (!linea.trim()) continue;
      if (porPesos) { out.push({ texto: linea.trim(), peso: 1 }); continue; }
      const m = /^\s*(\d+(?:\s*[-–]\s*\d+)?)\s*(?:\||\t|:)\s*(.*\S)\s*$/.exec(linea);
      if (m) {
        const rango = m[1].replace(/\s+/g, "").replace("–", "-");
        const rg = U.readRange(rango);
        out.push({ rango, texto: m[2] });
        if (rg) sig = rg[1] + 1;
      } else { out.push({ rango: String(sig), texto: linea.trim() }); sig++; }
    }
    return out;
  }

  function siguienteRango(entradas) {
    let max = 0;
    for (const e of entradas) { const rg = U.readRange(e.rango); if (rg && rg[1] > max) max = rg[1]; }
    return max + 1;
  }

  function tabTablas() {
    const tablas = Ed.datos.tablas || {};
    const claves = Object.keys(tablas);
    if (!claves.includes(Ed.sel.tabla)) Ed.sel.tabla = claves[0] || null;
    let h = '<div class="ed-barra"><select data-ed-sel="tabla">' + opcionesSel(claves.map((k) => ({ id: k, texto: ((tablas[k] || {}).nombre || k) + " · " + k })), Ed.sel.tabla) + "</select>" +
      btn("nuevo", T("editor.tabla_simple"), ' data-ed-v="tabla-simple" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_cada_celda_una_tabla"), ' data-ed-v="tabla-cruzada" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_rango_por_columna"), ' data-ed-v="tabla-cruzada-rangos" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_numeros"), ' data-ed-v="tabla-cruzada-numeros" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.tabla) return h + '<p class="vacio">' + T("editor.este_paquete_no_tiene_tablas") + "</p>";
    const k = Ed.sel.tabla, t = tablas[k], r = ["tablas", k];
    h += '<div class="ed-tarjeta">' + cabClave(["tablas"], k, T("editor.borrar_la_tabla", { k })) +
      '<p class="ed-ayuda">' + T("editor.al_cambiar_un_id_revisa_los") + "</p>" +
      '<div class="ed-fila">' + campo(T("editor.nombre"), r.concat("nombre"), "texto") + campo(T("editor.dado"), r.concat("dado"), "texto", { req: 1, dl: "dados", re: 1, ayuda: T("editor.d100_2d6_pesos") }) + campo(T("editor.grupo"), r.concat("grupo"), "texto") + "</div>" +
      '<div class="ed-fila">' + campo(T("editor.sinonimos_separados_por_coma"), r.concat("sinonimos"), "lista") + campo(T("editor.detalle_de_la_tirada_plantilla"), r.concat("detalle"), "texto") + campo(T("editor.procedimiento_al_pedirla_por_nombre"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
      '<div class="ed-fila">' + campo(T("editor.nota"), r.concat("nota"), "texto") +
      campo(T("editor.tipo_para_interpretar_con_ia"), r.concat("tipo_interpretacion"), "select", { valores: N.paquetes.TIPOS_INTERPRETACION, vacio: T("editor.sin_tipo"), ayuda: T("editor.opcional_de_que_habla_lo_que") }) + "</div>" +
      campo(T("editor.temas_expresiones_regulares_una_por"), r.concat("temas"), "lineas", { filas: 2, ayuda: T("editor.sobre_el_texto_en_minuscula_y") }) +
      campo(T("editor.pistas_palabras_separadas_por_coma"), r.concat("pistas"), "lista", { ayuda: T("editor.sin_tildes_si_la_pregunta_tiene") });
    if (t.dado === "pesos") h += campo(T("editor.opcion_que_reemplaza_los_pesos_id"), r.concat("pesos_opcion"), "texto", { dl: "opciones" });
    h += "</div>";
    h += t.tipo === "cruzada" ? tablaCruzada(r, t) : tablaSimple(r, t);
    return h;
  }

  // ---------- Tablas cruzadas ----------

  const idValor = (v) => String(U.isObject(v) ? v.id : v);
  const txtValor = (v) => (U.isObject(v) ? v.texto || v.id : String(v));

  // «numeros»: cada celda trae números y los resultados tienen condición (un oráculo);
  // «rangos»: cada resultado dice su rango en cada columna (rangos por columna); «tablas»: cada celda es una tabla simple.
  function formaCruzada(t) {
    if ((t.resultados || []).some((x) => x.rangos)) return "rangos";
    const hayLista = (o, n) => Array.isArray(o) || (n < 2 && U.isObject(o) && !o.lista && !o.entradas && Object.values(o).some((x) => hayLista(x, n + 1)));
    return t.celdas && hayLista(t.celdas, 0) ? "numeros" : "tablas";
  }

  // Crea las celdas que falten cuando cada celda es una tabla.
  function completarCeldas(t) {
    if (formaCruzada(t) !== "tablas" || !(t.ejes || []).length) return;
    const max = (U.diceBounds(t.dado) || [1, 100])[1];
    t.celdas = t.celdas || {};
    const rec = (nivel, obj) => {
      for (const v of t.ejes[nivel].valores || []) {
        const id = idValor(v);
        if (nivel === t.ejes.length - 1) { if (!obj[id]) obj[id] = { entradas: [{ rango: "1-" + max, texto: "" }] }; }
        else { if (!obj[id]) obj[id] = {}; rec(nivel + 1, obj[id]); }
      }
    };
    rec(0, t.celdas);
  }

  // Un campo suelto, sin etiqueta, para las grillas.
  function celdaInput(r, tipo, req) {
    const v = leer(r);
    const texto = tipo === "nums" ? (Array.isArray(v) ? v.join(", ") : "") : v === undefined ? "" : v;
    return '<input type="text" class="ed-celda" data-ed-r="' + rt(r) + '" data-ed-t="' + tipo + '"' + (req ? ' data-ed-req="1"' : "") + ' value="' + esc(texto) + '">';
  }

  function htmlEjes(r, t) {
    const k = r[1];
    let h = "<h4>" + T("editor.ejes_lo_que_elige_la_celda") + '</h4><p class="ed-ayuda">' + T("editor.cada_eje_tiene_sus_valores_por") + "</p>";
    (t.ejes || []).forEach((e, i) => {
      const re = r.concat("ejes", i), vs = e.valores || [];
      h += '<div class="ed-subtarjeta"><div class="ed-fila">' + campo(T("editor.id_del_eje"), re.concat("id"), "texto", { req: 1 }) + campo(T("editor.texto"), re.concat("texto"), "texto") +
        campo(T("editor.de_donde_sale_expresion"), re.concat("de"), "texto", { ayuda: T("editor.ej_estado_tension") }) + campo(T("editor.valor_por_defecto_id"), re.concat("defecto"), "texto") + "</div>";
      vs.forEach((v, j) => {
        const rv = re.concat("valores", j);
        h += '<div class="ed-valor"><label class="ed-campo"><span>' + T("editor.id") + '</span><input type="text" data-ed-renv="' + esc(JSON.stringify({ t: k, e: i, j })) + '" value="' + esc(idValor(v)) + '"></label>' +
          (U.isObject(v) ? campo(T("editor.texto"), rv.concat("texto"), "texto") + campo(T("editor.atajo_escrito"), rv.concat("atajo"), "lista") + campo(T("editor.sinonimos"), rv.concat("sinonimos"), "lista") : '<span class="ed-ayuda">' + T("editor.numero_2") + "</span>") +
          barraFila(re.concat("valores"), j, vs.length) + "</div>";
      });
      h += botonNuevo("eje-valor", re.concat("valores"), T("editor.valor")) + "</div>";
    });
    return h;
  }

  // Nota, «volver a tirar» y pasos de un resultado.
  function masResultado(rr, titulo) {
    return '<details class="ed-mas"><summary>' + T("editor.mas_id_nota_volver_a_tirar", { titulo: esc(titulo) }) + "</summary>" +
      '<div class="ed-fila">' + campo(T("editor.id"), rr.concat("id"), "texto") + campo(T("editor.nota"), rr.concat("nota"), "texto") + campo(T("editor.volver_a_tirar_si_expresion"), rr.concat("relanzar_si"), "texto") + "</div>" +
      '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.pasos_que_se_hacen_si_sale") + "</div>" + htmlPasos(rr.concat("luego")) + "</div></details>";
  }

  function gridRangos(r, t) {
    const vs = t.ejes[0].valores || [], res = t.resultados || [];
    let h = '<p class="ed-ayuda">' + T("editor.una_fila_por_resultado_en_cada") + '</p><table class="tabla ed-grid"><thead><tr><th>' + T("editor.resultado") + "</th>" +
      vs.map((v) => "<th>" + esc(txtValor(v)) + "</th>").join("") + "<th></th></tr></thead><tbody>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += "<tr><td>" + celdaInput(rr.concat("texto"), "texto", true) + "</td>" + vs.map((v) => "<td>" + celdaInput(rr.concat("rangos", idValor(v)), "texto") + "</td>").join("") + "<td>" + barraFila(r.concat("resultados"), i, res.length) + "</td></tr>";
    });
    h += "</tbody></table>" + botonNuevo("resultado", r.concat("resultados"), T("editor.resultado_2"));
    return h + res.map((x, i) => masResultado(r.concat("resultados", i), x.texto || T("editor.resultado_3", { x: (i + 1) }))).join("");
  }

  function gridNumeros(r, t) {
    const [a, b] = t.ejes, res = t.resultados || [];
    const cols = b ? b.valores || [] : [null];
    let h = '<p class="ed-ayuda">' + T("editor.en_cada_celda_los_numeros_del") + "</p>" +
      '<table class="tabla ed-grid"><thead><tr><th>' + esc(a.texto || a.id) + (b ? " \\ " + esc(b.texto || b.id) : "") + "</th>" + cols.map((v) => "<th>" + (v ? esc(txtValor(v)) : "celda") + "</th>").join("") + "</tr></thead><tbody>";
    for (const va of a.valores || []) {
      h += "<tr><th>" + esc(txtValor(va)) + "</th>" + cols.map((vb) => "<td>" + celdaInput(r.concat("celdas", idValor(va), vb ? [idValor(vb)] : []), "nums") + "</td>").join("") + "</tr>";
    }
    h += "</tbody></table>";
    if (t.ejes.length > 2) h += '<p class="ed-nota">' + T("editor.con_mas_de_dos_ejes_las") + "</p>";
    h += "<h4>" + T("editor.resultados") + "</h4><p class=\"ed-ayuda\">" + T("editor.gana_el_primero_cuya_condicion_se") + "</p>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += '<div class="ed-fila ed-res">' + campo(T("editor.texto"), rr.concat("texto"), "texto", { req: 1 }) + campo(T("editor.condicion_si_expresion"), rr.concat("si"), "texto", { ayuda: T("editor.ej_tirada_celda_1") }) + barraFila(r.concat("resultados"), i, res.length) + "</div>" + masResultado(rr, x.texto || T("editor.resultado_3", { x: (i + 1) }));
    });
    return h + botonNuevo("resultado", r.concat("resultados"), T("editor.resultado_2"));
  }

  function celdasTablas(r, t) {
    const ejes = t.ejes;
    const ok = Array.isArray(Ed.sel.celda) && Ed.sel.celda.length === ejes.length && Ed.sel.celda.every((id, n) => (ejes[n].valores || []).some((v) => idValor(v) === id));
    if (!ok) Ed.sel.celda = ejes.map((e) => ((e.valores || []).length ? idValor(e.valores[0]) : ""));
    let h = '<p class="ed-ayuda">' + T("editor.elegi_una_celda_y_edita_su") + '</p><div class="ed-barra">' +
      ejes.map((e, n) => "<label>" + esc(e.texto || e.id) + ' <select data-ed-celda="' + n + '">' + opcionesSel((e.valores || []).map((v) => ({ id: idValor(v), texto: txtValor(v) })), Ed.sel.celda[n]) + "</select></label>").join("") + "</div>";
    const rc = r.concat("celdas", Ed.sel.celda);
    const c = leer(rc);
    return h + (c && (c.lista || c.entradas) ? tablaSimple(rc, c) : '<p class="vacio">' + T("editor.esta_celda_todavia_no_tiene_tabla") + "</p>" + btn("celda-crear", T("editor.crear_la_tabla_de_esta_celda"), ' data-ed-r="' + rt(rc) + '"'));
  }

  function tablaCruzada(r, t) {
    const forma = formaCruzada(t);
    const titulos = { tablas: T("editor.cada_celda_es_una_tabla"), rangos: T("editor.rango_de_cada_resultado_por_columna"), numeros: T("editor.celdas_con_numeros_y_resultados_con") };
    let h = '<div class="ed-tarjeta">' + htmlEjes(r, t) + "</div>";
    h += '<div class="ed-tarjeta"><h4>' + titulos[forma] + "</h4>";
    if (!(t.ejes || []).length) h += '<p class="ed-nota">' + T("editor.la_tabla_no_tiene_ejes_usa") + "</p>";
    else if (forma === "rangos") h += t.ejes.length === 1 ? gridRangos(r, t) : '<p class="ed-nota">' + T("editor.esta_forma_usa_un_solo_eje") + "</p>";
    else if (forma === "numeros") h += gridNumeros(r, t);
    else h += celdasTablas(r, t);
    h += "</div>";
    return h + '<details class="ed-mas"><summary>' + T("editor.ver_o_editar_como_json_ejes") + "</summary>" + campo(T("editor.ejes_resultados_y_celdas"), r.concat("_cruzada"), "cruzada", { ancho: 1 }) + "</details>";
  }

  function tablaSimple(r, t) {
    const porPesos = t.dado === "pesos";
    let h = '<div class="ed-tarjeta"><h4>' + T("editor.entradas") + "</h4>";
    if (Array.isArray(t.lista)) {
      h += campo(T("editor.lista_una_por_linea_la_primera"), r.concat("lista"), "lineas", { filas: Math.min(24, Math.max(6, t.lista.length + 1)), ancho: 1 }) +
        btn("lista-a-entradas", T("editor.pasar_a_entradas_con_rango_notas"), ' data-ed-r="' + rt(r) + '"');
    } else {
      const es = Array.isArray(t.entradas) ? t.entradas : [];
      h += '<div class="ed-entradas">';
      es.forEach((e, i) => {
        const re = r.concat("entradas", i);
        h += '<div class="ed-entrada"><div class="ed-entrada-fila">' +
          (porPesos ? campo(T("editor.peso"), re.concat("peso"), "numero") : campo(T("editor.rango"), re.concat("rango"), "texto", { req: 1 })) +
          campo(T("editor.texto"), re.concat("texto"), "texto", { req: 1, ancho: 1 }) + barraFila(r.concat("entradas"), i, es.length) + "</div>" +
          '<details class="ed-mas"><summary>' + T("editor.mas_id_nota_volver_a_tirar_2") + '</summary><div class="ed-fila">' +
          campo(T("editor.id"), re.concat("id"), "texto") + campo(T("editor.nota"), re.concat("nota"), "texto") + campo(T("editor.volver_a_tirar_si_expresion"), re.concat("relanzar_si"), "texto") + "</div>" +
          campo(T("editor.datos_extra_json"), re.concat("datos"), "json", { filas: 2 }) +
          '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.pasos_que_se_hacen_si_sale_2") + "</div>" + htmlPasos(re.concat("luego")) + "</div></details></div>";
      });
      h += "</div>" + botonNuevo("entrada", r.concat("entradas"), T("editor.entrada"));
    }
    h += '<details class="ed-mas"><summary>' + T("editor.pegar_muchas_filas") + '</summary><p class="ed-ayuda">' + (porPesos ? T("editor.una_entrada_por_linea_peso_1") : T("editor.una_por_linea_1_6_texto")) + "</p>" +
      '<textarea id="ed-pegar" rows="8" spellcheck="false"></textarea>' +
      btn("pegar", T("editor.reemplazar_las_entradas"), ' data-ed-v="reemplazar" data-ed-r="' + rt(r) + '"') + btn("pegar", T("editor.agregar_al_final"), ' data-ed-v="agregar" data-ed-r="' + rt(r) + '"') + "</details></div>";
    return h;
  }

  // ---------- Pestaña Textos ----------

  function tabTextos() {
    let h = '<p class="ed-ayuda">' + T("editor.frases_con_variantes_se_elige_una") + "</p>";
    const textos = Ed.datos.textos || {};
    for (const k of Object.keys(textos)) {
      const v = textos[k];
      if (!Array.isArray(v)) textos[k] = [v === undefined || v === null ? "" : String(v)];
      h += '<div class="ed-tarjeta">' + cabClave(["textos"], k) + campo(T("editor.variantes_una_por_linea"), ["textos", k], "lineas", { filas: Math.max(2, textos[k].length + 1), ancho: 1 }) + "</div>";
    }
    return h + botonNuevo("texto", ["textos"], T("editor.texto_2"));
  }

  // ---------- Pestaña Atajos ----------

  function tabAtajos() {
    const lista = (Ed.datos.interprete || {}).atajos || [];
    let h = '<p class="ed-ayuda">' + T("editor.botones_de_un_clic_de_un") + "</p>";
    lista.forEach((a, i) => {
      const r = ["interprete", "atajos", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((a && a.texto) || T("editor.sin_texto")) + "</b>" + barraFila(["interprete", "atajos"], i, lista.length) + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.texto_del_boton"), r.concat("texto"), "texto") + campo(T("editor.grupo_subtitulo_en_el_menu"), r.concat("grupo"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.intencion_del_interprete"), r.concat("intencion"), "texto", { dl: "intenciones" }) + campo(T("editor.o_procedimiento_directo"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
        campo(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") +
        '<div class="ed-fila">' + campo(T("editor.solo_tablas_del_grupo"), r.concat("solo_grupo"), "texto") + campo(T("editor.fijado_en_la_barra_de_entrada"), r.concat("destacado"), "check") + "</div>" +
        campo(T("editor.parametros_json"), r.concat("parametros"), "json", { filas: 2 }) + "</div>";
    });
    return h + botonNuevo("atajo", ["interprete", "atajos"], T("editor.atajo"));
  }


  // ---------- Pestañas Intérprete y Reformulaciones ----------

  const TIPOS_PARAM = [
    { id: "eje", texto: T("editor.un_valor_de_un_eje_ej") },
    { id: "resto", texto: T("editor.el_resto_del_texto_despues_de") },
    { id: "mencion", texto: T("editor.un_nombre_de_una_lista_nombre") },
    { id: "catalogo", texto: T("editor.una_tabla_o_procedimiento_nombrado_en") },
  ];

  const tipoParam = (p) => ("eje" in p ? "eje" : p.resto ? "resto" : p.mencion ? "mencion" : p.catalogo ? "catalogo" : "otro");

  function htmlParametro(rp, k, p, rObj) {
    const tipo = tipoParam(p);
    let h = '<div class="ed-subtarjeta">' + cabClave(rObj, k) +
      '<label class="ed-campo"><span>' + T("editor.se_toma_de") + '</span><select data-ed-param-tipo="' + rt(rp) + '">' + opcionesSel(tipo === "otro" ? TIPOS_PARAM.concat([{ id: "otro", texto: T("editor.otro") }]) : TIPOS_PARAM, tipo) + "</select></label>" +
      '<div class="ed-fila">' + campo(T("editor.nombre_en_la_etiqueta"), rp.concat("texto"), "texto") + campo(T("editor.si_no_hay_valor_la_etiqueta"), rp.concat("vacio"), "texto") + campo(T("editor.valor_por_defecto"), rp.concat("defecto"), "texto") + "</div>";
    if (tipo === "eje") h += '<div class="ed-fila">' + campo(T("editor.eje_tabla_eje"), rp.concat("eje"), "texto", { dl: "ejes", req: 1 }) + campo(T("editor.si_el_texto_no_lo_dice"), rp.concat("preguntar"), "check") + "</div>";
    else if (tipo === "mencion") h += '<div class="ed-fila">' + campo(T("editor.marca"), rp.concat("mencion"), "texto", { req: 1 }) + campo(T("editor.vale_el_nombre_sin_la_marca"), rp.concat("sin_marca"), "check") + campo(T("editor.si_falta_el_ultimo_mencionado"), rp.concat("ultimo"), "check") + campo(T("editor.se_puede_corregir_en_la_etiqueta"), rp.concat("editable"), "check") + "</div>";
    else if (tipo === "catalogo") h += '<div class="ed-fila">' + campo(T("editor.solo_tablas_de_este_grupo_empieza"), rp.concat("grupo"), "texto") + campo(T("editor.elegir_la_tabla_por_tema"), rp.concat("temas"), "check") + campo(T("editor.hay_que_elegirlo_antes_de_tirar"), rp.concat("obligatorio"), "check") + "</div>";
    return h + "</div>";
  }

  function htmlIntencion(r, x, i, n) {
    let h = '<div class="ed-tarjeta"><div class="ed-clave"><b>' + esc(x.texto || x.id || T("editor.sin_nombre")) + "</b>" + barraFila(r.slice(0, -1), i, n) + "</div>" +
      '<div class="ed-fila">' + campo(T("editor.id"), r.concat("id"), "texto", { req: 1 }) + campo(T("editor.como_se_llama_en_la_etiqueta"), r.concat("texto"), "texto") + campo(T("editor.procedimiento_que_corre"), r.concat("procedimiento"), "texto", { dl: "procs" }) + campo(T("editor.peso_de_cada_patron"), r.concat("peso"), "numero") + "</div>" +
      '<div class="ed-fila">' + campo(T("editor.recuerda_la_respuesta_si_se_repite"), r.concat("recordar"), "check") + campo(T("editor.tambien_cuentan_los_temas_de_las"), r.concat("temas"), "check") + campo(T("editor.se_puede_tirar_de_nuevo"), r.concat("repetible"), "checkInv") + campo(T("editor.se_ofrece_en_la_pregunta_abierta"), r.concat("ofrecer_en_abierta"), "check") + "</div>";
    h += "<h4>" + T("editor.patrones_si_la_frase_encaja_suma") + "</h4>";
    (x.patrones || []).forEach((p, j) => { h += '<div class="ed-regla">' + celdaInput(r.concat("patrones", j), "texto", true) + barraFila(r.concat("patrones"), j, x.patrones.length) + "</div>"; });
    h += '<div class="ed-regla ed-asist"><input type="text" placeholder="' + T("editor.palabras_separadas_por_coma_sin_tildes") + '">' +
      btn("patron-asist", T("editor.empieza_con"), ' data-ed-v="empieza" data-ed-r="' + rt(r.concat("patrones")) + '"') + btn("patron-asist", T("editor.contiene"), ' data-ed-v="contiene" data-ed-r="' + rt(r.concat("patrones")) + '"') +
      botonNuevo("patron", r.concat("patrones"), T("editor.patron_escrito_a_mano")) + "</div>";
    h += "<h4>" + T("editor.datos_que_saca_de_la_frase") + "</h4>";
    for (const [k, p] of Object.entries(x.parametros || {})) h += htmlParametro(r.concat("parametros", k), k, p || {}, r.concat("parametros"));
    return h + botonNuevo("parametro", r.concat("parametros"), T("editor.parametro")) + "</div>";
  }

  function tabInterprete() {
    const int = Ed.datos.interprete || {}, ints = int.intenciones || [];
    let h = '<p class="ed-ayuda">' + T("editor.como_the_adventure_table_entiende_lo") + "</p>" +
      '<div class="ed-tarjeta"><h4>' + T("editor.probar_una_frase_aproximado") + '</h4><input type="text" class="ed-probar" data-ed-probar placeholder="' + T("editor.escribi_una_frase_como_la_escribirias") + '" value="' + esc(Ed.probar || "") + '"><div id="ed-probar-res" class="ed-probar-res"></div></div>' +
      '<div class="ed-fila">' + campo(T("editor.intencion_por_defecto_si_ninguna"), ["interprete", "por_defecto"], "texto", { dl: "intenciones" }) + campo(T("editor.eje_con_atajos_y_ayuda_junto"), ["interprete", "fichas"], "texto", { dl: "ejes", ayuda: T("editor.ej_oraculo_probabilidad") }) + "</div><h3>" + T("editor.intenciones") + "</h3>";
    ints.forEach((x, i) => { h += htmlIntencion(["interprete", "intenciones", i], x || {}, i, ints.length); });
    h += botonNuevo("intencion", ["interprete", "intenciones"], T("editor.intencion"));
    h += "<h3>" + T("editor.sugerencias_de_anotacion") + '</h3><p class="ed-ayuda">' + T("editor.si_la_frase_encaja_con_el") + "</p>";
    (int.sugerencias || []).forEach((sg, i) => {
      h += '<div class="ed-fila ed-res">' + campo(T("editor.lista_2"), ["interprete", "sugerencias", i, "lista"], "texto", { dl: "listas", req: 1 }) + campo(T("editor.patron"), ["interprete", "sugerencias", i, "patron"], "texto", { req: 1 }) + barraFila(["interprete", "sugerencias"], i, int.sugerencias.length) + "</div>";
    });
    return h + botonNuevo("sugerencia", ["interprete", "sugerencias"], T("editor.sugerencia"));
  }

  // Qué intenciones sumarían puntos con una frase (el motor hace algo parecido, con más detalles).
  function probar() {
    const caja = $("#ed-probar-res");
    if (!caja) return;
    const txt = U.normalizeText(Ed.probar || "");
    if (!txt) { caja.textContent = ""; return; }
    const filas = [];
    for (const x of ((Ed.datos.interprete || {}).intenciones || [])) {
      let pts = 0;
      const ok = [];
      for (const p of x.patrones || []) { try { if (new RegExp(p).test(txt)) { pts += x.peso === undefined ? 1 : x.peso; ok.push(p); } } catch (e) { /* patrón inválido: lo marcan los avisos */ } }
      if (ok.length) filas.push({ x, pts, ok });
    }
    filas.sort((a, b) => b.pts - a.pts);
    caja.innerHTML = filas.length
      ? filas.map((f, i) => "<div" + (i === 0 ? ' class="gana"' : "") + ">" + T("editor.punto_s", { texto: esc(f.x.texto || f.x.id), pts: f.pts }) + (i === 0 ? " · <i>" + T("editor.gana") + "</i>" : "") + "<br><small>" + f.ok.map((p) => "<code>" + esc(p) + "</code>").join(" ") + "</small></div>").join("")
      : T("editor.ninguna_coincide_se_usa_la_intencion", { x: ((Ed.datos.interprete || {}).por_defecto ? " (" + esc(Ed.datos.interprete.por_defecto) + ")" : "") });
  }

  function patronAsistido(modo, texto) {
    const palabras = texto.split(",").map((w) => U.normalizeText(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
    if (!palabras.length) return null;
    return (modo === "empieza" ? "^(" : "\\b(") + palabras.join("|") + ")\\b";
  }

  function tabReformulaciones() {
    let h = '<p class="ed-ayuda">' + T("editor.reglas_para_reescribir_lo_que_escribio") + "</p>";
    const rf = Ed.datos.reformulaciones || {};
    for (const k of Object.keys(rf)) {
      const r = ["reformulaciones", k], x = rf[k] || {}, reglas = x.reglas || [];
      h += '<div class="ed-tarjeta">' + cabClave(["reformulaciones"], k) +
        '<div class="ed-fila">' + campo(T("editor.modo"), r.concat("modo"), "select", { valores: [{ id: "todas", texto: T("editor.aplica_todas_las_reglas") }, { id: "primera", texto: T("editor.aplica_solo_la_primera_que_coincide") }], req: 1 }) +
        campo(T("editor.la_primera_letra_queda"), r.concat("inicial"), "select", { valores: [{ id: "minuscula", texto: T("editor.en_minuscula") }], vacio: T("editor.como_esta") }) + campo(T("editor.si_ninguna_coincide_no_hay_resultado"), r.concat("requerida"), "check") + "</div>" +
        campo(T("editor.nota"), r.concat("nota"), "texto") + "<h4>" + T("editor.reglas") + "</h4>";
      reglas.forEach((g, j) => {
        const rg = r.concat("reglas", j), tipo = "de" in g ? "de" : "palabra";
        h += '<div class="ed-regla"><select data-ed-regla-tipo="' + rt(rg) + '">' + opcionesSel([{ id: "palabra", texto: T("editor.palabra") }, { id: "de", texto: T("editor.patron_regex") }], tipo) + "</select>" +
          celdaInput(rg.concat(tipo), "texto", true) + "<span>→</span>" + celdaInput(rg.concat("a"), "texto", true) + barraFila(r.concat("reglas"), j, reglas.length) + "</div>";
      });
      h += botonNuevo("regla", r.concat("reglas"), T("editor.regla")) + "</div>";
    }
    return h + botonNuevo("reformulacion", ["reformulaciones"], T("editor.conjunto_de_reglas"));
  }

  // ---------- Pestaña Ayuda ----------

  function tabAyuda() {
    const ay = Ed.datos.ayuda || {};
    const g = ay.guia || {}, secs = g.secciones || [], tuts = ay.tutoriales || {}, avisos = ay.sugerencias || [];
    let h = '<p class="ed-ayuda">' + T("editor.explicaciones_para_quien_usa_este") +
      "</p>";

    h += "<h3>" + T("editor.guia") + "</h3><div class=\"ed-tarjeta\">" + campo(T("editor.titulo_de_la_guia_si_falta"), ["ayuda", "guia", "titulo"], "texto") +
      campo(T("editor.introduccion"), ["ayuda", "guia", "intro"], "area", { filas: 3, ancho: 1 });
    secs.forEach((s, i) => {
      const r = ["ayuda", "guia", "secciones", i];
      h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && s.titulo) || T("editor.sin_titulo")) + "</b>" + barraFila(["ayuda", "guia", "secciones"], i, secs.length) + "</div>" +
        campo(T("editor.titulo_de_la_seccion"), r.concat("titulo"), "texto") + campo(T("editor.texto"), r.concat("texto"), "area", { filas: 4, ancho: 1 }) +
        campo(T("editor.frases_de_ejemplo_una_por_linea"), r.concat("ejemplos"), "lineas", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + campo(T("editor.tutorial_que_se_ofrece_en_esta"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        campo(T("editor.id_de_la_seccion_para_que"), r.concat("id"), "texto") + "</div></div>";
    });
    h += botonNuevo("ayuda-seccion", ["ayuda", "guia", "secciones"], T("editor.seccion")) + "</div>";

    h += "<h3>" + T("editor.tutoriales") + "</h3><p class=\"ed-ayuda\">" + T("editor.cada_paso_muestra_una_tarjeta_y") +
      "</p>";
    for (const k of Object.keys(tuts)) {
      const t = tuts[k] || {}, r = ["ayuda", "tutoriales", k], pasos = Array.isArray(t.pasos) ? t.pasos : [];
      h += '<div class="ed-tarjeta">' + cabClave(["ayuda", "tutoriales"], k, T("editor.borrar_el_tutorial", { k })) +
        '<div class="ed-fila">' + campo(T("editor.titulo"), r.concat("titulo"), "texto") + campo(T("editor.ofrecerlo_la_primera_vez_que_se"), r.concat("ofrecer"), "check") + "</div>" +
        campo(T("editor.descripcion_una_linea"), r.concat("descripcion"), "texto");
      pasos.forEach((p, i) => {
        const rp = r.concat("pasos", i);
        h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + T("editor.paso", { x: (i + 1) }) + (p && p.titulo ? ": " + esc(p.titulo) : "") + "</b>" + barraFila(r.concat("pasos"), i, pasos.length) + "</div>" +
          campo(T("editor.titulo"), rp.concat("titulo"), "texto") + campo(T("editor.texto"), rp.concat("texto"), "area", { filas: 3, ancho: 1 }) +
          '<div class="ed-fila">' + campo(T("editor.donde_que_se_resalta"), rp.concat("donde"), "texto") + campo(T("editor.abrir_ventana"), rp.concat("abrir"), "texto") + "</div>" +
          campo(T("editor.frase_de_ejemplo_boton_probar"), rp.concat("ejemplo"), "texto") + "</div>";
      });
      h += botonNuevo("ayuda-paso", r.concat("pasos"), T("editor.paso_2")) + "</div>";
    }
    h += botonNuevo("ayuda-tutorial", ["ayuda", "tutoriales"], T("editor.tutorial"));

    h += "<h3>" + T("editor.avisos_de_que_sigue") + "</h3><p class=\"ed-ayuda\">" + T("editor.aparecen_una_sola_vez_salvo_que") + "</p>";
    avisos.forEach((s, i) => {
      const r = ["ayuda", "sugerencias", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && (s.id || s.texto)) || T("editor.vacio")).slice(0, 60) + "</b>" + barraFila(["ayuda", "sugerencias"], i, avisos.length) + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.id_para_recordar_que_ya_se"), r.concat("id"), "texto") + campo(T("editor.titulo_del_aviso"), r.concat("titulo"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.cuando_se_usa_el_procedimiento"), r.concat("cuando", "procedimiento"), "texto", { dl: "procs" }) + campo(T("editor.o_la_intencion"), r.concat("cuando", "intencion"), "texto", { dl: "intenciones" }) + campo(T("editor.o_pasa_el_evento"), r.concat("cuando", "evento"), "texto") + "</div>" +
        campo(T("editor.texto"), r.concat("texto"), "area", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + campo(T("editor.frase_de_ejemplo_boton_probar"), r.concat("ejemplo"), "texto") + campo(T("editor.tutorial_que_se_ofrece_id"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        campo(T("editor.seccion_de_la_guia_que_se"), r.concat("guia"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo(T("editor.solo_si_esta_lista_esta_vacia"), r.concat("lista_vacia"), "texto", { dl: "listas" }) + campo(T("editor.mostrar_una_sola_vez"), r.concat("una_vez"), "checkInv") + "</div></div>";
    });
    return h + botonNuevo("ayuda-sugerencia", ["ayuda", "sugerencias"], T("editor.aviso"));
  }

  // ---------- Pestaña Avanzado ----------

  const SECCIONES = [["todo", T("editor.todo_el_paquete")], ["ayuda", T("editor.ayuda_guia_tutoriales_avisos")], ["interprete", T("editor.interprete_intenciones_patrones")], ["reformulaciones", T("editor.reformulaciones")], ["estado", T("editor.estado")], ["opciones", T("editor.opciones")], ["tablas", T("editor.tablas")], ["procedimientos", T("editor.procedimientos")], ["textos", T("editor.textos")]];

  function jsonSeccion() {
    const s = Ed.avanzado.seccion;
    const v = s === "todo" ? Ed.datos : Ed.datos[s];
    return v === undefined ? "" : JSON.stringify(v, null, 1);
  }

  function tabAvanzado() {
    return '<p class="ed-ayuda">' + T("editor.cualquier_parte_del_paquete_como_json") + "</p>" +
      '<div class="ed-barra"><select data-ed-adv>' + opcionesSel(SECCIONES.map(([id, texto]) => ({ id, texto })), Ed.avanzado.seccion) + "</select>" + btn("aplicar-json", T("editor.aplicar")) + "</div>" +
      '<textarea id="ed-adv-texto" class="ed-json ed-grande" rows="26" spellcheck="false">' + esc(jsonSeccion()) + '</textarea><small class="ed-error" id="ed-adv-error" hidden></small>';
  }

  // ---------- Estructura de la ventana ----------

  function cuerpoPestana() {
    switch (Ed.pestana) {
      case "estado": return tabEstado();
      case "opciones": return tabOpciones();
      case "tablas": return tabTablas();
      case "procedimientos": return tabProcedimientos();
      case "textos": return tabTextos();
      case "atajos": return tabAtajos();
      case "interprete": return tabInterprete();
      case "reformulaciones": return tabReformulaciones();
      case "ayuda": return tabAyuda();
      case "avanzado": return tabAvanzado();
      default: return tabGeneral();
    }
  }

  function datalists() {
    const c = Ed.comb;
    const dl = (id, items) => '<datalist id="ed-dl-' + id + '">' + items.map((x) => '<option value="' + esc(x) + '">').join("") + "</datalist>";
    const claves = (o) => Object.keys(o || {});
    return dl("tablas", claves(c && c.tablas)) + dl("procs", claves(c && c.procedimientos)) + dl("listas", claves(c && c.estado && c.estado.listas)) +
      dl("fijables", claves(c && c.estado && c.estado.valores).map((k) => "estado." + k)) + dl("textos", claves(c && c.textos)) + dl("opciones", claves(c && c.opciones)) +
      dl("intenciones", ((c && c.interprete.intenciones) || []).filter((i) => !i.shadow).map((i) => i.id)) + dl("paquetes", Array.from(P.disponibles.keys())) + dl("dados", DADOS) +
      dl("tutoriales", claves(c && c.ayuda && c.ayuda.tutoriales)) +
      dl("ejes", Object.values((c && c.tablas) || {}).flatMap((t) => (t.ejes || []).map((e) => t.id + "." + e.id)));
  }

  function cabecera() {
    const reg = P.disponibles.get(Ed.datos.id);
    const origen = reg && reg.editado ? T("editor.tu_version_de_un_paquete_de") : reg && reg.origen === "app" ? T("editor.paquete_de_la_app") : T("editor.paquete_propio");
    return '<div class="ed-cab"><div><h2>' + esc(Ed.datos.nombre || Ed.datos.id) + ' <small>(' + esc(Ed.datos.id) + " · " + origen + ')</small></h2><span id="ed-estado" class="ed-estado"></span></div><div class="ed-acciones">' +
      btn("guardar", T("editor.guardar"), ' class="primario"') + btn("descargar", T("editor.descargar_js"), "", T("editor.baja_el_paquete_como_esta_ahora")) +
      (reg && reg.editado ? btn("restaurar", T("editor.restaurar_original")) : "") + btn("cerrar", T("editor.cerrar")) + "</div></div>";
  }

  function pintar(arriba) {
    const viejo = $("#ed-cuerpo");
    const pos = viejo && !arriba ? viejo.scrollTop : 0;
    $("#ed-raiz").innerHTML = cabecera() +
      '<nav class="ed-pestanas">' + PESTANAS.map(([id, t]) => '<button type="button" data-ed-op="pestana" data-ed-v="' + id + '"' + (Ed.pestana === id ? ' class="activa"' : "") + ">" + esc(t) + "</button>").join("") + "</nav>" +
      '<div id="ed-cuerpo" class="ed-cuerpo">' + cuerpoPestana() + '</div><div id="ed-avisos" class="ed-avisos"></div><div id="ed-listas">' + datalists() + "</div>";
    $("#ed-cuerpo").scrollTop = pos;
    actualizarEstado();
    probar();
    revisar();
  }

  function actualizarEstado() {
    const e = $("#ed-estado");
    if (e) { e.textContent = Ed.sucio ? T("editor.cambios_sin_guardar") : T("editor.guardado"); e.className = "ed-estado" + (Ed.sucio ? " sucio" : ""); }
  }

  // ---------- Revisión (avisos) ----------

  function combinadoActual() {
    const ids = (Ed.ctx.activeItems || []).slice(), lista = [];
    let incluido = false;
    for (const id of ids) {
      if (id === Ed.datos.id) { lista.push(Ed.datos); incluido = true; continue; }
      const reg = P.disponibles.get(id);
      if (reg) lista.push(reg.datos);
    }
    if (!incluido) { lista.push(Ed.datos); ids.push(Ed.datos.id); }
    return P.combinarDatos(lista, ids);
  }

  function revisar() {
    clearTimeout(Ed.temporizador);
    const caja = $("#ed-avisos");
    if (!caja) return;
    try {
      Ed.comb = combinadoActual();
      const av = Ed.comb.avisos;
      caja.innerHTML = av.length
        ? T("editor.aviso_s_de_los_paquetes_activos", { nAv: av.length }) + "<ul>" + av.slice(0, 25).map((a) => "<li>" + esc(a) + "</li>").join("") + (av.length > 25 ? "<li>" + T("editor.y_mas", { x: (av.length - 25) }) + "</li>" : "") + "</ul>"
        : T("editor.sin_avisos_tablas_completas_referencias");
      caja.className = "ed-avisos" + (av.length ? " con-avisos" : "");
      const l = $("#ed-listas");
      if (l) l.innerHTML = datalists();
    } catch (e) {
      caja.textContent = T("editor.no_se_pudo_revisar_el_paquete", { message: e.message });
      caja.className = "ed-avisos con-avisos";
    }
  }

  function programarRevision() {
    clearTimeout(Ed.temporizador);
    Ed.temporizador = setTimeout(revisar, 500);
  }

  function marcarSucio() {
    if (!Ed.sucio) { Ed.sucio = true; actualizarEstado(); }
  }

  // ---------- Cambios en los campos ----------

  function marcarError(el, mensaje) {
    const e = el.parentElement && el.parentElement.querySelector(".ed-error");
    if (e) { e.hidden = !mensaje; e.textContent = mensaje || ""; }
    el.classList.toggle("ed-mal", Boolean(mensaje));
  }

  function aplicarCampo(el) {
    const tipo = el.dataset.edT;
    const r = JSON.parse(el.dataset.edR);
    let v;
    const partes = (sep) => el.value.split(sep).map((s) => s.trim()).filter(Boolean);
    switch (tipo) {
      case "checkInv": v = el.checked ? undefined : false; break;
      case "check": v = el.checked ? true : el.dataset.edF ? false : undefined; break;
      case "numero": v = el.value.trim() === "" || Number.isNaN(Number(el.value)) ? undefined : Number(el.value); break;
      case "lista": v = partes(","); if (!v.length) v = undefined; break;
      case "nums": v = partes(",").map(Number).filter((n) => !Number.isNaN(n)); if (!v.length) v = undefined; break;
      case "lineas": v = partes("\n"); if (!v.length) v = undefined; break;
      case "valores":
        v = partes("\n").map((l) => { const m = /^(.+?)\s=\s(.+)$/.exec(l); return m ? { id: m[1].trim(), texto: m[2].trim() } : l; });
        if (!v.length) v = undefined;
        break;
      case "json":
      case "cruzada": {
        const txt = el.value.trim();
        if (txt === "") { v = undefined; break; }
        try { v = JSON.parse(txt); marcarError(el, null); } catch (e) { marcarError(el, T("editor.json_invalido", { message: e.message })); return; }
        if (tipo === "cruzada") {
          if (!U.isObject(v)) { marcarError(el, T("editor.tiene_que_ser_un_objeto_con")); return; }
          const t = leer(r.slice(0, -1));
          for (const k of ["ejes", "resultados", "celdas"]) { if (k in v) t[k] = v[k]; else delete t[k]; }
          marcarSucio();
          programarRevision();
          return;
        }
        break;
      }
      default: v = el.value; if (v === "" && !el.dataset.edReq) v = undefined;
    }
    if (tipo === "texto" || tipo === "area") marcarError(el, null);
    fijar(r, v);
    // Otro tipo de opción pide otro tipo de valor por defecto.
    if (r.length === 3 && r[0] === "opciones" && r[2] === "tipo") {
      const o = leer(r.slice(0, 2));
      o.valor = v === "si_no" ? false : v === "numero" ? 0 : v === "pesos" ? {} : "";
      if (v === "eleccion" && !o.valores) o.valores = [T("editor.uno"), T("editor.dos")];
    }
    marcarSucio();
    if (el.dataset.edRe) pintar(); else programarRevision();
  }

  function renombrar(el) {
    const r = JSON.parse(el.dataset.edRen), viejo = el.dataset.edK, nuevo = el.value.trim();
    const obj = leer(r);
    if (!nuevo || nuevo === viejo) { el.value = viejo; return; }
    if (Object.prototype.hasOwnProperty.call(obj, nuevo)) { alert(T("editor.ya_hay_un_elemento_con_el", { nuevo })); el.value = viejo; return; }
    const nuevoObj = {};
    for (const [k, v] of Object.entries(obj)) nuevoObj[k === viejo ? nuevo : k] = v;
    fijar(r, nuevoObj);
    if (r.length === 1 && r[0] === "tablas" && Ed.sel.tabla === viejo) Ed.sel.tabla = nuevo;
    if (r.length === 1 && r[0] === "procedimientos" && Ed.sel.proc === viejo) Ed.sel.proc = nuevo;
    marcarSucio();
    pintar();
  }

  // Cambia el id de un valor de un eje y lo acompaña en las celdas (y en los rangos por columna).
  function renombrarValor(el) {
    const { t, e, j } = JSON.parse(el.dataset.edRenv);
    const tabla = Ed.datos.tablas[t], eje = tabla.ejes[e], v = eje.valores[j];
    const viejo = idValor(v), nuevo = el.value.trim();
    if (!nuevo || nuevo === viejo) { el.value = viejo; return; }
    if (eje.valores.some((x, i) => i !== j && idValor(x) === nuevo)) { alert(T("editor.ya_hay_un_valor_con_el", { nuevo })); el.value = viejo; return; }
    if (U.isObject(v)) v.id = nuevo;
    else eje.valores[j] = typeof v === "number" && !Number.isNaN(Number(nuevo)) ? Number(nuevo) : nuevo;
    const ren = (o) => {
      if (!U.isObject(o) || !(viejo in o)) return o;
      const n = {};
      for (const [k, x] of Object.entries(o)) n[k === viejo ? nuevo : k] = x;
      return n;
    };
    if (tabla.celdas) {
      if (e === 0) tabla.celdas = ren(tabla.celdas);
      else if (e === 1) for (const k of Object.keys(tabla.celdas)) tabla.celdas[k] = ren(tabla.celdas[k]);
    }
    if (tabla.ejes.length === 1) for (const x of tabla.resultados || []) if (x.rangos) x.rangos = ren(x.rangos);
    Ed.sel.celda = null;
    marcarSucio();
    pintar();
  }

  function cambiarTipoParametro(el) {
    const rp = JSON.parse(el.dataset.edParamTipo), viejo = leer(rp) || {}, nuevo = {};
    for (const k of ["texto", "vacio", "defecto"]) if (viejo[k] !== undefined) nuevo[k] = viejo[k];
    if (el.value === "eje") nuevo.eje = ""; else if (el.value === "resto") nuevo.resto = true; else if (el.value === "mencion") nuevo.mencion = "@"; else nuevo.catalogo = true;
    fijar(rp, nuevo);
    marcarSucio();
    pintar();
  }

  // Una regla es «palabra» o «de» (patrón): se cambia la clave sin perder el orden.
  function cambiarTipoRegla(el) {
    const rg = JSON.parse(el.dataset.edReglaTipo), g = leer(rg), viejo = "de" in g ? "de" : "palabra", nuevo = el.value;
    if (viejo === nuevo) return;
    const n = {};
    for (const [k, v] of Object.entries(g)) n[k === viejo ? nuevo : k] = v;
    fijar(rg, n);
    marcarSucio();
    pintar();
  }

  function cambiarTipoPaso(el) {
    const rp = JSON.parse(el.dataset.edPasoTipo);
    const viejo = leer(rp) || {};
    const nuevo = U.clone(NUEVO_PASO[el.value]);
    if (viejo.guardar && PASOS[el.value].campos.some((c) => c[0] === "guardar")) nuevo.guardar = viejo.guardar;
    fijar(rp, nuevo);
    marcarSucio();
    pintar();
  }

  // ---------- Botones ----------

  function nuevo(tipo, r) {
    switch (tipo) {
      case "valor": { const c = contenedor(r, false); c[claveLibre(c, "valor_nuevo")] = { texto: T("editor.valor_nuevo"), inicial: 0 }; break; }
      case "lista": { const c = contenedor(r, false); c[claveLibre(c, "lista_nueva")] = { texto: T("editor.lista_nueva") }; break; }
      case "campo": { const c = contenedor(r, false); c[claveLibre(c, "campo_nuevo")] = { texto: T("editor.campo_nuevo"), valores: [T("editor.uno"), T("editor.dos")] }; break; }
      case "opcion": { const c = contenedor(r, false); c[claveLibre(c, "opcion_nueva")] = { texto: T("editor.opcion_nueva"), tipo: "si_no", valor: false }; break; }
      case "texto": { const c = contenedor(r, false); c[claveLibre(c, "texto.nuevo")] = [""]; break; }
      case "atajo": contenedor(r, true).push({ texto: T("editor.atajo_nuevo") }); break;
      case "intencion": contenedor(r, true).push({ id: "intencion_nueva", texto: T("editor.intencion_nueva"), procedimiento: "", patrones: [] }); break;
      case "patron": contenedor(r, true).push(""); break;
      case "parametro": { const c = contenedor(r, false); c[claveLibre(c, "parametro")] = { texto: T("editor.parametro_2"), resto: true }; break; }
      case "sugerencia": contenedor(r, true).push({ lista: "", patron: "" }); break;
      case "ayuda-seccion": contenedor(r, true).push({ titulo: T("editor.seccion_nueva"), texto: "" }); break;
      case "ayuda-tutorial": { const c = contenedor(r, false); c[claveLibre(c, "tutorial_nuevo")] = { titulo: T("editor.tutorial_nuevo"), pasos: [{ titulo: T("editor.primer_paso"), texto: "" }] }; break; }
      case "ayuda-paso": contenedor(r, true).push({ titulo: T("editor.paso_nuevo"), texto: "" }); break;
      case "ayuda-sugerencia": contenedor(r, true).push({ id: "aviso_nuevo", cuando: { evento: "inicio" }, texto: "" }); break;
      case "reformulacion": { const c = contenedor(r, false); c[claveLibre(c, "reformulacion")] = { modo: "todas", reglas: [] }; break; }
      case "regla": contenedor(r, true).push({ palabra: "", a: "" }); break;
      case "entrada": { const c = contenedor(r, true); const t = leer(r.slice(0, -1)); c.push(t && t.dado === "pesos" ? { texto: "", peso: 1 } : { rango: String(siguienteRango(c)), texto: "" }); break; }
      case "proc": { const c = contenedor(["procedimientos"], false); const k = claveLibre(c, "procedimiento_nuevo"); c[k] = { nombre: T("editor.procedimiento_nuevo"), pasos: [] }; Ed.sel.proc = k; break; }
      case "tabla-simple": { const c = contenedor(["tablas"], false); const k = claveLibre(c, "tabla_nueva"); c[k] = { nombre: T("editor.tabla_nueva"), tipo: "simple", dado: "d100", entradas: [{ rango: "1-100", texto: "" }] }; Ed.sel.tabla = k; break; }
      case "tabla-cruzada": {
        const c = contenedor(["tablas"], false);
        const k = claveLibre(c, "tabla_cruzada");
        const celda = () => ({ entradas: [{ rango: "1-100", texto: "" }] });
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100", ejes: [{ id: "eje", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }], celdas: { a: celda(), b: celda() } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-rangos": {
        const c = contenedor(["tablas"], false), k = claveLibre(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100", ejes: [{ id: "columna", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }],
          resultados: [{ id: "uno", texto: T("editor.resultado_uno"), rangos: { a: "1-50", b: "1-50" } }, { id: "dos", texto: T("editor.resultado_dos"), rangos: { a: "51-100", b: "51-100" } }] };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-numeros": {
        const c = contenedor(["tablas"], false), k = claveLibre(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100",
          ejes: [{ id: "fila", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }, { id: "columna", valores: [{ id: "x", texto: "X" }, { id: "y", texto: "Y" }] }],
          resultados: [{ id: "si", texto: T("editor.si"), si: "tirada <= celda[0]" }, { id: "no", texto: T("editor.no") }],
          celdas: { a: { x: [50], y: [50] }, b: { x: [50], y: [50] } } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "eje-valor": {
        const c = contenedor(r, true), t = leer(r.slice(0, 2));
        if (c.length && c.every((x) => typeof x === "number")) c.push(Math.max(...c) + 1);
        else { let n = c.length + 1; while (c.some((x) => idValor(x) === "v" + n)) n++; c.push({ id: "v" + n, texto: T("editor.valor_nuevo") }); }
        completarCeldas(t);
        break;
      }
      case "resultado": {
        const c = contenedor(r, true), t = leer(r.slice(0, -1));
        let n = c.length + 1;
        while (c.some((x) => x.id === "r" + n)) n++;
        c.push(formaCruzada(t) === "rangos" ? { id: "r" + n, texto: T("editor.resultado_nuevo"), rangos: {} } : { id: "r" + n, texto: T("editor.resultado_nuevo"), si: "" });
        break;
      }
      default: return;
    }
    marcarSucio();
    pintar();
  }

  function alClic(ev) {
    const b = ev.target.closest("[data-ed-op]");
    if (!b) return;
    ev.stopPropagation();
    const d = b.dataset;
    const r = d.edR ? JSON.parse(d.edR) : null;
    switch (d.edOp) {
      case "cerrar": intentarCerrar(); break;
      case "guardar": guardar(); break;
      case "descargar": U.download(Ed.datos.id + ".js", "Narrador.paquete(" + JSON.stringify(Ed.datos, null, 1) + ");\n", "text/javascript"); break;
      case "restaurar":
        if (confirm(T("editor.volver_al_paquete_original_se_pierde", { id: Ed.datos.id }))) {
          P.restaurar(Ed.datos.id);
          Ed.sucio = false;
          if (Ed.ctx.alGuardar) Ed.ctx.alGuardar(Ed.datos.id);
          $("#editor-paquete").close();
        }
        break;
      case "pestana":
        Ed.pestana = d.edV;
        if (Ed.pestana === "avanzado") Ed.avanzado.seccion = Ed.avanzado.seccion || "todo";
        pintar(true);
        break;
      case "nuevo": nuevo(d.edV, r); break;
      case "borrar": {
        if (d.edC && !confirm(d.edC)) return;
        const c = leer(r);
        if (Array.isArray(c)) c.splice(Number(d.edI), 1); else delete c[d.edI];
        marcarSucio();
        pintar();
        break;
      }
      case "subir":
      case "bajar": {
        const a = leer(r), i = Number(d.edI), j = d.edOp === "subir" ? i - 1 : i + 1;
        if (a && j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; marcarSucio(); pintar(); }
        break;
      }
      case "paso": {
        const k = b.parentElement.querySelector("[data-ed-nuevo-paso]").value;
        contenedor(r, true).push(U.clone(NUEVO_PASO[k]));
        marcarSucio();
        pintar();
        break;
      }
      case "devolver-varios": case "devolver-uno": {
        const rp = b.closest(".ed-paso-cuerpo").querySelector("[data-ed-r]");
        const ruta = JSON.parse(rp.dataset.edR);
        fijar(ruta, d.edOp === "devolver-varios" ? { texto: "" } : "");
        marcarSucio();
        pintar();
        break;
      }
      case "lista-a-entradas": {
        const t = leer(r);
        t.entradas = (t.lista || []).map((x, i) => ({ rango: String(i + 1), texto: x }));
        delete t.lista;
        marcarSucio();
        pintar();
        break;
      }
      case "pegar": {
        const t = leer(r), area = $("#ed-pegar");
        const porPesos = t.dado === "pesos";
        const previas = Array.isArray(t.entradas) ? t.entradas : [];
        const base = d.edV === "agregar" ? previas : [];
        const filas = filasDesdeTexto(area.value, siguienteRango(base), porPesos);
        if (!filas.length) return;
        t.entradas = base.concat(filas);
        delete t.lista;
        marcarSucio();
        pintar();
        break;
      }
      case "patron-asist": {
        const patron = patronAsistido(d.edV, b.parentElement.querySelector("input").value);
        if (!patron) return;
        contenedor(r, true).push(patron);
        marcarSucio();
        pintar();
        break;
      }
      case "aplicar-json": aplicarAvanzado(); break;
      case "celda-crear": {
        const t = leer(r.slice(0, 2));
        fijar(r, { entradas: [{ rango: "1-" + (U.diceBounds(t.dado) || [1, 100])[1], texto: "" }] });
        marcarSucio();
        pintar();
        break;
      }
      default: break;
    }
  }

  function aplicarAvanzado() {
    const area = $("#ed-adv-texto"), err = $("#ed-adv-error");
    let v;
    const txt = area.value.trim();
    try { v = txt === "" ? undefined : JSON.parse(txt); }
    catch (e) { err.hidden = false; err.textContent = T("editor.json_invalido", { message: e.message }); return; }
    const s = Ed.avanzado.seccion;
    if (s === "todo") {
      if (!U.isObject(v)) { err.hidden = false; err.textContent = T("editor.el_paquete_tiene_que_ser_un"); return; }
      if (v.id !== Ed.datos.id) { err.hidden = false; err.textContent = T("editor.el_id_tiene_que_seguir_siendo", { id: Ed.datos.id }); return; }
      if (v.formato !== 1) { err.hidden = false; err.textContent = T("editor.el_formato_tiene_que_ser_1"); return; }
      Ed.datos = v;
    } else if (v === undefined) delete Ed.datos[s];
    else Ed.datos[s] = v;
    marcarSucio();
    pintar();
  }

  function alCambiar(ev) {
    const el = ev.target;
    if (el.dataset.edRen) { if (ev.type === "change") renombrar(el); return; }
    if (el.dataset.edPasoTipo) { if (ev.type === "change") cambiarTipoPaso(el); return; }
    if (el.dataset.edSel) { if (ev.type === "change") { Ed.sel[el.dataset.edSel] = el.value; Ed.sel.celda = null; pintar(true); } return; }
    if (el.dataset.edCelda !== undefined) { if (ev.type === "change") { Ed.sel.celda[Number(el.dataset.edCelda)] = el.value; pintar(); } return; }
    if (el.dataset.edProbar !== undefined) { Ed.probar = el.value; probar(); return; }
    if (el.dataset.edParamTipo) { if (ev.type === "change") cambiarTipoParametro(el); return; }
    if (el.dataset.edReglaTipo) { if (ev.type === "change") cambiarTipoRegla(el); return; }
    if (el.dataset.edRenv) { if (ev.type === "change") renombrarValor(el); return; }
    if (el.dataset.edAdv !== undefined) { if (ev.type === "change") { Ed.avanzado.seccion = el.value; pintar(true); } return; }
    if (!el.dataset.edT) return;
    // Casillas y desplegables avisan por «change»; el resto, mientras se escribe («input»).
    const porCambio = el.tagName === "SELECT" || el.type === "checkbox" || Boolean(el.dataset.edRe);
    if (porCambio === (ev.type === "change")) aplicarCampo(el);
  }

  // ---------- Abrir, guardar, cerrar ----------

  function guardar() {
    try {
      P.guardarEdicion(Ed.datos);
      Ed.sucio = false;
      pintar();
      if (Ed.ctx.alGuardar) Ed.ctx.alGuardar(Ed.datos.id);
    } catch (e) {
      alert(T("editor.no_se_pudo_guardar", { message: e.message }));
    }
  }

  function intentarCerrar() {
    if (Ed.sucio && !confirm(T("editor.hay_cambios_sin_guardar_cerrar_igual"))) return;
    Ed.sucio = false;
    $("#editor-paquete").close();
  }

  function abrir(id, ctx) {
    const reg = P.disponibles.get(id);
    if (!reg) return;
    Ed.datos = U.clone(reg.datos);
    Ed.ctx = Object.assign({ activeItems: [], alGuardar: null }, ctx || {});
    Ed.pestana = "general";
    Ed.sel = { tabla: null, proc: null, celda: null };
    Ed.avanzado = { seccion: "todo" };
    Ed.probar = "";
    Ed.sucio = false;
    Ed.comb = null;
    pintar(true);
    const dlg = $("#editor-paquete");
    if (!dlg.open) dlg.showModal();
  }

  function iniciar() {
    const dlg = $("#editor-paquete");
    if (!dlg) return;
    dlg.addEventListener("click", alClic);
    dlg.addEventListener("input", alCambiar);
    dlg.addEventListener("change", alCambiar);
    dlg.addEventListener("cancel", (ev) => { ev.preventDefault(); intentarCerrar(); });
  }

  N.editor = { abrir, filasDesdeTexto, patronAsistido };
  document.addEventListener("DOMContentLoaded", iniciar);
})(Narrador);
