// The folder of Obsidian notes (the vault) that each game can be connected to: asking for it, reading it and finding what is
// named in a roll. What a note says and which part of it goes is decided in js/notes.js.
//
// It only reads: the browser is asked for the «read» permission and nothing else, and nothing here writes, moves or deletes.
// What is saved is the folder and the excluded ones, in this browser (see `noteFolder` in js/storage.js). The text of the notes is
// not saved anywhere: while the page is open their names and words stay in memory, to search, and the text is read again when it is
// going to be used.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const READ = { mode: "read" };
  const AT_ONCE = 16;                 // files read at the same time
  const LARGEST = 1024 * 1024;        // a longer note is not read: it is treated as one that could not be
  const TIME_LIMIT = 20000;           // how long a request waits for the notes. The reading goes on for the next one
  const MOST_NOTES = 40;              // how many of the named ones are read: many more than those that fit, to tell which did not

  // Excluded folders are compared as Windows and macOS do: whatever the case.
  const folderKey = (path) => String(path).normalize("NFC").toLowerCase();
  // Is that path one of the excluded folders, or inside one?
  function isExcluded(path, excluded) {
    const p = folderKey(path) + "/";
    return excluded.some((x) => p.startsWith(folderKey(x) + "/"));
  }

  async function each(list, fn) {
    let next = 0;
    const worker = async () => { while (next < list.length) await fn(list[next++]); };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, list.length) }, worker));
  }

  // Why the notes were not used (`reason`), from the error of the browser.
  const reasonOf = (e) => ({ NotAllowedError: "permission", SecurityError: "permission", NotFoundError: "missing" }[e && e.name] || "error");
  const because = (reason) => Object.assign(new Error(reason), { reason });

  // `op`: for the tests, { timeLimit }.
  function createVault(op) {
    op = op || {};
    const V = { onProgress: null };   // onProgress(game): something of the reading of its folder changed
    const indexes = new Map();        // game → { id, dir, excluded, files: Map(path → { stamp, handle, entry }), running, next, … }
    let saving = Promise.resolve();   // the changes of a connection, one after another

    const saved = (game) => N.storage.noteFolder(game);
    async function permission(dir, ask) {
      if (typeof dir.queryPermission !== "function") return "granted";
      const now = await dir.queryPermission(READ);
      return now === "granted" || !ask ? now : dir.requestPermission(READ);
    }
    // Changes what is saved of a game. `change` receives a copy of what there is (or null). Returns whether the browser will remember it.
    function update(game, change) {
      const mine = saving.then(async () => {
        const now = await saved(game), after = change(now ? Object.assign({}, now) : null);
        return N.storage.saveNoteFolder(game, after);
      });
      saving = mine.catch(() => {});
      return mine;
    }

    // ---------- Reading ----------

    async function readNote(handle) {
      const f = await handle.getFile();
      if (f.size > LARGEST) throw because("error");
      return f.text();
    }

    // Goes over the folder: the list of what there is, and the text only of the notes that are new or changed (by their date and
    // size). The notes of the excluded folders are not opened.
    async function walk(ix, excluded) {
      const notes = [], folders = [];
      let unread = 0;
      async function enter(dir, path) {
        const inside = [];
        for await (const [name, handle] of dir.entries()) {
          if (name.startsWith(".")) continue;   // .obsidian, .trash…
          const p = path ? path + "/" + name : name;
          if (handle.kind === "directory") { folders.push(p); inside.push([handle, p]); }
          else if (/\.md$/i.test(name) && !isExcluded(p, excluded)) notes.push({ path: p, handle });
        }
        // A folder inside that cannot be opened does not stop the rest, unless the permission was lost.
        await Promise.all(inside.map(([d, p]) => enter(d, p).catch((e) => { if (reasonOf(e) === "permission") throw e; unread++; })));
      }
      await enter(ix.dir, "");
      const missing = excluded.filter((x) => !folders.some((f) => folderKey(f) === folderKey(x)));

      const files = new Map();
      ix.total = notes.length; ix.done = 0;
      await each(notes, async ({ path, handle }) => {
        try {
          const f = await handle.getFile(), stamp = f.size + ":" + f.lastModified, before = ix.files.get(path);
          if (before && before.stamp === stamp) files.set(path, { stamp, handle, entry: before.entry });
          else files.set(path, { stamp, handle, entry: N.notes.entry(path, await readNote(handle)) });
        } catch (e) {
          if (reasonOf(e) === "permission") throw e;
          if (reasonOf(e) !== "missing") unread++;   // it is not known whether it is secret: it is not used
        }
        if (++ix.done % 50 === 0 && V.onProgress) V.onProgress(ix.game);
      });
      let secret = 0;
      for (const { entry } of files.values()) if (entry.hidden) secret++;
      ix.files = files;
      ix.summary = { notes: files.size - secret, secret, unread, folders: folders.sort((a, b) => a.localeCompare(b)), missing };
      return { files, missing };
    }

    // The folder as it is now. Whoever asks while it is being read waits for one more round, which is shared: this way they also
    // see what was edited in the meantime.
    function refresh(game, con) {
      let ix = indexes.get(game);
      if (!ix || ix.id !== con.id) indexes.set(game, ix = { game, id: con.id, files: new Map(), running: null, next: null, total: 0, done: 0, summary: null });
      ix.dir = con.carpeta; ix.excluded = con.excluidas;
      if (ix.next) return ix.next;
      const start = () => {
        ix.next = null;
        ix.running = walk(ix, ix.excluded.slice()).finally(() => { ix.running = null; if (V.onProgress) V.onProgress(game); });
        return ix.running;
      };
      return ix.running ? (ix.next = ix.running.then(start, start)) : start();
    }

    // ---------- The connection ----------

    // Does this browser let a folder be chosen? (Chrome and Edge on a computer do; Firefox and Safari do not.)
    V.available = () => typeof window.showDirectoryPicker === "function";

    // null if the game has no folder; otherwise { name, excluded, permission: "granted" | "prompt" | "denied" }.
    V.status = async function (game) {
      const con = await saved(game);
      if (!con) return null;
      let p = "prompt";
      try { p = await permission(con.carpeta, false); } catch (e) { /* it has to be asked again */ }
      return { name: con.carpeta.name, excluded: con.excluidas, permission: p };
    };

    // Asks the player for a folder (or `dir`, in the tests). It is not enough to have chosen it: it has to be readable. If it is the
    // one there was, the excluded folders stay; if it is another one, only those that are also in it.
    // Returns whether the browser will remember it.
    V.connect = async function (game, dir) {
      dir = dir || await window.showDirectoryPicker({ id: "narrador-notas", mode: "read" });
      if ((await permission(dir, true)) !== "granted") throw because("permission");
      const before = await saved(game);
      let keep = before ? before.excluidas : [];
      if (keep.length && !(dir === before.carpeta || (dir.isSameEntry && await dir.isSameEntry(before.carpeta).catch(() => false)))) {
        const there = [];
        for (const x of keep) {
          try { let d = dir; for (const part of x.split("/")) d = await d.getDirectoryHandle(part); there.push(x); } catch (e) { /* not in this one */ }
        }
        keep = there;
      }
      indexes.delete(game);
      return update(game, () => ({ id: N.utils.newId(), carpeta: dir, excluidas: keep }));
    };

    // With a click of the player: the browser requires it. Returns whether the permission was given.
    V.reconnect = async function (game) {
      const con = await saved(game);
      return !!con && (await permission(con.carpeta, true)) === "granted";
    };

    V.disconnect = function (game) { indexes.delete(game); return update(game, () => null); };

    V.exclude = (game, path, on) => update(game, (con) => {
      if (con) con.excluidas = con.excluidas.filter((x) => folderKey(x) !== folderKey(path)).concat(on ? [path] : []);
      return con;
    });

    // Reads the folder ahead of time, if there is permission: this way the first request does not wait. Without errors: whoever asks
    // for something will find them.
    V.prepare = async function (game) {
      try {
        const con = await saved(game);
        if (con && (await permission(con.carpeta, false)) === "granted") await refresh(game, con);
      } catch (e) { /* see above */ }
    };

    // How the reading is going, and what was found: { reading, done, total, summary } (`summary`: null until it is read once).
    V.progress = function (game) {
      const ix = indexes.get(game);
      return ix ? { reading: !!ix.running, done: ix.done, total: ix.total, summary: ix.summary } : { reading: false, done: 0, total: 0, summary: null };
    };

    // ---------- Looking for notes ----------

    const nothing = (reason) => ({ text: "", used: [], left: [], more: 0, reason });

    async function look(game, sources, already, T) {
      const con = await saved(game);
      if (!con) return nothing("");
      if ((await permission(con.carpeta, false)) !== "granted") throw because("permission");
      const now = await refresh(game, con);
      // An excluded folder that is no longer where it was may have been moved or renamed: its notes could be anywhere.
      if (now.missing.length) throw because("excluded");
      const entries = Array.from(now.files.values()).map((x) => x.entry);
      const named = N.notes.search(entries, sources), mentions = N.notes.mentions(entries, named, sources);
      const chosen = named.slice(0, MOST_NOTES).concat(mentions.slice(0, N.notes.MENTIONS_TO_READ));
      const read = new Map(chosen.map((f) => [f.entry.path, null]));   // path → its text, or null if it cannot be used
      await each(Array.from(read.keys()), async (path) => {
        let raw = null;
        try { raw = await readNote(now.files.get(path).handle); } catch (e) { if (reasonOf(e) === "permission") throw e; }
        // The text is the one of this very moment: the tag may have just been added.
        read.set(path, raw === null || N.notes.isSecret(raw) ? null : raw);
      });
      const found = chosen.filter((f) => read.get(f.entry.path) !== null).map((f) => Object.assign({ raw: read.get(f.entry.path) }, f));
      const more = new Set(named.concat(mentions).map((f) => f.entry.path).filter((path) => !read.has(path))).size;
      // If meanwhile it was disconnected, changed for another folder or something else was excluded, what was found is no longer valid.
      const after = await saved(game);
      if (!after || after.id !== con.id || after.excluidas.join("\n") !== con.excluidas.join("\n")) throw because("changed");
      return Object.assign({ reason: "", more }, N.notes.block(found, sources, already, T, N.notes.sceneNames(entries, named, sources)));
    }

    // What the notes add to a request: { text, used: [{ path, title, text }], left: [{ path, title }], more, reason }. `left`: those
    // that were found and did not fit; `more`: how many others there are, which were not even read. It never fails: if the notes
    // could not be used, `text` is empty and `reason` says why ("permission", "missing", "excluded", "reading", "changed", "error");
    // without a connected folder, or if nothing was named, it is "". `sources`, `already` and `T`: see N.notes.block.
    V.find = async function (game, sources, already, T) {
      let timer;
      const late = new Promise((ok, fail) => { timer = setTimeout(() => fail(because("reading")), op.timeLimit || TIME_LIMIT); });
      try { return await Promise.race([look(game, sources, already, T), late]); }
      catch (e) { return nothing((e && e.reason) || reasonOf(e)); }
      finally { clearTimeout(timer); }
    };

    return V;
  }

  N.createVault = createVault;
  N.vault = createVault();
})(Narrador);
