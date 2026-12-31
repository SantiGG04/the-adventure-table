// Mini expression language of the packs. It does not use eval: it is parsed and interpreted here.
// It supports numbers, texts, true/false/null, variables with dots and [index],
// + - * / % (integer division), comparisons, && || !, ?: and functions from an allow list.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

  const FUNCTIONS = {
    cantidad: (x) => (Array.isArray(x) ? x.length : x && typeof x === "object" ? Object.keys(x).length : 0),
    par: (n) => Number(n) % 2 === 0,
    impar: (n) => Math.abs(Number(n) % 2) === 1,
    vacio: (x) => x === null || x === undefined || x === "" || (Array.isArray(x) && x.length === 0),
    min: (a, b) => Math.min(Number(a), Number(b)),
    max: (a, b) => Math.max(Number(a), Number(b)),
    texto: (x) => text(x),
    numero: (x) => Number(x),
    mayuscula: (x) => { const t = text(x); return t.charAt(0).toUpperCase() + t.slice(1); },
    minuscula: (x) => text(x).toLowerCase(),
    // dado_valido('1d7+2d4+3'): is it understood as a dice roll with modifiers?
    dado_valido: (x) => !!N.utils.readDiceExpression(text(x)),
    termina: (x, end) => text(x).toLowerCase().endsWith(text(end).toLowerCase()),
    // contiene(x, 'cueva|ruina|torre de mago'): some word of the text starts like that (ignoring case and accents); with spaces, the phrase is there as is.
    contiene: (x, list) => {
      const t = stripAccents(text(x)), words = t.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return text(list).split("|").map((s) => stripAccents(s).trim()).filter(Boolean)
        .some((s) => (/\s/.test(s) ? (" " + words.join(" ") + " ").includes(" " + s) : words.some((w) => w.startsWith(s))));
    },
    // parte(x, 1, 3): the piece of the text between those positions (from 0; without the end, up to the end; negatives count from the end).
    parte: (x, from, to) => text(x).slice(Number(from) || 0, to === undefined || to === null ? undefined : Number(to)),
    // antes(x, ' ('): the text up to the first time the separator appears (without it or the trailing spaces); if it does not appear, all of it.
    antes: (x, sep) => { const t = text(x), i = t.indexOf(text(sep)); return (text(sep) && i >= 0 ? t.slice(0, i) : t).trimEnd(); },
    // despues(x, '. '): the text after the first time the separator appears (without the leading spaces); if it does not appear, ''.
    despues: (x, sep) => { const t = text(x), i = text(sep) ? t.indexOf(text(sep)) : -1; return i >= 0 ? t.slice(i + text(sep).length).trimStart() : ""; },
    // coincide(x, '[aeiou]'): does the text match that pattern (regular expression)? Ignoring case and accents. A malformed pattern gives false.
    coincide: (x, pattern) => {
      try { return new RegExp(stripAccents(text(pattern))).test(stripAccents(text(x))); } catch (e) { return false; }
    },
    // donde(estado.hilos, 'subtipo', 'conflicto'): the items of that list whose field has that value (e.g. the open conflicts).
    donde: (list, field, value) => (Array.isArray(list) ? list : []).filter((x) => x && x.campos && text(x.campos[field]) === text(value)),
  };

  function stripAccents(s) { return String(s).toLowerCase().split("ñ").map((p) => p.normalize("NFD").replace(/[̀-ͯ]/g, "")).join("ñ"); }

  // ---- Lexical analysis ----
  function tokenize(src) {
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
      const two = src.slice(i, i + 2);
      if (["==", "!=", "<=", ">=", "&&", "||"].includes(two)) { t.push({ t: "op", v: two }); i += 2; continue; }
      if ("+-*/%<>!?:.()[],".includes(c)) { t.push({ t: "op", v: c }); i++; continue; }
      throw new Error(T("expresiones.caracter_inesperado_en", { c, src }));
    }
    t.push({ t: "fin" });
    return t;
  }

  // ---- Syntax analysis (recursive descent) ----
  function parseSource(src) {
    const tk = tokenize(src);
    let p = 0;
    const look = () => tk[p];
    const isOp = (v) => tk[p].t === "op" && tk[p].v === v;
    const takeToken = (v) => {
      if (!isOp(v)) throw new Error(T("expresiones.se_esperaba_en", { v, src }));
      p++;
    };

    function expr() { return ternary(); }
    function ternary() {
      const c = binary(0);
      if (isOp("?")) {
        p++;
        const a = expr();
        takeToken(":");
        const b = expr();
        return { k: "tern", c, a, b };
      }
      return c;
    }
    const LEVELS = [["||"], ["&&"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/", "%"]];
    function binary(n) {
      if (n >= LEVELS.length) return unary();
      let left = binary(n + 1);
      while (tk[p].t === "op" && LEVELS[n].includes(tk[p].v)) {
        const op = tk[p++].v;
        const right = binary(n + 1);
        left = { k: "bin", op, izq: left, der: right };
      }
      return left;
    }
    function unary() {
      if (isOp("!")) { p++; return { k: "no", x: unary() }; }
      if (isOp("-")) { p++; return { k: "neg", x: unary() }; }
      return postfix();
    }
    function postfix() {
      let x = primary();
      for (;;) {
        if (isOp(".")) {
          p++;
          const n = look();
          if (n.t !== "id") throw new Error(T("expresiones.se_esperaba_un_nombre_despues_de", { src }));
          p++;
          x = { k: "prop", obj: x, nombre: { k: "lit", v: n.v } };
        } else if (isOp("[")) {
          p++;
          const i = expr();
          takeToken("]");
          x = { k: "prop", obj: x, nombre: i };
        } else if (isOp("(")) {
          if (x.k !== "var") throw new Error(T("expresiones.solo_se_pueden_llamar_funciones_por", { src }));
          p++;
          const args = [];
          if (!isOp(")")) {
            args.push(expr());
            while (isOp(",")) { p++; args.push(expr()); }
          }
          takeToken(")");
          x = { k: "llamada", nombre: x.nombre, args };
        } else break;
      }
      return x;
    }
    function primary() {
      const a = look();
      if (a.t === "num" || a.t === "str") { p++; return { k: "lit", v: a.v }; }
      if (a.t === "id") {
        p++;
        if (a.v === "true") return { k: "lit", v: true };
        if (a.v === "false") return { k: "lit", v: false };
        if (a.v === "null") return { k: "lit", v: null };
        return { k: "var", nombre: a.v };
      }
      if (isOp("(")) { p++; const x = expr(); takeToken(")"); return x; }
      throw new Error(T("expresiones.expresion_incompleta", { src }));
    }

    const tree = expr();
    if (look().t !== "fin") throw new Error(T("expresiones.sobra_texto_en_la_expresion", { src }));
    return tree;
  }

  // ---- Evaluation ----
  function readProperty(obj, name) {
    if (obj === null || obj === undefined) return null;
    const k = String(name);
    if (FORBIDDEN.has(k)) return null;
    if (typeof obj !== "object") return k === "length" && typeof obj === "string" ? obj.length : null;
    if (!Object.prototype.hasOwnProperty.call(obj, k)) return null;
    const v = obj[k];
    return v === undefined ? null : v;
  }

  function equalValues(a, b) {
    if (a === null || a === undefined) return b === null || b === undefined;
    if (b === null || b === undefined) return false;
    return a === b || String(a) === String(b);
  }

  function evaluate(n, ctx) {
    switch (n.k) {
      case "lit": return n.v;
      case "var": return readProperty(ctx, n.nombre);
      case "prop": return readProperty(evaluate(n.obj, ctx), evaluate(n.nombre, ctx));
      case "no": return !evaluate(n.x, ctx);
      case "neg": return -Number(evaluate(n.x, ctx));
      case "tern": return evaluate(n.c, ctx) ? evaluate(n.a, ctx) : evaluate(n.b, ctx);
      case "llamada": {
        // First the usual ones; then those the context brings (e.g. the engine: the ones that look at the game).
        const f = FUNCTIONS[n.nombre] || (ctx && ctx.__functions && ctx.__functions[n.nombre]);
        if (!f) throw new Error(T("expresiones.funcion_desconocida", { nombre: n.nombre }));
        return f.apply(null, n.args.map((a) => evaluate(a, ctx)));
      }
      case "bin": {
        if (n.op === "&&") return evaluate(n.izq, ctx) && evaluate(n.der, ctx);
        if (n.op === "||") return evaluate(n.izq, ctx) || evaluate(n.der, ctx);
        const a = evaluate(n.izq, ctx), b = evaluate(n.der, ctx);
        switch (n.op) {
          case "==": return equalValues(a, b);
          case "!=": return !equalValues(a, b);
          case "<": return Number(a) < Number(b);
          case "<=": return Number(a) <= Number(b);
          case ">": return Number(a) > Number(b);
          case ">=": return Number(a) >= Number(b);
          case "+":
            if (typeof a === "string" || typeof b === "string") return text(a) + text(b);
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

  // An object with `texto` (e.g. what a roll returns) is shown by its text.
  function text(x) {
    if (x === null || x === undefined) return "";
    if (typeof x === "object" && !Array.isArray(x) && Object.prototype.hasOwnProperty.call(x, "texto")) return text(x.texto);
    return String(x);
  }

  const cache = new Map();
  function compileSource(src) {
    let a = cache.get(src);
    if (!a) {
      a = parseSource(src);
      cache.set(src, a);
    }
    return a;
  }

  const E = {};

  // Evaluates an expression. Values that are not text (numbers, booleans) are returned as they are.
  E.evaluate = function (src, ctx) {
    if (typeof src !== "string") return src;
    return evaluate(compileSource(src), ctx || {});
  };

  // Checks the syntax without evaluating. Returns the error message or null.
  E.validate = function (src) {
    try { compileSource(src); return null; } catch (e) { return e.message; }
  };

  // Replaces each {expression} inside a text. "{>key}" is resolved by `expandKey` if given.
  E.interpolate = function (template, ctx, expandKey) {
    if (typeof template !== "string" || template.indexOf("{") < 0) return template;
    let out = "", i = 0;
    while (i < template.length) {
      const c = template[i];
      if (c !== "{") { out += c; i++; continue; }
      // Find the closing brace respecting quotes.
      let j = i + 1, quoteChar = null;
      while (j < template.length) {
        const d = template[j];
        if (quoteChar) { if (d === "\\") j++; else if (d === quoteChar) quoteChar = null; }
        else if (d === "'" || d === '"') quoteChar = d;
        else if (d === "}") break;
        j++;
      }
      if (j >= template.length) { out += template.slice(i); break; }
      const inner = template.slice(i + 1, j).trim();
      if (inner.startsWith(">")) out += expandKey ? expandKey(inner.slice(1).trim()) : "";
      else out += text(E.evaluate(inner, ctx));
      i = j + 1;
    }
    return out;
  };

  E.functions = FUNCTIONS;
  N.expressions = E;
})(Narrador);
