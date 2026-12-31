// Plano de un asentamiento: una grilla de cuadrados (pasto, agua, calle, plaza, cultivo, bosque…) con edificios encima.
// Es del motor, no de un paquete: el paquete dice cuánto de cada cosa según el tamaño y el terreno (`mapa.asentamiento`) y
// los colores; acá solo se reparten cuadrados y se dibujan. Es opcional: un asentamiento sin plano funciona igual.
//
// Se guarda en `partida.datos.asentamientos` → { planos: [plano] }. Cada plano:
//   { v, lugar, lado, celdas: ["..~~", …], edificios: [...], cultivos: [...], muelles: [...], muralla, agua, plaza, sem, tamano, terreno }
//  - `celdas`: una cadena por fila, un carácter por cuadrado: «.» pasto, «~» agua, «=» calle, «o» plaza, «h» edificio,
//    «#» cultivo, «T» bosque, «t» árbol suelto, «r» roca, «c» charco, «m» muelle.
//  - `edificios`: { x, y, w, h, destacado, espacio, forma }: los destacados son los espacios para los puntos de interés
//    (tantos como le entran al asentamiento según su tamaño), numerados desde la plaza hacia afuera.
//  - `espacios`: { "número de espacio": id del lugar que lo ocupa } (los puntos de interés; ver A.sincronizar y A.mover).
//  - `agua`: de qué lado está el agua (0 arriba, 1 derecha, 2 abajo, 3 izquierda) o −1 si no hay.
// Dibujo: cada tipo de cuadrado se une con sus vecinos del mismo tipo (autotile): las esquinas sueltas se redondean, los
// rincones se rellenan y las calles van de centro a centro, así no se notan los cortes entre cuadrados.
(function (N) {
  "use strict";

  const T = N.idioma.t;
  const A = {};
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  A.DIR = DIR;
  const azar = (n) => N.utiles.azar(n);
  const entre = (a, b) => (b <= a ? a : a + azar(b - a + 1) - 1);
  const prob = (p) => p > 0 && azar(10000) <= Math.round(p * 10000);
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null && v !== undefined ? Number(v) : d);
  const mezclar = (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = azar(i + 1) - 1; [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };

  A.estado = function (datos) {
    if (!datos.asentamientos) datos.asentamientos = { planos: [] };
    if (!Array.isArray(datos.asentamientos.planos)) datos.asentamientos.planos = [];
    return datos.asentamientos;
  };
  A.deLugar = function (datos, lugarId) {
    const st = datos && datos.asentamientos;
    return (st && Array.isArray(st.planos) && st.planos.find((p) => p.lugar === lugarId)) || null;
  };
  // Guarda el plano de un lugar (reemplaza el que tenía).
  A.guardar = function (datos, lugarId, plano) {
    const st = A.estado(datos);
    st.planos = st.planos.filter((p) => p.lugar !== lugarId);
    plano.lugar = lugarId;
    st.planos.push(plano);
    return plano;
  };
  A.borrar = function (datos, lugarId) {
    const st = A.estado(datos), n = st.planos.length;
    st.planos = st.planos.filter((p) => p.lugar !== lugarId);
    return st.planos.length !== n;
  };

  // ---- Puntos de interés en los espacios del plano: `plano.espacios` = { "número de espacio": id del lugar }.
  // El motor no sabe qué es un punto de interés: recibe ids. Un lugar que ya no está (borrado) o que no pertenece más
  // al asentamiento pierde su espacio; uno tachado (`tachados`) no lo ocupa (otro puede tomarlo), pero si nadie lo tomó y se
  // destacha, vuelve a su espacio.
  A.numerosDeEspacios = (plano) => ((plano && plano.edificios) || []).filter((e) => e.destacado).map((e) => e.espacio).sort((p, q) => p - q);
  A.espacioDe = (plano, id) => {
    const esp = (plano && plano.espacios) || {};
    const k = Object.keys(esp).find((x) => esp[x] === id);
    return k ? Number(k) : 0;
  };
  // Deja `plano.espacios` al día con los lugares de adentro (`vivos`, en orden; `tachados`): saca lo que sobra y le da a cada
  // uno que no tenía un espacio libre al azar. Devuelve { cambio, sinLugar: ids que no entraron }.
  A.sincronizar = function (plano, vivos, tachados) {
    const res = { cambio: false, sinLugar: [] };
    if (!plano) return res;
    if (!U_esObjeto(plano.espacios)) { plano.espacios = {}; res.cambio = true; }
    const esp = plano.espacios, nums = A.numerosDeEspacios(plano), valido = new Set(nums.map(String));
    const vivo = new Set(vivos || []), tach = new Set(tachados || []), visto = new Set();
    for (const k of Object.keys(esp)) {
      const id = esp[k];
      if (!valido.has(k) || (!vivo.has(id) && !tach.has(id)) || visto.has(id)) { delete esp[k]; res.cambio = true; } else visto.add(id);
    }
    for (const id of vivo) {
      if (A.espacioDe(plano, id)) continue;
      const libres = nums.filter((n) => !esp[n]), reusables = nums.filter((n) => tach.has(esp[n]));
      const pool = libres.length ? libres : reusables;
      if (!pool.length) { res.sinLugar.push(id); continue; }
      esp[pool[azar(pool.length) - 1]] = id;
      res.cambio = true;
    }
    return res;
  };
  // Pone a `id` en el espacio `n`. Si lo ocupaba otro de `vivos`, se intercambian (el otro pasa al espacio que dejó `id`,
  // si lo tenía). Devuelve false si no hay tal espacio o ya estaba ahí.
  A.mover = function (plano, id, n, vivos) {
    if (!plano || !A.numerosDeEspacios(plano).includes(Number(n))) return false;
    const esp = plano.espacios = U_esObjeto(plano.espacios) ? plano.espacios : {};
    const k = String(Number(n)), antes = A.espacioDe(plano, id), otro = esp[k];
    if (otro === id) return false;
    if (antes) delete esp[antes];
    esp[k] = id;
    if (otro && antes && (vivos || []).includes(otro)) esp[antes] = otro;
    return true;
  };
  const U_esObjeto = (v) => !!v && typeof v === "object" && !Array.isArray(v);

  // ---- Piezas que el jugador pone a mano (pedido del jugador, 2026-12-13: botón «Piezas» del plano) ----
  // El terreno se pinta de a un cuadrado (`letra`: «.» pasto, «=» calle, «o» plaza, «~» agua, «T» bosque, «t» árbol, «r» roca,
  // «c» charco). Edificios (casas, carpas, espacios para puntos de interés), cultivos y muelles se ponen en el cuadrado tocado y
  // después se mueven, cambian de tamaño o se quitan; se nombran con `ref`: { tipo: "edificios" | "cultivos" | "muelles", i }.
  // No tocan las letras de los cuadrados (el dibujo de esas cosas sale de sus listas).
  A.TERRENOS = ".=o~Ttrc";
  const dentro = (plano, x, y) => x >= 0 && y >= 0 && x < plano.lado && y < plano.lado;
  A.pintar = function (plano, x, y, letra) {
    if (!dentro(plano, x, y) || typeof letra !== "string" || letra.length !== 1 || !A.TERRENOS.includes(letra) || plano.celdas[y][x] === letra) return false;
    const r = plano.celdas[y];
    plano.celdas[y] = r.slice(0, x) + letra + r.slice(x + 1);
    return true;
  };
  // Los cuadrados de un muelle: la orilla (x, y) y los `largo` que siguen hacia el agua.
  const celdasMuelle = (m) => Array.from({ length: (m.largo || 1) + 1 }, (_, k) => [m.x + DIR[m.d][0] * k, m.y + DIR[m.d][1] * k]);
  // Qué hay en (x, y): lo de más arriba en el dibujo (edificio, muelle, cultivo) o null.
  A.objetoEn = function (plano, x, y) {
    const en = (o) => x >= o.x && y >= o.y && x < o.x + o.w && y < o.y + o.h;
    const ed = plano.edificios || [], mu = plano.muelles || [], cu = plano.cultivos || [];
    for (let i = ed.length - 1; i >= 0; i--) if (en(ed[i])) return { tipo: "edificios", i };
    for (let i = mu.length - 1; i >= 0; i--) if (celdasMuelle(mu[i]).some(([a, b]) => a === x && b === y)) return { tipo: "muelles", i };
    for (let i = cu.length - 1; i >= 0; i--) if (en(cu[i])) return { tipo: "cultivos", i };
    return null;
  };
  A.objeto = (plano, ref) => (ref && Array.isArray(plano[ref.tipo]) && plano[ref.tipo][ref.i]) || null;
  // `p`: { tipo: "casa" | "carpa" | "espacio" | "cultivo" | "muelle" }. Devuelve { ref } o { error }.
  A.colocar = function (plano, p, x, y) {
    if (!dentro(plano, x, y)) return { error: T("asentamiento.toca_adentro_del_plano") };
    const L = plano.lado, poner = (lista, o) => { (plano[lista] = plano[lista] || []).push(o); return { ref: { tipo: lista, i: plano[lista].length - 1 } }; };
    const caja = (w, h) => ({ x: Math.min(x, L - w), y: Math.min(y, L - h), w, h });
    const tipo = p && p.tipo;
    if (tipo === "casa") return poner("edificios", caja(2, 2));
    if (tipo === "carpa") return poner("edificios", Object.assign(caja(1, 1), { forma: "carpa" }));
    if (tipo === "espacio") {
      const n = A.numerosDeEspacios(plano).reduce((m, k) => Math.max(m, k), 0) + 1;
      return poner("edificios", Object.assign(caja(2, 2), { destacado: true, espacio: n }));
    }
    if (tipo === "cultivo") return poner("cultivos", Object.assign(caja(3, 2), { d: 0 }));
    if (tipo === "muelle") {
      // Desde la orilla hacia el agua: si se tocó tierra, hacia el agua de al lado; si se tocó agua, desde la tierra de al lado.
      const agua = (a, b) => dentro(plano, a, b) && "~m".includes(plano.celdas[b][a]);
      const largoDesde = (a, b, d) => { let n = 0; while (n < 3 && agua(a + DIR[d][0] * (n + 1), b + DIR[d][1] * (n + 1))) n++; return n; };
      let mejor = null;
      if (!agua(x, y)) { for (let d = 0; d < 4; d++) { const n = largoDesde(x, y, d); if (n && (!mejor || n > mejor.largo)) mejor = { x, y, d, largo: n }; } }
      else for (let d = 0; d < 4; d++) {
        const a = x - DIR[d][0], b = y - DIR[d][1];
        if (dentro(plano, a, b) && !agua(a, b)) { const n = largoDesde(a, b, d); if (n && (!mejor || n > mejor.largo)) mejor = { x: a, y: b, d, largo: n }; }
      }
      return mejor ? poner("muelles", mejor) : { error: T("asentamiento.un_muelle_va_en_la_orilla") };
    }
    return { error: T("asentamiento.no_se_poner_eso") };
  };
  // Corre lo de `ref` dx, dy cuadrados (sin salirse del plano).
  A.moverObjeto = function (plano, ref, dx, dy) {
    const o = A.objeto(plano, ref);
    if (!o) return false;
    const cs = ref.tipo === "muelles" ? celdasMuelle(o) : [[o.x, o.y], [o.x + o.w - 1, o.y + o.h - 1]];
    if (cs.some(([a, b]) => !dentro(plano, a + dx, b + dy))) return false;
    o.x += dx; o.y += dy;
    return true;
  };
  // Un cuadrado más o menos a lo ancho (`eje` "x") o a lo alto ("y"): crece por la derecha o por abajo. Un muelle se alarga o
  // acorta hacia el agua (solo en el eje hacia el que va).
  A.redimensionarObjeto = function (plano, ref, eje, cambio) {
    const o = A.objeto(plano, ref), k = Number(cambio) > 0 ? 1 : -1, ex = eje === "x";
    if (!o) return false;
    if (ref.tipo === "muelles") {
      if ((DIR[o.d][0] !== 0) !== ex) return false;
      const n = (o.largo || 1) + k, fin = [o.x + DIR[o.d][0] * n, o.y + DIR[o.d][1] * n];
      if (n < 1 || n > 12 || !dentro(plano, fin[0], fin[1])) return false;
      o.largo = n;
      return true;
    }
    const w = o.w + (ex ? k : 0), h = o.h + (ex ? 0 : k);
    if (w < 1 || h < 1 || o.x + w > plano.lado || o.y + h > plano.lado) return false;
    o.w = w; o.h = h;
    return true;
  };
  A.quitarObjeto = function (plano, ref) {
    const o = A.objeto(plano, ref);
    if (!o) return false;
    plano[ref.tipo].splice(ref.i, 1);
    if (o.destacado && U_esObjeto(plano.espacios)) delete plano.espacios[String(o.espacio)];   // el punto de interés que estaba ahí queda sin espacio
    return true;
  };
  // Para «Deshacer» lo que se puso a mano: una copia de lo que cambian las piezas, y volver a ella.
  A.foto = (plano) => JSON.stringify({ celdas: plano.celdas, edificios: plano.edificios || [], cultivos: plano.cultivos || [], muelles: plano.muelles || [], espacios: plano.espacios || {} });
  A.volverA = (plano, foto) => { Object.assign(plano, JSON.parse(foto)); };

  // Lo que dice el paquete (`mapa.asentamiento`) para un tamaño y un terreno, junto. Lo que falta toma un valor chico.
  A.parametros = function (cfg, tamano, terreno) {
    cfg = cfg || {};
    const t = Object.assign({}, (cfg.tamanos || {})[tamano] || {});
    const te = Object.assign({}, cfg.terreno_defecto || {}, (cfg.terrenos || {})[terreno] || {});
    return {
      lado: Math.max(10, Math.min(80, Math.round(num(t.lado, 20)))),
      casas: Math.max(0, Math.round(num(t.casas, 12))),
      calles: Math.max(1, Math.min(4, Math.round(num(t.calles, 2)))),
      ramales: Math.max(0, Math.round(num(t.ramales, 0))),
      manzanas: Math.max(0, Math.min(1, num(t.manzanas, 0))),
      plaza: Math.max(0, num(t.plaza, 1.5)),
      cultivos: Math.max(0, Math.round(num(t.cultivos, 2) * num(te.cultivos, 1))),
      muelles: te.agua ? Math.max(0, Math.round(num(t.muelles, 1))) : 0,
      muralla: !!t.muralla,
      carpas: !!t.carpas,
      agua: !!te.agua,
      arboles: Math.max(0, Math.min(0.9, num(te.arboles, 0.2))),
      rocas: Math.max(0, Math.min(0.5, num(te.rocas, 0))),
      charcos: Math.max(0, Math.min(0.5, num(te.charcos, 0))),
      colores: Object.assign({}, cfg.colores || {}, te.colores || {}),
    };
  };

  // Arma un plano nuevo con los parámetros (ver A.parametros) y `destacados` espacios para puntos de interés.
  // Usa el azar del motor (N.utiles.azar), así las pruebas pueden fijarlo.
  A.generar = function (par, destacados) {
    const L = par.lado;
    const g = Array.from({ length: L }, () => Array(L).fill("."));
    const dentro = (x, y) => x >= 0 && y >= 0 && x < L && y < L;
    const get = (x, y) => (dentro(x, y) ? g[y][x] : null);
    const set = (x, y, c) => { if (dentro(x, y)) g[y][x] = c; };

    // 1. Agua de un lado (costa): una orilla que va y viene, suavizada.
    let ladoAgua = -1, hondo = 0;
    const borde = (lado, t, k) => (lado === 0 ? [t, k] : lado === 1 ? [L - 1 - k, t] : lado === 2 ? [t, L - 1 - k] : [k, t]);
    if (par.agua) {
      ladoAgua = azar(4) - 1;
      hondo = Math.max(2, Math.round(L * 0.2));
      // La orilla: valores al azar cada 5 cuadrados, interpolados suave (así va y viene sin escalones seguidos).
      const P = 5, puntos = Array.from({ length: Math.ceil(L / P) + 2 }, () => (azar(1000) / 1000) * 4 - 2);
      const prof = (t) => { const i = Math.floor(t / P), u = t / P - i, s = u * u * (3 - 2 * u); return hondo + puntos[i] * (1 - s) + puntos[i + 1] * s; };
      for (let t = 0; t < L; t++) {
        const k = Math.round(prof(t));
        for (let j = 0; j < k; j++) { const [x, y] = borde(ladoAgua, t, j); set(x, y, "~"); }
      }
    }

    // 2. Plaza en el medio (corrida lejos del agua).
    let cx = Math.floor(L / 2) + entre(-1, 1), cy = Math.floor(L / 2) + entre(-1, 1);
    if (ladoAgua >= 0) { const s = Math.ceil(hondo / 2); cx -= DIR[ladoAgua][0] * s; cy -= DIR[ladoAgua][1] * s; }
    const r = par.plaza;
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (get(x, y) === "." && ((x - cx) ** 2 + (y - cy) ** 2 <= r * r || (x === cx && y === cy))) set(x, y, "o");
    }
    const dCentro = (x, y) => Math.hypot(x - cx, y - cy);

    // 3. Calles principales: de la plaza hacia los bordes (la que va al agua, si hay muelles, termina en la orilla).
    let lados = mezclar([0, 1, 2, 3]);
    if (ladoAgua >= 0) lados = par.muelles > 0 ? [ladoAgua].concat(lados.filter((d) => d !== ladoAgua)) : lados.filter((d) => d !== ladoAgua);
    const finAgua = [];
    const marcarCalle = (x, y) => { if (get(x, y) === ".") set(x, y, "="); };
    for (const d of lados.slice(0, par.calles)) {
      let x = cx, y = cy, n = 0;
      const per = DIR[(d + 1) % 4];
      for (;;) {
        const nx = x + DIR[d][0], ny = y + DIR[d][1];
        if (!dentro(nx, ny)) break;
        if (get(nx, ny) === "~") { finAgua.push([x, y]); break; }
        x = nx; y = ny; n++; marcarCalle(x, y);
        // De vez en cuando se corre un cuadrado de costado (lejos de la plaza), para que no sea una regla.
        if (n > 2 && dCentro(x, y) > r + 2 && prob(0.14)) {
          const s = prob(0.5) ? 1 : -1, sx = x + per[0] * s, sy = y + per[1] * s;
          if (get(sx, sy) === ".") { x = sx; y = sy; marcarCalle(x, y); }
        }
      }
    }

    // 4. Ramales: calles que salen de costado de otra calle, sin ir pegadas a otra.
    const esCalle = (x, y) => get(x, y) === "=" || get(x, y) === "o";
    for (let i = 0, intentos = 0; i < par.ramales && intentos < par.ramales * 20; intentos++) {
      const calles = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (get(x, y) === "=" && dCentro(x, y) > r + 1.5) calles.push([x, y]);
      if (!calles.length) break;
      const [sx, sy] = [0, 1, 2].map(() => calles[azar(calles.length) - 1]).sort((p, q) => dCentro(p[0], p[1]) - dCentro(q[0], q[1]))[0];
      const horizontal = esCalle(sx - 1, sy) || esCalle(sx + 1, sy);
      const d = horizontal ? (prob(0.5) ? 0 : 2) : (prob(0.5) ? 1 : 3), per = DIR[(d + 1) % 4];
      const largo = entre(3, Math.max(4, Math.round(L / 3)));
      const nuevos = [];
      let x = sx, y = sy, ok = true;
      for (let k = 0; k < largo; k++) {
        const nx = x + DIR[d][0], ny = y + DIR[d][1];
        if (!dentro(nx, ny) || get(nx, ny) === "~") break;
        if (esCalle(nx, ny)) break;   // llegó a otra calle: se une y termina
        if (get(nx, ny) !== ".") { ok = k > 1; break; }
        // Nada de calles pegadas de costado (salvo el primer cuadrado, que sale de la otra).
        if (k > 0 && (esCalle(nx + per[0], ny + per[1]) || esCalle(nx - per[0], ny - per[1]))) { ok = k > 1; break; }
        nuevos.push([nx, ny]); x = nx; y = ny;
      }
      if (!ok || nuevos.length < 2) continue;
      for (const [a, b] of nuevos) set(a, b, "=");
      i++;
    }

    // 5. Edificios a lo largo de las calles y la plaza. Primero los destacados (los espacios de los puntos de interés), cerca
    // de la plaza; después las casas. Cada uno toca la calle con su frente y se mete hacia atrás.
    const edificios = [];
    const lotes = () => {
      const res = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (get(x, y) !== ".") continue;
        for (let d = 0; d < 4; d++) if (esCalle(x + DIR[d][0], y + DIR[d][1])) res.push({ x, y, d });
      }
      return res;
    };
    // Rectángulo desde el cuadrado (x, y) con frente hacia `d`: `a` cuadrados a lo largo de la calle, `b` hacia atrás.
    const rect = (l, a, b, lado) => {
      const atras = DIR[(l.d + 2) % 4], largo = DIR[(l.d + (lado > 0 ? 1 : 3)) % 4];
      const celdas = [];
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) celdas.push([l.x + largo[0] * i + atras[0] * j, l.y + largo[1] * i + atras[1] * j]);
      return celdas;
    };
    const libre = (celdas) => celdas.every(([x, y]) => get(x, y) === ".");
    const poner = (celdas, destacado, forma) => {
      const xs = celdas.map((c) => c[0]), ys = celdas.map((c) => c[1]);
      const e = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1, forma: forma || "casa" };
      if (destacado) e.destacado = true;
      for (const [x, y] of celdas) set(x, y, "h");
      edificios.push(e);
      return e;
    };
    const intentar = (l, medidas, destacado, forma) => {
      for (const [a, b] of medidas) for (const lado of prob(0.5) ? [1, -1] : [-1, 1]) {
        const c = rect(l, a, b, lado);
        if (libre(c)) return poner(c, destacado, forma);
      }
      return null;
    };
    const forma = par.carpas ? "carpa" : "casa";
    // Los destacados: de los lotes más cercanos a la plaza, salteando algunos para que no queden todos juntos.
    let puestos = 0;
    for (let ronda = 0; ronda < 3 && puestos < destacados; ronda++) {
      const ls = lotes().map((l) => ({ l, k: dCentro(l.x, l.y) + azar(4) })).sort((p, q) => p.k - q.k).map((p) => p.l);
      const medidas = par.carpas ? (ronda === 0 ? [[2, 2]] : [[1, 1]]) : ronda === 0 ? [[2, 2], [3, 2], [2, 3]] : ronda === 1 ? [[2, 2], [2, 1], [1, 2]] : [[1, 1]];
      for (const l of ls) {
        if (puestos >= destacados) break;
        if (get(l.x, l.y) !== "." || (ronda === 0 && prob(0.35))) continue;
        if (intentar(l, medidas, true, forma)) puestos++;
      }
    }
    // Las casas: más cerca de la plaza primero, con algo de azar para que las afueras no queden vacías.
    const ls = lotes().map((l) => ({ l, k: dCentro(l.x, l.y) + azar(Math.max(2, Math.round(L / 3))) })).sort((p, q) => p.k - q.k).map((p) => p.l);
    let casas = 0;
    for (const l of ls) {
      if (casas >= par.casas) break;
      if (get(l.x, l.y) !== ".") continue;
      const medidas = par.carpas ? [[1, 1]] : prob(0.25) ? [[2, 2], [2, 1], [1, 1]] : prob(0.5) ? [[2, 1], [1, 1]] : prob(0.3) ? [[3, 1], [1, 1]] : [[1, 1]];
      if (intentar(l, medidas, false, forma)) casas++;
    }
    // Manzanas (pueblos grandes y ciudades): cerca del centro también se edifica el fondo, pegado a otros edificios.
    if (par.manzanas > 0) {
      const centro = r + 2 + L * 0.3 * par.manzanas;
      for (let ronda = 0; ronda < 3 && casas < par.casas; ronda++) {
        const fondo = [];
        for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
          if (g[y][x] !== "." || dCentro(x, y) > centro || DIR.some(([dx, dy]) => esCalle(x + dx, y + dy))) continue;
          const d = DIR.findIndex(([dx, dy]) => get(x + dx, y + dy) === "h");
          if (d >= 0) fondo.push({ x, y, d, k: dCentro(x, y) + azar(3) });
        }
        fondo.sort((p, q) => p.k - q.k);
        for (const l of fondo) {
          if (casas >= par.casas) break;
          if (get(l.x, l.y) !== "." || !prob(0.6)) continue;
          if (intentar(l, prob(0.4) ? [[2, 1], [1, 1]] : [[1, 1]], false, forma)) casas++;
        }
      }
    }
    // Los espacios, numerados desde la plaza hacia afuera.
    edificios.filter((e) => e.destacado).sort((p, q) => dCentro(p.x + p.w / 2, p.y + p.h / 2) - dCentro(q.x + q.w / 2, q.y + q.h / 2)).forEach((e, i) => { e.espacio = i + 1; });

    // 6. Distancia de cada cuadrado a lo construido (calles, plaza, edificios): los cultivos y el bosque van afuera.
    const dist = Array.from({ length: L }, () => Array(L).fill(Infinity));
    const cola = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if ("=oh".includes(g[y][x])) { dist[y][x] = 0; cola.push([x, y]); }
    for (let i = 0; i < cola.length; i++) {
      const [x, y] = cola[i];
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy;
        if (dentro(nx, ny) && dist[ny][nx] === Infinity) { dist[ny][nx] = dist[y][x] + 1; cola.push([nx, ny]); }
      }
    }

    // Muralla (ciudades): un contorno alrededor de la parte de adentro (los edificios más cercanos a la plaza; los de más
    // afuera quedan extramuros), un poco más grande. Adentro no van cultivos ni bosque.
    let muralla = null;
    if (par.muralla && edificios.length) {
      const orden = edificios.slice().sort((p, q) => dCentro(p.x + p.w / 2, p.y + p.h / 2) - dCentro(q.x + q.w / 2, q.y + q.h / 2));
      const ultimo = orden[Math.max(0, Math.ceil(orden.length * 0.7) - 1)];
      const R = dCentro(ultimo.x + ultimo.w / 2, ultimo.y + ultimo.h / 2) + 2, n = 14, giro = azar(100) / 100;
      const ox = cx + 0.5, oy = cy + 0.5;
      muralla = Array.from({ length: n }, (_, i) => {
        const a = ((i + giro) / n) * Math.PI * 2, q = R * (0.92 + (azar(100) / 100) * 0.16);
        return [Math.round((ox + Math.cos(a) * q) * 10) / 10, Math.round((oy + Math.sin(a) * q) * 10) / 10];
      });
    }
    const intramuros = (x, y) => !!muralla && adentro([x + 0.5, y + 0.5], muralla);

    // 7. Cultivos: parcelas en las afueras, que no tocan los edificios.
    const cultivos = [];
    const lejos = r + Math.max(3, L * 0.18);
    for (let i = 0; i < par.cultivos; i++) {
      for (let t = 0; t < 80; t++) {
        const w = entre(3, Math.max(3, Math.min(8, Math.round(L / 5)))), h = entre(3, Math.max(3, Math.min(6, Math.round(L / 6))));
        const x = entre(0, L - w), y = entre(0, L - h);
        if (dCentro(x + w / 2, y + h / 2) < lejos) continue;
        let ok = true;
        for (let yy = y; yy < y + h && ok; yy++) for (let xx = x; xx < x + w && ok; xx++) ok = g[yy][xx] === "." && dist[yy][xx] >= 2 && !intramuros(xx, yy);
        if (!ok) continue;
        for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) g[yy][xx] = "#";
        cultivos.push({ x, y, w, h, d: azar(2) - 1 });
        break;
      }
    }

    // 8. Muelles: desde la orilla hacia el agua, cerca de la calle que llega al agua.
    const muelles = [];
    if (ladoAgua >= 0 && par.muelles > 0) {
      const dA = DIR[ladoAgua], orilla = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (g[y][x] !== "~" && get(x + dA[0], y + dA[1]) === "~") orilla.push([x, y]);
      const ref = finAgua[0] || [cx, cy];
      orilla.sort((p, q) => Math.hypot(p[0] - ref[0], p[1] - ref[1]) - Math.hypot(q[0] - ref[0], q[1] - ref[1]));
      for (const [x, y] of orilla) {
        if (muelles.length >= par.muelles) break;
        if (muelles.some((m) => Math.abs(m.x - x) + Math.abs(m.y - y) < 3)) continue;
        const largo = entre(3, 5);
        let n = 0;
        while (n < largo && get(x + dA[0] * (n + 1), y + dA[1] * (n + 1)) === "~") n++;
        if (n < 2) continue;
        for (let k = 1; k <= n; k++) set(x + dA[0] * k, y + dA[1] * k, "m");
        if (g[y][x] === ".") g[y][x] = "=";
        muelles.push({ x, y, d: ladoAgua, largo: n });
      }
    }

    // 9. Bosque, árboles sueltos, rocas y charcos, con un ruido suave (así el bosque sale en manchas).
    const ruido = ruidoSuave(L);
    const pasto = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (g[y][x] === ".") pasto.push([x, y]);
    const cand = pasto.filter(([x, y]) => dist[y][x] >= 2 && !intramuros(x, y)).sort((p, q) => ruido(q[0], q[1]) - ruido(p[0], p[1]));
    const nArb = Math.round(par.arboles * pasto.length);
    for (const [x, y] of cand.slice(0, nArb)) g[y][x] = "T";
    const ruido2 = ruidoSuave(L);
    const nCh = Math.round(par.charcos * pasto.length);
    for (const [x, y] of pasto.filter(([x, y]) => g[y][x] === "." && dist[y][x] >= 2).sort((p, q) => ruido2(q[0], q[1]) - ruido2(p[0], p[1])).slice(0, nCh)) g[y][x] = "c";
    for (const [x, y] of pasto) {
      if (g[y][x] !== ".") continue;
      if (dist[y][x] >= 1 && prob(par.rocas)) g[y][x] = "r";
      else if (dist[y][x] === 1 && prob(0.07)) g[y][x] = "t";
    }

    return { v: 1, lado: L, celdas: g.map((f) => f.join("")), edificios, cultivos, muelles, muralla, agua: ladoAgua, plaza: [cx, cy], sem: azar(1000000) };
  };

  // Ruido suave entre 0 y 1: valores al azar cada 4 cuadrados, interpolados.
  function ruidoSuave(L) {
    const P = 4, n = Math.ceil(L / P) + 2, red = Array.from({ length: n * n }, () => azar(1000) / 1000);
    const v = (i, j) => red[Math.min(n - 1, j) * n + Math.min(n - 1, i)];
    const s = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / P, fy = y / P, i = Math.floor(fx), j = Math.floor(fy), tx = s(fx - i), ty = s(fy - j);
      return (v(i, j) * (1 - tx) + v(i + 1, j) * tx) * (1 - ty) + (v(i, j + 1) * (1 - tx) + v(i + 1, j + 1) * tx) * ty;
    };
  }

  // Envolvente convexa (cadena monótona).
  function envolvente(ps) {
    const pts = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length < 3) return pts;
    const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const ab = [], ar = [];
    for (const p of pts) { while (ab.length >= 2 && cruz(ab[ab.length - 2], ab[ab.length - 1], p) <= 0) ab.pop(); ab.push(p); }
    for (const p of pts.slice().reverse()) { while (ar.length >= 2 && cruz(ar[ar.length - 2], ar[ar.length - 1], p) <= 0) ar.pop(); ar.push(p); }
    return ab.slice(0, -1).concat(ar.slice(0, -1));
  }
  A.envolvente = envolvente;

  // Si un punto (en cuadrados) está dentro de un polígono.
  function adentro(p, poli) {
    let r = false;
    for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      const [xi, yi] = poli[i], [xj, yj] = poli[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) r = !r;
    }
    return r;
  }

  // ---------------------------------------------------------------- Dibujo

  // Colores de respaldo (el paquete pone los suyos en `mapa.asentamiento.colores`, y cada terreno puede cambiar algunos).
  const COLORES = {
    fondo: "#a9c48d", agua: "#6fa9b6", agua_media: "#5d97a6", agua_honda: "#4d8596", orilla: "#d9cfa6",
    calle: "#e3d7b9", calle_borde: "#b8a786", cultivo: "#a3896b", cultivo_raya: "#87705a",
    arbol: "#527d57", arbol_borde: "#2f4b36", arbol_luz: "#6f9a6f", techo: "#a9714e", techo_borde: "#5b3b29",
    destacado: "#7b8ea4", destacado_borde: "#3c4a5b", ocupado: "#d1a947", ocupado_borde: "#5f4510", ocupado_texto: "#2b1d05", resalte: "#c2362b", carpa: "#ddcda6", carpa_borde: "#7a6648",
    roca: "#a29d93", roca_borde: "#6d685f", charco: "#7eaaa3", muralla: "#9a9184", muralla_borde: "#5d564d",
    muelle: "#9c7652", muelle_borde: "#5c4330", texto: "#2b2a28",
  };
  A.COLORES = COLORES;

  const C = 20;   // lado de un cuadrado en el dibujo
  A.C = C;
  const f = (n) => (Math.round(n * 10) / 10).toString();
  const escapar = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Ruido fijo según el lugar (y la semilla del plano), entre 0 y 1: el mismo punto siempre se dibuja igual.
  const hash = (x, y, s) => {
    let h = Math.imul((x | 0) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(((y | 0) + (s | 0) * 7919) ^ 0x297a2d39, 0xc2b2ae35);
    h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
    return ((h >>> 0) % 10007) / 10007;
  };

  // Contorno de todos los cuadrados que cumplen `si(x, y)` como un solo camino, unidos (autotile): cada esquina que no tiene
  // vecinos del mismo tipo a los dos lados se redondea, y cada rincón (dos vecinos y la diagonal del mismo tipo, el cuadrado
  // vacío) se rellena con una curva. Afuera del plano cuenta como el cuadrado más cercano, así no se redondea en el borde.
  A.contorno = function (L, si, radio) {
    const cl = (v) => Math.max(0, Math.min(L - 1, v));
    const es = (x, y) => si(cl(x), cl(y));
    const R = (radio === undefined ? 0.5 : radio) * C, RF = Math.min(R, 0.4 * C);
    let d = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const x0 = x * C, y0 = y * C, x1 = x0 + C, y1 = y0 + C;
      if (si(x, y)) {
        const arriba = es(x, y - 1), abajo = es(x, y + 1), izq = es(x - 1, y), der = es(x + 1, y);
        const esq = [
          { k: [x1, y0], a: [x1 - R, y0], b: [x1, y0 + R], r: !arriba && !der },
          { k: [x1, y1], a: [x1, y1 - R], b: [x1 - R, y1], r: !der && !abajo },
          { k: [x0, y1], a: [x0 + R, y1], b: [x0, y1 - R], r: !abajo && !izq },
          { k: [x0, y0], a: [x0, y0 + R], b: [x0 + R, y0], r: !izq && !arriba },
        ];
        d += "M" + f(x0 + C / 2) + " " + f(y0);
        for (const e of esq) d += e.r && R > 0 ? "L" + f(e.a[0]) + " " + f(e.a[1]) + "A" + f(R) + " " + f(R) + " 0 0 1 " + f(e.b[0]) + " " + f(e.b[1]) : "L" + f(e.k[0]) + " " + f(e.k[1]);
        d += "Z";
      } else if (RF > 0) {
        // Rincones: el cuadrado vacío lleva un relleno curvo en cada esquina donde se juntan dos vecinos (y su diagonal).
        for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          if (!dentro2(L, x + dx, y) && !dentro2(L, x, y + dy)) continue;
          if (!(es(x + dx, y) && es(x, y + dy) && es(x + dx, y + dy))) continue;
          const kx = dx < 0 ? x0 : x1, ky = dy < 0 ? y0 : y1, ux = -dx, vy = -dy;
          const p1 = [kx + ux * RF, ky], p2 = [kx, ky + vy * RF];
          const barrido = ux * vy > 0 ? 1 : 0;
          d += "M" + f(p1[0]) + " " + f(p1[1]) + "L" + f(kx) + " " + f(ky) + "L" + f(p2[0]) + " " + f(p2[1]) + "A" + f(RF) + " " + f(RF) + " 0 0 " + barrido + " " + f(p1[0]) + " " + f(p1[1]) + "Z";
        }
      }
    }
    return d;
  };
  const dentro2 = (L, x, y) => x >= 0 && y >= 0 && x < L && y < L;

  // El plano como SVG. `op.colores`: los del paquete; `op.titulo` / `op.subtitulo`: el nombre arriba a la izquierda;
  // `op.espacios`: { número de espacio: texto } (lo que hay en cada espacio, para el cartelito al pasar el mouse; los que
  // tienen texto se dibujan como ocupados, con su número). `op.resaltar`: número de un espacio al que se le dibuja un aro.
  A.svg = function (plano, op) {
    op = op || {};
    const K = Object.assign({}, COLORES, op.colores || {});
    const L = plano.lado, W = L * C, s = plano.sem || 0;
    const fila = plano.celdas;
    const at = (x, y) => (x >= 0 && y >= 0 && x < L && y < L ? fila[y][x] : null);
    const de = (cs) => (x, y) => cs.includes(at(x, y));
    const id = "as" + (++svgSeq);
    let o = '<svg class="as-mapa" viewBox="0 0 ' + W + " " + W + '"' + (op.ancho ? ' width="' + Math.round(op.ancho) + '" height="' + Math.round(op.ancho) + '"' : "") + ' role="img" aria-label="' + escapar(T("asentamiento.plano_de", { titulo: (op.titulo || T("asentamiento.el_asentamiento")) })) + '">';
    o += "<defs>" + [0, 1].map((d) => '<pattern id="' + id + "c" + d + '" patternUnits="userSpaceOnUse" width="5" height="5"' + (d ? ' patternTransform="rotate(90)"' : "") + '><rect width="5" height="5" fill="' + K.cultivo + '"/><path d="M0 1.5H5" stroke="' + K.cultivo_raya + '" stroke-width="1.4"/></pattern>').join("") + "</defs>";
    o += '<rect width="' + W + '" height="' + W + '" fill="' + K.fondo + '"/>';
    // Manchas suaves en el pasto.
    let man = "";
    for (let y = 0; y < L; y += 2) for (let x = 0; x < L; x += 2) if (hash(x, y, s) < 0.18) man += '<circle cx="' + f((x + hash(y, x, s) * 2) * C) + '" cy="' + f((y + hash(x + 7, y, s) * 2) * C) + '" r="' + f(C * (0.8 + hash(x, y + 3, s))) + '"/>';
    o += '<g fill="#000" opacity="0.035">' + man + "</g>";
    // Cultivos: parcelas rayadas.
    for (const c of plano.cultivos || []) o += '<rect x="' + f(c.x * C + 2) + '" y="' + f(c.y * C + 2) + '" width="' + f(c.w * C - 4) + '" height="' + f(c.h * C - 4) + '" rx="3" fill="url(#' + id + "c" + (c.d ? 1 : 0) + ')" stroke="' + K.cultivo_raya + '" stroke-width="1.5"/>';
    const mur = plano.muralla && plano.muralla.length > 2 ? plano.muralla : null;
    // Agua: la orilla (arena) por fuera y tres tonos según lo lejos que está de la tierra.
    if (fila.some((r) => r.includes("~") || r.includes("m"))) {
      const dist = distanciaAgua(plano);
      const agua = (x, y) => "~m".includes(at(x, y));
      const dAgua = agua;
      const cAgua = A.contorno(L, dAgua);
      o += '<path d="' + cAgua + '" fill="' + K.agua + '" stroke="' + K.orilla + '" stroke-width="' + f(C * 0.8) + '" stroke-linejoin="round"/>';
      o += '<path d="' + cAgua + '" fill="' + K.agua + '"/>';
      o += '<path d="' + A.contorno(L, (x, y) => dist[y][x] >= 2) + '" fill="' + K.agua_media + '"/>';
      o += '<path d="' + A.contorno(L, (x, y) => dist[y][x] >= 4) + '" fill="' + K.agua_honda + '"/>';
    }
    // Charcos.
    if (fila.some((r) => r.includes("c"))) {
      const cCh = A.contorno(L, de("c"));
      o += '<path d="' + cCh + '" fill="' + K.charco + '" stroke="' + K.arbol_borde + '" stroke-opacity="0.45" stroke-width="2.5"/><path d="' + cCh + '" fill="' + K.charco + '"/>';
    }
    // Calles y plaza: un borde oscuro, la plaza y después el relleno de las calles (del mismo color que la plaza).
    const esCalle = de("=o");
    let dc = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (!esCalle(x, y)) continue;
      const cxp = (x + 0.5) * C, cyp = (y + 0.5) * C;
      let algo = false;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (esCalle(x + dx, y + dy) && (at(x, y) === "=" || at(x + dx, y + dy) === "=")) { dc += "M" + f(cxp) + " " + f(cyp) + "L" + f(cxp + dx * C) + " " + f(cyp + dy * C); algo = true; }
      }
      // Una calle que llega al borde del plano sigue hasta el borde.
      if (at(x, y) === "=") {
        for (const [dx, dy] of DIR) if (at(x + dx, y + dy) === null) { dc += "M" + f(cxp) + " " + f(cyp) + "L" + f(cxp + dx * C) + " " + f(cyp + dy * C); algo = true; }
        if (!algo && !DIR.some(([dx, dy]) => esCalle(x + dx, y + dy))) dc += "M" + f(cxp) + " " + f(cyp) + "l0 0.1";
      }
    }
    const cPlaza = A.contorno(L, de("o"), 0.5);
    o += '<path d="' + dc + '" fill="none" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.62) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    o += '<path d="' + cPlaza + '" fill="' + K.calle + '" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.24) + '"/><path d="' + cPlaza + '" fill="' + K.calle + '"/>';   // el borde, por separado del relleno: si no, se ven las líneas entre cuadrados
    o += '<path d="' + dc + '" fill="none" stroke="' + K.calle + '" stroke-width="' + f(C * 0.46) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    if (plano.plaza && at(plano.plaza[0], plano.plaza[1]) === "o") {
      const [px, py] = plano.plaza;
      o += '<circle cx="' + f((px + 0.5) * C) + '" cy="' + f((py + 0.5) * C) + '" r="' + f(C * 0.28) + '" fill="' + K.agua_media + '" stroke="' + K.muralla_borde + '" stroke-width="2.5"/>';
    }
    // Muelles: tablones desde la orilla.
    for (const m of plano.muelles || []) {
      const [dx, dy] = DIR[m.d], ax = (m.x + 0.5) * C, ay = (m.y + 0.5) * C, bx = ax + dx * (m.largo + 0.4) * C, by = ay + dy * (m.largo + 0.4) * C;
      const an = C * 0.36, x0 = Math.min(ax, bx) - (dx ? 0 : an / 2), y0 = Math.min(ay, by) - (dy ? 0 : an / 2), w = Math.abs(bx - ax) + (dx ? 0 : an), h = Math.abs(by - ay) + (dy ? 0 : an);
      let tablas = "";
      const n = Math.floor((m.largo + 0.4) * C / 4);
      for (let k = 1; k < n; k++) tablas += dx ? "M" + f(x0 + k * 4) + " " + f(y0) + "v" + f(h) : "M" + f(x0) + " " + f(y0 + k * 4) + "h" + f(w);
      o += '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + K.muelle + '" stroke="' + K.muelle_borde + '" stroke-width="1.2"/><path d="' + tablas + '" stroke="' + K.muelle_borde + '" stroke-width="0.6" opacity="0.6"/>';
    }
    // Árboles: copas redondas; primero todas un poco más grandes en oscuro (así un bosque tiene un solo borde), después el verde y la luz.
    const copas = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const t = at(x, y);
      if (t === "T") {
        const n = 2 + (hash(x, y, s) > 0.6 ? 1 : 0);
        for (let k = 0; k < n; k++) copas.push([(x + 0.5 + (hash(x * 3 + k, y, s) - 0.5) * 0.7) * C, (y + 0.5 + (hash(x, y * 3 + k, s) - 0.5) * 0.7) * C, C * (0.42 + hash(x + k, y + k, s) * 0.2)]);
      } else if (t === "t") copas.push([(x + 0.5 + (hash(x, y, s) - 0.5) * 0.4) * C, (y + 0.5 + (hash(y, x, s) - 0.5) * 0.4) * C, C * (0.3 + hash(x, y + 1, s) * 0.12)]);
    }
    if (copas.length) {
      o += '<g fill="' + K.arbol_borde + '">' + copas.map(([x, y, r]) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + 1.8) + '"/>').join("") + "</g>";
      o += '<g fill="' + K.arbol + '">' + copas.map(([x, y, r]) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '"/>').join("") + "</g>";
      o += '<g fill="' + K.arbol_luz + '">' + copas.map(([x, y, r]) => '<circle cx="' + f(x - r * 0.28) + '" cy="' + f(y - r * 0.28) + '" r="' + f(r * 0.45) + '"/>').join("") + "</g>";
    }
    // Rocas.
    let ro = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (at(x, y) === "r") {
      const cx = (x + 0.5) * C, cy = (y + 0.5) * C, rr = C * (0.22 + hash(x, y, s) * 0.18);
      ro += '<path d="M' + [0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2 + hash(x, y + k, s), q = rr * (0.75 + hash(x + k, y, s) * 0.4); return f(cx + Math.cos(a) * q) + " " + f(cy + Math.sin(a) * q * 0.8); }).join("L") + 'Z"/>';
    }
    if (ro) o += '<g fill="' + K.roca + '" stroke="' + K.roca_borde + '" stroke-width="1.2">' + ro + "</g>";
    // Muralla (arriba del bosque): se corta donde pasa por el agua. Donde la cruza una calle hay un portón (la calle pasa por
    // encima, entre dos torres); en cada vértice, una torre.
    if (mur) {
      let dm = "", abierto = false;
      for (let i = 0; i < mur.length; i++) {
        const [ax, ay] = mur[i], [bx, by] = mur[(i + 1) % mur.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n, agua = "~m".includes(at(Math.floor(x), Math.floor(y)) || "");
          if (agua) { abierto = false; continue; }
          dm += (abierto ? "L" : "M") + f(x * C) + " " + f(y * C);
          abierto = true;
        }
      }
      let portones = "", tor = mur.filter(([x, y]) => !"~m".includes(at(Math.floor(x), Math.floor(y)) || "")).map(([x, y]) => '<circle cx="' + f(x * C) + '" cy="' + f(y * C) + '" r="' + f(C * 0.36) + '"/>').join("");
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (at(x, y) !== "=") continue;
        for (const [dx, dy] of DIR) {
          if (!esCalle(x + dx, y + dy) && at(x + dx, y + dy) !== null) continue;
          const a = adentro([x + 0.5, y + 0.5], mur), b = adentro([x + dx + 0.5, y + dy + 0.5], mur);
          if (!a || b) continue;
          const ax = (x + 0.5) * C, ay = (y + 0.5) * C, mx = ax + (dx * C) / 2, my = ay + (dy * C) / 2, px = dy * C * 0.42, py = dx * C * 0.42;
          portones += "M" + f(ax) + " " + f(ay) + "L" + f(ax + dx * C) + " " + f(ay + dy * C);
          tor += '<circle cx="' + f(mx + px) + '" cy="' + f(my + py) + '" r="' + f(C * 0.26) + '"/><circle cx="' + f(mx - px) + '" cy="' + f(my - py) + '" r="' + f(C * 0.26) + '"/>';
        }
      }
      o += '<path d="' + dm + '" fill="none" stroke="' + K.muralla_borde + '" stroke-width="' + f(C * 0.5) + '" stroke-linejoin="round" stroke-linecap="round"/><path d="' + dm + '" fill="none" stroke="' + K.muralla + '" stroke-width="' + f(C * 0.32) + '" stroke-linejoin="round" stroke-linecap="round"/>';
      if (portones) o += '<path d="' + portones + '" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.62) + '"/><path d="' + portones + '" stroke="' + K.calle + '" stroke-width="' + f(C * 0.46) + '"/>';
      o += '<g fill="' + K.muralla + '" stroke="' + K.muralla_borde + '" stroke-width="1.6">' + tor + "</g>";
    }
    // Edificios: techo a dos aguas (cumbrera a lo largo del lado largo, con tablas de costado), o carpas.
    const esp = op.espacios || {};
    for (const e of plano.edificios || []) {
      const ins = C * 0.12, x0 = e.x * C + ins, y0 = e.y * C + ins, w = e.w * C - 2 * ins, h = e.h * C - 2 * ins;
      const ocup = !!(e.destacado && esp[e.espacio]);   // un punto de interés lo ocupa
      const techo = ocup ? K.ocupado : e.destacado ? K.destacado : K.techo, borde = ocup ? K.ocupado_borde : e.destacado ? K.destacado_borde : K.techo_borde;
      const titulo = e.destacado ? "<title>" + escapar(T("asentamiento.espacio", { espacio: e.espacio, x: (esp[e.espacio] || T("asentamiento.libre")) })) + "</title>" : "";
      const attr = e.destacado ? ' class="as-destacado' + (ocup ? " as-ocupado" : "") + '" data-as-espacio="' + e.espacio + '"' : "";
      // El número del espacio, sobre los ocupados; y un aro rojo en el que se quiere ver (`op.resaltar`).
      const marca = (cx, cy, r) => (ocup ? '<text x="' + f(cx) + '" y="' + f(cy) + '" font-size="' + f(Math.min(C * 0.8, r * 1.1)) + '" font-family="Georgia, serif" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="' + K.ocupado_texto + '">' + e.espacio + "</text>" : "") +
        (e.destacado && op.resaltar === e.espacio ? '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(Math.max(r, C * 0.5) + C * 0.45) + '" fill="none" stroke="' + K.resalte + '" stroke-width="3"/>' : "");
      if (e.forma === "carpa") {
        const cx = x0 + w / 2, cy = y0 + h / 2, rr = Math.min(w, h) / 2;
        let rayos = "";
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + hash(e.x, e.y, s); rayos += "M" + f(cx) + " " + f(cy) + "L" + f(cx + Math.cos(a) * rr) + " " + f(cy + Math.sin(a) * rr); }
        o += "<g" + attr + ">" + titulo + '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(rr) + '" fill="' + (e.destacado ? techo : K.carpa) + '" stroke="' + (e.destacado ? borde : K.carpa_borde) + '" stroke-width="1.4"/><path d="' + rayos + '" stroke="' + (e.destacado ? borde : K.carpa_borde) + '" stroke-width="0.7" opacity="0.7"/>' + (ocup ? "" : '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="1.6" fill="' + (e.destacado ? borde : K.carpa_borde) + '"/>') + marca(cx, cy, rr) + "</g>";
        continue;
      }
      const largo = w >= h, n = Math.max(2, Math.floor((largo ? w : h) / 3.2));
      let lineas = "";
      for (let k = 1; k < n; k++) lineas += largo ? "M" + f(x0 + (w * k) / n) + " " + f(y0) + "v" + f(h) : "M" + f(x0) + " " + f(y0 + (h * k) / n) + "h" + f(w);
      const cumbrera = largo ? "M" + f(x0) + " " + f(y0 + h / 2) + "h" + f(w) : "M" + f(x0 + w / 2) + " " + f(y0) + "v" + f(h);
      const tono = (hash(e.x, e.y, s) - 0.5) * 0.18;
      const sombra = largo ? '<rect x="' + f(x0) + '" y="' + f(y0 + h / 2) + '" width="' + f(w) + '" height="' + f(h / 2) + '"' : '<rect x="' + f(x0 + w / 2) + '" y="' + f(y0) + '" width="' + f(w / 2) + '" height="' + f(h) + '"';
      o += "<g" + attr + ">" + titulo + '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + techo + '"/>' +
        sombra + ' fill="#000" opacity="' + f(0.16 + tono) + '"/>' +
        '<path d="' + lineas + '" stroke="' + borde + '" stroke-width="0.6" opacity="0.45"/><path d="' + cumbrera + '" stroke="' + borde + '" stroke-width="1.3"/>' +
        '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="none" stroke="' + borde + '" stroke-width="1.4"/>' + marca(x0 + w / 2, y0 + h / 2, Math.min(w, h) / 2) + "</g>";
    }
    if (op.titulo) {
      const t = (y, tam, txt) => '<text x="' + f(C * 0.8) + '" y="' + f(y) + '" font-size="' + f(tam) + '" font-family="Georgia, \'Times New Roman\', serif" font-weight="700" fill="' + K.texto + '" stroke="' + K.fondo + '" stroke-width="' + f(tam * 0.18) + '" paint-order="stroke" stroke-linejoin="round">' + escapar(txt) + "</text>";
      const tam = Math.max(12, W / 22);
      o += t(tam * 1.25, tam, op.titulo) + (op.subtitulo ? t(tam * 1.25 + tam * 0.85, tam * 0.55, op.subtitulo) : "");
    }
    return o + "</svg>";
  };
  let svgSeq = 0;

  // Para cada cuadrado de agua, a cuántos cuadrados está de la tierra (1 = toca tierra). Afuera del plano cuenta como agua.
  function distanciaAgua(plano) {
    const L = plano.lado, fila = plano.celdas;
    const d = Array.from({ length: L }, () => Array(L).fill(0));
    const cola = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (!"~m".includes(fila[y][x])) continue;
      d[y][x] = Infinity;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L && ny < L && !"~m".includes(fila[ny][nx])) { d[y][x] = 1; break; }
      }
      if (d[y][x] === 1) cola.push([x, y]);
    }
    for (let i = 0; i < cola.length; i++) {
      const [x, y] = cola[i];
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L && ny < L && d[ny][nx] === Infinity) { d[ny][nx] = d[y][x] + 1; cola.push([nx, ny]); }
      }
    }
    return d;
  }
  A.distanciaAgua = distanciaAgua;

  N.asentamiento = A;
})(Narrador);
