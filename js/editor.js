// Editor de paquetes de contenido, dentro de la app. Trabaja sobre una copia del paquete y recién al guardar
// lo escribe en el navegador (ver paquetes.js). Todo lo que edita es el formato de docs/formato-paquetes.md.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utiles, P = N.paquetes;
  const esc = U.escaparHtml;
  const $ = (s) => document.querySelector(s);

  const Ed = {
    datos: null,      // copia que se está editando
    pestana: "general",
    sel: { tabla: null, proc: null, celda: null },
    avanzado: { seccion: "todo" },
    ctx: { activos: [], alGuardar: null },
    comb: null,       // contenido combinado de los paquetes activos con este cambio (para avisos y sugerencias)
    sucio: false,
    temporizador: null,
    probar: "",
  };

  const PESTANAS = [
    ["general", "General"], ["estado", "Estado"], ["opciones", "Opciones"], ["tablas", "Tablas"],
    ["procedimientos", "Procedimientos"], ["textos", "Textos"], ["atajos", "Atajos"], ["interprete", "Intérprete"], ["reformulaciones", "Reformulaciones"], ["ayuda", "Ayuda"], ["avanzado", "Avanzado (JSON)"],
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
      const id = U.esObjeto(v) ? v.id : v, tx = U.esObjeto(v) ? v.texto : v;
      h += '<option value="' + esc(id) + '"' + (String(id) === String(actual) ? " selected" : "") + ">" + esc(tx) + "</option>";
    }
    return h;
  }

  function lineasDe(v) {
    return (Array.isArray(v) ? v : []).map((x) => (U.esObjeto(x) ? x.id + " = " + (x.texto || "") : x)).join("\n");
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
    else if (tipo === "lineas" || tipo === "valores") ctl = "<textarea" + at + ' rows="' + (o.filas || 3) + '" placeholder="' + esc(o.marca || "Uno por línea") + '">' + esc(lineasDe(v)) + "</textarea>";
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
    return '<div class="ed-clave"><label>Id <input type="text" data-ed-ren="' + rt(rObj) + '" data-ed-k="' + esc(k) + '" value="' + esc(k) + '"></label>' +
      btn("borrar", "× Borrar", ' data-ed-r="' + rt(rObj) + '" data-ed-i="' + esc(k) + '" data-ed-c="' + esc(confirmar || "¿Borrar '" + k + "'?") + '"') + "</div>";
  }

  const botonNuevo = (tipo, r, texto) => btn("nuevo", texto, ' data-ed-v="' + tipo + '" data-ed-r="' + rt(r) + '"');

  // Barra de ↑ ↓ × de un elemento de un arreglo.
  function barraFila(r, i, n) {
    const a = ' data-ed-r="' + rt(r) + '" data-ed-i="' + i + '"';
    return '<span class="ed-mover">' + btn("subir", "↑", a + (i === 0 ? " disabled" : ""), "Subir") + btn("bajar", "↓", a + (i === n - 1 ? " disabled" : ""), "Bajar") + btn("borrar", "×", a, "Borrar") + "</span>";
  }

  // ---------- Pestaña General ----------

  function tabGeneral() {
    const reg = P.disponibles.get(Ed.datos.id);
    let h = "";
    if (reg && reg.editado) h += '<p class="ed-nota">Es tu versión de un paquete que viene con la app. El original sigue intacto: con <b>Restaurar original</b> volvés a él.</p>';
    h += '<div class="ed-fila">' + campo("Id (no se cambia)", ["id"], "texto", { solo: 1 }) + campo("Nombre", ["nombre"], "texto", { req: 1 }) + campo("Nombre corto (menú de atajos y panel)", ["nombre_corto"], "texto") + "</div>";
    h += '<div class="ed-fila">' + campo("Versión", ["version"], "texto") + campo("Idioma", ["idioma"], "texto") + campo("Licencia", ["licencia"], "texto") + "</div>";
    h += campo("Fuente (de dónde sale el contenido)", ["fuente"], "texto");
    h += campo("Reemplaza al paquete (id)", ["reemplaza"], "texto", { dl: "paquetes", ayuda: "Lo pone solo una copia: así los paquetes que requieren al original no avisan que falta." });
    h += campo("Requiere (ids de otros paquetes, separados por coma)", ["requiere"], "lista", { ayuda: "Solo avisa si falta alguno; no los activa solo.", dl: "paquetes" });
    h += campo("Apagado en las partidas nuevas", ["apagado_en_partidas_nuevas"], "check", { ayuda: "Una partida nueva arranca sin este paquete (se tilda a mano en Paquetes), salvo que otro paquete lo requiera." });
    h += campo("Activarlo en las partidas existentes", ["activar_en_partidas_existentes"], "check", { ayuda: "Al abrir una partida que no lo tiene, se activa solo, una sola vez (si después lo destildás, no vuelve). Sirve para un paquete nuevo que otros pasaron a usar." });
    h += '<p class="ed-ayuda">Al duplicar o crear un paquete con las mismas tablas que otro, gana el que está más arriba en <b>Paquetes</b>. Si querés reemplazar al original, desactivalo.</p>';
    return h;
  }

  // ---------- Pestaña Estado ----------

  function tabEstado() {
    const est = Ed.datos.estado || {};
    let h = '<h3>Valores</h3><p class="ed-ayuda">Números que la partida recuerda (ej. un nivel de tensión). Los pasos los leen como <code>estado.id</code>.</p>';
    for (const k of Object.keys(est.valores || {})) {
      const r = ["estado", "valores", k];
      h += '<div class="ed-tarjeta">' + cabClave(["estado", "valores"], k) +
        '<div class="ed-fila">' + campo("Texto", r.concat("texto"), "texto") + campo("Inicial", r.concat("inicial"), "numero") + campo("Mínimo", r.concat("min"), "numero") + campo("Máximo", r.concat("max"), "numero") + "</div>" +
        campo("Descripción (al pasar el cursor)", r.concat("descripcion"), "texto") + campo("Empieza plegado en el panel", r.concat("plegado"), "check") +
        campo("Ayuda (botón ?, explicación más larga)", r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) + "</div>";
    }
    h += botonNuevo("valor", ["estado", "valores"], "+ Valor");
    h += '<h3>Listas</h3><p class="ed-ayuda">Cosas que la partida anota (PNJs, hilos, lugares…). Con una marca (<code>@</code>, <code>#</code>) se nombran en el texto libre.</p>';
    for (const k of Object.keys(est.listas || {})) {
      const r = ["estado", "listas", k];
      h += '<div class="ed-tarjeta">' + cabClave(["estado", "listas"], k) +
        '<div class="ed-fila">' + campo("Texto", r.concat("texto"), "texto") + campo("Marca para mencionarla", r.concat("mencion"), "texto", { ayuda: "Ej. @ o #" }) + "</div>" +
        campo("Descripción (al pasar el cursor)", r.concat("descripcion"), "texto") +
        campo("Ayuda (botón ? junto al título de la lista, explicación más larga)", r.concat("ayuda"), "area", { filas: 2, ancho: 1 }) +
        (((est.listas[k] || {}).mapa || {}).texto ? campo("Ayuda del mapa (botón ? dentro del mapa; si falta, se usa la de la lista)", r.concat("mapa", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        (((est.listas[k] || {}).mapa || {}).generador ? campo("Ayuda de «Generar un mapa» (botón ?)", r.concat("mapa", "generador", "ayuda"), "area", { filas: 2, ancho: 1 }) : "") +
        '<div class="ed-fila">' + campo("Registro: título (vacío = sin registro)", r.concat("registro", "texto"), "texto", { ayuda: "Cada elemento guarda líneas con lo que se fue sabiendo." }) +
        campo("Registro: de dónde sale cada dato", r.concat("registro", "origenes"), "valores", { marca: "Uno por línea: «id = Texto»", filas: 2 }) + "</div>" +
        '<div class="ed-fila">' + campo("Mapa de hexágonos: título (vacío = sin mapa)", r.concat("mapa", "texto"), "texto") + campo("Mapa: campo con el código (id)", r.concat("mapa", "campo"), "texto", { ayuda: "Un campo de texto con columna+fila, ej. 1307." }) +
        campo("Mapa: campo que da la intensidad (id)", r.concat("mapa", "color_por"), "texto") + "</div>";
      const campos = (est.listas[k] || {}).campos || {};
      h += '<h4>Campos de cada elemento</h4>' +
        campo("Orden de los campos (JSON: lista de ids)", r.concat("orden"), "json", { ayuda: 'Ej. ["tipo","codigo","dentro"]. Los que no figuran van al final.' }) +
        campo("Campos que dependen de otro (JSON)", r.concat("mostrar"), "json", { ayuda: 'Ej. {"dentro": {"campo": "tipo", "valores": ["locacion"]}}. Con una lista de condiciones, tienen que cumplirse todas.' }) +
        campo("Deducir un campo vacío desde otro (JSON)", r.concat("inferir"), "json", { ayuda: 'Ej. {"tipo": [{"campo": "dentro", "valor": "locacion"}]}. Sirve para elementos viejos que no tienen el campo.' });
      for (const ck of Object.keys(campos)) {
        const rc = r.concat("campos", ck);
        h += '<div class="ed-subtarjeta">' + cabClave(r.concat("campos"), ck) +
          '<div class="ed-fila">' + campo("Texto", rc.concat("texto"), "texto") + campo("Valor por defecto (id)", rc.concat("defecto"), "texto") + "</div>" +
          '<div class="ed-fila">' + campo("Clase de campo", rc.concat("tipo"), "select", { valores: [{ id: "texto", texto: "Texto corto" }, { id: "lista", texto: "Elegir un elemento de una lista" }, { id: "varios", texto: "Tildar varios elementos de una o más listas" }, { id: "relaciones", texto: "Un nivel con cada elemento de una o más listas (relaciones; niveles en Avanzado)" }, { id: "barra", texto: "Barra de avance (un número de 0 al máximo)" }], vacio: "Elegir de valores fijos (abajo)" }) +
          campo("Lista a la que apunta", rc.concat("lista"), "texto", { dl: "listas", ayuda: "Solo para «elegir un elemento»; puede ser la misma lista (ej. «dentro de»)." }) +
          campo("Mostrar antes del nombre", rc.concat("antes_del_nombre"), "check") + "</div>" +
          campo("Listas de las que se tilda (JSON, solo «tildar varios»)", rc.concat("listas"), "json", { ayuda: 'Ej. ["pnjs","pjs"]. Se guarda una lista de ids.' }) +
          '<div class="ed-fila">' + campo("Máximo (solo «barra»)", rc.concat("max"), "numero") + campo("Máximo desde otro campo (solo «barra»)", rc.concat("max_campo"), "texto", { ayuda: "Id de otro campo del elemento con el máximo (ej. «largo»)." }) +
          campo("Al llenarse (procedimiento, solo «barra»)", rc.concat("al_llenarse"), "texto", { dl: "procs" }) + "</div>" +
          campo("Valores posibles", rc.concat("valores"), "valores", { marca: "Uno por línea: «id = Texto» o solo el texto", ayuda: "Si hay valores, el campo se elige de una lista." }) + "</div>";
      }
      h += botonNuevo("campo", r.concat("campos"), "+ Campo") + "</div>";
    }
    h += botonNuevo("lista", ["estado", "listas"], "+ Lista");
    return h;
  }

  // ---------- Pestaña Opciones ----------

  const TIPOS_OPCION = [["si_no", "Sí / no"], ["numero", "Número"], ["texto", "Texto"], ["procedimiento", "Procedimiento"], ["tabla", "Tabla"], ["eleccion", "Elegir de una lista"], ["pesos", "Pesos de una tabla"]].map(([id, texto]) => ({ id, texto }));

  function tabOpciones() {
    let h = '<p class="ed-ayuda">Variantes que el jugador cambia por partida en <b>Opciones</b>, sin tocar nada más. Los pasos las leen como <code>opciones.id</code>.</p>';
    const ops = Ed.datos.opciones || {};
    for (const k of Object.keys(ops)) {
      const r = ["opciones", k], o = ops[k] || {};
      h += '<div class="ed-tarjeta">' + cabClave(["opciones"], k) +
        '<div class="ed-fila">' + campo("Texto", r.concat("texto"), "texto") + campo("Tipo", r.concat("tipo"), "select", { valores: TIPOS_OPCION, re: 1 }) + "</div>";
      if (o.tipo === "si_no") h += campo("Valor por defecto", r.concat("valor"), "check", { falso: 1 });
      else if (o.tipo === "numero") h += campo("Valor por defecto", r.concat("valor"), "numero");
      else if (o.tipo === "procedimiento") h += campo("Valor por defecto (id del procedimiento)", r.concat("valor"), "texto", { dl: "procs" });
      else if (o.tipo === "tabla") h += campo("Valor por defecto (id de la tabla)", r.concat("valor"), "texto", { dl: "tablas" });
      else if (o.tipo === "eleccion") h += campo("Valores posibles", r.concat("valores"), "valores", { marca: "Uno por línea: «id = Texto» o solo el texto" }) + campo("Valor por defecto", r.concat("valor"), "texto");
      else if (o.tipo === "pesos") h += campo("Tabla por pesos", r.concat("tabla"), "texto", { dl: "tablas" }) + campo("Pesos por defecto (JSON: id de entrada → número)", r.concat("valor"), "json");
      else h += campo("Valor por defecto", r.concat("valor"), "texto");
      h += campo("Nota", r.concat("nota"), "texto") + "</div>";
    }
    return h + botonNuevo("opcion", ["opciones"], "+ Opción");
  }

  // ---------- Pasos (procedimientos y «luego» de las tablas) ----------

  const ORDEN_PASOS = ["tirar", "dado", "si", "repetir", "elegir", "buscar", "fijar", "agregar", "sugerir", "sugerir_nota", "llamar", "reformular", "preguntar", "decir", "escena", "contexto", "ayuda_evento", "devolver"];
  // [clave, etiqueta, tipo, opciones]. `req`: la clave no se borra aunque quede vacía.
  const PASOS = {
    tirar: { texto: "Tirar en una tabla", campos: [["tirar", "Tabla", "texto", { dl: "tablas", req: 1 }], ["guardar", "Guardar como", "texto"], ["ejes", "Ejes de una tabla cruzada (JSON: eje → expresión)", "json"], ["quedarse", "Tirar dos veces y quedarse con… («menor» o «mayor»)", "texto"], ["repetir_si", "Volver a tirar si… (expresión)", "texto"], ["motivo", "Por qué se vuelve a tirar (texto)", "texto"], ["conservar_al_repetir", "«Tirar de nuevo» mantiene lo que salió si… (expresión)", "texto"], ["boton_repetir", "Texto del botón cuando se mantiene (en vez de «Tirar de nuevo»)", "texto"], ["ayuda_repetir", "Qué dice ese botón al pasar el cursor", "texto"], ["silencioso", "No mostrar la línea de la tirada", "check"]] },
    dado: { texto: "Tirar un dado suelto", campos: [["dado", "Dado (ej. 1d10 o 1d7+2d4+3)", "texto", { req: 1 }], ["detalle", "Mostrar cada dado en la línea", "check"], ["texto", "Etiqueta de la línea", "texto"], ["guardar", "Guardar como", "texto"], ["repetir_si", "Volver a tirar si… (expresión)", "texto"], ["motivo", "Por qué se vuelve a tirar (texto)", "texto"], ["silencioso", "No mostrar la línea de la tirada", "check"]] },
    si: { texto: "Si… entonces… si no…", campos: [["si", "Condición (expresión)", "texto", { req: 1 }], ["entonces", "Entonces", "pasos"], ["sino", "Si no", "pasos"]] },
    repetir: { texto: "Repetir pasos", campos: [["repetir", "Cuántas veces (expresión, máximo 50)", "texto", { req: 1 }], ["variable", "Nombre de la vuelta (por defecto «vuelta»)", "texto"], ["pasos", "Pasos", "pasos"]] },
    elegir: { texto: "Elegir al azar de una lista", campos: [["elegir", "Lista", "texto", { dl: "listas", req: 1 }], ["guardar", "Guardar como", "texto"], ["si_vacia", "Si la lista está vacía", "pasos"]] },
    buscar: { texto: "Buscar por nombre en una lista", campos: [["buscar", "Lista", "texto", { dl: "listas", req: 1 }], ["nombre", "Nombre a buscar", "texto"], ["guardar", "Guardar como", "texto"]] },
    fijar: { texto: "Cambiar un valor", campos: [["fijar", "Qué (ej. estado.tension)", "texto", { dl: "fijables", req: 1 }], ["valor", "Nuevo valor (expresión)", "texto"], ["silencioso", "No mostrar la línea del cambio", "check"]] },
    agregar: { texto: "Agregar a una lista", campos: [["agregar", "Lista", "texto", { dl: "listas", req: 1 }], ["nombre", "Nombre", "texto"], ["notas", "Notas", "texto"]] },
    sugerir: { texto: "Sugerir anotar en una lista", campos: [["sugerir", "Lista", "texto", { dl: "listas", req: 1 }], ["nombre", "Nombre", "texto"], ["notas", "Notas", "texto"], ["campos", "Campos (JSON: campo → expresión)", "json"], ["sobre", "Sobre (expresión: un elemento que ya existe, para completarlo en vez de crear otro)", "texto"], ["vaciar", "Con «sobre»: campos que quedan en blanco (separados por comas)", "texto"], ["pregunta", "Pregunta (en lugar de «¿Anotar en …?» / «¿Completar …?»)", "texto"], ["aviso", "Aclaración al lado de «Anotar»", "texto"]] },
    sugerir_nota: { texto: "Sugerir una nota en algo que ya existe", campos: [["sugerir_nota", "Lista", "texto", { dl: "listas", req: 1 }], ["nombre", "Nombre del elemento", "texto", { req: 1 }], ["texto", "Texto de la nota (el jugador lo puede cambiar)", "texto"], ["acciones", "Otros botones además de «Anotar» (JSON: [{ texto, procedimiento, entrada, si }])", "json"]] },
    llamar: { texto: "Llamar a otro procedimiento", campos: [["llamar", "Procedimiento", "texto", { dl: "procs", req: 1 }], ["con", "Le paso (JSON: variable → expresión)", "json"], ["guardar", "Guardar como", "texto"]] },
    reformular: { texto: "Reformular un texto", campos: [["reformular", "Texto (expresión)", "texto", { req: 1 }], ["reglas", "Reglas (ids, separados por coma)", "lista"], ["guardar", "Guardar como", "texto"]] },
    preguntar: { texto: "Preguntarle al jugador", campos: [["preguntar", "Pregunta", "texto", { req: 1 }], ["opciones", "Opciones (JSON: [{ \"id\": \"si\", \"texto\": \"Sí\" }])", "json"], ["libre", "Respuesta libre (texto)", "check"], ["guardar", "Guardar como", "texto"]] },
    decir: { texto: "Decir (agregar una línea)", campos: [["decir", "Clave de texto (pestaña Textos)", "texto", { dl: "textos", req: 1 }], ["tipo", "Tipo de línea", "select", { valores: ["mecanico", "narrado"], vacio: "(normal)" }]] },
    escena: { texto: "Abrir o cerrar una escena", campos: [["escena", "Acción", "select", { valores: ["abrir", "cerrar"], req: 1 }], ["tipo", "Tipo de escena", "texto"], ["expectativa", "Expectativa", "texto"]] },
    contexto: { texto: "Ofrecer una nota de contexto", campos: [["contexto", "Título de la nota", "texto", { req: 1 }], ["borrador", "Texto inicial (un texto con {expresiones})", "texto"], ["avisar", "Clave de texto para avisar que se guardó (pestaña Textos)", "texto", { dl: "textos" }]] },
    ayuda_evento: { texto: "Mostrar un aviso de ayuda", campos: [["ayuda_evento", "Nombre del evento (el aviso lo pide con «cuando → evento»)", "texto", { req: 1 }]] },
    devolver: { texto: "Devolver un valor", campos: [["devolver", "Valor", "devolver"]] },
  };
  const NUEVO_PASO = {
    tirar: { tirar: "" }, dado: { dado: "1d6" }, si: { si: "", entonces: [] }, repetir: { repetir: "2", pasos: [] }, elegir: { elegir: "" },
    buscar: { buscar: "", nombre: "" }, fijar: { fijar: "", valor: "" }, agregar: { agregar: "", nombre: "" }, sugerir: { sugerir: "", nombre: "" }, sugerir_nota: { sugerir_nota: "", nombre: "" },
    llamar: { llamar: "" }, reformular: { reformular: "", reglas: [] }, preguntar: { preguntar: "", libre: true }, decir: { decir: "" }, escena: { escena: "abrir" }, contexto: { contexto: "", borrador: "" }, ayuda_evento: { ayuda_evento: "" }, devolver: { devolver: "" },
  };

  const tipoPaso = (p) => (U.esObjeto(p) ? ORDEN_PASOS.find((k) => k in p) || null : null);

  function htmlPasos(r) {
    const pasos = leer(r);
    const lista = Array.isArray(pasos) ? pasos : [];
    let h = '<div class="ed-pasos">';
    lista.forEach((p, i) => { h += htmlPaso(r.concat(i), p, r, i, lista.length); });
    h += '<div class="ed-nuevo-paso"><select data-ed-nuevo-paso>' + opcionesSel(ORDEN_PASOS.map((k) => ({ id: k, texto: PASOS[k].texto })), "tirar") + "</select>" +
      btn("paso", "+ Agregar paso", ' data-ed-r="' + rt(r) + '"') + "</div></div>";
    return h;
  }

  function htmlPaso(rp, p, rLista, i, n) {
    const k = tipoPaso(p);
    let h = '<div class="ed-paso"><div class="ed-paso-cab"><span class="ed-n">' + (i + 1) + "</span>";
    if (k) h += '<select data-ed-paso-tipo="' + rt(rp) + '">' + opcionesSel(ORDEN_PASOS.map((x) => ({ id: x, texto: PASOS[x].texto })), k) + "</select>";
    else h += "<b>Paso no reconocido</b>";
    h += barraFila(rLista, i, n) + "</div>";
    if (!k) return h + campo("Paso (JSON)", rp, "json", { filas: 4, ancho: 1 }) + "</div>";
    h += '<div class="ed-paso-cuerpo">';
    for (const [clave, etiqueta, tipo, o] of PASOS[k].campos) {
      const r = rp.concat(clave);
      if (tipo === "pasos") h += '<div class="ed-anidado"><div class="ed-titulo-anidado">' + esc(etiqueta) + "</div>" + htmlPasos(r) + "</div>";
      else if (tipo === "devolver") {
        const v = p.devolver;
        h += U.esObjeto(v)
          ? campo("Valores con nombre (JSON: nombre → expresión)", r, "json", { filas: 3, ancho: 1 }) + btn("devolver-uno", "Devolver un solo valor")
          : campo(etiqueta + " (expresión)", r, "texto", { req: 1 }) + btn("devolver-varios", "Devolver varios valores con nombre");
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
      btn("nuevo", "+ Procedimiento", ' data-ed-v="proc" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.proc) return h + '<p class="vacio">Este paquete no tiene procedimientos.</p>';
    const r = ["procedimientos", Ed.sel.proc];
    h += '<div class="ed-tarjeta">' + cabClave(["procedimientos"], Ed.sel.proc, "¿Borrar el procedimiento '" + Ed.sel.proc + "'?") +
      '<div class="ed-fila">' + campo("Nombre (para pedirlo por nombre)", r.concat("nombre"), "texto") + campo("Sinónimos (separados por coma)", r.concat("sinonimos"), "lista") + "</div>" +
      "<h4>Pasos</h4>" + htmlPasos(r.concat("pasos")) + "</div>";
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
        const rg = U.leerRango(rango);
        out.push({ rango, texto: m[2] });
        if (rg) sig = rg[1] + 1;
      } else { out.push({ rango: String(sig), texto: linea.trim() }); sig++; }
    }
    return out;
  }

  function siguienteRango(entradas) {
    let max = 0;
    for (const e of entradas) { const rg = U.leerRango(e.rango); if (rg && rg[1] > max) max = rg[1]; }
    return max + 1;
  }

  function tabTablas() {
    const tablas = Ed.datos.tablas || {};
    const claves = Object.keys(tablas);
    if (!claves.includes(Ed.sel.tabla)) Ed.sel.tabla = claves[0] || null;
    let h = '<div class="ed-barra"><select data-ed-sel="tabla">' + opcionesSel(claves.map((k) => ({ id: k, texto: ((tablas[k] || {}).nombre || k) + " · " + k })), Ed.sel.tabla) + "</select>" +
      btn("nuevo", "+ Tabla simple", ' data-ed-v="tabla-simple" data-ed-r="[]"') + btn("nuevo", "+ Cruzada (cada celda una tabla)", ' data-ed-v="tabla-cruzada" data-ed-r="[]"') + btn("nuevo", "+ Cruzada (rango por columna)", ' data-ed-v="tabla-cruzada-rangos" data-ed-r="[]"') + btn("nuevo", "+ Cruzada (números)", ' data-ed-v="tabla-cruzada-numeros" data-ed-r="[]"') + "</div>";
    if (!Ed.sel.tabla) return h + '<p class="vacio">Este paquete no tiene tablas.</p>';
    const k = Ed.sel.tabla, t = tablas[k], r = ["tablas", k];
    h += '<div class="ed-tarjeta">' + cabClave(["tablas"], k, "¿Borrar la tabla '" + k + "'?") +
      '<p class="ed-ayuda">Al cambiar un id, revisá los avisos de abajo: los pasos que usan la tabla por su id quedan apuntando al nombre viejo.</p>' +
      '<div class="ed-fila">' + campo("Nombre", r.concat("nombre"), "texto") + campo("Dado", r.concat("dado"), "texto", { req: 1, dl: "dados", re: 1, ayuda: "d100, 2d6, pesos…" }) + campo("Grupo", r.concat("grupo"), "texto") + "</div>" +
      '<div class="ed-fila">' + campo("Sinónimos (separados por coma)", r.concat("sinonimos"), "lista") + campo("Detalle de la tirada (plantilla)", r.concat("detalle"), "texto") + campo("Procedimiento al pedirla por nombre", r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
      '<div class="ed-fila">' + campo("Nota", r.concat("nota"), "texto") +
      campo("Tipo para interpretar con IA", r.concat("tipo_interpretacion"), "select", { valores: N.paquetes.TIPOS_INTERPRETACION, vacio: "(sin tipo)", ayuda: "Opcional: de qué habla lo que sale." }) + "</div>" +
      campo("Temas (expresiones regulares, una por línea)", r.concat("temas"), "lineas", { filas: 2, ayuda: "Sobre el texto en minúscula y sin tildes. Sirven para elegir esta tabla según la pregunta." }) +
      campo("Pistas (palabras, separadas por coma)", r.concat("pistas"), "lista", { ayuda: "Sin tildes. Si la pregunta tiene una palabra que empieza así, esta tabla se sugiere cuando The Adventure Table no sabe cómo responder (no se tira sola)." });
    if (t.dado === "pesos") h += campo("Opción que reemplaza los pesos (id)", r.concat("pesos_opcion"), "texto", { dl: "opciones" });
    h += "</div>";
    h += t.tipo === "cruzada" ? tablaCruzada(r, t) : tablaSimple(r, t);
    return h;
  }

  // ---------- Tablas cruzadas ----------

  const idValor = (v) => String(U.esObjeto(v) ? v.id : v);
  const txtValor = (v) => (U.esObjeto(v) ? v.texto || v.id : String(v));

  // «numeros»: cada celda trae números y los resultados tienen condición (un oráculo);
  // «rangos»: cada resultado dice su rango en cada columna (rangos por columna); «tablas»: cada celda es una tabla simple.
  function formaCruzada(t) {
    if ((t.resultados || []).some((x) => x.rangos)) return "rangos";
    const hayLista = (o, n) => Array.isArray(o) || (n < 2 && U.esObjeto(o) && !o.lista && !o.entradas && Object.values(o).some((x) => hayLista(x, n + 1)));
    return t.celdas && hayLista(t.celdas, 0) ? "numeros" : "tablas";
  }

  // Crea las celdas que falten cuando cada celda es una tabla.
  function completarCeldas(t) {
    if (formaCruzada(t) !== "tablas" || !(t.ejes || []).length) return;
    const max = (U.extremosDado(t.dado) || [1, 100])[1];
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
    let h = '<h4>Ejes: lo que elige la celda</h4><p class="ed-ayuda">Cada eje tiene sus valores (por ejemplo probabilidades o relaciones). Cambiar el id de un valor actualiza las celdas.</p>';
    (t.ejes || []).forEach((e, i) => {
      const re = r.concat("ejes", i), vs = e.valores || [];
      h += '<div class="ed-subtarjeta"><div class="ed-fila">' + campo("Id del eje", re.concat("id"), "texto", { req: 1 }) + campo("Texto", re.concat("texto"), "texto") +
        campo("De dónde sale (expresión)", re.concat("de"), "texto", { ayuda: "Ej. estado.tension" }) + campo("Valor por defecto (id)", re.concat("defecto"), "texto") + "</div>";
      vs.forEach((v, j) => {
        const rv = re.concat("valores", j);
        h += '<div class="ed-valor"><label class="ed-campo"><span>Id</span><input type="text" data-ed-renv="' + esc(JSON.stringify({ t: k, e: i, j })) + '" value="' + esc(idValor(v)) + '"></label>' +
          (U.esObjeto(v) ? campo("Texto", rv.concat("texto"), "texto") + campo("Atajo escrito", rv.concat("atajo"), "lista") + campo("Sinónimos", rv.concat("sinonimos"), "lista") : '<span class="ed-ayuda">número</span>') +
          barraFila(re.concat("valores"), j, vs.length) + "</div>";
      });
      h += botonNuevo("eje-valor", re.concat("valores"), "+ Valor") + "</div>";
    });
    return h;
  }

  // Nota, «volver a tirar» y pasos de un resultado.
  function masResultado(rr, titulo) {
    return '<details class="ed-mas"><summary>' + esc(titulo) + " · más (id, nota, volver a tirar, pasos)</summary>" +
      '<div class="ed-fila">' + campo("Id", rr.concat("id"), "texto") + campo("Nota", rr.concat("nota"), "texto") + campo("Volver a tirar si… (expresión)", rr.concat("relanzar_si"), "texto") + "</div>" +
      '<div class="ed-anidado"><div class="ed-titulo-anidado">Pasos que se hacen si sale este resultado (luego)</div>' + htmlPasos(rr.concat("luego")) + "</div></details>";
  }

  function gridRangos(r, t) {
    const vs = t.ejes[0].valores || [], res = t.resultados || [];
    let h = '<p class="ed-ayuda">Una fila por resultado; en cada columna, su rango de dado (<code>1-20</code>, <code>33</code>) o vacío si no existe en esa columna.</p><table class="tabla ed-grid"><thead><tr><th>Resultado</th>' +
      vs.map((v) => "<th>" + esc(txtValor(v)) + "</th>").join("") + "<th></th></tr></thead><tbody>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += "<tr><td>" + celdaInput(rr.concat("texto"), "texto", true) + "</td>" + vs.map((v) => "<td>" + celdaInput(rr.concat("rangos", idValor(v)), "texto") + "</td>").join("") + "<td>" + barraFila(r.concat("resultados"), i, res.length) + "</td></tr>";
    });
    h += "</tbody></table>" + botonNuevo("resultado", r.concat("resultados"), "+ Resultado");
    return h + res.map((x, i) => masResultado(r.concat("resultados", i), x.texto || "Resultado " + (i + 1))).join("");
  }

  function gridNumeros(r, t) {
    const [a, b] = t.ejes, res = t.resultados || [];
    const cols = b ? b.valores || [] : [null];
    let h = '<p class="ed-ayuda">En cada celda, los números del libro separados por coma, en el orden que usan las condiciones: <code>celda[0]</code>, <code>celda[1]</code>… (ej. «sí excepcional, % de sí, no excepcional»).</p>' +
      '<table class="tabla ed-grid"><thead><tr><th>' + esc(a.texto || a.id) + (b ? " \\ " + esc(b.texto || b.id) : "") + "</th>" + cols.map((v) => "<th>" + (v ? esc(txtValor(v)) : "celda") + "</th>").join("") + "</tr></thead><tbody>";
    for (const va of a.valores || []) {
      h += "<tr><th>" + esc(txtValor(va)) + "</th>" + cols.map((vb) => "<td>" + celdaInput(r.concat("celdas", idValor(va), vb ? [idValor(vb)] : []), "nums") + "</td>").join("") + "</tr>";
    }
    h += "</tbody></table>";
    if (t.ejes.length > 2) h += '<p class="ed-nota">Con más de dos ejes, las celdas se editan en «Ver o editar como JSON».</p>';
    h += "<h4>Resultados</h4><p class=\"ed-ayuda\">Gana el primero cuya condición se cumple (usá <code>tirada</code> y <code>celda[n]</code>). El último, sin condición, es el «si no».</p>";
    res.forEach((x, i) => {
      const rr = r.concat("resultados", i);
      h += '<div class="ed-fila ed-res">' + campo("Texto", rr.concat("texto"), "texto", { req: 1 }) + campo("Condición «si» (expresión)", rr.concat("si"), "texto", { ayuda: "Ej. tirada <= celda[1]" }) + barraFila(r.concat("resultados"), i, res.length) + "</div>" + masResultado(rr, x.texto || "Resultado " + (i + 1));
    });
    return h + botonNuevo("resultado", r.concat("resultados"), "+ Resultado");
  }

  function celdasTablas(r, t) {
    const ejes = t.ejes;
    const ok = Array.isArray(Ed.sel.celda) && Ed.sel.celda.length === ejes.length && Ed.sel.celda.every((id, n) => (ejes[n].valores || []).some((v) => idValor(v) === id));
    if (!ok) Ed.sel.celda = ejes.map((e) => ((e.valores || []).length ? idValor(e.valores[0]) : ""));
    let h = '<p class="ed-ayuda">Elegí una celda y editá su tabla: cada combinación de valores tiene la suya.</p><div class="ed-barra">' +
      ejes.map((e, n) => "<label>" + esc(e.texto || e.id) + ' <select data-ed-celda="' + n + '">' + opcionesSel((e.valores || []).map((v) => ({ id: idValor(v), texto: txtValor(v) })), Ed.sel.celda[n]) + "</select></label>").join("") + "</div>";
    const rc = r.concat("celdas", Ed.sel.celda);
    const c = leer(rc);
    return h + (c && (c.lista || c.entradas) ? tablaSimple(rc, c) : '<p class="vacio">Esta celda todavía no tiene tabla.</p>' + btn("celda-crear", "Crear la tabla de esta celda", ' data-ed-r="' + rt(rc) + '"'));
  }

  function tablaCruzada(r, t) {
    const forma = formaCruzada(t);
    const titulos = { tablas: "Cada celda es una tabla", rangos: "Rango de cada resultado por columna", numeros: "Celdas con números y resultados con condición" };
    let h = '<div class="ed-tarjeta">' + htmlEjes(r, t) + "</div>";
    h += '<div class="ed-tarjeta"><h4>' + titulos[forma] + "</h4>";
    if (!(t.ejes || []).length) h += '<p class="ed-nota">La tabla no tiene ejes: usá «Ver o editar como JSON».</p>';
    else if (forma === "rangos") h += t.ejes.length === 1 ? gridRangos(r, t) : '<p class="ed-nota">Esta forma usa un solo eje: usá «Ver o editar como JSON».</p>';
    else if (forma === "numeros") h += gridNumeros(r, t);
    else h += celdasTablas(r, t);
    h += "</div>";
    return h + '<details class="ed-mas"><summary>Ver o editar como JSON (ejes, resultados y celdas)</summary>' + campo("Ejes, resultados y celdas", r.concat("_cruzada"), "cruzada", { ancho: 1 }) + "</details>";
  }

  function tablaSimple(r, t) {
    const porPesos = t.dado === "pesos";
    let h = '<div class="ed-tarjeta"><h4>Entradas</h4>';
    if (Array.isArray(t.lista)) {
      h += campo("Lista (una por línea; la primera es la tirada 1)", r.concat("lista"), "lineas", { filas: Math.min(24, Math.max(6, t.lista.length + 1)), ancho: 1 }) +
        btn("lista-a-entradas", "Pasar a entradas con rango, notas y pasos", ' data-ed-r="' + rt(r) + '"');
    } else {
      const es = Array.isArray(t.entradas) ? t.entradas : [];
      h += '<div class="ed-entradas">';
      es.forEach((e, i) => {
        const re = r.concat("entradas", i);
        h += '<div class="ed-entrada"><div class="ed-entrada-fila">' +
          (porPesos ? campo("Peso", re.concat("peso"), "numero") : campo("Rango", re.concat("rango"), "texto", { req: 1 })) +
          campo("Texto", re.concat("texto"), "texto", { req: 1, ancho: 1 }) + barraFila(r.concat("entradas"), i, es.length) + "</div>" +
          '<details class="ed-mas"><summary>más (id, nota, volver a tirar, pasos…)</summary><div class="ed-fila">' +
          campo("Id", re.concat("id"), "texto") + campo("Nota", re.concat("nota"), "texto") + campo("Volver a tirar si… (expresión)", re.concat("relanzar_si"), "texto") + "</div>" +
          campo("Datos extra (JSON)", re.concat("datos"), "json", { filas: 2 }) +
          '<div class="ed-anidado"><div class="ed-titulo-anidado">Pasos que se hacen si sale esta entrada (luego)</div>' + htmlPasos(re.concat("luego")) + "</div></details></div>";
      });
      h += "</div>" + botonNuevo("entrada", r.concat("entradas"), "+ Entrada");
    }
    h += '<details class="ed-mas"><summary>Pegar muchas filas</summary><p class="ed-ayuda">' + (porPesos ? "Una entrada por línea (peso 1)." : "Una por línea: <code>1-6 | Texto</code> (también con tabulación o <code>:</code>). Las líneas sin número se numeran a continuación de la anterior.") + "</p>" +
      '<textarea id="ed-pegar" rows="8" spellcheck="false"></textarea>' +
      btn("pegar", "Reemplazar las entradas", ' data-ed-v="reemplazar" data-ed-r="' + rt(r) + '"') + btn("pegar", "Agregar al final", ' data-ed-v="agregar" data-ed-r="' + rt(r) + '"') + "</details></div>";
    return h;
  }

  // ---------- Pestaña Textos ----------

  function tabTextos() {
    let h = '<p class="ed-ayuda">Frases con variantes: se elige una al azar. Con <code>{expresión}</code> se insertan valores y con <code>{&gt;otra.clave}</code> se expande otro texto.</p>';
    const textos = Ed.datos.textos || {};
    for (const k of Object.keys(textos)) {
      const v = textos[k];
      if (!Array.isArray(v)) textos[k] = [v === undefined || v === null ? "" : String(v)];
      h += '<div class="ed-tarjeta">' + cabClave(["textos"], k) + campo("Variantes (una por línea)", ["textos", k], "lineas", { filas: Math.max(2, textos[k].length + 1), ancho: 1 }) + "</div>";
    }
    return h + botonNuevo("texto", ["textos"], "+ Texto");
  }

  // ---------- Pestaña Atajos ----------

  function tabAtajos() {
    const lista = (Ed.datos.interprete || {}).atajos || [];
    let h = '<p class="ed-ayuda">Botones de un clic de un menú de este paquete. Cada atajo corre una intención del intérprete o un procedimiento.</p>';
    lista.forEach((a, i) => {
      const r = ["interprete", "atajos", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((a && a.texto) || "(sin texto)") + "</b>" + barraFila(["interprete", "atajos"], i, lista.length) + "</div>" +
        '<div class="ed-fila">' + campo("Texto del botón", r.concat("texto"), "texto") + campo("Grupo (subtítulo en el menú)", r.concat("grupo"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo("Intención del intérprete", r.concat("intencion"), "texto", { dl: "intenciones" }) + campo("…o procedimiento directo", r.concat("procedimiento"), "texto", { dl: "procs" }) + "</div>" +
        campo("Descripción (al pasar el cursor)", r.concat("descripcion"), "texto") +
        '<div class="ed-fila">' + campo("Solo tablas del grupo", r.concat("solo_grupo"), "texto") + campo("Fijado en la barra de entrada", r.concat("destacado"), "check") + "</div>" +
        campo("Parámetros (JSON)", r.concat("parametros"), "json", { filas: 2 }) + "</div>";
    });
    return h + botonNuevo("atajo", ["interprete", "atajos"], "+ Atajo");
  }


  // ---------- Pestañas Intérprete y Reformulaciones ----------

  const TIPOS_PARAM = [
    { id: "eje", texto: "Un valor de un eje (ej. la probabilidad), buscado en el texto" },
    { id: "resto", texto: "El resto del texto, después de lo que coincidió" },
    { id: "mencion", texto: "Un nombre de una lista (@Nombre, #lugar, !hilo)" },
    { id: "catalogo", texto: "Una tabla o procedimiento nombrado en el texto" },
  ];

  const tipoParam = (p) => ("eje" in p ? "eje" : p.resto ? "resto" : p.mencion ? "mencion" : p.catalogo ? "catalogo" : "otro");

  function htmlParametro(rp, k, p, rObj) {
    const tipo = tipoParam(p);
    let h = '<div class="ed-subtarjeta">' + cabClave(rObj, k) +
      '<label class="ed-campo"><span>Se toma de…</span><select data-ed-param-tipo="' + rt(rp) + '">' + opcionesSel(tipo === "otro" ? TIPOS_PARAM.concat([{ id: "otro", texto: "(otro)" }]) : TIPOS_PARAM, tipo) + "</select></label>" +
      '<div class="ed-fila">' + campo("Nombre en la etiqueta", rp.concat("texto"), "texto") + campo("Si no hay valor, la etiqueta dice", rp.concat("vacio"), "texto") + campo("Valor por defecto", rp.concat("defecto"), "texto") + "</div>";
    if (tipo === "eje") h += '<div class="ed-fila">' + campo("Eje (tabla.eje)", rp.concat("eje"), "texto", { dl: "ejes", req: 1 }) + campo("Si el texto no lo dice, preguntar antes de tirar", rp.concat("preguntar"), "check") + "</div>";
    else if (tipo === "mencion") h += '<div class="ed-fila">' + campo("Marca", rp.concat("mencion"), "texto", { req: 1 }) + campo("Vale el nombre sin la marca", rp.concat("sin_marca"), "check") + campo("Si falta, el último mencionado", rp.concat("ultimo"), "check") + campo("Se puede corregir en la etiqueta", rp.concat("editable"), "check") + "</div>";
    else if (tipo === "catalogo") h += '<div class="ed-fila">' + campo("Solo tablas de este grupo (empieza con…)", rp.concat("grupo"), "texto") + campo("Elegir la tabla por tema", rp.concat("temas"), "check") + campo("Hay que elegirlo antes de tirar", rp.concat("obligatorio"), "check") + "</div>";
    return h + "</div>";
  }

  function htmlIntencion(r, x, i, n) {
    let h = '<div class="ed-tarjeta"><div class="ed-clave"><b>' + esc(x.texto || x.id || "(sin nombre)") + "</b>" + barraFila(r.slice(0, -1), i, n) + "</div>" +
      '<div class="ed-fila">' + campo("Id", r.concat("id"), "texto", { req: 1 }) + campo("Cómo se llama (en la etiqueta)", r.concat("texto"), "texto") + campo("Procedimiento que corre", r.concat("procedimiento"), "texto", { dl: "procs" }) + campo("Peso de cada patrón", r.concat("peso"), "numero") + "</div>" +
      '<div class="ed-fila">' + campo("Recuerda la respuesta (si se repite la pregunta, ofrece la anterior)", r.concat("recordar"), "check") + campo("También cuentan los temas de las tablas", r.concat("temas"), "check") + campo("Se puede «Tirar de nuevo»", r.concat("repetible"), "checkInv") + campo("Se ofrece en la pregunta abierta (cuando el programa no sabe cómo responder)", r.concat("ofrecer_en_abierta"), "check") + "</div>";
    h += "<h4>Patrones: si la frase encaja, suma puntos esta intención</h4>";
    (x.patrones || []).forEach((p, j) => { h += '<div class="ed-regla">' + celdaInput(r.concat("patrones", j), "texto", true) + barraFila(r.concat("patrones"), j, x.patrones.length) + "</div>"; });
    h += '<div class="ed-regla ed-asist"><input type="text" placeholder="palabras separadas por coma (sin tildes)">' +
      btn("patron-asist", "+ Empieza con…", ' data-ed-v="empieza" data-ed-r="' + rt(r.concat("patrones")) + '"') + btn("patron-asist", "+ Contiene…", ' data-ed-v="contiene" data-ed-r="' + rt(r.concat("patrones")) + '"') +
      botonNuevo("patron", r.concat("patrones"), "+ Patrón escrito a mano") + "</div>";
    h += "<h4>Datos que saca de la frase (parámetros)</h4>";
    for (const [k, p] of Object.entries(x.parametros || {})) h += htmlParametro(r.concat("parametros", k), k, p || {}, r.concat("parametros"));
    return h + botonNuevo("parametro", r.concat("parametros"), "+ Parámetro") + "</div>";
  }

  function tabInterprete() {
    const int = Ed.datos.interprete || {}, ints = int.intenciones || [];
    let h = '<p class="ed-ayuda">Cómo The Adventure Table entiende lo que escribís: cada intención tiene patrones; gana la que más puntos suma, y el procedimiento de la ganadora corre. Los patrones se comparan con la frase en minúscula y sin tildes.</p>' +
      '<div class="ed-tarjeta"><h4>Probar una frase (aproximado)</h4><input type="text" class="ed-probar" data-ed-probar placeholder="Escribí una frase como la escribirías en el juego…" value="' + esc(Ed.probar || "") + '"><div id="ed-probar-res" class="ed-probar-res"></div></div>' +
      '<div class="ed-fila">' + campo("Intención por defecto (si ninguna coincide)", ["interprete", "por_defecto"], "texto", { dl: "intenciones" }) + campo("Eje con atajos y ayuda junto al cuadro de texto (tabla.eje)", ["interprete", "fichas"], "texto", { dl: "ejes", ayuda: "Ej. oraculo.probabilidad" }) + "</div><h3>Intenciones</h3>";
    ints.forEach((x, i) => { h += htmlIntencion(["interprete", "intenciones", i], x || {}, i, ints.length); });
    h += botonNuevo("intencion", ["interprete", "intenciones"], "+ Intención");
    h += '<h3>Sugerencias de anotación</h3><p class="ed-ayuda">Si la frase encaja con el patrón, se propone anotar en la lista lo que captura el primer grupo ( ). Ej. <code>\\b(?:estoy|estamos)\\s+en\\s+(?:(?:un|una|el|la)\\s+)?([a-z]+)</code></p>';
    (int.sugerencias || []).forEach((sg, i) => {
      h += '<div class="ed-fila ed-res">' + campo("Lista", ["interprete", "sugerencias", i, "lista"], "texto", { dl: "listas", req: 1 }) + campo("Patrón", ["interprete", "sugerencias", i, "patron"], "texto", { req: 1 }) + barraFila(["interprete", "sugerencias"], i, int.sugerencias.length) + "</div>";
    });
    return h + botonNuevo("sugerencia", ["interprete", "sugerencias"], "+ Sugerencia");
  }

  // Qué intenciones sumarían puntos con una frase (el motor hace algo parecido, con más detalles).
  function probar() {
    const caja = $("#ed-probar-res");
    if (!caja) return;
    const txt = U.normalizar(Ed.probar || "");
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
      ? filas.map((f, i) => "<div" + (i === 0 ? ' class="gana"' : "") + "><b>" + esc(f.x.texto || f.x.id) + "</b> · " + f.pts + " punto(s)" + (i === 0 ? " · <i>gana</i>" : "") + "<br><small>" + f.ok.map((p) => "<code>" + esc(p) + "</code>").join(" ") + "</small></div>").join("")
      : "Ninguna coincide: se usa la intención por defecto" + ((Ed.datos.interprete || {}).por_defecto ? " (" + esc(Ed.datos.interprete.por_defecto) + ")" : "") + ".";
  }

  function patronAsistido(modo, texto) {
    const palabras = texto.split(",").map((w) => U.normalizar(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).filter(Boolean);
    if (!palabras.length) return null;
    return (modo === "empieza" ? "^(" : "\\b(") + palabras.join("|") + ")\\b";
  }

  function tabReformulaciones() {
    let h = '<p class="ed-ayuda">Reglas para reescribir lo que escribió el jugador y responder con sus palabras (ej. «¿Puedo abrir la puerta?» → «podés abrir la puerta» → «no podés abrir la puerta»). Los procedimientos las usan con el paso «Reformular un texto».</p>';
    const rf = Ed.datos.reformulaciones || {};
    for (const k of Object.keys(rf)) {
      const r = ["reformulaciones", k], x = rf[k] || {}, reglas = x.reglas || [];
      h += '<div class="ed-tarjeta">' + cabClave(["reformulaciones"], k) +
        '<div class="ed-fila">' + campo("Modo", r.concat("modo"), "select", { valores: [{ id: "todas", texto: "Aplica todas las reglas" }, { id: "primera", texto: "Aplica solo la primera que coincide" }], req: 1 }) +
        campo("La primera letra queda…", r.concat("inicial"), "select", { valores: [{ id: "minuscula", texto: "en minúscula" }], vacio: "(como está)" }) + campo("Si ninguna coincide, no hay resultado", r.concat("requerida"), "check") + "</div>" +
        campo("Nota", r.concat("nota"), "texto") + "<h4>Reglas</h4>";
      reglas.forEach((g, j) => {
        const rg = r.concat("reglas", j), tipo = "de" in g ? "de" : "palabra";
        h += '<div class="ed-regla"><select data-ed-regla-tipo="' + rt(rg) + '">' + opcionesSel([{ id: "palabra", texto: "Palabra" }, { id: "de", texto: "Patrón (regex)" }], tipo) + "</select>" +
          celdaInput(rg.concat(tipo), "texto", true) + "<span>→</span>" + celdaInput(rg.concat("a"), "texto", true) + barraFila(r.concat("reglas"), j, reglas.length) + "</div>";
      });
      h += botonNuevo("regla", r.concat("reglas"), "+ Regla") + "</div>";
    }
    return h + botonNuevo("reformulacion", ["reformulaciones"], "+ Conjunto de reglas");
  }

  // ---------- Pestaña Ayuda ----------

  function tabAyuda() {
    const ay = Ed.datos.ayuda || {};
    const g = ay.guia || {}, secs = g.secciones || [], tuts = ay.tutoriales || {}, avisos = ay.sugerencias || [];
    let h = '<p class="ed-ayuda">Explicaciones para quien usa este paquete: una <b>guía</b> (se abre desde «Guías» o desde «? Guía» en el menú del paquete), <b>tutoriales</b> paso a paso y <b>avisos</b> de «qué probar ahora». ' +
      'Los textos admiten párrafos (una línea en blanco entre uno y otro), <code>**negrita**</code> y <code>`código`</code>. Los botones «?» de las listas, los valores y el mapa se escriben en la pestaña Estado.</p>';

    h += "<h3>Guía</h3><div class=\"ed-tarjeta\">" + campo("Título de la guía (si falta, el nombre del paquete)", ["ayuda", "guia", "titulo"], "texto") +
      campo("Introducción", ["ayuda", "guia", "intro"], "area", { filas: 3, ancho: 1 });
    secs.forEach((s, i) => {
      const r = ["ayuda", "guia", "secciones", i];
      h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && s.titulo) || "(sin título)") + "</b>" + barraFila(["ayuda", "guia", "secciones"], i, secs.length) + "</div>" +
        campo("Título de la sección", r.concat("titulo"), "texto") + campo("Texto", r.concat("texto"), "area", { filas: 4, ancho: 1 }) +
        campo("Frases de ejemplo (una por línea; cada una es un botón que la pone en el cuadro de texto)", r.concat("ejemplos"), "lineas", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + campo("Tutorial que se ofrece en esta sección (id)", r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        campo("Id de la sección (para que un aviso la abra)", r.concat("id"), "texto") + "</div></div>";
    });
    h += botonNuevo("ayuda-seccion", ["ayuda", "guia", "secciones"], "+ Sección") + "</div>";

    h += "<h3>Tutoriales</h3><p class=\"ed-ayuda\">Cada paso muestra una tarjeta y, si tiene «Dónde», resalta ese lugar de la pantalla. <b>Dónde</b>: <code>entrada</code>, <code>atajos</code>, <code>diario</code>, <code>panel</code>, <code>escena</code>, <code>seccion:lista:lugares</code>, <code>atajo:Texto del botón</code>, <code>menu:id-del-paquete</code>, <code>accion:tablas</code> (botones de arriba) o <code>css:selector</code>. " +
      "<b>Abrir</b>: <code>mapa:lista</code>, <code>generar-mapa:lista</code>, <code>tablas</code>, <code>paquetes</code>, <code>opciones</code>, <code>mazmorra</code>, <code>conexiones</code> o <code>cerrar</code>.</p>";
    for (const k of Object.keys(tuts)) {
      const t = tuts[k] || {}, r = ["ayuda", "tutoriales", k], pasos = Array.isArray(t.pasos) ? t.pasos : [];
      h += '<div class="ed-tarjeta">' + cabClave(["ayuda", "tutoriales"], k, "¿Borrar el tutorial '" + k + "'?") +
        '<div class="ed-fila">' + campo("Título", r.concat("titulo"), "texto") + campo("Ofrecerlo la primera vez que se abre la app", r.concat("ofrecer"), "check") + "</div>" +
        campo("Descripción (una línea)", r.concat("descripcion"), "texto");
      pasos.forEach((p, i) => {
        const rp = r.concat("pasos", i);
        h += '<div class="ed-subtarjeta"><div class="ed-clave"><b>Paso ' + (i + 1) + (p && p.titulo ? ": " + esc(p.titulo) : "") + "</b>" + barraFila(r.concat("pasos"), i, pasos.length) + "</div>" +
          campo("Título", rp.concat("titulo"), "texto") + campo("Texto", rp.concat("texto"), "area", { filas: 3, ancho: 1 }) +
          '<div class="ed-fila">' + campo("Dónde (qué se resalta)", rp.concat("donde"), "texto") + campo("Abrir (ventana)", rp.concat("abrir"), "texto") + "</div>" +
          campo("Frase de ejemplo (botón «Probar»)", rp.concat("ejemplo"), "texto") + "</div>";
      });
      h += botonNuevo("ayuda-paso", r.concat("pasos"), "+ Paso") + "</div>";
    }
    h += botonNuevo("ayuda-tutorial", ["ayuda", "tutoriales"], "+ Tutorial");

    h += "<h3>Avisos de «qué sigue»</h3><p class=\"ed-ayuda\">Aparecen una sola vez (salvo que desmarques «una vez») cuando pasa algo. <b>Cuándo</b>: completá <i>una</i> de las tres: un procedimiento o una intención que se acaba de usar, o un evento (<code>inicio</code>, <code>partida-nueva</code>, <code>mapa-abierto</code>, <code>mapa-generado</code>, <code>ubicacion-cambiada</code>, o uno propio que un procedimiento pida con el paso «Mostrar un aviso de ayuda»).</p>";
    avisos.forEach((s, i) => {
      const r = ["ayuda", "sugerencias", i];
      h += '<div class="ed-tarjeta"><div class="ed-clave"><b>' + (i + 1) + ". " + esc((s && (s.id || s.texto)) || "(vacío)").slice(0, 60) + "</b>" + barraFila(["ayuda", "sugerencias"], i, avisos.length) + "</div>" +
        '<div class="ed-fila">' + campo("Id (para recordar que ya se vio)", r.concat("id"), "texto") + campo("Título del aviso", r.concat("titulo"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo("Cuando se usa el procedimiento", r.concat("cuando", "procedimiento"), "texto", { dl: "procs" }) + campo("…o la intención", r.concat("cuando", "intencion"), "texto", { dl: "intenciones" }) + campo("…o pasa el evento", r.concat("cuando", "evento"), "texto") + "</div>" +
        campo("Texto", r.concat("texto"), "area", { filas: 3, ancho: 1 }) +
        '<div class="ed-fila">' + campo("Frase de ejemplo (botón «Probar»)", r.concat("ejemplo"), "texto") + campo("Tutorial que se ofrece (id)", r.concat("tutorial"), "texto", { dl: "tutoriales" }) +
        campo("Sección de la guía que se ofrece (id)", r.concat("guia"), "texto") + "</div>" +
        '<div class="ed-fila">' + campo("Solo si esta lista está vacía (id)", r.concat("lista_vacia"), "texto", { dl: "listas" }) + campo("Mostrar una sola vez", r.concat("una_vez"), "checkInv") + "</div></div>";
    });
    return h + botonNuevo("ayuda-sugerencia", ["ayuda", "sugerencias"], "+ Aviso");
  }

  // ---------- Pestaña Avanzado ----------

  const SECCIONES = [["todo", "Todo el paquete"], ["ayuda", "Ayuda (guía, tutoriales, avisos)"], ["interprete", "Intérprete (intenciones, patrones, sugerencias)"], ["reformulaciones", "Reformulaciones"], ["estado", "Estado"], ["opciones", "Opciones"], ["tablas", "Tablas"], ["procedimientos", "Procedimientos"], ["textos", "Textos"]];

  function jsonSeccion() {
    const s = Ed.avanzado.seccion;
    const v = s === "todo" ? Ed.datos : Ed.datos[s];
    return v === undefined ? "" : JSON.stringify(v, null, 1);
  }

  function tabAvanzado() {
    return '<p class="ed-ayuda">Cualquier parte del paquete como JSON. Sirve para lo que todavía no tiene formulario (intérprete y reformulaciones) y para pegar contenido de afuera. Nada se aplica hasta que apretás <b>Aplicar</b>.</p>' +
      '<div class="ed-barra"><select data-ed-adv>' + opcionesSel(SECCIONES.map(([id, texto]) => ({ id, texto })), Ed.avanzado.seccion) + "</select>" + btn("aplicar-json", "Aplicar") + "</div>" +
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
      dl("intenciones", ((c && c.interprete.intenciones) || []).filter((i) => !i.sombra).map((i) => i.id)) + dl("paquetes", Array.from(P.disponibles.keys())) + dl("dados", DADOS) +
      dl("tutoriales", claves(c && c.ayuda && c.ayuda.tutoriales)) +
      dl("ejes", Object.values((c && c.tablas) || {}).flatMap((t) => (t.ejes || []).map((e) => t.id + "." + e.id)));
  }

  function cabecera() {
    const reg = P.disponibles.get(Ed.datos.id);
    const origen = reg && reg.editado ? "tu versión de un paquete de la app" : reg && reg.origen === "app" ? "paquete de la app" : "paquete propio";
    return '<div class="ed-cab"><div><h2>' + esc(Ed.datos.nombre || Ed.datos.id) + ' <small>(' + esc(Ed.datos.id) + " · " + origen + ')</small></h2><span id="ed-estado" class="ed-estado"></span></div><div class="ed-acciones">' +
      btn("guardar", "Guardar", ' class="primario"') + btn("descargar", "Descargar .js", "", "Baja el paquete como está ahora, listo para poner en la carpeta paquetes/") +
      (reg && reg.editado ? btn("restaurar", "Restaurar original") : "") + btn("cerrar", "Cerrar") + "</div></div>";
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
    if (e) { e.textContent = Ed.sucio ? "● Cambios sin guardar" : "Guardado"; e.className = "ed-estado" + (Ed.sucio ? " sucio" : ""); }
  }

  // ---------- Revisión (avisos) ----------

  function combinadoActual() {
    const ids = (Ed.ctx.activos || []).slice(), lista = [];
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
        ? "<b>" + av.length + " aviso(s)</b> de los paquetes activos con este cambio:<ul>" + av.slice(0, 25).map((a) => "<li>" + esc(a) + "</li>").join("") + (av.length > 25 ? "<li>… y " + (av.length - 25) + " más</li>" : "") + "</ul>"
        : "Sin avisos: tablas completas, referencias y expresiones bien escritas.";
      caja.className = "ed-avisos" + (av.length ? " con-avisos" : "");
      const l = $("#ed-listas");
      if (l) l.innerHTML = datalists();
    } catch (e) {
      caja.textContent = "No se pudo revisar el paquete: " + e.message;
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
        try { v = JSON.parse(txt); marcarError(el, null); } catch (e) { marcarError(el, "JSON inválido: " + e.message); return; }
        if (tipo === "cruzada") {
          if (!U.esObjeto(v)) { marcarError(el, "Tiene que ser un objeto con ejes, resultados y celdas."); return; }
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
      if (v === "eleccion" && !o.valores) o.valores = ["uno", "dos"];
    }
    marcarSucio();
    if (el.dataset.edRe) pintar(); else programarRevision();
  }

  function renombrar(el) {
    const r = JSON.parse(el.dataset.edRen), viejo = el.dataset.edK, nuevo = el.value.trim();
    const obj = leer(r);
    if (!nuevo || nuevo === viejo) { el.value = viejo; return; }
    if (Object.prototype.hasOwnProperty.call(obj, nuevo)) { alert("Ya hay un elemento con el id '" + nuevo + "'."); el.value = viejo; return; }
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
    if (eje.valores.some((x, i) => i !== j && idValor(x) === nuevo)) { alert("Ya hay un valor con el id '" + nuevo + "' en este eje."); el.value = viejo; return; }
    if (U.esObjeto(v)) v.id = nuevo;
    else eje.valores[j] = typeof v === "number" && !Number.isNaN(Number(nuevo)) ? Number(nuevo) : nuevo;
    const ren = (o) => {
      if (!U.esObjeto(o) || !(viejo in o)) return o;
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
    const nuevo = U.clonar(NUEVO_PASO[el.value]);
    if (viejo.guardar && PASOS[el.value].campos.some((c) => c[0] === "guardar")) nuevo.guardar = viejo.guardar;
    fijar(rp, nuevo);
    marcarSucio();
    pintar();
  }

  // ---------- Botones ----------

  function nuevo(tipo, r) {
    switch (tipo) {
      case "valor": { const c = contenedor(r, false); c[claveLibre(c, "valor_nuevo")] = { texto: "Valor nuevo", inicial: 0 }; break; }
      case "lista": { const c = contenedor(r, false); c[claveLibre(c, "lista_nueva")] = { texto: "Lista nueva" }; break; }
      case "campo": { const c = contenedor(r, false); c[claveLibre(c, "campo_nuevo")] = { texto: "Campo nuevo", valores: ["uno", "dos"] }; break; }
      case "opcion": { const c = contenedor(r, false); c[claveLibre(c, "opcion_nueva")] = { texto: "Opción nueva", tipo: "si_no", valor: false }; break; }
      case "texto": { const c = contenedor(r, false); c[claveLibre(c, "texto.nuevo")] = [""]; break; }
      case "atajo": contenedor(r, true).push({ texto: "Atajo nuevo" }); break;
      case "intencion": contenedor(r, true).push({ id: "intencion_nueva", texto: "Intención nueva", procedimiento: "", patrones: [] }); break;
      case "patron": contenedor(r, true).push(""); break;
      case "parametro": { const c = contenedor(r, false); c[claveLibre(c, "parametro")] = { texto: "Parámetro", resto: true }; break; }
      case "sugerencia": contenedor(r, true).push({ lista: "", patron: "" }); break;
      case "ayuda-seccion": contenedor(r, true).push({ titulo: "Sección nueva", texto: "" }); break;
      case "ayuda-tutorial": { const c = contenedor(r, false); c[claveLibre(c, "tutorial_nuevo")] = { titulo: "Tutorial nuevo", pasos: [{ titulo: "Primer paso", texto: "" }] }; break; }
      case "ayuda-paso": contenedor(r, true).push({ titulo: "Paso nuevo", texto: "" }); break;
      case "ayuda-sugerencia": contenedor(r, true).push({ id: "aviso_nuevo", cuando: { evento: "inicio" }, texto: "" }); break;
      case "reformulacion": { const c = contenedor(r, false); c[claveLibre(c, "reformulacion")] = { modo: "todas", reglas: [] }; break; }
      case "regla": contenedor(r, true).push({ palabra: "", a: "" }); break;
      case "entrada": { const c = contenedor(r, true); const t = leer(r.slice(0, -1)); c.push(t && t.dado === "pesos" ? { texto: "", peso: 1 } : { rango: String(siguienteRango(c)), texto: "" }); break; }
      case "proc": { const c = contenedor(["procedimientos"], false); const k = claveLibre(c, "procedimiento_nuevo"); c[k] = { nombre: "Procedimiento nuevo", pasos: [] }; Ed.sel.proc = k; break; }
      case "tabla-simple": { const c = contenedor(["tablas"], false); const k = claveLibre(c, "tabla_nueva"); c[k] = { nombre: "Tabla nueva", tipo: "simple", dado: "d100", entradas: [{ rango: "1-100", texto: "" }] }; Ed.sel.tabla = k; break; }
      case "tabla-cruzada": {
        const c = contenedor(["tablas"], false);
        const k = claveLibre(c, "tabla_cruzada");
        const celda = () => ({ entradas: [{ rango: "1-100", texto: "" }] });
        c[k] = { nombre: "Tabla cruzada nueva", tipo: "cruzada", dado: "d100", ejes: [{ id: "eje", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }], celdas: { a: celda(), b: celda() } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-rangos": {
        const c = contenedor(["tablas"], false), k = claveLibre(c, "tabla_cruzada");
        c[k] = { nombre: "Tabla cruzada nueva", tipo: "cruzada", dado: "d100", ejes: [{ id: "columna", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }],
          resultados: [{ id: "uno", texto: "Resultado uno", rangos: { a: "1-50", b: "1-50" } }, { id: "dos", texto: "Resultado dos", rangos: { a: "51-100", b: "51-100" } }] };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "tabla-cruzada-numeros": {
        const c = contenedor(["tablas"], false), k = claveLibre(c, "tabla_cruzada");
        c[k] = { nombre: "Tabla cruzada nueva", tipo: "cruzada", dado: "d100",
          ejes: [{ id: "fila", valores: [{ id: "a", texto: "A" }, { id: "b", texto: "B" }] }, { id: "columna", valores: [{ id: "x", texto: "X" }, { id: "y", texto: "Y" }] }],
          resultados: [{ id: "si", texto: "Sí", si: "tirada <= celda[0]" }, { id: "no", texto: "No" }],
          celdas: { a: { x: [50], y: [50] }, b: { x: [50], y: [50] } } };
        Ed.sel.tabla = k;
        Ed.sel.celda = null;
        break;
      }
      case "eje-valor": {
        const c = contenedor(r, true), t = leer(r.slice(0, 2));
        if (c.length && c.every((x) => typeof x === "number")) c.push(Math.max(...c) + 1);
        else { let n = c.length + 1; while (c.some((x) => idValor(x) === "v" + n)) n++; c.push({ id: "v" + n, texto: "Valor nuevo" }); }
        completarCeldas(t);
        break;
      }
      case "resultado": {
        const c = contenedor(r, true), t = leer(r.slice(0, -1));
        let n = c.length + 1;
        while (c.some((x) => x.id === "r" + n)) n++;
        c.push(formaCruzada(t) === "rangos" ? { id: "r" + n, texto: "Resultado nuevo", rangos: {} } : { id: "r" + n, texto: "Resultado nuevo", si: "" });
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
      case "descargar": U.descargar(Ed.datos.id + ".js", "Narrador.paquete(" + JSON.stringify(Ed.datos, null, 1) + ");\n", "text/javascript"); break;
      case "restaurar":
        if (confirm("¿Volver al paquete original? Se pierde tu versión de '" + Ed.datos.id + "'.")) {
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
        contenedor(r, true).push(U.clonar(NUEVO_PASO[k]));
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
        fijar(r, { entradas: [{ rango: "1-" + (U.extremosDado(t.dado) || [1, 100])[1], texto: "" }] });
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
    catch (e) { err.hidden = false; err.textContent = "JSON inválido: " + e.message; return; }
    const s = Ed.avanzado.seccion;
    if (s === "todo") {
      if (!U.esObjeto(v)) { err.hidden = false; err.textContent = "El paquete tiene que ser un objeto."; return; }
      if (v.id !== Ed.datos.id) { err.hidden = false; err.textContent = "El id tiene que seguir siendo '" + Ed.datos.id + "'."; return; }
      if (v.formato !== 1) { err.hidden = false; err.textContent = "El formato tiene que ser 1."; return; }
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
      alert("No se pudo guardar: " + e.message);
    }
  }

  function intentarCerrar() {
    if (Ed.sucio && !confirm("Hay cambios sin guardar. ¿Cerrar igual y perderlos?")) return;
    Ed.sucio = false;
    $("#editor-paquete").close();
  }

  function abrir(id, ctx) {
    const reg = P.disponibles.get(id);
    if (!reg) return;
    Ed.datos = U.clonar(reg.datos);
    Ed.ctx = Object.assign({ activos: [], alGuardar: null }, ctx || {});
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
