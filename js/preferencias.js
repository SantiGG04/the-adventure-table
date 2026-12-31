// Las preferencias de este navegador que se cambian en Opciones: qué valores se aceptan y cómo quedan.
// Acá no se guarda ni se dibuja nada: de eso se ocupa app.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utiles;
  const F = {};

  // Límites de los pesos de las Pistas. Los que no están: un número entero, de 0 en adelante.
  const LIMITES = { decaimiento: { max: 1, decimales: true }, cantidad: { min: 1 } };

  function errorPeso(k, texto, ilegible) {
    if (ilegible) return T("preferencias.eso_no_es_un_numero");
    if (texto === "") return "";
    const v = Number(texto), o = Object.assign({ min: 0, max: Infinity, decimales: false }, LIMITES[k]);
    if (!Number.isFinite(v)) return T("preferencias.eso_no_es_un_numero");
    if (v < o.min || v > o.max) return o.max === Infinity ? T("preferencias.tiene_que_ser_o_mas", { min: o.min }) : T("preferencias.tiene_que_estar_entre_y", { min: o.min, max: o.max });
    if (!o.decimales && !Number.isInteger(v)) return T("preferencias.tiene_que_ser_un_numero_entero");
    return "";
  }

  function errorDireccion(texto) {
    if (texto === "") return "";
    if (!/^https?:\/\//i.test(texto)) return T("preferencias.tiene_que_empezar_con_http_o");
    try { new URL(texto); } catch (e) { return T("preferencias.no_es_una_direccion_valida_ejemplo", { direccion: N.consulta.DEFECTO.direccion }); }
    return "";
  }

  // Una copia de `grupo` con ese valor; vacío (undefined) lo saca, y vuelve a valer el de siempre.
  function con(grupo, k, valor) {
    const r = Object.assign({}, U.esObjeto(grupo) ? grupo : {});
    if (valor === undefined) delete r[k]; else r[k] = valor;
    return r;
  }

  // Cambia una sola preferencia. `campo`: su nombre en el formulario; `valor`: el texto escrito, o true/false en una casilla;
  // `ilegible`: el navegador no pudo leer como número lo que se escribió (en ese caso, el texto llega vacío).
  // Devuelve { error } si no sirve; si no, { prefs, valor }: las preferencias nuevas y cómo queda el campo. No toca `prefs`.
  F.cambiar = function (prefs, campo, valor, ilegible) {
    const texto = typeof valor === "string" ? valor.trim() : "";
    const listo = (cambio, queda) => ({ prefs: Object.assign({}, prefs, cambio), valor: queda });
    if (campo === "confirmar") return listo({ confirmar: !!valor }, !!valor);
    if (campo === "marcaNota") {
      // "#" solo era la marca de antes: al abrir la app se cambia por "//" (ver leerPreferencias, en app.js).
      if (texto === "#") return { error: T("preferencias.sola_no_se_puede_usar_se") };
      return listo({ marcaNota: texto }, texto);
    }
    if (campo === "iaActiva") return listo({ ia: con(prefs.ia, "activa", !!valor) }, !!valor);
    if (campo === "iaDireccion") {
      const error = errorDireccion(texto), d = texto.replace(/\/+$/, "");
      return error ? { error } : listo({ ia: con(prefs.ia, "direccion", d || undefined) }, d || N.consulta.DEFECTO.direccion);
    }
    if (campo === "iaModelo") return listo({ ia: con(prefs.ia, "modelo", texto || undefined) }, texto || N.consulta.DEFECTO.modelo);
    const k = campo.replace(/^pp-/, "");
    if (k === campo || !(k in N.pistas.PESOS)) throw new Error(T("preferencias.no_existe_la_preferencia", { campo }));
    const error = errorPeso(k, texto, ilegible);
    if (error) return { error };
    const v = texto === "" ? undefined : Number(texto);
    return listo({ pistas: con(prefs.pistas, k, v) }, v === undefined ? "" : String(v));
  };

  N.preferencias = F;
})(Narrador);
