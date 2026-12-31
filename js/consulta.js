// La consulta a la IA para interpretar una tirada: qué se le manda y en qué estado está el pedido.
// El pedido lo hace `Narrador.interpretacion.interpretar` (js/interpretacion.js). Si ese archivo no está, no se consulta nada
// y la app anda igual. La IA solo propone: el texto llega a la partida únicamente si el jugador lo elige («Usar», en app.js).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const C = {};

  C.DEFAULTS = { activa: false, direccion: "http://localhost:1234", modelo: "google/gemma-4-12b" };

  // Largo máximo, en caracteres. `contexto` y `hechos` son el total de cada uno; los demás, de cada parte.
  C.LIMITES = { contexto: 3000, hechos: 3000, resultado: 600, notas: 400, pregunta: 160, respuesta: 240, significado: 400, otros: 300 };

  C.hay = () => !!(N.interpretacion && typeof N.interpretacion.interpretar === "function");

  // ---------- Qué se manda ----------

  // Sin símbolos de mención («@General_Murk» → «General Murk») ni saltos de línea.
  const limpio = (t) => String(t || "").replace(/(^|[^\p{L}\p{N}])[@#!%](\p{L}[\p{L}\p{N}_'-]*)/gu, (m, antes, nombre) => antes + nombre.replace(/_/g, " ")).replace(/\s+/g, " ").trim();
  const recortar = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);
  const corto = (t, n) => recortar(limpio(t), n);
  // Varias partes como frases seguidas, sin repetir el punto.
  const frases = (partes) => partes.map((p) => (/[.!?…]$/.test(p) ? p : p + ".")).join(" ");

  // El tipo que declaran las tablas de la tirada (`tipo_interpretacion`). Si declaran más de uno, ninguno.
  function tipoDe(contenido, tiradas) {
    const tipos = new Set(tiradas.map((t) => (contenido.tablas[t.tabla] || {}).tipo_interpretacion).filter(Boolean));
    return tipos.size === 1 ? Array.from(tipos)[0] : "";
  }

  // Las palabras que salieron. Si la tirada no da palabras (ej. el oráculo), el resultado que se lee.
  function palabrasDe(contenido, tiradas, resultado) {
    const interpretables = tiradas.filter((t) => !(contenido.tablas[t.tabla] || {}).respuesta);
    let usar = interpretables.filter((t) => t.palabras);
    if (!usar.length) usar = interpretables.filter((t) => !t.cruzada);
    const res = usar.map((t) => limpio(t.texto)).filter(Boolean);
    return res.length || !resultado ? res : [resultado];
  }

  // ¿El resultado dice algo más que las palabras? (ej. a quién afecta un evento, o de cuál de los giros es cada una).
  function diceMas(resultado, palabras) {
    let resto = resultado;
    for (const p of palabras) resto = resto.replace(p, " ");
    return /[\p{L}\p{N}]/u.test(resto);
  }

  function textoFicha(f) {
    const partes = Object.values(f.campos).map((c) => limpio(c.texto + ": " + c.valor));
    if (f.notas) partes.push(T("consulta.notas", { corto: corto(f.notas, C.LIMITES.notas) }));
    if (f.registro.length) partes.push(T("consulta.ultimos_registros") + " " + corto(f.registro.join("; "), C.LIMITES.notas));
    const cx = f.conexiones.filter((c) => !c.cerrado);
    if (cx.length) partes.push(T("consulta.conexiones") + " " + cx.map((c) => c.nombre + (c.tipo ? " (" + c.tipo + ")" : "") + (c.nota ? ", " + corto(c.nota, C.LIMITES.pregunta) : "")).join("; "));
    return frases([f.nombre + " (" + f.listaTexto + (f.cerrado ? T("consulta.tachado") : "") + ")"].concat(partes));
  }

  // El texto entero de una nota de Contexto, con sus renglones. La de una escena no tiene Texto: son su premisa y sus notas «> texto».
  function textoEntero(partida, n) {
    const deEscena = n.escena && partida.notaDeEscena(n.escena) === n;
    const s = deEscena && partida.datos.escenas.find((x) => x.numero === n.escena);
    const partes = [s ? s.expectativa : ""].concat(deEscena ? partida.notasDeEscena(n.escena).map((e) => e.texto) : [], partida.textoNota(n));
    return partes.join("\n").split("\n").map(limpio).filter(Boolean).join("\n");
  }

  // Las notas de Contexto que van siempre, aunque no nombren a nadie: las marcadas «Siempre presente», en el orden de la lista.
  // Si no hay ninguna, la primera que escribió el jugador (por fecha: la lista se puede reordenar), sin contar las de escena.
  // Una nota vacía no cuenta. Devuelve [{ id, texto }].
  function notasGenerales(partida) {
    const notas = partida.notasContexto().map((n) => ({ n, texto: textoEntero(partida, n) })).filter((x) => x.texto);
    let van = notas.filter((x) => x.n.siempre);
    if (!van.length) van = notas.filter((x) => !x.n.escena).sort((a, b) => String(a.n.creada || "").localeCompare(String(b.n.creada || ""))).slice(0, 1);
    return van.map(({ n, texto }) => ({ id: n.id, texto: T("consulta.nota", { x: (limpio(n.titulo) ? " " + N.language.quotes(limpio(n.titulo)) : ""), texto }) }));
  }

  // De lo más importante a lo menos: las notas generales y el resultado, enteros; lo que las Pistas ponen
  // arriba (con la ficha completa de los involucrados) y, al final, los nombres de lo demás que sigue abierto. Si no entra, se corta por el final.
  function contextoDe(d, generales, resultado, palabras) {
    const bloques = generales.map((g) => g.texto), yaEstan = new Set(generales.map((g) => g.id));
    if (diceMas(resultado, palabras)) bloques.push(T("consulta.resultado_completo", { recortar: recortar(resultado, C.LIMITES.resultado) }));
    const inv = new Map(d.involucrados.map((f) => [f.lista + ":" + f.id, f]));
    for (const x of d.relevantes) {
      if (x.tipo === "nota" && yaEstan.has(x.id)) continue;
      const f = x.tipo === "elemento" && inv.get(x.lista + ":" + x.id);
      if (f) bloques.push(textoFicha(f));
      else if (x.tipo === "nota") bloques.push(T("consulta.nota_2", { nombre: limpio(x.nombre), fragmento: limpio(x.fragmento) }));
      else bloques.push(frases([x.nombre + " (" + x.listaTexto + ")"].concat(limpio(x.fragmento) || [])));
    }
    if (d.otros.length) bloques.push(recortar(T("consulta.tambien_en_la_partida") + " " + d.otros.map((g) => g.listaTexto + ": " + g.nombres.join(", ")).join("; "), C.LIMITES.otros));
    return recortar(bloques.join("\n"), C.LIMITES.contexto);
  }

  function textoHecho(m) {
    const L = C.LIMITES;
    if (m.tipo !== "jugada") return corto(m.texto, L.significado);
    return [corto(m.texto, L.pregunta), corto(m.respuesta, L.respuesta), corto(m.significado, L.significado)].filter(Boolean).join(" → ");
  }

  // Lo que pasó en la escena, en orden. Si no entra todo, quedan el comienzo de la escena y lo más reciente.
  function hechosDe(mensajes) {
    const textos = mensajes.map(textoHecho);
    const inicio = mensajes.length && mensajes[0].tipo === "escena" ? textos.splice(0, 1) : [];
    let queda = C.LIMITES.hechos - inicio.join("").length;
    let desde = textos.length;
    while (desde > 0 && textos[desde - 1].length <= queda) queda -= textos[--desde].length;
    return inicio.concat(textos.slice(desde)).filter(Boolean);
  }

  // Lo que recibe `interpretar`, a partir de lo que juntan las Pistas: { tipo?, idioma, contexto, hechos, pregunta, palabras }.
  // `idioma` es el de la partida ("es" o "en"), no el de la interfaz.
  // Lo que el jugador ya haya escrito en esta misma tirada no se manda: se pide una lectura nueva de lo que salió.
  C.data = function (partida, contenido, e, pesos) {
    const tirada = Object.assign({}, e);
    delete tirada.significado;
    const d = N.pistas.armar(partida, contenido, tirada, pesos);
    const lineas = (tipo) => d.salio.lineas.filter((l) => l.tipo === tipo).map((l) => limpio(l.texto));
    const resultado = lineas("narrado").join(" ") || lineas("mecanico")[0] || "";
    const palabras = palabrasDe(contenido, d.salio.tiradas, resultado);
    const tipo = tipoDe(contenido, d.salio.tiradas);
    return Object.assign(tipo ? { tipo } : {}, {
      idioma: contenido.idioma,
      contexto: contextoDe(d, notasGenerales(partida), resultado, palabras),
      hechos: hechosDe(d.escena.mensajes),
      pregunta: limpio(d.salio.jugador || d.salio.etiqueta),
      palabras,
    });
  };

  // ---------- El pedido ----------

  // De a uno por vez, para una entrada del diario. Vive solo en la memoria: ni la espera ni la propuesta tocan la partida.
  // `alCambiar` avisa que hay que volver a dibujarlo. `interpretar` recibe en sus opciones { direccion, modelo, senal }:
  // `senal` es un AbortSignal para `fetch`, que corta el pedido si el jugador lo cancela o cierra el cuadro.
  C.crear = function (alCambiar) {
    let entrada = null, esperando = false, propuesta = "", error = "";
    let turno = 0;     // al cancelar o pedir de nuevo cambia, y lo que llegue tarde (una respuesta o un error) se ignora
    let corte = null;  // el AbortController del pedido en curso
    const soltar = () => { turno++; esperando = false; if (corte) corte.abort(); corte = null; };
    const limpiar = () => { soltar(); entrada = null; propuesta = ""; error = ""; };
    return {
      // Cómo está el pedido de esa entrada.
      of: (id) => (id === entrada ? { esperando, propuesta, error } : { esperando: false, propuesta: "", error: "" }),
      async pedir(id, datos, opciones) {
        if (id !== entrada) limpiar(); else soltar();
        const mio = turno;
        corte = new AbortController();
        entrada = id; esperando = true; error = "";
        alCambiar(id);
        let texto = "", falla = "";
        try {
          const r = await N.interpretacion.interpretar(datos, { direccion: opciones.direccion, modelo: opciones.modelo, senal: corte.signal });
          texto = typeof r === "string" ? r.trim() : "";
          if (!texto) falla = T("consulta.la_ia_no_devolvio_ningun_texto");
        } catch (err) {
          falla = (err && err.message) || T("consulta.no_se_pudo_pedir_la_interpretacion");
        }
        if (mio !== turno) return;
        corte = null;
        esperando = false;
        error = falla;
        if (texto) propuesta = texto;   // si «Otra» falla, queda la anterior
        alCambiar(id);
      },
      // Deja de esperar. Si había una propuesta anterior, vuelve a verse.
      cancelar() { const id = entrada; soltar(); if (id) alCambiar(id); },
      descartar() { const id = entrada; limpiar(); if (id) alCambiar(id); },
      // Devuelve la propuesta y la saca de acá.
      tomar(id) { const t = id === entrada ? propuesta : ""; limpiar(); return t; },
    };
  };

  N.consulta = C;
})(Narrador);
