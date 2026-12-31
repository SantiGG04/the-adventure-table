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
    ["general", T("editor.general")], ["estado", T("editor.state")], ["opciones", T("editor.options")], ["tablas", T("editor.tables")],
    ["procedimientos", T("editor.procedures")], ["textos", T("editor.texts")], ["atajos", T("editor.shortcuts")], ["interprete", T("editor.interpreter")], ["reformulaciones", T("editor.rewording_rules")], ["ayuda", T("editor.help")], ["avanzado", T("editor.advanced_json")],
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
    else if (type === "lineas" || type === "valores") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '" placeholder="' + esc(o.marca || T("editor.one_per_line")) + '">' + esc(linesOf(v)) + "</textarea>";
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
      btn("borrar", T("editor.delete"), ' data-ed-r="' + rt(rObj) + '" data-ed-i="' + esc(k) + '" data-ed-c="' + esc(confirmIt || T("editor.delete_2", { k })) + '"') + "</div>";
  }

  const newButton = (type, r, text) => btn("nuevo", text, ' data-ed-v="' + type + '" data-ed-r="' + rt(r) + '"');

  // ↑ ↓ × bar of an element of an array.
  function barRow(r, i, n) {
    const a = ' data-ed-r="' + rt(r) + '" data-ed-i="' + i + '"';
    return '<span class="ed-mover">' + btn("subir", "↑", a + (i === 0 ? " disabled" : ""), T("editor.move_up")) + btn("bajar", "↓", a + (i === n - 1 ? " disabled" : ""), T("editor.move_down")) + btn("borrar", "×", a, T("editor.delete_3")) + "</span>";
  }

  // ---------- General tab ----------

  function generalTab() {
    const reg = P.available.get(Ed.datos.id);
    let h = "";
    if (reg && reg.edited) h += '<p class="ed-nota">' + T("editor.this_is_your_version_of_a_pack") + "</p>";
    h += '<div class="ed-fila">' + field(T("editor.id_cannot_be_changed"), ["id"], "texto", { only: 1 }) + field(T("editor.name"), ["nombre"], "texto", { req: 1 }) + field(T("editor.short_name_shortcut_menu_and_panel"), ["nombre_corto"], "texto") + "</div>";
    h += '<div class="ed-fila">' + field(T("editor.version"), ["version"], "texto") + field(T("editor.language"), ["idioma"], "texto") + field(T("editor.license"), ["licencia"], "texto") + "</div>";
    h += field(T("editor.source_where_the_content_comes_from"), ["fuente"], "texto");
    h += field(T("editor.replaces_the_pack_id"), ["reemplaza"], "texto", { dl: "paquetes", ayuda: T("editor.only_a_copy_sets_this_that_way") });
    h += field(T("editor.requires_ids_of_other_packs_separated"), ["requiere"], "lista", { ayuda: T("editor.it_only_warns_if_one_is_missing"), dl: "paquetes" });
    h += field(T("editor.off_in_new_games"), ["apagado_en_partidas_nuevas"], "check", { ayuda: T("editor.a_new_game_starts_without_this_pack") });
    h += field(T("editor.activate_it_in_existing_games"), ["activar_en_partidas_existentes"], "check", { ayuda: T("editor.when_you_open_a_game_that_doesnt") });
    h += '<p class="ed-ayuda">' + T("editor.if_you_duplicate_or_create_a_pack") + "</p>";
    return h;
  }

  // ---------- State tab ----------

  function stateTab() {
    const est = Ed.datos.estado || {};
    let h = "<h3>" + T("editor.values") + '</h3><p class="ed-ayuda">' + T("editor.numbers_the_game_remembers_e_g_a") + "</p>";
    for (const k of Object.keys(est.valores || {})) {
      const r = ["estado", "valores", k];
      h += '<div class="ed-tarjeta">' + keyHeader(["estado", "valores"], k) +
        '<div class="ed-fila">' + field(T("editor.text"), r.concat("texto"), "texto") + field(T("editor.initial"), r.concat("inicial"), "numero") + field(T("editor.minimum"), r.concat("min"), "numero") + field(T("editor.maximum"), r.concat("max"), "numero") + "</div>" +
        field(T("editor.description_on_hover"), r.concat("descripcion"), "texto") + field(T("editor.starts_folded_in_the_panel"), r.concat("plegado"), "check") +
        field(T("editor.help_button_longer_explanation"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) + "</div>";
    }
    h += newButton("valor", ["estado", "valores"], T("editor.value"));
    h += "<h3>" + T("editor.lists") + '</h3><p class="ed-ayuda">' + T("editor.things_the_game_writes_down_npcs") + "</p>";
    for (const k of Object.keys(est.listas || {})) {
      const r = ["estado", "listas", k];
      h += '<div class="ed-tarjeta">' + keyHeader(["estado", "listas"], k) +
        '<div class="ed-fila">' + field(T("editor.text"), r.concat("texto"), "texto") + field(T("editor.mark_for_mentioning_it"), r.concat("mencion"), "texto", { ayuda: T("editor.e_g_or") }) + "</div>" +
        field(T("editor.description_on_hover"), r.concat("descripcion"), "texto") +
        field(T("editor.help_button_next_to_the_list_title"), r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) +
        (((est.listas[k] || {}).mapa || {}).texto ? field(T("editor.map_help_button_inside_the_map_if"), r.concat("mapa", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        (((est.listas[k] || {}).mapa || {}).generador ? field(T("editor.generate_a_map_help_button"), r.concat("mapa", "generador", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        '<div class="ed-fila">' + field(T("editor.log_title_empty_no_log"), r.concat("registro", "texto"), "texto", { ayuda: T("editor.each_element_keeps_lines_with_what_has") }) +
        field(T("editor.log_where_each_fact_comes_from"), r.concat("registro", "origenes"), "valores", { marca: T("editor.one_per_line_id_text"), filas: 2 }) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.hex_map_title_empty_no_map"), r.concat("mapa", "texto"), "texto") + field(T("editor.map_field_with_the_code_id"), r.concat("mapa", "campo"), "texto", { ayuda: T("editor.a_text_field_with_column_row_e") }) +
        field(T("editor.map_field_that_gives_the_intensity_id"), r.concat("mapa", "color_por"), "texto") + "</div>";
      const fields = (est.listas[k] || {}).campos || {};
      h += "<h4>" + T("editor.fields_of_each_element") + "</h4>" +
        field(T("editor.field_order_json_list_of_ids"), r.concat("orden"), "json", { ayuda: T("editor.e_g_tipo_codigo_dentro_those_not") }) +
        field(T("editor.fields_that_depend_on_another_json"), r.concat("mostrar"), "json", { ayuda: T("editor.e_g_dentro_campo_tipo_valores_locacion") }) +
        field(T("editor.work_out_an_empty_field_from_another"), r.concat("inferir"), "json", { ayuda: T("editor.e_g_tipo_campo_dentro_valor_locacion") });
      for (const ck of Object.keys(fields)) {
        const rc = r.concat("campos", ck);
        h += '<div class="ed-subtarjeta">' + keyHeader(r.concat("campos"), ck) +
          '<div class="ed-fila">' + field(T("editor.text"), rc.concat("texto"), "texto") + field(T("editor.default_value_id"), rc.concat("defecto"), "texto") + "</div>" +
          '<div class="ed-fila">' + field(T("editor.kind_of_field"), rc.concat("tipo"), "select", { valores: [{ id: "texto", texto: T("editor.short_text") }, { id: "lista", texto: T("editor.pick_one_element_from_a_list") }, { id: "varios", texto: T("editor.tick_several_elements_from_one_or_more") }, { id: "relaciones", texto: T("editor.a_level_for_each_element_of_one") }, { id: "barra", texto: T("editor.progress_bar_a_number_from_0_to") }], vacio: T("editor.pick_from_fixed_values_below") }) +
          field(T("editor.list_it_points_to"), rc.concat("lista"), "texto", { dl: "listas", ayuda: T("editor.only_for_pick_one_element_it_can") }) +
          field(T("editor.show_before_the_name"), rc.concat("antes_del_nombre"), "check") + "</div>" +
          field(T("editor.lists_to_tick_from_json_only_tick"), rc.concat("listas"), "json", { ayuda: T("editor.e_g_pnjs_pjs_a_list_of") }) +
          '<div class="ed-fila">' + field(T("editor.maximum_only_bar"), rc.concat("max"), "numero") + field(T("editor.maximum_from_another_field_only_bar"), rc.concat("max_campo"), "texto", { ayuda: T("editor.id_of_another_field_of_the_element") }) +
          field(T("editor.when_it_fills_up_procedure_only_bar"), rc.concat("al_llenarse"), "texto", { dl: "procs" }) + "</div>" +
          field(T("editor.possible_values"), rc.concat("valores"), "valores", { marca: T("editor.one_per_line_id_text_or_just"), ayuda: T("editor.if_there_are_values_the_field_is") }) + "</div>";
      }
      h += newButton("campo", r.concat("campos"), T("editor.field")) + "</div>";
    }
    h += newButton("lista", ["estado", "listas"], T("editor.list"));
    return h;
  }

  // ---------- Options tab ----------

  const OPTION_TYPES = [["si_no", T("editor.yes_no")], ["numero", T("editor.number")], ["texto", T("editor.text")], ["procedimiento", T("editor.procedure")], ["tabla", T("editor.table")], ["eleccion", T("editor.pick_from_a_list")], ["pesos", T("editor.weights_of_a_table")]].map(([id, text]) => ({ id, texto: text }));

  function optionsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.variants_the_player_changes_for_each") + "</p>";
    const ops = Ed.datos.opciones || {};
    for (const k of Object.keys(ops)) {
      const r = ["opciones", k], o = ops[k] || {};
      h += '<div class="ed-tarjeta">' + keyHeader(["opciones"], k) +
        '<div class="ed-fila">' + field(T("editor.text"), r.concat("texto"), "texto") + field(T("editor.type"), r.concat("tipo"), "select", { valores: OPTION_TYPES, re: 1 }) + "</div>";
      if (o.tipo === "si_no") h += field(T("editor.default_value"), r.concat("valor"), "check", { fake: 1 });
      else if (o.tipo === "numero") h += field(T("editor.default_value"), r.concat("valor"), "numero");
      else if (o.tipo === "procedimiento") h += field(T("editor.default_value_id_of_the_procedure"), r.concat("valor"), "texto", { dl: "procs" });
      else if (o.tipo === "tabla") h += field(T("editor.default_value_id_of_the_table"), r.concat("valor"), "texto", { dl: "tablas" });
      else if (o.tipo === "eleccion") h += field(T("editor.possible_values"), r.concat("valores"), "valores", { marca: T("editor.one_per_line_id_text_or_just") }) + field(T("editor.default_value"), r.concat("valor"), "texto");
      else if (o.tipo === "pesos") h += field(T("editor.weighted_table"), r.concat("tabla"), "texto", { dl: "tablas" }) + field(T("editor.default_weights_json_entry_id_number"), r.concat("valor"), "json");
      else h += field(T("editor.default_value"), r.concat("valor"), "texto");
      h += field(T("editor.note"), r.concat("nota"), "texto") + "</div>";
    }
    return h + newButton("opcion", ["opciones"], T("editor.option"));
  }

  // ---------- Steps (procedures and the tables' «luego») ----------

  const STEP_ORDER = ["tirar", "dado", "si", "repetir", "elegir", "buscar", "fijar", "agregar", "sugerir", "sugerir_nota", "llamar", "reformular", "preguntar", "decir", "escena", "contexto", "ayuda_evento", "devolver"];
  // [key, label, type, options]. `req`: the key is not deleted even if it is left empty.
  const STEPS = {
    tirar: { texto: T("editor.roll_on_a_table"), campos: [["tirar", T("editor.table"), "texto", { dl: "tablas", req: 1 }], ["guardar", T("editor.save_as"), "texto"], ["ejes", T("editor.axes_of_a_crossed_table_json_axis"), "json"], ["quedarse", T("editor.roll_twice_and_keep_the_menor_for"), "texto"], ["repetir_si", T("editor.roll_again_if_expression"), "texto"], ["motivo", T("editor.why_it_is_rolled_again_text"), "texto"], ["conservar_al_repetir", T("editor.roll_again_keeps_the_result_if"), "texto"], ["boton_repetir", T("editor.button_text_when_the_result_is_kept"), "texto"], ["ayuda_repetir", T("editor.what_that_button_says_on_hover"), "texto"], ["silencioso", T("editor.dont_show_the_roll_line"), "check"]] },
    dado: { texto: T("editor.roll_a_loose_die"), campos: [["dado", T("editor.die_e_g_1d10_or_1d7_2d4"), "texto", { req: 1 }], ["detalle", T("editor.show_each_die_on_the_line"), "check"], ["texto", T("editor.label_of_the_line"), "texto"], ["guardar", T("editor.save_as"), "texto"], ["repetir_si", T("editor.roll_again_if_expression"), "texto"], ["motivo", T("editor.why_it_is_rolled_again_text"), "texto"], ["silencioso", T("editor.dont_show_the_roll_line"), "check"]] },
    si: { texto: T("editor.if_then_else"), campos: [["si", T("editor.condition_expression"), "texto", { req: 1 }], ["entonces", T("editor.then"), "pasos"], ["sino", T("editor.else"), "pasos"]] },
    repetir: { texto: T("editor.repeat_steps"), campos: [["repetir", T("editor.how_many_times_expression_50_at_most"), "texto", { req: 1 }], ["variable", T("editor.name_of_the_loop_variable_vuelta_by"), "texto"], ["pasos", T("editor.steps"), "pasos"]] },
    elegir: { texto: T("editor.pick_at_random_from_a_list"), campos: [["elegir", T("editor.list_2"), "texto", { dl: "listas", req: 1 }], ["guardar", T("editor.save_as"), "texto"], ["si_vacia", T("editor.if_the_list_is_empty"), "pasos"]] },
    buscar: { texto: T("editor.find_by_name_in_a_list"), campos: [["buscar", T("editor.list_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.name_to_look_for"), "texto"], ["guardar", T("editor.save_as"), "texto"]] },
    fijar: { texto: T("editor.change_a_value"), campos: [["fijar", T("editor.which_one_e_g_estado_tension"), "texto", { dl: "fijables", req: 1 }], ["valor", T("editor.new_value_expression"), "texto"], ["silencioso", T("editor.dont_show_the_line_about_the_change"), "check"]] },
    agregar: { texto: T("editor.add_to_a_list"), campos: [["agregar", T("editor.list_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.name"), "texto"], ["notas", T("editor.notes"), "texto"]] },
    sugerir: { texto: T("editor.suggest_writing_it_down_in_a_list"), campos: [["sugerir", T("editor.list_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.name"), "texto"], ["notas", T("editor.notes"), "texto"], ["campos", T("editor.fields_json_field_expression"), "json"], ["sobre", T("editor.about_expression_an_element_that"), "texto"], ["vaciar", T("editor.with_about_fields_left_blank_separated"), "texto"], ["pregunta", T("editor.question_instead_of_write_down_in"), "texto"], ["aviso", T("editor.remark_next_to_write_down"), "texto"]] },
    sugerir_nota: { texto: T("editor.suggest_a_note_on_something_that"), campos: [["sugerir_nota", T("editor.list_2"), "texto", { dl: "listas", req: 1 }], ["nombre", T("editor.name_of_the_element"), "texto", { req: 1 }], ["texto", T("editor.text_of_the_note_the_player_can"), "texto"], ["acciones", T("editor.other_buttons_besides_write_down_json"), "json"]] },
    llamar: { texto: T("editor.call_another_procedure"), campos: [["llamar", T("editor.procedure"), "texto", { dl: "procs", req: 1 }], ["con", T("editor.what_it_receives_json_variable"), "json"], ["guardar", T("editor.save_as"), "texto"]] },
    reformular: { texto: T("editor.reword_a_text"), campos: [["reformular", T("editor.text_expression"), "texto", { req: 1 }], ["reglas", T("editor.rules_ids_separated_by_commas"), "lista"], ["guardar", T("editor.save_as"), "texto"]] },
    preguntar: { texto: T("editor.ask_the_player"), campos: [["preguntar", T("editor.question"), "texto", { req: 1 }], ["opciones", T("editor.options_json_id_si_texto_yes"), "json"], ["libre", T("editor.free_answer_text"), "check"], ["guardar", T("editor.save_as"), "texto"]] },
    decir: { texto: T("editor.say_add_a_line"), campos: [["decir", T("editor.text_key_texts_tab"), "texto", { dl: "textos", req: 1 }], ["tipo", T("editor.type_of_line"), "select", { valores: ["mecanico", "narrado"], vacio: T("editor.normal") }]] },
    escena: { texto: T("editor.open_or_close_a_scene"), campos: [["escena", T("editor.action"), "select", { valores: ["abrir", "cerrar"], req: 1 }], ["tipo", T("editor.type_of_scene"), "texto"], ["expectativa", T("editor.expectation"), "texto"]] },
    contexto: { texto: T("editor.offer_a_context_note"), campos: [["contexto", T("editor.title_of_the_note"), "texto", { req: 1 }], ["borrador", T("editor.initial_text_a_text_with_expressions"), "texto"], ["avisar", T("editor.text_key_to_announce_that_it_was"), "texto", { dl: "textos" }]] },
    ayuda_evento: { texto: T("editor.show_a_help_tip"), campos: [["ayuda_evento", T("editor.name_of_the_event_the_tip_asks"), "texto", { req: 1 }]] },
    devolver: { texto: T("editor.return_a_value"), campos: [["devolver", T("editor.value_2"), "devolver"]] },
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
      btn("paso", T("editor.add_step"), ' data-ed-r="' + rt(r) + '"') + "</div></div>";
    return h;
  }

  function stepHtml(rp, p, rList, i, n) {
    const k = stepType(p);
    let h = '<div class="ed-paso"><div class="ed-paso-cab"><span class="ed-n">' + (i + 1) + "</span>";
    if (k) h += '<select data-ed-paso-tipo="' + rt(rp) + '">' + selectOptions(STEP_ORDER.map((x) => ({ id: x, texto: STEPS[x].texto })), k) + "</select>";
    else h += "<b>" + T("editor.unrecognized_step") + "</b>";
    h += barRow(rList, i, n) + "</div>";
    if (!k) return h + field(T("editor.step_json"), rp, "json", { filas: 4, ancho: 1 }) + "</div>";
    h += '<div class="ed-paso-cuerpo">';
    for (const [key, tag, type, o] of STEPS[k].campos) {
      const r = rp.concat(key);
      if (type === "pasos") h += '<div class="ed-anidado"><div class="ed-titulo-anidado">' + esc(tag) + "</div>" + stepsHtml(r) + "</div>";
      else if (type === "devolver") {
        const v = p.devolver;
        h += U.isObject(v)
          ? field(T("editor.named_values_json_name_expression"), r, "json", { filas: 3, ancho: 1 }) + btn("devolver-uno", T("editor.return_a_single_value"))
          : field(T("editor.expression", { label: tag }), r, "texto", { req: 1 }) + btn("devolver-varios", T("editor.return_several_named_values"));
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
      btn("nuevo", T("editor.procedure_2"), ' data-ed-v="proc" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.proc) return h + '<p class="vacio">' + T("editor.this_pack_has_no_procedures") + "</p>";
    const r = ["procedimientos", Ed.sel.proc];
    h += '<div class="ed-tarjeta">' + keyHeader(["procedimientos"], Ed.sel.proc, T("editor.delete_the_procedure", { proc: Ed.sel.proc })) +
      '<div class="ed-fila">' + field(T("editor.name_to_ask_for_it_by_name"), r.concat("nombre"), "texto") + field(T("editor.synonyms_separated_by_commas"), r.concat("sinonimos"), "lista") + "</div>" +
      "<h4>" + T("editor.steps") + "</h4>" + stepsHtml(r.concat("pasos")) + "</div>";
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
      btn("nuevo", T("editor.simple_table"), ' data-ed-v="tabla-simple" data-ed-r="[]"') + btn("nuevo", T("editor.crossed_each_cell_is_a_table"), ' data-ed-v="tabla-cruzada" data-ed-r="[]"') + btn("nuevo", T("editor.crossed_range_per_column"), ' data-ed-v="tabla-cruzada-rangos" data-ed-r="[]"') + btn("nuevo", T("editor.crossed_numbers"), ' data-ed-v="tabla-cruzada-numeros" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.tabla) return h + '<p class="vacio">' + T("editor.this_pack_has_no_tables") + "</p>";
    const k = Ed.sel.tabla, t = tables[k], r = ["tablas", k];
    h += '<div class="ed-tarjeta">' + keyHeader(["tablas"], k, T("editor.delete_the_table", { k })) +
      '<p class="ed-ayuda">' + T("editor.when_you_change_an_id_check_the") + "</p>" +
      '<div class="ed-fila">' + field(T("editor.name"), r.concat("nombre"), "texto") + field(T("editor.die"), r.concat("dado"), "texto", { req: 1, dl: "dados", re: 1, ayuda: T("editor.d100_2d6_pesos") }) + field(T("editor.group"), r.concat("grupo"), "texto") + "</div>" +
      '<div class="ed-fila">' + field(T("editor.synonyms_separated_by_commas"), r.concat("sinonimos"), "lista") + field(T("editor.roll_detail_template"), r.concat("detalle"), "texto") + field(T("editor.procedure_when_asked_for_by_name"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
      '<div class="ed-fila">' + field(T("editor.note"), r.concat("nota"), "texto") +
      field(T("editor.type_for_interpreting_with_ai"), r.concat("tipo_interpretacion"), "select", { valores: N.packs.INTERPRETATION_TYPES, vacio: T("editor.no_type"), ayuda: T("editor.optional_what_the_result_is_about") }) + "</div>" +
      field(T("editor.topics_regular_expressions_one_per"), r.concat("temas"), "lineas", { filas: 2, ayuda: T("editor.on_the_text_in_lowercase_and_without") }) +
      field(T("editor.hints_words_separated_by_commas"), r.concat("pistas"), "lista", { ayuda: T("editor.without_accents_if_the_question_has_a") });
    if (t.dado === "pesos") h += field(T("editor.option_that_replaces_the_weights_id"), r.concat("pesos_opcion"), "texto", { dl: "opciones" });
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
    let h = "<h4>" + T("editor.axes_what_picks_the_cell") + '</h4><p class="ed-ayuda">' + T("editor.each_axis_has_its_values_for_example") + "</p>";
    (t.ejes || []).forEach((e, i) => {
      const re = r.concat("ejes", i), vs = e.valores || [];
      h += '<div class="ed-subtarjeta"><div class="ed-fila">' + field(T("editor.id_of_the_axis"), re.concat("id"), "texto", { req: 1 }) + field(T("editor.text"), re.concat("texto"), "texto") +
        field(T("editor.where_it_comes_from_expression"), re.concat("de"), "texto", { ayuda: T("editor.e_g_estado_tension") }) + field(T("editor.default_value_id"), re.concat("defecto"), "texto") + "</div>";
      vs.forEach((v, j) => {
        const rv = re.concat("valores", j);
        h += '<div class="ed-valor"><label class="ed-campo"><span>' + T("editor.id") + '</span><input type="text" data-ed-renv="' + esc(JSON.stringify({ t: k, e: i, j })) + '" value="' + esc(valueId(v)) + '"></label>' +
          (U.isObject(v) ? field(T("editor.text"), rv.concat("texto"), "texto") + field(T("editor.typed_shortcut"), rv.concat("atajo"), "lista") + field(T("editor.synonyms"), rv.concat("sinonimos"), "lista") : '<span class="ed-ayuda">' + T("editor.number_2") + "</span>") +
          barRow(re.concat("valores"), j, vs.length) + "</div>";
      });
      h += newButton("eje-valor", re.concat("valores"), T("editor.value")) + "</div>";
    });
    return h;
  }

  // Note, «roll again» and steps of a result.
  function moreResult(rr, title) {
    return '<details class="ed-mas"><summary>' + T("editor.more_id_note_roll_again_steps", { title: esc(title) }) + "</summary>" +
      '<div class="ed-fila">' + field(T("editor.id"), rr.concat("id"), "texto") + field(T("editor.note"), rr.concat("nota"), "texto") + field(T("editor.roll_again_if_expression"), rr.concat("relanzar_si"), "texto") + "</div>" +
      '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.steps_carried_out_if_this_result_comes") + "</div>" + stepsHtml(rr.concat("luego")) + "</div></details>";
  }

  function rangesGrid(r, t) {
    const vs = t.ejes[0].valores || [], res = t.resultados || [];
    let h = '<p class="ed-ayuda">' + T("editor.one_row_per_result_in_each_column") + '</p><table class="tabla ed-grid"><thead><tr><th>' + T("editor.result") + "</th>" +
      vs.map((v) => "<th>" + esc(valueTxt(v)) + "</th>").join("") + "<th></th></tr></thead><tbody>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += "<tr><td>" + cellInput(rr.concat("texto"), "texto", true) + "</td>" + vs.map((v) => "<td>" + cellInput(rr.concat("rangos", valueId(v)), "texto") + "</td>").join("") + "<td>" + barRow(r.concat("resultados"), i, res.length) + "</td></tr>";
    });
    h += "</tbody></table>" + newButton("resultado", r.concat("resultados"), T("editor.result_2"));
    return h + res.map((x, i) => moreResult(r.concat("resultados", i), x.texto || T("editor.result_3", { x: (i + 1) }))).join("");
  }

  function numbersGrid(r, t) {
    const [a, b] = t.ejes, res = t.resultados || [];
    const cols = b ? b.valores || [] : [null];
    let h = '<p class="ed-ayuda">' + T("editor.in_each_cell_the_numbers_separated_by") + "</p>" +
      '<table class="tabla ed-grid"><thead><tr><th>' + esc(a.texto || a.id) + (b ? " \\ " + esc(b.texto || b.id) : "") + "</th>" + cols.map((v) => "<th>" + (v ? esc(valueTxt(v)) : "celda") + "</th>").join("") + "</tr></thead><tbody>";
    for (const va of a.valores || []) {
      h += "<tr><th>" + esc(valueTxt(va)) + "</th>" + cols.map((vb) => "<td>" + cellInput(r.concat("celdas", valueId(va), vb ? [valueId(vb)] : []), "nums") + "</td>").join("") + "</tr>";
    }
    h += "</tbody></table>";
    if (t.ejes.length > 2) h += '<p class="ed-nota">' + T("editor.with_more_than_two_axes_cells_are") + "</p>";
    h += "<h4>" + T("editor.results") + "</h4><p class=\"ed-ayuda\">" + T("editor.the_first_one_whose_condition_is_met") + "</p>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += '<div class="ed-fila ed-res">' + field(T("editor.text"), rr.concat("texto"), "texto", { req: 1 }) + field(T("editor.si_condition_expression"), rr.concat("si"), "texto", { ayuda: T("editor.e_g_tirada_celda_1") }) + barRow(r.concat("resultados"), i, res.length) + "</div>" + moreResult(rr, x.texto || T("editor.result_3", { x: (i + 1) }));
    });
    return h + newButton("resultado", r.concat("resultados"), T("editor.result_2"));
  }

  function tableCells(r, t) {
    const axes = t.ejes;
    const ok = Array.isArray(Ed.sel.celda) && Ed.sel.celda.length === axes.length && Ed.sel.celda.every((id, n) => (axes[n].valores || []).some((v) => valueId(v) === id));
    if (!ok) Ed.sel.celda = axes.map((e) => ((e.valores || []).length ? valueId(e.valores[0]) : ""));
    let h = '<p class="ed-ayuda">' + T("editor.choose_a_cell_and_edit_its_table") + '</p><div class="ed-barra">' +
      axes.map((e, n) => "<label>" + esc(e.texto || e.id) + ' <select data-ed-celda="' + n + '">' + selectOptions((e.valores || []).map((v) => ({ id: valueId(v), texto: valueTxt(v) })), Ed.sel.celda[n]) + "</select></label>").join("") + "</div>";
    const rc = r.concat("celdas", Ed.sel.celda);
    const c = read(rc);
    return h + (c && (c.lista || c.entradas) ? simpleTable(rc, c) : '<p class="vacio">' + T("editor.this_cell_has_no_table_yet") + "</p>" + btn("celda-crear", T("editor.create_the_table_for_this_cell"), ' data-ed-r="' + rt(rc) + '"'));
  }

  function crossTable(r, t) {
    const shape = crossTableForm(t);
    const titles = { tablas: T("editor.each_cell_is_a_table"), rangos: T("editor.range_of_each_result_per_column"), numbers: T("editor.cells_with_numbers_and_results_with_a") };
    let h = '<div class="ed-tarjeta">' + axesHtml(r, t) + "</div>";
    h += '<div class="ed-tarjeta"><h4>' + titles[shape] + "</h4>";
    if (!(t.ejes || []).length) h += '<p class="ed-nota">' + T("editor.the_table_has_no_axes_use_see") + "</p>";
    else if (shape === "rangos") h += t.ejes.length === 1 ? rangesGrid(r, t) : '<p class="ed-nota">' + T("editor.this_form_uses_a_single_axis_use") + "</p>";
    else if (shape === "numeros") h += numbersGrid(r, t);
    else h += tableCells(r, t);
    h += "</div>";
    return h + '<details class="ed-mas"><summary>' + T("editor.see_or_edit_as_json_axes_results") + "</summary>" + field(T("editor.axes_results_and_cells"), r.concat("_cruzada"), "cruzada", { ancho: 1 }) + "</details>";
  }

  function simpleTable(r, t) {
    const byWeights = t.dado === "pesos";
    let h = '<div class="ed-tarjeta"><h4>' + T("editor.entries") + "</h4>";
    if (Array.isArray(t.lista)) {
      h += field(T("editor.list_one_per_line_the_first_one"), r.concat("lista"), "lineas", { filas: Math.min(24, Math.max(6, t.lista.length + 1)), ancho: 1 }) +
        btn("lista-a-entradas", T("editor.turn_into_entries_with_range_notes_and"), ' data-ed-r="' + rt(r) + '"');
    } else {
      const isOp = Array.isArray(t.entradas) ? t.entradas : [];
      h += '<div class="ed-entradas">';
      isOp.forEach((e, i) => {
        const re = r.concat("entradas", i);
        h += '<div class="ed-entrada"><div class="ed-entrada-fila">' +
          (byWeights ? field(T("editor.weight"), re.concat("peso"), "numero") : field(T("editor.range"), re.concat("rango"), "texto", { req: 1 })) +
          field(T("editor.text"), re.concat("texto"), "texto", { req: 1, ancho: 1 }) + barRow(r.concat("entradas"), i, isOp.length) + "</div>" +
          '<details class="ed-mas"><summary>' + T("editor.more_id_note_roll_again_steps_2") + '</summary><div class="ed-fila">' +
          field(T("editor.id"), re.concat("id"), "texto") + field(T("editor.note"), re.concat("nota"), "texto") + field(T("editor.roll_again_if_expression"), re.concat("relanzar_si"), "texto") + "</div>" +
          field(T("editor.extra_data_json"), re.concat("datos"), "json", { filas: 2 }) +
          '<div class="ed-anidado"><div class="ed-titulo-anidado">' + T("editor.steps_carried_out_if_this_entry_comes") + "</div>" + stepsHtml(re.concat("luego")) + "</div></details></div>";
      });
      h += "</div>" + newButton("entrada", r.concat("entradas"), T("editor.entry"));
    }
    h += '<details class="ed-mas"><summary>' + T("editor.paste_many_rows") + '</summary><p class="ed-ayuda">' + (byWeights ? T("editor.one_entry_per_line_weight_1") : T("editor.one_per_line_1_6_text_a")) + "</p>" +
      '<textarea id="ed-pegar" rows="8" spellcheck="false"></textarea>' +
      btn("pegar", T("editor.replace_the_entries"), ' data-ed-v="reemplazar" data-ed-r="' + rt(r) + '"') + btn("pegar", T("editor.add_at_the_end"), ' data-ed-v="agregar" data-ed-r="' + rt(r) + '"') + "</details></div>";
    return h;
  }

  // ---------- Texts tab ----------

  function textsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.sentences_with_variants_one_is_chosen") + "</p>";
    const texts = Ed.datos.textos || {};
    for (const k of Object.keys(texts)) {
      const v = texts[k];
      if (!Array.isArray(v)) texts[k] = [v === undefined || v === null ? "" : String(v)];
      h += '<div class="ed-tarjeta">' + keyHeader(["textos"], k) + field(T("editor.variants_one_per_line"), ["textos", k], "lineas", { filas: Math.max(2, texts[k].length + 1), ancho: 1 }) + "</div>";
    }
    return h + newButton("texto", ["textos"], T("editor.text_2"));
  }

  // ---------- Shortcuts tab ----------

  function shortcutsTab() {
    const list = (Ed.datos.interprete || {}).atajos || [];
    let h = '<p class="ed-ayuda">' + T("editor.one_click_buttons_in_a_menu_of") + "</p>";
    list.forEach((a, i) => {
      const r = ["interprete", "atajos", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((a && a.texto) || T("editor.no_text")) + "</b>" + barRow(["interprete", "atajos"], i, list.length) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.button_text"), r.concat("texto"), "texto") + field(T("editor.group_subtitle_in_the_menu"), r.concat("grupo"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.interpreter_intent"), r.concat("intencion"), "texto", { dl: "intenciones" }) + field(T("editor.or_a_procedure_directly"), r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
        field(T("editor.description_on_hover"), r.concat("descripcion"), "texto") +
        '<div class="ed-fila">' + field(T("editor.only_tables_from_the_group"), r.concat("solo_grupo"), "texto") + field(T("editor.pinned_to_the_input_bar"), r.concat("destacado"), "check") + "</div>" +
        field(T("editor.parameters_json"), r.concat("parametros"), "json", { filas: 2 }) + "</div>";
    });
    return h + newButton("atajo", ["interprete", "atajos"], T("editor.shortcut"));
  }


  // ---------- Interpreter and Rewordings tabs ----------

  const PARAM_TYPES = [
    { id: "eje", texto: T("editor.a_value_of_an_axis_e_g") },
    { id: "resto", texto: T("editor.the_rest_of_the_text_after_what") },
    { id: "mencion", texto: T("editor.a_name_from_a_list_name_place") },
    { id: "catalogo", texto: T("editor.a_table_or_procedure_named_in_the") },
  ];

  const paramType = (p) => ("eje" in p ? "eje" : p.resto ? "resto" : p.mencion ? "mencion" : p.catalogo ? "catalogo" : "otro");

  function paramHtml(rp, k, p, rObj) {
    const type = paramType(p);
    let h = '<div class="ed-subtarjeta">' + keyHeader(rObj, k) +
      '<label class="ed-campo"><span>' + T("editor.taken_from") + '</span><select data-ed-param-tipo="' + rt(rp) + '">' + selectOptions(type === "otro" ? PARAM_TYPES.concat([{ id: "otro", texto: T("editor.other") }]) : PARAM_TYPES, type) + "</select></label>" +
      '<div class="ed-fila">' + field(T("editor.name_on_the_chip"), rp.concat("texto"), "texto") + field(T("editor.if_there_is_no_value_the_chip"), rp.concat("vacio"), "texto") + field(T("editor.default_value"), rp.concat("defecto"), "texto") + "</div>";
    if (type === "eje") h += '<div class="ed-fila">' + field(T("editor.axis_table_axis"), rp.concat("eje"), "texto", { dl: "ejes", req: 1 }) + field(T("editor.if_the_text_doesnt_say_ask_before"), rp.concat("preguntar"), "check") + "</div>";
    else if (type === "mencion") h += '<div class="ed-fila">' + field(T("editor.mark"), rp.concat("mencion"), "texto", { req: 1 }) + field(T("editor.the_name_counts_without_its_mark"), rp.concat("sin_marca"), "check") + field(T("editor.if_missing_the_last_one_mentioned"), rp.concat("ultimo"), "check") + field(T("editor.can_be_corrected_on_the_chip"), rp.concat("editable"), "check") + "</div>";
    else if (type === "catalogo") h += '<div class="ed-fila">' + field(T("editor.only_tables_from_this_group_starts"), rp.concat("grupo"), "texto") + field(T("editor.choose_the_table_by_topic"), rp.concat("temas"), "check") + field(T("editor.it_has_to_be_chosen_before_rolling"), rp.concat("obligatorio"), "check") + "</div>";
    return h + "</div>";
  }

  function intentHtml(r, x, i, n) {
    let h = '<div class="ed-tarjeta"><div class="ed-clave"><b>' + esc(x.texto || x.id || T("editor.no_name")) + "</b>" + barRow(r.slice(0, -1), i, n) + "</div>" +
      '<div class="ed-fila">' + field(T("editor.id"), r.concat("id"), "texto", { req: 1 }) + field(T("editor.what_it_is_called_on_the_chip"), r.concat("texto"), "texto") + field(T("editor.procedure_it_runs"), r.concat("procedimiento"), "texto", { dl: "procs" }) + field(T("editor.weight_of_each_pattern"), r.concat("peso"), "numero") + "</div>" +
      '<div class="ed-fila">' + field(T("editor.remembers_the_answer_if_the_question"), r.concat("recordar"), "check") + field(T("editor.the_topics_of_the_tables_count_too"), r.concat("temas"), "check") + field(T("editor.roll_again_is_available"), r.concat("repetible"), "checkInv") + field(T("editor.offered_in_the_open_question_when_the"), r.concat("ofrecer_en_abierta"), "check") + "</div>";
    h += "<h4>" + T("editor.patterns_if_the_sentence_fits_this") + "</h4>";
    (x.patrones || []).forEach((p, j) => { h += '<div class="ed-regla">' + cellInput(r.concat("patrones", j), "texto", true) + barRow(r.concat("patrones"), j, x.patrones.length) + "</div>"; });
    h += '<div class="ed-regla ed-asist"><input type="text" placeholder="' + T("editor.words_separated_by_commas_without") + '">' +
      btn("patron-asist", T("editor.starts_with"), ' data-ed-v="empieza" data-ed-r="' + rt(r.concat("patrones")) + '"') + btn("patron-asist", T("editor.contains"), ' data-ed-v="contiene" data-ed-r="' + rt(r.concat("patrones")) + '"') +
      newButton("patron", r.concat("patrones"), T("editor.pattern_written_by_hand")) + "</div>";
    h += "<h4>" + T("editor.what_it_takes_from_the_sentence") + "</h4>";
    for (const [k, p] of Object.entries(x.parametros || {})) h += paramHtml(r.concat("parametros", k), k, p || {}, r.concat("parametros"));
    return h + newButton("parametro", r.concat("parametros"), T("editor.parameter")) + "</div>";
  }

  function interpreterTab() {
    const int = Ed.datos.interprete || {}, ints = int.intenciones || [];
    let h = '<p class="ed-ayuda">' + T("editor.how_the_adventure_table_understands") + "</p>" +
      '<div class="ed-tarjeta"><h4>' + T("editor.try_a_sentence_approximate") + '</h4><input type="text" class="ed-probar" data-ed-probar placeholder="' + T("editor.type_a_sentence_as_you_would_in") + '" value="' + esc(Ed.test || "") + '"><div id="ed-probar-res" class="ed-probar-res"></div></div>' +
      '<div class="ed-fila">' + field(T("editor.default_intent_if_none_matches"), ["interprete", "por_defecto"], "texto", { dl: "intenciones" }) + field(T("editor.axis_with_shortcuts_and_help_next_to"), ["interprete", "fichas"], "texto", { dl: "ejes", ayuda: T("editor.e_g_oraculo_probabilidad") }) + "</div><h3>" + T("editor.intents") + "</h3>";
    ints.forEach((x, i) => { h += intentHtml(["interprete", "intenciones", i], x || {}, i, ints.length); });
    h += newButton("intencion", ["interprete", "intenciones"], T("editor.intent"));
    h += "<h3>" + T("editor.writing_down_suggestions") + '</h3><p class="ed-ayuda">' + T("editor.if_the_sentence_fits_the_pattern_the") + "</p>";
    (int.sugerencias || []).forEach((sg, i) => {
      h += '<div class="ed-fila ed-res">' + field(T("editor.list_2"), ["interprete", "sugerencias", i, "lista"], "texto", { dl: "listas", req: 1 }) + field(T("editor.pattern"), ["interprete", "sugerencias", i, "patron"], "texto", { req: 1 }) + barRow(["interprete", "sugerencias"], i, int.sugerencias.length) + "</div>";
    });
    return h + newButton("sugerencia", ["interprete", "sugerencias"], T("editor.suggestion"));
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
      ? rows.map((f, i) => "<div" + (i === 0 ? ' class="gana"' : "") + ">" + T("editor.point_s", { text: esc(f.x.texto || f.x.id), pts: f.pts }) + (i === 0 ? " · <i>" + T("editor.wins") + "</i>" : "") + "<br><small>" + f.ok.map((p) => "<code>" + esc(p) + "</code>").join(" ") + "</small></div>").join("")
      : T("editor.none_matches_the_default_intent_is", { x: ((Ed.datos.interprete || {}).por_defecto ? " (" + esc(Ed.datos.interprete.por_defecto) + ")" : "") });
  }

  function assistedPattern(mode, text) {
    const words = text.split(",").map((w) => U.normalizeText(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
    if (!words.length) return null;
    return (mode === "empieza" ? "^(" : "\\b(") + words.join("|") + ")\\b";
  }

  function rewordingsTab() {
    let h = '<p class="ed-ayuda">' + T("editor.rules_for_rewriting_what_the_player") + "</p>";
    const rf = Ed.datos.reformulaciones || {};
    for (const k of Object.keys(rf)) {
      const r = ["reformulaciones", k], x = rf[k] || {}, rules = x.reglas || [];
      h += '<div class="ed-tarjeta">' + keyHeader(["reformulaciones"], k) +
        '<div class="ed-fila">' + field(T("editor.mode"), r.concat("modo"), "select", { valores: [{ id: "todas", texto: T("editor.applies_every_rule") }, { id: "primera", texto: T("editor.applies_only_the_first_one_that") }], req: 1 }) +
        field(T("editor.the_first_letter_becomes"), r.concat("inicial"), "select", { valores: [{ id: "minuscula", texto: T("editor.lowercase") }], vacio: T("editor.as_it_is") }) + field(T("editor.if_none_matches_there_is_no_result"), r.concat("requerida"), "check") + "</div>" +
        field(T("editor.note"), r.concat("nota"), "texto") + "<h4>" + T("editor.rules") + "</h4>";
      rules.forEach((g, j) => {
        const rg = r.concat("reglas", j), type = "de" in g ? "de" : "palabra";
        h += '<div class="ed-regla"><select data-ed-regla-tipo="' + rt(rg) + '">' + selectOptions([{ id: "palabra", texto: T("editor.word") }, { id: "de", texto: T("editor.pattern_regex") }], type) + "</select>" +
          cellInput(rg.concat(type), "texto", true) + "<span>→</span>" + cellInput(rg.concat("a"), "texto", true) + barRow(r.concat("reglas"), j, rules.length) + "</div>";
      });
      h += newButton("regla", r.concat("reglas"), T("editor.rule")) + "</div>";
    }
    return h + newButton("reformulacion", ["reformulaciones"], T("editor.set_of_rules"));
  }

  // ---------- Help tab ----------

  function helpTab() {
    const ay = Ed.datos.ayuda || {};
    const g = ay.guia || {}, secs = g.secciones || [], tuts = ay.tutoriales || {}, notices = ay.sugerencias || [];
    let h = '<p class="ed-ayuda">' + T("editor.explanations_for_whoever_uses_this") +
      "</p>";

    h += "<h3>" + T("editor.guide") + "</h3><div class=\"ed-tarjeta\">" + field(T("editor.title_of_the_guide_if_missing_the"), ["ayuda", "guia", "titulo"], "texto") +
      field(T("editor.introduction"), ["ayuda", "guia", "intro"], "area", { filas: 3, ancho: 1 });
    secs.forEach((s, i) => {
      const r = ["ayuda", "guia", "secciones", i];
      h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && s.titulo) || T("editor.untitled")) + "</b>" + barRow(["ayuda", "guia", "secciones"], i, secs.length) + "</div>" +
        field(T("editor.title_of_the_section"), r.concat("titulo"), "texto") + field(T("editor.text"), r.concat("texto"), "area", { filas: 4, ancho: 1 }) +
        field(T("editor.example_sentences_one_per_line_each"), r.concat("ejemplos"), "lineas", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + field(T("editor.tutorial_offered_in_this_section_id"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        field(T("editor.id_of_the_section_so_that_a"), r.concat("id"), "texto") + "</div></div>";
    });
    h += newButton("ayuda-seccion", ["ayuda", "guia", "secciones"], T("editor.section")) + "</div>";

    h += "<h3>" + T("editor.tutorials") + "</h3><p class=\"ed-ayuda\">" + T("editor.each_step_shows_a_card_and_if") +
      "</p>";
    for (const k of Object.keys(tuts)) {
      const t = tuts[k] || {}, r = ["ayuda", "tutoriales", k], steps = Array.isArray(t.pasos) ? t.pasos : [];
      h += '<div class="ed-tarjeta">' + keyHeader(["ayuda", "tutoriales"], k, T("editor.delete_the_tutorial", { k })) +
        '<div class="ed-fila">' + field(T("editor.title"), r.concat("titulo"), "texto") + field(T("editor.offer_it_the_first_time_the_app"), r.concat("ofrecer"), "check") + "</div>" +
        field(T("editor.description_one_line"), r.concat("descripcion"), "texto");
      steps.forEach((p, i) => {
        const rp = r.concat("pasos", i);
        h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + T("editor.step", { x: (i + 1) }) + (p && p.titulo ? ": " + esc(p.titulo) : "") + "</b>" + barRow(r.concat("pasos"), i, steps.length) + "</div>" +
          field(T("editor.title"), rp.concat("titulo"), "texto") + field(T("editor.text"), rp.concat("texto"), "area", { filas: 3, ancho: 1 }) +
          '<div class="ed-fila">' + field(T("editor.where_what_is_highlighted"), rp.concat("donde"), "texto") + field(T("editor.open_window"), rp.concat("abrir"), "texto") + "</div>" +
          field(T("editor.example_sentence_try_button"), rp.concat("ejemplo"), "texto") + "</div>";
      });
      h += newButton("ayuda-paso", r.concat("pasos"), T("editor.step_2")) + "</div>";
    }
    h += newButton("ayuda-tutorial", ["ayuda", "tutoriales"], T("editor.tutorial"));

    h += "<h3>" + T("editor.what_next_tips") + "</h3><p class=\"ed-ayuda\">" + T("editor.they_appear_only_once_unless_you") + "</p>";
    notices.forEach((s, i) => {
      const r = ["ayuda", "sugerencias", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && (s.id || s.texto)) || T("editor.empty")).slice(0, 60) + "</b>" + barRow(["ayuda", "sugerencias"], i, notices.length) + "</div>" +
        '<div class="ed-fila">' + field(T("editor.id_to_remember_that_it_was_already"), r.concat("id"), "texto") + field(T("editor.title_of_the_tip"), r.concat("titulo"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.when_this_procedure_is_used"), r.concat("cuando", "procedimiento"), "texto", { dl: "procs" }) + field(T("editor.or_this_intent"), r.concat("cuando", "intencion"), "texto", { dl: "intenciones" }) + field(T("editor.or_this_event_happens"), r.concat("cuando", "evento"), "texto") + "</div>" +
        field(T("editor.text"), r.concat("texto"), "area", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + field(T("editor.example_sentence_try_button"), r.concat("ejemplo"), "texto") + field(T("editor.tutorial_offered_id"), r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        field(T("editor.section_of_the_guide_offered_id"), r.concat("guia"), "texto") + "</div>" +
        '<div class="ed-fila">' + field(T("editor.only_if_this_list_is_empty_id"), r.concat("lista_vacia"), "texto", { dl: "listas" }) + field(T("editor.show_only_once"), r.concat("una_vez"), "checkInv") + "</div></div>";
    });
    return h + newButton("ayuda-sugerencia", ["ayuda", "sugerencias"], T("editor.tip"));
  }

  // ---------- Advanced tab ----------

  const SECTIONS = [["todo", T("editor.the_whole_pack")], ["ayuda", T("editor.help_guide_tutorials_tips")], ["interprete", T("editor.interpreter_intents_patterns")], ["reformulaciones", T("editor.rewording_rules")], ["estado", T("editor.state")], ["opciones", T("editor.options")], ["tablas", T("editor.tables")], ["procedimientos", T("editor.procedures")], ["textos", T("editor.texts")]];

  function sectionJson() {
    const s = Ed.advanced.seccion;
    const v = s === "todo" ? Ed.datos : Ed.datos[s];
    return v === undefined ? "" : JSON.stringify(v, null, 1);
  }

  function advancedTab() {
    return '<p class="ed-ayuda">' + T("editor.any_part_of_the_pack_as_json") + "</p>" +
      '<div class="ed-barra"><select data-ed-adv>' + selectOptions(SECTIONS.map(([id, text]) => ({ id, texto: text })), Ed.advanced.seccion) + "</select>" + btn("aplicar-json", T("editor.apply")) + "</div>" +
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
    const origin = reg && reg.edited ? T("editor.your_version_of_a_pack_from_the") : reg && reg.origen === "app" ? T("editor.pack_from_the_app") : T("editor.your_own_pack");
    return '<div class="ed-cab"><div><h2>' + esc(Ed.datos.nombre || Ed.datos.id) + ' <small>(' + esc(Ed.datos.id) + " · " + origin + ')</small></h2><span id="ed-estado" class="ed-estado"></span></div><div class="ed-acciones">' +
      btn("guardar", T("editor.save"), ' class="primario"') + btn("descargar", T("editor.download_js"), "", T("editor.downloads_the_pack_as_it_is_now")) +
      (reg && reg.edited ? btn("restaurar", T("editor.restore_original")) : "") + btn("cerrar", T("editor.close")) + "</div></div>";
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
    if (e) { e.textContent = Ed.dirty ? T("editor.unsaved_changes") : T("editor.saved"); e.className = "ed-estado" + (Ed.dirty ? " sucio" : ""); }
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
        ? T("editor.warning_s_from_the_active_packs_with", { nAv: av.length }) + "<ul>" + av.slice(0, 25).map((a) => "<li>" + esc(a) + "</li>").join("") + (av.length > 25 ? "<li>" + T("editor.and_more", { x: (av.length - 25) }) + "</li>" : "") + "</ul>"
        : T("editor.no_warnings_complete_tables_and");
      box.className = "ed-avisos" + (av.length ? " con-avisos" : "");
      const l = $("#ed-listas");
      if (l) l.innerHTML = datalists();
    } catch (e) {
      box.textContent = T("editor.could_not_check_the_pack", { message: e.message });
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
        try { v = JSON.parse(txt); markError(el, null); } catch (e) { markError(el, T("editor.invalid_json", { message: e.message })); return; }
        if (type === "cruzada") {
          if (!U.isObject(v)) { markError(el, T("editor.it_has_to_be_an_object_with")); return; }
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
      if (v === "eleccion" && !o.valores) o.valores = [T("editor.one"), T("editor.two")];
    }
    markDirty();
    if (el.dataset.edRe) render(); else scheduleReview();
  }

  function rename(el) {
    const r = JSON.parse(el.dataset.edRen), old = el.dataset.edK, fresh = el.value.trim();
    const obj = read(r);
    if (!fresh || fresh === old) { el.value = old; return; }
    if (Object.prototype.hasOwnProperty.call(obj, fresh)) { alert(T("editor.there_is_already_an_element_with_the", { newOne: fresh })); el.value = old; return; }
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
    if (axis.valores.some((x, i) => i !== j && valueId(x) === fresh)) { alert(T("editor.there_is_already_a_value_with_the", { newOne: fresh })); el.value = old; return; }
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
      case "valor": { const c = container(r, false); c[freeKey(c, "valor_nuevo")] = { texto: T("editor.new_value"), inicial: 0 }; break; }
      case "lista": { const c = container(r, false); c[freeKey(c, "lista_nueva")] = { texto: T("editor.new_list") }; break; }
      case "campo": { const c = container(r, false); c[freeKey(c, "campo_nuevo")] = { texto: T("editor.new_field"), valores: [T("editor.one"), T("editor.two")] }; break; }
      case "opcion": { const c = container(r, false); c[freeKey(c, "opcion_nueva")] = { texto: T("editor.new_option"), tipo: "si_no", valor: false }; break; }
      case "texto": { const c = container(r, false); c[freeKey(c, "texto.nuevo")] = [""]; break; }
      case "atajo": container(r, true).push({ texto: T("editor.new_shortcut") }); break;
      case "intencion": container(r, true).push({ id: "intencion_nueva", texto: T("editor.new_intent"), procedimiento: "", patrones: [] }); break;
      case "patron": container(r, true).push(""); break;
      case "parametro": { const c = container(r, false); c[freeKey(c, "parametro")] = { texto: T("editor.parameter_2"), resto: true }; break; }
      case "sugerencia": container(r, true).push({ lista: "", patron: "" }); break;
      case "ayuda-seccion": container(r, true).push({ titulo: T("editor.new_section"), texto: "" }); break;
      case "ayuda-tutorial": { const c = container(r, false); c[freeKey(c, "tutorial_nuevo")] = { titulo: T("editor.new_tutorial"), pasos: [{ titulo: T("editor.first_step"), texto: "" }] }; break; }
      case "ayuda-paso": container(r, true).push({ titulo: T("editor.new_step"), texto: "" }); break;
      case "ayuda-sugerencia": container(r, true).push({ id: "aviso_nuevo", cuando: { evento: "inicio" }, texto: "" }); break;
      case "reformulacion": { const c = container(r, false); c[freeKey(c, "reformulacion")] = { modo: "todas", reglas: [] }; break; }
      case "regla": container(r, true).push({ palabra: "", a: "" }); break;
      case "entrada": { const c = container(r, true); const t = read(r.slice(0, -1)); c.push(t && t.dado === "pesos" ? { texto: "", peso: 1 } : { rango: String(nextRange(c)), texto: "" }); break; }
      case "proc": { const c = container(["procedimientos"], false); const k = freeKey(c, "procedimiento_nuevo"); c[k] = { nombre: T("editor.new_procedure"), pasos: [] }; Ed.sel.proc = k; break; }
      case "tabla-simple": { const c = container(["tablas"], false); const k = freeKey(c, "tabla_nueva"); c[k] = { nombre: T("editor.new_table"), tipo: "simple", dado: "d100", entradas: [{ rango: "1-100", texto: "" }] }; Ed.sel.tabla = k; break; }
      case "tabla-cruzada": {
        const c = container(["tablas"], false);
        const k = freeKey(c, "tabla_cruzada");
        const cell = () => ({ entradas: [{ rango: "1-100", texto: "" }] });
        c[k] = { nombre: T("editor.new_crossed_table"), tipo: "cruzada", dado: "d100", ejes: [{ id: "eje", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }], celdas: { a: cell(), b: cell() } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-rangos": {
        const c = container(["tablas"], false), k = freeKey(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.new_crossed_table"), tipo: "cruzada", dado: "d100", ejes: [{ id: "columna", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }],
          resultados: [{ id: "uno", texto: T("editor.result_one"), rangos: { a: "1-50", b: "1-50" } }, { id: "dos", texto: T("editor.result_two"), rangos: { a: "51-100", b: "51-100" } }] };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-numeros": {
        const c = container(["tablas"], false), k = freeKey(c, "tabla_cruzada");
        c[k] = { nombre: T("editor.new_crossed_table"), tipo: "cruzada", dado: "d100",
          ejes: [{ id: "fila", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }, { id: "columna", valores: [{ id: "x", texto: "X" }, { id: "y", texto: "Y" }] }],
          resultados: [{ id: "si", texto: T("editor.yes"), si: "tirada <= celda[0]" }, { id: "no", texto: T("editor.no") }],
          celdas: { a: { x: [50], y: [50] }, b: { x: [50], y: [50] } } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "eje-valor": {
        const c = container(r, true), t = read(r.slice(0, 2));
        if (c.length && c.every((x) => typeof x === "number")) c.push(Math.max(...c) + 1);
        else { let n = c.length + 1; while (c.some((x) => valueId(x) === "v" + n)) n++; c.push({ id: "v" + n, texto: T("editor.new_value") }); }
        completeCells(t);
        break;
      }
      case "resultado": {
        const c = container(r, true), t = read(r.slice(0, -1));
        let n = c.length + 1;
        while (c.some((x) => x.id === "r" + n)) n++;
        c.push(crossTableForm(t) === "rangos" ? { id: "r" + n, texto: T("editor.new_result"), rangos: {} } : { id: "r" + n, texto: T("editor.new_result"), si: "" });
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
        if (confirm(T("editor.go_back_to_the_original_pack_your", { id: Ed.datos.id }))) {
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
    catch (e) { err.hidden = false; err.textContent = T("editor.invalid_json", { message: e.message }); return; }
    const s = Ed.advanced.seccion;
    if (s === "todo") {
      if (!U.isObject(v)) { err.hidden = false; err.textContent = T("editor.the_pack_has_to_be_an_object"); return; }
      if (v.id !== Ed.datos.id) { err.hidden = false; err.textContent = T("editor.the_id_has_to_stay", { id: Ed.datos.id }); return; }
      if (v.formato !== 1) { err.hidden = false; err.textContent = T("editor.the_format_has_to_be_1"); return; }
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
      alert(T("editor.could_not_save", { message: e.message }));
    }
  }

  function tryClose() {
    if (Ed.dirty && !confirm(T("editor.there_are_unsaved_changes_close_anyway"))) return;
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
