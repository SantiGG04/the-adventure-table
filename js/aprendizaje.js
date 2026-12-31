// Correcciones del jugador: "frase → interpretación corregida". Se reutilizan con frases parecidas
// y se pueden exportar como datos de entrenamiento para el clasificador de la capa 2.
// Se guardan en el navegador, compartidas entre partidas (son sobre cómo escribe el jugador, no sobre la partida).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  // Cada idioma guarda las suyas: con las frases de uno no se adivina qué se quiso decir en otro. La de español es la de siempre.
  const CLAVES = { es: "narrador.aprendizaje", en: "narrador.aprendizaje.en" };
  const clave = () => CLAVES[N.idioma.partida] || CLAVES.es;
  const FORMATO = 1;
  const MAXIMO = 2000;

  // Palabras de relleno: no dicen de qué se pregunta ("cómo es el lugar" y "cómo es el guardián" comparten todo menos el tema).
  const RELLENO = {
    es: new Set("como es son el la los las un una unos unas lo al del de en y a e o u que cual cuales mi tu su sus mis tus me te se nos".split(" ")),
    en: new Set("how is are was were am the a an some it its this that these those to of in on at and or what whats which my your his her their our me you him them us i we he she they im do does did like about for from with".split(" ")),
  };

  // Verbos y palabras de pregunta que no dicen de qué se trata.
  const GENERICAS = {
    es: new Set("hay describi describime describir contame tipo clase algo tiene tienen hace hacen".split(" ")),
    en: new Set("there theres describe tell kind sort type something anything have has look looks make makes".split(" ")),
  };
  const relleno = () => RELLENO[N.idioma.partida] || RELLENO.es, genericas = () => GENERICAS[N.idioma.partida] || GENERICAS.es;

  // Las palabras de una clave que sí dicen de qué se pregunta (sin relleno, sin menciones, de 4 letras o más).
  function palabrasClave(clave) {
    const r = relleno(), g = genericas();
    return String(clave).split(" ").filter((w) => w.length >= 4 && !r.has(w) && !g.has(w) && !/^[@#!%]/.test(w));
  }

  // Parecido entre dos claves (texto normalizado, menciones como @ o #). 0 = no se parecen.
  // Cuentan las palabras en común y, sobre todo, que empiecen igual ("qué hay en el cofre" ≈ "qué hay en la caja").
  // Pero si las dos frases tienen palabras con contenido y no comparten ninguna, no se parecen
  // ("cómo es el lugar" ≠ "cómo es el mercader", aunque empiecen igual).
  function similitud(a, b) {
    if (a === b) return 2;
    const x = a.split(" ").filter(Boolean), y = b.split(" ").filter(Boolean);
    if (!x.length || !y.length) return 0;
    const r = relleno(), cx = x.filter((w) => !r.has(w)), cy = y.filter((w) => !r.has(w));
    if (cx.length && cy.length && !cx.some((w) => cy.includes(w))) return 0;
    let prefijo = 0;
    while (prefijo < 3 && prefijo < x.length && prefijo < y.length && x[prefijo] === y[prefijo]) prefijo++;
    const sx = new Set(x), sy = new Set(y);
    let comunes = 0;
    for (const w of sx) if (sy.has(w)) comunes++;
    const dice = (2 * comunes) / (sx.size + sy.size);
    if (prefijo >= 2 && dice >= 0.5) return dice + 0.1 * prefijo;
    return dice >= 0.8 ? dice : 0;
  }

  const A = {
    CLAVES,
    similitud,

    // Dónde se guarda (las pruebas lo reemplazan por memoria).
    almacen: {
      leer() { try { return N.almacen.leer(clave()); } catch (e) { return null; } },
      escribir(t) { try { N.almacen.escribir(clave(), t); } catch (e) { /* sin almacenamiento: se pierde al cerrar */ } },
    },

    datos() {
      try {
        const d = JSON.parse(A.almacen.leer());
        if (d && d.formato === FORMATO && Array.isArray(d.ejemplos)) return d;
      } catch (e) { /* vacío o dañado */ }
      return { formato: FORMATO, ejemplos: [] };
    },

    guardar(d) { A.almacen.escribir(JSON.stringify(d)); },

    // ejemplo: { texto, clave, propuesta: { intencion, parametros }, corregida: { intencion, parametros }, paquetes }
    // Devuelve { ejemplo, anterior }: lo guardado y la corrección previa de la misma frase (para poder deshacer).
    registrar(ejemplo) {
      if (!ejemplo.clave) return null;
      const d = A.datos();
      const anterior = d.ejemplos.find((e) => e.clave === ejemplo.clave) || null;
      d.ejemplos = d.ejemplos.filter((e) => e.clave !== ejemplo.clave);
      const nuevo = Object.assign({ fecha: new Date().toISOString() }, ejemplo);
      d.ejemplos.push(nuevo);
      if (d.ejemplos.length > MAXIMO) d.ejemplos = d.ejemplos.slice(-MAXIMO);
      A.guardar(d);
      return { ejemplo: nuevo, anterior };
    },

    // Deshace un registrar(): saca la corrección y vuelve a poner la que había (si había).
    olvidar(r) {
      if (!r || !r.ejemplo) return;
      A.borrar(r.ejemplo.clave);
      if (r.anterior) A.registrar(r.anterior);
    },

    // La corrección más parecida a `clave` que siga teniendo sentido con el contenido activo.
    // Devuelve { intencion, parametros, ejemplo } o null.
    buscar(clave, c) {
      if (!clave) return null;
      const ids = new Set(N.interprete.intenciones(c).map((i) => i.id));
      let mejor = null, puntaje = 0;
      const ejemplos = A.datos().ejemplos;
      for (let i = ejemplos.length - 1; i >= 0; i--) { // los más nuevos ganan los empates
        const e = ejemplos[i];
        if (!e.corregida || !ids.has(e.corregida.intencion)) continue;
        const s = similitud(clave, e.clave);
        if (s > puntaje) { puntaje = s; mejor = e; }
      }
      return mejor ? { intencion: mejor.corregida.intencion, parametros: mejor.corregida.parametros || {}, ejemplo: mejor } : null;
    },

    // Para una frase nueva que no se parece a ninguna corregida: la tabla (u otro parámetro de catálogo) de la
    // corrección más reciente de la MISMA intención que comparta una palabra con contenido
    // ("describime el cofre" ← corregido antes en "cómo es el cofre"). Devuelve { parametros, ejemplo } o null.
    buscarPorPalabras(clave, c, intencion) {
      const mias = palabrasClave(clave);
      if (!mias.length) return null;
      const ejemplos = A.datos().ejemplos;
      for (let i = ejemplos.length - 1; i >= 0; i--) {
        const e = ejemplos[i];
        if (!e.corregida || e.corregida.intencion !== intencion) continue;
        const suyas = palabrasClave(e.clave);
        if (mias.some((w) => suyas.includes(w))) return { parametros: e.corregida.parametros || {}, ejemplo: e };
      }
      return null;
    },

    // Las correcciones relacionadas con `clave`, de la más parecida a la menos: las frases parecidas
    // o que comparten una palabra con contenido. Para sugerir opciones cuando no hay una frase igual.
    parecidas(clave, c) {
      if (!clave) return [];
      const ids = new Set(N.interprete.intenciones(c).map((i) => i.id));
      const mias = palabrasClave(clave);
      const res = [];
      const ejemplos = A.datos().ejemplos;
      for (let i = ejemplos.length - 1; i >= 0; i--) { // los más nuevos primero
        const e = ejemplos[i];
        if (!e.corregida || !ids.has(e.corregida.intencion)) continue;
        let s = similitud(clave, e.clave);
        if (!s && mias.some((w) => palabrasClave(e.clave).includes(w))) s = 0.05;
        if (s > 0) res.push({ s, e });
      }
      res.sort((a, b) => b.s - a.s); // el orden es estable: a igual parecido, el más nuevo antes
      return res.map((x) => x.e);
    },

    borrar(clave) {
      const d = A.datos();
      d.ejemplos = d.ejemplos.filter((e) => e.clave !== clave);
      A.guardar(d);
    },

    borrarTodo() { A.guardar({ formato: FORMATO, ejemplos: [] }); },

    exportar() { return JSON.stringify(A.datos(), null, 2); },
  };

  N.aprendizaje = A;
})(Narrador);
