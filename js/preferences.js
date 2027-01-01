// The preferences of this browser that are changed in Options: which values are accepted and how they end up.
// Nothing is saved or drawn here: app-preferences.js and options-view.js take care of that.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const F = {};

  // Limits of the Hints weights. For those not listed: an integer, from 0 up.
  const LIMITS = { decaimiento: { max: 1, decimals: true }, cantidad: { min: 1 } };

  function weightError(k, text, unreadable) {
    if (unreadable) return T("preferences.that_is_not_a_number");
    if (text === "") return "";
    const v = Number(text), o = Object.assign({ min: 0, max: Infinity, decimals: false }, LIMITS[k]);
    if (!Number.isFinite(v)) return T("preferences.that_is_not_a_number");
    if (v < o.min || v > o.max) return o.max === Infinity ? T("preferences.it_has_to_be_or_more", { min: o.min }) : T("preferences.it_has_to_be_between_and", { min: o.min, max: o.max });
    if (!o.decimals && !Number.isInteger(v)) return T("preferences.it_has_to_be_a_whole_number");
    return "";
  }

  function addressError(text) {
    if (text === "") return "";
    if (!/^https?:\/\//i.test(text)) return T("preferences.it_has_to_start_with_http_or");
    try { new URL(text); } catch (e) { return T("preferences.that_is_not_a_valid_address_example", { direction: N.query.DEFAULTS.direccion }); }
    return "";
  }

  // A copy of `group` with that value; empty (undefined) removes it, and the default applies again.
  function con(group, k, value) {
    const r = Object.assign({}, U.isObject(group) ? group : {});
    if (value === undefined) delete r[k]; else r[k] = value;
    return r;
  }

  // Changes a single preference. `field`: its name in the form; `value`: the text written, or true/false for a checkbox;
  // `unreadable`: the browser could not read what was written as a number (in that case, the text arrives empty).
  // Returns { error } if it is not valid; otherwise, { prefs, valor }: the new preferences and how the field ends up. It does not touch `prefs`.
  F.change = function (prefs, field, value, unreadable) {
    const text = typeof value === "string" ? value.trim() : "";
    const ready = (change, stays) => ({ prefs: Object.assign({}, prefs, change), valor: stays });
    if (field === "confirmar") return ready({ confirmar: !!value }, !!value);
    if (field === "marcaNota") {
      // "#" alone was the earlier mark: when the app opens it is changed to "//" (see readPreferences, in app-preferences.js).
      if (text === "#") return { error: T("preferences.cannot_be_used_on_its_own_it") };
      return ready({ marcaNota: text }, text);
    }
    if (field === "iaActiva") return ready({ ia: con(prefs.ia, "activa", !!value) }, !!value);
    if (field === "iaDireccion") {
      const error = addressError(text), d = text.replace(/\/+$/, "");
      return error ? { error } : ready({ ia: con(prefs.ia, "direccion", d || undefined) }, d || N.query.DEFAULTS.direccion);
    }
    if (field === "iaModelo") return ready({ ia: con(prefs.ia, "modelo", text || undefined) }, text || N.query.DEFAULTS.modelo);
    const k = field.replace(/^pp-/, "");
    if (k === field || !(k in N.hints.WEIGHTS)) throw new Error(T("preferences.there_is_no_preference_called", { field }));
    const error = weightError(k, text, unreadable);
    if (error) return { error };
    const v = text === "" ? undefined : Number(text);
    return ready({ pistas: con(prefs.pistas, k, v) }, v === undefined ? "" : String(v));
  };

  N.preferences = F;
})(Narrador);
