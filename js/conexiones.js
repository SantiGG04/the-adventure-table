// Conexiones entre elementos de las listas (PNJs, lugares, hilos, PJs…): el «mapa mental» de la partida.
// Es del motor, no de un paquete. Cada conexión une dos elementos (sin dirección) con una intensidad de 1 a 5 y un tipo.
//
// Hay dos orígenes:
//  - a mano: se guardan en `partida.datos.conexiones` → { id, a: {lista, id}, b: {lista, id}, fuerza, tipo, nota };
//  - derivadas: salen solas de los campos que el paquete marca con `conexion: { fuerza, tipo }` (ej. aliados, enemigos,
//    lugar). No se guardan aparte. Si el jugador fija una a mano entre los mismos dos elementos, la manual reemplaza a la derivada.
(function (N) {
  "use strict";

  const T = N.idioma.t;
  const U = N.utiles;
  const C = {};

  C.FUERZA_MIN = 1;
  C.FUERZA_MAX = 5;
  C.FUERZA_DEFECTO = 3;
  C.NOMBRES_FUERZA = { 1: T("conexiones.muy_debil"), 2: T("conexiones.debil"), 3: T("conexiones.media"), 4: T("conexiones.fuerte"), 5: T("conexiones.muy_fuerte") };

  // Tipos que se sugieren al crear una a mano (el tipo es texto libre) y su color en el mapa.
  C.TIPOS = [
    { id: "aliado", texto: T("conexiones.aliado"), color: "#2e8b57" },
    { id: "enemigo", texto: T("conexiones.enemigo"), color: "#c0392b" },
    { id: "familia", texto: T("conexiones.familia"), color: "#8e5bb5" },
    { id: "trabajo", texto: T("conexiones.trabajo"), color: "#2874a6" },
    { id: "otro", texto: T("conexiones.otro"), color: "#7f8c8d" },
  ];

  C.limitarFuerza = function (f) {
    const n = Math.round(Number(f));
    if (Number.isNaN(n)) return C.FUERZA_DEFECTO;
    return Math.min(C.FUERZA_MAX, Math.max(C.FUERZA_MIN, n));
  };

  C.colorDeTipo = function (tipo) {
    const t = U.normalizar(tipo);
    const conocido = C.TIPOS.find((x) => U.normalizar(x.id) === t || U.normalizar(x.texto) === t);
    return conocido ? conocido.color : "#7f8c8d";
  };

  const ref = (lista, id) => ({ lista, id });
  const mismo = (x, y) => x.lista === y.lista && x.id === y.id;
  // Clave de un par sin importar el orden.
  C.clavePar = function (a, b) {
    const ka = a.lista + ":" + a.id, kb = b.lista + ":" + b.id;
    return ka < kb ? ka + "|" + kb : kb + "|" + ka;
  };

  C.manuales = function (partida) {
    if (!partida.datos.conexiones) partida.datos.conexiones = [];
    return partida.datos.conexiones;
  };

  // Un elemento existe (y no está tachado) en su lista.
  function existe(partida, r) {
    return partida.lista(r.lista).some((e) => e.id === r.id);
  }

  C.elemento = function (partida, r) {
    return partida.lista(r.lista).find((e) => e.id === r.id) || null;
  };

  // Conexiones que salen de los campos del paquete marcados con `conexion`.
  C.derivadas = function (partida, contenido) {
    const res = [];
    const listas = (contenido && contenido.estado && contenido.estado.listas) || {};
    for (const [lk, def] of Object.entries(listas)) {
      for (const [ck, cd] of Object.entries(def.campos || {})) {
        // Campo `relaciones` ({ id → nivel }): cada fila cuyo nivel declara `conexion` (ej. Aliado, Enemigo) es una conexión
        // con esa intensidad y ese tipo; los niveles sin `conexion` (Neutral) no conectan.
        if (cd.tipo === "relaciones") {
          const niveles = {};
          for (const n of cd.niveles || []) if (n.conexion && typeof n.conexion === "object") niveles[n.id] = n;
          for (const el of partida.lista(lk)) {
            const v = (el.campos || {})[ck];
            if (!v || typeof v !== "object" || Array.isArray(v)) continue;
            for (const [id, nv] of Object.entries(v)) {
              const n = niveles[nv];
              if (!n) continue;
              const l = (cd.listas || []).find((x) => partida.lista(x).some((y) => y.id === String(id)));
              if (!l) continue;
              const a = ref(lk, el.id), d = ref(l, String(id));
              if (mismo(a, d)) continue;
              res.push({ derivada: true, a, b: d, fuerza: C.limitarFuerza(n.conexion.fuerza === undefined ? C.FUERZA_DEFECTO : n.conexion.fuerza), tipo: String(n.conexion.tipo || n.texto || nv), campo: ck, de: cd.texto || ck });
            }
          }
          continue;
        }
        if (!cd.conexion || typeof cd.conexion !== "object") continue;
        const fuerza = C.limitarFuerza(cd.conexion.fuerza === undefined ? C.FUERZA_DEFECTO : cd.conexion.fuerza);
        const tipo = String(cd.conexion.tipo || cd.texto || ck);
        for (const el of partida.lista(lk)) {
          const v = (el.campos || {})[ck];
          let destinos = [];
          if (cd.tipo === "lista" && cd.lista && v) destinos = [ref(cd.lista, String(v))];
          else if (cd.tipo === "varios" && Array.isArray(v)) {
            for (const id of v) for (const l of cd.listas || []) if (partida.lista(l).some((x) => x.id === String(id))) destinos.push(ref(l, String(id)));
          }
          for (const d of destinos) {
            const a = ref(lk, el.id);
            if (mismo(a, d)) continue;
            res.push({ derivada: true, a, b: d, fuerza, tipo, campo: ck, de: cd.texto || ck });
          }
        }
      }
    }
    return res;
  };

  // Todas las conexiones vigentes: las manuales y las derivadas que ninguna manual reemplaza.
  // Entre el mismo par, las derivadas se juntan en una (la de mayor intensidad). Se descartan las que apuntan a algo borrado.
  C.todas = function (partida, contenido) {
    const res = [];
    const vistas = new Set();
    for (const c of C.manuales(partida)) {
      if (!existe(partida, c.a) || !existe(partida, c.b)) continue;
      res.push(c);
      vistas.add(C.clavePar(c.a, c.b));
    }
    const porPar = new Map();
    for (const d of C.derivadas(partida, contenido)) {
      const k = C.clavePar(d.a, d.b);
      if (vistas.has(k) || !existe(partida, d.a) || !existe(partida, d.b)) continue;
      const previa = porPar.get(k);
      if (!previa || d.fuerza > previa.fuerza) porPar.set(k, d);
    }
    for (const d of porPar.values()) res.push(d);
    return res;
  };

  // Crea (o actualiza, si ya hay una manual entre los dos) una conexión a mano. Devuelve la conexión.
  C.guardar = function (partida, { a, b, fuerza, tipo, nota }) {
    if (!a || !b || mismo(a, b)) return null;
    if (!existe(partida, a) || !existe(partida, b)) return null;
    const k = C.clavePar(a, b);
    let c = C.manuales(partida).find((x) => C.clavePar(x.a, x.b) === k);
    if (!c) {
      c = { id: U.nuevoId(), a: ref(a.lista, a.id), b: ref(b.lista, b.id), fuerza: C.FUERZA_DEFECTO, tipo: "", nota: "" };
      C.manuales(partida).push(c);
    }
    if (fuerza !== undefined) c.fuerza = C.limitarFuerza(fuerza);
    if (tipo !== undefined) c.tipo = String(tipo || "").trim();
    if (nota !== undefined) c.nota = String(nota || "").trim();
    partida.cambio();
    return c;
  };

  C.borrar = function (partida, id) {
    partida.datos.conexiones = C.manuales(partida).filter((c) => c.id !== id);
    partida.cambio();
  };

  // Al borrar un elemento se van sus conexiones a mano.
  C.quitarDe = function (partida, lista, id) {
    if (!partida.datos.conexiones) return;
    partida.datos.conexiones = partida.datos.conexiones.filter((c) => !(mismo(c.a, { lista, id }) || mismo(c.b, { lista, id })));
  };

  // Conexiones de un elemento, de la más fuerte a la más débil: [{ con: {lista,id}, conexion }].
  C.vecinos = function (todas, nodo, nombrar) {
    const res = [];
    for (const c of todas) {
      if (mismo(c.a, nodo)) res.push({ con: c.b, conexion: c });
      else if (mismo(c.b, nodo)) res.push({ con: c.a, conexion: c });
    }
    return res.sort((x, y) => y.conexion.fuerza - x.conexion.fuerza || (nombrar ? nombrar(x.con).localeCompare(nombrar(y.con)) : 0));
  };

  // Elige uno de los vecinos con un dado ponderado por la intensidad (más fuerte = más chance). El dado decide, no otra cosa.
  // Devuelve { elegido, tirada, total, candidatos: [{ vecino, desde, hasta, probabilidad }] } o null si no hay candidatos.
  C.elegir = function (vecinos) {
    const total = vecinos.reduce((s, v) => s + v.conexion.fuerza, 0);
    if (!vecinos.length || total < 1) return null;
    let acum = 0;
    const candidatos = vecinos.map((v) => {
      const desde = acum + 1;
      acum += v.conexion.fuerza;
      return { vecino: v, desde, hasta: acum, probabilidad: v.conexion.fuerza / total };
    });
    const tirada = U.azar(total);
    const elegido = candidatos.find((c) => tirada >= c.desde && tirada <= c.hasta);
    return { elegido: elegido.vecino, tirada, total, candidatos };
  };

  N.conexiones = C;
})(Narrador);
