// Where the app keeps its things: games, their copies from before the change, preferences, packs and what was learned.
//
// Until start() (and in the tests, or if the browser does not allow its database) it uses the browser's small
// «box» (localStorage: about 5 MB shared with the other pages opened from files), as always.
// With start() it moves to the browser's database (IndexedDB, much larger): what was in the box is
// moved there on its own, on startup everything is read into memory and each change is written in the background.
//
// Each game (with its copy from before the change and, if it was deleted, in the trash) can instead be in a folder
// chosen by the player, as a file «Name.json» (the same format as Export), with automatic copies if wanted. The rest (preferences, packs, what was learned) stays in the
// browser and, if there is a folder, it is also copied into it («_datos del Narrador.json»), to take everything to another computer.
// The last open game belongs to each browser: it does not go to the folder. Neither does what is still undecided about its rolls
// (see js/proposals.js), nor its folder of notes (see js/vault.js), whatever the place of the game is.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const GAME = "narrador.partida.", BACKUP = "narrador.respaldo.", TRASH = "narrador.papelera.", LAST = "narrador.ultima", PROPOSALS = "narrador.propuestas.";
  const DATA_FILE = "_datos del Narrador.json", COPIES_FOLDER = "_copias de antes del cambio", TRASH_FOLDER = "_papelera";
  const AUTO_FOLDER = "_copias automáticas";
  const TABLE = "datos", META = "meta", NOTES = "notas.";

  // What belongs to each game: itself, its copy from before the change and, if it was deleted, its place in the trash. In the folder,
  // the game goes loose and the other two, each in its subfolder.
  const PREFIXES = [GAME, BACKUP, TRASH];
  const SUBFOLDER = { [BACKUP]: COPIES_FOLDER, [TRASH]: TRASH_FOLDER };
  const prefixOf = (k) => PREFIXES.find((p) => k.startsWith(p)) || null;
  const idOf = (k) => { const p = prefixOf(k); return p ? k.slice(p.length) : null; };
  const keysOf = (id) => PREFIXES.map((p) => p + id);

  // Automatic copies (only of the games in the folder), in their subfolder: «Name (al abrir, 2026-12-18 14.30)
  // [id].json». The date is that of the game's last change: opening it again without having played overwrites the same copy
  // instead of using up another. Of each game the last 3 of each type are kept (requested by the player: «3 and 3»).
  const AUTO_TYPES = { abrir: "al abrir", sesion: "durante la sesión" };
  const KEEP_AUTO = 3;
  const two = (n) => String(n).padStart(2, "0");
  function fileDate(iso) {
    let d = new Date(iso);
    if (isNaN(d)) d = new Date();
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + " " + two(d.getHours()) + "." + two(d.getMinutes());
  }
  function readAutoName(n) {
    const m = /^(.*) \((al abrir|durante la sesión), (\d{4}-\d\d-\d\d \d\d\.\d\d)\) \[([^\]]+)\]\.json$/.exec(n);
    return m ? { file: n, nombre: m[1], tipo: m[2] === "al abrir" ? "abrir" : "sesion", fecha: m[3], id: m[4] } : null;
  }
  // Preferences, packs, what was learned: what the app has that does not belong to a game (nor the last open one, nor the proposals).
  const isShared = (k) => k.startsWith("narrador.") && idOf(k) === null && k !== LAST && !k.startsWith(PROPOSALS);
  const dateOf = (text) => { try { const d = JSON.parse(text); return String(d.respaldo || d.actualizada || ""); } catch (e) { return ""; } };

  // ---- Browser database (IndexedDB) ----

  function openDatabase(idb, name) {
    return new Promise((ok, fail) => {
      let r;
      try { r = idb.open(name, 1); } catch (e) { fail(e); return; }
      r.onupgradeneeded = () => { r.result.createObjectStore(TABLE); r.result.createObjectStore(META); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
      r.onblocked = () => fail(new Error(T("storage.the_browser_database_is_being_used_by")));
    });
  }

  // A transaction: `fn(table)` asks for things; it ends when the browser confirms that it was written.
  function transaction(db, table, mode, fn) {
    return new Promise((ok, fail) => {
      let res;
      const t = db.transaction(table, mode);
      res = fn(t.objectStore(table));
      t.oncomplete = () => ok(res && "result" in res ? res.result : res);
      t.onerror = () => fail(t.error);
      t.onabort = () => fail(t.error || new Error(T("storage.could_not_save_in_the_browser")));
    });
  }

  async function readTable(db, table) {
    const m = new Map();
    await transaction(db, table, "readonly", (s) => {
      const c = s.openCursor();
      c.onsuccess = () => { const x = c.result; if (x) { m.set(x.key, x.value); x.continue(); } };
    });
    return m;
  }

  // pairs: [key, value]; undefined value = delete.
  function writeTable(db, table, pairs) {
    return transaction(db, table, "readwrite", (s) => { for (const [k, v] of pairs) { if (v === undefined) s.delete(k); else s.put(v, k); } });
  }

  // ---- Folder chosen by the player ----

  // File name for a game: its name, without what Windows does not accept; if another game already uses that name,
  // the id is added.
  function cleanName(name) {
    const n = String(name || "").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "").slice(0, 80);
    return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n) ? n + "_" : n;
  }

  function createFolder(dir) {
    const files = new Map();   // key → name of the file it came from (or where it was written)
    const owned = new Set();    // files with the name given by the app: only those are deleted on renaming
    const duplicates = new Map(); // key → other files of the same game (older ones): they are deleted only when it is deleted
    const addDuplicate = (k, n) => { if (!duplicates.has(k)) duplicates.set(k, new Set()); duplicates.get(k).add(n); };

    const naming = (name, id) => { const n = cleanName(name); return n ? [n + ".json", n + " (" + id + ").json"] : ["Partida " + id + ".json"]; };

    async function subfolder(name, create) {
      try { return await dir.getDirectoryHandle(name, { create: create }); }
      catch (e) { if (!create && e && e.name === "NotFoundError") return null; throw e; }
    }

    async function textOf(h) { return (await h.getFile()).text(); }

    async function writeFile(d, name, text) {
      const fh = await d.getFileHandle(name, { create: true });
      const w = await fh.createWritable();
      await w.write(text);
      await w.close();
    }

    async function deleteFile(d, name) {
      try { await d.removeEntry(name); } catch (e) { if (!e || e.name !== "NotFoundError") throw e; }
    }

    // Reads the games of a folder (or of the copies one). If two files belong to the same game, the newest stays.
    async function readGames(d, prefix, res) {
      for await (const [name, h] of d.entries()) {
        if (h.kind !== "file" || !/\.json$/i.test(name) || name === DATA_FILE) continue;
        let text, data;
        try { text = await textOf(h); data = JSON.parse(text); } catch (e) { continue; }
        if (!data || data.formato !== 1 || !data.id || !Array.isArray(data.escenas)) continue;
        const k = prefix + data.id, before = res.get(k);
        if (before && dateOf(before) >= dateOf(text)) { addDuplicate(k, name); continue; }
        if (before) addDuplicate(k, files.get(k));
        // The Export format comes indented: it is saved compact, as in the browser.
        res.set(k, JSON.stringify(data));
        files.set(k, name);
        if (naming(data.nombre, data.id).includes(name)) owned.add(prefix + name);
      }
    }

    const C = {
      dir,
      get nombre() { return dir.name; },

      async permission(ask) {
        const o = { mode: "readwrite" };
        if (typeof dir.queryPermission !== "function") return true;
        if ((await dir.queryPermission(o)) === "granted") return true;
        return ask ? (await dir.requestPermission(o)) === "granted" : false;
      },

      // { claves: Map(key → text), datos: { actualizado, datos } | null }
      async readAll() {
        const keys = new Map();
        let data = null;
        await readGames(dir, GAME, keys);
        for (const [pre, name] of Object.entries(SUBFOLDER)) {
          const sub = await subfolder(name, false);
          if (sub) await readGames(sub, pre, keys);
        }
        try {
          const h = await dir.getFileHandle(DATA_FILE);
          const d = JSON.parse(await textOf(h));
          if (d && d.formato === "narrador-datos" && d.datos && typeof d.datos === "object") data = d;
        } catch (e) { /* it is not there or it is damaged */ }
        return { keys: keys, datos: data };
      },

      // null text = delete the file.
      async write(k, text) {
        const pre = prefixOf(k), id = idOf(k), loose = pre === GAME;
        const d = loose ? dir : await subfolder(SUBFOLDER[pre], text != null);
        const before = files.get(k);
        if (text == null) {
          // Deleting the game also deletes its old copies in the folder, if any (otherwise, they would come back).
          if (d) for (const n of [before].concat(Array.from(duplicates.get(k) || []))) if (n) await deleteFile(d, n);
          files.delete(k); owned.delete(pre + before); duplicates.delete(k);
          return;
        }
        let name = "";
        try { name = JSON.parse(text).nombre; } catch (e) { /* without a name */ }
        const usedSoFar = new Set();
        for (const [k2, n] of files) if (k2 !== k && k2.startsWith(pre)) usedSoFar.add(n.toLowerCase());
        if (loose) usedSoFar.add(DATA_FILE.toLowerCase());
        const fresh = naming(name, id).find((n) => !usedSoFar.has(n.toLowerCase())) || "Partida " + id + ".json";
        await writeFile(d, fresh, text);
        files.set(k, fresh);
        // When the game is renamed, the old file is deleted only if it is one named by the app (not, for example,
        // an exported file the player put in the folder: that one stays as it was).
        if (before && before.toLowerCase() !== fresh.toLowerCase()) {
          if (owned.has(pre + before)) await deleteFile(d, before); else addDuplicate(k, before);
        }
        if (before !== fresh) owned.delete(pre + before);
        owned.add(pre + fresh);
      },

      async read(k) {
        const n = files.get(k);
        if (!n) return null;
        const pre = prefixOf(k), d = pre === GAME ? dir : await subfolder(SUBFOLDER[pre], false);
        if (!d) return null;
        try { return JSON.stringify(JSON.parse(await textOf(await d.getFileHandle(n)))); } catch (e) { return null; }
      },

      fileOf(k) { return files.get(k) || null; },

      writeData(updated, data) {
        return writeFile(dir, DATA_FILE, JSON.stringify({ formato: "narrador-datos", actualizado: updated, datos: data }, null, 1));
      },

      // ---- Automatic copies ----

      // If it is equal to the last one of that type (except for the date of the last change: opening the game saves it), it does not make
      // another one and returns null.
      async autoCopy(id, type, text) {
        const data = JSON.parse(text), d = await subfolder(AUTO_FOLDER, true);
        const withoutDate = (t) => { try { const o = JSON.parse(t); delete o.actualizada; return JSON.stringify(o); } catch (e) { return t; } };
        const last = (await C.autoCopies(id)).find((c) => c.tipo === type);
        if (last && withoutDate(await C.readAutoCopy(last.file)) === withoutDate(text)) return null;
        const name = (cleanName(data.nombre) || "Partida") + " (" + AUTO_TYPES[type] + ", " + fileDate(data.actualizada) + ") [" + cleanName(id) + "].json";
        await writeFile(d, name, text);
        const oldOnes = (await C.autoCopies(id)).filter((c) => c.tipo === type).slice(KEEP_AUTO);
        for (const c of oldOnes) await deleteFile(d, c.file);
        return name;
      },

      // Those of a game, from the newest to the oldest: [{ file, nombre, tipo, fecha }].
      async autoCopies(id) {
        const d = await subfolder(AUTO_FOLDER, false), res = [], itsOwn = cleanName(id);
        if (!d) return res;
        for await (const [n, h] of d.entries()) {
          const c = h.kind === "file" ? readAutoName(n) : null;
          if (c && c.id === itsOwn) res.push(c);
        }
        return res.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.file.localeCompare(b.file));
      },

      async readAutoCopy(file) {
        const d = await subfolder(AUTO_FOLDER, false);
        if (!d) return null;
        try { return JSON.stringify(JSON.parse(await textOf(await d.getFileHandle(file)))); } catch (e) { return null; }
      },

      async deleteAutoCopies(id) {
        const d = await subfolder(AUTO_FOLDER, false);
        if (d) for (const c of await C.autoCopies(id)) await deleteFile(d, c.file);
      },
    };
    return C;
  }

  // ---- The storage ----

  function createStorage(op) {
    op = op || {};
    const base = op.base || "narrador";
    const ls = () => op.ls || window.localStorage;

    let db = null;
    const mem = new Map();
    let places = {};            // game id → "carpeta" (the others are in the browser)
    let dataUpdated = "";  // when preferences, packs or what was learned last changed
    let folder = null;          // createFolder(...) or null
    let folderReady = false;    // with permission and read
    const unsavedNotes = new Map();   // game id → its folder of notes, if the browser could not keep it
    const dirtyKeys = new Set();
    let dataDirty = false;
    let chain = Promise.resolve(), scheduled = false, flushing = false;
    const errors = { chrome: null, carpeta: null };

    const A = {
      PROPOSALS,
      modo: "local",
      onStatusChange: null,   // (error | null) → the interface warns if it is not being saved

      // ---- Read and write (synchronous: in chrome mode, on the memory) ----

      read(k) {
        if (A.modo === "local") return ls().getItem(k);
        return mem.has(k) ? mem.get(k) : null;
      },

      // In local mode, if there is no room, it throws the browser's error (as before). In chrome mode it does not throw: if something
      // fails while writing in the background, it notifies through onStatusChange.
      write(k, v) {
        v = String(v);
        if (A.modo === "local") { ls().setItem(k, v); return; }
        if (mem.get(k) === v) return;
        mem.set(k, v);
        setMark(k);
      },

      drop(k) {
        if (A.modo === "local") { ls().removeItem(k); return; }
        if (!mem.has(k)) return;
        mem.delete(k);
        setMark(k);
      },

      keys() {
        if (A.modo !== "local") return Array.from(mem.keys());
        const s = ls(), res = [];
        for (let i = 0; i < s.length; i++) res.push(s.key(i));
        return res;
      },

      // What takes up room in the browser: [{ clave, tam }] (the games in the folder do not count).
      space() {
        return A.keys().filter((k) => A.modo === "local" || A.placeOf(idOf(k)) !== "carpeta")
          .map((k) => ({ clave: k, tam: k.length + (A.read(k) || "").length }));
      },

      // ---- Startup ----

      // Moves to the browser's database. Returns false if it cannot (it stays in local mode, as before).
      async start() {
        try {
          const idb = op.idb || window.indexedDB;
          if (!idb) return false;
          db = await openDatabase(idb, base);
        } catch (e) { return false; }
        const data = await readTable(db, TABLE), meta = await readTable(db, META);
        // What was in the small box is moved (and deleted from there only once it was written).
        const toMigrate = [];
        try {
          const s = ls();
          for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith("narrador.") && !data.has(k)) toMigrate.push([k, s.getItem(k)]); }
        } catch (e) { /* no box */ }
        if (toMigrate.length) {
          await writeTable(db, TABLE, toMigrate);
          for (const [k, v] of toMigrate) data.set(k, v);
          for (const [k] of toMigrate) try { ls().removeItem(k); } catch (e) { /* it stays */ }
          A.migrated = toMigrate.length;
        }
        places = Object.assign({}, meta.get("lugares") || {});
        dataUpdated = meta.get("datosActualizados") || "";
        for (const [k, v] of data) if (A.placeOf(idOf(k)) !== "carpeta") mem.set(k, v);
        A.modo = "chrome";
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        const dir = op.dir || meta.get("carpeta");
        if (dir) {
          folder = createFolder(dir);
          try { if (await folder.permission(false)) await connect(); } catch (e) { /* it stays without permission */ }
        }
        return true;
      },

      // ---- Places ----

      placeOf(id) { return id != null && places[id] === "carpeta" ? "carpeta" : "chrome"; },

      // For a new game, before saving it for the first time.
      async setPlace(id, place) {
        if (place === "carpeta") places[id] = "carpeta"; else delete places[id];
        await writeTable(db, META, [["lugares", Object.assign({}, places)]]);
      },

      // ---- The folder of notes of each game (see js/vault.js) ----
      // { id, carpeta, excluidas }: `carpeta` is what the browser gives to read it, which can only be kept in its database (not as
      // text). It is read again each time: another tab may have changed it.

      async noteFolder(id) {
        if (unsavedNotes.has(id)) return unsavedNotes.get(id);
        if (!db) return null;
        const r = await transaction(db, META, "readonly", (s) => s.get(NOTES + id));
        return r || null;
      },

      // `value` null removes it. Returns whether it was written: if not, it lasts until the page is closed.
      async saveNoteFolder(id, value) {
        unsavedNotes.set(id, value);
        try { await writeTable(db, META, [[NOTES + id, value || undefined]]); } catch (e) { return false; }
        unsavedNotes.delete(id);
        return true;
      },

      folderAvailable() { return A.modo === "chrome" && (typeof window.showDirectoryPicker === "function" || !!op.dir); },
      // null | { nombre, lista } (lista: with permission and read)
      folder() { return folder ? { nombre: folder.nombre, lista: folderReady } : null; },
      fileOf(id) { return folder ? folder.fileOf(GAME + id) : null; },
      lastInFolder() {
        const u = mem.get(LAST);
        return !!u && places[u] === "carpeta";
      },

      // Chooses a folder (with the browser's picker, or `dir` in the tests). Returns whether the shared data
      // changed (preferences, packs, what was learned): in that case it is best to reload the page.
      async chooseFolder(dir) {
        dir = dir || await window.showDirectoryPicker({ id: "narrador", mode: "readwrite" });
        await A.ready();
        folder = createFolder(dir);
        folderReady = false;
        try { await writeTable(db, META, [["carpeta", dir]]); } catch (e) { /* (in the tests, a fake folder cannot be saved) */ }
        if (!(await folder.permission(true))) throw new Error(T("storage.no_permission_to_use_the_folder"));
        return connect();
      },

      // Stops using the folder (only if there are no games left in it; its files stay where they are).
      async forgetFolder() {
        await A.ready();
        if (Object.keys(places).length) throw new Error(T("storage.there_are_still_games_in_the_folder"));
        folder = null; folderReady = false;
        await writeTable(db, META, [["carpeta", undefined]]);
        setError("carpeta", null);
      },

      // With a click by the player (the browser requires it). Returns null if permission was not given, "reintentado" if the
      // folder was already read (saving is tried again) or "conectada" if it has just been read.
      async grantPermission() {
        if (!folder) return null;
        if (!(await folder.permission(true))) return null;
        if (folderReady) { A.retry(); return "reintentado"; }
        await connect();
        return "conectada";
      },

      // Moves a game (and its copy from before the change) to «chrome» or «carpeta»: first it writes it in the new
      // place, checks that it was written well, and only then deletes it from the previous one.
      async move(id, target) {
        await A.ready();
        if (A.placeOf(id) === target) return;
        if (target === "carpeta" && !folderReady) throw new Error(T("storage.the_folder_is_not_available"));
        if (target === "chrome" && !folderReady) throw new Error(T("storage.the_folder_is_not_available_the_game"));
        const keys = keysOf(id).filter((k) => mem.has(k));
        const copy = new Map(keys.map((k) => [k, mem.get(k)]));
        if (target === "carpeta") {
          for (const k of keys) {
            await folder.write(k, copy.get(k));
            if ((await folder.read(k)) !== copy.get(k)) throw new Error(T("storage.could_not_verify_the_copy_in_the"));
          }
          places[id] = "carpeta";
          await writeTable(db, META, [["lugares", Object.assign({}, places)]]);
          await writeTable(db, TABLE, keys.map((k) => [k, undefined]));
        } else {
          await writeTable(db, TABLE, keys.map((k) => [k, copy.get(k)]));
          const lap = await readTable(db, TABLE);
          if (keys.some((k) => lap.get(k) !== copy.get(k))) throw new Error(T("storage.could_not_verify_the_copy_in_the_2"));
          delete places[id];
          await writeTable(db, META, [["lugares", Object.assign({}, places)]]);
          for (const k of keys) await folder.write(k, null);
        }
        // If the game was played while it was being moved, the latest is now written in the new place.
        for (const k of keys) if (mem.get(k) !== copy.get(k)) dirtyKeys.add(k);
        A.retry();
      },

      // ---- Writing in the background ----

      hasPending() { return scheduled || flushing || dirtyKeys.size > 0 || dataDirty; },
      error() { return errors.carpeta || errors.chrome; },

      // Waits until everything changed has been written (or fails).
      async ready() {
        do { await chain; } while (scheduled);
      },

      retry() { if (dirtyKeys.size || dataDirty) schedule(); },

      // ---- Automatic copies (only with the folder ready; the interface asks for them for the games that are there) ----

      // type: "abrir" | "sesion". Returns the name of the file, or null if there is no folder.
      autoCopy(id, type, text) { return folderReady ? queued(() => folder.autoCopy(id, type, text)) : Promise.resolve(null); },
      autoCopies(id) { return folderReady ? queued(() => folder.autoCopies(id)) : Promise.resolve([]); },
      readAutoCopy(file) { return folderReady ? queued(() => folder.readAutoCopy(file)) : Promise.resolve(null); },
      deleteAutoCopies(id) { return folderReady ? queued(() => folder.deleteAutoCopies(id)) : Promise.resolve(); },

      close() { if (db) db.close(); },
    };

    // The tasks with the folder go in a queue, after whatever is being saved (an error does not stop the ones that follow).
    function queued(fn) {
      const p = chain.then(fn);
      chain = p.catch(() => {});
      return p;
    }

    function setMark(k) {
      dirtyKeys.add(k);
      if (isShared(k)) { dataDirty = true; dataUpdated = new Date().toISOString(); }
      schedule();
    }

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      chain = chain.then(() => new Promise((r) => setTimeout(r, 20))).then(() => { scheduled = false; return flush(); });
    }

    function setError(place, e) {
      const before = A.error();
      errors[place] = e ? { lugar: place, nombre: e.name || "", message: e.message || String(e) } : null;
      const now = A.error();
      if ((before === null) !== (now === null) || (before && now && before.lugar !== now.lugar) ) { if (A.onStatusChange) A.onStatusChange(now); }
    }

    async function flush() {
      flushing = true;
      try { await flushNow(); } finally { flushing = false; }
    }

    async function flushNow() {
      const keys = Array.from(dirtyKeys), data = dataDirty;
      dirtyKeys.clear(); dataDirty = false;
      const toFolder = keys.filter((k) => A.placeOf(idOf(k)) === "carpeta");
      const toBrowser = keys.filter((k) => A.placeOf(idOf(k)) !== "carpeta");
      if (toBrowser.length || data) {
        try {
          await writeTable(db, TABLE, toBrowser.map((k) => [k, mem.has(k) ? mem.get(k) : undefined]));
          if (data) await writeTable(db, META, [["datosActualizados", dataUpdated]]);
          setError("chrome", null);
        } catch (e) { for (const k of toBrowser) dirtyKeys.add(k); setError("chrome", e); }
      }
      if (toFolder.length || (data && folder)) {
        try {
          if (!folderReady) { const e = new Error(T("storage.permission_to_use_the_folder_is")); e.name = "NotAllowedError"; throw e; }
          for (const k of toFolder) await folder.write(k, mem.has(k) ? mem.get(k) : null);
          if (data) await folder.writeData(dataUpdated, sharedEntries());
          setError("carpeta", null);
        } catch (e) {
          for (const k of toFolder) if (!dirtyKeys.has(k)) dirtyKeys.add(k);
          if (data) dataDirty = true;
          setError("carpeta", e);
        }
      }
      // A game deleted for good (itself, its copy and its place in the trash) no longer has a place.
      let change = false;
      for (const k of toFolder) {
        const id = idOf(k);
        if (places[id] && keysOf(id).every((k2) => !mem.has(k2) && !dirtyKeys.has(k2))) { delete places[id]; change = true; }
      }
      if (change) try { await writeTable(db, META, [["lugares", Object.assign({}, places)]]); } catch (e) { /* it is retried with the next change */ }
    }

    function sharedEntries() {
      const o = {};
      for (const [k, v] of mem) if (isShared(k)) o[k] = v;
      return o;
    }

    // Reads the folder and adds it to what there is. If a game is in both places, the newest stays (the other one
    // is not touched). If the folder's shared data is newer (from another computer), that one is used and it returns true.
    async function connect() {
      const readData = await folder.readAll();
      const ids = new Set();
      for (const k of readData.keys.keys()) ids.add(idOf(k));
      const winners = new Set(), toDelete = [];
      for (const id of ids) {
        const ks = keysOf(id), kp = ks[0], fp = readData.keys.get(kp);
        const wasFolder = places[id] === "carpeta";
        let wins;
        if (wasFolder) wins = true;
        else if (fp != null) wins = !mem.has(kp) || dateOf(fp) > dateOf(mem.get(kp));
        else wins = ks.every((k) => !mem.has(k));   // only the copy or the trash: if there is nothing of that game in the browser
        if (!wins) continue;
        winners.add(id);
        places[id] = "carpeta";
        for (const [k, f] of ks.map((k) => [k, readData.keys.get(k)])) {
          if (f != null) { if (!wasFolder && mem.has(k)) toDelete.push(k); mem.set(k, f); }
          else if (!wasFolder && mem.has(k)) { await folder.write(k, mem.get(k)); toDelete.push(k); }   // the copy that was in the browser goes with its game
          else if (wasFolder) mem.delete(k);
        }
      }
      // Those listed in the folder that are no longer there (deleted or moved by hand): they are forgotten.
      for (const id of Object.keys(places)) if (!winners.has(id)) { delete places[id]; for (const k of keysOf(id)) mem.delete(k); }
      if (toDelete.length) await writeTable(db, TABLE, toDelete.map((k) => [k, undefined]));
      await writeTable(db, META, [["lugares", Object.assign({}, places)]]);
      folderReady = true;
      let changedAny = false;
      const d = readData.datos, hers = d ? String(d.actualizado || "") : "";
      if (d && hers > dataUpdated) {
        const pairs = [];
        for (const k of Object.keys(sharedEntries())) if (!(k in d.datos)) { mem.delete(k); pairs.push([k, undefined]); }
        for (const [k, v] of Object.entries(d.datos)) if (isShared(k) && typeof v === "string") { mem.set(k, v); pairs.push([k, v]); }
        dataUpdated = hers;
        await writeTable(db, TABLE, pairs);
        await writeTable(db, META, [["datosActualizados", dataUpdated]]);
        changedAny = true;
      } else if (!d || hers < dataUpdated || !dataUpdated) dataDirty = true;
      setError("carpeta", null);
      A.retry();
      return changedAny;
    }

    return A;
  }

  N.createStorage = createStorage;
  N.storage = createStorage();
  N.storage.cleanName = cleanName;
})(Narrador);
