// Mini-lenguaje de expresiones de los paquetes. No usa eval: se analiza y se interpreta acá.
// Soporta números, textos, true/false/null, variables con puntos y [índice],
// + - * / % (división entera), comparaciones, && || !, ?: y funciones de una lista blanca.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.idioma.t;
  const PROHIBIDAS = new Set(["__proto__", "prototype", "constructor"]);

  const FUNCIONES = {
    cantidad: (x) => (Array.isArray(x) ? x.length : x && typeof x === "object" ? Object.keys(x).length : 0),
    par: (n) => Number(n) % 2 === 0,
    impar: (n) => Math.abs(Number(n) % 2) === 1,
    vacio: (x) => x === null || x === undefined || x === "" || (Array.isArray(x) && x.length === 0),
    min: (a, b) => Math.min(Number(a), Number(b)),
    max: (a, b) => Math.max(Number(a), Number(b)),
    texto: (x) => texto(x),
    numero: (x) => Number(x),
    mayuscula: (x) => { const t = texto(x); return t.charAt(0).toUpperCase() + t.slice(1); },
    minuscula: (x) => texto(x).toLowerCase(),
    // dado_valido('1d7+2d4+3'): ¿se entiende como tirada de dados con modificadores?
    dado_valido: (x) => !!N.utiles.leerExpresionDados(texto(x)),
    termina: (x, fin) => texto(x).toLowerCase().endsWith(texto(fin).toLowerCase()),
    // contiene(x, 'cueva|ruina|torre de mago'): alguna palabra del texto empieza así (sin mayúsculas ni tildes); con espacios, la frase está tal cual.
    contiene: (x, lista) => {
      const t = sinTildes(texto(x)), palabras = t.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return texto(lista).split("|").map((s) => sinTildes(s).trim()).filter(Boolean)
        .some((s) => (/\s/.test(s) ? (" " + palabras.join(" ") + " ").includes(" " + s) : palabras.some((w) => w.startsWith(s))));
    },
    // parte(x, 1, 3): el pedazo del texto entre esas posiciones (desde 0; sin el final, hasta el final; negativos cuentan desde el final).
    parte: (x, desde, hasta) => texto(x).slice(Number(desde) || 0, hasta === undefined || hasta === null ? undefined : Number(hasta)),
    // antes(x, ' ('): el texto hasta la primera vez que aparece el separador (sin él ni los espacios del final); si no aparece, todo.
    antes: (x, sep) => { const t = texto(x), i = t.indexOf(texto(sep)); return (texto(sep) && i >= 0 ? t.slice(0, i) : t).trimEnd(); },
    // despues(x, '. '): el texto después de la primera vez que aparece el separador (sin los espacios del principio); si no aparece, ''.
    despues: (x, sep) => { const t = texto(x), i = texto(sep) ? t.indexOf(texto(sep)) : -1; return i >= 0 ? t.slice(i + texto(sep).length).trimStart() : ""; },
    // coincide(x, '[aeiou]'): ¿el texto encaja con ese patrón (expresión regular)? Sin mayúsculas ni tildes. Un patrón mal escrito da false.
    coincide: (x, patron) => {
      try { return new RegExp(sinTildes(texto(patron))).test(sinTildes(texto(x))); } catch (e) { return false; }
    },
    // donde(estado.hilos, 'subtipo', 'conflicto'): los elementos de esa lista cuyo campo vale eso (ej. los conflictos abiertos).
    donde: (lista, campo, valor) => (Array.isArray(lista) ? lista : []).filter((x) => x && x.campos && texto(x.campos[campo]) === texto(valor)),
  };

  function sinTildes(s) { return String(s).toLowerCase().split("ñ").map((p) => p.normalize("NFD").replace(/[̀-ͯ]/g, "")).join(T("expresiones.n")); }

  // ---- Análisis léxico ----
  function tokenizar(src) {
    const t = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < src.length && /[0-9.]/.test(src[j])) j++;
        t.push({ t: "num", v: parseFloat(src.slice(i, j)) });
        i = j; continue;
      }
      if (c === "'" || c === '"') {
        let j = i + 1, s = "";
        while (j < src.length && src[j] !== c) {
          if (src[j] === "\\" && j + 1 < src.length) { s += src[j + 1]; j += 2; continue; }
          s += src[j]; j++;
        }
        if (j >= src.length) throw new Error(T("expresiones.texto_sin_cerrar_en", { src }));
        t.push({ t: "str", v: s });
        i = j + 1; continue;
      }
      if (/[A-Za-z_À-ɏ]/.test(c)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_À-ɏ]/.test(src[j])) j++;
        t.push({ t: "id", v: src.slice(i, j) });
        i = j; continue;
      }
      const dos = src.slice(i, i + 2);
      if (["==", "!=", "<=", ">=", "&&", "||"].includes(dos)) { t.push({ t: "op", v: dos }); i += 2; continue; }
      if ("+-*/%<>!?:.()[],".includes(c)) { t.push({ t: "op", v: c }); i++; continue; }
      throw new Error(T("expresiones.caracter_inesperado_en", { c, src }));
    }
    t.push({ t: "fin" });
    return t;
  }

  // ---- Análisis sintáctico (descenso recursivo) ----
  function analizar(src) {
    const tk = tokenizar(src);
    let p = 0;
    const ver = () => tk[p];
    const es = (v) => tk[p].t === "op" && tk[p].v === v;
    const tomar = (v) => {
      if (!es(v)) throw new Error(T("expresiones.se_esperaba_en", { v, src }));
      p++;
    };

    function expr() { return ternario(); }
    function ternario() {
      const c = binario(0);
      if (es("?")) {
        p++;
        const a = expr();
        tomar(":");
        const b = expr();
        return { k: "tern", c, a, b };
      }
      return c;
    }
    const NIVELES = [["||"], ["&&"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/", "%"]];
    function binario(n) {
      if (n >= NIVELES.length) return unario();
      let izq = binario(n + 1);
      while (tk[p].t === "op" && NIVELES[n].includes(tk[p].v)) {
        const op = tk[p++].v;
        const der = binario(n + 1);
        izq = { k: "bin", op, izq, der };
      }
      return izq;
    }
    function unario() {
      if (es("!")) { p++; return { k: "no", x: unario() }; }
      if (es("-")) { p++; return { k: "neg", x: unario() }; }
      return postfijo();
    }
    function postfijo() {
      let x = primario();
      for (;;) {
        if (es(".")) {
          p++;
          const n = ver();
          if (n.t !== "id") throw new Error(T("expresiones.se_esperaba_un_nombre_despues_de", { src }));
          p++;
          x = { k: "prop", obj: x, nombre: { k: "lit", v: n.v } };
        } else if (es("[")) {
          p++;
          const i = expr();
          tomar("]");
          x = { k: "prop", obj: x, nombre: i };
        } else if (es("(")) {
          if (x.k !== "var") throw new Error(T("expresiones.solo_se_pueden_llamar_funciones_por", { src }));
          p++;
          const args = [];
          if (!es(")")) {
            args.push(expr());
            while (es(",")) { p++; args.push(expr()); }
          }
          tomar(")");
          x = { k: "llamada", nombre: x.nombre, args };
        } else break;
      }
      return x;
    }
    function primario() {
      const a = ver();
      if (a.t === "num" || a.t === "str") { p++; return { k: "lit", v: a.v }; }
      if (a.t === "id") {
        p++;
        if (a.v === "true") return { k: "lit", v: true };
        if (a.v === "false") return { k: "lit", v: false };
        if (a.v === "null") return { k: "lit", v: null };
        return { k: "var", nombre: a.v };
      }
      if (es("(")) { p++; const x = expr(); tomar(")"); return x; }
      throw new Error(T("expresiones.expresion_incompleta", { src }));
    }

    const arbol = expr();
    if (ver().t !== "fin") throw new Error(T("expresiones.sobra_texto_en_la_expresion", { src }));
    return arbol;
  }

  // ---- Evaluación ----
  function leerPropiedad(obj, nombre) {
    if (obj === null || obj === undefined) return null;
    const k = String(nombre);
    if (PROHIBIDAS.has(k)) return null;
    if (typeof obj !== "object") return k === "length" && typeof obj === "string" ? obj.length : null;
    if (!Object.prototype.hasOwnProperty.call(obj, k)) return null;
    const v = obj[k];
    return v === undefined ? null : v;
  }

  function iguales(a, b) {
    if (a === null || a === undefined) return b === null || b === undefined;
    if (b === null || b === undefined) return false;
    return a === b || String(a) === String(b);
  }

  function evaluar(n, ctx) {
    switch (n.k) {
      case "lit": return n.v;
      case "var": return leerPropiedad(ctx, n.nombre);
      case "prop": return leerPropiedad(evaluar(n.obj, ctx), evaluar(n.nombre, ctx));
      case "no": return !evaluar(n.x, ctx);
      case "neg": return -Number(evaluar(n.x, ctx));
      case "tern": return evaluar(n.c, ctx) ? evaluar(n.a, ctx) : evaluar(n.b, ctx);
      case "llamada": {
        // Primero las de siempre; después las que trae el contexto (ej. el motor: las que miran la partida).
        const f = FUNCIONES[n.nombre] || (ctx && ctx.__funciones && ctx.__funciones[n.nombre]);
        if (!f) throw new Error(T("expresiones.funcion_desconocida", { nombre: n.nombre }));
        return f.apply(null, n.args.map((a) => evaluar(a, ctx)));
      }
      case "bin": {
        if (n.op === "&&") return evaluar(n.izq, ctx) && evaluar(n.der, ctx);
        if (n.op === "||") return evaluar(n.izq, ctx) || evaluar(n.der, ctx);
        const a = evaluar(n.izq, ctx), b = evaluar(n.der, ctx);
        switch (n.op) {
          case "==": return iguales(a, b);
          case "!=": return !iguales(a, b);
          case "<": return Number(a) < Number(b);
          case "<=": return Number(a) <= Number(b);
          case ">": return Number(a) > Number(b);
          case ">=": return Number(a) >= Number(b);
          case "+":
            if (typeof a === "string" || typeof b === "string") return texto(a) + texto(b);
            return Number(a) + Number(b);
          case "-": return Number(a) - Number(b);
          case "*": return Number(a) * Number(b);
          case "/": return Number(b) === 0 ? 0 : Math.trunc(Number(a) / Number(b));
          case "%": return Number(b) === 0 ? 0 : Number(a) % Number(b);
        }
      }
    }
    throw new Error(T("expresiones.nodo_desconocido"));
  }

  // Un objeto con `texto` (ej. lo que devuelve una tirada) se muestra por su texto.
  function texto(x) {
    if (x === null || x === undefined) return "";
    if (typeof x === "object" && !Array.isArray(x) && Object.prototype.hasOwnProperty.call(x, "texto")) return texto(x.texto);
    return String(x);
  }

  const cache = new Map();
  function compilar(src) {
    let a = cache.get(src);
    if (!a) {
      a = analizar(src);
      cache.set(src, a);
    }
    return a;
  }

  const E = {};

  // Evalúa una expresión. Valores que no son texto (números, booleanos) se devuelven tal cual.
  E.evaluar = function (src, ctx) {
    if (typeof src !== "string") return src;
    return evaluar(compilar(src), ctx || {});
  };

  // Verifica la sintaxis sin evaluar. Devuelve el mensaje de error o null.
  E.validar = function (src) {
    try { compilar(src); return null; } catch (e) { return e.message; }
  };

  // Reemplaza cada {expresión} dentro de un texto. "{>clave}" lo resuelve `expandirClave` si se pasa.
  E.interpolar = function (plantilla, ctx, expandirClave) {
    if (typeof plantilla !== "string" || plantilla.indexOf("{") < 0) return plantilla;
    let out = "", i = 0;
    while (i < plantilla.length) {
      const c = plantilla[i];
      if (c !== "{") { out += c; i++; continue; }
      // Buscar la llave de cierre respetando comillas.
      let j = i + 1, comilla = null;
      while (j < plantilla.length) {
        const d = plantilla[j];
        if (comilla) { if (d === "\\") j++; else if (d === comilla) comilla = null; }
        else if (d === "'" || d === '"') comilla = d;
        else if (d === "}") break;
        j++;
      }
      if (j >= plantilla.length) { out += plantilla.slice(i); break; }
      const dentro = plantilla.slice(i + 1, j).trim();
      if (dentro.startsWith(">")) out += expandirClave ? expandirClave(dentro.slice(1).trim()) : "";
      else out += texto(E.evaluar(dentro, ctx));
      i = j + 1;
    }
    return out;
  };

  E.funciones = FUNCIONES;
  N.expresiones = E;
})(Narrador);
