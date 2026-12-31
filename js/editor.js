// Editor of content packs, inside the app. It works on a copy of the pack and only on saving
// is it written to the browser (see packs.js). Everything it edits is the format of docs/pack-format.md.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils, P = N.packs;
  const esc = U.escapeHtml;
  const $ = (s) => document.querySelector(s);

  const Ed = {
    datos: null,      // copy being edited
    tab: "general",
    sel: { tabla: null, proc: null, celda: null },
    advanced: { seccion: "todo" },
    ctx: { activeItems: [], onSave: null },
    comb: null,       // combined content of the active packs with this change (for warnings and suggestions)
    dirty: false,
    timer: null,
    test: "",
  };

  const TABS = [
    ["general", T("editor.general")], ["estado", T("editor.estado")], ["opciones", T("editor.opciones")], ["tablas", T("editor.tablas")],
    ["procedimientos", T("editor.procedimientos")], ["textos", T("editor.textos")], ["atajos", T("editor.atajos")], ["interprete", T("editor.interprete")], ["reformulaciones", T("editor.reformulaciones")], ["ayuda", T("editor.ayuda")], ["avanzado", T("editor.avanzado_json")],
  ];

  // ---------- Access to the data by path ----------

  const rt = (r) => esc(JSON.stringify(r));

  function read(r) {
    let x = Ed.datos;
    for (const k of r) { if (x === null || x === undefined) return undefined; x = x[k]; }
    return x;
  }

  // Goes to the path creating whatever is missing; the last one is an array or an object depending on `array`.
  function container(r, fix) {
    let x = Ed.datos;
    r.forEach((k, i) => {
      if (x[k] === null || x[k] === undefined || typeof x[k] !== "object") x[k] = i === r.length - 1 && fix ? [] : {};
      x = x[k];
    });
    return x;
  }

  function setValue(r, v) {
    const parentItem = r.length > 1 ? container(r.slice(0, -1), false) : Ed.datos;
    const k = r[r.length - 1];
    if (v === undefined) { if (Array.isArray(parentItem)) parentItem.splice(k, 1); else delete parentItem[k]; }
    else parentItem[k] = v;
  }

  function freeKey(obj, base) {
    let k = base, n = 2;
    while (obj && Object.prototype.hasOwnProperty.call(obj, k)) k = base + n++;
    return k;
  }

  // ---------- Form pieces ----------

  function selectOptions(values, current, isEmpty) {
    let h = isEmpty !== undefined ? '<option value="">' + esc(isEmpty) + "</option>" : "";
    for (const v of values) {
      const id = U.isObject(v) ? v.id : v, tx = U.isObject(v) ? v.texto : v;
      h += '<option value="' + esc(id) + '"' + (String(id) === String(current) ? " selected" : "") + ">" + esc(tx) + "</option>";
    }
    return h;
  }

  function linesOf(v) {
    return (Array.isArray(v) ? v : []).map((x) => (U.isObject(x) ? x.id + " = " + (x.texto || "") : x)).join("\n");
  }

  // A field tied to a path of the data. Types: texto, numero, check, area, lineas, valores, lista, json, select, cruzada.
  function field(tag, r, type, o) {
    o = o || {};
    let v = read(r);
    if (type === "cruzada") {
      const t = read(r.slice(0, -1)) || {};
      v = {};
      for (const k of ["ejes", "resultados", "celdas"]) if (t[k] !== undefined) v[k] = t[k];
    }
    const at = ' data-ed-r="' + rt(r) + '" data-ed-t="' + type + '"' + (o.req ? ' data-ed-req="1"' : "") + (o.re ? ' data-ed-re="1"' : "") + (o.fake ? ' data-ed-f="1"' : "");
    let ctl;
    if (type === "checkInv") ctl = '<input type="checkbox"' + at + (v === false ? "" : " checked") + ">";
    else if (type === "check") ctl = '<input type="checkbox"' + at + (v ? " checked" : "") + ">";
    else if (type === "numero") ctl = '<input type="number" step="any"' + at + ' value="' + esc(v === undefined ? "" : v) + '">';
    else if (type === "select") ctl = "<select" + at + ">" + selectOptions(o.valores || [], v, o.vacio) + "</select>";
    else if (type === "area") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '">' + esc(v === undefined ? "" : v) + "</textarea>";
    else if (type === "lineas" || type === "valores") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '" placeholder="' + esc(o.marca || T("editor.uno_por_linea")) + '">' + esc(linesOf(v)) + "</textarea>";
    else if (type === "json" || type === "cruzada") ctl = '<textarea class="ed-json"' + at + ' rows="' + (o.filas || (type === "cruzada" ? 16 : 3)) + '" spellcheck="false">' + esc(v === undefined ? "" : JSON.stringify(v, null, 1)) + "</textarea>";
    else if (type === "lista") ctl = '<input type="text"' + at + ' value="' + esc(Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "") + '">';
    else ctl = '<input type="text"' + at + (o.dl ? ' list="ed-dl-' + o.dl + '"' : "") + (o.only ? " readonly" : "") + ' value="' + esc(v === undefined ? "" : v) + '">';
    return '<label class="ed-campo ed-c-' + type + (o.ancho ? " ed-ancho" : "") + '"><span>' + esc(tag) + "</span>" + ctl +
      (o.ayuda ? "<small>" + esc(o.ayuda) + "</small>" : "") + '<small class="ed-error" hidden></small></label>';
  }

  const btn = (op, text, extra, title) => '<button type="button" data-ed-op="' + op + '"' + (extra || "") + (title ? ' title="' + esc(title) + '"' : "") + ">" + text + "</button>";
  const data = (o) => Object.entries(o).map(([k, v]) => " data-ed-" + k + '="' + esc(v) + '"').join("");

  // Header of an element with a key (editable id + delete).
  function keyHeader(rObj, k, confirmIt) {
    return '<div class="ed-clave"><label>' + T("editor.id") + ' <input type="text" data-ed-ren="' + rt(rObj) + '" data-ed-k="' + esc(k) + '" value="' + esc(k) + '"></label>' +
      btn("borrar", T("editor.borrar"), ' data-ed-r="' + rt(rObj) + '" data-ed-i="' + esc(k) + '" data-ed-c="' + esc(confirmIt || T("editor.borrar_2", { k })) + '"') + "</div>";
  }

  const newButton = (type, r, text) => btn("nuevo", text, ' data-ed-v="' + type + '" data-ed-r="' + rt(r) + '"');

  // ↑ ↓ × bar of an element of an array.
  function barRow(r, i, n) {
    const a = ' data-ed-r="' + rt(r) + '" data-ed-i="' + i + '"';
    return '<span class="ed-mover">' + btn("subir", "↑", a + (i === 0 ? " disabled" : ""), T("editor.subir")) + btn("bajar", "↓", a + (i === n - 1 ? " disabled" : ""), T("editor.bajar")) + btn("borrar", "×", a, T("editor.borrar_3")) + "</span>";
  }

  // ---------- General tab ----------

  function generalTab() {
    const reg = P.available.get(Ed.datos.id);
    let h = "";
    if (reg && reg.edited) h += '<p class="ed-nota">' + T("editor.es_tu_version_de_un_paquete") + "</p>";
    h += '<div class="ed-fila">' + field(T("editor.id_no_se_cambia"), ["id"], "texto", { only: 1 }) + field(T("editor.nombre"), ["nombre"], "texto", { req: 1 }) + field(T("editor.nombre_corto_menu_de_atajos_y"), ["nombre_corto"], "texto") + "</div>";
    h += '<div class="ed-fila">' + field(T("editor.version"), ["version"], "texto") + field(T("editor.idioma"), ["idioma"], "texto") + field(T("editor.licencia"), ["licencia"], "texto") + "</div>";
    h += field(T("editor.fuente_de_donde_sale_el_contenido"), ["fuente"], "texto");
    h += field(T("editor.reemplaza_al_paquete_id"), ["reemplaza"], "texto", { dl: "paquetes", ayuda: T("editor.lo_pone_solo_una_copia_asi") });
    h += field(T("editor.requiere_ids_de_otros_paquetes"), ["requiere"], "lista", { ayuda: T("editor.solo_avisa_si_falta_alguno_no"), dl: "paquetes" });
    h += field(T("editor.apagado_en_las_partidas_nuevas"), ["apagado_en_partidas_nuevas"], "check", { ayuda: T("editor.una_partida_nueva_arranca_sin_este") });
    h += field(T("editor.activarlo_en_las_partidas_existentes"), ["activar_en_partidas_existentes"], "check", { ayuda: T("editor.al_abrir_una_partida_que_no") });
    h += '<p class="ed-ayuda">' + T("editor.al_duplicar_o_crear_un_paquete") + "</p>";
    return h;
  }

  // ---------- State tab ----------

  function stateTab() {
    const est = Ed.datos.estado || {};
    let h = "<h3>" + T("editor.valores") + '</h3><p class="ed-ayuda">' + T("editor.numeros_que_la_partida_recuerda_ej") + "</p>";
    for (const k of Object.keys(est.valores || {})) {
      const r = ["estado", "valores", k];
      h += '<div class="ed-tarjeta">' + keyHeader(["estado", "valores"], k) +
        '<div class="ed-fila">' + field(T("editor.texto"), r.concat("texto"), "texto") + field(T("editor.inicial"), r.concat("inicial"), "numero") + field(T("editor.minimo"), r.concat("min"), "numero") + field(T("editor.maximo"), r.concat("max"), "numero") + "</div>" +
        field(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") + field(T("editor.empieza_plegado_en_el_panel"), r.concat("plegado"), "check") +
        field(T("editor.ayuda_boton_explicacion_mas_larga"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) + "</div>";
    }
    h += newButton("valor", ["estado", "valores"], T("editor.valor"));
    h += "<h3>" + T("editor.listas") + '</h3><p class="ed-ayuda">' + T("editor.cosas_que_la_partida_anota_pnjs") + "</p>";
    for (const k of Object.keys(est.listas || {})) {
      const r = ["estado", "listas", k];
      h += '<div class="ed-tarjeta">' + keyHeader(["estado", "listas"], k) +
        '<div class="ed-fila">' + field(T("editor.texto"), r.concat("texto"), "texto") + field(T("editor.marca_para_mencionarla"), r.concat("mencion"), "texto", { ayuda: T("editor.ej_o") }) + "</div>" +
        field(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") +
        field(T("editor.ayuda_boton_junto_al_titulo_de"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) +
        (((est.listas[k] || {}).mapa || {}).texto ? field(T("editor.ayuda_del_mapa_boton_dentro_del"), r.concat("mapa", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        (((est.listas[k] || {}).mapa || {}).generador ? field(T("editor.ayuda_de_generar_un_mapa_boton"), r.concat("mapa", "generador", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        '<div class="ed-fila">' + field(T("editor.registro_titulo_vacio_sin_registro"), r.concat("registro", "texto"), "texto", { ayuda: T("editor.cada_elemento_guarda_lineas_con_lo") }) +
        field(T("editor.registro_de_donde_sale_cada_dato"), r.concat("registro", "origenes"), "valores", { marca: T("editor.uno_por_linea_id_texto"), filas: 2 }) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.mapa_de_hexagonos_titulo_vacio_sin"), r.concat("mapa", "texto"), "texto") + field(T("editor.mapa_campo_con_el_codigo_id"), r.concat("mapa", "campo"), "texto", { ayuda: T("editor.un_campo_de_texto_con_columna") }) +
        field(T("editor.mapa_campo_que_da_la_intensidad"), r.concat("mapa", "color_por"), "texto") + "</div>";
      const fields = (est.listas[k] || {}).campos || {};
      h += "<h4>" + T("editor.campos_de_cada_elemento") + "</h4>" +
        field(T("editor.orden_de_los_campos_json_lista"), r.concat("orden"), "json", { ayuda: T("editor.ej_tipo_codigo_dentro_los_que") }) +
        field(T("editor.campos_que_dependen_de_otro_json"), r.concat("mostrar"), "json", { ayuda: T("editor.ej_con_una_lista_de_condiciones") }) +
        field(T("editor.deducir_un_campo_vacio_desde_otro"), r.concat("inferir"), "json", { ayuda: T("editor.ej_sirve_para_elementos_viejos_que") });
      for (const ck of Object.keys(fields)) {
        const rc = r.concat("campos", ck);
        h += '<div class="ed-subtarjeta">' + keyHeader(r.concat("campos"), ck) +
          '<div class="ed-fila">' + field(T("editor.texto"), rc.concat("texto"), "texto") + field(T("editor.valor_por_defecto_id"), rc.concat("defecto"), "texto") + "</div>" +
          '<div class="ed-fila">' + field(T("editor.clase_de_campo"), rc.concat("tipo"), "select", { valores: [{ id: "texto", texto: T("editor.texto_corto") }, { id: "lista", texto: T("editor.elegir_un_elemento_de_una_lista") }, { id: "varios", texto: T("editor.tildar_varios_elementos_de_una_o") }, { id: "relaciones", texto: T("editor.un_nivel_con_cada_elemento_de") }, { id: "barra", texto: T("editor.barra_de_avance_un_numero_de") }], vacio: T("editor.elegir_de_valores_fijos_abajo") }) +
          field(T("editor.lista_a_la_que_apunta"), rc.concat("lista"), "texto", { dl: "listas", ayuda: T("editor.solo_para_elegir_un_elemento_puede") }) +
          field(T("editor.mostrar_antes_del_nombre"), rc.concat("antes_del_nombre"), "check") + "</div>" +
          field(T("editor.listas_de_las_que_se_tilda"), rc.concat("listas"), "json", { ayuda: T("editor.ej_pnjs_pjs_se_guarda_una") }) +
          '<div class="ed-fila">' + field(T("editor.maximo_solo_barra"), rc.concat("max"), "numero") + field(T("editor.maximo_desde_otro_campo_solo_barra"), rc.concat("max_campo"), "texto", { ayuda: T("editor.id_de_otro_campo_del_elemento") }) +
          field(T("editor.al_llenarse_procedimiento_solo_barra"), rc.concat("al_llenarse"), "texto", { dl: "procs" }) + "</div>" +
          field(T("editor.valores_posibles"), rc.concat("valores"), "valores", { marca: T("editor.uno_por_linea_id_texto_o"), ayuda: T("editor.si_hay_valores_el_campo_se") }) + "</div>";
      }
      h += newButton("campo", r.concat("campos"), T("editor.campo")) + "</div>";
    }
    h += newButton("lista", ["estado", "listas"], T("editor.lista"));
    return h;
  }

  // ---------- Options tab ----------

  const OPTION_TYPES = [["si_no", T("editor.si_no")], ["numero", T("editor.numero")], ["texto", T("editor.texto")], ["procedimiento", T("editor.procedimiento")], ["tabla", T("editor.tabla")], ["eleccion", T("editor.elegir_de_una_lista")], ["pesos", T("editor.pesos_de_una_tabla")]].map(([id, text]) => ({ id, texto: text }));

  function optionsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.variantes_que_el_jugador_cambia_por") + "</p>";
    const ops = Ed.datos.opciones || {};
    for (const k of Object.keys(ops)) {
      const r = ["opciones", k], o = ops[k] || {};
      h += '<div class="ed-tarjeta">' + keyHeader(["opciones"], k) +
        '<div class="ed-fila">' + field(T("editor.texto"), r.concat("texto"), "texto") + field(T("editor.tipo"), r.concat("tipo"), "select", { valores: OPTION_TYPES, re: 1 }) + "</div>";
      if (o.tipo === "si_no") h += field(T("editor.valor_por_defecto"), r.concat("valor"), "check", { fake: 1 });
      else if (o.tipo === "numero") h += field(T("editor.valor_por_defecto"), r.concat("valor"), "numero");
      else if (o.tipo === "procedimiento") h += field(T("editor.valor_por_defecto_id_del_procedimiento"), r.concat("valor"), "texto", { dl: "procs" });
      else if (o.tipo === "tabla") h += field(T("editor.valor_por_defecto_id_de_la"), r.concat("valor"), "texto", { dl: "tablas" });
      else if (o.tipo === "eleccion") h += field(T("editor.valores_posibles"), r.concat("valores"), "valores", { marca: T("editor.uno_por_linea_id_texto_o") }) + field(T("editor.valor_por_defecto"), r.concat("valor"), "texto");
      else if (o.tipo === "pesos") h += field(T("editor.tabla_por_pesos"), r.concat("tabla"), "texto", { dl: "tablas" }) + field(T("editor.pesos_por_defecto_json_id_de"), r.concat("valor"), "json");
      else h += field(T("editor.valor_por_defecto"), r.concat("valor"), "texto");
      h += field(T("editor.nota"), r.concat("nota"), "texto") + "</div>";
    }
    return h + newButton("opcion", ["opciones"], T("editor.opcion"));
  }

  // ---------- Steps (procedures and the tables' «luego») ----------

  const STEP_ORDER = ["tirar", "dado", "si", "repetir", "elegir", "buscar", "fijar", "agregar", "sugerir", "sugerir_nota", "llamar", "reformular", "preguntar", "decir", "escena", "contexto", "ayuda_evento", "devolver"];
  // [key, label, type, options]. `req`: the key is not deleted even if it is left empty.
  const STEPS = {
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
  const NEW_STEP = {
    tirar: { tirar: "" }, dado: { dado: "1d6" }, si: { si: "", entonces: [] }, repetir: { repetir: "2", pasos: [] }, elegir: { elegir: "" },
    buscar: { buscar: "", nombre: "" }, fijar: { fijar: "", valor: "" }, agregar: { agregar: "", nombre: "" }, sugerir: { sugerir: "", nombre: "" }, sugerir_nota: { sugerir_nota: "", nombre: "" },
    llamar: { llamar: "" }, reformular: { reformular: "", reglas: [] }, preguntar: { preguntar: "", libre: true }, decir: { decir: "" }, escena: { escena: "abrir" }, contexto: { contexto: "", borrador: "" }, ayuda_evento: { ayuda_evento: "" }, devolver: { devolver: "" },
  };

  const stepType = (p) => (U.isObject(p) ? STEP_ORDER.find((k) => k in p) || null : null);

  function stepsHtml(r) {
    const steps = read(r);
    const list = Array.isArray(steps) ? steps : [];
    let h = '<div class="ed-pasos">';
    list.forEach((p, i) => { h += stepHtml(r.concat(i), p, r, i, list.length); });
    h += '<div class="ed-nuevo-paso"><select data-ed-nuevo-paso>' + selectOptions(STEP_ORDER.map((k) => ({ id: k, texto: STEPS[k].texto })), "tirar") + "</select>" +
      btn("paso", T("editor.agregar_paso"), ' data-ed-r="' + rt(r) + '"') + "</div></div>";
    return h;
  }

  function stepHtml(rp, p, rList, i, n) {
    const k = stepType(p);
    let h = '<div class="ed-paso"><div class="ed-paso-cab"><span class="ed-n">' + (i + 1) + "</span>";
    if (k) h += '<select data-ed-paso-tipo="' + rt(rp) + '">' + selectOptions(STEP_ORDER.map((x) => ({ id: x, texto: STEPS[x].texto })), k) + "</select>";
    else h += "<b>" + T("editor.paso_no_reconocido") + "</b>";
    h += barRow(rList, i, n) + "</div>";
    if (!k) return h + field(T("editor.paso_json"), rp, "json", { filas: 4, ancho: 1 }) + "</div>";
    h += '<div class="ed-paso-cuerpo">';
    for (const [key, tag, type, o] of STEPS[k].campos) {
      const r = rp.concat(key);
      if (type === "pasos") h += '<div class="ed-anidado"><div class="ed-titulo-anidado">' + esc(tag) + "</div>" + stepsHtml(r) + "</div>";
      else if (type === "devolver") {
        const v = p.devolver;
        h += U.isObject(v)
          ? field(T("editor.valores_con_nombre_json_nombre"), r, "json", { filas: 3, ancho: 1 }) + btn("devolver-uno", T("editor.devolver_un_solo_valor"))
          : field(T("editor.expresion", { etiqueta: tag }), r, "texto", { req: 1 }) + btn("devolver-varios", T("editor.devolver_varios_valores_con_nombre"));
      } else h += field(tag, r, type, o);
    }
    return h + "</div></div>";
  }

  // ---------- Procedures tab ----------

  function proceduresTab() {
    const procs = Ed.datos.procedimientos || {};
    const keys = Object.keys(procs);
    if (!keys.includes(Ed.sel.proc)) Ed.sel.proc = keys[0] || null;
    let h = '<div class="ed-barra"><select data-ed-sel="proc">' + selectOptions(keys.map((k) => ({ id: k, texto: (procs[k] && procs[k].nombre ? procs[k].nombre + " · " : "") + k })), Ed.sel.proc) + "</select>" +
      btn("nuevo", T("editor.procedimiento_2"), ' data-ed-v="proc" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.proc) return h + '<p class="vacio">' + T("editor.este_paquete_no_tiene_procedimientos") + "</p>";
    const r = ["procedimientos", Ed.sel.proc];
    h += '<div class="ed-tarjeta">' + keyHeader(["procedimientos"], Ed.sel.proc, T("editor.borrar_el_procedimiento", { proc: Ed.sel.proc })) +
      '<div class="ed-fila">' + field(T("editor.nombre_para_pedirlo_por_nombre"), r.concat("nombre"), "texto") + field(T("editor.sinonimos_separados_por_coma"), r.concat("sinonimos"), "lista") + "</div>" +
      "<h4>" + T("editor.pasos") + "</h4>" + stepsHtml(r.concat("pasos")) + "</div>";
    return h;
  }

  // ---------- Tables tab ----------

  const DICE = ["d4", "d6", "d8", "d10", "d12", "d20", "d100", "2d6", "pesos"];

  // «1-6 | text», «7: text» or just «text» (numbered in sequence) → entries.
  function rowsFromText(text, from, byWeights) {
    let nextId = from;
    const out = [];
    for (const line of String(text).split(/\r?\n/)) {
      if (!line.trim()) continue;
      if (byWeights) { out.push({ texto: line.trim(), peso: 1 }); continue; }
      const m = /^\s*(\d+(?:\s*[-–]\s*\d+)?)\s*(?:\||\t|:)\s*(.*\S)\s*$/.exec(line);
      if (m) {
        const range = m[1].replace(/\s+/g, "").replace("–", "-");
        const rg = U.readRange(range);
        out.push({ rango: range, texto: m[2] });
        if (rg) nextId = rg[1] + 1;
      } else { out.push({ rango: String(nextId), texto: line.trim() }); nextId++; }
    }
    return out;
  }

  function nextRange(entries) {
    let max = 0;
    for (const e of entries) { const rg = U.readRange(e.rango); if (rg && rg[1] > max) max = rg[1]; }
    return max + 1;
  }

  function tablesTab() {
    const tables = Ed.datos.tablas || {};
    const keys = Object.keys(tables);
    if (!keys.includes(Ed.sel.tabla)) Ed.sel.tabla = keys[0] || null;
    let h = '<div class="ed-barra"><select data-ed-sel="tabla">' + selectOptions(keys.map((k) => ({ id: k, texto: ((tables[k] || {}).nombre || k) + " · " + k })), Ed.sel.tabla) + "</select>" +
      btn("nuevo", T("editor.tabla_simple"), ' data-ed-v="tabla-simple" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_cada_celda_una_tabla"), ' data-ed-v="tabla-cruzada" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_rango_por_columna"), ' data-ed-v="tabla-cruzada-rangos" data-ed-r="[]"') + btn("nuevo", T("editor.cruzada_numeros"), ' data-ed-v="tabla-cruzada-numeros" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.tabla) return h + '<p class="vacio">' + T("editor.este_paquete_no_tiene_tablas") + "</p>";
    const k = Ed.sel.tabla, t = tables[k], r = ["tablas", k];
    h += '<div class="ed-tarjeta">' + keyHeader(["tablas"], k, T("editor.borrar_la_tabla", { k })) +
      '<p class="ed-ayuda">' + T("editor.al_cambiar_un_id_revisa_los") + "</p>" +
      '<div class="ed-fila">' + field(T("editor.nombre"), r.concat("nombre"), "texto") + field(T("editor.dado"), r.concat("dado"), "texto", { req: 1, dl: "dados", re: 1, ayuda: T("editor.d100_2d6_pesos") }) + field(T("editor.grupo"), r.concat("grupo"), "texto") + "</div>" +
      '<div class="ed-fila">' + field(T("editor.sinonimos_separados_por_coma"), r.concat("sinonimos"), "lista") + field(T("editor.detalle_de_la_tirada_plantilla"), r.concat("detalle"), "texto") + field(T("editor.procedimiento_al_pedirla_por_nombre"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
      '<div class="ed-fila">' + field(T("editor.nota"), r.concat("nota"), "texto") +
      field(T("editor.tipo_para_interpretar_con_ia"), r.concat("tipo_interpretacion"), "select", { valores: N.packs.INTERPRETATION_TYPES, vacio: T("editor.sin_tipo"), ayuda: T("editor.opcional_de_que_habla_lo_que") }) + "</div>" +
      field(T("editor.temas_expresiones_regulares_una_por"), r.concat("temas"), "lineas", { filas: 2, ayuda: T("editor.sobre_el_texto_en_minuscula_y") }) +
      field(T("editor.pistas_palabras_separadas_por_coma"), r.concat("pistas"), "lista", { ayuda: T("editor.sin_tildes_si_la_pregunta_tiene") });
    if (t.dado === "pesos") h += field(T("editor.opcion_que_reemplaza_los_pesos_id"), r.concat("pesos_opcion"), "texto", { dl: "opciones" });
    h += "</div>";
    h += t.tipo === "cruzada" ? crossTable(r, t) : simpleTable(r, t);
    return h;
  }

  // ---------- Crossed tables ----------

  const valueId = (v) => String(U.isObject(v) ? v.id : v);
  const valueTxt = (v) => (U.isObject(v) ? v.texto || v.id : String(v));

  // «numeros»: each cell has numbers and the results have a condition (an oracle);
  // «rangos»: each result states its range in each column (ranges by column); «tablas»: each cell is a simple table.
  function crossTableForm(t) {
    if ((t.resultados || []).some((x) => x.rangos)) return "rangos";
    const hasList = (o, n) => Array.isArray(o) || (n < 2 && U.isObject(o) && !o.lista && !o.entradas && Object.values(o).some((x) => hasList(x, n + 1)));
    return t.celdas && hasList(t.celdas, 0) ? "numeros" : "tablas";
  }

  // Creates the missing cells when each cell is a table.
  function completeCells(t) {
    if (crossTableForm(t) !== "tablas" || !(t.ejes || []).length) return;
    const max = (U.diceBounds(t.dado) || [1, 100])[1];
    t.celdas = t.celdas || {};
    const rec = (level, obj) => {
      for (const v of t.ejes[level].valores || []) {
        const id = valueId(v);
        if (level === t.ejes.length - 1) { if (!obj[id]) obj[id] = { entradas: [{ rango: "1-" + max, texto: "" }] }; }
        else { if (!obj[id]) obj[id] = {}; rec(level + 1, obj[id]); }
      }
    };
    rec(0, t.celdas);
  }

  // A loose field, without a label, for the grids.
  function cellInput(r, type, req) {
    const v = read(r);
    const text = type === "nums" ? (Array.isArray(v) ? v.join(", ") : "") : v === undefined ? "" : v;
    return '<input type="text" class="ed-celda" data-ed-r="' + rt(r) + '" data-ed-t="' + type + '"' + (req ? ' data-ed-req="1"' : "") + ' value="' + esc(text) + '">';
  }

  function axesHtml(r, t) {
    const k = r[1];
    let h = "<h4>" + T("editor.ejes_lo_que_elige_la_celda") + '</h4><p class="ed-ayuda">' + T("editor.cada_eje_tiene_sus_valores_por") + "</p>";
    (t.ejes || []).forEach((e, i) => {
      const re = r.concat("ejes", i), vs = e.valores || [];
      h += '<div class="ed-subtarjeta"><div class="ed-fila">' + field(T("editor.id_del_eje"), re.concat("id"), "texto", { req: 1 }) + field(T("editor.texto"), re.concat("texto"), "texto") +
        field(T("editor.de_donde_sale_expresion"), re.concat("de"), "texto", { ayuda: T("editor.ej_estado_tension") }) + field(T("editor.valor_por_defecto_id"), re.concat("defecto"), "texto") + "</div>";
      vs.forEach((v, j) => {
        const rv = re.concat("valores", j);
        h += '<div class="ed-valor"><label class="ed-campo"><span>' + T("editor.id") + '</span><input type="text" data-ed-renv="' + esc(JSON.stringify({ t: k, e: i, j })) + '" value="' + esc(valueId(v)) + '"></label>' +
          (U.isObject(v) ? field(T("editor.texto"), rv.concat("texto"), "texto") + field(T("editor.atajo_escrito"), rv.concat("atajo"), "lista") + field(T("editor.sinonimos"), rv.concat("sinonimos"), "lista") : '<span class="ed-ayuda">' + T("editor.numero_2") + "</span>") +
          barRow(re.concat("valores"), j, vs.length) + "</div>";
      });
      h += newButton("eje-valor", re.concat("valores"), T("editor.valor")) + "</div>";
    });
    return h;
  }

  // Note, «roll again» and steps of a result.
  function moreResult(rr, title) {
    return '<details class="ed-mas"><summary>' + T("editor.mas_id_nota_volver_a_tirar", { titulo: esc(title) }) + "</summary>" +
      '<div class="ed-fila">' + field(T("editor.id"), rr.concat("id"), "texto") + field(T("editor.nota"), rr.concat("nota"), "texto") + field(T("editor.volver_a_tirar_si_expresion"), rr.concat("relanzar_si"), "texto") + "</div>" +
      '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.pasos_que_se_hacen_si_sale") + "</div>" + stepsHtml(rr.concat("luego")) + "</div></details>";
  }

  function rangesGrid(r, t) {
    const vs = t.ejes[0].valores || [], res = t.resultados || [];
    let h = '<p class="ed-ayuda">' + T("editor.una_fila_por_resultado_en_cada") + '</p><table class="tabla ed-grid"><thead><tr><th>' + T("editor.resultado") + "</th>" +
      vs.map((v) => "<th>" + esc(valueTxt(v)) + "</th>").join("") + "<th></th></tr></thead><tbody>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += "<tr><td>" + cellInput(rr.concat("texto"), "texto", true) + "</td>" + vs.map((v) => "<td>" + cellInput(rr.concat("rangos", valueId(v)), "texto") + "</td>").join("") + "<td>" + barRow(r.concat("resultados"), i, res.length) + "</td></tr>";
    });
    h += "</tbody></table>" + newButton("resultado", r.concat("resultados"), T("editor.resultado_2"));
    return h + res.map((x, i) => moreResult(r.concat("resultados", i), x.texto || T("editor.resultado_3", { x: (i + 1) }))).join("");
  }

  function numbersGrid(r, t) {
    const [a, b] = t.ejes, res = t.resultados || [];
    const cols = b ? b.valores || [] : [null];
    let h = '<p class="ed-ayuda">' + T("editor.en_cada_celda_los_numeros_del") + "</p>" +
      '<table class="tabla ed-grid"><thead><tr><th>' + esc(a.texto || a.id) + (b ? " \\ " + esc(b.texto || b.id) : "") + "</th>" + cols.map((v) => "<th>" + (v ? esc(valueTxt(v)) : "celda") + "</th>").join("") + "</tr></thead><tbody>";
    for (const va of a.valores || []) {
      h += "<tr><th>" + esc(valueTxt(va)) + "</th>" + cols.map((vb) => "<td>" + cellInput(r.concat("celdas", valueId(va), vb ? [valueId(vb)] : []), "nums") + "</td>").join("") + "</tr>";
    }
    h += "</tbody></table>";
    if (t.ejes.length > 2) h += '<p class="ed-nota">' + T("editor.con_mas_de_dos_ejes_las") + "</p>";
    h += "<h4>" + T("editor.resultados") + "</h4><p class=\"ed-ayuda\">" + T("editor.gana_el_primero_cuya_condicion_se") + "</p>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += '<div class="ed-fila ed-res">' + field(T("editor.texto"), rr.concat("texto"), "texto", { req: 1 }) + field(T("editor.condicion_si_expresion"), rr.concat("si"), "texto", { ayuda: T("editor.ej_tirada_celda_1") }) + barRow(r.concat("resultados"), i, res.length) + "</div>" + moreResult(rr, x.texto || T("editor.resultado_3", { x: (i + 1) }));
    });
    return h + newButton("resultado", r.concat("resultados"), T("editor.resultado_2"));
  }

  function tableCells(r, t) {
    const axes = t.ejes;
    const ok = Array.isArray(Ed.sel.celda) && Ed.sel.celda.length === axes.length && Ed.sel.celda.every((id, n) => (axes[n].valores || []).some((v) => valueId(v) === id));
    if (!ok) Ed.sel.celda = axes.map((e) => ((e.valores || []).length ? valueId(e.valores[0]) : ""));
    let h = '<p class="ed-ayuda">' + T("editor.elegi_una_celda_y_edita_su") + '</p><div class="ed-barra">' +
      axes.map((e, n) => "<label>" + esc(e.texto || e.id) + ' <select data-ed-celda="' + n + '">' + selectOptions((e.valores || []).map((v) => ({ id: valueId(v), texto: valueTxt(v) })), Ed.sel.celda[n]) + "</select></label>").join("") + "</div>";
    const rc = r.concat("celdas", Ed.sel.celda);
    const c = read(rc);
    return h + (c && (c.lista || c.entradas) ? simpleTable(rc, c) : '<p class="vacio">' + T("editor.esta_celda_todavia_no_tiene_tabla") + "</p>" + btn("celda-crear", T("editor.crear_la_tabla_de_esta_celda"), ' data-ed-r="' + rt(rc) + '"'));
  }

  function crossTable(r, t) {
    const shape = crossTableForm(t);
    const titles = { tablas: T("editor.cada_celda_es_una_tabla"), rangos: T("editor.rango_de_cada_resultado_por_columna"), numbers: T("editor.celdas_con_numeros_y_resultados_con") };
    let h = '<div class="ed-tarjeta">' + axesHtml(r, t) + "</div>";
    h += '<div class="ed-tarjeta"><h4>' + titles[shape] + "</h4>";
    if (!(t.ejes || []).length) h += '<p class="ed-nota">' + T("editor.la_tabla_no_tiene_ejes_usa") + "</p>";
    else if (shape === "rangos") h += t.ejes.length === 1 ? rangesGrid(r, t) : '<p class="ed-nota">' + T("editor.esta_forma_usa_un_solo_eje") + "</p>";
    else if (shape === "numeros") h += numbersGrid(r, t);
    else h += tableCells(r, t);
    h += "</div>";
    return h + '<details class="ed-mas"><summary>' + T("editor.ver_o_editar_como_json_ejes") + "</summary>" + field(T("editor.ejes_resultados_y_celdas"), r.concat("_cruzada"), "cruzada", { ancho: 1 }) + "</details>";
  }

  function simpleTable(r, t) {
    const byWeights = t.dado === "pesos";
    let h = '<div class="ed-tarjeta"><h4>' + T("editor.entradas") + "</h4>";
    if (Array.isArray(t.lista)) {
      h += field(T("editor.lista_una_por_linea_la_primera"), r.concat("lista"), "lineas", { filas: Math.min(24, Math.max(6, t.lista.length + 1)), ancho: 1 }) +
        btn("lista-a-entradas", T("editor.pasar_a_entradas_con_rango_notas"), ' data-ed-r="' + rt(r) + '"');
    } else {
      const isOp = Array.isArray(t.entradas) ? t.entradas : [];
      h += '<div class="ed-entradas">';
      isOp.forEach((e, i) => {
        const re = r.concat("entradas", i);
        h += '<div class="ed-entrada"><div class="ed-entrada-fila">' +
          (byWeights ? field(T("editor.peso"), re.concat("peso"), "numero") : field(T("editor.rango"), re.concat("rango"), "texto", { req: 1 })) +
          field(T("editor.texto"), re.concat("texto"), "texto", { req: 1, ancho: 1 }) + barRow(r.concat("entradas"), i, isOp.length) + "</div>" +
          '<details class="ed-mas"><summary>' + T("editor.mas_id_nota_volver_a_tirar_2") + '</summary><div class="ed-fila">' +
          field(T("editor.id"), re.concat("id"), "texto") + field(T("editor.nota"), re.concat("nota"), "texto") + field(T("editor.volver_a_tirar_si_expresion"), re.concat("relanzar_si"), "texto") + "</div>" +
          field(T("editor.datos_extra_json"), re.concat("datos"), "json", { filas: 2 }) +
          '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.pasos_que_se_hacen_si_sale_2") + "</div>" + stepsHtml(re.concat("luego")) + "</div></details></div>";
      });
      h += "</div>" + newButton("entrada", r.concat("entradas"), T("editor.entrada"));
    }
    h += '<details class="ed-mas"><summary>' + T("editor.pegar_muchas_filas") + '</summary><p class="ed-ayuda">' + (byWeights ? T("editor.una_entrada_por_linea_peso_1") : T("editor.una_por_linea_1_6_texto")) + "</p>" +
      '<textarea id="ed-pegar" rows="8" spellcheck="false"></textarea>' +
      btn("pegar", T("editor.reemplazar_las_entradas"), ' data-ed-v="reemplazar" data-ed-r="' + rt(r) + '"') + btn("pegar", T("editor.agregar_al_final"), ' data-ed-v="agregar" data-ed-r="' + rt(r) + '"') + "</details></div>";
    return h;
  }

  // ---------- Texts tab ----------

  function textsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.frases_con_variantes_se_elige_una") + "</p>";
    const texts = Ed.datos.textos || {};
    for (const k of Object.keys(texts)) {
      const v = texts[k];
      if (!Array.isArray(v)) texts[k] = [v === undefined || v === null ? "" : String(v)];
      h += '<div class="ed-tarjeta">' + keyHeader(["textos"], k) + field(T("editor.variantes_una_por_linea"), ["textos", k], "lineas", { filas: Math.max(2, texts[k].length + 1), ancho: 1 }) + "</div>";
    }
    return h + newButton("texto", ["textos"], T("editor.texto_2"));
  }

  // ---------- Shortcuts tab ----------

  function shortcutsTab() {
    const list = (Ed.datos.interprete || {}).atajos || [];
    let h = '<p class="ed-ayuda">' + T("editor.botones_de_un_clic_de_un") + "</p>";
    list.forEach((a, i) => {
      const r = ["interprete", "atajos", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((a && a.texto) || T("editor.sin_texto")) + "</b>" + barRow(["interprete", "atajos"], i, list.length) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.texto_del_boton"), r.concat("texto"), "texto") + field(T("editor.grupo_subtitulo_en_el_menu"), r.concat("grupo"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.intencion_del_interprete"), r.concat("intencion"), "texto", { dl: "intenciones" }) + field(T("editor.o_procedimiento_directo"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
        field(T("editor.descripcion_al_pasar_el_cursor"), r.concat("descripcion"), "texto") +
        '<div class="ed-fila">' + field(T("editor.solo_tablas_del_grupo"), r.concat("solo_grupo"), "texto") + field(T("editor.fijado_en_la_barra_de_entrada"), r.concat("destacado"), "check") + "</div>" +
        field(T("editor.parametros_json"), r.concat("parametros"), "json", { filas: 2 }) + "</div>";
    });
    return h + newButton("atajo", ["interprete", "atajos"], T("editor.atajo"));
  }


  // ---------- Interpreter and Rewordings tabs ----------

  const PARAM_TYPES = [
    { id: "eje", texto: T("editor.un_valor_de_un_eje_ej") },
    { id: "resto", texto: T("editor.el_resto_del_texto_despues_de") },
    { id: "mencion", texto: T("editor.un_nombre_de_una_lista_nombre") },
    { id: "catalogo", texto: T("editor.una_tabla_o_procedimiento_nombrado_en") },
  ];

  const paramType = (p) => ("eje" in p ? "eje" : p.resto ? "resto" : p.mencion ? "mencion" : p.catalogo ? "catalogo" : "otro");

  function paramHtml(rp, k, p, rObj) {
    const type = paramType(p);
    let h = '<div class="ed-subtarjeta">' + keyHeader(rObj, k) +
      '<label class="ed-campo"><span>' + T("editor.se_toma_de") + '</span><select data-ed-param-tipo="' + rt(rp) + '">' + selectOptions(type === "otro" ? PARAM_TYPES.concat([{ id: "otro", texto: T("editor.otro") }]) : PARAM_TYPES, type) + "</select></label>" +
      '<div class="ed-fila">' + field(T("editor.nombre_en_la_etiqueta"), rp.concat("texto"), "texto") + field(T("editor.si_no_hay_valor_la_etiqueta"), rp.concat("vacio"), "texto") + field(T("editor.valor_por_defecto"), rp.concat("defecto"), "texto") + "</div>";
    if (type === "eje") h += '<div class="ed-fila">' + field(T("editor.eje_tabla_eje"), rp.concat("eje"), "texto", { dl: "ejes", req: 1 }) + field(T("editor.si_el_texto_no_lo_dice"), rp.concat("preguntar"), "check") + "</div>";
    else if (type === "mencion") h += '<div class="ed-fila">' + field(T("editor.marca"), rp.concat("mencion"), "texto", { req: 1 }) + field(T("editor.vale_el_nombre_sin_la_marca"), rp.concat("sin_marca"), "check") + field(T("editor.si_falta_el_ultimo_mencionado"), rp.concat("ultimo"), "check") + field(T("editor.se_puede_corregir_en_la_etiqueta"), rp.concat("editable"), "check") + "</div>";
    else if (type === "catalogo") h += '<div class="ed-fila">' + field(T("editor.solo_tablas_de_este_grupo_empieza"), rp.concat("grupo"), "texto") + field(T("editor.elegir_la_tabla_por_tema"), rp.concat("temas"), "check") + field(T("editor.hay_que_elegirlo_antes_de_tirar"), rp.concat("obligatorio"), "check") + "</div>";
    return h + "</div>";
  }

  function intentHtml(r, x, i, n) {
    let h = '<div class="ed-tarjeta"><div class="ed-clave"><b>' + esc(x.texto || x.id || T("editor.sin_nombre")) + "</b>" + barRow(r.slice(0, -1), i, n) + "</div>" +
      '<div class="ed-fila">' + field(T("editor.id"), r.concat("id"), "texto", { req: 1 }) + field(T("editor.como_se_llama_en_la_etiqueta"), r.concat("texto"), "texto") + field(T("editor.procedimiento_que_corre"), r.concat("procedimiento"), "texto", { dl: "procs" }) + field(T("editor.peso_de_cada_patron"), r.concat("peso"), "numero") + "</div>" +
      '<div class="ed-fila">' + field(T("editor.recuerda_la_respuesta_si_se_repite"), r.concat("recordar"), "check") + field(T("editor.tambien_cuentan_los_temas_de_las"), r.concat("temas"), "check") + field(T("editor.se_puede_tirar_de_nuevo"), r.concat("repetible"), "checkInv") + field(T("editor.se_ofrece_en_la_pregunta_abierta"), r.concat("ofrecer_en_abierta"), "check") + "</div>";
    h += "<h4>" + T("editor.patrones_si_la_frase_encaja_suma") + "</h4>";
    (x.patrones || []).forEach((p, j) => { h += '<div class="ed-regla">' + cellInput(r.concat("patrones", j), "texto", true) + barRow(r.concat("patrones"), j, x.patrones.length) + "</div>"; });
    h += '<div class="ed-regla ed-asist"><input type="text" placeholder="' + T("editor.palabras_separadas_por_coma_sin_tildes") + '">' +
      btn("patron-asist", T("editor.empieza_con"), ' data-ed-v="empieza" data-ed-r="' + rt(r.concat("patrones")) + '"') + btn("patron-asist", T("editor.contiene"), ' data-ed-v="contiene" data-ed-r="' + rt(r.concat("patrones")) + '"') +
      newButton("patron", r.concat("patrones"), T("editor.patron_escrito_a_mano")) + "</div>";
    h += "<h4>" + T("editor.datos_que_saca_de_la_frase") + "</h4>";
    for (const [k, p] of Object.entries(x.parametros || {})) h += paramHtml(r.concat("parametros", k), k, p || {}, r.concat("parametros"));
    return h + newButton("parametro", r.concat("parametros"), T("editor.parametro")) + "</div>";
  }

  function interpreterTab() {
    const int = Ed.datos.interprete || {}, ints = int.intenciones || [];
    let h = '<p class="ed-ayuda">' + T("editor.como_the_adventure_table_entiende_lo") + "</p>" +
      '<div class="ed-tarjeta"><h4>' + T("editor.probar_una_frase_aproximado") + '</h4><input type="text" class="ed-probar" data-ed-probar placeholder="' + T("editor.escribi_una_frase_como_la_escribirias") + '" value="' + esc(Ed.test || "") + '"><div id="ed-probar-res" class="ed-probar-res"></div></div>' +
      '<div class="ed-fila">' + field(T("editor.intencion_por_defecto_si_ninguna"), ["interprete", "por_defecto"], "texto", { dl: "intenciones" }) + field(T("editor.eje_con_atajos_y_ayuda_junto"), ["interprete", "fichas"], "texto", { dl: "ejes", ayuda: T("editor.ej_oraculo_probabilidad") }) + "</div><h3>" + T("editor.intenciones") + "</h3>";
    ints.forEach((x, i) => { h += intentHtml(["interprete", "intenciones", i], x || {}, i, ints.length); });
    h += newButton("intencion", ["interprete", "intenciones"], T("editor.intencion"));
    h += "<h3>" + T("editor.sugerencias_de_anotacion") + '</h3><p class="ed-ayuda">' + T("editor.si_la_frase_encaja_con_el") + "</p>";
    (int.sugerencias || []).forEach((sg, i) => {
      h += '<div class="ed-fila ed-res">' + field(T("editor.lista_2"), ["interprete", "sugerencias", i, "lista"], "texto", { dl: "listas", req: 1 }) + field(T("editor.patron"), ["interprete", "sugerencias", i, "patron"], "texto", { req: 1 }) + barRow(["interprete", "sugerencias"], i, int.sugerencias.length) + "</div>";
    });
    return h + newButton("sugerencia", ["interprete", "sugerencias"], T("editor.sugerencia"));
  }

  // Which intents would score points with a phrase (the engine does something similar, in more detail).
  function test() {
    const box = $("#ed-probar-res");
    if (!box) return;
    const txt = U.normalizeText(Ed.test || "");
    if (!txt) { box.textContent = ""; return; }
    const rows = [];
    for (const x of ((Ed.datos.interprete || {}).intenciones || [])) {
      let pts = 0;
      const ok = [];
      for (const p of x.patrones || []) { try { if (new RegExp(p).test(txt)) { pts += x.peso === undefined ? 1 : x.peso; ok.push(p); } } catch (e) { /* invalid pattern: the warnings point it out */ } }
      if (ok.length) rows.push({ x, pts, ok });
    }
    rows.sort((a, b) => b.pts - a.pts);
    box.innerHTML = rows.length
      ? rows.map((f, i) => "<div" + (i === 0 ? ' class="gana"' : "") + ">" + T("editor.punto_s", { texto: esc(f.x.texto || f.x.id), pts: f.pts }) + (i === 0 ? " · <i>" + T("editor.gana") + "</i>" : "") + "<br><small>" + f.ok.map((p) => "<code>" + esc(p) + "</code>").join(" ") + "</small></div>").join("")
      : T("editor.ninguna_coincide_se_usa_la_intencion", { x: ((Ed.datos.interprete || {}).por_defecto ? " (" + esc(Ed.datos.interprete.por_defecto) + ")" : "") });
  }

  function assistedPattern(mode, text) {
    const words = text.split(",").map((w) => U.normalizeText(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
    if (!words.length) return null;
    return (mode === "empieza" ? "^(" : "\\b(") + words.join("|") + ")\\b";
  }

  function rewordingsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.reglas_para_reescribir_lo_que_escribio") + "</p>";
    const rf = Ed.datos.reformulaciones || {};
    for (const k of Object.keys(rf)) {
      const r = ["reformulaciones", k], x = rf[k] || {}, rules = x.reglas || [];
      h += '<div class="ed-tarjeta">' + keyHeader(["reformulaciones"], k) +
        '<div class="ed-fila">' + field(T("editor.modo"), r.concat("modo"), "select", { valores: [{ id: "todas", texto: T("editor.aplica_todas_las_reglas") }, { id: "primera", texto: T("editor.aplica_solo_la_primera_que_coincide") }], req: 1 }) +
        field(T("editor.la_primera_letra_queda"), r.concat("inicial"), "select", { valores: [{ id: "minuscula", texto: T("editor.en_minuscula") }], vacio: T("editor.como_esta") }) + field(T("editor.si_ninguna_coincide_no_hay_resultado"), r.concat("requerida"), "check") + "</div>" +
        field(T("editor.nota"), r.concat("nota"), "texto") + "<h4>" + T("editor.reglas") + "</h4>";
      rules.forEach((g, j) => {
        const rg = r.concat("reglas", j), type = "de" in g ? "de" : "palabra";
        h += '<div class="ed-regla"><select data-ed-regla-tipo="' + rt(rg) + '">' + selectOptions([{ id: "palabra", texto: T("editor.palabra") }, { id: "de", texto: T("editor.patron_regex") }], type) + "</select>" +
          cellInput(rg.concat(type), "texto", true) + "<span>→</span>" + cellInput(rg.concat("a"), "texto", true) + barRow(r.concat("reglas"), j, rules.length) + "</div>";
      });
      h += newButton("regla", r.concat("reglas"), T("editor.regla")) + "</div>";
    }
    return h + newButton("reformulacion", ["reformulaciones"], T("editor.conjunto_de_reglas"));
  }

  // ---------- Help tab ----------

  function helpTab() {
    const ay = Ed.datos.ayuda || {};
    const g = ay.guia || {}, secs = g.secciones || [], tuts = ay.tutoriales || {}, notices = ay.sugerencias || [];
    let h = '<p class="ed-ayuda">' + T("editor.explicaciones_para_quien_usa_este") +
      "</p>";

    h += "<h3>" + T("editor.guia") + "</h3><div class=\"ed-tarjeta\">" + field(T("editor.titulo_de_la_guia_si_falta"), ["ayuda", "guia", "titulo"], "texto") +
      field(T("editor.introduccion"), ["ayuda", "guia", "intro"], "area", { filas: 3, ancho: 1 });
    secs.forEach((s, i) => {
      const r = ["ayuda", "guia", "secciones", i];
      h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && s.titulo) || T("editor.sin_titulo")) + "</b>" + barRow(["ayuda", "guia", "secciones"], i, secs.length) + "</div>" +
        field(T("editor.titulo_de_la_seccion"), r.concat("titulo"), "texto") + field(T("editor.texto"), r.concat("texto"), "area", { filas: 4, ancho: 1 }) +
        field(T("editor.frases_de_ejemplo_una_por_linea"), r.concat("ejemplos"), "lineas", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + field(T("editor.tutorial_que_se_ofrece_en_esta"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        field(T("editor.id_de_la_seccion_para_que"), r.concat("id"), "texto") + "</div></div>";
    });
    h += newButton("ayuda-seccion", ["ayuda", "guia", "secciones"], T("editor.seccion")) + "</div>";

    h += "<h3>" + T("editor.tutoriales") + "</h3><p class=\"ed-ayuda\">" + T("editor.cada_paso_muestra_una_tarjeta_y") +
      "</p>";
    for (const k of Object.keys(tuts)) {
      const t = tuts[k] || {}, r = ["ayuda", "tutoriales", k], steps = Array.isArray(t.pasos) ? t.pasos : [];
      h += '<div class="ed-tarjeta">' + keyHeader(["ayuda", "tutoriales"], k, T("editor.borrar_el_tutorial", { k })) +
        '<div class="ed-fila">' + field(T("editor.titulo"), r.concat("titulo"), "texto") + field(T("editor.ofrecerlo_la_primera_vez_que_se"), r.concat("ofrecer"), "check") + "</div>" +
        field(T("editor.descripcion_una_linea"), r.concat("descripcion"), "texto");
      steps.forEach((p, i) => {
        const rp = r.concat("pasos", i);
        h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + T("editor.paso", { x: (i + 1) }) + (p && p.titulo ? ": " + esc(p.titulo) : "") + "</b>" + barRow(r.concat("pasos"), i, steps.length) + "</div>" +
          field(T("editor.titulo"), rp.concat("titulo"), "texto") + field(T("editor.texto"), rp.concat("texto"), "area", { filas: 3, ancho: 1 }) +
          '<div class="ed-fila">' + field(T("editor.donde_que_se_resalta"), rp.concat("donde"), "texto") + field(T("editor.abrir_ventana"), rp.concat("abrir"), "texto") + "</div>" +
          field(T("editor.frase_de_ejemplo_boton_probar"), rp.concat("ejemplo"), "texto") + "</div>";
      });
      h += newButton("ayuda-paso", r.concat("pasos"), T("editor.paso_2")) + "</div>";
    }
    h += newButton("ayuda-tutorial", ["ayuda", "tutoriales"], T("editor.tutorial"));

    h += "<h3>" + T("editor.avisos_de_que_sigue") + "</h3><p class=\"ed-ayuda\">" + T("editor.aparecen_una_sola_vez_salvo_que") + "</p>";
    notices.forEach((s, i) => {
      const r = ["ayuda", "sugerencias", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && (s.id || s.texto)) || T("editor.vacio")).slice(0, 60) + "</b>" + barRow(["ayuda", "sugerencias"], i, notices.length) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.id_para_recordar_que_ya_se"), r.concat("id"), "texto") + field(T("editor.titulo_del_aviso"), r.concat("titulo"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.cuando_se_usa_el_procedimiento"), r.concat("cuando", "procedimiento"), "texto", { dl: "procs" }) + field(T("editor.o_la_intencion"), r.concat("cuando", "intencion"), "texto", { dl: "intenciones" }) + field(T("editor.o_pasa_el_evento"), r.concat("cuando", "evento"), "texto") + "</div>" +
        field(T("editor.texto"), r.concat("texto"), "area", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + field(T("editor.frase_de_ejemplo_boton_probar"), r.concat("ejemplo"), "texto") + field(T("editor.tutorial_que_se_ofrece_id"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        field(T("editor.seccion_de_la_guia_que_se"), r.concat("guia"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.solo_si_esta_lista_esta_vacia"), r.concat("lista_vacia"), "texto", { dl: "listas" }) + field(T("editor.mostrar_una_sola_vez"), r.concat("una_vez"), "checkInv") + "</div></div>";
    });
    return h + newButton("ayuda-sugerencia", ["ayuda", "sugerencias"], T("editor.aviso"));
  }

  // ---------- Advanced tab ----------

  const SECTIONS = [["todo", T("editor.todo_el_paquete")], ["ayuda", T("editor.ayuda_guia_tutoriales_avisos")], ["interprete", T("editor.interprete_intenciones_patrones")], ["reformulaciones", T("editor.reformulaciones")], ["estado", T("editor.estado")], ["opciones", T("editor.opciones")], ["tablas", T("editor.tablas")], ["procedimientos", T("editor.procedimientos")], ["textos", T("editor.textos")]];

  function sectionJson() {
    const s = Ed.advanced.seccion;
    const v = s === "todo" ? Ed.datos : Ed.datos[s];
    return v === undefined ? "" : JSON.stringify(v, null, 1);
  }

  function advancedTab() {
    return '<p class="ed-ayuda">' + T("editor.cualquier_parte_del_paquete_como_json") + "</p>" +
      '<div class="ed-barra"><select data-ed-adv>' + selectOptions(SECTIONS.map(([id, text]) => ({ id, texto: text })), Ed.advanced.seccion) + "</select>" + btn("aplicar-json", T("editor.aplicar")) + "</div>" +
      '<textarea id="ed-adv-texto" class="ed-json ed-grande" rows="26" spellcheck="false">' + esc(sectionJson()) + '</textarea><small class="ed-error" id="ed-adv-error" hidden></small>';
  }

  // ---------- Structure of the window ----------

  function tabBody() {
    switch (Ed.tab) {
      case "estado": return stateTab();
      case "opciones": return optionsTab();
      case "tablas": return tablesTab();
      case "procedimientos": return proceduresTab();
      case "textos": return textsTab();
      case "atajos": return shortcutsTab();
      case "interprete": return interpreterTab();
      case "reformulaciones": return rewordingsTab();
      case "ayuda": return helpTab();
      case "avanzado": return advancedTab();
      default: return generalTab();
    }
  }

  function datalists() {
    const c = Ed.comb;
    const dl = (id, items) => '<datalist id="ed-dl-' + id + '">' + items.map((x) => '<option value="' + esc(x) + '">').join("") + "</datalist>";
    const keys = (o) => Object.keys(o || {});
    return dl("tablas", keys(c && c.tablas)) + dl("procs", keys(c && c.procedimientos)) + dl("listas", keys(c && c.estado && c.estado.listas)) +
      dl("fijables", keys(c && c.estado && c.estado.valores).map((k) => "estado." + k)) + dl("textos", keys(c && c.textos)) + dl("opciones", keys(c && c.opciones)) +
      dl("intenciones", ((c && c.interprete.intenciones) || []).filter((i) => !i.shadow).map((i) => i.id)) + dl("paquetes", Array.from(P.available.keys())) + dl("dados", DICE) +
      dl("tutoriales", keys(c && c.ayuda && c.ayuda.tutoriales)) +
      dl("ejes", Object.values((c && c.tablas) || {}).flatMap((t) => (t.ejes || []).map((e) => t.id + "." + e.id)));
  }

  function header() {
    const reg = P.available.get(Ed.datos.id);
    const origin = reg && reg.edited ? T("editor.tu_version_de_un_paquete_de") : reg && reg.origen === "app" ? T("editor.paquete_de_la_app") : T("editor.paquete_propio");
    return '<div class="ed-cab"><div><h2>' + esc(Ed.datos.nombre || Ed.datos.id) + ' <small>(' + esc(Ed.datos.id) + " · " + origin + ')</small></h2><span id="ed-estado" class="ed-estado"></span></div><div class="ed-acciones">' +
      btn("guardar", T("editor.guardar"), ' class="primario"') + btn("descargar", T("editor.descargar_js"), "", T("editor.baja_el_paquete_como_esta_ahora")) +
      (reg && reg.edited ? btn("restaurar", T("editor.restaurar_original")) : "") + btn("cerrar", T("editor.cerrar")) + "</div></div>";
  }

  function render(above) {
    const old = $("#ed-cuerpo");
    const pos = old && !above ? old.scrollTop : 0;
    $("#ed-raiz").innerHTML = header() +
      '<nav class="ed-pestanas">' + TABS.map(([id, t]) => '<button type="button" data-ed-op="pestana" data-ed-v="' + id + '"' + (Ed.tab === id ? ' class="activa"' : "") + ">" + esc(t) + "</button>").join("") + "</nav>" +
      '<div id="ed-cuerpo" class="ed-cuerpo">' + tabBody() + '</div><div id="ed-avisos" class="ed-avisos"></div><div id="ed-listas">' + datalists() + "</div>";
    $("#ed-cuerpo").scrollTop = pos;
    updateState();
    test();
    review();
  }

  function updateState() {
    const e = $("#ed-estado");
    if (e) { e.textContent = Ed.dirty ? T("editor.cambios_sin_guardar") : T("editor.guardado"); e.className = "ed-estado" + (Ed.dirty ? " sucio" : ""); }
  }

  // ---------- Review (warnings) ----------

  function currentCombined() {
    const ids = (Ed.ctx.activeItems || []).slice(), list = [];
    let included = false;
    for (const id of ids) {
      if (id === Ed.datos.id) { list.push(Ed.datos); included = true; continue; }
      const reg = P.available.get(id);
      if (reg) list.push(reg.datos);
    }
    if (!included) { list.push(Ed.datos); ids.push(Ed.datos.id); }
    return P.combineData(list, ids);
  }

  function review() {
    clearTimeout(Ed.timer);
    const box = $("#ed-avisos");
    if (!box) return;
    try {
      Ed.comb = currentCombined();
      const av = Ed.comb.avisos;
      box.innerHTML = av.length
        ? T("editor.aviso_s_de_los_paquetes_activos", { nAv: av.length }) + "<ul>" + av.slice(0, 25).map((a) => "<li>" + esc(a) + "</li>").join("") + (av.length > 25 ? "<li>" + T("editor.y_mas", { x: (av.length - 25) }) + "</li>" : "") + "</ul>"
        : T("editor.sin_avisos_tablas_completas_referencias");
      box.className = "ed-avisos" + (av.length ? " con-avisos" : "");
      const l = $("#ed-listas");
      if (l) l.innerHTML = datalists();
    } catch (e) {
      box.textContent = T("editor.no_se_pudo_revisar_el_paquete", { message: e.message });
      box.className = "ed-avisos con-avisos";
    }
  }

  function scheduleReview() {
    clearTimeout(Ed.timer);
    Ed.timer = setTimeout(review, 500);
  }

  function markDirty() {
    if (!Ed.dirty) { Ed.dirty = true; updateState(); }
  }

  // ---------- Changes in the fields ----------

  function markError(el, message) {
    const e = el.parentElement && el.parentElement.querySelector(".ed-error");
    if (e) { e.hidden = !message; e.textContent = message || ""; }
    el.classList.toggle("ed-mal", Boolean(message));
  }

  function applyField(el) {
    const type = el.dataset.edT;
    const r = JSON.parse(el.dataset.edR);
    let v;
    const parts = (sep) => el.value.split(sep).map((s) => s.trim()).filter(Boolean);
    switch (type) {
      case "checkInv": v = el.checked ? undefined : false; break;
      case "check": v = el.checked ? true : el.dataset.edF ? false : undefined; break;
      case "numero": v = el.value.trim() === "" || Number.isNaN(Number(el.value)) ? undefined : Number(el.value); break;
      case "lista": v = parts(","); if (!v.length) v = undefined; break;
      case "nums": v = parts(",").map(Number).filter((n) => !Number.isNaN(n)); if (!v.length) v = undefined; break;
      case "lineas": v = parts("\n"); if (!v.length) v = undefined; break;
      case "valores":
        v = parts("\n").map((l) => { const m = /^(.+?)\s=\s(.+)$/.exec(l); return m ? { id: m[1].trim(), texto: m[2].trim() } : l; });
        if (!v.length) v = undefined;
        break;
      case "json":
      case "cruzada": {
        const txt = el.value.trim();
        if (txt === "") { v = undefined; break; }
        try { v = JSON.parse(txt); markError(el, null); } catch (e) { markError(el, T("editor.json_invalido", { message: e.message })); return; }
        if (type === "cruzada") {
          if (!U.isObject(v)) { markError(el, T("editor.tiene_que_ser_un_objeto_con")); return; }
          const t = read(r.slice(0, -1));
          for (const k of ["ejes", "resultados", "celdas"]) { if (k in v) t[k] = v[k]; else delete t[k]; }
          markDirty();
          scheduleReview();
          return;
        }
        break;
      }
      default: v = el.value; if (v === "" && !el.dataset.edReq) v = undefined;
    }
    if (type === "texto" || type === "area") markError(el, null);
    setValue(r, v);
    // Another type of option asks for another type of default value.
    if (r.length === 3 && r[0] === "opciones" && r[2] === "tipo") {
      const o = read(r.slice(0, 2));
      o.valor = v === "si_no" ? false : v === "numero" ? 0 : v === "pesos" ? {} : "";
      if (v === "eleccion" && !o.valores) o.valores = [T("editor.uno"), T("editor.dos")];
    }
    markDirty();
    if (el.dataset.edRe) render(); else scheduleReview();
  }

  function rename(el) {
    const r = JSON.parse(el.dataset.edRen), old = el.dataset.edK, fresh = el.value.trim();
    const obj = read(r);
    if (!fresh || fresh === old) { el.value = old; return; }
    if (Object.prototype.hasOwnProperty.call(obj, fresh)) { alert(T("editor.ya_hay_un_elemento_con_el", { nuevo: fresh })); el.value = old; return; }
    const newObj = {};
    for (const [k, v] of Object.entries(obj)) newObj[k === old ? fresh : k] = v;
    setValue(r, newObj);
    if (r.length === 1 && r[0] === "tablas" && Ed.sel.tabla === old) Ed.sel.tabla = fresh;
    if (r.length === 1 && r[0] === "procedimientos" && Ed.sel.proc === old) Ed.sel.proc = fresh;
    markDirty();
    render();
  }

  // Changes the id of a value of an axis and follows it in the cells (and in the ranges by column).
  function renameValue(el) {
    const { t, e, j } = JSON.parse(el.dataset.edRenv);
    const table = Ed.datos.tablas[t], axis = table.ejes[e], v = axis.valores[j];
    const old = valueId(v), fresh = el.value.trim();
    if (!fresh || fresh === old) { el.value = old; return; }
    if (axis.valores.some((x, i) => i !== j && valueId(x) === fresh)) { alert(T("editor.ya_hay_un_valor_con_el", { nuevo: fresh })); el.value = old; return; }
    if (U.isObject(v)) v.id = fresh;
    else axis.valores[j] = typeof v === "number" && !Number.isNaN(Number(fresh)) ? Number(fresh) : fresh;
    const ren = (o) => {
      if (!U.isObject(o) || !(old in o)) return o;
      const n = {};
      for (const [k, x] of Object.entries(o)) n[k === old ? fresh : k] = x;
      return n;
    };
    if (table.celdas) {
      if (e === 0) table.celdas = ren(table.celdas);
      else if (e === 1) for (const k of Object.keys(table.celdas)) table.celdas[k] = ren(table.celdas[k]);
    }
    if (table.ejes.length === 1) for (const x of table.resultados || []) if (x.rangos) x.rangos = ren(x.rangos);
    Ed.sel.celda = null;
    markDirty();
    render();
  }

  function changeParamType(el) {
    const rp = JSON.parse(el.dataset.edParamTipo), old = read(rp) || {}, fresh = {};
    for (const k of ["texto", "vacio", "defecto"]) if (old[k] !== undefined) fresh[k] = old[k];
    if (el.value === "eje") fresh.eje = ""; else if (el.value === "resto") fresh.resto = true; else if (el.value === "mencion") fresh.mencion = "@"; else fresh.catalogo = true;
    setValue(rp, fresh);
    markDirty();
    render();
  }

  // A rule is «palabra» or «de» (pattern): the key is changed without losing the order.
  function changeRuleType(el) {
    const rg = JSON.parse(el.dataset.edReglaTipo), g = read(rg), old = "de" in g ? "de" : "palabra", fresh = el.value;
    if (old === fresh) return;
    const n = {};
    for (const [k, v] of Object.entries(g)) n[k === old ? fresh : k] = v;
    setValue(rg, n);
    markDirty();
    render();
  }

  function changeStepType(el) {
    const rp = JSON.parse(el.dataset.edPasoTipo);
    const old = read(rp) || {};
    const fresh = U.clone(NEW_STEP[el.value]);
    if (old.guardar && STEPS[el.value].campos.some((c) => c[0] === "guardar")) fresh.guardar = old.guardar;
    setValue(rp, fresh);
    markDirty();
    render();
  }

  // ---------- Buttons ----------

  function fresh(type, r) {
    switch (type) {
      case "valor": { const c = container(r, false); c[freeKey(c, "valor_nuevo")] = { texto: T("editor.valor_nuevo"), inicial: 0 }; break; }
      case "lista": { const c = container(r, false); c[freeKey(c, "lista_nueva")] = { texto: T("editor.lista_nueva") }; break; }
      case "campo": { const c = container(r, false); c[freeKey(c, "campo_nuevo")] = { texto: T("editor.campo_nuevo"), valores: [T("editor.uno"), T("editor.dos")] }; break; }
      case "opcion": { const c = container(r, false); c[freeKey(c, "opcion_nueva")] = { texto: T("editor.opcion_nueva"), tipo: "si_no", valor: false }; break; }
      case "texto": { const c = container(r, false); c[freeKey(c, "texto.nuevo")] = [""]; break; }
      case "atajo": container(r, true).push({ texto: T("editor.atajo_nuevo") }); break;
      case "intencion": container(r, true).push({ id: "intencion_nueva", texto: T("editor.intencion_nueva"), procedimiento: "", patrones: [] }); break;
      case "patron": container(r, true).push(""); break;
      case "parametro": { const c = container(r, false); c[freeKey(c, "parametro")] = { texto: T("editor.parametro_2"), resto: true }; break; }
      case "sugerencia": container(r, true).push({ lista: "", patron: "" }); break;
      case "ayuda-seccion": container(r, true).push({ titulo: T("editor.seccion_nueva"), texto: "" }); break;
      case "ayuda-tutorial": { const c = container(r, false); c[freeKey(c, "tutorial_nuevo")] = { titulo: T("editor.tutorial_nuevo"), pasos: [{ titulo: T("editor.primer_paso"), texto: "" }] }; break; }
      case "ayuda-paso": container(r, true).push({ titulo: T("editor.paso_nuevo"), texto: "" }); break;
      case "ayuda-sugerencia": container(r, true).push({ id: "aviso_nuevo", cuando: { evento: "inicio" }, texto: "" }); break;
      case "reformulacion": { const c = container(r, false); c[freeKey(c, "reformulacion")] = { modo: "todas", reglas: [] }; break; }
      case "regla": container(r, true).push({ palabra: "", a: "" }); break;
      case "entrada": { const c = container(r, true); const t = read(r.slice(0, -1)); c.push(t && t.dado === "pesos" ? { texto: "", peso: 1 } : { rango: String(nextRange(c)), texto: "" }); break; }
      case "proc": { const c = container(["procedimientos"], false); const k = freeKey(c, "procedimiento_nuevo"); c[k] = { nombre: T("editor.procedimiento_nuevo"), pasos: [] }; Ed.sel.proc = k; break; }
      case "tabla-simple": { const c = container(["tablas"], false); const k = freeKey(c, "tabla_nueva"); c[k] = { nombre: T("editor.tabla_nueva"), tipo: "simple", dado: "d100", entradas: [{ rango: "1-100", texto: "" }] }; Ed.sel.tabla = k; break; }
      case "tabla-cruzada": {
        const c = container(["tablas"], false);
        const k = freeKey(c, "tabla_cruzada");
        const cell = () => ({ entradas: [{ rango: "1-100", texto: "" }] });
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100", ejes: [{ id: "eje", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }], celdas: { a: cell(), b: cell() } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-rangos": {
        const c = container(["tablas"], false), k = freeKey(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100", ejes: [{ id: "columna", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }],
          resultados: [{ id: "uno", texto: T("editor.resultado_uno"), rangos: { a: "1-50", b: "1-50" } }, { id: "dos", texto: T("editor.resultado_dos"), rangos: { a: "51-100", b: "51-100" } }] };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-numeros": {
        const c = container(["tablas"], false), k = freeKey(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.tabla_cruzada_nueva"), tipo: "cruzada", dado: "d100",
          ejes: [{ id: "fila", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }, { id: "columna", valores: [{ id: "x", texto: "X" }, { id: "y", texto: "Y" }] }],
          resultados: [{ id: "si", texto: T("editor.si"), si: "tirada <= celda[0]" }, { id: "no", texto: T("editor.no") }],
          celdas: { a: { x: [50], y: [50] }, b: { x: [50], y: [50] } } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "eje-valor": {
        const c = container(r, true), t = read(r.slice(0, 2));
        if (c.length && c.every((x) => typeof x === "number")) c.push(Math.max(...c) + 1);
        else { let n = c.length + 1; while (c.some((x) => valueId(x) === "v" + n)) n++; c.push({ id: "v" + n, texto: T("editor.valor_nuevo") }); }
        completeCells(t);
        break;
      }
      case "resultado": {
        const c = container(r, true), t = read(r.slice(0, -1));
        let n = c.length + 1;
        while (c.some((x) => x.id === "r" + n)) n++;
        c.push(crossTableForm(t) === "rangos" ? { id: "r" + n, texto: T("editor.resultado_nuevo"), rangos: {} } : { id: "r" + n, texto: T("editor.resultado_nuevo"), si: "" });
        break;
      }
      default: return;
    }
    markDirty();
    render();
  }

  function onClick(ev) {
    const b = ev.target.closest("[data-ed-op]");
    if (!b) return;
    ev.stopPropagation();
    const d = b.dataset;
    const r = d.edR ? JSON.parse(d.edR) : null;
    switch (d.edOp) {
      case "cerrar": tryClose(); break;
      case "guardar": save(); break;
      case "descargar": U.download(Ed.datos.id + ".js", "Narrador.paquete(" + JSON.stringify(Ed.datos, null, 1) + ");\n", "text/javascript"); break;
      case "restaurar":
        if (confirm(T("editor.volver_al_paquete_original_se_pierde", { id: Ed.datos.id }))) {
          P.restore(Ed.datos.id);
          Ed.dirty = false;
          if (Ed.ctx.onSave) Ed.ctx.onSave(Ed.datos.id);
          $("#editor-paquete").close();
        }
        break;
      case "pestana":
        Ed.tab = d.edV;
        if (Ed.tab === "avanzado") Ed.advanced.seccion = Ed.advanced.seccion || "todo";
        render(true);
        break;
      case "nuevo": fresh(d.edV, r); break;
      case "borrar": {
        if (d.edC && !confirm(d.edC)) return;
        const c = read(r);
        if (Array.isArray(c)) c.splice(Number(d.edI), 1); else delete c[d.edI];
        markDirty();
        render();
        break;
      }
      case "subir":
      case "bajar": {
        const a = read(r), i = Number(d.edI), j = d.edOp === "subir" ? i - 1 : i + 1;
        if (a && j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; markDirty(); render(); }
        break;
      }
      case "paso": {
        const k = b.parentElement.querySelector("[data-ed-nuevo-paso]").value;
        container(r, true).push(U.clone(NEW_STEP[k]));
        markDirty();
        render();
        break;
      }
      case "devolver-varios": case "devolver-uno": {
        const rp = b.closest(".ed-paso-cuerpo").querySelector("[data-ed-r]");
        const route = JSON.parse(rp.dataset.edR);
        setValue(route, d.edOp === "devolver-varios" ? { texto: "" } : "");
        markDirty();
        render();
        break;
      }
      case "lista-a-entradas": {
        const t = read(r);
        t.entradas = (t.lista || []).map((x, i) => ({ rango: String(i + 1), texto: x }));
        delete t.lista;
        markDirty();
        render();
        break;
      }
      case "pegar": {
        const t = read(r), area = $("#ed-pegar");
        const byWeights = t.dado === "pesos";
        const earlierOnes = Array.isArray(t.entradas) ? t.entradas : [];
        const base = d.edV === "agregar" ? earlierOnes : [];
        const rows = rowsFromText(area.value, nextRange(base), byWeights);
        if (!rows.length) return;
        t.entradas = base.concat(rows);
        delete t.lista;
        markDirty();
        render();
        break;
      }
      case "patron-asist": {
        const pattern = assistedPattern(d.edV, b.parentElement.querySelector("input").value);
        if (!pattern) return;
        container(r, true).push(pattern);
        markDirty();
        render();
        break;
      }
      case "aplicar-json": applyAdvanced(); break;
      case "celda-crear": {
        const t = read(r.slice(0, 2));
        setValue(r, { entradas: [{ rango: "1-" + (U.diceBounds(t.dado) || [1, 100])[1], texto: "" }] });
        markDirty();
        render();
        break;
      }
      default: break;
    }
  }

  function applyAdvanced() {
    const area = $("#ed-adv-texto"), err = $("#ed-adv-error");
    let v;
    const txt = area.value.trim();
    try { v = txt === "" ? undefined : JSON.parse(txt); }
    catch (e) { err.hidden = false; err.textContent = T("editor.json_invalido", { message: e.message }); return; }
    const s = Ed.advanced.seccion;
    if (s === "todo") {
      if (!U.isObject(v)) { err.hidden = false; err.textContent = T("editor.el_paquete_tiene_que_ser_un"); return; }
      if (v.id !== Ed.datos.id) { err.hidden = false; err.textContent = T("editor.el_id_tiene_que_seguir_siendo", { id: Ed.datos.id }); return; }
      if (v.formato !== 1) { err.hidden = false; err.textContent = T("editor.el_formato_tiene_que_ser_1"); return; }
      Ed.datos = v;
    } else if (v === undefined) delete Ed.datos[s];
    else Ed.datos[s] = v;
    markDirty();
    render();
  }

  function onChange(ev) {
    const el = ev.target;
    if (el.dataset.edRen) { if (ev.type === "change") rename(el); return; }
    if (el.dataset.edPasoTipo) { if (ev.type === "change") changeStepType(el); return; }
    if (el.dataset.edSel) { if (ev.type === "change") { Ed.sel[el.dataset.edSel] = el.value; Ed.sel.celda = null; render(true); } return; }
    if (el.dataset.edCelda !== undefined) { if (ev.type === "change") { Ed.sel.celda[Number(el.dataset.edCelda)] = el.value; render(); } return; }
    if (el.dataset.edProbar !== undefined) { Ed.test = el.value; test(); return; }
    if (el.dataset.edParamTipo) { if (ev.type === "change") changeParamType(el); return; }
    if (el.dataset.edReglaTipo) { if (ev.type === "change") changeRuleType(el); return; }
    if (el.dataset.edRenv) { if (ev.type === "change") renameValue(el); return; }
    if (el.dataset.edAdv !== undefined) { if (ev.type === "change") { Ed.advanced.seccion = el.value; render(true); } return; }
    if (!el.dataset.edT) return;
    // Checkboxes and dropdowns notify through «change»; the rest, while typing («input»).
    const byChange = el.tagName === "SELECT" || el.type === "checkbox" || Boolean(el.dataset.edRe);
    if (byChange === (ev.type === "change")) applyField(el);
  }

  // ---------- Open, save, close ----------

  function save() {
    try {
      P.saveEdit(Ed.datos);
      Ed.dirty = false;
      render();
      if (Ed.ctx.onSave) Ed.ctx.onSave(Ed.datos.id);
    } catch (e) {
      alert(T("editor.no_se_pudo_guardar", { message: e.message }));
    }
  }

  function tryClose() {
    if (Ed.dirty && !confirm(T("editor.hay_cambios_sin_guardar_cerrar_igual"))) return;
    Ed.dirty = false;
    $("#editor-paquete").close();
  }

  function open(id, ctx) {
    const reg = P.available.get(id);
    if (!reg) return;
    Ed.datos = U.clone(reg.datos);
    Ed.ctx = Object.assign({ activeItems: [], onSave: null }, ctx || {});
    Ed.tab = "general";
    Ed.sel = { tabla: null, proc: null, celda: null };
    Ed.advanced = { seccion: "todo" };
    Ed.test = "";
    Ed.dirty = false;
    Ed.comb = null;
    render(true);
    const dlg = $("#editor-paquete");
    if (!dlg.open) dlg.showModal();
  }

  function start() {
    const dlg = $("#editor-paquete");
    if (!dlg) return;
    dlg.addEventListener("click", onClick);
    dlg.addEventListener("input", onChange);
    dlg.addEventListener("change", onChange);
    dlg.addEventListener("cancel", (ev) => { ev.preventDefault(); tryClose(); });
  }

  N.editor = { open: open, rowsFromText, assistedPattern };
  document.addEventListener("DOMContentLoaded", start);
})(Narrador);
