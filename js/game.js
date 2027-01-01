// State of a game: values, lists, scenes, journal and answered questions.
// It is saved with N.storage (in the browser or in the chosen folder) and can be exported/imported as a .json file.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const S = () => N.storage;

  const PREFIX = "narrador.partida.";
  const TRASH = "narrador.papelera.";
  const LAST_KEY = "narrador.ultima";
  const FORMAT = 1;

  // What this browser keeps of a game apart from it: what is undecided about its rolls and its folder of notes (not the notes).
  function forgetForever(id) {
    N.proposals.forget(id);
    N.vault.disconnect(id).catch(() => { /* there is nothing else to do */ });
  }

  class Game {
    constructor(data) {
      this.datos = data;
      this.onChange = null; // the interface subscribes here
    }

    static createNew(name, packs) {
      const now = new Date().toISOString();
      return new Game({
        formato: FORMAT,
        id: U.newId(),
        nombre: name || T("game.untitled_game"),
        creada: now,
        actualizada: now,
        paquetes: packs || [],
        opciones: {},
        valores: {},
        listas: {},
        escenas: [],
        diario: [],
        preguntas: [],
        contexto: [],
      });
    }

    // ---- Saving ----

    static fromJson(text) {
      const d = typeof text === "string" ? JSON.parse(text) : text;
      if (!d || d.formato !== FORMAT || !d.id) throw new Error(T("game.this_file_is_not_a_the_adventure"));
      for (const k of ["opciones", "valores", "listas"]) d[k] = d[k] || {};
      for (const k of ["escenas", "diario", "preguntas", "paquetes", "contexto"]) d[k] = d[k] || [];
      const p = new Game(d);
      p.separateAnnotations();
      p.separateContextAnnotations();
      p.ensureSceneNotes();
      if (N.dungeon) { N.dungeon.dropGeneratedFromRolls(p.datos); N.dungeon.joinOldSegments(p.datos); }   // does not save: it is saved with the next change
      return p;
    }

    static listSaved() {
      const res = [];
      for (const k of S().keys()) {
        if (!k.startsWith(PREFIX)) continue;
        try {
          const d = JSON.parse(S().read(k));
          res.push({ id: d.id, nombre: d.nombre, actualizada: d.actualizada, escenas: (d.escenas || []).length, lugar: S().placeOf(d.id), copiasAutomaticas: d.copiasAutomaticas !== false });
        } catch (e) { /* damaged entry: ignored */ }
      }
      return res.sort((a, b) => String(b.actualizada).localeCompare(String(a.actualizada)));
    }

    static open(id) {
      const t = S().read(PREFIX + id);
      return t ? Game.fromJson(t) : null;
    }

    static lastId() { return S().read(LAST_KEY); }

    // Deleting it sends it to the trash (at the player's request, in case it is deleted by mistake): it stays there, with the date in
    // `enPapelera`, until it is restored or deleted for good. In the folder, in the «_papelera» subfolder.
    static remove(id) {
      const t = S().read(PREFIX + id);
      if (t) {
        try {
          const d = JSON.parse(t);
          d.enPapelera = new Date().toISOString();
          S().write(TRASH + id, JSON.stringify(d));
        } catch (e) { if (Game.isOutOfSpace(e)) throw e; /* damaged: simply deleted */ }
      }
      S().drop(PREFIX + id);
      if (S().read(LAST_KEY) === id) S().drop(LAST_KEY);
      if (!S().read(TRASH + id)) forgetForever(id);   // a damaged one does not go through the trash
    }

    // [{ id, nombre, enPapelera, escenas, lugar }], the last one deleted first.
    static listTrash() {
      const res = [];
      for (const k of S().keys()) {
        if (!k.startsWith(TRASH)) continue;
        try {
          const d = JSON.parse(S().read(k));
          res.push({ id: d.id, nombre: d.nombre, enPapelera: d.enPapelera, escenas: (d.escenas || []).length, lugar: S().placeOf(d.id) });
        } catch (e) { /* damaged: ignored */ }
      }
      return res.sort((a, b) => String(b.enPapelera).localeCompare(String(a.enPapelera)));
    }

    // It goes back to the list of games, in the same place where it was (Chrome or the folder). Returns whether it could.
    static restore(id) {
      const t = S().read(TRASH + id);
      if (!t || S().read(PREFIX + id)) return false;
      const d = JSON.parse(t);
      delete d.enPapelera;
      S().write(PREFIX + id, JSON.stringify(d));
      S().drop(TRASH + id);
      return true;
    }

    // What this browser keeps of it apart goes with it, unless the same game is also in the list (e.g. it was imported again).
    static deleteForever(id) {
      S().drop(TRASH + id);
      if (!S().read(PREFIX + id)) forgetForever(id);
    }

    // Automatic copies (of the games in the folder): they come turned on; `copiasAutomaticas: false` turns them off.
    // Changing it in a game that is not open does not touch the date of its last change.
    static setAutoCopies(id, si) {
      const t = S().read(PREFIX + id);
      if (!t) return;
      const d = JSON.parse(t);
      if (si) delete d.copiasAutomaticas; else d.copiasAutomaticas = false;
      S().write(PREFIX + id, JSON.stringify(d));
    }

    // Saves the text of a game (e.g. an automatic copy) as another game, with a new id and another name. If it goes in
    // the folder: build the id first, set its place with N.storage.setPlace(id, "carpeta") and pass it here.
    static saveAsNew(text, name, id) {
      const d = JSON.parse(text);
      if (!d || d.formato !== FORMAT || !d.id) throw new Error(T("game.this_is_not_a_the_adventure_table"));
      d.id = id || U.newId();
      d.nombre = name || d.nombre;
      delete d.enPapelera;
      S().write(PREFIX + d.id, JSON.stringify(d));
      return d.id;
    }

    // Is the error that the browser ran out of space (about 5 MB for everything saved)?
    static isOutOfSpace(e) {
      return !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
    }

    // Everything saved in the browser, with its size in characters (key + value: that is what counts for the limit).
    static space() { return S().space(); }

    // Without space in the browser, it does not interrupt what was being done: the game stays in memory, `withoutPlace` stays
    // set and `onSave(false)` warns; when it saves properly again, `onSave(true)`.
    save() {
      this.datos.actualizada = new Date().toISOString();
      try {
        S().write(PREFIX + this.datos.id, JSON.stringify(this.datos));
        S().write(LAST_KEY, this.datos.id);
      } catch (e) {
        if (!Game.isOutOfSpace(e)) throw e;
        this.withoutPlace = true;
        if (this.onSave) this.onSave(false);
        return false;
      }
      if (this.withoutPlace) { this.withoutPlace = false; if (this.onSave) this.onSave(true); }
      return true;
    }

    change() {
      this.save();
      if (this.onChange) this.onChange();
    }

    exportGame() { return JSON.stringify(this.datos, null, 2); }

    // ---- Values ----

    // A value with `mazmorra` in its definition (e.g. how many rooms it has) is saved in the dungeon where you are, not in the
    // game: each one has its own. Returns { def, root } (root: the entrance plan, or null if there is none), or null.
    ofDungeon(k) {
      const def = (this.byDungeon || {})[k];
      if (!def) return null;
      const m = this.planOfValues ? this.planOfValues() : null;
      return { def, raiz: m ? N.dungeon.root(this.datos, m) : null };
    }

    // Is it still unknown? (a value of the dungeon, if there is none or if it has not been rolled yet). The panel shows «—».
    withoutValue(k) {
      const dg = this.ofDungeon(k);
      return !!dg && (!dg.raiz || (!dg.def.cuenta_salas && (dg.raiz.datos || {})[dg.def.mazmorra] === undefined));
    }

    value(k, def) {
      const dg = this.ofDungeon(k);
      if (dg && dg.raiz) {
        const x = (dg.raiz.datos || {})[dg.def.mazmorra];
        if (x !== undefined) return x;
        // `cuenta_salas`: until it is saved, it is the rooms of the plan that can already be seen.
        return dg.def.cuenta_salas ? N.dungeon.countRooms(this.datos, dg.raiz, true) : dg.def.inicial || 0;
      }
      const v = this.datos.valores[k];
      return v !== undefined ? v : def && def.inicial !== undefined ? def.inicial : 0;
    }

    setValue(k, v, def) {
      let n = Number(v);
      if (Number.isNaN(n)) n = this.value(k, def);
      if (def && def.min !== undefined) n = Math.max(def.min, n);
      if (def && def.max !== undefined) n = Math.min(def.max, n);
      const dg = this.ofDungeon(k);
      if (dg && dg.raiz) (dg.raiz.datos = dg.raiz.datos || {})[dg.def.mazmorra] = n;
      else this.datos.valores[k] = n;
      this.change();
      return n;
    }

    // ---- Lists ----

    list(k) {
      if (!this.datos.listas[k]) this.datos.listas[k] = [];
      return this.datos.listas[k];
    }

    activeItems(k) { return this.list(k).filter((e) => !e.cerrado); }

    // How much fits in an item (e.g. the points of interest of a settlement). The list's `def.capacidad` declares:
    // `campo` (which field of the item gives the maximum, e.g. the size), `valores` (maximum for each value of that field)
    // and `dentro` (the field of the other items that says which one they are in). Crossed-out ones (✓, «released») take no space.
    // Returns { max, usados, libres, llena, ocupados }, or null if no capacity is declared or the item lacks the data.
    capacity(k, el, def) {
      const cap = def && def.capacidad;
      if (!cap || !el) return null;
      const value = String((el.campos || {})[cap.campo] || "");
      if (!Object.prototype.hasOwnProperty.call(cap.valores || {}, value)) return null;
      const max = Number(cap.valores[value]);
      if (Number.isNaN(max)) return null;
      const occupied = this.list(k).filter((x) => !x.cerrado && x.id !== el.id && String((x.campos || {})[cap.dentro] || "") === el.id);
      return { max, usados: occupied.length, libres: Math.max(0, max - occupied.length), llena: occupied.length >= max, ocupados: occupied };
    }

    // Id of the last journal entry: what is written by hand is linked from there (the sheet goes back to that message).
    lastJournalId() {
      const d = this.datos.diario;
      return d.length ? d[d.length - 1].id : "";
    }

    // `journal`: the entry it came from. Without data, the last one in the journal. With "proximo", it is linked to the entry that is
    // written next (something created by a procedure: the roll is not in the journal yet).
    add(k, { nombre: name, notas: noteList, campos: fields, diario: journal }) {
      const el = { id: U.newId(), nombre: name.trim(), notas: noteList || "", campos: fields || {}, cerrado: false, escena: this.sceneNumber() };
      if (journal === "proximo") (this.toLink = this.toLink || []).push(el);
      else if (journal || this.lastJournalId()) el.diario = journal || this.lastJournalId();
      this.list(k).push(el);
      this.change();
      return el;
    }

    // The text fields that the pack marks `antes_del_nombre` (e.g. the code of a hex) can also be used to name an item.
    useContent(c) {
      this.fieldAliases = {};
      for (const [k, def] of Object.entries((c && c.estado && c.estado.listas) || {})) {
        const ks = Object.entries(def.campos || {}).filter(([, d]) => d.antes_del_nombre).map(([ck]) => ck);
        if (ks.length) this.fieldAliases[k] = ks;
      }
      this.byDungeon = {};
      for (const [k, def] of Object.entries((c && c.estado && c.estado.valores) || {})) if (def.mazmorra && N.dungeon) this.byDungeon[k] = def;
      this.passValuesToDungeons();
    }

    // Earlier games, with a single value for all the dungeons: what it said stays in the current plan as `<field>_antes`
    // (it could belong to another one: the pack decides whether it is useful). Those already generated whole have the rooms that were built.
    passValuesToDungeons() {
      const ks = Object.keys(this.byDungeon), DG = N.dungeon;
      if (!ks.length) return;
      const st = this.datos.mazmorras, act = st && st.mapas.length ? DG.root(this.datos, DG.current(this.datos)) : null;
      for (const k of ks) {
        const v = this.datos.valores[k], field = this.byDungeon[k].mazmorra;
        if (v === undefined) continue;
        if (act && !act.interior && Number(v) > 0 && !(Number((act.datos || {})[field]) > 0)) (act.datos = act.datos || {})[field + "_antes"] = Number(v);
        delete this.datos.valores[k];
      }
      for (const m of (st && st.mapas) || []) {
        if (m.base || m.interior || !m.gen || Number((m.datos || {}).salas) > 0) continue;
        const n = DG.countRooms(this.datos, m);
        if (n) (m.datos = m.datos || {}).salas = n;
      }
    }

    // Lists that a pack merged into another one (`absorbe` in the new list, e.g. the Clocks and the Conflicts inside the
    // Progress trackers): their items move to the new list with the same id, with the `campos` that the pack says
    // (expressions with `el`, the item as it was). Everything that named them with `{ lista, id }` (journal, buttons,
    // connections…) now names the new list. Before touching anything it saves a copy of the game as it was
    // (`narrador.respaldo.<id>`), only once. Returns { movedOnes, respaldo } (respaldo: true, false if it did not fit, or null).
    absorbLists(c) {
      const E = N.expressions;
      const res = { movedOnes: 0, respaldo: null };
      const lists = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(lists)) {
        for (const a of [].concat(def.absorbe || [])) {
          const de = a && a.lista;
          if (!de || de === k || lists[de] || !Array.isArray(this.datos.listas[de])) continue;
          const oldItems = this.datos.listas[de];
          if (res.respaldo === null) res.respaldo = this.saveBackup();
          const ids = new Set(oldItems.map((e) => e.id));
          for (const el of oldItems) {
            const fields = Object.assign({}, el.campos || {});
            for (const [ck, ex] of Object.entries(a.campos || {})) {
              try { const v = E.evaluate(String(ex), { el }); if (v !== undefined && v !== null) fields[ck] = typeof v === "number" ? String(v) : v; } catch (e) { /* left as it was */ }
            }
            this.list(k).push(Object.assign({}, el, { campos: fields }));
            res.movedOnes++;
          }
          delete this.datos.listas[de];
          if (this.datos.ultimos && this.datos.ultimos[de] !== undefined) {
            if (!this.datos.ultimos[k]) this.datos.ultimos[k] = this.datos.ultimos[de];
            delete this.datos.ultimos[de];
          }
          if (this.datos.ultimosId && this.datos.ultimosId[de] !== undefined) {
            if (!this.datos.ultimosId[k]) this.datos.ultimosId[k] = this.datos.ultimosId[de];
            delete this.datos.ultimosId[de];
          }
          const seen = new Set();
          const walk = (x) => {
            if (!x || typeof x !== "object" || seen.has(x)) return;
            seen.add(x);
            if (Array.isArray(x)) { x.forEach(walk); return; }
            if (x.lista === de && (x.id === undefined || ids.has(x.id))) x.lista = k;
            else if (x.lista === "'" + de + "'") x.lista = "'" + k + "'"; // parameters of buttons already saved
            for (const v of Object.values(x)) walk(v);
          };
          for (const [key, v] of Object.entries(this.datos)) if (key !== "listas") walk(v);
        }
      }
      return res;
    }

    // Field values that a pack replaced (`antes` in a value of the field, e.g. the relationship «amado» became «aliado»):
    // the items that still have the old value move to the new one. Before touching anything it saves a copy of the game
    // (the same one as `absorbLists`). Returns { changedOnes, respaldo }.
    convertValues(c) {
      const res = { changedOnes: 0, respaldo: null };
      const lists = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(lists)) {
        const items = this.datos.listas[k];
        if (!Array.isArray(items) || !items.length) continue;
        for (const [ck, cd] of Object.entries(def.campos || {})) {
          const map = {};
          for (const v of cd.valores || []) for (const a of [].concat(v.antes || [])) if (String(a) !== v.id) map[String(a)] = v.id;
          if (!Object.keys(map).length) continue;
          for (const el of items) {
            const v = el.campos && el.campos[ck];
            if (v === undefined || v === null || !Object.prototype.hasOwnProperty.call(map, String(v))) continue;
            if (res.respaldo === null) res.respaldo = this.saveBackup();
            el.campos[ck] = map[String(v)];
            res.changedOnes++;
          }
        }
      }
      return res;
    }

    // Fields that a `relaciones` field replaced (`junta`, e.g. «Relación con el PJ», «Amigos / aliados» and «Enemigos»): their data
    // moves to the new field and the old field is deleted from the item. `{ campo, con: "pjs" }`: a single value (the relationship with
    // «the PC») applies to each item of that list; `{ campo, valor: "aliado" }`: a list of ids, each one with that level.
    // They are applied in order (the lower one wins: a tick in Allies overrides the general relationship). The old values go through
    // the `antes` of the levels (e.g. «amado» → «aliado»); what is not a level is discarded, and the default level is not
    // saved. Before touching anything it saves a copy of the game. Returns { changedOnes, respaldo, textos } (textos:
    // the names of the new fields, for the notice).
    convertRelations(c) {
      const res = { changedOnes: 0, respaldo: null, textos: [] };
      const lists = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(lists)) {
        const items = this.datos.listas[k];
        if (!Array.isArray(items) || !items.length) continue;
        for (const [ck, cd] of Object.entries(def.campos || {})) {
          if (cd.tipo !== "relaciones" || !cd.junta) continue;
          const merged = [].concat(cd.junta).filter((j) => j && j.campo && j.campo !== ck);
          if (!merged.length) continue;
          const levels = new Set((cd.niveles || []).map((v) => v.id));
          const map = {};
          for (const v of cd.niveles || []) for (const a of [].concat(v.antes || [])) map[String(a)] = v.id;
          const level = (x) => { const t = String(x); const n = Object.prototype.hasOwnProperty.call(map, t) ? map[t] : t; return levels.has(n) ? n : null; };
          for (const el of items) {
            const cs = el.campos;
            if (!cs || !merged.some((j) => Object.prototype.hasOwnProperty.call(cs, j.campo))) continue;
            if (res.respaldo === null) res.respaldo = this.saveBackup();
            const rel = Object.assign({}, cs[ck] && typeof cs[ck] === "object" && !Array.isArray(cs[ck]) ? cs[ck] : {});
            const put = (id, n) => {
              if (!n || String(id) === el.id) return;
              if (n === String(cd.defecto || "")) delete rel[String(id)]; else rel[String(id)] = n;
            };
            for (const j of merged) {
              const v = cs[j.campo];
              if (v === undefined || v === null || v === "") continue;
              if (j.con) { const n = level(v); if (n) for (const o of this.list(j.con)) put(o.id, n); }
              else if (Array.isArray(v)) { const n = level(j.valor); for (const id of v) put(id, n); }
            }
            for (const j of merged) delete cs[j.campo];
            if (Object.keys(rel).length) cs[ck] = rel; else delete cs[ck];
            res.changedOnes++;
            if (!res.textos.includes(cd.texto || ck)) res.textos.push(cd.texto || ck);
          }
        }
      }
      return res;
    }

    // Copy of the game as it is, before converting it. If there is already one, it does not overwrite it (the oldest stays), except with
    // `replace` (when redoing the dungeons, the player asked for the copy to be from right before, with everything played).
    saveBackup(replaceIt) {
      const key = "narrador.respaldo." + this.datos.id;
      try {
        if (!replaceIt && S().read(key)) return true;
        S().write(key, JSON.stringify(Object.assign({}, this.datos, { respaldo: new Date().toISOString() })));
        return true;
      } catch (e) { return false; }
    }

    // ---- Packs in two languages ----
    // The game does not store who activated each pack, so it is not known whether anyone wanted them together: it is asked when it is opened,
    // only once. The answer stays in `idioma_elegido`: a language, or "todos".

    // The languages still to be chosen from (empty: there is nothing to ask).
    languagesToChoose() {
      const languages = this.datos.idioma_elegido ? [] : N.packs.languagesOf(this.datos.paquetes);
      return languages.length > 1 ? languages : [];
    }

    // The active packs that would be turned off by keeping only that language. Those that do not state their own, or are not installed, stay.
    packsInOtherLanguage(language) {
      return this.datos.paquetes.filter((id) => N.packs.available.has(id) && N.packs.ofOtherLanguage(N.packs.available.get(id).datos, language));
    }

    // Keeps only the packs of that language, with a copy from right before; with "todos" it does not touch the list. Returns the ones it turned off,
    // or null if the copy could not be saved: then it changes nothing and it is left unanswered.
    chooseLanguage(language) {
      const outOnes = language === "todos" ? [] : this.packsInOtherLanguage(language);
      if (outOnes.length && !this.saveBackup(true)) return null;
      this.datos.paquetes = this.datos.paquetes.filter((id) => !outOnes.includes(id));
      this.datos.idioma_elegido = language;
      this.save();
      return outOnes;
    }

    aliasesOf(k, el) {
      return ((this.fieldAliases || {})[k] || []).map((ck) => String((el.campos || {})[ck] || "").trim()).filter(Boolean);
    }

    // Several items at once (it saves only once): [{ nombre, notas, campos, extra }]. `extra` is added to the item.
    addMany(k, items) {
      const scene = this.sceneNumber();
      for (const it of items) this.list(k).push(Object.assign({ id: U.newId(), nombre: it.nombre.trim(), notas: it.notas || "", campos: it.campos || {}, cerrado: false, escena: scene }, it.extra || {}));
      this.change();
    }

    // Deletes what was added in a batch, except what already has a log (something the player has been writing down).
    removeBatch(k, batch) {
      const before = this.list(k).length;
      this.datos.listas[k] = this.list(k).filter((e) => e.generado !== batch || (e.registro || []).length);
      this.change();
      return before - this.list(k).length;
    }

    // The name used to refer to an item without confusing it with another one of the same name (e.g. several
    // «Pradera» hexes): its name or, if it is repeated, its first alias (the code of the hex).
    uniqueName(k, el) {
      if (!el) return null;
      const n = U.normalizeText(el.nombre);
      const repeated = this.list(k).some((x) => x !== el && U.normalizeText(x.nombre) === n);
      return (repeated && this.aliasesOf(k, el)[0]) || el.nombre;
    }

    // Where the player is on the map of a list (the 📍): the item saved when moving, or null.
    location(k) {
      const cfg = ((this.datos.mapas || {})[k]) || {};
      if (!cfg.aquiId) return null;
      return this.list(k).find((e) => e.id === cfg.aquiId && !e.cerrado) || null;
    }

    // Goes up through the `parentField` field (e.g. «inside») to the first item that has `field` (e.g. the size of a
    // settlement): from an inn, to the town it is in. If none has it, it returns the same item.
    raise(k, el, parentItem, field) {
      let x = el;
      const seenSoFar = new Set();
      while (x && !seenSoFar.has(x.id)) {
        if (String((x.campos || {})[field] || "") !== "") return x;
        seenSoFar.add(x.id);
        const id = (x.campos || {})[parentItem];
        x = id ? this.list(k).find((e) => e.id === id) || null : null;
      }
      return el;
    }

    // By name or alias (e.g. the code of a hex). What is not crossed out goes first: a crossed-out hex and the one that
    // the map generated later in the same place have the same code, and the one meant is the one seen on the map.
    // If several have the same name (e.g. two «Mina» without a code), the last one mentioned of the list wins (the one named with its
    // sheet, see `mention`): so the rolls stay with the one you are using and do not jump to another one with the same name.
    find(k, name) {
      const n = U.normalizeText(name).replace(/_/g, " ");
      const items = this.list(k);
      const byName = (e) => U.normalizeText(e.nombre) === n, byAlias = (e) => this.aliasesOf(k, e).some((a) => U.normalizeText(a) === n);
      const openItems = items.filter((e) => !e.cerrado), crossedOnes = items.filter((e) => e.cerrado);
      const u = this.lastById(k);
      if (u && (byName(u) || byAlias(u)) && (!u.cerrado || !openItems.some((e) => byName(e) || byAlias(e)))) return u;
      return openItems.find(byName) || openItems.find(byAlias) || crossedOnes.find(byName) || crossedOnes.find(byAlias) || null;
    }

    // The item that was last mentioned from its sheet (or the map), if it still exists; null if it is not known which.
    lastById(k) {
      const id = this.datos.ultimosId ? this.datos.ultimosId[k] : null;
      return (id && this.list(k).find((e) => e.id === id)) || null;
    }

    // The last one mentioned of a list (the item, not the name), or null.
    last(k) {
      const name = this.datos.ultimos ? this.datos.ultimos[k] : null;
      return name ? this.find(k, String(name)) : null;
    }

    edit(k, id, changes) {
      const el = this.list(k).find((e) => e.id === id);
      if (!el) return null;
      // If the last one mentioned of the list is renamed (e.g. the current conflict), it still is with the new name.
      const latest = this.datos.ultimos ? this.datos.ultimos[k] : null;
      const wasLast = changes.nombre !== undefined && changes.nombre !== el.nombre && latest &&
        [el.nombre, this.uniqueName(k, el)].some((n) => U.normalizeText(String(latest)) === U.normalizeText(n));
      // If it is a dungeon, its plan remembers the earlier notes (the size may be there), in case they are deleted.
      if (changes.notas !== undefined && changes.notas !== el.notas && el.notas && this.datos.mazmorras) {
        const m = this.datos.mazmorras.mapas.find((x) => x.lugar === el.id && !x.base && !x.interior);
        if (m && (m.datos || {}).notas_antes === undefined) (m.datos = m.datos || {}).notas_antes = String(el.notas);
      }
      Object.assign(el, changes);
      if (wasLast) this.datos.ultimos[k] = this.uniqueName(k, el);
      this.change();
      return el;
    }

    // Log of an item: lines with what has been learned (text, where it came from and in which scene).
    addLog(k, id, { texto: text, origen: origin, diario: journal }) {
      const el = this.list(k).find((e) => e.id === id);
      text = String(text || "").trim();
      if (!el || !text) return null;
      const r = { id: U.newId(), texto: text, origen: origin || "", escena: this.sceneNumber(), fecha: new Date().toISOString() };
      if (journal || this.lastJournalId()) r.diario = journal || this.lastJournalId();
      el.registro = (el.registro || []).concat(r);
      this.change();
      return r;
    }

    removeLog(k, id, logId) {
      const el = this.list(k).find((e) => e.id === id);
      if (!el) return;
      el.registro = (el.registro || []).filter((r) => r.id !== logId);
      this.change();
    }

    // Notes added to an item from the journal (an event, «@NPC: text», an accepted suggestion…): each one is a
    // separate box on the sheet, with «↩ see in the journal». `el.notas` is left for what is written by hand on the sheet.
    // `journal`: the entry it came from; without data, the last one in the journal; with "proximo", the one written next.
    // `scene`: that of the entry (without data, the current one). `from`: if it is the copy corrected on the sheet of something in the journal
    // that is not a note (e.g. "tirada"), what it was: the journal does not change; with × the original is seen again.
    annotateIn(k, id, { texto: text, diario: journal, escena: scene, de }) {
      const el = this.list(k).find((e) => e.id === id);
      text = String(text || "").trim();
      if (!el || !text) return null;
      const a = { id: U.newId(), texto: text, escena: scene !== undefined ? scene : this.sceneNumber(), fecha: new Date().toISOString() };
      if (de) a.de = de;
      if (journal === "proximo") (this.toLink = this.toLink || []).push(a);
      else if (journal || this.lastJournalId()) a.diario = journal || this.lastJournalId();
      el.anotaciones = (el.anotaciones || []).concat(a);
      this.change();
      return a;
    }

    editAnnotation(k, id, noteId, text) {
      const el = this.list(k).find((e) => e.id === id);
      const a = el && (el.anotaciones || []).find((x) => x.id === noteId);
      text = String(text || "").trim();
      if (!a || !text || text === a.texto) return false;
      a.texto = text;
      this.change();
      return true;
    }

    // The notes added to sheets during a scene ({ lista, el, a }) and the Log lines of that scene
    // ({ lista, el, a, registro: true }), in the order of the lists: they are also seen (and corrected) in the note of that
    // scene, in Context. It is the same note: there is no copy.
    sceneAnnotations(number) {
      const r = [];
      for (const [k, els] of Object.entries(this.datos.listas || {})) {
        for (const el of els || []) {
          for (const a of el.anotaciones || []) if (a.escena === number) r.push({ lista: k, el, a });
          for (const a of el.registro || []) if (a.escena === number) r.push({ lista: k, el, a, registro: true });
        }
      }
      return r;
    }

    // Corrects a Log line (empty or the same, it does nothing). Returns whether it changed.
    editLog(k, id, logId, text) {
      const el = this.list(k).find((e) => e.id === id);
      const r = el && (el.registro || []).find((x) => x.id === logId);
      text = String(text || "").trim();
      if (!r || !text || text === r.texto) return false;
      r.texto = text;
      this.change();
      return true;
    }

    removeAnnotation(k, id, noteId) {
      const el = this.list(k).find((e) => e.id === id);
      if (!el) return;
      el.anotaciones = (el.anotaciones || []).filter((x) => x.id !== noteId);
      this.change();
    }

    // Before, what was added from the journal was appended to the end of `el.notas`. It separates into boxes what can be recognized
    // (it is still the same in the notes and it is known which message it came from): the «@NPC: text» notes (`notaDe` + `agregado`) and the
    // accepted «Write it down in…?» suggestions. The rest (or what the player edited) stays in the notes. It is done only once.
    separateAnnotations() {
      if (this.datos.anotacionesSeparadas) return 0;
      let n = 0;
      const separate = (k, id, text, e) => {
        const el = this.list(k).find((x) => x.id === id);
        text = String(text || "").trim();
        if (!el || !text) return;
        const noteList = String(el.notas || ""), i = noteList.indexOf(text);
        if (i < 0) return;
        el.notas = (noteList.slice(0, i) + "\n\n" + noteList.slice(i + text.length)).replace(/\n{3,}/g, "\n\n").trim();
        el.anotaciones = (el.anotaciones || []).concat({ id: U.newId(), texto: text, escena: e.escena, fecha: e.fecha, diario: e.id });
        n++;
      };
      for (const e of this.datos.diario) {
        if (e.descartada) continue;
        if (e.notaDe && e.agregado) separate(e.notaDe.lista, e.notaDe.id, e.agregado, e);
        for (const s of e.sugerencias || []) if (s.tipo === "nota-en" && s.estado === "anotada" && s.id) separate(s.lista, s.id, s.texto, e);
      }
      // The mark stays only if something was separated (so a game that had nothing to separate is exported the same as before).
      if (n) this.datos.anotacionesSeparadas = true;
      return n;
    }

    // The same in the Context notes: before, «>> Title: text» and «> Title: text» appended the text to the end of the note
    // as a bullet («• text»). Each bullet that is still the same and whose message is known moves to a box. Only once.
    separateContextAnnotations() {
      if (this.datos.contextoSeparado) return 0;
      let n = 0;
      for (const e of this.datos.diario) {
        if (e.descartada || e.tipo !== "contexto" || !e.notaId) continue;
        const note = this.contextNotes().find((x) => x.id === e.notaId);
        const text = String(e.texto || "").trim();
        if (!note || !text || text.includes("\n")) continue;
        const lines = String(note.texto || "").split("\n");
        const i = lines.findIndex((l) => l.trim() === "• " + text);
        if (i < 0) continue;
        lines.splice(i, 1);
        note.texto = lines.join("\n").trim();
        note.anotaciones = (note.anotaciones || []).concat({ id: U.newId(), texto: text, escena: e.escena, fecha: e.fecha, diario: e.id });
        n++;
      }
      if (n) this.datos.contextoSeparado = true;
      return n;
    }

    // Everything written about an item in a single text (the notes written by hand and those added from the journal), for
    // whatever reads the notes without showing them separately: the Hints, the search, the map.
    static notesText(el) {
      return [el && el.notas].concat(((el && el.anotaciones) || []).map((a) => a.texto)).map((t) => String(t || "").trim()).filter(Boolean).join("\n\n");
    }

    // Remembers the last name mentioned of each list (the procedures read it as ultimo.<list>).
    // `id` (optional): which one it is, when known (from its sheet, the map, when adding it); useful if another one has the same name. Without `id`
    // (e.g. named in the text), the same item is kept if the name is its own; otherwise, which one it was is forgotten.
    mention(k, name, id) {
      if (!this.datos.ultimos) this.datos.ultimos = {};
      this.datos.ultimos[k] = name;
      if (!this.datos.ultimosId) this.datos.ultimosId = {};
      const el = id ? this.list(k).find((e) => e.id === id) : this.lastById(k);
      const n = U.normalizeText(String(name || "")).replace(/_/g, " ");
      const itsOwn = el && [el.nombre].concat(this.aliasesOf(k, el)).some((x) => U.normalizeText(x) === n);
      if (el && (id || itsOwn)) this.datos.ultimosId[k] = el.id;
      else delete this.datos.ultimosId[k];
      this.save();
    }

    drop(k, id) {
      this.datos.listas[k] = this.list(k).filter((e) => e.id !== id);
      if (N.connections) N.connections.removeFrom(this, k, id);
      this.change();
    }

    // ---- Scenes ----

    sceneNumber() {
      const e = this.currentScene();
      return e ? e.numero : 0;
    }

    currentScene() {
      const isOp = this.datos.escenas;
      return isOp.length ? isOp[isOp.length - 1] : null;
    }

    openScene({ expectativa: premise, tipo: type }) {
      const earlier = this.currentScene();
      if (earlier && earlier.abierta) earlier.abierta = false;
      const e = { numero: (earlier ? earlier.numero : 0) + 1, expectativa: premise || "", tipo: type || "", abierta: true, inicio: new Date().toISOString() };
      this.datos.escenas.push(e);
      this.annotate({ tipo: "escena", texto: T("game.scene", { number: e.numero }) + (e.tipo ? " · " + e.tipo : ""), expectativa: e.expectativa });
      this.sceneNote(e.numero, true);
      return e;
    }

    // The premise of the scene that a journal entry opened: the current one, which is corrected in Context. The entry keeps a
    // copy of the one it started with; it only counts if that scene is not in the game.
    scenePremise(entry) {
      const s = this.datos.escenas.find((x) => x.numero === entry.escena);
      return String((s || entry).expectativa || "").trim();
    }

    // What the player wrote to roll. If the roll opened a scene («New scene: we reach the port»), the premise said there is
    // also the current one. What is saved does not change.
    rollText(entry) {
      const text = String(entry.texto || ""), params = Object.values((entry.interp && entry.interp.parametros) || {});
      if (!text || !params.length) return text;
      const firstOne = (type) => this.datos.diario.find((x) => x.tipo === type && x.escena === entry.escena) || {};
      const start = firstOne("escena"), old = String(start.expectativa || "").trim(), at = old ? text.lastIndexOf(old) : -1;
      if (at < 0 || !params.some((v) => String(v || "").trim() === old) || firstOne("jugada").id !== entry.id) return text;
      const premise = this.scenePremise(start), before = text.slice(0, at);
      return ((premise ? before + premise : before.replace(/[\s:,.-]+$/, "")) + text.slice(at + old.length)).trim();
    }

    // The Context note of a scene (the first with that `escena`): the premise goes there (it is saved in the scene) and,
    // as boxes, the «> text» notes of the scene. (It no longer has its own Text: it only shows the one it had before.)
    // With `create`, if it does not exist it is created («Scene N», with the Text empty).
    sceneNote(number, create) {
      const n = this.contextNotes().find((x) => x.escena === number);
      if (n || !create || !this.datos.escenas.some((s) => s.numero === number)) return n || null;
      return this.addContext({ titulo: T("game.scene", { number }), texto: "", escena: number });
    }

    // The «> text» notes of a scene (journal entries), without the discarded ones.
    sceneNotes(number) {
      return this.datos.diario.filter((x) => x.escena === number && x.tipo === "nota" && x.deEscena && !x.descartada);
    }

    // Games from before each scene had its Context note: it creates the missing ones. A summary that already existed
    // for that scene becomes its note: the default title («Resumen de la escena N») becomes «Escena N» and the lines
    // that repeated its «> text» notes (now seen as boxes in the note) are removed from the text. The latter, only once.
    // (It is called when the game is opened: it does not save it or touch its date; it is saved with the next change.)
    ensureSceneNotes() {
      const clean = !this.datos.escenasEnContexto;
      let cleaned = false;
      for (const s of this.datos.escenas) {
        const earlier = this.sceneNote(s.numero);
        if (!earlier) {
          const now = new Date().toISOString();
          this.contextNotes().push({ id: U.newId(), titulo: T("game.scene", { number: s.numero }), texto: "", creada: now, actualizada: now, escena: s.numero });
          continue;
        }
        if (!clean) continue;
        if (U.normalizeText(earlier.titulo) === U.normalizeText(N.language.at("es", "game.summary_of_scene", { number: s.numero }))) { earlier.titulo = T("game.scene", { number: s.numero }); cleaned = true; }
        const repeatedOnes = new Set(this.sceneNotes(s.numero).map((e) => "• " + String(e.texto || "").trim()));
        const lines = String(earlier.texto || "").split("\n"), remaining = lines.filter((l) => !repeatedOnes.has(l.trim()));
        if (remaining.length !== lines.length) { earlier.texto = remaining.join("\n"); cleaned = true; }
      }
      // The mark stays only if something was cleaned (so a game that had nothing to clean is exported the same as before).
      if (cleaned) this.datos.escenasEnContexto = true;
    }

    closeScene() {
      const e = this.currentScene();
      if (e && e.abierta) {
        e.abierta = false;
        e.fin = new Date().toISOString();
        this.change();
      }
    }

    // Reopens the closed scene, only if it is the last one (if another one was already opened, it cannot). Returns whether it did.
    reopenScene(number) {
      const e = this.currentScene();
      if (!e || e.abierta || e.numero !== number) return false;
      e.abierta = true;
      delete e.fin;
      this.change();
      return true;
    }

    // ---- Journal ----

    // entry: { tipo: "jugada" | "nota" | "escena" | "sistema", texto, interpretacion?, interp?, lineas?, sugerencias?, sobre?, significado? }
    // With `afterId`, it is inserted behind that entry (and the notes hanging from it).
    annotate(entry, afterId) {
      const e = Object.assign({ id: U.newId(), fecha: new Date().toISOString(), escena: this.sceneNumber() }, entry);
      for (const el of this.toLink || []) el.diario = e.id;
      this.toLink = [];
      const d = this.datos.diario;
      let i = afterId ? d.findIndex((x) => x.id === afterId) : -1;
      if (i < 0) d.push(e);
      else {
        while (i + 1 < d.length && d[i + 1].sobre === afterId) i++;
        d.splice(i + 1, 0, e);
      }
      this.change();
      return e;
    }

    // Corrects the text of a note already written (and its suggestions, which depend on the text).
    editNote(id, text, suggestions) {
      const e = this.journalEntry(id);
      if (!e || e.tipo !== "nota") return null;
      e.texto = text;
      e.editada = true;
      e.sugerencias = (suggestions || []).slice();
      this.change();
      return e;
    }

    // What a roll means, written by the player (the journal's «Interpretation» button). It lives in the same entry, in
    // `significado` (`interpretacion` was already something else: the text of the tag, and saved games use it).
    // It is used both to write it and to correct it. An empty text changes nothing: `deleteMeaning` is there to remove it.
    saveMeaning(id, text) {
      const e = this.journalEntry(id);
      text = String(text || "").trim();
      if (!e || e.tipo !== "jugada" || !text) return null;
      if (text !== e.significado) { e.significado = text; this.change(); }
      return e;
    }

    deleteMeaning(id) {
      const e = this.journalEntry(id);
      if (!e || !e.significado) return false;
      delete e.significado;
      this.change();
      return true;
    }

    journalEntry(id) { return this.datos.diario.find((e) => e.id === id) || null; }

    // A discarded roll (because the interpretation was corrected) stays crossed out; it does not count as an answer.
    discard(id) {
      const e = this.journalEntry(id);
      if (!e) return;
      e.descartada = true;
      // If the roll had drawn something on a dungeon map, it is removed (only once).
      if (e.mazmorra && N.dungeon) { N.dungeon.undoChange(this.datos, e.mazmorra); delete e.mazmorra; }
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.diario !== id);
      this.change();
    }

    // The last entry a note can hang from (a roll or a scene).
    lastAnnotatable() {
      const d = this.datos.diario;
      for (let i = d.length - 1; i >= 0; i--) {
        if ((d[i].tipo === "jugada" || d[i].tipo === "escena") && !d[i].descartada) return d[i];
      }
      return null;
    }

    // Deleting the entry of a scene deletes the whole scene (with its entries); the previous one is reopened if it had been left open when this one started.
    deleteFromJournal(id) {
      const ent = this.journalEntry(id);
      if (ent && ent.tipo === "escena") {
        const num = ent.escena;
        const ids = new Set(this.datos.diario.filter((e) => e.escena === num).map((e) => e.id));
        this.datos.diario = this.datos.diario.filter((e) => !ids.has(e.id));
        this.datos.preguntas = this.datos.preguntas.filter((p) => !ids.has(p.diario));
        this.datos.escenas = this.datos.escenas.filter((s) => s.numero !== num);
        // Its Context note goes with it (otherwise, the next scene with that number would inherit the old note).
        const note = this.sceneNote(num);
        if (note) this.datos.contexto = this.contextNotes().filter((x) => x !== note);
        this.removeJournalNotes(ids, num);
        N.proposals.forget(this.datos.id, Array.from(ids));
        const earlier = this.currentScene();
        if (earlier && !earlier.fin) earlier.abierta = true;
        this.change();
        return;
      }
      this.datos.diario = this.datos.diario.filter((e) => e.id !== id);
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.diario !== id);
      this.removeJournalNotes(new Set([id]));
      N.proposals.forget(this.datos.id, [id]);
      this.change();
    }

    // The notes added to sheets and to Context notes that came from those journal entries (e.g. the note left by
    // Advance / Set back a thread): [{ lista, el, a }] for sheets, [{ nota, a }] for Context. With `scene`, also
    // those of sheets from that scene without a link (otherwise, the next scene with that number would inherit them in its note).
    journalNotes(ids, scene) {
      const r = [];
      for (const [k, els] of Object.entries(this.datos.listas || {})) {
        for (const el of els || []) {
          for (const a of el.anotaciones || []) if (a.diario ? ids.has(a.diario) : scene && a.escena === scene) r.push({ lista: k, el, a });
        }
      }
      for (const n of this.contextNotes()) for (const a of n.anotaciones || []) if (a.diario && ids.has(a.diario)) r.push({ nota: n, a });
      return r;
    }

    // When journal entries are deleted, the notes that came from them go too (see `journalNotes`). The Log
    // of the places stays (it is what is known about the place).
    removeJournalNotes(ids, scene) {
      for (const { el, nota: note, a } of this.journalNotes(ids, scene)) {
        const de = el || note;
        de.anotaciones = de.anotaciones.filter((x) => x !== a);
      }
    }

    // ---- Context: notes of the game (starting situation, plot, scene summaries…) ----
    // It belongs to the engine, not to a pack: { id, titulo, texto, escena?, siempre?, creada, actualizada }. `siempre` is
    // the «Always present» checkbox (see js/query.js); if unticked, the data is not there.
    // The @/# marks of the text are read with the lists of the active packs (see `tagsOf` in the interface).

    contextNotes() {
      if (!this.datos.contexto) this.datos.contexto = [];
      return this.datos.contexto;
    }

    addContext({ titulo: title, texto: text, escena: scene }) {
      const now = new Date().toISOString();
      const n = { id: U.newId(), titulo: String(title || "").trim(), texto: String(text || ""), creada: now, actualizada: now };
      if (scene) n.escena = scene;
      this.contextNotes().push(n);
      this.change();
      return n;
    }

    // «>> Title: text» from the text box. Without «Title:», the title is the start of the text. If there is no note
    // with that title, it is created (with the Text empty). The text goes in a separate box of the note (see `annotateInContext`).
    // Returns { nota, wasAdded, agregado } or null if there is no text.
    annotateContext(rawText) {
      rawText = String(rawText || "").trim();
      if (!rawText) return null;
      const m = /^([^:\n]{1,60}):\s*([\s\S]+)$/.exec(rawText);
      const title = m ? m[1].trim() : rawText.split(/\s+/).slice(0, 6).join(" ").slice(0, 40);
      const text = m ? m[2].trim() : rawText;
      const key = U.normalizeText(title);
      const earlier = this.contextNotes().find((n) => U.normalizeText(n.titulo) === key);
      const note = earlier || this.addContext({ titulo: title, texto: "" });
      this.annotateInContext(note.id, { texto: text, diario: "proximo" });
      return { nota: note, wasAdded: !!earlier, agregado: text };
    }

    // «> Title: text»: adds the text to a Context note that ALREADY exists (same title, ignoring case and
    // accents), in a separate box. Returns { nota, agregado } or null if there is no note with that title (then it is a scene note).
    addToContext(rawText) {
      const m = /^([^:\n]{1,60}):\s*([\s\S]+)$/.exec(String(rawText || "").trim());
      if (!m) return null;
      const key = U.normalizeText(m[1].trim());
      const earlier = this.contextNotes().find((n) => U.normalizeText(n.titulo) === key);
      if (!earlier) return null;
      const text = m[2].trim();
      this.annotateInContext(earlier.id, { texto: text, diario: "proximo" });
      return { nota: earlier, agregado: text };
    }

    // What was added to a Context note from the journal: one box at a time (`n.anotaciones`, the same as on the sheets), with
    // «↩ see in the journal». `n.texto` is left for what is written by hand in the note. `journal`: as in `annotateIn`.
    annotateInContext(noteId, { texto: text, diario: journal }) {
      const n = this.contextNotes().find((x) => x.id === noteId);
      text = String(text || "").trim();
      if (!n || !text) return null;
      const a = { id: U.newId(), texto: text, escena: this.sceneNumber(), fecha: new Date().toISOString() };
      if (journal === "proximo") (this.toLink = this.toLink || []).push(a);
      else if (journal || this.lastJournalId()) a.diario = journal || this.lastJournalId();
      n.anotaciones = (n.anotaciones || []).concat(a);
      n.actualizada = a.fecha;
      this.change();
      return a;
    }

    editContextAnnotation(noteId, annotId, text) {
      const n = this.contextNotes().find((x) => x.id === noteId);
      const a = n && (n.anotaciones || []).find((x) => x.id === annotId);
      text = String(text || "").trim();
      if (!a || !text || text === a.texto) return false;
      a.texto = text;
      n.actualizada = new Date().toISOString();
      this.change();
      return true;
    }

    removeContextAnnotation(noteId, annotId) {
      const n = this.contextNotes().find((x) => x.id === noteId);
      if (!n) return;
      n.anotaciones = (n.anotaciones || []).filter((x) => x.id !== annotId);
      this.change();
    }

    // All the text of a Context note: what is written by hand and what was added in boxes (for tags, search, Hints…).
    // The note of a scene has no Text: the one it had before (the old summary) stays saved but is not used.
    noteText(n) {
      const ofScene = n && n.escena && this.sceneNote(n.escena) === n;
      return [n && !ofScene ? n.texto : ""].concat(((n && n.anotaciones) || []).map((a) => a.texto)).map((t) => String(t || "").trim()).filter(Boolean).join("\n");
    }

    editContext(id, changes) {
      const n = this.contextNotes().find((x) => x.id === id);
      if (!n) return null;
      if (changes.titulo !== undefined) n.titulo = String(changes.titulo).trim();
      if (changes.texto !== undefined) n.texto = String(changes.texto);
      if (changes.siempre) n.siempre = true; else if (changes.siempre !== undefined) delete n.siempre;
      n.actualizada = new Date().toISOString();
      this.change();
      return n;
    }

    deleteContext(id) {
      this.datos.contexto = this.contextNotes().filter((x) => x.id !== id);
      this.change();
    }

    // Moves a note up (-1) or down (+1) in the list.
    moveContext(id, delta) {
      const l = this.contextNotes(), i = l.findIndex((x) => x.id === id), j = i + delta;
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      this.change();
    }

    // ---- Questions already answered ----

    rememberQuestion(text, outcome, journalId) {
      const key = U.questionKey(text);
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.clave !== key);
      this.datos.preguntas.push({ clave: key, texto: text, resultado: outcome, diario: journalId, escena: this.sceneNumber() });
      this.change();
    }

    previousQuestion(text) {
      const key = U.questionKey(text);
      return this.datos.preguntas.find((p) => p.clave === key) || null;
    }
  }

  N.Game = Game;
})(Narrador);
