// Las preferencias de este navegador que se cambian en Opciones: qué valores se aceptan y cómo quedan.
// Acá no se guarda ni se dibuja nada: de eso se ocupa app.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utiles;
  const F = {};

  // Límites de los pesos de las Pistas. Los que no están: un número entero, de 0 en adelante.
  const LIMITES = { decaimiento: { max: 1, decimales: true }, cantidad: { min: 1 } };

  function errorPeso(k, texto, ilegible) {
    if (ilegible) return "Eso no es un número.";
    if (texto === "") return "";
    const v = Number(texto), o = Object.assign({ min: 0, max: Infinity, decimales: false }, LIMITES[k]);
    if (!Number.isFinite(v)) return "Eso no es un número.";
    if (v < o.min || v > o.max) return o.max === Infinity ? "Tiene que ser " + o.min + " o más." : "Tiene que estar entre " + o.min + " y " + o.max + ".";
    if (!o.decimales && !Number.isInteger(v)) return "Tiene que ser un número entero, sin decimales.";
    return "";
  }

  function errorDireccion(texto) {
    if (texto === "") return "";
    if (!/^https?:\/\//i.test(texto)) return "Tiene que empezar con http:// o https://.";
    try { new URL(texto); } catch (e) { return "No es una dirección válida. Ejemplo: " + N.consulta.DEFECTO.direccion; }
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
      if (texto === "#") return { error: "«#» sola no se puede usar: se confunde con los #lugares." };
      return listo({ marcaNota: texto }, texto);
    }
    if (campo === "iaActiva") return listo({ ia: con(prefs.ia, "activa", !!valor) }, !!valor);
    if (campo === "iaDireccion") {
      const error = errorDireccion(texto), d = texto.replace(/\/+$/, "");
      return error ? { error } : listo({ ia: con(prefs.ia, "direccion", d || undefined) }, d || N.consulta.DEFECTO.direccion);
    }
    if (campo === "iaModelo") return listo({ ia: con(prefs.ia, "modelo", texto || undefined) }, texto || N.consulta.DEFECTO.modelo);
    const k = campo.replace(/^pp-/, "");
    if (k === campo || !(k in N.pistas.PESOS)) throw new Error("No existe la preferencia «" + campo + "»");
    const error = errorPeso(k, texto, ilegible);
    if (error) return { error };
    const v = texto === "" ? undefined : Number(texto);
    return listo({ pistas: con(prefs.pistas, k, v) }, v === undefined ? "" : String(v));
  };

  N.preferencias = F;
})(Narrador);
