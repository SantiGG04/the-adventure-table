// General utilities of the engine: randomness, dice, ranges and text.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = {};

  // Replaceable source of randomness (the tests inject a fixed sequence).
  U.randomSource = null;

  // Random integer between 1 and n (inclusive).
  U.random = function (n) {
    if (n < 1) return 0;
    if (n === 1) return 1;
    if (U.randomSource) return U.randomSource(n);
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return (a[0] % n) + 1;
  };

  // "d100", "1d10", "2d6" → { cantidad, sides }
  U.readDie = function (text) {
    const m = /^(\d*)d(\d+)$/i.exec(String(text || "").trim());
    if (!m) return null;
    return { cantidad: m[1] ? parseInt(m[1], 10) : 1, sides: parseInt(m[2], 10) };
  };

  U.rollDie = function (text) {
    const d = U.readDie(text);
    if (!d) throw new Error(T("utiles.dado_invalido", { texto: text }));
    let total = 0;
    for (let i = 0; i < d.cantidad; i++) total += U.random(d.sides);
    return total;
  };

  // A dice expression: several terms added or subtracted, each one a roll («2d4», «d6») or a fixed number.
  // "1d7+2d4", "1d100 + 10d12 + 30", "2d6-1" → { terms: [{ sign, cantidad, sides } | { sign, fixedValue }] } (null if it is not understood).
  // Limits, so the screen does not freeze: up to 30 terms, 1000 dice per term and dice of up to 100000 sides.
  U.readDiceExpression = function (text) {
    const t = String(text || "").replace(/\s+/g, "").toLowerCase();
    if (!t) return null;
    const re = /([+-]?)(?:(\d*)d(\d+)|(\d+))/y;
    const terms = [];
    let pos = 0;
    while (pos < t.length) {
      re.lastIndex = pos;
      const m = re.exec(t);
      if (!m || (pos > 0 && !m[1]) || terms.length >= 30) return null;
      const sign = m[1] === "-" ? -1 : 1;
      if (m[3] !== undefined) {
        const amount = m[2] ? parseInt(m[2], 10) : 1, sides = parseInt(m[3], 10);
        if (amount < 1 || amount > 1000 || sides < 1 || sides > 100000) return null;
        terms.push({ sign, cantidad: amount, sides });
      } else {
        const fixedValue = parseInt(m[4], 10);
        if (fixedValue > 1e9) return null;
        terms.push({ sign, fixedValue });
      }
      pos = re.lastIndex;
    }
    return { terms };
  };

  // Rolls a dice expression. Returns { total, texto, detalle, simple }:
  //  · texto: the tidied expression («1d7 + 2d4 + 3»); detalle: each roll («[5] + [2, 3] + 3»);
  //  · simple: it is a single added die (no modifiers or other terms), like «2d6».
  // With an expression that is not understood, it throws an error.
  U.rollExpression = function (text) {
    const e = U.readDiceExpression(text);
    if (!e) throw new Error(T("utiles.tirada_invalida", { texto: text }));
    let total = 0, written = "", detail = "";
    e.terms.forEach((t, i) => {
      const op = i === 0 ? (t.sign < 0 ? "-" : "") : t.sign < 0 ? " - " : " + ";
      let value, parts;
      if (t.fixedValue !== undefined) { value = t.fixedValue; parts = String(t.fixedValue); }
      else {
        const rolls = [];
        for (let k = 0; k < t.cantidad; k++) rolls.push(U.random(t.sides));
        value = rolls.reduce((a, b) => a + b, 0);
        parts = "[" + rolls.join(", ") + "]";
      }
      total += t.sign * value;
      written += op + (t.fixedValue !== undefined ? String(t.fixedValue) : t.cantidad + "d" + t.sides);
      detail += op + parts;
    });
    const simple = e.terms.length === 1 && e.terms[0].sign > 0 && e.terms[0].fixedValue === undefined;
    return { total, texto: written, detalle: detail, simple };
  };

  // Lowest and highest possible results of a die.
  U.diceBounds = function (text) {
    const d = U.readDie(text);
    return d ? [d.cantidad, d.cantidad * d.sides] : null;
  };

  // "1-7" → [1, 7]; "33" → [33, 33]; "-" or "" → null
  U.readRange = function (r) {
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

  // Lower case, without accents or opening punctuation marks; to compare free text.
  U.normalizeText = function (text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[¿¡]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  // Key to recognize a repeated question: without what is in parentheses
  // (e.g. the probability), without punctuation or extra spaces.
  U.questionKey = function (text) {
    return U.normalizeText(text).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9ñ@#!% ]/g, "").replace(/([a-z0-9ñ])%|%(?![a-zñ0-9_])/g, "$1").replace(/\s+/g, " ").trim();
  };

  U.newId = function () {
    return Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
  };

  U.clone = function (x) {
    return x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  };

  U.escapeHtml = function (t) {
    return String(t === null || t === undefined ? "" : t)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  // Downloads a text as a file.
  U.download = function (name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  // Hex code of a map: column + row with the same number of digits (e.g. 1307). Each half can have a
  // «-» in front to go past 00 (the map grows in every direction): -0105 = column −1, row 5;
  // 01-05 = column 1, row −5; -01-05 = both negative. Returns { col, row, ancho } or null.
  U.readCode = function (code) {
    const s = String(code || "").trim();
    let m = /^(-?)(\d+)-(\d+)$/.exec(s), col, row, width;
    if (m) {
      if (m[2].length !== m[3].length) return null;
      width = m[2].length; col = Number(m[2]); row = -Number(m[3]);
    } else {
      m = /^(-?)(\d+)$/.exec(s);
      if (!m || m[2].length < 2 || m[2].length % 2) return null;
      width = m[2].length / 2; col = Number(m[2].slice(0, width)); row = Number(m[2].slice(width));
    }
    if (m[1]) col = -col;
    return { col: col || 0, row: row || 0, ancho: width };   // `|| 0`: no «-0»
  };

  // The opposite of readCode: (−1, 5) with width 2 → "-0105".
  U.hexCode = function (c, f, width) {
    const part = (n) => (n < 0 ? "-" : "") + String(Math.abs(n)).padStart(width, "0");
    return part(c) + part(f);
  };

  // How many digits are needed to write these numbers (not counting the sign).
  U.digits = function (...ns) { return Math.max(...ns.map((n) => String(Math.abs(n)).length)); };

  U.isObject = function (x) {
    return x !== null && typeof x === "object" && !Array.isArray(x);
  };

  N.utils = U;
})(Narrador);
