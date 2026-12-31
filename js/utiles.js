// Utilidades generales del motor: azar, dados, rangos y texto.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = {};

  // Fuente de azar reemplazable (las pruebas inyectan una secuencia fija).
  U.fuenteAzar = null;

  // Entero al azar entre 1 y n (inclusive).
  U.azar = function (n) {
    if (n < 1) return 0;
    if (n === 1) return 1;
    if (U.fuenteAzar) return U.fuenteAzar(n);
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return (a[0] % n) + 1;
  };

  // "d100", "1d10", "2d6" → { cantidad, caras }
  U.leerDado = function (texto) {
    const m = /^(\d*)d(\d+)$/i.exec(String(texto || "").trim());
    if (!m) return null;
    return { cantidad: m[1] ? parseInt(m[1], 10) : 1, caras: parseInt(m[2], 10) };
  };

  U.tirarDado = function (texto) {
    const d = U.leerDado(texto);
    if (!d) throw new Error(T("utiles.dado_invalido", { texto }));
    let total = 0;
    for (let i = 0; i < d.cantidad; i++) total += U.azar(d.caras);
    return total;
  };

  // Una expresión de dados: varios términos sumados o restados, cada uno una tirada («2d4», «d6») o un número fijo.
  // "1d7+2d4", "1d100 + 10d12 + 30", "2d6-1" → { terminos: [{ signo, cantidad, caras } | { signo, fijo }] } (null si no se entiende).
  // Límites para no trabar la pantalla: hasta 30 términos, 1000 dados por término y dados de hasta 100000 caras.
  U.leerExpresionDados = function (texto) {
    const t = String(texto || "").replace(/\s+/g, "").toLowerCase();
    if (!t) return null;
    const re = /([+-]?)(?:(\d*)d(\d+)|(\d+))/y;
    const terminos = [];
    let pos = 0;
    while (pos < t.length) {
      re.lastIndex = pos;
      const m = re.exec(t);
      if (!m || (pos > 0 && !m[1]) || terminos.length >= 30) return null;
      const signo = m[1] === "-" ? -1 : 1;
      if (m[3] !== undefined) {
        const cantidad = m[2] ? parseInt(m[2], 10) : 1, caras = parseInt(m[3], 10);
        if (cantidad < 1 || cantidad > 1000 || caras < 1 || caras > 100000) return null;
        terminos.push({ signo, cantidad, caras });
      } else {
        const fijo = parseInt(m[4], 10);
        if (fijo > 1e9) return null;
        terminos.push({ signo, fijo });
      }
      pos = re.lastIndex;
    }
    return { terminos };
  };

  // Tira una expresión de dados. Devuelve { total, texto, detalle, simple }:
  //  · texto: la expresión ordenada («1d7 + 2d4 + 3»); detalle: cada tirada («[5] + [2, 3] + 3»);
  //  · simple: es un único dado sumado (sin modificadores ni otros términos), como «2d6».
  // Con una expresión que no se entiende, lanza un error.
  U.tirarExpresion = function (texto) {
    const e = U.leerExpresionDados(texto);
    if (!e) throw new Error(T("utiles.tirada_invalida", { texto }));
    let total = 0, escrito = "", detalle = "";
    e.terminos.forEach((t, i) => {
      const op = i === 0 ? (t.signo < 0 ? "-" : "") : t.signo < 0 ? " - " : " + ";
      let valor, partes;
      if (t.fijo !== undefined) { valor = t.fijo; partes = String(t.fijo); }
      else {
        const tiradas = [];
        for (let k = 0; k < t.cantidad; k++) tiradas.push(U.azar(t.caras));
        valor = tiradas.reduce((a, b) => a + b, 0);
        partes = "[" + tiradas.join(", ") + "]";
      }
      total += t.signo * valor;
      escrito += op + (t.fijo !== undefined ? String(t.fijo) : t.cantidad + "d" + t.caras);
      detalle += op + partes;
    });
    const simple = e.terminos.length === 1 && e.terminos[0].signo > 0 && e.terminos[0].fijo === undefined;
    return { total, texto: escrito, detalle, simple };
  };

  // Mínimo y máximo posibles de un dado.
  U.extremosDado = function (texto) {
    const d = U.leerDado(texto);
    return d ? [d.cantidad, d.cantidad * d.caras] : null;
  };

  // "1-7" → [1, 7]; "33" → [33, 33]; "-" o "" → null
  U.leerRango = function (r) {
    if (r === null || r === undefined) return null;
    if (typeof r === "number") return [r, r];
    if (Array.isArray(r)) return r.length === 2 ? [Number(r[0]), Number(r[1])] : null;
    const t = String(r).trim();
    if (t === "" || t === "-" || t === "—") return null;
    const m = /^(-?\d+)\s*[-–]\s*(-?\d+)$/.exec(t);
    if (m) return [parseInt(m[1], 10), parseInt(m[2], 10)];
    if (/^-?\d+$/.test(t)) return [parseInt(t, 10), parseInt(t, 10)];
    return null;
  };

  // Minúsculas, sin tildes ni signos de apertura; para comparar texto libre.
  U.normalizar = function (texto) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[¿¡]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Clave para reconocer una pregunta repetida: sin lo que va entre paréntesis
  // (ej. la probabilidad), sin puntuación ni espacios extra.
  U.clavePregunta = function (texto) {
    return U.normalizar(texto).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9ñ@#!% ]/g, "").replace(/([a-z0-9ñ])%|%(?![a-zñ0-9_])/g, "$1").replace(/\s+/g, " ").trim();
  };

  U.nuevoId = function () {
    return Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
  };

  U.clonar = function (x) {
    return x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  };

  U.escaparHtml = function (t) {
    return String(t === null || t === undefined ? "" : t)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  // Baja un texto como archivo.
  U.descargar = function (nombre, texto, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo || "application/json" }));
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  // Código de casilla de un mapa: columna + fila con la misma cantidad de cifras (ej. 1307). Cada mitad puede llevar
  // un «-» adelante para ir más allá del 00 (el mapa crece para todos lados): -0105 = columna −1, fila 5;
  // 01-05 = columna 1, fila −5; -01-05 = las dos negativas. Devuelve { col, fila, ancho } o null.
  U.leerCodigo = function (codigo) {
    const s = String(codigo || "").trim();
    let m = /^(-?)(\d+)-(\d+)$/.exec(s), col, fila, ancho;
    if (m) {
      if (m[2].length !== m[3].length) return null;
      ancho = m[2].length; col = Number(m[2]); fila = -Number(m[3]);
    } else {
      m = /^(-?)(\d+)$/.exec(s);
      if (!m || m[2].length < 2 || m[2].length % 2) return null;
      ancho = m[2].length / 2; col = Number(m[2].slice(0, ancho)); fila = Number(m[2].slice(ancho));
    }
    if (m[1]) col = -col;
    return { col: col || 0, fila: fila || 0, ancho };   // `|| 0`: sin «-0»
  };

  // Lo contrario de leerCodigo: (−1, 5) con ancho 2 → "-0105".
  U.codigoCasilla = function (c, f, ancho) {
    const parte = (n) => (n < 0 ? "-" : "") + String(Math.abs(n)).padStart(ancho, "0");
    return parte(c) + parte(f);
  };

  // Cuántas cifras hacen falta para escribir estos números (sin contar el signo).
  U.cifras = function (...ns) { return Math.max(...ns.map((n) => String(Math.abs(n)).length)); };

  U.esObjeto = function (x) {
    return x !== null && typeof x === "object" && !Array.isArray(x);
  };

  N.utiles = U;
})(Narrador);
