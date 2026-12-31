// «Pistas» para interpretar una tirada, sin IA: junta en crudo lo que ya está en la partida (la escena, las fichas de los
// involucrados, sus conexiones, el Contexto) y señala por dónde se puede conectar con lo que salió.
// No decide nada ni inventa nada: solo ordena lo que hay y marca coincidencias de palabras.
//
// Es del motor, no de un paquete. Lo que sí pone el paquete (en `interpretacion`, ver docs/formato-paquetes.md) son las
// preguntas guía y qué tiradas extra se ofrecen. El texto plano que arma `aTexto` está pensado para servir, más adelante,
// de entrada a la capa de IA.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const E = N.expressions;
  const P = {};

  const MAX_CRUCES = 14;      // coincidencias que se muestran (las mejores)
  const MAX_REGISTRO = 6;     // líneas del registro de una ficha
  const MAX_PREGUNTAS = 10;

  // Palabras que no cuentan para buscar parecidos (sin tildes), en el idioma de la partida.
  const PARADAS = {};   // idioma → Set
  const paradas = (id) => PARADAS[id] || (PARADAS[id] = new Set(N.language.at(id, "pistas.para_como_pero_porque_cuando_donde").split(" ")));

  // ---------- Palabras y parecidos ----------

  // Palabras con contenido de un texto: minúsculas, sin tildes, de 4 letras o más y sin las de relleno.
  // Cada una trae su posición en el texto original (la normalización conserva el largo con `lower`).
  function fichas(texto) {
    texto = String(texto || "");
    const res = [], comunes = paradas(N.language.partida);
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(texto))) {
      const n = U.normalizeText(m[0]).replace(/[^a-z0-9ñ]/g, "");
      if (n.length < 4 || comunes.has(n)) continue;
      res.push({ n, desde: m.index, hasta: m.index + m[0].length });
    }
    return res;
  }
  P.palabrasDe = (texto) => fichas(texto).map((f) => f.n);

  // «enfermo» ~ «enfermedad», «ayuda» ~ «ayudar», «herir» ~ «herida». Sin diccionario: igualdad o raíz común larga
  // (al menos 5 letras iguales y el 70 % de la más corta; o, en palabras cortas, todas menos la última).
  P.similarOnes = function (a, b) {
    if (a === b) return true;
    const corta = Math.min(a.length, b.length);
    let p = 0;
    while (p < corta && a[p] === b[p]) p++;
    if (p >= 5 && p >= Math.ceil(corta * 0.7)) return true;
    return p >= 4 && p >= corta - 1;
  };

  // ---------- Nombres de elementos de las listas dentro de un texto ----------

  function elementosActivos(partida, contenido) {
    const res = [];
    for (const k of Object.keys(contenido.estado.listas)) for (const el of partida.list(k)) res.push({ lista: k, el });
    return res;
  }

  // Elementos de las listas cuyo nombre (o alias) aparece en el texto, en orden de aparición. Sin distinguir mayúsculas;
  // el guion bajo de «@Capitana_Roja» cuenta como espacio.
  P.nombradosEn = function (partida, contenido, texto) {
    const t = String(texto || "").replace(/_/g, " ").toLowerCase();
    const hallados = [];
    for (const { lista, el } of elementosActivos(partida, contenido)) {
      for (const n0 of [el.nombre].concat(partida.aliasDe ? partida.aliasDe(lista, el) : [])) {
        const n = String(n0 || "").replace(/_/g, " ").toLowerCase();
        if (n.length < 3) continue;
        let desde = t.indexOf(n);
        while (desde !== -1) {
          const hasta = desde + n.length;
          if (!/[\p{L}\p{N}]/u.test(t.charAt(desde - 1) || "") && !/[\p{L}\p{N}]/u.test(t.charAt(hasta) || "")) hallados.push({ desde, hasta, lista, el });
          desde = t.indexOf(n, hasta);
        }
      }
    }
    // Si dos nombres se pisan, gana el más largo (ej. «Capitana Roja» sobre «Roja»).
    hallados.sort((a, b) => (b.hasta - b.desde) - (a.hasta - a.desde) || a.desde - b.desde);
    const usados = [];
    for (const h of hallados) if (!usados.some((u) => h.desde < u.hasta && u.desde < h.hasta)) usados.push(h);
    usados.sort((a, b) => a.desde - b.desde);
    const vistos = new Set(), res = [];
    for (const u of usados) {
      const k = u.lista + ":" + u.el.id;
      if (!vistos.has(k)) { vistos.add(k); res.push({ lista: u.lista, el: u.el }); }
    }
    return res;
  };

  // ---------- Lo que salió ----------

  function textoLinea(l) { return String(l.texto || "").trim(); }

  // Las palabras para interpretar: los resultados de las tablas que el paquete marca `palabras: true`; si ninguna lo está,
  // los de todas las tablas menos las cruzadas (que dan sí/no, no palabras).
  function palabrasDeResultado(rastro) {
    const tiradas = (rastro && rastro.tiradas) || [];
    let usar = tiradas.filter((t) => t.palabras);
    if (!usar.length) usar = tiradas.filter((t) => !t.cruzada);
    const claves = [];
    for (const t of usar) {
      for (const f of fichas(t.texto)) if (!claves.some((c) => c.n === f.n)) claves.push({ n: f.n, texto: t.texto.slice(f.desde, f.hasta) });
    }
    return { tiradas: usar, claves };
  }

  // ---------- Pesos (el jugador los ajusta en Opciones) ----------

  // Cuánto suma cada señal al puntaje de relevancia. `decaimiento`: qué parte se conserva por cada mensaje que pasó desde
  // que se nombró algo (0,8 = el anterior pesa 80 %, el de antes 64 %…). `cantidad`: cuántos datos se muestran como «lo más relevante».
  P.WEIGHTS = { principal: 100, involucrado: 60, conexion: 6, escena: 20, decaimiento: 0.8, palabra: 0, nota: 10, cantidad: 6, ganchos: 4 };
  P.TEXTOS_PESOS = {
    principal: T("pistas.involucrado_principal_el_que_sorteo_la"),
    involucrado: T("pistas.otro_involucrado"),
    conexion: T("pistas.por_cada_punto_de_intensidad_1"),
    escena: T("pistas.nombrado_en_el_ultimo_mensaje_de"),
    decaimiento: T("pistas.cuanto_se_conserva_por_cada_mensaje"),
    palabra: T("pistas.por_cada_palabra_de_la_tirada"),
    nota: T("pistas.nota_de_contexto_que_nombra_a"),
    cantidad: T("pistas.cuantos_datos_mostrar_como_lo_mas"),
    ganchos: T("pistas.cuantos_ganchos_mostrar_0_ninguno"),
  };

  function pesosDe(o) {
    const r = Object.assign({}, P.WEIGHTS);
    for (const k of Object.keys(r)) {
      if (!o || o[k] === undefined || o[k] === "" || o[k] === null) continue;
      const v = Number(o[k]);
      if (!Number.isNaN(v) && v >= 0) r[k] = v;
    }
    r.decaimiento = Math.min(1, r.decaimiento);
    r.cantidad = Math.max(1, Math.round(r.cantidad));
    r.ganchos = Math.max(0, Math.round(r.ganchos));
    return r;
  }

  // ---------- Textos cortos ----------

  function recortar(t, n) { return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }

  // De un texto largo, solo las frases que nombran algo de `buscar` (nombres o palabras, sin distinguir mayúsculas ni tildes).
  // Hasta 3 frases, cada una acortada. Si el texto ya es corto, se devuelve entero.
  function fragmentosDe(texto, buscar) {
    texto = String(texto || "").trim();
    if (texto.length <= 260) return texto;
    const fs = texto.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    const claves = buscar.map((b) => U.normalizeText(String(b).replace(/_/g, " "))).filter((b) => b.length >= 3);
    const hallados = fs.filter((f) => { const n = U.normalizeText(f); return claves.some((k) => n.includes(k) || fichas(f).some((w) => P.similarOnes(w.n, k))); });
    if (!hallados.length) return recortar(texto, 200);
    return hallados.slice(0, 3).map((f) => recortar(f, 240)).join(" … ");
  }

  // ---------- Rastro de lo que salió ----------

  // Las entradas nuevas traen `rastro` (lo guarda el motor). Las anteriores se reconstruyen leyendo las líneas de tirada del
  // diario («Nombre de la tabla · d40: 10 → Resultado»), que alcanza para saber qué tablas salieron y con qué resultado.
  function rastroDe(contenido, e) {
    if (e.rastro) return e.rastro;
    const res = { tiradas: [], elegidos: [], reconstruido: true };
    const tablas = Object.values(contenido.tablas).sort((a, b) => b.nombre.length - a.nombre.length);
    for (const l of e.lineas || []) {
      if (l.tipo !== "mecanico") continue;
      const txt = textoLinea(l);
      const i = txt.lastIndexOf(" → ");
      if (i < 0) continue;
      const salida = txt.slice(i + 3).trim();
      const tabla = tablas.find((t) => txt.startsWith(t.nombre) && /^( · | \()/.test(txt.slice(t.nombre.length)));
      if (tabla) {
        const entradas = tabla.entradas || tabla.resultados || [];
        const x = entradas.find((y) => y.texto === salida);
        res.tiradas.push({ tabla: tabla.id, tablaNombre: tabla.nombre, cruzada: tabla.tipo === "cruzada", palabras: !!tabla.palabras, id: x ? String(x.id) : "", texto: salida, nota: x && x.nota ? String(x.nota) : "" });
        continue;
      }
      for (const [k, def] of Object.entries(contenido.estado.listas)) {
        if (def.texto && txt.startsWith(T("pistas.al_azar", { texto: def.texto }))) res.elegidos.push({ lista: k, id: null, nombre: salida });
      }
    }
    return res;
  }

  // ¿Va el botón «Interpretación» en esta entrada? Sí, si se tiró en al menos una tabla que da algo para interpretar: todas,
  // menos las que su paquete marca `respuesta: true` (lo que sale ya dice qué es: el clima, las medidas de una sala…). Lo que
  // no sale de una tabla (dados sueltos, avisos, algo elegido al azar de una lista) tampoco. De una tabla que ya no está
  // solo se sabe si daba palabras (lo guarda el rastro).
  P.seInterpreta = function (contenido, e) {
    if (!e || e.tipo !== "jugada" || e.descartada || e.retenida) return false;
    return (rastroDe(contenido, e).tiradas || []).some((t) => {
      const tabla = contenido.tablas[t.tabla];
      return tabla ? !tabla.respuesta : !!t.palabras;
    });
  };

  // ---------- Escena ----------

  // Lo que pasó en la escena de esta entrada hasta este punto (las tiradas descartadas no cuentan), como líneas cortas.
  function mensajesEscena(partida, e) {
    const diario = partida.datos.diario;
    const i = diario.findIndex((x) => x.id === e.id);
    const res = [];
    for (let j = 0; j < i; j++) {
      const x = diario[j];
      if (x.escena !== e.escena || x.descartada) continue;
      const m = mensajeDe(partida, x);
      if (m) res.push(m);
    }
    return res;
  }

  // Una entrada del diario como mensaje corto (comienzo de escena, nota o tirada con su respuesta); null si no es ninguna.
  // `conContexto`: también lo sumado a una nota de Contexto con «>» o «>>».
  function mensajeDe(partida, x, conContexto) {
    if (x.tipo === "escena") {
      const esc = partida.datos.escenas.find((s) => s.numero === x.escena);
      return { id: x.id, tipo: "escena", texto: T("pistas.escena", { escena: x.escena }) + (esc && esc.tipo ? " (" + esc.tipo + ")" : "") + (x.expectativa ? ": " + x.expectativa : "") };
    }
    // Un aviso del sistema («Anotado en…»): solo lo que escribió el jugador, si escribió algo. Los de antes de la marca
    // `aviso` se reconocen por su comienzo.
    const aviso = x.aviso || (x.tipo === "nota" && !x.sobre && /^(Anotado en|Ya existe en) [^:]+: /.test(x.texto || ""));
    if (x.tipo === "nota" && aviso) return conContexto && x.agregado ? { id: x.id, tipo: "nota", texto: x.agregado } : null;
    if (x.tipo === "nota" && x.texto) return { id: x.id, tipo: "nota", texto: x.texto };
    if (conContexto && x.tipo === "contexto" && x.texto) return { id: x.id, tipo: "contexto", texto: x.texto, titulo: x.titulo || "" };
    if (x.tipo === "jugada") {
      const ls = x.lineas || [];
      const narradas = ls.filter((l) => l.tipo === "narrado").map(textoLinea).filter(Boolean);
      const resp = narradas.length ? narradas : ls.filter((l) => l.tipo === "mecanico").map(textoLinea).filter(Boolean).slice(0, 1);
      const pregunta = (x.texto || x.interpretacion || "").trim();
      // `significado`: lo que el jugador escribió con «Interpretación». Lo leen las Pistas y «En el diario» de las fichas.
      if (pregunta || resp.length) return Object.assign({ id: x.id, tipo: "jugada", texto: pregunta, respuesta: resp.join(" ") }, x.significado ? { significado: x.significado } : {});
    }
    return null;
  }

  // Un mensaje en una línea. Una tirada: «pregunta → resultado → interpretación» (lo que haya).
  const textoMensaje = (m) => (m.tipo === "nota" ? T("pistas.nota", { texto: m.texto }) : m.tipo === "jugada" ? [m.texto, m.respuesta, m.significado].filter(Boolean).join(" → ") : m.texto);

  // El texto de una entrada del diario como nota: una nota, su texto; una tirada, «pregunta → respuesta». "" si no hay.
  // Para «¿Mover !X con esta nota / tirada?».
  P.textoDeEntrada = function (partida, x) {
    const m = x ? mensajeDe(partida, x) : null;
    if (!m) return "";
    return m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto;
  };

  // Los mensajes de todo el diario que nombran a un elemento (con su marca o sin ella, o por un alias), del más viejo al
  // más nuevo: { id, escena, tipo, texto, respuesta?, significado?, titulo?, enTexto, enSignificado }. Sin las tiradas
  // descartadas. Para «En el diario» de la ficha. `enTexto`: lo nombra el mensaje (la pregunta o el resultado);
  // `enSignificado`: lo nombra la interpretación que escribió el jugador. Puede ser cualquiera de los dos, o ambos.
  P.apariciones = function (partida, contenido, lista, id) {
    const el = partida.list(lista).find((y) => y.id === id);
    if (!el) return [];
    const nombres = [el.nombre].concat(partida.aliasDe ? partida.aliasDe(lista, el) : []).map((n) => String(n || "").replace(/_/g, " ").toLowerCase()).filter((n) => n.length >= 3);
    const nombra = (texto) => {
      // Atajo: si el nombre ni aparece, no hace falta revisar el texto contra todas las listas.
      const t = texto.replace(/_/g, " ").toLowerCase();
      return nombres.some((n) => t.includes(n)) && P.nombradosEn(partida, contenido, texto).some((n) => n.lista === lista && n.el.id === id);
    };
    const res = [];
    for (const x of partida.datos.diario) {
      if (x.descartada) continue;
      const m = mensajeDe(partida, x, true);
      if (!m) continue;
      const enTexto = nombra(m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto);
      const enSignificado = !!m.significado && nombra(m.significado);
      if (enTexto || enSignificado) res.push(Object.assign({ escena: x.escena, enTexto, enSignificado }, m));
    }
    return res;
  };

  // Las tiradas de una escena que también van en la nota de esa escena porque nombran a un elemento de una lista con
  // `diario_en_escena` (true, o una expresión con `el`; ej. los conflictos del Básico: sus intercambios). Es lo mismo que
  // sale en «En el diario» de su ficha, pero solo las tiradas: las notas «> texto» ya están en la escena y las personales
  // no van, ni las que solo lo nombran en la interpretación del jugador (eso se ve en la ficha). Sin las que ya tienen un cuadro sumado en esa escena (ej. la copia corregida en la ficha, que sale como lo
  // sumado) ni las que proponen «¿Anotar en…?» ese elemento (entran al anotarlas). Cada tirada una sola vez (con el
  // primer elemento que la nombra). `campos(lista, el)`: el elemento con sus campos efectivos, para la expresión (sin
  // dato, el elemento tal cual). Devuelve [{ lista, el, m }] (m como en `apariciones`), del más viejo al más nuevo.
  P.diarioEnEscena = function (partida, contenido, numero, campos) {
    const diario = partida.datos.diario, porId = new Map(diario.map((x) => [x.id, x]));
    const vistos = new Set(partida.anotacionesDeEscena(numero).map((x) => x.a.diario).filter(Boolean));
    const res = [];
    for (const [k, def] of Object.entries((contenido.estado && contenido.estado.listas) || {})) {
      const cond = def && def.diario_en_escena;
      if (!cond) continue;
      for (const el of partida.list(k)) {
        if (cond !== true) { try { if (!E.evaluate(String(cond), { el: campos ? campos(k, el) : el })) continue; } catch (e) { continue; } }
        for (const m of P.apariciones(partida, contenido, k, el.id)) {
          if (m.escena !== numero || m.tipo !== "jugada" || !m.enTexto || vistos.has(m.id)) continue;
          const x = porId.get(m.id);
          // Tampoco las que movieron el elemento con «¿Mover…?»: ya están dentro de la nota del avance.
          if (x && (x.sugerencias || []).some((s) => s.lista === k && s.id === el.id && (s.tipo === "nota-en" || (s.tipo === "mover" && s.estado === "anotada")))) continue;
          vistos.add(m.id);
          res.push({ lista: k, el, m });
        }
      }
    }
    const pos = new Map(diario.map((x, i) => [x.id, i]));
    return res.sort((a, b) => pos.get(a.m.id) - pos.get(b.m.id));
  };

  // Lo sumado a la ficha de OTRO elemento (sus cuadros «sumada a la ficha» y las líneas de su Registro) que nombra a
  // este: { lista, el, a, registro? }. Ese texto no está en el diario (vive en la otra ficha), así que `apariciones` no
  // lo ve. Ej.: una nota de Dorvan que sale de un evento y dice «@Ilvar» también va en «En el diario» de Ilvar.
  P.anotacionesQueNombran = function (partida, contenido, lista, id) {
    const el = partida.list(lista).find((y) => y.id === id);
    if (!el) return [];
    const nombres = [el.nombre].concat(partida.aliasDe ? partida.aliasDe(lista, el) : []).map((n) => String(n || "").replace(/_/g, " ").toLowerCase()).filter((n) => n.length >= 3);
    const nombra = (texto) => {
      const t = String(texto || "").replace(/_/g, " ").toLowerCase();
      return nombres.some((n) => t.includes(n)) && P.nombradosEn(partida, contenido, texto).some((n) => n.lista === lista && n.el.id === id);
    };
    const res = [];
    for (const [k, els] of Object.entries(partida.datos.listas || {})) {
      for (const otro of els || []) {
        if (k === lista && otro.id === id) continue;
        for (const a of otro.anotaciones || []) if (nombra(a.texto)) res.push({ lista: k, el: otro, a });
        for (const a of otro.registro || []) if (nombra(a.texto)) res.push({ lista: k, el: otro, a, registro: true });
      }
    }
    return res;
  };

  // Si un texto nombra a este elemento con su símbolo («@Ilvar», «#Valdura»), no solo por el nombre. La ficha separa así lo
  // que es «sobre» el elemento (lo marcó el jugador) de lo que apenas lo nombra (plegado en «Lo nombran»).
  P.loMarca = function (partida, contenido, texto, lista, id) {
    if (!N.interprete || !texto) return false;
    return N.interprete.menciones(String(texto), contenido, partida).some((m) => m.lista === lista && m.existe && m.existe.id === id);
  };

  // ---------- Fichas ----------

  function textoCampo(contenido, partida, lista, k, valor, el) {
    const def = ((contenido.estado.listas[lista] || {}).campos || {})[k];
    if (!def || valor === undefined || valor === null || valor === "") return "";
    if (Array.isArray(def.valores)) {
      const v = def.valores.find((x) => x.id === String(valor));
      return v ? v.texto : String(valor);
    }
    const nombreDe = (l, id) => { const x = partida.list(l).find((y) => y.id === String(id)); return x ? x.nombre : ""; };
    if (def.tipo === "lista" && def.lista) return nombreDe(def.lista, valor);
    if (def.tipo === "barra" && N.barra) { const b = N.barra(contenido, lista, el || { campos: { [k]: valor } }, k); return T("pistas.de", { valor: b.valor, max: b.max }); }
    if (def.tipo === "varios" && Array.isArray(valor)) {
      const nombres = [];
      for (const id of valor) for (const l of def.listas || []) { const n = nombreDe(l, id); if (n) { nombres.push(n); break; } }
      return nombres.join(", ");
    }
    return String(valor);
  }

  // Campo «relaciones» ({ id → nivel }) como texto y niveles. Con `panel_con` (ej. los PJs), la relación con ellos: con uno
  // solo, su nivel («Aliado»); con varios, «Aliado con Ana, Neutral con Beto». Si no, lo que no es el nivel por defecto
  // («Aliado: Brakk · Enemigo: Rhan»). Devuelve { texto, ids } (ids: los niveles que aparecen) o null.
  function relacionesDe(partida, lista, d, valor, el) {
    const rel = valor && typeof valor === "object" && !Array.isArray(valor) ? valor : {};
    const def0 = String(d.defecto || "");
    const nivel = (id) => (rel[id] !== undefined && rel[id] !== null && rel[id] !== "" ? String(rel[id]) : def0);
    const texto = (n) => { const x = (d.niveles || []).find((y) => y.id === n); return x ? x.texto : n; };
    if (d.panel_con) {
      const otros = partida.activos(d.panel_con).filter((x) => !(d.panel_con === lista && x.id === el.id));
      if (otros.length === 1) { const n = nivel(otros[0].id); return { texto: texto(n), ids: [n] }; }
      if (otros.length > 1) return { texto: otros.map((o) => T("pistas.con", { texto: texto(nivel(o.id)), nombre: o.nombre })).join(", "), ids: otros.map((o) => nivel(o.id)) };
    }
    const grupos = new Map();
    for (const [id, n] of Object.entries(rel)) {
      if (String(n) === def0) continue;
      for (const l of d.listas || []) {
        const o = partida.list(l).find((x) => x.id === id);
        if (o) { if (!grupos.has(String(n))) grupos.set(String(n), []); grupos.get(String(n)).push(o.nombre); break; }
      }
    }
    if (!grupos.size) return null;
    return { texto: Array.from(grupos).map(([n, ns]) => texto(n) + ": " + ns.join(", ")).join(" · "), ids: Array.from(grupos.keys()) };
  }

  // Campos de un elemento con los valores por defecto del paquete: { id → { id, texto, valor, valorId } } (un campo
  // «relaciones» trae además `valorIds`: todos sus niveles, para las condiciones de las guías).
  function camposDe(contenido, partida, lista, el) {
    const def = contenido.estado.listas[lista] || {};
    const res = {};
    for (const [k, d] of Object.entries(def.campos || {})) {
      if (d.tipo === "relaciones") {
        const r = relacionesDe(partida, lista, d, (el.campos || {})[k], el);
        if (r) res[k] = { id: k, texto: d.texto || k, valor: r.texto, valorId: r.ids[0] || "", valorIds: r.ids };
        continue;
      }
      let v = (el.campos || {})[k];
      if ((v === undefined || v === "") && d.defecto !== undefined) v = d.defecto;
      const t = textoCampo(contenido, partida, lista, k, v, el);
      if (t) res[k] = { id: k, texto: d.texto || k, valor: t, valorId: Array.isArray(v) ? v.join(",") : String(v) };
    }
    return res;
  }

  function fichaDe(partida, contenido, lista, el, todasCx) {
    const CX = N.connections;
    const def = contenido.estado.listas[lista] || {};
    const f = { lista, listaTexto: def.texto || lista, id: el.id, nombre: el.nombre, cerrado: !!el.cerrado,
      campos: camposDe(contenido, partida, lista, el), notas: N.Partida.textoNotas(el),
      registro: (el.registro || []).slice(-MAX_REGISTRO).map((r) => r.texto), registroTotal: (el.registro || []).length, conexiones: [] };
    if (CX && todasCx) {
      for (const v of CX.neighbors(todasCx, { lista, id: el.id })) {
        const otro = CX.item(partida, v.con);
        if (!otro) continue;
        const dl = contenido.estado.listas[v.con.lista] || {};
        f.conexiones.push({ lista: v.con.lista, listaTexto: dl.texto || v.con.lista, id: otro.id, nombre: otro.nombre, cerrado: !!otro.cerrado,
          tipo: v.conexion.tipo || v.conexion.de || "", fuerza: v.conexion.fuerza, nota: v.conexion.nota || "" });
      }
    }
    return f;
  }

  // ---------- Cruces ----------

  // Fragmento del texto alrededor de una posición, con el hallazgo entre «».
  function fragmento(texto, desde, hasta) {
    const t = String(texto);
    const a = Math.max(0, desde - 45), b = Math.min(t.length, hasta + 45);
    return (a > 0 ? "…" : "") + t.slice(a, desde).replace(/\s+/g, " ") + "«" + t.slice(desde, hasta) + "»" + t.slice(hasta, b).replace(/\s+/g, " ") + (b < t.length ? "…" : "");
  }

  // Busca cada palabra clave en un texto; devuelve [{ clave, encontrada, fragmento }] (una por clave, la primera aparición).
  function buscarClaves(claves, texto) {
    const fs = fichas(texto);
    const res = [];
    for (const c of claves) {
      const f = fs.find((x) => P.similarOnes(c.n, x.n));
      if (f) res.push({ clave: c.texto, encontrada: texto.slice(f.desde, f.hasta), exacta: f.n === c.n, fragmento: fragmento(texto, f.desde, f.hasta) });
    }
    return res;
  }

  // Todo lo que se puede revisar: { orden, etiqueta, texto, ref? }. `orden` más bajo = más cerca de lo que salió.
  function corpus(partida, contenido, e, involucrados, mensajes) {
    const cp = [];
    const enInv = new Set(involucrados.map((f) => f.lista + ":" + f.id));
    for (const { lista, el } of elementosActivos(partida, contenido)) {
      if (el.cerrado) continue;
      const def = contenido.estado.listas[lista] || {};
      const o = enInv.has(lista + ":" + el.id) ? 0 : 3;
      const ref = { lista, id: el.id, nombre: el.nombre };
      cp.push({ orden: o, etiqueta: T("pistas.nombre_de", { nombre: el.nombre, texto: (def.texto || lista) }), texto: el.nombre, ref, esNombre: true });
      const notasEl = N.Partida.textoNotas(el);
      if (notasEl) cp.push({ orden: o, etiqueta: T("pistas.notas_de", { nombre: el.nombre }), texto: notasEl, ref });
      for (const r of el.registro || []) cp.push({ orden: o, etiqueta: T("pistas.registro_de", { nombre: el.nombre }), texto: r.texto, ref });
    }
    for (const n of partida.notasContexto()) {
      cp.push({ orden: 1, etiqueta: T("pistas.contexto", { x: (n.titulo || T("pistas.sin_titulo")) }), texto: (n.titulo ? n.titulo + ". " : "") + partida.textoNota(n), nota: n.id });
    }
    for (const c of (N.connections ? N.connections.manualOnes(partida) : [])) {
      if (!c.nota) continue;
      const a = N.connections.item(partida, c.a), b = N.connections.item(partida, c.b);
      if (a && b) cp.push({ orden: 2, etiqueta: T("pistas.conexion", { nombre: a.nombre, nombre2: b.nombre }), texto: c.nota });
    }
    for (const m of mensajes) cp.push({ orden: 4, etiqueta: m.tipo === "nota" ? T("pistas.nota_de_la_escena") : T("pistas.escena_2"), texto: textoMensaje(m), mensaje: m.id });
    return cp;
  }

  // ---------- Preguntas guía (las pone el paquete) ----------

  function aLista(x) { return x === undefined || x === null ? null : [].concat(x).map(String); }

  function cumple(cuando, e, principal, rastro, palabras) {
    if (!cuando) return true;
    if (cuando.con_palabras && !palabras.claves.length) return false;
    const tiradas = rastro.tiradas || [];
    const tablas = aLista(cuando.tabla), resultados = aLista(cuando.resultado);
    if (tablas || resultados) {
      if (!tiradas.some((t) => (!tablas || tablas.includes(t.tabla)) && (!resultados || resultados.includes(t.id)))) return false;
    }
    const intenciones = aLista(cuando.intencion);
    if (intenciones && !intenciones.includes(N.interprete.idBase(e.interp && e.interp.intencion))) return false;   // «pregunta@basico» cuenta como «pregunta»
    const listas = aLista(cuando.lista);
    if (listas && !(principal && listas.includes(principal.lista))) return false;
    if (cuando.sin_involucrados && principal) return false;
    for (const [k, vs] of Object.entries(cuando.campos || {})) {
      const c = principal && principal.campos[k];
      if (!c || !aLista(vs).some((x) => (c.valorIds || [c.valorId]).includes(x))) return false;
    }
    return true;
  }

  // Cuántas condiciones pone una guía: las más específicas van primero.
  const especificidad = (g) => Object.keys(g.cuando || {}).length + Object.keys((g.cuando || {}).campos || {}).length;

  function preguntasGuia(contenido, e, principal, palabras, rastro) {
    const guias = ((contenido.interpretacion || {}).guias || []).filter((g) => cumple(g.cuando, e, principal, rastro, palabras));
    guias.sort((a, b) => especificidad(b) - especificidad(a));
    const camposTexto = {};
    if (principal) for (const [k, c] of Object.entries(principal.campos)) camposTexto[k] = c.valor;
    const ps = palabras.claves.map((c) => c.texto);
    const primera = (rastro.tiradas || [])[0];
    const ctx = {
      nombre: principal ? principal.nombre : "alguien", lista: principal ? principal.listaTexto : "",
      campos: camposTexto,
      palabras: palabras.tiradas.map((t) => t.texto).join(" / "), p1: ps[0] || "", p2: ps[1] || "", resultado: primera ? primera.texto : "",
    };
    const res = [];
    for (const g of guias) {
      for (const q of g.preguntas || []) {
        let t;
        try { t = String(E.interpolate(q, ctx)).trim(); } catch (err) { t = ""; }
        if (t && !res.includes(t)) res.push(t);
      }
    }
    return res.slice(0, MAX_PREGUNTAS);
  }

  // ---------- Ganchos ----------

  // Cruza lo más relevante con las palabras de la tirada usando las plantillas del paquete (`interpretacion.ganchos`).
  // No interpreta: arma preguntas concretas del tipo «¿cómo entra «Descubrir» en la enemistad entre A y B?». Sin azar: cada dato
  // relevante da un gancho, con las palabras y las plantillas en rotación (así no cambian al repintar).
  function cumpleGancho(cuando, c) {
    if (!cuando) return true;
    const rels = aLista(cuando.relacion);
    if (rels && !rels.includes(c.rel.tipo)) return false;
    const tipos = aLista(cuando.conexion_tipo);
    if (tipos && !(c.rel.tipo === "conexion" && tipos.map(U.normalizeText).includes(U.normalizeText(c.rel.conTipo)))) return false;
    const listas = aLista(cuando.lista);
    if (listas && !listas.includes(c.lista)) return false;
    return true;
  }

  function armarGanchos(contenido, relevantes, principal, unidades, max) {
    const guias = (contenido.interpretacion || {}).ganchos || [];
    if (!guias.length || !unidades.length || max < 1) return [];
    const res = [];
    let j = 0;
    for (const c of relevantes) {
      if (c.tipo !== "elemento" || !c.rel || c.cerrado) continue;
      const g = guias.filter((x) => cumpleGancho(x.cuando, c)).sort((a, b) => especificidad(b) - especificidad(a))[0];
      if (!g || !Array.isArray(g.plantillas) || !g.plantillas.length) continue;
      const palabra = unidades[j % unidades.length];
      const tipo = U.normalizeText(c.rel.conTipo || "");
      const ctx = {
        nombre: principal ? principal.nombre : "alguien", otro: c.nombre, lista: c.listaTexto, palabra, palabras: unidades.join(" / "),
        p1: unidades[0] || "", p2: unidades[1] || "", tipo: tipo === "otro" ? "" : tipo, fuerza: c.rel.fuerza || 0,
      };
      let texto;
      try { texto = String(E.interpolate(g.plantillas[j % g.plantillas.length], ctx)).trim(); } catch (err) { texto = ""; }
      if (!texto) continue;
      res.push({ texto, lista: c.lista, id: c.id, nombre: c.nombre, palabra });
      j++;
      if (res.length >= max) break;
    }
    return res;
  }

  // ---------- Armado ----------

  const nombreLista = (contenido, l) => (contenido.estado.listas[l] || {}).texto || l;
  const claveEl = (lista, id) => lista + ":" + id;

  // Junta todas las pistas de una entrada del diario (una jugada). `opcionesPesos`: los pesos que el jugador ajustó (ver PESOS).
  P.armar = function (partida, contenido, e, opcionesPesos) {
    const CX = N.connections;
    const W = pesosDe(opcionesPesos);
    const rastro = rastroDe(contenido, e);
    const lineas = (e.lineas || []).filter((l) => l.tipo !== "aviso");
    const palabras = palabrasDeResultado(rastro);

    // Quiénes están involucrados: lo que eligió el sorteo y lo que nombra el texto, el resultado o la interpretación del jugador.
    const todoTexto = [e.texto || ""].concat((e.lineas || []).map(textoLinea), e.significado || "").join("\n");
    const todasCx = CX ? CX.all(partida, contenido) : [];
    const vistos = new Set(), inv = [];
    const sumar = (lista, el) => {
      const k = claveEl(lista, el.id);
      if (vistos.has(k)) return;
      vistos.add(k);
      inv.push(fichaDe(partida, contenido, lista, el, todasCx));
    };
    for (const x of rastro.elegidos || []) { const el = partida.list(x.lista).find((y) => (x.id ? y.id === x.id : y.nombre === x.nombre)); if (el) sumar(x.lista, el); }
    for (const n of P.nombradosEn(partida, contenido, todoTexto)) sumar(n.lista, n.el);
    const principal = inv[0] || null;
    const yaInv = new Set(inv.map((f) => claveEl(f.lista, f.id)));

    // La escena, hasta este punto: qué se nombró y cuándo (el último mensaje es el más cercano).
    const mensajes = mensajesEscena(partida, e);
    const menciones = new Map();   // clave → { lista, id, nombre, cerrado, ultimo (distancia al último mensaje), veces }
    mensajes.forEach((m, i) => {
      const distancia = mensajes.length - 1 - i;
      for (const n of P.nombradosEn(partida, contenido, textoMensaje(m))) {
        const k = claveEl(n.lista, n.el.id);
        const x = menciones.get(k) || { lista: n.lista, id: n.el.id, nombre: n.el.nombre, cerrado: !!n.el.cerrado, ultimo: Infinity, veces: 0, puntos: 0 };
        x.ultimo = Math.min(x.ultimo, distancia);
        x.veces++;
        x.puntos += W.escena * Math.pow(W.decaimiento, distancia);
        menciones.set(k, x);
      }
    });
    const nombradosEscena = Array.from(menciones.values()).filter((x) => !yaInv.has(claveEl(x.lista, x.id)))
      .map((x) => ({ lista: x.lista, id: x.id, nombre: x.nombre, listaTexto: nombreLista(contenido, x.lista), cerrado: x.cerrado }));

    // Cruces por parecido de palabras.
    const cruces = [];
    if (palabras.claves.length && W.palabra > 0) {
      for (const c of corpus(partida, contenido, e, inv, mensajes)) {
        const hallazgos = buscarClaves(palabras.claves, c.texto);
        if (hallazgos.length) cruces.push(Object.assign({}, c, { hallazgos }));
      }
      cruces.sort((a, b) => b.hallazgos.length - a.hallazgos.length || a.orden - b.orden);
    }

    // Abiertos relacionados: conectados con los involucrados, nombrados en la escena o con un cruce (sin repetir a los involucrados).
    const rel = new Map();
    const sumarRel = (lista, id, nombre, motivo) => {
      const k = claveEl(lista, id);
      if (yaInv.has(k)) return;
      const el = partida.list(lista).find((y) => y.id === id);
      if (!el || el.cerrado) return;
      if (!rel.has(k)) rel.set(k, { lista, listaTexto: nombreLista(contenido, lista), id, nombre, motivos: [] });
      if (!rel.get(k).motivos.includes(motivo)) rel.get(k).motivos.push(motivo);
    };
    for (const f of inv) for (const c of f.conexiones) sumarRel(c.lista, c.id, c.nombre, T("pistas.conectado_con", { nombre: f.nombre }));
    for (const n of nombradosEscena) sumarRel(n.lista, n.id, n.nombre, T("pistas.nombrado_en_la_escena"));
    for (const c of cruces) if (c.ref) sumarRel(c.ref.lista, c.ref.id, c.ref.nombre, T("pistas.coincide_con_las_palabras"));
    const relacionados = Array.from(rel.values());
    const marcados = new Set(relacionados.map((r) => claveEl(r.lista, r.id)));
    const otros = [];
    for (const { lista, el } of elementosActivos(partida, contenido)) {
      const k = claveEl(lista, el.id);
      if (el.cerrado || yaInv.has(k) || marcados.has(k)) continue;
      let g = otros.find((x) => x.lista === lista);
      if (!g) otros.push(g = { lista, listaTexto: nombreLista(contenido, lista), nombres: [] });
      g.nombres.push(el.nombre);
    }

    // ---- Qué pesa más ----
    // Cada elemento suma puntos por: ser el involucrado principal o uno más, estar conectado con ellos (según la intensidad),
    // haberse nombrado en la escena (más si fue hace poco) y coincidir con las palabras. Las notas de Contexto, por nombrar
    // a los involucrados y coincidir con las palabras. Los pesos son ajustables.
    const cand = new Map();
    const PRIORIDAD_REL = { principal: 4, involucrado: 3, conexion: 2, escena: 1 };
    const fijarRel = (c, rel) => {
      const a = c.rel, pa = a ? PRIORIDAD_REL[a.tipo] : 0, pb = PRIORIDAD_REL[rel.tipo];
      if (!a || pb > pa || (pb === pa && rel.tipo === "conexion" && rel.fuerza > a.fuerza)) c.rel = rel;
    };
    const dar = (lista, id, nombre, pts, motivo, extra, rel) => {
      const k = claveEl(lista, id);
      let c = cand.get(k);
      if (!c) cand.set(k, c = Object.assign({ tipo: "elemento", lista, id, nombre, listaTexto: nombreLista(contenido, lista), puntaje: 0, motivos: [], fragmento: "" }, extra || {}));
      c.puntaje += pts;
      if (motivo && !c.motivos.includes(motivo)) c.motivos.push(motivo);
      if (rel) fijarRel(c, rel);
      return c;
    };
    for (const f of inv) {
      const c = dar(f.lista, f.id, f.nombre, f === principal ? W.principal : W.involucrado, f === principal ? T("pistas.involucrado_principal") : "involucrado", { cerrado: f.cerrado }, { tipo: f === principal ? "principal" : "involucrado" });
      c.campos = Object.values(f.campos).map((x) => x.texto + ": " + x.valor);
    }
    for (const f of inv) {
      for (const cx of f.conexiones) {
        if (cx.cerrado) continue;
        dar(cx.lista, cx.id, cx.nombre, W.conexion * cx.fuerza, (cx.tipo ? T("pistas.de_2", { tipo: cx.tipo }) + " " : T("pistas.conectado_con_2") + " ") + f.nombre + " (" + cx.fuerza + "/5)", null, { tipo: "conexion", con: f.nombre, conTipo: cx.tipo || "", fuerza: cx.fuerza });
      }
    }
    for (const m of menciones.values()) {
      if (m.cerrado) continue;
      const tope = Math.max(W.escena, W.escena * 1.6);
      const quedo = m.ultimo === 0 ? T("pistas.nombrado_en_el_mensaje_anterior") : T("pistas.nombrado_hace_mensajes", { x: (m.ultimo + 1) });
      dar(m.lista, m.id, m.nombre, Math.min(m.puntos, tope), quedo + (m.veces > 1 ? " " + T("pistas.veces_en_la_escena", { veces: m.veces }) : ""), null, { tipo: "escena", distancia: m.ultimo });
    }
    for (const c of cruces) {
      if (!c.ref) continue;
      const x = dar(c.ref.lista, c.ref.id, c.ref.nombre, Math.min(c.hallazgos.length, 2) * W.palabra, T("pistas.coincide_con") + " " + c.hallazgos.map((h) => N.language.quotes(h.clave)).join(", "));
      if (!x.fragmento && !c.esNombre) x.fragmento = c.hallazgos[0].fragmento;
    }
    const ahora = Array.from(cand.values());
    // Un elemento sin fragmento por coincidencia muestra el comienzo de sus notas o su último registro.
    for (const c of ahora) {
      if (c.fragmento) continue;
      const el = partida.list(c.lista).find((y) => y.id === c.id);
      const base = el && (N.Partida.textoNotas(el) || ((el.registro || []).slice(-1)[0] || {}).texto);
      if (base) c.fragmento = recortar(String(base).replace(/\s+/g, " ").trim(), 170);
    }

    // Contexto: las notas que nombran a un involucrado o a algo importante, o que coinciden con las palabras. Se muestran
    // los fragmentos (las frases que nombran o coinciden), no la nota entera; de las demás, solo el título.
    const importan = new Set(Array.from(cand.values()).filter((c) => c.puntaje >= W.conexion * 2).map((c) => claveEl(c.lista, c.id)));
    for (const k of yaInv) importan.add(k);
    const buscados = inv.map((f) => f.nombre).concat(Array.from(cand.values()).sort((a, b) => b.puntaje - a.puntaje).slice(0, W.cantidad).map((c) => c.nombre));
    const conCruce = new Map(cruces.filter((c) => c.nota).map((c) => [c.nota, c]));
    const ctxRel = [], ctxOtras = [];
    for (const n of partida.notasContexto()) {
      // Una nota vacía (ej. la de una escena recién empezada, que solo tiene el título) no aporta nada.
      if (!partida.textoNota(n)) continue;
      const completo = (n.titulo || "") + "\n" + partida.textoNota(n);
      const nombrados = P.nombradosEn(partida, contenido, completo).filter((x) => importan.has(claveEl(x.lista, x.el.id)));
      const hit = conCruce.get(n.id);
      const nombraInv = nombrados.filter((x) => yaInv.has(claveEl(x.lista, x.el.id)));
      if (!nombrados.length && !hit) { ctxOtras.push({ id: n.id, titulo: n.titulo || T("pistas.sin_titulo") }); continue; }
      const pts = nombraInv.length * W.nota + nombrados.length * (W.nota / 2) + (hit ? hit.hallazgos.length * W.palabra : 0);
      const motivos = [];
      if (nombraInv.length) motivos.push(T("pistas.nombra_a", { nombraInv: nombraInv.map((x) => x.el.nombre).join(", ") }));
      else if (nombrados.length) motivos.push(T("pistas.nombra_a_2", { nombrados: nombrados.map((x) => x.el.nombre).join(", ") }));
      if (hit) motivos.push(T("pistas.coincide_con") + " " + hit.hallazgos.map((h) => N.language.quotes(h.clave)).join(", "));
      const frag = fragmentosDe(partida.textoNota(n), buscados.concat(palabras.claves.map((c) => c.texto)));
      ctxRel.push({ id: n.id, titulo: n.titulo || T("pistas.sin_titulo"), texto: partida.textoNota(n), fragmento: frag, motivo: motivos.join(" · "), puntaje: pts });
    }
    ctxRel.sort((a, b) => b.puntaje - a.puntaje);
    for (const n of ctxRel) cand.set("nota:" + n.id, { tipo: "nota", id: n.id, nombre: n.titulo, listaTexto: T("pistas.contexto_2"), puntaje: n.puntaje, motivos: [n.motivo], fragmento: n.fragmento });

    const todos = Array.from(cand.values()).filter((c) => c.puntaje > 0).sort((a, b) => b.puntaje - a.puntaje);
    const relevantes = todos.slice(0, W.cantidad).map((c) => Object.assign({}, c, { puntaje: Math.round(c.puntaje) }));

    const preguntas = preguntasGuia(contenido, e, principal, palabras, rastro);
    const unidades = (rastro.tiradas || []).filter((t) => t.palabras).map((t) => t.texto);
    const ganchos = armarGanchos(contenido, relevantes, principal, unidades, W.ganchos);
    const inspiracion = [];
    for (const t of ((contenido.interpretacion || {}).inspiracion || [])) {
      const i = contenido.interprete.atajos.findIndex((a) => a.texto === t);
      if (i >= 0) inspiracion.push({ texto: t, atajo: i });
    }

    return {
      entrada: e.id,
      salio: {
        jugador: (e.texto || "").trim(), etiqueta: String(e.interpretacion || "").trim(),
        tiradas: rastro.tiradas || [], reconstruido: !!rastro.reconstruido,
        lineas: lineas.map((l) => ({ tipo: l.tipo, texto: textoLinea(l) })).filter((l) => l.texto),
        palabras: palabras.tiradas.map((t) => t.texto),
        notasDeTabla: Array.from(new Set((rastro.tiradas || []).map((t) => t.nota).filter(Boolean))),
        significado: e.significado || "",
      },
      relevantes, relevantesTotal: todos.length, ganchos,
      involucrados: inv, principal: principal ? { lista: principal.lista, id: principal.id, nombre: principal.nombre } : null,
      escena: { numero: e.escena, mensajes, nombrados: nombradosEscena },
      cruces: cruces.slice(0, MAX_CRUCES), crucesTotal: cruces.length, sinPalabras: !palabras.claves.length,
      relacionados, otros,
      contexto: { relacionadas: ctxRel, otras: ctxOtras },
      preguntas, inspiracion,
    };
  };

  // ---------- Texto plano (para copiar; más adelante, entrada de la IA) ----------

  P.aTexto = function (d) {
    const L = [];
    const r = (n, c) => (n ? "" : c);
    L.push(T("pistas.pistas_para_interpretar"));
    L.push("");
    L.push(T("pistas.lo_que_salio"));
    if (d.salio.jugador) L.push(T("pistas.jugador", { jugador: d.salio.jugador }));
    if (d.salio.etiqueta) L.push(T("pistas.tirada", { etiqueta: d.salio.etiqueta }));
    for (const l of d.salio.lineas) L.push((l.tipo === "mecanico" ? "· " + T("pistas.dados") + " " : l.tipo === "ayuda" ? "· " + T("pistas.nota_2") + " " : "· ") + l.texto);
    for (const n of d.salio.notasDeTabla) if (!d.salio.lineas.some((l) => l.texto === n)) L.push("· " + T("pistas.nota_3", { n }));
    if (d.salio.palabras.length) L.push(T("pistas.palabras_para_interpretar", { palabras: d.salio.palabras.join(" / ") }));
    if (d.salio.significado) L.push(T("pistas.interpretacion_del_jugador", { significado: d.salio.significado.replace(/\s+/g, " ") }));
    L.push("");
    L.push(T("pistas.lo_mas_relevante_de_mas_a") + r(d.relevantes.length, T("pistas.nada_en_particular")));
    d.relevantes.forEach((x, i) => {
      L.push((i + 1) + ". " + x.nombre + " (" + x.listaTexto + ") — " + x.motivos.join("; "));
      if (x.fragmento) L.push("    " + x.fragmento.replace(/\s+/g, " "));
    });
    L.push("");
    if (d.ganchos.length) {
      L.push(T("pistas.ganchos_puntos_de_partida_no_respuestas"));
      for (const g of d.ganchos) L.push("· " + g.texto);
      L.push("");
    }
    L.push(T("pistas.involucrados", { r: r(d.involucrados.length, T("pistas.ninguno")) }));
    for (const f of d.involucrados) {
      const cs = Object.values(f.campos).map((c) => c.texto + ": " + c.valor);
      L.push("· " + f.nombre + " (" + f.listaTexto + (f.cerrado ? T("pistas.tachado") : "") + ")" + (cs.length ? " — " + cs.join("; ") : ""));
      if (f.notas) L.push("    " + T("pistas.notas", { notas: f.notas.replace(/\s+/g, " ") }));
      if (f.registro.length) L.push("    " + T("pistas.registro", { x: (f.registroTotal > f.registro.length ? " " + T("pistas.ultimas_de", { nRegistro: f.registro.length, registroTotal: f.registroTotal }) : "") }) + " " + f.registro.map((x) => x.replace(/\s+/g, " ")).join(" | "));
      for (const c of f.conexiones) L.push("    " + T("pistas.conexion_intensidad_5", { nombre: c.nombre, listaTexto: c.listaTexto, x: (c.cerrado ? T("pistas.tachado") : ""), x2: (c.tipo ? " · " + c.tipo : ""), fuerza: c.fuerza }) + (c.nota ? " · " + c.nota : ""));
    }
    L.push("");
    L.push(T("pistas.escena_mensajes_hasta_aca", { x: (d.escena.numero || T("pistas.sin_escena")), nMensajes: d.escena.mensajes.length }));
    for (const m of d.escena.mensajes) L.push("· " + textoMensaje(m).replace(/\s+/g, " "));
    L.push("");
    if (d.relacionados.length) {
      L.push(T("pistas.abiertos_relacionados"));
      for (const x of d.relacionados) L.push("· " + x.nombre + " (" + x.listaTexto + ") — " + x.motivos.join(", "));
      L.push("");
    }
    L.push(T("pistas.contexto_3"));
    for (const n of d.contexto.relacionadas) L.push("· " + n.titulo + " (" + n.motivo + "): " + (n.fragmento || n.texto).replace(/\s+/g, " "));
    if (d.contexto.otras.length) L.push(T("pistas.otras_notas_solo_titulo") + " " + d.contexto.otras.map((n) => n.titulo).join(", "));
    if (!d.contexto.relacionadas.length && !d.contexto.otras.length) L.push(T("pistas.sin_notas"));
    if (d.otros.length) {
      L.push("");
      L.push(T("pistas.otros_abiertos"));
      for (const g of d.otros) L.push(g.listaTexto + ": " + g.nombres.join(", "));
    }
    if (d.preguntas.length) {
      L.push("");
      L.push(T("pistas.preguntas_guia"));
      for (const q of d.preguntas) L.push("· " + q);
    }
    return L.join("\n");
  };

  N.pistas = P;
})(Narrador);
