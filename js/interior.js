// Plano interior de un punto de interés de un asentamiento (parte 3 de los planos de asentamientos, pedido del jugador,
// 2026-12-12). Es del motor, no de un paquete: el paquete dice qué habitaciones tiene cada tipo de lugar, cuántas según el tamaño
// del asentamiento, de qué tamaño y si hay otros pisos (`mapa.asentamiento.interiores`); acá solo se elige entre eso, se divide
// el edificio en habitaciones pegadas y se ponen las puertas y las escaleras.
//
// Se guarda como un plano de mazmorra (ver js/mazmorra.js), así usa la misma ventana, «Estás acá», los niveles y
// Revelar / Ocultar: el plano de la planta baja lleva `interior: { escala, tipo }` y `gen` (como una mazmorra generada), con
// un grupo por habitación (menos la de entrada, que se ve desde el principio). Cada piso es un nivel (`base`, `nivel`).
//  - La silueta respeta la del edificio en el plano del asentamiento (sus proporciones y para dónde da la calle); el tamaño
//    sale de la suma de las habitaciones (`medidas`: cuántos cuadrados tiene una grande, una mediana, una chica).
//  - Las habitaciones son rectángulos que llenan el edificio (se parte en dos una y otra vez); las puertas unen cada una con
//    otra ya alcanzable (un árbol desde la entrada), en un cuadrado al azar del borde que comparten.
//  - Las escaleras quedan en un rincón de una habitación (`suelta`: se dibujan sin paredes), en el mismo cuadrado en los dos pisos.
(function (N) {
  "use strict";

  const T = N.language.t;
  const I = {};
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const azar = (n) => N.utils.random(n);
  const prob = (p) => p > 0 && azar(10000) <= Math.round(p * 10000);
  const entre = (a, b) => (b <= a ? a : a + azar(b - a + 1) - 1);
  const mezclar = (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = azar(i + 1) - 1; [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  const MIN = 2;   // lado mínimo de una habitación, en cuadrados

  // «3-5» → [3, 5]; «2» → [2, 2].
  I.range = function (t) {
    const m = /^\s*(-?\d+)\s*(?:-\s*(-?\d+))?\s*$/.exec(String(t === undefined || t === null ? "" : t));
    if (!m) return [1, 1];
    const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]);
    return [Math.min(a, b), Math.max(a, b)];
  };

  // La receta de un tipo de lugar (o la del `defecto`, si el tipo no tiene una).
  I.receta = function (cfg, tipo) {
    const t = (cfg && cfg.tipos) || {};
    return t[tipo] || t[cfg && cfg.defecto] || null;
  };

  // Qué habitaciones van en un piso: las de `siempre` (en orden) y, hasta completar la cantidad (su rango más el ajuste por el
  // tamaño del asentamiento), de `pueden` al azar (las que no dicen `varias` salen una sola vez). Devuelve [{ nombre, tamano }].
  function elegirPiso(p, ajuste) {
    const [a, b] = I.range(p.cantidad === undefined ? (p.siempre || []).length || 1 : p.cantidad);
    const n = Math.max(1, entre(a, b) + (ajuste || 0));
    const out = (p.siempre || []).slice(0, n).map((h) => ({ nombre: String(h.nombre || ""), tamano: h.tamano || "mediana" }));
    let resto = (p.pueden || []).slice();
    while (out.length < n && resto.length) {
      const h = resto[azar(resto.length) - 1];
      out.push({ nombre: String(h.nombre || ""), tamano: h.tamano || "mediana" });
      if (!h.varias) resto = resto.filter((x) => x !== h);
    }
    return out;
  }

  // Los pisos del edificio: [{ nivel, habitaciones }], la planta baja primero. `tamano`: el del asentamiento (para `ajuste`).
  I.choose = function (cfg, receta, tamano) {
    const aj = Number(((cfg && cfg.ajuste) || {})[tamano]) || 0;
    const pisos = [{ nivel: 0, habitaciones: elegirPiso(receta, aj) }];
    for (const p of receta.pisos || []) {
      const nivel = Math.round(Number(p.nivel)) || 0;
      if (!nivel || pisos.some((x) => x.nivel === nivel) || !prob(Number(p.prob) || 0)) continue;
      const hs = elegirPiso(p, aj);
      if (hs.length) pisos.push({ nivel, habitaciones: hs });
    }
    return pisos;
  };

  // Para dónde da la calle un edificio del plano del asentamiento: el lado con más cuadrados de calle o plaza al lado (0 arriba,
  // 1 derecha, 2 abajo, 3 izquierda). Sin plano, abajo.
  I.frente = function (plano, e) {
    if (!plano || !e || !Array.isArray(plano.celdas)) return 2;
    const get = (x, y) => (plano.celdas[y] || "").charAt(x);
    const cuenta = [0, 0, 0, 0];
    for (let i = 0; i < e.w; i++) { if ("=o".includes(get(e.x + i, e.y - 1) || "-")) cuenta[0]++; if ("=o".includes(get(e.x + i, e.y + e.h) || "-")) cuenta[2]++; }
    for (let j = 0; j < e.h; j++) { if ("=o".includes(get(e.x - 1, e.y + j) || "-")) cuenta[3]++; if ("=o".includes(get(e.x + e.w, e.y + j) || "-")) cuenta[1]++; }
    let mejor = 2;
    for (const d of [2, 1, 3, 0]) if (cuenta[d] > cuenta[mejor]) mejor = d;
    return mejor;
  };

  // Medidas del edificio (en cuadrados del interior) para un área `area` con las proporciones de `w` × `h`, y lugar para `n` habitaciones.
  I.medidas = function (area, w, h, n) {
    const r = Math.max(0.34, Math.min(3, (Number(w) || 1) / (Number(h) || 1)));
    let W = Math.max(MIN, Math.round(Math.sqrt(area * r))), H = Math.max(MIN, Math.round(area / W));
    // Que entren todas (cada una de al menos MIN × MIN).
    while (Math.floor(W / MIN) * Math.floor(H / MIN) < n) { if (W / r <= H) W++; else H++; }
    return { W, H };
  };

  // Divide el rectángulo { x, y, w, h } entre los `items` (con `peso`), una y otra vez en dos, a lo largo del lado más largo.
  // Devuelve [{ item, x, y, w, h }]; los que no entran (lados de menos de MIN) quedan afuera.
  I.partir = function (rect, items) {
    const out = [];
    const rec = (r, xs) => {
      if (!xs.length) return;
      if (xs.length === 1) { out.push(Object.assign({ item: xs[0] }, r)); return; }
      const total = xs.reduce((s, x) => s + x.peso, 0);
      // Dos grupos seguidos con pesos lo más parecidos posible.
      let k = 1, acc = 0, mejor = Infinity;
      for (let i = 1; i < xs.length; i++) { acc += xs[i - 1].peso; const d = Math.abs(total / 2 - acc); if (d < mejor) { mejor = d; k = i; } }
      const a = xs.slice(0, k), b = xs.slice(k), pa = a.reduce((s, x) => s + x.peso, 0) / total;
      const largo = r.w >= r.h ? "w" : "h", lados = r.w === r.h ? (prob(0.5) ? ["w", "h"] : ["h", "w"]) : [largo, largo === "w" ? "h" : "w"];
      for (const lado of lados) {
        const L = r[lado];
        if (L < 2 * MIN) continue;
        // Al azar, el primer grupo va del lado de arriba (o izquierdo) o del otro.
        const [g1, g2, p1] = prob(0.5) ? [a, b, pa] : [b, a, 1 - pa];
        const corte = Math.max(MIN, Math.min(L - MIN, Math.round(L * p1)));
        const [r1, r2] = lado === "w"
          ? [{ x: r.x, y: r.y, w: corte, h: r.h }, { x: r.x + corte, y: r.y, w: r.w - corte, h: r.h }]
          : [{ x: r.x, y: r.y, w: r.w, h: corte }, { x: r.x, y: r.y + corte, w: r.w, h: r.h - corte }];
        rec(r1, g1); rec(r2, g2);
        return;
      }
      out.push(Object.assign({ item: xs[0] }, r));   // no se puede partir más: los otros no entran
    };
    rec(rect, items);
    return out;
  };

  const celdasDe = (r) => { const c = []; for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) c.push([r.x + i, r.y + j]); return c; };
  // El borde que comparten dos rectángulos: los cuadrados de `b` pegados a `a` y hacia dónde se pasa de `a` a `b`.
  function bordeComun(a, b) {
    const res = [];
    if (a.x + a.w === b.x || b.x + b.w === a.x) {
      const d = a.x + a.w === b.x ? 1 : 3, x = d === 1 ? b.x : b.x + b.w - 1;
      for (let y = Math.max(a.y, b.y); y < Math.min(a.y + a.h, b.y + b.h); y++) res.push({ x, y, d });
    } else if (a.y + a.h === b.y || b.y + b.h === a.y) {
      const d = a.y + a.h === b.y ? 2 : 0, y = d === 2 ? b.y : b.y + b.h - 1;
      for (let x = Math.max(a.x, b.x); x < Math.min(a.x + a.w, b.x + b.w); x++) res.push({ x, y, d });
    }
    return res;
  }
  // Prefiere un cuadrado que no sea la punta del borde (las puertas en el rincón se ven raras), si hay.
  const unoDelBorde = (bs) => { const medio = bs.length > 2 ? bs.slice(1, -1) : bs; return medio[azar(medio.length) - 1]; };

  // ¿Toca el rectángulo el lado `d` del edificio W × H?
  const tocaLado = (r, d, W, H) => (d === 0 ? r.y === 0 : d === 1 ? r.x + r.w === W : d === 2 ? r.y + r.h === H : r.x === 0);

  // Arma los planos. `op`: { nombre, lugar (id), cfg (interiores del paquete), tipo, tamano (del asentamiento), w, h (del
  // edificio en el plano del asentamiento), frente }. Devuelve { raiz, pisos, habitaciones: [{ mapa, el, g, nombre, tamano,
  // medidas, entrada }] } (las habitaciones en el orden de sus grupos, la de entrada primero, sin grupo) o null si no hay receta.
  I.generate = function (datos, op) {
    const MZ = N.mazmorra, cfg = op.cfg || {}, receta = I.receta(cfg, op.tipo);
    if (!MZ || !receta) return null;
    const med = Object.assign({ grande: 20, mediana: 12, chica: 6 }, cfg.medidas || {});
    const peso = (t) => Math.max(MIN * MIN, Number(med[t]) || Number(med.mediana) || 12);
    const pisos = I.choose(cfg, receta, op.tamano);
    const planta = pisos[0].habitaciones;
    const area = planta.reduce((s, h) => s + peso(h.tamano), 0);
    const { W, H } = I.medidas(area, op.w, op.h, Math.max(...pisos.map((p) => p.habitaciones.length)));
    const frente = [0, 1, 2, 3].includes(op.frente) ? op.frente : 2;
    const escala = Number(cfg.escala) || 1.5;
    const raiz = MZ.createNew(datos, op.nombre, op.lugar);
    raiz.interior = { escala, tipo: String(op.tipo || "") };
    const grupos = [], habitaciones = [];
    const mapas = { 0: raiz };
    const escaleras = [];   // { x, y, nivel } ya usados por otras escaleras

    // Un piso: lo parte, elige la habitación por donde se llega (la de la calle en la planta baja; la de la escalera arriba o
    // abajo), pone las puertas y deja los grupos. `llegada`: { x, y } (la escalera desde la planta baja), o null.
    const armarPiso = (p, mapa, llegada, grupoLlegada) => {
      // Según cómo se parta, a veces alguna no entra (lados de menos de 2): se prueba de nuevo, y queda la que más habitaciones tiene.
      let rects = null;
      for (let t = 0; t < 60 && !(rects && rects.length === p.habitaciones.length); t++) {
        const items = mezclar(p.habitaciones.map((h, i) => ({ h, i, peso: peso(h.tamano) }))).sort((a, b) => b.peso - a.peso + (t > 20 ? azar(9) - 5 : 0));
        const r = I.partir({ x: 0, y: 0, w: W, h: H }, items);
        if (!rects || r.length > rects.length) rects = r;
      }
      // La primera habitación de la lista es la de entrada: va en el rectángulo de la calle (o de la escalera) más parecido en tamaño.
      const primero = rects.find((r) => r.item.i === 0) || rects[0];
      const candidatos = rects.filter((r) => (llegada ? llegada.x >= r.x && llegada.x < r.x + r.w && llegada.y >= r.y && llegada.y < r.y + r.h : tocaLado(r, frente, W, H)));
      if (candidatos.length && !candidatos.includes(primero)) {
        const otro = candidatos.slice().sort((a, b) => Math.abs(a.w * a.h - primero.item.peso) - Math.abs(b.w * b.h - primero.item.peso))[0];
        [otro.item, primero.item] = [primero.item, otro.item];
      }
      rects = rects.sort((a, b) => a.item.i - b.item.i);
      const raizRect = rects[0];
      // Los elementos (salas), en orden de la lista.
      const repetidas = {};
      for (const r of rects) repetidas[r.item.h.nombre] = (repetidas[r.item.h.nombre] || 0) + 1;
      const vistos = {};
      for (const r of rects) {
        const nom = r.item.h.nombre;
        vistos[nom] = (vistos[nom] || 0) + 1;
        r.etiqueta = repetidas[nom] > 1 ? nom + " " + vistos[nom] : nom;
        r.el = { id: mapa.sig++, tipo: "sala", forma: "rectangular", ancho: r.w, alto: r.h, d: 2, celdas: celdasDe(r), etiqueta: r.etiqueta, superpone: false };
        mapa.elementos.push(r.el);
      }
      // Árbol de puertas desde la de llegada: cada habitación nueva se une con una ya alcanzada con la que comparte borde.
      const alcanzadas = [raizRect], faltan = rects.slice(1), padre = new Map();
      while (faltan.length) {
        const pares = [];
        for (const b of faltan) for (const a of alcanzadas) { const bs = bordeComun(a, b); if (bs.length) pares.push({ a, b, bs }); }
        if (!pares.length) break;   // no debería pasar: los rectángulos llenan el edificio
        const par = pares[azar(pares.length) - 1];
        padre.set(par.b, par);
        alcanzadas.push(par.b);
        faltan.splice(faltan.indexOf(par.b), 1);
      }
      // Lo que no se alcanzó (no debería pasar) se saca.
      for (const r of faltan) mapa.elementos.splice(mapa.elementos.indexOf(r.el), 1);
      // Los grupos, en el orden en que se alcanzaron (así se revelan de la entrada hacia adentro).
      if (grupoLlegada) { raizRect.el.g = grupoLlegada.id; grupoLlegada.els.push(raizRect.el); }
      habitaciones.push({ mapa, el: raizRect.el, g: grupoLlegada ? grupoLlegada.id : 0, nombre: raizRect.etiqueta, tamano: raizRect.item.h.tamano, entrada: !grupoLlegada, nivel: p.nivel });
      for (const r of alcanzadas.slice(1)) {
        const { a, bs } = padre.get(r), q = unoDelBorde(bs);
        const g = { id: grupos.length + 1, mapa: mapa.id, x: q.x, y: q.y, d: q.d, de: a.el.id, fin: mapa.id, lineas: [], rastro: null, sugerencias: [], visto: false, els: [] };
        grupos.push(g);
        r.el.g = g.id;
        g.els.push(r.el);
        // (Como en las mazmorras: la puerta va en el cuadrado de un lado y `d` mira hacia el otro.)
        mapa.puertas.push({ x: q.x, y: q.y, d: (q.d + 2) % 4, g: g.id });
        habitaciones.push({ mapa, el: r.el, g: g.id, nombre: r.etiqueta, tamano: r.item.h.tamano, entrada: false, nivel: p.nivel });
      }
      return rects.filter((r) => !faltan.includes(r));
    };

    // Planta baja; la puerta de la calle, en el medio del lado que da a la calle de la habitación de entrada.
    const rb = armarPiso(pisos[0], raiz, null, null);
    const ent = rb[0], lado = [];
    for (let i = 0; i < ent.w; i++) for (let j = 0; j < ent.h; j++) {
      const x = ent.x + i, y = ent.y + j;
      if ((frente === 0 && y === 0) || (frente === 2 && y === H - 1) || (frente === 1 && x === W - 1) || (frente === 3 && x === 0)) lado.push({ x, y });
    }
    const pc = lado.length ? lado[Math.floor((lado.length - 1) / 2)] : { x: ent.x, y: ent.y + ent.h - 1 };
    raiz.puertas.push({ x: pc.x, y: pc.y, d: frente, calle: true });
    raiz.cursor = { x: pc.x, y: pc.y, d: (frente + 2) % 4 };

    // Los otros pisos: una escalera en un rincón de una habitación de la planta baja (no la de entrada, si hay otra), en un
    // cuadrado libre de puertas y de otras escaleras; arriba (o abajo) cae en el mismo cuadrado.
    for (const p of pisos.slice(1)) {
      const conPuerta = (x, y) => raiz.puertas.some((q) => (q.x === x && q.y === y) || (q.x + DIR[q.d][0] === x && q.y + DIR[q.d][1] === y));
      const rincones = [];
      for (const r of rb.length > 1 ? rb.slice(1) : rb) {
        for (const [x, y] of [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]]) {
          if (conPuerta(x, y) || escaleras.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) < 2)) continue;
          // Las escaleras miran hacia adentro de la habitación (a lo largo del lado más largo).
          const d = r.w >= r.h ? (x === r.x ? 1 : 3) : (y === r.y ? 2 : 0);
          rincones.push({ x, y, d, r });
        }
      }
      if (!rincones.length) continue;
      const e = rincones[azar(rincones.length) - 1];
      escaleras.push({ x: e.x, y: e.y });
      const nombre = String(op.nombre || "").trim() + " · " + I.nombrePiso(p.nivel);
      const mp = MZ.createNew(datos, nombre);
      mp.base = raiz.id;
      mp.nivel = p.nivel;
      mapas[p.nivel] = mp;
      const etq = T("mazmorra.letras")[2] + escaleras.length;
      const abajo = { id: raiz.sig++, tipo: "escalera", celdas: [[e.x, e.y]], d: e.d, etiqueta: etq, superpone: false, suelta: true };
      if (e.r.el.g) abajo.g = e.r.el.g;
      raiz.elementos.push(abajo);
      const g = { id: grupos.length + 1, mapa: raiz.id, x: e.x + DIR[e.d][0], y: e.y + DIR[e.d][1], d: e.d, de: abajo.id, fin: mp.id, lineas: [], rastro: null, sugerencias: [], visto: false, els: [] };
      grupos.push(g);
      const arriba = { id: mp.sig++, tipo: "escalera", celdas: [[e.x, e.y]], d: e.d, etiqueta: etq, superpone: false, suelta: true, llegada: true, g: g.id };
      mp.elementos.push(arriba);
      g.els.push(arriba);
      abajo.conecta = { mapa: mp.id, el: arriba.id };
      arriba.conecta = { mapa: raiz.id, el: abajo.id };
      armarPiso(p, mp, { x: e.x, y: e.y }, g);
      // La escalera de llegada va antes que la habitación (así «Estás acá» queda en la habitación).
      mp.elementos.splice(mp.elementos.indexOf(arriba), 1);
      mp.elementos.unshift(arriba);
      mp.cursor = { x: e.x, y: e.y, d: e.d };
    }
    for (const m of Object.values(mapas)) { m.salidas = []; m.historial = []; m.cambios = (m.cambios || 0) + 1; }
    raiz.gen = { grupos: grupos.map(({ els, ...g }) => g), ver: false };
    MZ.state(datos).actual = raiz.id;
    raiz.aqui = { mapa: raiz.id, el: rb[0].el.id };
    const metros = (el) => { const f = (n) => N.language.decimal(Math.round(n * escala * 10) / 10); return f(el.ancho) + " × " + f(el.alto) + " m"; };
    // Las habitaciones en el orden de sus grupos (la de entrada primero).
    habitaciones.sort((a, b) => a.g - b.g);
    for (const h of habitaciones) h.medidas = metros(h.el);
    return { raiz, pisos: Object.keys(mapas).length, habitaciones };
  };

  I.nombrePiso = function (n) {
    return n === 0 ? T("interior.planta_baja") : n === 1 ? T("interior.planta_alta") : n > 1 ? T("interior.piso", { n }) : n === -1 ? T("interior.sotano") : T("interior.sotano_2", { x: -n });
  };

  // ¿Es el plano (o su planta baja) el interior de un lugar?
  I.is = function (datos, mapa) {
    const r = mapa && N.mazmorra && N.mazmorra.root(datos, mapa);
    return !!(r && r.interior);
  };

  // El plano interior de un lugar (la planta baja), o null.
  I.ofPlace = function (datos, lugarId) {
    if (!N.mazmorra || !lugarId) return null;
    return N.mazmorra.state(datos).mapas.find((m) => m.interior && !m.base && m.lugar === lugarId) || null;
  };

  // Borra el plano interior de un lugar (con sus pisos). Devuelve cuántos planos se borraron.
  I.remove = function (datos, lugarId) {
    const r = I.ofPlace(datos, lugarId);
    if (!r) return 0;
    const st = N.mazmorra.state(datos), antes = st.mapas.length;
    st.mapas = st.mapas.filter((m) => m.id !== r.id && m.base !== r.id);
    if (!st.mapas.some((m) => m.id === st.actual)) st.actual = st.mapas.length ? st.mapas[st.mapas.length - 1].id : null;
    return antes - st.mapas.length;
  };

  N.interior = I;
})(window.Narrador = window.Narrador || {});
