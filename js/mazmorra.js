// Mapa de una mazmorra: grilla de cuadrados (en la mazmorra del libro, 1 cuadrado = 3 m) donde van creciendo salas, pasillos
// y escaleras a medida que se tiran. Es del motor, no de un paquete: el paquete dice QUÉ se coloca (forma, medidas, salidas,
// giros) con el paso `colocar`; acá solo se reparten cuadrados. Nada de acá decide resultados: no tira dados.
//
// Se guarda en `partida.datos.mazmorras` → { actual: id, mapas: [mapa] }. Cada mapa:
//   { id, nombre, cursor: {x, y, d}, elementos: [...], salidas: [...], puertas: [...], sig, historial }
//  - `d` es la dirección: 0 = arriba, 1 = derecha, 2 = abajo, 3 = izquierda (y crece hacia abajo).
//  - el `cursor` es el cuadrado donde va a empezar lo próximo (y hacia dónde mira): sale de la última salida usada.
//  - `salidas` son las puertas sin usar: el cuadrado de afuera de la pared (x, y) y hacia dónde se sale (d).
//  - `elementos`: sala { forma, ancho, alto, d, celdas }, pasillo { celdas, d0, d1 } o escalera { celdas, d, conecta }.
//  - Niveles: cada nivel de una mazmorra es un mapa aparte. El del nivel de entrada no tiene `base`; los otros tienen
//    `base` (el id del mapa de entrada) y `nivel` (−1 = un nivel abajo, +1 = uno arriba). Una escalera que cambia de nivel
//    lleva `conecta: { mapa, el }` (el plano y la escalera del otro lado), y la de llegada, lo mismo al revés.
(function (N) {
  "use strict";

  const T = N.language.t;
  const M = {};
  M.DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const DIR = M.DIR;
  const MAX_LADO = 30, MAX_HISTORIAL = 25;
  const mod4 = (n) => ((n % 4) + 4) % 4;
  const entero = (v, min, max) => { const n = Math.round(Number(v)); return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min)); };
  const clave = (x, y) => x + "," + y;

  M.estado = function (datos) {
    if (!datos.mazmorras) datos.mazmorras = { actual: null, mapas: [] };
    return datos.mazmorras;
  };

  // Un mapa nuevo (queda como el actual). La entrada está en (0, 0) y se entra mirando hacia abajo.
  M.nuevo = function (datos, nombre, lugarId) {
    const st = M.estado(datos);
    const id = "mz" + (st.mapas.reduce((m, x) => Math.max(m, Number(String(x.id).slice(2)) || 0), 0) + 1);
    const mapa = { id, nombre: String(nombre || "").trim() || T("mazmorra.mazmorra", { x: (st.mapas.length + 1) }), cursor: { x: 0, y: 0, d: 2 }, elementos: [], salidas: [], puertas: [], sig: 1, historial: [], tramos: 1 };
    if (lugarId) mapa.lugar = lugarId;
    st.mapas.push(mapa);
    st.actual = id;
    return mapa;
  };

  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

  // El mapa de un lugar (la ficha de una mazmorra). Si ningún mapa está atado a ese lugar pero hay uno sin lugar con el mismo
  // nombre (el que abrió «Mazmorra nueva» antes de anotar el lugar), se ata a él. Sin `crear`, devuelve null si no hay.
  M.deLugar = function (datos, el, crear) {
    const st = M.estado(datos);
    // (El plano interior de un punto de interés, ver js/interior.js, no es el plano de su lugar como mazmorra.)
    let m = st.mapas.find((x) => x.lugar === el.id && !x.interior);
    if (!m) { m = st.mapas.find((x) => !x.lugar && !x.interior && norm(x.nombre) === norm(el.nombre)); if (m) m.lugar = el.id; }
    if (!m && crear) m = M.nuevo(datos, el.nombre, el.id);
    return m || null;
  };

  // Cuando lo último mencionado cambia a un lugar que tiene su mapa, las tiradas pasan a ese mapa (así, con varias mazmorras,
  // cada una recibe lo suyo). `mencionados` son los elementos de las listas que son «lo último» de cada una; `esMazmorra(el)` dice cuáles son mazmorras (esas abren su mapa si todavía no lo tienen).
  M.sincronizar = function (datos, mencionados, esMazmorra) {
    const st = M.estado(datos);
    for (const el of mencionados) {
      const m = el && M.deLugar(datos, el, !!(esMazmorra && esMazmorra(el)));
      if (!m) continue;
      if (st.visto !== el.id) {
        st.visto = el.id;
        const cur = M.buscar(datos, st.actual);
        if (!(cur && cur.base === m.id)) st.actual = m.id;   // si ya se está en otro nivel de esa mazmorra, se sigue ahí
      }
      return m;
    }
    return null;
  };

  // Al deshacer un mapa generado: quita los planos que nacieron en ese lote (y sus niveles), salvo los de una mazmorra que se conservó.
  M.quitarGenerados = function (datos, lote, existeLugar) {
    const st = M.estado(datos);
    const fuera = new Set(st.mapas.filter((m) => m.generado === lote && !(m.lugar && existeLugar(m.lugar))).map((m) => m.id));
    if (!fuera.size) return 0;
    st.mapas = st.mapas.filter((m) => !fuera.has(m.id) && !fuera.has(m.base));
    if (!M.buscar(datos, st.actual)) st.actual = st.mapas.length ? st.mapas[st.mapas.length - 1].id : null;
    return fuera.size;
  };

  M.buscar = function (datos, id) { return M.estado(datos).mapas.find((m) => m.id === id) || null; };

  // El mapa del nivel de entrada de la mazmorra a la que pertenece `mapa`, y todos sus niveles (el de entrada primero).
  M.raiz = function (datos, mapa) { return (mapa && mapa.base && M.buscar(datos, mapa.base)) || mapa; };
  M.niveles = function (datos, mapa) {
    const r = M.raiz(datos, mapa);
    return r ? [r, ...M.estado(datos).mapas.filter((m) => m.base === r.id)] : [];
  };
  // Cuántas salas tiene la mazmorra de este plano, en todos sus niveles. Con `vistas`, sin las que todavía no se exploraron.
  M.contarSalas = function (datos, mapa, vistas) {
    return M.niveles(datos, mapa).reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala" && !(vistas && M.oculto(datos, m, e, true))).length, 0);
  };
  M.nombreNivel = function (n) { return n === 0 ? T("mazmorra.nivel_de_entrada") : T("mazmorra.nivel") + " " + (n > 0 ? "+" + n : "−" + -n); };

  // Unas escaleras (o lo que sea que cambie de nivel) llevan `cambio` niveles arriba (+) o abajo (−) desde `mapa`. Lo que
  // sigue se dibuja en el plano de ese nivel (se abre si no existe; queda como el actual), empezando por una escalera de
  // llegada con su salida hacia adelante. Los niveles comparten la grilla (pedido del jugador, 2026-12-11): la llegada cae
  // justo debajo (o encima) de la escalera que se cruzó, mirando hacia donde se iba, y lleva su mismo nombre (E3 arriba, E3
  // abajo); si ahí ya hay algo dibujado, va al cuadrado libre más cercano. Sin escalera, cae donde iba a seguir el plano.
  // La escalera que se acaba de colocar en `mapa`, si la hay, queda unida a la de llegada. Devuelve { mapa, nuevo } o null si `cambio` es 0.
  M.cambiarNivel = function (datos, mapa, cambio) {
    const n = Math.round(Number(cambio)) || 0;
    if (!n || !mapa) return null;
    const st = M.estado(datos), raiz = M.raiz(datos, mapa), nivel = (mapa.nivel || 0) + n;
    const ult = mapa.elementos[mapa.elementos.length - 1];
    const desde = ult && ult.tipo === "escalera" && !ult.conecta ? ult : null;
    const ref = desde ? { x: desde.celdas[0][0], y: desde.celdas[0][1], d: desde.d } : Object.assign({}, mapa.cursor);
    let destino = nivel === 0 ? raiz : st.mapas.find((m) => m.base === raiz.id && m.nivel === nivel);
    const nuevo = !destino;
    if (nuevo) {
      destino = M.nuevo(datos, raiz.nombre + " · " + M.nombreNivel(nivel));
      destino.base = raiz.id;
      destino.nivel = nivel;
    } else {
      st.actual = destino.id;
      guardarPaso(destino);
    }
    const c = destino.cursor = lugarDeLlegada(destino, ref), v = DIR[c.d];
    const nombre = desde && desde.etiqueta ? desde.etiqueta : etiquetaEscalera(datos, destino, null);
    const llegada = cerrar(destino, { tipo: "escalera", celdas: [[c.x, c.y]], d: c.d, etiqueta: nombre, superpone: false, llegada: true }, [{ x: c.x + v[0], y: c.y + v[1], d: c.d }], null);
    if (desde) { desde.conecta = { mapa: destino.id, el: llegada.id }; llegada.conecta = { mapa: mapa.id, el: desde.id }; }
    return { mapa: destino, nuevo };
  };

  // La llegada alineada en `mapa`: el cuadrado de `ref` (x, y, d), si está libre y no es una salida pendiente (la gastaría),
  // con la salida hacia adelante o, si ahí hay algo, hacia un costado o hacia atrás. null si no puede caer justo ahí.
  function llegadaAlineada(mapa, ref, ocup) {
    ocup = ocup || ocupadas(mapa);
    const x = Math.round(Number(ref.x)) || 0, y = Math.round(Number(ref.y)) || 0, d = Number.isInteger(ref.d) ? mod4(ref.d) : 2;
    if (ocup.has(clave(x, y)) || mapa.salidas.some((s) => s.x === x && s.y === y)) return null;
    for (const g of [0, 1, 3, 2]) {
      const dd = mod4(d + g), v = DIR[dd];
      if (!ocup.has(clave(x + v[0], y + v[1]))) return { x, y, d: dd };
    }
    return null;
  }

  // El plano del nivel al que llevan unas escaleras que `sentido` ("baja" / "sube") desde `mapa` (null si todavía no existe).
  function planoDelNivel(datos, mapa, sentido) {
    const raiz = M.raiz(datos, mapa), nivel = (mapa.nivel || 0) + (sentido === "sube" ? 1 : -1);
    return nivel === 0 ? raiz : M.estado(datos).mapas.find((m) => m.base === raiz.id && m.nivel === nivel) || null;
  }

  // ¿Lo próximo sale justo de unas escaleras de llegada? (se acaban de cruzar unas escaleras). En un cuadrado puede haber dos
  // salidas (la de la llegada y la de otra cosa que da ahí): alcanza con que una sea de la llegada.
  M.trasEscaleras = function (mapa) {
    const c = mapa && mapa.cursor;
    return !!c && mapa.salidas.some((q) => {
      if (q.x !== c.x || q.y !== c.y) return false;
      const de = mapa.elementos.find((e) => e.id === q.de);
      return !!(de && de.tipo === "escalera" && de.llegada);
    });
  };

  // Por qué no entran unas escaleras que `sentido` en el cursor de `mapa` («» si entran), para volver a tirar (pedido del jugador,
  // 2026-12-11): justo después de cruzar otras escaleras, o si en el otro nivel la llegada no puede caer justo debajo (o encima).
  // Con `largo` (> 0), las escaleras están al final de un pasillo de ese largo que sale del cursor (por el `lado` "izq"/"der", si
  // lo dice): el pasillo también tiene que entrar entero.
  M.escaleraNoEntra = function (datos, mapa, sentido, largo, lado) {
    if (!mapa || (sentido !== "baja" && sentido !== "sube")) return "";
    const c = mapa.cursor, ocup = ocupadas(mapa), v = DIR[c.d], n = Math.max(0, Math.round(Number(largo)) || 0);
    let x = c.x, y = c.y, d = c.d;
    if (n > 0) {
      for (let i = 0; i < n; i++) if (ocup.has(clave(c.x + i * v[0], c.y + i * v[1]))) return T("mazmorra.el_pasillo_choca_con_algo_ya");
      const fx = c.x + (n - 1) * v[0], fy = c.y + (n - 1) * v[1];
      d = lado === "izq" ? mod4(c.d + 3) : lado === "der" ? mod4(c.d + 1) : c.d;
      x = fx + DIR[d][0]; y = fy + DIR[d][1];
    } else if (M.trasEscaleras(mapa)) return T("mazmorra.se_acaban_de_cruzar_otras_escaleras");
    if (ocup.has(clave(x, y))) return T("mazmorra.ahi_ya_hay_algo_dibujado");
    // Tampoco justo adelante de unas escaleras de llegada (ej. un pasillo de otro lado que termina con escaleras ahí).
    if (mapa.elementos.some((e) => e.tipo === "escalera" && e.llegada && e.celdas[0][0] + DIR[e.d][0] === x && e.celdas[0][1] + DIR[e.d][1] === y))
      return T("mazmorra.quedarian_pegadas_a_otras_escaleras");
    // Pedido del jugador (2026-12-11): escaleras que bajan, suben y vuelven a bajar a pocos pasos no tienen sentido. No entran
    // si hay otras escaleras (de ida o de llegada) a ESCALERAS_CERCA cuadrados o menos, ni acá ni en el nivel adonde llevan.
    const otro = datos ? planoDelNivel(datos, mapa, sentido) : null;
    if (hayEscalerasCerca(mapa, x, y) || (otro && hayEscalerasCerca(otro, x, y))) return T("mazmorra.hay_otras_escaleras_muy_cerca");
    if (otro && !llegadaAlineada(otro, { x, y, d })) return T("mazmorra.en_el_nivel_de_ya_hay", { x: (sentido === "sube" ? T("mazmorra.arriba") : T("mazmorra.abajo")) });
    return "";
  };

  // ¿Hay unas escaleras (de ida o de llegada) a ESCALERAS_CERCA cuadrados o menos de (x, y) en `mapa`? (distancia en cuadrados, sin diagonales)
  const ESCALERAS_CERCA = 3;
  function hayEscalerasCerca(mapa, x, y) {
    return mapa.elementos.some((e) => e.tipo === "escalera" && Math.abs(e.celdas[0][0] - x) + Math.abs(e.celdas[0][1] - y) <= ESCALERAS_CERCA);
  }

  // El cuadrado para una escalera de llegada en `mapa`: el de `ref` (x, y, d) si se puede (ver llegadaAlineada); si no, el libre
  // más cercano. Nunca sobre una salida pendiente (la gastaría).
  const MAX_BUSCAR_LLEGADA = 30;
  function lugarDeLlegada(mapa, ref) {
    const alineada = llegadaAlineada(mapa, ref);
    if (alineada) return alineada;
    const ocup = ocupadas(mapa), sal = new Set(mapa.salidas.map((s) => clave(s.x, s.y)));
    const d = Number.isInteger(ref.d) ? mod4(ref.d) : 2, v = DIR[d];
    const x0 = Math.round(Number(ref.x)) || 0, y0 = Math.round(Number(ref.y)) || 0;
    const sirve = (x, y) => !ocup.has(clave(x, y)) && !sal.has(clave(x, y)) && !ocup.has(clave(x + v[0], y + v[1]));
    for (let r = 0; r <= MAX_BUSCAR_LLEGADA; r++) {
      let mejor = null, dm = Infinity;
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !sirve(x0 + dx, y0 + dy)) continue;
        if (dx * dx + dy * dy < dm) { dm = dx * dx + dy * dy; mejor = { x: x0 + dx, y: y0 + dy, d }; }
      }
      if (mejor) return mejor;
    }
    const b = M.limites(mapa);
    return { x: b.x1 + 3, y: b.y0, d };
  }

  // Unas escaleras que dio una tirada (dicen si suben o bajan) se dibujan pero no se cruzan hasta la tirada que sigue («Tras una
  // puerta», «Pasillo», «Sala»): ahí cambia el nivel. Son las últimas colocadas, sin unir todavía y con `sentido`.
  M.escaleraPendiente = function (mapa) {
    const ult = mapa && mapa.elementos[mapa.elementos.length - 1];
    return ult && ult.tipo === "escalera" && !ult.conecta && ult.sentido ? ult : null;
  };
  M.cruzarEscaleras = function (datos, mapa) {
    const e = M.escaleraPendiente(mapa);
    return e ? M.cambiarNivel(datos, mapa, e.sentido === "sube" ? 1 : -1) : null;
  };

  // El mapa donde se está colocando; si no hay ninguno y `crear`, abre uno.
  M.current = function (datos, crear) {
    const st = M.estado(datos);
    return M.buscar(datos, st.actual) || st.mapas[st.mapas.length - 1] || (crear ? M.nuevo(datos, "") : null);
  };

  // Dónde está el jugador (pedido del jugador, 2026-12-10): una sala, pasillo o escalera ya vista. Se guarda en el nivel de
  // entrada (`aqui: { mapa, el }`), así hay uno solo por mazmorra aunque tenga varios niveles. Se mueve solo con lo último que se
  // coloca o se explora, y el jugador lo cambia tocando algo ya visto.
  M.aqui = function (datos, mapa) {
    const r = mapa && M.raiz(datos, mapa), a = r && r.aqui;
    if (!a || a.mapa !== mapa.id) return null;
    const m = M.buscar(datos, mapa.id) || mapa, el = m.elementos.find((e) => e.id === a.el);
    return el && !M.oculto(datos, m, el, true) ? el.id : null;
  };
  // Pone al jugador en el elemento `id` del plano. No lo pone en algo sin explorar, ni mientras se genera una mazmorra entera.
  M.ponerAqui = function (datos, mapa, id) {
    const m = mapa && M.buscar(datos, mapa.id), r = m && M.raiz(datos, m), el = m && m.elementos.find((e) => e.id === id);
    if (sinHistorial || !r || !el || M.oculto(datos, m, el, true)) return false;
    r.aqui = { mapa: m.id, el: id };
    return true;
  };
  const fotoAqui = (st) => Object.fromEntries(st.mapas.filter((m) => !m.base).map((m) => [m.id, m.aqui ? Object.assign({}, m.aqui) : null]));

  let sinHistorial = false;   // mientras se genera una mazmorra entera, las colocaciones no se guardan para «Deshacer»
  function guardarPaso(mapa) {
    mapa.cambios = (mapa.cambios || 0) + 1;
    if (sinHistorial) return;
    mapa.historial.push(JSON.stringify({ cursor: mapa.cursor, elementos: mapa.elementos, salidas: mapa.salidas, puertas: mapa.puertas, sig: mapa.sig }));
    if (mapa.historial.length > MAX_HISTORIAL) mapa.historial.shift();
  }

  // Vuelve al estado anterior a la última colocación. Devuelve false si no hay nada que deshacer.
  M.deshacer = function (mapa) {
    const s = mapa.historial.pop();
    if (!s) return false;
    mapa.cambios = (mapa.cambios || 0) + 1;
    // Los puntos de interés (ver M.ligarPunto) no son parte de la colocación: lo que sigue en el plano conserva los de ahora.
    const antes = new Map(mapa.elementos.map((e) => [e.id, e.puntos]));
    Object.assign(mapa, JSON.parse(s));
    for (const e of mapa.elementos) {
      if (!antes.has(e.id)) continue;
      const p = antes.get(e.id);
      if (p && p.length) e.puntos = p; else delete e.puntos;
    }
    return true;
  };

  // Para deshacer lo que hizo una tirada si después se corrige o se reemplaza («Tirar de nuevo» sobre la misma tirada):
  // `marca` antes de correr, `diferencia` después (null si no tocó los mapas) y `deshacerCambio` cuando se la reemplaza.
  // No deshace nada si desde entonces el mapa cambió por otro lado (otra tirada, un movimiento, un «Deshacer»).
  M.marca = function (datos) {
    const st = M.estado(datos);
    return { actual: st.actual, mapas: Object.fromEntries(st.mapas.map((m) => [m.id, m.cambios || 0])), sigs: Object.fromEntries(st.mapas.map((m) => [m.id, m.sig])), aqui: fotoAqui(st) };
  };

  M.diferencia = function (antes, datos) {
    const st = M.estado(datos), cambio = { actualAntes: antes.actual, creados: [], pasos: {}, despues: {}, desde: {} };
    if (antes.aqui) cambio.aquiAntes = antes.aqui;   // al deshacer la tirada, el jugador vuelve a donde estaba
    for (const m of st.mapas) {
      if (!(m.id in antes.mapas)) { cambio.creados.push(m.id); cambio.despues[m.id] = m.cambios || 0; }
      const n = (m.cambios || 0) - (antes.mapas[m.id] || 0);
      if (n > 0) { cambio.pasos[m.id] = n; cambio.despues[m.id] = m.cambios || 0; }
      if (cambio.despues[m.id] !== undefined) cambio.desde[m.id] = (antes.sigs || {})[m.id] || 1;   // lo colocado por esta tirada tiene id desde acá
    }
    return cambio.creados.length || Object.keys(cambio.pasos).length ? cambio : null;
  };

  // Lo que cambió en los mapas desde `antes` (otra marca) no es de la tirada que tomó `marca`: se suma a `marca` como si ya
  // hubiera estado (ej. el plano de una mazmorra que generó el mapa al crecer mientras corría «Entrar en la casilla»).
  M.absorber = function (marca, antes, datos) {
    if (!marca || !antes) return;
    for (const m of M.estado(datos).mapas) {
      if (m.id in antes.mapas && (m.cambios || 0) === antes.mapas[m.id]) continue;
      marca.mapas[m.id] = m.cambios || 0;
      marca.sigs[m.id] = m.sig;
    }
  };

  // Partidas de antes del arreglo: una tirada que hizo crecer el mapa (ej. «Entrar en la casilla») se quedó con los planos
  // de las mazmorras que generó el mapa (mostraba sus imágenes y, al volver a tirarla, los borraba). Se le sacan: son los
  // planos cuya mazmorra (el nivel de entrada) nació con el generador en esa misma tirada. Devuelve cuántas tiradas arregló.
  M.sacarGeneradosDeTiradas = function (datos) {
    let n = 0;
    if (!datos.mazmorras) return 0;   // (sin mapas no hay nada que sacar, y no se le agrega el estado vacío)
    for (const e of datos.diario || []) {
      const c = e.mazmorra;
      if (!c || !c.despues) continue;
      const fuera = Object.keys(c.despues).filter((id) => {
        const r = M.raiz(datos, M.buscar(datos, id));
        return !!(r && r.generado && (c.creados || []).includes(r.id));
      });
      if (!fuera.length) continue;
      for (const id of fuera) { delete c.despues[id]; delete (c.pasos || {})[id]; delete (c.desde || {})[id]; }
      c.creados = (c.creados || []).filter((id) => !fuera.includes(id));
      if (!c.creados.length && !Object.keys(c.pasos || {}).length) delete e.mazmorra;
      n++;
    }
    return n;
  };

  // Planos de antes de que los tramos de un pasillo llevaran su nombre (2026-12-11): un pasillo que empieza justo en el frente de
  // otro, mirando hacia donde terminaba, salió de ahí: pasa a ser un tramo de ese (su nombre y `sigue`). Los números no se corren
  // (el diario los nombra), así que pueden quedar saltos (P1, P4…). Se hace una vez por plano (`tramos`). Devuelve cuántos unió.
  M.unirTramosViejos = function (datos) {
    let n = 0;
    for (const m of (datos.mazmorras && datos.mazmorras.mapas) || []) {
      if (m.tramos) continue;
      m.tramos = 1;
      const pas = m.elementos.filter((e) => e.tipo === "pasillo");
      for (const b of pas) {
        if (b.sigue || b.etiqueta === undefined) continue;
        const a = pas.find((e) => e.id < b.id && e.d1 === b.d0 && e.celdas[e.celdas.length - 1][0] + DIR[e.d1][0] === b.celdas[0][0] && e.celdas[e.celdas.length - 1][1] + DIR[e.d1][1] === b.celdas[0][1]);
        if (!a) continue;
        const r = M.primerTramo(m, a);
        b.sigue = r.id; b.etiqueta = r.etiqueta;
        n++;
      }
    }
    return n;
  };

  // Si lo que dibujó una tirada todavía se puede sacar: los mapas que tocó no cambiaron desde entonces.
  M.deshacible = function (datos, cambio) {
    if (!cambio) return false;
    for (const id of Object.keys(cambio.despues || {})) {
      const m = M.buscar(datos, id);
      if (!m || (m.cambios || 0) !== cambio.despues[id]) return false;
    }
    return true;
  };

  M.deshacerCambio = function (datos, cambio) {
    const st = M.estado(datos);
    if (!M.deshacible(datos, cambio)) return false;
    for (const [id, n] of Object.entries(cambio.pasos)) {
      const m = M.buscar(datos, id);
      for (let i = 0; i < n; i++) if (!M.deshacer(m)) break;
    }
    st.mapas = st.mapas.filter((m) => !cambio.creados.includes(m.id));
    st.actual = st.mapas.some((m) => m.id === cambio.actualAntes) ? cambio.actualAntes : (st.mapas[st.mapas.length - 1] || {}).id || null;
    for (const [id, a] of Object.entries(cambio.aquiAntes || {})) {
      const r = M.buscar(datos, id);
      if (r) { if (a) r.aqui = Object.assign({}, a); else delete r.aqui; }
    }
    return true;
  };

  function ocupadas(mapa) {
    const s = new Set();
    for (const e of mapa.elementos) for (const [x, y] of e.celdas) s.add(clave(x, y));
    return s;
  }

  // La letra de cada tipo (S1, P2, E3) depende del idioma. Una mazmorra ya empezada sigue con las que tiene.
  const CON_LETRA = ["sala", "pasillo", "escalera"];
  function letraDe(mapas, tipo) {
    const usa = (letras) => mapas.some((m) => m.elementos.some((e) => { const i = CON_LETRA.indexOf(e.tipo); return i >= 0 && new RegExp("^" + letras[i] + "\\d+$").test(String(e.etiqueta || "")); }));
    return (N.language.everyone("mazmorra.letras").find(usa) || T("mazmorra.letras"))[CON_LETRA.indexOf(tipo)];
  }

  // El número que sigue al mayor de ese tipo (no la cantidad: los tramos de un pasillo comparten nombre y en los planos viejos que
  // se unieron quedan saltos, ver unirTramosViejos).
  function etiqueta(mapa, tipo, dada) {
    if (dada) return String(dada);
    const letra = letraDe([mapa], tipo);
    let max = 0;
    for (const e of mapa.elementos) { const k = e.tipo === tipo && new RegExp("^" + letra + "(\\d+)$").exec(String(e.etiqueta || "")); if (k) max = Math.max(max, Number(k[1])); }
    return letra + (max + 1);
  }

  // Pedido del jugador (2026-12-11): cada tirada de «Pasillo» dice cómo sigue el pasillo (3 m más, dobla, una puerta al costado…),
  // así que lo que sale por el frente de un pasillo es el MISMO pasillo, no otro: un tramo más, con su nombre (P1, P1, P1 en vez de
  // P1, P2, P3 de un cuadrado cada uno). Lo que sale por un costado (un cruce, una T, otro que sale a un lado) sí es otro pasillo.
  // Devuelve el pasillo (el primer tramo) que sigue lo que se coloca en el cursor, o null.
  function pasilloQueSigue(mapa) {
    const c = mapa.cursor, s = mapa.salidas.find((q) => q.x === c.x && q.y === c.y && q.d === c.d);
    const p = s && mapa.elementos.find((e) => e.id === s.de);
    if (!p || p.tipo !== "pasillo" || p.d1 !== c.d) return null;
    const f = p.celdas[p.celdas.length - 1];
    if (f[0] + DIR[c.d][0] !== c.x || f[1] + DIR[c.d][1] !== c.y) return null;
    return M.primerTramo(mapa, p);
  }
  // El primer tramo del pasillo al que pertenece el tramo `el` (si el primero se borró, el más viejo que queda).
  M.primerTramo = function (mapa, el) {
    for (let i = 0; el && el.sigue && i < 500; i++) { const p = mapa.elementos.find((e) => e.id === el.sigue); if (!p) break; el = p; }
    return el;
  };
  // Un tramo nuevo de pasillo: si sigue a otro, lleva su nombre y `sigue` (el id del primer tramo).
  function tramoDePasillo(mapa, el, dada) {
    const p = !dada && pasilloQueSigue(mapa);
    if (p) { el.sigue = p.id; el.etiqueta = p.etiqueta; } else el.etiqueta = etiqueta(mapa, "pasillo", dada);
    return el;
  }

  // Las escaleras se numeran en toda la mazmorra, no por nivel: la llegada lleva el nombre de la escalera de la que viene, y
  // una nueva toma el número siguiente al mayor de todos los niveles (sin `datos`, solo los de `mapa`).
  function etiquetaEscalera(datos, mapa, dada) {
    if (dada) return String(dada);
    const mapas = datos ? M.niveles(datos, mapa) : [mapa], letra = letraDe(mapas, "escalera"), re = new RegExp("^" + letra + "(\\d+)$");
    let max = 0;
    for (const m of mapas) {
      for (const e of m.elementos) {
        const k = e.tipo === "escalera" && re.exec(String(e.etiqueta || ""));
        if (k) max = Math.max(max, Number(k[1]));
      }
    }
    return letra + (max + 1);
  }

  // Una salida `s` (x, y, d) que da justo contra algo ya dibujado se une a eso: con una puerta si es una sala y con una abertura
  // (`abertura`: un paso sin hoja de puerta) si es un pasillo. Contra unas escaleras no (quedaría entrando por un costado): ahí,
  // pared. `extra`: más datos para la puerta (ej. `de`, `g`). Devuelve true si quedaron unidos (o ya lo estaban).
  function unirCon(mapa, s, extra, ocup) {
    if (!(ocup || ocupadas(mapa)).has(clave(s.x, s.y))) return false;
    const o = mapa.elementos.find((e) => e.celdas.some(([x, y]) => x === s.x && y === s.y)), d = mod4(s.d + 2);
    if (!o || o.tipo === "escalera") return false;
    if (mapa.puertas.some((q) => q.x === s.x && q.y === s.y && q.d === d)) return true;
    // (Un pasaje secreto lleva puerta aunque dé a un pasillo: así se ve de qué color es.)
    mapa.puertas.push(Object.assign({ x: s.x, y: s.y, d }, o.tipo === "pasillo" && !(extra && extra.secreta) ? { abertura: true } : {}, extra || {}));
    return true;
  }

  // Agrega el elemento, gasta la salida que lo originó y deja el cursor en la primera salida nueva.
  // Si esa salida era un pasaje secreto, su puerta (la del borde por donde se entra) queda como secreta.
  function cerrar(mapa, el, nuevas, despues) {
    const c = mapa.cursor;
    const usada = mapa.salidas.find((s) => s.x === c.x && s.y === c.y);
    mapa.salidas = mapa.salidas.filter((s) => !(s.x === c.x && s.y === c.y));
    el.id = mapa.sig++;
    el.superpone = !!el.superpone;
    mapa.elementos.push(el);
    if (usada && usada.secreta) {
      const d = mod4(c.d + 2), q = mapa.puertas.find((p) => p.x === c.x && p.y === c.y && p.d === d);
      if (q) { q.secreta = true; delete q.abertura; } else mapa.puertas.push({ x: c.x, y: c.y, d, de: el.id, secreta: true });
    }
    for (const s of nuevas) mapa.salidas.push({ id: mapa.sig++, x: s.x, y: s.y, d: s.d, de: el.id });
    const prim = nuevas[0] ? { x: nuevas[0].x, y: nuevas[0].y, d: nuevas[0].d } : null;
    const resto = mapa.salidas[mapa.salidas.length - 1];
    mapa.cursor = prim || (resto ? { x: resto.x, y: resto.y, d: resto.d } : despues);
    return el;
  }

  // Dónde entra una sala de across × depth con su puerta en `c`: { k, j0 } o null. `k` = cuadrados de pasillo antes de la sala;
  // `j0` = en qué cuadrado de su pared de entrada está la puerta. Primero lo más cerca de la puerta; a igual distancia, lo más centrado.
  const MAX_PASILLO_AUTO = 6;
  function sitioParaSala(ocup, c, across, depth) {
    const dv = DIR[c.d], pv = DIR[mod4(c.d + 1)], centro = Math.floor((across - 1) / 2);
    const libre = (x, y) => !ocup.has(clave(x, y));
    const orden = Array.from({ length: across }, (_, j) => j).sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro) || a - b);
    for (let k = 0; k <= MAX_PASILLO_AUTO; k++) {
      let ok = true;
      for (let i = 0; i < k; i++) if (!libre(c.x + i * dv[0], c.y + i * dv[1])) { ok = false; break; }
      if (!ok) continue;
      for (const j0 of orden) {
        let cabe = true;
        for (let i = 0; i < depth && cabe; i++) for (let j = 0; j < across; j++) if (!libre(c.x + (k + i) * dv[0] + (j - j0) * pv[0], c.y + (k + i) * dv[1] + (j - j0) * pv[1])) { cabe = false; break; }
        if (cabe) return { k, j0 };
      }
    }
    return null;
  }

  // Sala: `ancho` cuadrados a lo ancho y `alto` hacia adelante (si falta, es de ancho × ancho), y `salidas` en total
  // (contando por la que se entró; 0 = no se sabe: se supone una más). Si en el lugar de siempre choca con algo, busca uno libre
  // sin soltarse de la puerta (corriéndose a lo largo de la pared y, si hace falta, alejándose con un pasillo corto) Solo si no hay
  // lugar posible queda donde correspondía, marcada como superpuesta (la puerta que se eligió se respeta siempre).
  // Las salidas se reparten por las paredes que tienen lugar afuera (fondo, izquierda y derecha, en ronda), sin dejar las que
  // darían contra algo ya dibujado o contra un rincón sin espacio.
  M.colocarSala = function (mapa, o) {
    const across = entero(o.ancho, 1, MAX_LADO), depth = o.alto ? entero(o.alto, 1, MAX_LADO) : across;
    const centro = Math.floor((across - 1) / 2);
    const ocup = ocupadas(mapa);
    const libre = (x, y) => !ocup.has(clave(x, y));
    const c = mapa.cursor, sitio = sitioParaSala(ocup, c, across, depth);
    const avisos = [];
    const superpone = !sitio;
    const { k, j0 } = sitio || { k: 0, j0: centro };
    guardarPaso(mapa);
    const d = c.d, dv = DIR[d], pv = DIR[mod4(d + 1)];
    const pos = (i, j) => [c.x + (k + i) * dv[0] + (j - j0) * pv[0], c.y + (k + i) * dv[1] + (j - j0) * pv[1]];
    const celdas = [];
    for (let i = 0; i < depth; i++) for (let j = 0; j < across; j++) celdas.push(pos(i, j));
    if (k > 0) {
      mapa.elementos.push(tramoDePasillo(mapa, { id: mapa.sig++, tipo: "pasillo", celdas: Array.from({ length: k }, (_, i) => [c.x + i * dv[0], c.y + i * dv[1]]), d0: d, d1: d, superpone: false, auto: true }, null));
      avisos.push(T("mazmorra.se_alejo_m_de_la_puerta", { x: k * 3 }));
    } else if (!superpone && j0 !== centro) avisos.push(T("mazmorra.se_corrio_a_lo_largo_de"));
    const total = Number(o.salidas) > 0 ? Math.round(Number(o.salidas)) : 0;
    const pend = total > 0 ? total - 1 : 1;
    const propias = new Set(celdas.map(([x, y]) => clave(x, y)));
    // Paredes: fondo, izquierda, derecha. Un lugar de salida sirve si el cuadrado de afuera y el siguiente están libres.
    const paredes = [
      { largo: across, pos: (a) => pos(depth, a), dir: d },
      { largo: depth, pos: (a) => pos(a, -1), dir: mod4(d + 3) },
      { largo: depth, pos: (a) => pos(a, across), dir: mod4(d + 1) },
    ];
    for (const w of paredes) {
      w.cand = [];
      for (let a = 0; a < w.largo; a++) {
        const p = w.pos(a), v = DIR[w.dir], sig = [p[0] + v[0], p[1] + v[1]];
        if (libre(p[0], p[1]) && !propias.has(clave(p[0], p[1])) && libre(sig[0], sig[1])) w.cand.push(a);
      }
      w.n = 0;
    }
    for (let q = 0, l = 0; q < pend; q++) {
      let hecho = false;
      for (let t = 0; t < 3 && !hecho; t++) { const w = paredes[(l + t) % 3]; if (w.n < w.cand.length) { w.n++; l = (l + t + 1) % 3; hecho = true; } }
      if (!hecho) break;
    }
    const nuevas = [];
    for (const w of paredes) {
      for (let m = 0; m < w.n; m++) {
        const a = w.n >= w.cand.length ? w.cand[m] : w.cand[Math.floor(((m + 0.5) * w.cand.length) / w.n)];
        const p = w.pos(a);
        nuevas.push({ x: p[0], y: p[1], d: w.dir });
      }
    }
    const entrada = pos(0, j0), dEntrada = mod4(d + 2);
    const nuevaPuerta = !mapa.puertas.some((q) => q.x === entrada[0] && q.y === entrada[1] && q.d === dEntrada);
    if (nuevaPuerta) mapa.puertas.push({ x: entrada[0], y: entrada[1], d: dEntrada });
    const fin = pos(depth, j0);
    const puerta = nuevaPuerta ? mapa.puertas[mapa.puertas.length - 1] : null;
    const el = cerrar(mapa, { tipo: "sala", forma: String(o.forma || "rectangular"), ancho: across, alto: depth, d, celdas, etiqueta: etiqueta(mapa, "sala", o.etiqueta), superpone, salidas: total }, nuevas, { x: fin[0], y: fin[1], d });
    if (puerta) puerta.de = el.id;
    if (avisos.length) el.aviso = avisos.join("; ");
    return el;
  };

  // Pasillo de `largo` cuadrados (mínimo 1) que puede girar al final (`giro`: "izq" o "der"), terminar sin salida (`ciego`),
  // tener una puerta o un pasillo lateral (`lado`: "izq" o "der"; con `por_lado`, lo próximo sale de ahí) o llegar a un cruce
