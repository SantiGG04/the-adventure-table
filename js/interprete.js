// Intérprete por patrones: convierte el texto libre en una intención con parámetros.
// Las reglas (patrones, sinónimos, atajos, sugerencias) vienen de los paquetes; el resultado
// se muestra como etiqueta editable para que el jugador lo corrija.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;

  // Intención siempre disponible: anotar en el diario sin tirar nada.
  const NOTA = { id: "nota", texto: T("interprete.nota_sin_tirar"), procedimiento: null, patrones: [], repetible: false };

  // Caracteres que separan un atajo del resto del texto.
  const BORDE = "\\s¿?¡!.,;:()";

  function intenciones(c) {
    const lista = c.interprete.intenciones.slice();
    if (!lista.some((i) => i.id === NOTA.id)) lista.push(NOTA);
    return lista;
  }

  // Busca `frase` como palabra completa dentro de `texto` (ambos normalizados).
  function contienePalabras(texto, frase) {
    if (!frase) return false;
    const f = frase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9ñ])" + f + "([^a-z0-9ñ]|$)").test(texto);
  }

  // De una lista de candidatos { id, frases[] }, el que tenga la frase más larga presente en el texto.
  function mejorCoincidencia(texto, candidatos) {
    let mejor = null, largo = 0;
    for (const c of candidatos) {
      for (const f of c.frases) {
        const n = U.normalizeText(f);
        if (n.length > largo && contienePalabras(texto, n)) { mejor = c.id; largo = n.length; }
      }
    }
    return mejor;
  }

  // Patrones de una intención; con `temas: true` también los `temas` de todas las tablas.
  function patronesDe(it, c) {
    const lista = (it.patrones || []).slice();
    if (it.temas) for (const t of Object.values(c.tablas)) lista.push(...(t.temas || []));
    return lista;
  }

  // La tabla cuyo `temas` coincide con el texto (normalizado). Gana el tema que aparece primero en la
  // frase (el primer grupo entre paréntesis del patrón, si tiene); si empatan, el más largo.
  // Así "¿Cómo es el animal del bosque?" → animal, y "¿Cómo es la casa noble?" → casa noble (no casa).
  function tablaPorTemas(norm, c) {
    return tablasPorTemas(norm, c)[0] || null;
  }

  // Todas las tablas cuyo `temas` coincide, de la que mejor encaja a la que menos (mismo criterio que tablaPorTemas).
  function tablasPorTemas(norm, c) {
    const res = [];
    // Si dos tablas empatan, gana la del paquete con más prioridad (el último de la lista, como en todo lo demás):
    // así, la tabla de un paquete propio le gana a la de otro que está más abajo.
    const orden = (c.paquetes || []).map((p) => p.id);
    for (const t of Object.values(c.tablas)) {
      let inicio = Infinity, largo = 0;
      for (const p of t.temas || []) {
        let re;
        try { re = new RegExp(p, "d"); } catch (e) { continue; }
        const m = re.exec(norm);
        if (!m) continue;
        const [a, b] = m.indices[1] || m.indices[0];
        if (a < inicio || (a === inicio && b - a > largo)) { inicio = a; largo = b - a; }
      }
      if (inicio !== Infinity) res.push({ id: t.id, inicio, largo, prio: orden.indexOf(t.paquete) });
    }
    res.sort((x, y) => x.inicio - y.inicio || y.largo - x.largo || y.prio - x.prio); // estable: los demás empates quedan como estaban
    return res.map((x) => x.id);
  }

  function buscarEje(c, ref) {
    const [idTabla, idEje] = String(ref || "").split(".");
    const tabla = c.tablas[idTabla];
    return tabla && tabla.ejes ? tabla.ejes.find((e) => e.id === idEje) || null : null;
  }

  // Encuentra @PNJ, #lugar, etc. Prefiere nombres ya existentes (pueden tener espacios).
  function buscarMenciones(texto, c, partida) {
    const marcas = {};
    for (const [k, def] of Object.entries(c.estado.listas)) if (def.mencion) marcas[def.mencion] = k;
    const res = [];
    for (let i = 0; i < texto.length; i++) {
      const lista = marcas[texto[i]];
      if (!lista) continue;
      if (i > 0 && /[\p{L}\p{N}]/u.test(texto[i - 1])) continue; // ej. un mail
      const resto = texto.slice(i + 1);
      let nombre = null, existe = null;
      for (const el of partida.list(lista)) {
        // El nombre, o un alias (ej. el código de una casilla: #1307).
        for (const n of [el.nombre].concat(partida.aliasDe ? partida.aliasDe(lista, el) : [])) {
          if (n.length > (nombre ? nombre.length : 0) && U.normalizeText(resto.slice(0, n.length)) === U.normalizeText(n) && !/[\p{L}\p{N}]/u.test(resto[n.length] || "")) {
            nombre = resto.slice(0, n.length);
            existe = el;
          }
        }
      }
      if (!nombre) {
        const m = /^[\p{L}\p{N}_'-]+/u.exec(resto);
        if (!m) continue;
        nombre = m[0];
        existe = partida.find(lista, nombre.replace(/_/g, " "));
      }
      res.push({ marca: texto[i], lista, nombre: existe ? existe.nombre : nombre.replace(/_/g, " "), existe: existe || null, desde: i, hasta: i + 1 + nombre.length });
      i += nombre.length;
    }
    return res;
  }

  // Texto sin marcadores ni signos de apertura (`base`), normalizado (`norm`, mismo largo)
  // y con cada mención reemplazada por su marca (`plantilla`, para comparar frases parecidas).
  function textoBase(texto, c, partida) {
    const menciones = buscarMenciones(texto, c, partida);
    let base = "", plantilla = "", ultimo = 0;
    for (const m of menciones) {
      base += texto.slice(ultimo, m.desde) + m.nombre;
      plantilla += texto.slice(ultimo, m.desde) + m.marca;
      ultimo = m.hasta;
    }
    base += texto.slice(ultimo);
    plantilla += texto.slice(ultimo);
    base = base.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim();
    return { base, norm: U.normalizeText(base), plantilla, menciones };
  }

  // Lo que reconocen los patrones de sugerencia del paquete: [{ lista, nombre }] (con las mayúsculas del jugador).
  function capturasSugerencia(base, norm, c) {
    const res = [];
    for (const s of c.interprete.sugerencias) {
      if (!c.estado.listas[s.lista]) continue;
      let re;
      try { re = new RegExp(s.patron, "gdu"); } catch (e) { continue; }
      let m;
      while ((m = re.exec(norm))) {
        if (m[0] === "") { re.lastIndex++; continue; }
        const [a, b] = m.indices[1] || m.indices[0];
        res.push({ lista: s.lista, nombre: base.slice(a, b) });
      }
    }
    return res;
  }

  function listaDeMarca(marca, c) {
    return Object.keys(c.estado.listas).find((k) => c.estado.listas[k].mencion === marca) || null;
  }

  // El último nombre mencionado de la lista de esa marca (ej. el último PNJ con el que se habló).
  // Lo que se usa cuando no se nombró nada. Con `aqui`, primero dónde estás en el mapa (el 📍); si no, el último
  // mencionado. Con `subir` y `hasta` (ej. "dentro" y "tamano"), sube de una posada al pueblo donde está.
  function ultimoMencionado(marca, c, partida, def) {
    const lista = listaDeMarca(marca, c);
    if (!lista) return null;
    const d = def || {};
    let el = d.aqui && partida.ubicacion ? partida.ubicacion(lista) : null;
    const nombre = el ? null : partida.datos.ultimos ? partida.datos.ultimos[lista] || null : null;
    if (!el && nombre) el = partida.find(lista, nombre);
    if (el && d.subir && d.hasta) el = partida.subir(lista, el, d.subir, d.hasta);
    // Con `filtro` ({ campo, valores }, ej. solo los marcadores de subtipo «conflicto»): si el último mencionado no lo
    // cumple, vale el más nuevo sin tachar que sí lo cumple (o nada).
    if (d.filtro && d.filtro.campo) {
      const ldef = (c.estado.listas || {})[lista];
      const cumple = (x) => (d.filtro.valores || []).map(String).includes(N.paquetes.valorCampo(ldef, x.campos, d.filtro.campo));
      if (!el || !cumple(el)) el = partida.activos(lista).filter(cumple).pop() || null;
      return el ? partida.nombreUnico(lista, el) : null;
    }
    return el ? partida.nombreUnico(lista, el) : nombre;
  }

  // Alguien nombrado sin marca ("hablo con Brakk", "hablo con el herrero"): un nombre de la lista
  // que aparezca en el texto (el más largo) o, si no, lo que capture un patrón de sugerencia de esa lista.
  function nombreSinMarca(marca, base, norm, c, partida) {
    const lista = listaDeMarca(marca, c);
    if (!lista) return null;
    const nombres = partida.list(lista).map((e) => e.nombre).sort((a, b) => b.length - a.length);
    const conocido = nombres.find((n) => contienePalabras(norm, U.normalizeText(n)));
    if (conocido) return conocido;
    const capturado = capturasSugerencia(base, norm, c).find((x) => x.lista === lista);
    return capturado ? capturado.nombre : null;
  }

  const I = {};

  I.intents = intenciones;

  // Busca una intención por id. Con `paquete` (el del botón que la pide), si dos paquetes tienen una con ese id, usa
  // la del propio paquete o, si no tiene, la de los paquetes que requiere (el de más prioridad); si no, la que gana.
  // Así el botón «Pregunta de sí o no» del Básico usa la del Básico aunque otro paquete, más arriba, tenga otra.
  // Un id «x@paquete» (una tirada guardada) cuyo paquete ya no está activo vuelve a la intención `x` que gane.
  I.find = function (c, id, paquete) {
    if (!id) return null;
    const todas = intenciones(c);
    const base = (i) => i.base || i.id;
    if (paquete) {
      const propia = todas.find((i) => base(i) === id && i.paquete === paquete);
      if (propia) return propia;
      const pk = (c.paquetes || []).find((p) => p.id === paquete);
      const req = (pk && pk.requiere) || [];
      const orden = (i) => (c.paquetes || []).findIndex((p) => p.id === i.paquete);
      const deReq = todas.filter((i) => base(i) === id && req.includes(i.paquete)).sort((a, b) => orden(b) - orden(a));
      if (deReq.length) return deReq[0];
    }
    const exacta = todas.find((i) => i.id === id);
    if (exacta) return exacta;
    const k = String(id).indexOf("@");
    return k > 0 ? todas.find((i) => i.id === id.slice(0, k)) || null : null;
  };
  // El id sin el «@paquete» de una intención a la sombra (para comparar con lo que dicen los paquetes).
  I.idBase = (id) => { const s = String(id || ""), k = s.indexOf("@"); return k > 0 ? s.slice(0, k) : s; };
  I.menciones = buscarMenciones;

  // Elementos nombrados con su símbolo (ej. «!El pasado de Ilvar») que tienen una barra que se puede mover con una nota:
  // un campo «barra» con `al_mover` cuyo procedimiento existe y declara `nota_como`. Sin los tachados, sin repetir.
  // Devuelve [{ lista, id, nombre }]: la app ofrece mover esas barras usando la nota como texto del avance.
  I.marcadoresMovibles = function (texto, c, partida) {
    const res = [];
    for (const m of buscarMenciones(String(texto || ""), c, partida)) {
      const el = m.existe, def = c.estado.listas[m.lista];
      if (!el || el.cerrado || !def || res.some((x) => x.lista === m.lista && x.id === el.id)) continue;
      const movible = Object.values(def.campos || {}).some((cd) => cd && cd.tipo === "barra" && cd.al_mover && cd.al_mover.nota_como && c.procedimientos[cd.al_mover.procedimiento]);
      if (movible) res.push({ lista: m.lista, id: el.id, nombre: el.nombre });
    }
    return res;
  };
  I.tablaPorTemas = tablaPorTemas;

  // Para sugerir opciones a partir de una frase ya interpretada: la clave con la que se aprende
  // y las tablas cuyos temas coinciden (de la más cercana a la menos).
  I.key = function (texto, c, partida) {
    return U.questionKey(textoBase(texto, c, partida).plantilla);
  };
  I.tablasPorTemas = function (texto, c, partida) {
    return tablasPorTemas(textoBase(texto, c, partida).norm, c);
  };

  // Las tablas más cercanas a la frase, de la más a la menos (solo las que tienen algo en común), para sugerirlas
  // cuando no hay una frase corregida igual. No decide nada: el jugador elige. Cuenta, de más a menos:
  //  · que coincidan los `temas` de la tabla (la que mejor encaja, 10; las otras, 5);
  //  · cada una de sus `pistas` (palabras que empiezan igual que una de la frase), 3;
  //  · cada palabra de la frase que empieza como una del nombre, sinónimos o grupo de la tabla, 1.
  const SUELTAS = {
    es: new Set("como cual cuales donde cuando cuanto cuantos cuantas quien quienes porque para esta este esto esos esas puedo puede podria hace hago hacen tiene tienen hay tipo clase algo algun alguna".split(" ")),
    en: new Set("what which where when whose does this that these those there here have has with from into about like kind sort type some something anything could would should will your their they them".split(" ")),
  };
  I.tablasCercanas = function (texto, c, partida) {
    const norm = textoBase(texto, c, partida).norm;
    const temas = tablasPorTemas(norm, c);
    const sueltas = SUELTAS[c.idioma] || SUELTAS.es;
    const palabras = norm.split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4 && !sueltas.has(w));
    const empieza = (frase) => new RegExp("(^|[^a-z0-9ñ])" + frase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(norm);
    const res = [];
    for (const t of Object.values(c.tablas)) {
      let puntos = 0;
      const i = temas.indexOf(t.id);
      if (i >= 0) puntos += i === 0 ? 10 : 5;
      for (const p of t.pistas || []) if (empieza(U.normalizeText(p))) puntos += 3;
      const suyas = U.normalizeText([t.nombre, t.grupo || ""].concat(t.sinonimos || []).join(" ")).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4);
      for (const w of palabras) if (suyas.some((s) => s.startsWith(w.slice(0, 5)) && w.startsWith(s.slice(0, 5)))) puntos += 1;
      if (puntos > 0) res.push({ id: t.id, puntos });
    }
    res.sort((a, b) => b.puntos - a.puntos); // estable: a igual puntaje, el orden del paquete
    return res.map((x) => x.id);
  };

  // Atajos de los ejes (ej. "++" = Muy probable). Devuelve { atajo: { eje, valor, texto, otros } }.
  // Si el mismo atajo está en varios ejes (ej. la probabilidad de dos oráculos), el primero
  // da el texto y los demás van en `otros` ([{ eje, valor }]): al escribirlo, vale para todos.
  I.atajosDisponibles = function (c) {
    const res = {};
    const ejes = new Set();
    for (const it of c.interprete.intenciones) for (const def of Object.values(it.parametros || {})) if (def.eje) ejes.add(def.eje);
    if (c.interprete.fichas) ejes.add(c.interprete.fichas);
    for (const ref of ejes) {
      const eje = buscarEje(c, ref);
      for (const v of eje ? eje.valores : []) {
        for (const a of [].concat(v.atajo || [])) {
          if (!a) continue;
          if (!res[a]) res[a] = { eje: ref, valor: v.id, texto: v.texto, otros: [] };
          else if (res[a].eje !== ref && !res[a].otros.some((o) => o.eje === ref)) res[a].otros.push({ eje: ref, valor: v.id });
        }
      }
    }
    return res;
  };

  // Quita los atajos escritos como palabra suelta. Devuelve { texto, ejes: { "tabla.eje": valor } }.
  I.extraerAtajos = function (texto, c) {
    const atajos = I.atajosDisponibles(c);
    const lista = Object.keys(atajos).sort((a, b) => b.length - a.length);
    const ejes = {};
    if (!lista.length) return { texto, ejes };
    const alt = lista.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const re = new RegExp("(^|[" + BORDE + "])(" + alt + ")(?=$|[" + BORDE + "])", "gu");
    const limpio = texto.replace(re, (todo, antes, a) => {
      const at = atajos[a];
      for (const x of [at].concat(at.otros || [])) if (!(x.eje in ejes)) ejes[x.eje] = x.valor; // si hay dos en el mismo eje, gana el primero
      return antes;
    });
    return { texto: limpio.replace(/\s+([?.,;:]|!(?![\p{L}\p{N}_]))/gu, "$1").replace(/\s+/g, " ").trim(), ejes };
  };

  // Si el mensaje empieza con la marca de nota, devuelve el resto; si no, null.
  // Si la marca es la de una mención (# o @), tiene que ir seguida de un espacio:
  // así "# El guardia miente" es una nota y "#taberna" sigue siendo un lugar.
  I.noteMark = function (texto, marca) {
    if (!marca) return null;
    const t = String(texto).trimStart();
    if (!t.startsWith(marca)) return null;
    const resto = t.slice(marca.length);
    if (/^\s/.test(resto)) return resto.trim() || null;
    return /^[#@!%]/.test(marca) ? null : (resto.trim() || null);
  };

  // Separa una afirmación previa de la pregunta: "Ok, estoy en un coliseo, ¿soy un peleador?"
  // → { contexto: "Ok, estoy en un coliseo", pregunta: "¿soy un peleador?" }.
  // Sin «¿», la pregunta es la última oración. En inglés, además, lo que sigue a una coma si empieza como una pregunta
  // ("I'm at the harbor, are there any guards?"). `idioma`: el de la partida.
  const ABRE_PREGUNTA = { en: "(?:am|is|are|was|were|do|does|did|can|could|will|would|should|has|have|had|(?:is|are|do|does|did|ca|wo)n['’]t|who|what|where|when|why|how|which|whose)\\b" };
  const NO_SE_CORTA = { en: "(?:if|while|once|after|before|since|because)\\b" };   // «If I climb, will they see me?» es una sola cosa
  I.separar = function (texto, idioma) {
    const t = String(texto).trim();
    let corte = t.indexOf("¿");
    if (corte < 0) {
      const q = t.indexOf("?");
      if (q < 0) return { contexto: "", pregunta: t };
      const antes = t.slice(0, q);
      const fin = Math.max(antes.lastIndexOf(". "), antes.lastIndexOf("! "));
      corte = fin < 0 ? -1 : fin + 2;
      const abre = ABRE_PREGUNTA[idioma], oracion = t.slice(Math.max(corte, 0), q);
      const m = abre && !new RegExp("^(?:" + abre + "|" + NO_SE_CORTA[idioma] + ")", "i").test(oracion) && new RegExp(", (?:(?:and|but|so|then) )?(?=" + abre + ")", "i").exec(oracion);
      if (m) corte = Math.max(corte, 0) + m.index + m[0].length;
    }
    if (corte <= 0) return { contexto: "", pregunta: t };
    const contexto = t.slice(0, corte).replace(/[\s,;:.\-–—]+$/u, "").trim();
    if (!/[\p{L}\p{N}]/u.test(contexto)) return { contexto: "", pregunta: t };
    return { contexto, pregunta: t.slice(corte).trim() };
  };

  // Devuelve { texto, base, clave, intencion, parametros, menciones, ejes, aprendido, propuesta }.
  // opciones: { aprendizaje: objeto con buscar(clave, c) }.
  I.interpretar = function (textoOriginal, c, partida, opciones) {
    const op = opciones || {};
    const todas = intenciones(c);
    // Una intención `literal` (ej. las tiradas de dados con `"1d10+3`) se reconoce por su patrón sobre el texto tal cual:
    // no se le quitan los atajos de los ejes (un `+` o un `-` son parte de lo escrito) y ninguna otra intención compite.
    const textoLiteral = U.normalizeText(String(textoOriginal).trim());
    const literal = todas.find((it) => it.literal && !it.sombra && patronesDe(it, c).some((p) => { try { return new RegExp(p).test(textoLiteral); } catch (e) { return false; } }));
    const atajos = literal ? { texto: String(textoOriginal).trim(), ejes: {} } : I.extraerAtajos(textoOriginal, c);
    const { base, norm, plantilla, menciones } = textoBase(atajos.texto, c, partida);
    const clave = U.questionKey(plantilla);

    // Elegir intención por puntaje.
    let elegida = literal || null, mejor = 0;
    for (const it of literal ? [] : todas) {
      if (it.sombra) continue;   // lo escrito va a la intención que gana; las de otros paquetes son solo para sus botones
      let puntos = 0;
      for (const p of patronesDe(it, c)) {
        let re;
        try { re = new RegExp(p); } catch (e) { continue; }
        if (re.test(norm)) puntos += Number(it.peso) || 1;
      }
      if (puntos > mejor) { mejor = puntos; elegida = it; }
    }
    if (!elegida) elegida = todas.find((i) => i.id === c.interprete.por_defecto) || NOTA;

    // Una corrección anterior del jugador con una frase parecida manda sobre los patrones (no sobre una intención literal).
    const aprendido = !literal && op.aprendizaje ? op.aprendizaje.find(clave, c) : null;
    if (aprendido) elegida = todas.find((i) => i.id === aprendido.intencion) || elegida;

    const ejes = {};
    Object.assign(ejes, atajos.ejes);
    // Si la frase no se parece a ninguna corregida pero nombra algo ya corregido ("el cofre"), eso orienta
    // la tabla solo cuando los patrones no la deciden.
    const porPalabras = !aprendido && op.aprendizaje && op.aprendizaje.searchByWords ? op.aprendizaje.searchByWords(clave, c, elegida.id) : null;
    const parametros = I.params(elegida, base, norm, undefined, menciones, c, { ejes, fijos: aprendido ? aprendido.parametros : null, palabras: porPalabras ? porPalabras.parametros : null, partida });
    const usoPalabras = !!porPalabras && Object.entries(porPalabras.parametros).some(([k, v]) => parametros[k] === v);
    const res = { texto: textoOriginal, base, clave, intencion: elegida.id, parametros, menciones, ejes, aprendido: !!aprendido || usoPalabras };
    res.propuesta = I.resumenAprendible(res, c);
    return res;
  };

  // Calcula los parámetros de una intención (también se usa al corregirla a mano).
  // extra: { ejes: { "tabla.eje": valor } elegidos con atajo, fijos: { parametro: valor } aprendidos,
  //          partida: para las menciones `sin_marca` }.
  I.params = function (intencion, base, norm, patron, menciones, c, extra) {
    if (norm === undefined) norm = U.normalizeText(base);
    if (patron === undefined) {
      patron = null;
      for (const p of intencion.patrones || []) {
        let re;
        try { re = new RegExp(p); } catch (e) { continue; }
        if (re.test(norm)) { patron = re; break; }
      }
    }
    const ex = extra || {};
    const res = {};
    for (const [k, def] of Object.entries(intencion.parametros || {})) {
      if (def.eje) {
        const eje = buscarEje(c, def.eje);
        const elegido = ex.ejes && ex.ejes[def.eje];
        if (elegido && eje && eje.valores.some((v) => v.id === elegido)) { res[k] = elegido; continue; }
        // Si un valor declara sinónimos, solo cuentan esos (el nombre suelto puede dar falsos positivos).
        const candidatos = eje ? eje.valores.map((v) => ({ id: v.id, frases: v.sinonimos || [v.texto] })) : [];
        res[k] = mejorCoincidencia(norm, candidatos) || def.defecto || null;
      } else if (def.resto) {
        let r = base;
        if (patron) {
          const m = patron.exec(norm);
          if (m && m.index === 0) r = base.slice(m[0].length);
        }
        res[k] = r.replace(/^[\s:,.-]+/, "").trim();
      } else if (def.mencion) {
        const m = menciones.find((x) => x.marca === def.mencion);
        const sinMarca = !m && def.sin_marca && ex.partida ? nombreSinMarca(def.mencion, base, norm, c, ex.partida) : null;
        const ultimo = !m && !sinMarca && def.ultimo && ex.partida ? ultimoMencionado(def.mencion, c, ex.partida, def) : null;
        res[k] = m ? m.nombre : sinMarca || ultimo || def.defecto || null;
      } else if (def.catalogo) {
        const fijo = ex.fijos && ex.fijos[k];
        if (fijo && (c.tablas[fijo] || c.procedimientos[fijo])) { res[k] = fijo; continue; }
        const porPalabra = ex.palabras && ex.palabras[k] && (c.tablas[ex.palabras[k]] || c.procedimientos[ex.palabras[k]]) ? ex.palabras[k] : null;
        if (def.temas) { res[k] = tablaPorTemas(norm, c) || porPalabra || def.defecto || null; continue; }
        const candidatos = [];
        for (const t of Object.values(c.tablas)) candidatos.push({ id: t.id, frases: [t.nombre].concat(t.sinonimos || []) });
        for (const p of Object.values(c.procedimientos)) if (p.sinonimos) candidatos.push({ id: p.id, frases: (p.nombre ? [p.nombre] : []).concat(p.sinonimos) });
        res[k] = mejorCoincidencia(norm, candidatos) || porPalabra || def.defecto || null;
      } else if (def.defecto !== undefined) {
        res[k] = def.defecto;
      }
    }
    return res;
  };

  // Lo que se aprende de una corrección: la intención y los parámetros de catálogo (qué tabla).
  // La probabilidad no, porque depende de la situación.
  I.resumenAprendible = function (interp, c) {
    const it = intenciones(c).find((i) => i.id === interp.intencion);
    const parametros = {};
    for (const [k, def] of Object.entries((it && it.parametros) || {})) {
      if (def.catalogo && interp.parametros[k]) parametros[k] = interp.parametros[k];
    }
    return { intencion: interp.intencion, parametros };
  };

  // El procedimiento a ejecutar para una intención con sus parámetros (puede ser "{catalogo}").
  I.procedimiento = function (intencion, parametros) {
    if (!intencion || !intencion.procedimiento) return null;
    return N.expressions.interpolate(intencion.procedimiento, Object.assign(Object.create(null), parametros));
  };

  // Qué conviene anotar en las listas: menciones desconocidas (@Brakk, #coliseo) y lo que reconozcan
  // los patrones de sugerencia del paquete ("estoy en un coliseo" → Lugares: coliseo).
  // Devuelve [{ lista, nombre }].
  I.sugerencias = function (texto, c, partida) {
    const { base, norm, menciones } = textoBase(I.extraerAtajos(texto, c).texto, c, partida);
    const res = [];
    const agregar = (lista, nombre) => {
      nombre = String(nombre || "").trim();
      if (!nombre || partida.find(lista, nombre)) return;
      if (res.some((s) => s.lista === lista && U.normalizeText(s.nombre) === U.normalizeText(nombre))) return;
      res.push({ lista, nombre });
    };
    for (const m of menciones) if (!m.existe) agregar(m.lista, m.nombre);
    for (const s of capturasSugerencia(base, norm, c)) {
      if (!menciones.some((x) => U.normalizeText(x.nombre) === U.normalizeText(s.nombre))) {
        const antes = res.length;
        agregar(s.lista, s.nombre);
        if (res.length > antes) res[res.length - 1].deFrase = true; // sale de un patrón de la frase, no de una mención explícita
      }
    }
    return res;
  };

  // Nombres que ya existen en las listas con marca (PNJs, lugares, hilos, PJs…) y aparecen en el texto SIN su marca:
  // devuelve el texto con la marca puesta delante y qué se marcó: { texto, marcas: [{ marca, lista, nombre }] }, o null si no hay nada.
  // No decide nada: solo propone. Se saltea los nombres de menos de 3 letras y los que están en más de una lista (ambiguos).
  I.sugerirMarcas = function (texto, c, partida) {
    texto = String(texto || "");
    const letra = (ch) => /[\p{L}\p{N}]/u.test(ch || "");
    const norm = Array.from(texto).map((ch) => (ch.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() || ch)[0]).join("");
    if (norm.length !== texto.length) return null; // letras fuera del plano básico: no se arriesga a desalinear
    const ocupado = buscarMenciones(texto, c, partida).map((m) => [m.desde, m.hasta]);
    const candidatos = [];
    for (const [lista, def] of Object.entries(c.estado.listas)) {
      if (!def.mencion) continue;
      for (const el of partida.list(lista)) {
        const n = U.normalizeText(el.nombre);
        if (n.length >= 3 && n.length === String(el.nombre).length) candidatos.push({ lista, marca: def.mencion, nombre: el.nombre, n });
      }
    }
    const listasDe = new Map();
    for (const x of candidatos) listasDe.set(x.n, new Set(listasDe.get(x.n) || []).add(x.lista));
    candidatos.sort((a, b) => b.n.length - a.n.length);
    const puestas = [];
    for (const x of candidatos) {
      if (listasDe.get(x.n).size > 1) continue;
      let desde = norm.indexOf(x.n);
      while (desde >= 0) {
        const hasta = desde + x.n.length;
        if (!letra(texto[desde - 1]) && !letra(texto[hasta]) && !/[@#!%]/.test(texto[desde - 1] || "") &&
            !ocupado.some(([a, b]) => desde < b && hasta > a)) {
          ocupado.push([desde, hasta]);
          puestas.push({ desde, marca: x.marca, lista: x.lista, nombre: x.nombre });
        }
        desde = norm.indexOf(x.n, desde + 1);
      }
    }
    if (!puestas.length) return null;
    puestas.sort((a, b) => b.desde - a.desde);
    let nuevo = texto;
    for (const p of puestas) nuevo = nuevo.slice(0, p.desde) + p.marca + nuevo.slice(p.desde);
    const marcas = [];
    for (const p of puestas.reverse()) if (!marcas.some((m) => m.lista === p.lista && m.nombre === p.nombre)) marcas.push({ marca: p.marca, lista: p.lista, nombre: p.nombre });
    return { texto: nuevo, marcas };
  };

  N.interprete = I;
})(Narrador);