// (`cruce`: "4" caminos o "T").
  // Si choca con algo ya dibujado, se acorta hasta ahí (sin giro ni cruce, porque no llega al final); si el primer cuadrado ya
  // está ocupado, no se dibuja (devuelve null).
  function pasilloDesdeCursor(mapa, o) {
    const c = mapa.cursor, d0 = c.d;
    const pedido = entero(o.largo || 1, 1, MAX_LADO);
    const ocup = ocupadas(mapa);
    const celdas = [];
    for (let i = 0; i < pedido; i++) {
      const p = [c.x + i * DIR[d0][0], c.y + i * DIR[d0][1]];
      if (ocup.has(clave(p[0], p[1]))) break;
      celdas.push(p);
    }
    if (!celdas.length) return null;
    const acortado = celdas.length < pedido;
    guardarPaso(mapa);
    const giro = !acortado && o.giro === "izq" ? 3 : !acortado && o.giro === "der" ? 1 : 0, d1 = mod4(d0 + giro);
    const fin = celdas[celdas.length - 1];
    const nuevas = [];
    const sale = (dir) => ({ x: fin[0] + DIR[dir][0], y: fin[1] + DIR[dir][1], d: dir });
    const cruce = acortado ? null : o.cruce;
    const seguir = !acortado && !o.ciego && cruce !== "T";
    if (seguir) nuevas.push(sale(d1));
    if (cruce === "4" || cruce === "T") { nuevas.push(sale(mod4(d1 + 3))); nuevas.push(sale(mod4(d1 + 1))); }
    else if (!acortado && o.lado === "izq") nuevas.push(sale(mod4(d1 + 3)));
    else if (!acortado && o.lado === "der") nuevas.push(sale(mod4(d1 + 1)));
    let libres = nuevas.filter((n) => !ocup.has(clave(n.x, n.y))), contra = nuevas.filter((n) => ocup.has(clave(n.x, n.y)));
    // `por_lado`: lo próximo sale de la salida lateral (ej. una puerta en la pared) y no de la de adelante, que queda pendiente.
    if (o.por_lado && !cruce && !acortado && (o.lado === "izq" || o.lado === "der")) {
      const dl = mod4(d1 + (o.lado === "izq" ? 3 : 1));
      libres = [...libres.filter((n) => n.d === dl), ...libres.filter((n) => n.d !== dl)];
    }
    const el = cerrar(mapa, tramoDePasillo(mapa, { tipo: "pasillo", celdas, d0, d1, superpone: false }, o.etiqueta), libres, sale(d1));
    // `choca`: se cortó contra algo ya dibujado; en el plano queda unido a eso (al generar una mazmorra entera, no entra: se vuelve a tirar).
    if (acortado) { el.aviso = T("mazmorra.se_acorto_a_m_porque_chocaba", { x: celdas.length * 3 }); el.choca = true; }
    // Si dobla o abre un costado justo contra algo ya dibujado, llega ahí: se une a eso (antes, esa salida se perdía y quedaba sin salida).
    for (const n of contra) unirCon(mapa, n, { de: el.id }, ocup);
    return el;
  }

  M.colocarPasillo = function (mapa, o) { return pasilloDesdeCursor(mapa, o); };

  // Escalera: un cuadrado con una flecha; no sigue (lleva a otro nivel). Si el cuadrado está ocupado, no se dibuja (null).
  // `datos` (opcional) es para numerarla entre todos los niveles de la mazmorra.
  M.colocarEscalera = function (mapa, o, datos) {   // `o.sentido`: "baja" / "sube" (se cruzan después, ver cruzarEscaleras)
    const c = mapa.cursor;
    if (ocupadas(mapa).has(clave(c.x, c.y))) return null;
    guardarPaso(mapa);
    return cerrar(mapa, { tipo: "escalera", celdas: [[c.x, c.y]], d: c.d, etiqueta: etiquetaEscalera(datos, mapa, o && o.etiqueta), superpone: false, sentido: o && (o.sentido === "sube" || o.sentido === "baja") ? o.sentido : undefined }, [], { x: c.x + DIR[c.d][0], y: c.y + DIR[c.d][1], d: c.d });
  };

  // Corre una salida sin usar a otro cuadrado de la misma pared (tiene que seguir pegada al elemento del que sale y en un cuadrado libre).
  M.moverSalida = function (mapa, id, x, y) {
    const s = mapa.salidas.find((q) => q.id === id);
    const el = s && mapa.elementos.find((e) => e.id === s.de);
    if (!el) return false;
    const v = DIR[s.d];
    if (!el.celdas.some(([cx, cy]) => cx + v[0] === x && cy + v[1] === y)) return false;
    if (ocupadas(mapa).has(clave(x, y)) || mapa.salidas.some((q) => q.id !== id && q.x === x && q.y === y)) return false;
    if (s.x === x && s.y === y) return false;
    guardarPaso(mapa);
    const eraOrigen = s.x === mapa.cursor.x && s.y === mapa.cursor.y;
    s.x = x; s.y = y;
    if (eraOrigen) mapa.cursor = { x, y, d: s.d };
    return true;
  };

  // Una puerta en el borde por donde se viene (entre lo último y el cuadrado donde va a empezar lo próximo).
  M.colocarPuerta = function (mapa) {
    const c = mapa.cursor, d = mod4(c.d + 2);
    if (mapa.puertas.some((q) => q.x === c.x && q.y === c.y && q.d === d)) return false;
    guardarPaso(mapa);
    mapa.puertas.push({ x: c.x, y: c.y, d });
    return true;
  };

  // Puertas ya puestas (pedido del jugador, 2026-12-13: elegirlas en el plano). Una puerta está en el borde entre (x, y) y el
  // cuadrado de al lado hacia `d`; se busca por ese borde, se lo nombre desde un lado o desde el otro.
  const enBorde = (q, x, y, d) => (q.x === x && q.y === y && q.d === d) || (q.x === x + DIR[d][0] && q.y === y + DIR[d][1] && q.d === mod4(d + 2));
  M.puertaEn = function (mapa, x, y, d) { return mapa.puertas.find((q) => enBorde(q, x, y, d)) || null; };
  // Lo que hay a cada lado de una puerta: [elemento o null, elemento o null].
  M.ladosPuerta = function (mapa, q) {
    const en = (x, y) => mapa.elementos.find((e) => e.celdas.some(([a, b]) => a === x && b === y)) || null;
    return [en(q.x, q.y), en(q.x + DIR[q.d][0], q.y + DIR[q.d][1])];
  };
  // Corre una puerta (dx, dy) cuadrados a lo largo de su pared: tiene que seguir tocando algo de lo que tocaba, separar dos cosas
  // distintas (o una de afuera) y no caer donde ya hay otra puerta. Devuelve la puerta o null.
  M.moverPuerta = function (mapa, x, y, d, dx, dy) {
    const q = M.puertaEn(mapa, x, y, d);
    if (!q || (!dx && !dy) || (DIR[q.d][0] && dx) || (DIR[q.d][1] && dy)) return null;   // solo a lo largo de la pared
    const antes = M.ladosPuerta(mapa, q).filter(Boolean);
    const n = { x: q.x + dx, y: q.y + dy, d: q.d }, [a, b] = M.ladosPuerta(mapa, n);
    if ((!a && !b) || a === b || !antes.some((e) => e === a || e === b)) return null;
    if (mapa.puertas.some((o) => o !== q && enBorde(o, n.x, n.y, n.d))) return null;
    guardarPaso(mapa);
    q.x = n.x; q.y = n.y;
    if (q.de !== undefined && q.de !== (a && a.id) && q.de !== (b && b.id)) delete q.de;
    return q;
  };
  // Saca una puerta del plano: queda pared (o, con `abierta`, un paso sin hoja de puerta).
  M.quitarPuerta = function (mapa, x, y, d, abierta) {
    const q = M.puertaEn(mapa, x, y, d);
    if (!q || q.abertura) return false;
    guardarPaso(mapa);
    if (abierta) { q.abertura = true; delete q.secreta; }
    else mapa.puertas = mapa.puertas.filter((o) => o !== q);
    return true;
  };
  // Puerta común ↔ puerta secreta.
  M.puertaSecreta = function (mapa, x, y, d, si) {
    const q = M.puertaEn(mapa, x, y, d);
    if (!q || q.abertura || !!q.secreta === !!si) return false;
    guardarPaso(mapa);
    if (si) q.secreta = true; else delete q.secreta;
    return true;
  };

  // Pasaje secreto (pedido del jugador, 2026-12-12): cuando el contenido de una sala o un pasillo dice que hay un pasaje
  // escondido, se suma una salida más, `secreta` (de otro color en el plano), en una pared de lo último colocado (la última sala
  // o pasillo). Va donde afuera hay lugar (el cuadrado de afuera y el siguiente libres, sin otra salida ni puerta) y, de esos, en el
  // más lejos de las otras salidas y puertas de esa sala o pasillo (sin dados: siempre el mismo). Si lo próximo no tenía de dónde
  // salir (ej. un pasillo sin salida), sale de ahí. Al usarla, su puerta también queda secreta (ver cerrar). null si no hay lugar.
  M.colocarSecreta = function (mapa) {
    const el = mapa.elementos.slice().reverse().find((e) => e.tipo === "sala" || e.tipo === "pasillo");
    if (!el) return null;
    const ocup = ocupadas(mapa), propias = new Set(el.celdas.map(([x, y]) => clave(x, y)));
    const refs = [];
    for (const s of mapa.salidas) if (s.de === el.id) refs.push([s.x, s.y]);
    for (const q of mapa.puertas) {
      const v = DIR[q.d], dentro = propias.has(clave(q.x, q.y)), afuera = propias.has(clave(q.x + v[0], q.y + v[1]));
      if (dentro || afuera) refs.push(dentro ? [q.x + v[0], q.y + v[1]] : [q.x, q.y]);
    }
    if (el.tipo === "pasillo") { const v = DIR[el.d0]; refs.push([el.celdas[0][0] - v[0], el.celdas[0][1] - v[1]]); }
    // En cada pared (arriba, derecha, abajo, izquierda), el lugar libre más cerca de su medio (en una sala redonda, las esquinas
    // de su caja quedan lejos de la silueta); de esas, la más lejos de lo demás.
    const xs = el.celdas.map((c) => c[0]), ys = el.celdas.map((c) => c[1]);
    const medio = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    let mejor = null, lejos = -1;
    for (let d = 0; d < 4; d++) {
      const v = DIR[d], eje = v[0] === 0 ? 0 : 1;   // a lo largo de la pared: x si la pared mira arriba o abajo
      let pared = null, desvio = Infinity;
      for (const [x, y] of el.celdas) {
        const ox = x + v[0], oy = y + v[1];
        if (propias.has(clave(ox, oy)) || ocup.has(clave(ox, oy)) || ocup.has(clave(ox + v[0], oy + v[1]))) continue;
        if (mapa.salidas.some((s) => s.x === ox && s.y === oy)) continue;
        if (mapa.puertas.some((q) => (q.x === ox && q.y === oy) || (q.x === x && q.y === y && q.d === d))) continue;
        const dv = Math.abs([ox, oy][eje] - medio[eje]);
        if (dv < desvio) { desvio = dv; pared = { x: ox, y: oy, d }; }
      }
      if (!pared) continue;
      const dist = refs.length ? Math.min(...refs.map(([rx, ry]) => Math.abs(rx - pared.x) + Math.abs(ry - pared.y))) : 0;
      if (dist > lejos) { lejos = dist; mejor = pared; }
    }
    if (!mejor) return null;
    guardarPaso(mapa);
    const c = mapa.cursor, sinOrigen = !mapa.salidas.some((s) => s.x === c.x && s.y === c.y);
    const s = { id: mapa.sig++, x: mejor.x, y: mejor.y, d: mejor.d, de: el.id, secreta: true };
    mapa.salidas.push(s);
    if (sinOrigen) mapa.cursor = { x: s.x, y: s.y, d: s.d };
    return s;
  };

  // «Lo próximo sale de esta puerta»: el jugador elige otra salida pendiente.
  M.elegirOrigen = function (mapa, idSalida) {
    const s = mapa.salidas.find((x) => x.id === idSalida);
    if (!s) return false;
    mapa.cursor = { x: s.x, y: s.y, d: s.d };
    return true;
  };

  // Saca un elemento del mapa (y las salidas que tenía sin usar).
  M.borrar = function (mapa, id) {
    if (!mapa.elementos.some((e) => e.id === id)) return false;
    guardarPaso(mapa);
    const ido = mapa.elementos.find((e) => e.id === id);
    mapa.elementos = mapa.elementos.filter((e) => e.id !== id);
    // Si era el primer tramo de un pasillo, el primero pasa a ser el más viejo de los que quedan (con sus puntos de interés).
    const tramos = mapa.elementos.filter((e) => e.sigue === id);
    if (tramos.length) { delete tramos[0].sigue; for (const e of tramos.slice(1)) e.sigue = tramos[0].id; if (ido.puntos) tramos[0].puntos = ido.puntos; }
    mapa.salidas = mapa.salidas.filter((s) => s.de !== id);
    mapa.puertas = mapa.puertas.filter((q) => q.de !== id);
    recalcular(mapa);
    if (!mapa.salidas.some((s) => s.x === mapa.cursor.x && s.y === mapa.cursor.y)) {
      const u = mapa.salidas[mapa.salidas.length - 1];
      if (u && !mapa.elementos.length) mapa.cursor = { x: u.x, y: u.y, d: u.d };
    }
    return true;
  };

  // Vuelve a marcar qué elementos comparten cuadrados con otro.
  function recalcular(mapa) {
    const cuenta = new Map();
    for (const e of mapa.elementos) for (const [x, y] of e.celdas) cuenta.set(clave(x, y), (cuenta.get(clave(x, y)) || 0) + 1);
    for (const e of mapa.elementos) e.superpone = e.celdas.some(([x, y]) => cuenta.get(clave(x, y)) > 1);
  }

  // Aplica una transformación de cuadrado (x, y → x', y') y de dirección a un elemento y a lo que cuelga de él
  // (sus salidas sin usar y su puerta de entrada); si el origen estaba en una de sus salidas, lo acompaña.
  function transformar(mapa, el, fp, fd) {
    const mueve = (o) => { const [x, y] = fp(o.x, o.y); o.x = x; o.y = y; if (o.d !== undefined) o.d = fd(o.d); };
    const c = mapa.cursor;
    const eraOrigen = mapa.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y);
    el.celdas = el.celdas.map(([x, y]) => fp(x, y));
    for (const s of mapa.salidas) if (s.de === el.id) mueve(s);
    for (const q of mapa.puertas) if (q.de === el.id) mueve(q);
    if (eraOrigen) mapa.cursor = { x: eraOrigen.x, y: eraOrigen.y, d: eraOrigen.d };
    recalcular(mapa);
  }

  // Corre un elemento (con sus salidas y su puerta) dx, dy cuadrados.
  M.mover = function (mapa, id, dx, dy) {
    const el = mapa.elementos.find((e) => e.id === id);
    if (!el) return false;
    guardarPaso(mapa);
    el.movido = true;   // acomodado a mano: en el plano se une a lo que toque (ver svgMazmorra)
    transformar(mapa, el, (x, y) => [x + dx, y + dy], (d) => d);
    return true;
  };

  // Gira un elemento 90° a la derecha, dejando fija su esquina de arriba a la izquierda.
  M.girar = function (mapa, id) {
    const el = mapa.elementos.find((e) => e.id === id);
    if (!el) return false;
    guardarPaso(mapa);
    const b = M.caja(el);
    el.movido = true;
    transformar(mapa, el, (x, y) => [b.x + b.h - 1 - (y - b.y), b.y + (x - b.x)], (d) => mod4(d + 1));
    if (el.tipo === "sala") el.d = mod4(el.d + 1);   // ancho y alto se miden respecto de hacia dónde mira: no cambian
    else if (el.tipo === "pasillo") { el.d0 = mod4(el.d0 + 1); el.d1 = mod4(el.d1 + 1); }
    else el.d = mod4(el.d + 1);
    return true;
  };

  // ---- Piezas que el jugador coloca a mano (pedido del jugador, 2026-12-13: botón «Piezas» del plano) ----
  // `p`: { tipo: "sala", forma } · { tipo: "pasillo", forma: "recto" | "izq" | "der" | "T" | "4" | "ciego" } ·
  // { tipo: "escalera", sentido: "" | "sube" | "baja", suelta } · { tipo: "puerta" } · { tipo: "salida", secreta }.
  // (x, y): el cuadrado tocado; `lado`: el borde de ese cuadrado más cerca de donde se tocó (para puertas y salidas).
  // Si en ese cuadrado hay una salida sin explorar, la sala, el pasillo o las escaleras salen de ahí, unidos como en una tirada
  // (la próxima tirada sigue desde lo nuevo); si no, quedan sueltos (la sala centrada en el cuadrado, el pasillo y las escaleras
  // hacia la derecha), `movido` para que se unan a lo que toquen al acomodarlos, y la próxima tirada sigue saliendo de donde salía.
  // Unas escaleras que suben o bajan se cruzan enseguida: abren (o usan) el plano del otro nivel con su llegada, sin cambiar de plano.
  // Una salida nueva queda como el origen de la próxima tirada. Devuelve { el } / { puerta } / { salida } o { error }.
  const LADO_PIEZA = 3, LARGO_PIEZA = 3;
  const FORMAS_PASILLO = { recto: {}, izq: { giro: "izq" }, der: { giro: "der" }, T: { cruce: "T" }, 4: { cruce: "4" }, ciego: { ciego: true } };
  M.colocarPieza = function (datos, mapa, p, x, y, lado) {
    p = p || {};
    x = Math.round(Number(x)) || 0; y = Math.round(Number(y)) || 0;
    const ocup = ocupadas(mapa), libre = (cx, cy) => !ocup.has(clave(cx, cy));
    const enEl = (cx, cy) => mapa.elementos.find((e) => e.celdas.some(([a, b]) => a === cx && b === cy)) || null;
    if (p.tipo === "puerta" || p.tipo === "salida") {
      const d = mod4(Math.round(Number(lado)) || 0), v = DIR[d], ox = x + v[0], oy = y + v[1];
      const a = enEl(x, y), b = enEl(ox, oy);
      if (p.tipo === "puerta") {
        if (!a && !b) return { error: T("mazmorra.toca_el_borde_de_una_sala") };
        if (a && a === b) return { error: T("mazmorra.ese_borde_esta_dentro_de_una") };
        const igual = (q) => (q.x === x && q.y === y && q.d === d) || (q.x === ox && q.y === oy && q.d === mod4(d + 2));
        const ya = mapa.puertas.find(igual);
        if (ya && !ya.abertura) return { error: T("mazmorra.ahi_ya_hay_una_puerta") };
        guardarPaso(mapa);
        if (ya) { delete ya.abertura; return { puerta: ya }; }
        const q = { x, y, d, manual: true };
        mapa.puertas.push(q);
        return { puerta: q };
      }
      // Salida: del lado de adentro, una sala o un pasillo; del de afuera, un cuadrado libre.
      let el = a, s = { x: ox, y: oy, d };
      if (!a || b) { el = b; s = { x, y, d: mod4(d + 2) }; }
      if (!el || !libre(s.x, s.y) || el.tipo === "escalera") return { error: T("mazmorra.toca_la_pared_de_una_sala") };
      if (mapa.salidas.some((q) => q.x === s.x && q.y === s.y)) return { error: T("mazmorra.ahi_ya_hay_una_salida") };
      guardarPaso(mapa);
      const nueva = Object.assign({ id: mapa.sig++, x: s.x, y: s.y, d: s.d, de: el.id }, p.secreta ? { secreta: true } : {});
      mapa.salidas.push(nueva);
      mapa.cursor = { x: nueva.x, y: nueva.y, d: nueva.d };
      return { salida: nueva };
    }
    if (p.tipo !== "sala" && p.tipo !== "pasillo" && p.tipo !== "escalera") return { error: T("mazmorra.no_se_colocar_eso") };
    const desde = mapa.salidas.find((q) => q.x === x && q.y === y) || null;
    const antes = Object.assign({}, mapa.cursor);
    const salidaAntes = mapa.salidas.find((q) => q.x === antes.x && q.y === antes.y);
    // Coloca con el cursor en `c` (como si la tirada saliera de ahí); en «Deshacer» vuelve el cursor de antes.
    const conCursor = (c, hacer) => {
      const n = mapa.cambios || 0;
      mapa.cursor = c;
      const r = hacer();
      if (!r) { mapa.cursor = antes; return null; }
      if ((mapa.cambios || 0) > n && !sinHistorial && mapa.historial.length) {
        const h = JSON.parse(mapa.historial[mapa.historial.length - 1]);
        h.cursor = antes;
        mapa.historial[mapa.historial.length - 1] = JSON.stringify(h);
      }
      return r;
    };
    // Suelto: la próxima tirada sigue de donde salía (si esa salida sigue estando).
    const suelto = (el) => {
      el.movido = true;
      if (salidaAntes && mapa.salidas.includes(salidaAntes)) mapa.cursor = { x: salidaAntes.x, y: salidaAntes.y, d: salidaAntes.d };
      recalcular(mapa);
      return el;
    };
    let el = null;
    if (p.tipo === "sala") {
      if (desde) {
        el = conCursor({ x: desde.x, y: desde.y, d: desde.d }, () => M.colocarSala(mapa, { forma: p.forma, ancho: LADO_PIEZA, salidas: 1 }));
        if (el) el.salidas = 0;
      } else {
        guardarPaso(mapa);
        const celdas = [];
        for (let j = -1; j < LADO_PIEZA - 1; j++) for (let i = -1; i < LADO_PIEZA - 1; i++) celdas.push([x + i, y + j]);
        el = { id: mapa.sig++, tipo: "sala", forma: String(p.forma || "rectangular"), ancho: LADO_PIEZA, alto: LADO_PIEZA, d: 2, celdas, etiqueta: etiqueta(mapa, "sala"), superpone: false, salidas: 0 };
        mapa.elementos.push(el);
        suelto(el);
      }
    } else if (p.tipo === "pasillo") {
      if (!desde && !libre(x, y)) return { error: T("mazmorra.ese_cuadrado_ya_esta_ocupado_toca") };
      const o = Object.assign({ largo: LARGO_PIEZA }, FORMAS_PASILLO[p.forma] || {});
      el = conCursor(desde ? { x: desde.x, y: desde.y, d: desde.d } : { x, y, d: 1 }, () => pasilloDesdeCursor(mapa, o));
      if (el && !desde) suelto(el);
    } else {
      if (!desde && !libre(x, y)) return { error: T("mazmorra.ese_cuadrado_ya_esta_ocupado_toca") };
      const sentido = p.sentido === "sube" || p.sentido === "baja" ? p.sentido : undefined;
      el = conCursor(desde ? { x: desde.x, y: desde.y, d: desde.d } : { x, y, d: 1 }, () => M.colocarEscalera(mapa, { sentido }, datos));
      if (el && p.suelta) el.suelta = true;
      if (el && !desde) suelto(el);
      if (el && sentido && datos) {
        const st = M.estado(datos), ver = st.actual;
        M.cambiarNivel(datos, mapa, sentido === "sube" ? 1 : -1);
        st.actual = ver;
      }
    }
    if (!el) return { error: T("mazmorra.no_entra_ahi_algo_ya_dibujado") };
    el.manual = true;
    return { el };
  };

  // Agranda o achica un elemento un cuadrado en `eje` ("x": a lo ancho, "y": a lo alto; `cambio` +1 o −1), con lo que cuelga de
  // él (salidas, puertas). Una sala crece o se achica por la derecha (x) o por abajo (y); un pasillo, por su punta (solo en el eje
  // en el que va). Las escaleras no cambian de tamaño. Devuelve false si no se puede.
  M.redimensionar = function (mapa, id, eje, cambio) {
    const el = mapa.elementos.find((e) => e.id === id), k = Number(cambio) > 0 ? 1 : -1, ex = eje === "x";
    if (!el || el.tipo === "escalera") return false;
    if (el.tipo === "pasillo") {
      const v = DIR[el.d0];
      if ((v[0] !== 0) !== ex || (k < 0 && el.celdas.length < 2) || (k > 0 && el.celdas.length >= MAX_LADO)) return false;
      guardarPaso(mapa);
      const u = el.celdas[el.celdas.length - 1], ocup = ocupadas(mapa), atras = mod4(el.d0 + 2);
      // Lo que cuelga de la punta: las salidas de afuera de su último cuadrado y las puertas en él (menos la de entrada) o pegadas a
      // él desde afuera (si ese cuadrado no es de otra cosa: entonces la puerta es de eso).
      const cuelga = (o, esSalida) => esSalida ? o.x - DIR[o.d][0] === u[0] && o.y - DIR[o.d][1] === u[1]
        : (o.x === u[0] && o.y === u[1] && o.d !== atras) || (o.x + DIR[o.d][0] === u[0] && o.y + DIR[o.d][1] === u[1] && !ocup.has(clave(o.x, o.y)));
      const c = mapa.cursor, eraOrigen = mapa.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y && cuelga(s, true));
      const mov = [...mapa.salidas.filter((s) => s.de === el.id && cuelga(s, true)), ...mapa.puertas.filter((q) => cuelga(q, false))];
      if (k > 0) el.celdas.push([u[0] + v[0], u[1] + v[1]]); else el.celdas.pop();
      for (const o of mov) { o.x += k * v[0]; o.y += k * v[1]; }
      if (eraOrigen) mapa.cursor = { x: eraOrigen.x, y: eraOrigen.y, d: eraOrigen.d };
      el.movido = true;
      recalcular(mapa);
      return true;
    }
    const b = M.caja(el), w = b.w + (ex ? k : 0), h = b.h + (ex ? 0 : k);
    if (w < 1 || h < 1 || w > MAX_LADO || h > MAX_LADO) return false;
    guardarPaso(mapa);
    const propias = new Set(el.celdas.map(([x, y]) => clave(x, y)));
    // De qué lado de la sala está cada cosa que cuelga de ella (una salida está afuera; una puerta, adentro o afuera de la pared).
    const lado = [];
    for (const s of mapa.salidas) if (s.de === el.id) lado.push([s, s.d]);
    for (const q of mapa.puertas) {
      const v = DIR[q.d];
      if (propias.has(clave(q.x, q.y)) && !propias.has(clave(q.x + v[0], q.y + v[1]))) lado.push([q, q.d]);
      else if (!propias.has(clave(q.x, q.y)) && propias.has(clave(q.x + v[0], q.y + v[1]))) lado.push([q, mod4(q.d + 2)]);
    }
    const c = mapa.cursor, eraOrigen = mapa.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y);
    // La pared que se corre: la derecha (x) o la de abajo (y); lo que está en la fila o columna que se va, queda en la nueva última.
    const pared = ex ? 1 : 2, ultimo = ex ? b.x + b.w - 1 : b.y + b.h - 1;
    for (const [o, d] of lado) {
      if (d === pared) { if (ex) o.x += k; else o.y += k; }
      else if (k < 0 && d !== mod4(pared + 2) && (ex ? o.x : o.y) === ultimo) { if (ex) o.x -= 1; else o.y -= 1; }
    }
    el.celdas = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) el.celdas.push([b.x + i, b.y + j]);
    if (el.d % 2 === 0) { el.ancho = w; el.alto = h; } else { el.ancho = h; el.alto = w; }
    if (eraOrigen) mapa.cursor = { x: eraOrigen.x, y: eraOrigen.y, d: eraOrigen.d };
    el.movido = true;
    recalcular(mapa);
    return true;
  };

  // Rectángulo que ocupa todo lo dibujado (en cuadrados), con las salidas y el cursor.
  M.limites = function (mapa) {
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    const ver = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    for (const e of mapa.elementos) for (const [x, y] of e.celdas) ver(x, y);
    for (const s of mapa.salidas) ver(s.x, s.y);
    ver(mapa.cursor.x, mapa.cursor.y);
    for (const f of mapa.fichas || []) ver(Math.floor(f.x), Math.floor(f.y));
    return { x0, y0, x1, y1 };
  };

  // ---- Fichas (marcadores del jugador: personajes, enemigos, objetos…) ----
  // Van sobre el plano, no son parte de lo que se tira ni del historial de «Deshacer». Posición `x, y` en cuadrados (el centro del
  // cuadrado (0, 0) es 0,5 / 0,5), de a medio cuadrado. `n`: número dentro de su color (se muestra cuando hay más de una del mismo color).
  M.COLORES = [
    { id: "rojo", nombre: T("mazmorra.rojo"), hex: "#d64545" }, { id: "azul", nombre: T("mazmorra.azul"), hex: "#3f7fd6" },
    { id: "verde", nombre: T("mazmorra.verde"), hex: "#3fa65b" }, { id: "amarillo", nombre: T("mazmorra.amarillo"), hex: "#e0b83a" },
    { id: "naranja", nombre: T("mazmorra.naranja"), hex: "#e08a3a" }, { id: "violeta", nombre: T("mazmorra.violeta"), hex: "#8e5bc4" },
    { id: "celeste", nombre: T("mazmorra.celeste"), hex: "#3fb7c4" }, { id: "rosa", nombre: T("mazmorra.rosa"), hex: "#d65ba0" },
    { id: "blanco", nombre: T("mazmorra.blanco"), hex: "#eeeeee" }, { id: "negro", nombre: T("mazmorra.negro"), hex: "#2a2a2a" },
  ];
  M.TAMANOS = [{ id: 1, nombre: T("mazmorra.pequena"), r: 7 }, { id: 2, nombre: T("mazmorra.mediana"), r: 11 }, { id: 3, nombre: T("mazmorra.grande"), r: 29 }, { id: 4, nombre: T("mazmorra.enorme"), r: 45 }];

  // `origen` ({ x, y } en cuadrados): dónde cae; si no se da, el origen de la próxima tirada (`mapa.cursor`). Sirve también para
  // otros planos con fichas (el del asentamiento: `origen` = la plaza).
  M.agregarFicha = function (mapa, color, tam, origen) {
    if (!M.COLORES.some((c) => c.id === color)) color = "rojo";
    if (!M.TAMANOS.some((t) => t.id === Number(tam))) tam = 2;
    mapa.fichas = mapa.fichas || [];
    mapa.fsig = mapa.fsig || 1;
    // Cae en el cuadrado del origen (o el más cercano que esté libre), para no quedar tapando otra ficha.
    const o = origen || mapa.cursor || { x: 0, y: 0 }, x0 = o.x + 0.5, y0 = o.y + 0.5;
    let x = x0, y = y0;
    buscar: for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!mapa.fichas.some((f) => f.x === x0 + dx && f.y === y0 + dy)) { x = x0 + dx; y = y0 + dy; break buscar; }
    }
    const n = mapa.fichas.filter((f) => f.color === color).reduce((m, f) => Math.max(m, f.n || 1), 0) + 1;
    const f = { id: mapa.fsig++, x, y, color, tam: Number(tam), n };
    mapa.fichas.push(f);
    return f;
  };

  // Deja la ficha en (x, y) cuadrados (se redondea a medio cuadrado).
  M.moverFicha = function (mapa, id, x, y) {
    const f = (mapa.fichas || []).find((q) => q.id === id);
    if (!f) return false;
    f.x = Math.round(x * 2) / 2;
    f.y = Math.round(y * 2) / 2;
    return true;
  };

  M.quitarFicha = function (mapa, id) {
    const antes = (mapa.fichas || []).length;
    mapa.fichas = (mapa.fichas || []).filter((f) => f.id !== id);
    return mapa.fichas.length < antes;
  };

  // Caja (en cuadrados) de un elemento.
  M.caja = function (el) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of el.celdas) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  // Silueta de una sala en coordenadas locales (u a lo ancho, v hacia el fondo, ambos de 0 a 1). Devuelve una lista de puntos
  // o { elipse: true } para la circular. `semilla` fija la forma de la cueva irregular.
  M.silueta = function (forma, semilla) {
    const f = String(forma || "").toLowerCase();
    // Polígono regular con `n` lados y un lado plano contra la pared de entrada (v = 0); se estira para llenar la caja de 0 a 1.
    // Así siempre tiene una cara pegada a la grilla (el octógono y el hexágono, además, en las paredes de enfrente y, el octógono, a los costados).
    const regular = (n) => {
      const ini = -Math.PI / 2 + Math.PI / n;   // un vértice en cada punta del lado de entrada
      const p = Array.from({ length: n }, (_, i) => { const a = ini + (i * 2 * Math.PI) / n; return [Math.cos(a), Math.sin(a)]; });
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return p.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
    };
    if (f.includes("circular")) return { elipse: true };
    if (f.includes("triang")) return { puntos: [[0, 0], [1, 0], [0.5, 1]] };
    if (f.includes("pentag")) return { puntos: regular(5) };
    if (f.includes("hexag")) return { puntos: regular(6) };
    if (f.includes("octog") || f.includes("octag")) return { puntos: regular(8) };
    if (f.includes("trapez")) return { puntos: [[0, 0], [1, 0], [0.8, 1], [0.2, 1]] };
    if (f.includes("cueva") || f.includes("cave") || f.includes("irregular")) {
      let s = (Number(semilla) || 1) * 9301 + 49297;
      const az = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      return { irregular: true, puntos: Array.from({ length: 14 }, (_, i) => { const a = (i * 2 * Math.PI) / 14, r = 0.36 + 0.14 * az(); return [0.5 + r * Math.cos(a) * 1.05, 0.5 + r * Math.sin(a) * 1.05]; }) };
    }
    return { puntos: [[0, 0], [1, 0], [1, 1], [0, 1]] };
  };

  // ---- Mazmorra generada entera (pedido del jugador, 2026-12-10) ----
  // «Generar» arma de una vez todo lo que falta, oculto, y se va revelando a medida que se explora. Lo generado se guarda en el
  // plano de entrada: `raiz.gen = { grupos: [...], ver }`. Cada grupo es lo que salió de una salida (una tirada: lo que hay tras
  // una puerta, un tramo de pasillo, una escalera y lo que hay al llegar a otro nivel…): { id, mapa, x, y, d (la salida),
  // de (el elemento del que sale), lineas, rastro, sugerencias (lo que hubiera dicho la tirada), visto }. Los elementos y las
  // puertas de un grupo llevan `g` (su id); `fin`: el plano donde terminó (si unas escaleras llevaron a otro nivel). `ver`: «Revelar» (se ve todo, lo no explorado más apagado) / «Ocultar».
  const claveSalida = (e) => e.mapa + ":" + e.x + "," + e.y + "," + e.d;
  M.generada = function (datos, mapa) { const r = mapa && M.raiz(datos, mapa); return (r && r.gen) || null; };
  M.grupo = function (datos, mapa, g) { const gen = M.generada(datos, mapa); return (g && gen && gen.grupos[g - 1]) || null; };
  // ¿Está oculto (un elemento o una puerta de un grupo que todavía no se exploró)? Con `todo`, no cuenta «Revelar».
  M.oculto = function (datos, mapa, obj, todo) {
    if (!obj || !obj.g) return false;
    const gen = M.generada(datos, mapa), gr = gen && gen.grupos[obj.g - 1];
    return !!gr && !gr.visto && (todo || !gen.ver);
  };
  // Los grupos sin explorar a los que ya se puede llegar: su salida sale de algo visto (o de lo que había antes de generar).
  M.pendientes = function (datos, mapa) {
    const gen = M.generada(datos, mapa);
    if (!gen) return [];
    const st = M.estado(datos);
    return gen.grupos.filter((gr) => {
      if (gr.visto) return false;
      const m = st.mapas.find((x) => x.id === gr.mapa), de = m && m.elementos.find((e) => e.id === gr.de);
      return !!m && (!de || !M.oculto(datos, m, de, true));
    });
  };
  // Lo que se dibuja de un plano: sin lo oculto; las salidas sin explorar de lo generado son las de los grupos pendientes
  // (con id "g<n>"). Con «Revelar», todo, y lo no explorado lleva `apagado`.
  M.vista = function (datos, mapa) {
    const gen = M.generada(datos, mapa);
    if (!gen) return mapa;
    const ver = (o) => !M.oculto(datos, mapa, o, true) ? o : gen.ver ? Object.assign({}, o, { apagado: true }) : null;
    const salidas = mapa.salidas.slice();
    for (const gr of M.pendientes(datos, mapa)) if (gr.mapa === mapa.id) salidas.push(Object.assign({ id: "g" + gr.id, x: gr.x, y: gr.y, d: gr.d, de: gr.de, grupo: gr.id }, gr.secreta ? { secreta: true } : {}));
    return Object.assign({}, mapa, { elementos: mapa.elementos.map(ver).filter(Boolean), puertas: mapa.puertas.map(ver).filter(Boolean), salidas });
  };
  // El grupo que se revela al avanzar desde `mapa`: el de la salida elegida (el cursor) o, si no, el primero pendiente de ese plano
  // (o de otro nivel). null si no queda nada por explorar.
  M.grupoParaAvanzar = function (datos, mapa) {
    const pend = M.pendientes(datos, mapa), c = mapa.cursor;
    return pend.find((g) => g.mapa === mapa.id && g.x === c.x && g.y === c.y) || pend.find((g) => g.mapa === mapa.id) || pend[0] || null;
  };
  // Revela un grupo: queda visto, su plano pasa a ser el actual (el del último nivel al que llegó) y lo próximo sale de su primera
  // salida pendiente. Devuelve { grupo, mapa } (el plano donde quedó) o null.
  M.revelar = function (datos, mapa, g) {
    const gen = M.generada(datos, mapa), gr = gen && gen.grupos[g - 1];
    if (!gr || gr.visto) return null;
    gr.visto = true;
    const st = M.estado(datos), niv = M.niveles(datos, mapa);
    // Donde terminó la tirada (unas escaleras pueden haber llevado a otro nivel, y hasta volver).
    const donde = niv.find((m) => m.id === (gr.fin || gr.mapa)) || niv.find((m) => m.id === gr.mapa) || mapa;
    const sig = M.pendientes(datos, donde).find((x) => x.mapa === donde.id && donde.elementos.some((e) => e.id === x.de && e.g === g));
    if (sig) donde.cursor = { x: sig.x, y: sig.y, d: sig.d };
    st.actual = donde.id;
    // El jugador queda en lo último de lo revelado en ese plano (sin los tramos de pasillo que se agregan solos).
    const suyos = donde.elementos.filter((e) => e.g === g), ult = suyos.filter((e) => !e.auto).pop() || suyos.pop();
    if (ult) M.ponerAqui(datos, donde, ult.id);
    return { grupo: gr, mapa: donde };
  };

  // Pedido del jugador (2026-12-11): al generar, ningún pasillo corre pegado de costado a otro (se ven como uno doble, o, en cueva,
  // como uno solo). Las paredes de un cuadrado de pasillo son sus bordes que no son el camino: ni por donde se entra (atrás de
  // `d0`) ni por donde sigue (`d0`, o `d1` en el último). ¿Alguno de los pasillos `nuevos` tiene una pared contra la pared de otro
  // pasillo, sin una puerta, una abertura ni una salida en ese borde? (Una punta contra otra cosa no cuenta: ahí va pared.)
  const paredesDe = (e, i) => [0, 1, 2, 3].filter((d) => d !== mod4(e.d0 + 2) && d !== (i === e.celdas.length - 1 ? e.d1 : e.d0));
  const bordeEntre = (x, y, d) => { const a = clave(x, y), b = clave(x + DIR[d][0], y + DIR[d][1]); return a < b ? a + "|" + b : b + "|" + a; };
  M.pegadoDeCostado = function (mapa, nuevos) {
    const en = new Map(), pasos = new Set();
    for (const e of mapa.elementos) if (e.tipo === "pasillo") e.celdas.forEach(([x, y], i) => en.set(clave(x, y), { e, i }));
    for (const q of mapa.puertas) pasos.add(bordeEntre(q.x, q.y, q.d));
    for (const s of mapa.salidas) pasos.add(bordeEntre(s.x, s.y, mod4(s.d + 2)));
    for (const e of nuevos) {
      if (e.tipo !== "pasillo") continue;
      for (let i = 0; i < e.celdas.length; i++) {
        const [x, y] = e.celdas[i];
        for (const d of paredesDe(e, i)) {
          const o = en.get(clave(x + DIR[d][0], y + DIR[d][1]));
          if (!o || o.e === e || !paredesDe(o.e, o.i).includes(mod4(d + 2)) || pasos.has(bordeEntre(x, y, d))) continue;
          return true;
        }
      }
    }
    return false;
  };

  // Genera todo lo que falta de una mazmorra desde sus salidas sin usar (en todos sus niveles), de a una, en orden (primero las
  // más viejas). `op.correr(mapa, salida)` corre la tirada de esa salida en ese plano (con el cursor ahí) y devuelve
  // { lineas, rastro, sugerencias } (null o un error = no salió). `op.salas`: cuántas salas tiene en total (0 = sin límite: hasta
  // `op.tope`, 60); al llegar, las salidas que quedan se cierran (pared). `op.foto()` / `op.restaurar(f)`: lo de afuera del plano
  // que cambia una tirada (ej. los contadores), para volver atrás. No tira dados: solo decide qué se vuelve a tirar.
  // Nada se superpone ni queda un pasillo pegado de costado a otro (ver pegadoDeCostado): si lo que salió choca, se vuelve a tirar esa salida (hasta 4 veces) y, si no hay caso, se rehace también la
  // tirada que la abrió (hasta 2 veces; con todo lo que vino después; solo si es de las últimas o era la única salida); si
  // tampoco, esa salida se cierra. Con un tamaño fijo, lo que dejaría la mazmorra sin ninguna salida antes de tiempo no entra. Una salida que da justo
  // contra algo ya dibujado se une a eso con una puerta. Devuelve { grupos, salas, niveles } o null si ya estaba generada.
  // Pedidos del jugador (2026-12-11), para que no se note que es al azar: (1) unas escaleras (o lo que cambie de nivel) tienen que
  // llevar a alguna sala en el nivel al que llegan (si no, quedan pasillos sueltos de paso). Lo que hay del otro lado se genera
  // primero (sus salidas van adelante de la cola) hasta que aparece una sala en ese nivel (o se une a algo de antes de ese
  // nivel); si se cierra sin ninguna, se deshace y la tirada de las escaleras se vuelve a tirar (como cualquier otra que no entra). (2) Con un tamaño fijo, no más de un nivel cada NIVEL_CADA salas: lo que abriría uno de más no
  // entra. Las escaleras de la entrada (que se cruzan al empezar) no cuentan para ninguna de las dos.
  const REHACER_HASTA = 4, NIVEL_CADA = 10;
  M.generar = async function (datos, raiz, op) {
    raiz = M.raiz(datos, raiz);
    if (!raiz || raiz.gen) return null;
    op = op || {};
    const st = M.estado(datos), rid = raiz.id;
    const niv = () => st.mapas.filter((m) => m.id === rid || m.base === rid);
    const salas = () => niv().reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala").length, 0);
    const limite = Number(op.salas) > 0 ? Number(op.salas) : (op.tope || 60), presupuesto = op.presupuesto || 1500;
    const salasAntes = salas();
    let grupos = [], cola = [];
    // Un plano vacío (ej. «Mapa nuevo»): se empieza por la entrada, donde está el origen.
    if (!niv().some((m) => m.elementos.length || m.salidas.length)) raiz.salidas.push({ id: raiz.sig++, x: raiz.cursor.x, y: raiz.cursor.y, d: raiz.cursor.d });
    // Unas escaleras que dio la última tirada y todavía no se cruzaron (ej. la entrada «Unas escaleras bajan…») no tienen salida: lo
    // primero es cruzarlas (la tirada de `correr` lo hace). Se les pone una salida de mentira adelante (`cruce`), que después se saca.
    for (const m of niv()) {
      const e = M.escaleraPendiente(m), v = e && DIR[e.d];
      if (e) m.salidas.unshift({ id: m.sig++, x: e.celdas[0][0] + v[0], y: e.celdas[0][1] + v[1], d: e.d, de: e.id, cruce: true });
    }
    for (const m of niv()) for (const s of m.salidas) cola.push({ mapa: m.id, x: s.x, y: s.y, d: s.d, de: s.de, padre: -1, cruce: !!s.cruce, rama: -1, secreta: !!s.secreta });
    const maxNiveles = Number(op.salas) > 0 ? Math.max(niv().length + (cola.some((c) => c.cruce) ? 1 : 0), Math.ceil(Number(op.salas) / NIVEL_CADA)) : Infinity;
    // `ramas`: los niveles a los que llegó una tirada (por unas escaleras) y donde todavía no hay ninguna sala de su lado:
    // { ci (índice de la tirada en `corridas`), nivel (el plano), k (su número: ci y algo más si la tirada llegó a varios) }.
    // Las salidas nuevas en el nivel de una de ellas llevan su `k` en `rama` (el de la más nueva de ese nivel) y van adelante de
    // la cola, primero las de la más nueva; las demás, atrás (rama −1). Cuando la más nueva ya no tiene ninguna, lo de su lado
    // se cerró sin llegar a una sala.
    let ramas = [];
    const ordenar = (nuevas) => {
      const vivas = new Set(ramas.map((r) => r.k));
      const deRama = (mapaId) => { for (let i = ramas.length - 1; i >= 0; i--) if (ramas[i].nivel === mapaId) return ramas[i].k; return -1; };
      for (const q of nuevas) q.rama = deRama(q.mapa);
      for (const q of cola) if (!vivas.has(q.rama)) q.rama = -1;
      // (Un pasaje secreto va adelante de las otras: si no, al llegar a las salas previstas se cerraba sin llevar a ningún lado.)
      cola = nuevas.filter((q) => q.rama >= 0).concat(nuevas.filter((q) => q.rama < 0 && q.secreta), cola, nuevas.filter((q) => q.rama < 0 && !q.secreta));
      cola.sort((a, b) => (a.rama >= 0 ? -a.rama : Infinity) - (b.rama >= 0 ? -b.rama : Infinity) || 0);
    };
    // `forzadas`: salidas que eran la única y no entraban: para no cerrar la mazmorra antes de tiempo, ahí no cuentan las reglas
    // que son de cómo se ve (pasillos pegados, límite de niveles, escaleras que llevan a una sala); superponerse, sí.
    const corridas = [], intentos = new Map(), rehechos = new Map(), forzadas = new Set();
    const foto = () => JSON.stringify({ mapas: niv(), cola, grupos, ramas, actual: st.actual, ext: op.foto ? op.foto() : null });
    const restaurar = (f) => {
      const o = JSON.parse(f), i = Math.max(0, st.mapas.findIndex((m) => m.id === rid));
      st.mapas = st.mapas.filter((m) => !(m.id === rid || m.base === rid));
      st.mapas.splice(i, 0, ...o.mapas);
      cola = o.cola; grupos = o.grupos; ramas = o.ramas; st.actual = o.actual;
      if (op.restaurar) op.restaurar(o.ext);
    };
    const grupoDe = (mapaId, elId) => { const m = M.buscar(datos, mapaId), e = m && m.elementos.find((x) => x.id === elId); return (e && e.g) || undefined; };
    // ¿Alguna puerta o abertura del grupo `gid` une con algo de antes de la tirada `ci` (o de antes de generar)? Una puerta está
    // en el cuadrado de un elemento y da (por `d`) al de otro.
    const uneAntesDe = (gid, ci, nivel) => niv().some((x) => x.id === nivel && x.puertas.some((q) => {
      if (q.g !== gid) return false;
      const en = (cx, cy) => x.elementos.find((el) => el.celdas.some(([a, b]) => a === cx && b === cy));
      const a = en(q.x, q.y), b = en(q.x + DIR[q.d][0], q.y + DIR[q.d][1]);
      return !!a && !!b && [a, b].some((el) => !el.g || el.g <= ci);
    }));
    // Una tirada que no entró: otra vez desde esa salida; si no hay caso, se rehace la tirada que la abrió; si tampoco, pared.
    const fallar = (e, f) => {
      restaurar(f);
      const k = claveSalida(e), n = (intentos.get(k) || 0) + 1;
      intentos.set(k, n);
      if (n < 4) return;
      // Rehacer la tirada que la abrió deshace también todo lo que vino después: solo si es reciente (si no, en una mazmorra
      // grande se perdían decenas de tiradas una y otra vez y se acababa el presupuesto con la mitad de las salas) o si esta
      // salida es la única que queda (cerrarla dejaría la mazmorra sin camino).
      const pa = e.padre >= 0 ? corridas[e.padre] : null, pk = pa && claveSalida(pa.salida);
      const reciente = corridas.length - e.padre <= REHACER_HASTA;
      const unica = niv().every((x) => x.salidas.every((q) => q.cruce || (x.id === e.mapa && q.x === e.x && q.y === e.y && q.d === e.d)));
      if (pa && (rehechos.get(pk) || 0) < 2 && (reciente || unica)) {
        rehechos.set(pk, (rehechos.get(pk) || 0) + 1);
        intentos.delete(k);
        corridas.length = e.padre;
        restaurar(pa.foto);
        return;
      }
      if (unica && !forzadas.has(k)) { forzadas.add(k); intentos.delete(k); return; }
      cola.shift();
      const mm = M.buscar(datos, e.mapa);
      if (mm) mm.salidas = mm.salidas.filter((q) => !(q.x === e.x && q.y === e.y && q.d === e.d));
    };
    sinHistorial = true;
    let corridasN = 0;
    try {
      while ((cola.length || ramas.length) && corridasN < presupuesto && salas() < limite) {
        // Lo que había del otro lado de unas escaleras se terminó (ya no queda ninguna salida suya) sin llegar a ninguna sala:
        // esas escaleras no entran (se deshace todo desde su tirada).
        const tope = ramas[ramas.length - 1];
        if (tope && !(cola.length && cola[0].rama === tope.k)) {
          const c = corridas[tope.ci];
          corridas.length = tope.ci;
          fallar(c.salida, c.foto);
          continue;
        }
        const e = cola[0], m = M.buscar(datos, e.mapa);
        if (!m || !m.salidas.some((q) => q.x === e.x && q.y === e.y && q.d === e.d)) { cola.shift(); continue; }
        // Da justo contra algo ya dibujado: se une a eso con una puerta o una abertura (sin tirar; ver unirCon).
        if (!e.cruce && ocupadas(m).has(clave(e.x, e.y))) {
          cola.shift();
          m.salidas = m.salidas.filter((q) => !(q.x === e.x && q.y === e.y && q.d === e.d));
          if (unirCon(m, e, Object.assign({ g: grupoDe(m.id, e.de) }, e.secreta ? { secreta: true } : {}))) {
            // Si lo de detrás de unas escaleras se une a algo de antes, ya lleva a algún lado.
            const o = m.elementos.find((el) => el.celdas.some(([x, y]) => x === e.x && y === e.y));
            if (o) { ramas = ramas.filter((ra) => !(ra.nivel === m.id && (!o.g || o.g <= ra.ci))); ordenar([]); }
          }
          continue;
        }
        const f = foto();
        cola.shift();
        m.cursor = { x: e.x, y: e.y, d: e.d };
        st.actual = m.id;
        const sigAntes = {}, puertasAntes = {};
        for (const x of niv()) { sigAntes[x.id] = x.sig; puertasAntes[x.id] = x.puertas.length; }
        let r = null;
        try { r = await op.correr(m, e); } catch (err) { r = null; }
        corridasN++;
        const nuevos = [];
        for (const x of niv()) for (const el of x.elementos) if (!(x.id in sigAntes) || el.id >= sigAntes[x.id]) nuevos.push(el);
        const forzada = forzadas.has(claveSalida(e));
        const pegado = () => !forzada && niv().some((x) => M.pegadoDeCostado(x, x.elementos.filter((el) => nuevos.includes(el))));
        // Tampoco entra lo que cierra la mazmorra antes de tiempo: si con un tamaño fijo todavía faltan salas y no queda ninguna
        // salida en ningún nivel (ej. un pasillo que dio la vuelta y se unió a otro, cuando era el único camino), se vuelve a tirar.
        const cierra = () => Number(op.salas) > 0 && salas() < limite && niv().every((x) => !x.salidas.some((q) => !q.cruce));
        // Ni lo que cae en el cuadrado de afuera de la entrada (0, −1): ahí está el exterior (sin esto, un pasillo podía llegar
        // ahí y verse como el comienzo del de la entrada).
        const afuera = () => !!M.buscar(datos, rid) && M.buscar(datos, rid).elementos.some((el) => nuevos.includes(el) && el.celdas.some(([x, y]) => x === 0 && y === -1));
        // Ni lo que abre un nivel de más (ver NIVEL_CADA).
        const demasiados = () => !forzada && niv().length > Math.max(maxNiveles, Object.keys(sigAntes).length);
        if (r && nuevos.length && !nuevos.some((el) => el.superpone || el.choca) && !pegado() && !cierra() && !afuera() && !demasiados()) {
          const gid = grupos.length + 1, ci = corridas.length;
          for (const el of nuevos) el.g = gid;
          if (e.cruce) m.salidas = m.salidas.filter((q) => !q.cruce);
          for (const x of niv()) x.puertas.forEach((q, i) => { if (!(x.id in puertasAntes) || i >= puertasAntes[x.id]) q.g = gid; });
          // Unas escaleras pendientes quedan cumplidas con una sala nueva en su nivel, de una tirada que salió de ese nivel (no de
          // otras escaleras que llegan a otra parte de él), o con una unión con algo de antes en su nivel. Lo que cambia de nivel sin llegar a una sala ahí queda pendiente. (En la tirada de
          // las escaleras no se miran las uniones: su puerta de entrada ya une con algo de antes.)
          const cambia = !e.cruce && (st.actual !== e.mapa || nuevos.some((el) => el.tipo === "escalera" && el.llegada));
          const conSala = new Set(niv().filter((x) => x.elementos.some((el) => el.tipo === "sala" && nuevos.includes(el))).map((x) => x.id));
          ramas = ramas.filter((r) => !((conSala.has(r.nivel) && e.mapa === r.nivel) || (!cambia && uneAntesDe(gid, r.ci, r.nivel))));
          // Cada nivel al que llegó (puede ser más de uno: bajar y volver a bajar, o subir y volver) queda pendiente; primero el
          // de donde terminó, así uno de paso (sin ninguna salida ahí) es lo primero que no entra.
          if (cambia && !forzada) {
            const llego = niv().filter((x) => x.elementos.some((el) => el.llegada && nuevos.includes(el)) && !conSala.has(x.id)).map((x) => x.id);
            llego.sort((a, b) => (b === st.actual) - (a === st.actual));
            llego.forEach((nivel, i) => ramas.push({ ci, nivel, k: ci + i / 100 }));
          }
          const nuevas = [];
          for (const x of niv()) for (const s of x.salidas) if (!(x.id in sigAntes) || s.id >= sigAntes[x.id]) nuevas.push({ mapa: x.id, x: s.x, y: s.y, d: s.d, de: s.de, padre: ci, rama: -1, secreta: !!s.secreta });
          ordenar(nuevas);
          grupos.push({ id: gid, mapa: e.mapa, x: e.x, y: e.y, d: e.d, de: e.de, secreta: e.secreta || undefined, fin: st.actual, lineas: (r.lineas || []).filter((l) => l.tipo !== "ayuda"), rastro: r.rastro || null, sugerencias: r.sugerencias || [], ofertas: r.ofertas && r.ofertas.length ? r.ofertas : undefined, visto: false });
          corridas.push({ foto: f, salida: e });
          continue;
        }
        fallar(e, f);
      }
    } finally { sinHistorial = false; }
    // Lo que sobra queda cerrado: sin salidas sin usar en ningún nivel. Una que da justo contra algo ya dibujado se une a eso
    // (como en la vuelta de arriba).
    for (const m of niv()) {
      const ocup = ocupadas(m);
      for (const q of m.salidas) if (!q.cruce) unirCon(m, q, Object.assign({ g: grupoDe(m.id, q.de) }, q.secreta ? { secreta: true } : {}), ocup);
      m.salidas = []; m.historial = []; m.cambios = (m.cambios || 0) + 1;
    }
    const r0 = M.buscar(datos, rid);
    r0.gen = { grupos, ver: false };
    const prim = M.pendientes(datos, r0).find((g) => g.mapa === rid);
    if (prim) r0.cursor = { x: prim.x, y: prim.y, d: prim.d };
    st.actual = rid;
    return { grupos: grupos.length, salas: salas() - salasAntes, niveles: niv().length };
  };

  // Rehace todas las mazmorras de una lista (pedido del jugador, 2026-12-10: que las partidas en curso usen las tablas nuevas).
  // `def` es la definición de la lista; sus mazmorras son los elementos con los `campos` fijos de `def.mapa.generador.mazmorras`
  // (ej. tipo = mazmorra). Cada una se borra con lo que tiene adentro (por el campo de la lista que apunta a la misma lista, ej.
  // «dentro de») y, en su lugar (misma posición, mismo «dentro de», tachada si lo estaba, mismo lote del generador), sale otra:
  // `ejecutar(proc, entrada)` corre el procedimiento del generador (devuelve { nombre, notas, …campos }) y
  // `dibujar(nombre, id, lote, terreno, campos)` arma su plano (la entrada). Todos los planos se borran (todos son de alguna
  // mazmorra); los que no eran de una mazmorra de la lista también se rehacen, como una mazmorra nueva (dentro del lugar al que
  // estaban atados, si sigue). Las tiradas del diario quedan, pero sin los planos borrados. Devuelve cuántas se rehicieron.
  M.rehacer = async function (partida, lista, def, { ejecutar, dibujar, nuevoId }) {
    const datos = partida.datos;
    const g = (def && def.mapa && def.mapa.generador) || {}, gm = g.mazmorras || {};
    const fijos = Object.entries(gm.campos || {});
    if (!fijos.length || !gm.procedimiento) return 0;
    const padre = (Object.entries(def.campos || {}).find(([, d]) => d.tipo === "lista" && d.lista === lista) || [])[0] || null;
    const items = partida.lista(lista);
    const esMz = (it) => fijos.every(([k, v]) => String(((it.campos || {})[k]) ?? "") === String(v));
    const viejas = items.filter(esMz), deVieja = new Set(viejas.map((x) => x.id));
    const planos = datos.mazmorras ? datos.mazmorras.mapas : [];
    // Los planos interiores de los puntos de interés (con sus pisos) no son mazmorras: se conservan.
    const deInterior = (m) => !!(m.interior || planos.some((r) => r.id === m.base && r.interior));
    const interiores = planos.filter(deInterior), idsInterior = new Set(interiores.map((m) => m.id));
    const sueltos = planos.filter((m) => !m.base && !deInterior(m) && !(m.lugar && deVieja.has(m.lugar)));
    if (!viejas.length && !sueltos.length) return 0;
    // Lo que se va: las mazmorras y todo lo que está adentro.
    const fuera = new Set(deVieja);
    if (padre) {
      let crecio = true;
      while (crecio) {
        crecio = false;
        for (const it of items) if (!fuera.has(it.id) && fuera.has((it.campos || {})[padre])) { fuera.add(it.id); crecio = true; }
      }
    }
    const encargos = viejas.map((v) => ({ vieja: v, dentro: padre ? String((v.campos || {})[padre] || "") : "", cerrado: !!v.cerrado, lote: v.generado }));
    for (const m of sueltos) {
      const l = padre && m.lugar && items.find((x) => x.id === m.lugar && !fuera.has(x.id));
      encargos.push({ dentro: l ? l.id : "", cerrado: false, lote: m.generado });
    }
    // Las mazmorras nuevas, con el procedimiento del generador (el terreno es el del lugar donde está, si lo tiene).
    for (const e of encargos) {
      const donde = e.dentro && items.find((x) => x.id === e.dentro);
      e.terreno = donde && g.campo_terreno ? String((donde.campos || {})[g.campo_terreno] || "") : "";
      e.res = (await ejecutar(gm.procedimiento, { terreno: e.terreno })) || {};
    }
    const nuevoDe = new Map(), escena = partida.numeroEscena();
    for (const e of encargos) {
      e.extra = {};
      for (const [k, v] of Object.entries(e.res)) if (k !== "nombre" && k !== "notas" && def.campos && def.campos[k] && v !== null && v !== undefined && v !== "") e.extra[k] = v;
      e.item = { id: nuevoId(), nombre: String(e.res.nombre || T("mazmorra.mazmorra_2")).trim(), notas: e.res.notas || "", campos: Object.assign({}, gm.campos, e.extra), cerrado: e.cerrado, escena };
      if (e.lote !== undefined) e.item.generado = e.lote;
      if (e.vieja) nuevoDe.set(e.vieja.id, e.item);
    }
    // Una mazmorra dentro de otra que se rehízo queda dentro de la nueva.
    for (const e of encargos) {
      let d = e.dentro;
      if (d && fuera.has(d)) d = nuevoDe.has(d) ? nuevoDe.get(d).id : "";
      if (padre && d) e.item.campos[padre] = d;
    }
    const nueva = [];
    for (const it of items) { if (nuevoDe.has(it.id)) nueva.push(nuevoDe.get(it.id)); else if (!fuera.has(it.id)) nueva.push(it); }
    for (const e of encargos) if (!e.vieja) nueva.push(e.item);
    datos.listas[lista] = nueva;
    if (N.conexiones) for (const id of fuera) N.conexiones.quitarDe(partida, lista, id);
    // Los planos viejos se van (y el diario deja de nombrarlos: un plano nuevo puede tener el mismo id); después, las entradas nuevas.
    for (const en of datos.diario || []) if (en.mazmorra && !Object.keys(en.mazmorra.despues || {}).every((id) => idsInterior.has(id))) delete en.mazmorra;
    datos.mazmorras = { actual: null, mapas: interiores };
    for (const e of encargos) await dibujar(e.item.nombre, e.item.id, e.lote, e.terreno, e.extra);
    partida.cambio();
    return encargos.length;
  };

  // ---- Puntos de interés en el plano (pedido del jugador, 2026-12-16): un lugar anotado dentro de una mazmorra (o de un plano
  // interior) queda ligado a una de sus salas, pasillos o escaleras. Se guarda en el elemento (`puntos`: ids de lugares), así
  // «Deshacer» y «Quitar del mapa» se lo llevan con él. Un elemento puede tener varios; un lugar está en uno solo. Un pasillo de
  // varios tramos lo guarda en su primer tramo.
  M.puntoDe = function (datos, lugarId) {   // → { mapa, el } o null
    for (const m of M.estado(datos).mapas) for (const e of m.elementos) if ((e.puntos || []).includes(lugarId)) return { mapa: m, el: e };
    return null;
  };
  // Lo liga al elemento `elId` del plano `mapaId` (sin `mapaId`, lo desliga). Devuelve false si ese elemento no existe.
  M.ligarPunto = function (datos, lugarId, mapaId, elId) {
    const m = mapaId ? M.buscar(datos, mapaId) : null, e0 = m && m.elementos.find((e) => e.id === elId);
    if (mapaId && !e0) return false;
    for (const x of M.estado(datos).mapas) for (const e of x.elementos) {
      if (!(e.puntos || []).includes(lugarId)) continue;
      e.puntos = e.puntos.filter((id) => id !== lugarId);
      if (!e.puntos.length) delete e.puntos;
    }
    if (!e0) return true;
    const e = e0.tipo === "pasillo" ? M.primerTramo(m, e0) : e0;
    e.puntos = (e.puntos || []).concat(lugarId);
    return true;
  };
  // Saca los lugares que ya no existen (`existe(id)`). Devuelve cuántos sacó.
  M.olvidarPuntos = function (datos, existe) {
    let n = 0;
    for (const m of M.estado(datos).mapas) for (const e of m.elementos) {
      if (!e.puntos) continue;
      const quedan = e.puntos.filter((id) => existe(id));
      n += e.puntos.length - quedan.length;
      if (quedan.length) e.puntos = quedan; else delete e.puntos;
    }
    return n;
  };
  // El plano de entrada que es de un lugar (una mazmorra o el interior de un punto de interés), o null.
  M.planoDeLugar = function (datos, lugarId) {
    return (lugarId && M.estado(datos).mapas.find((x) => x.lugar === lugarId && !x.base)) || null;
  };

  N.mazmorra = M;
})(Narrador);
