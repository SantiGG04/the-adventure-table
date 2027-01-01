// Starts the interface and connects it with the rest: the events, in their order, and what the help (js/help.js) asks for.
// Each part of the screen has its own file; what they share is in js/app-state.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const $ = (s, r) => (r || document).querySelector(s);
  const App = N.app;
  const { readPreferences, savePreferences } = N.appPreferences;
  const { connectSearch } = N.journalSearch;
  const { openDialog, closeDialog, sidePanelView, showSidePanel, setPanelWidth, sidePanelBack, connectDividers } = N.sidePanel;
  const { tablesDialog } = N.tablesView;
  const { mapDialog } = N.mapView;
  const { generateMapDialog } = N.mapGeneration;
  const { dungeonDialog } = N.dungeonView;
  const { connectionsDialog } = N.connectionsView;
  const { launchAction } = N.rolling;
  const { connectAutocomplete } = N.autocomplete;
  const { newGame, useGame, copyDuringIfDue, saveNotice } = N.gameSession;
  const { gamesDialog, askFolderPermission } = N.gamesView;
  const { connectPreferences, helpDialog, packsDialog, optionsDialog } = N.optionsView;
  const { connectTyping } = N.typingEvents;
  const { connectDrawings } = N.drawingEvents;
  const { connectClicks } = N.clickEvents;
  const { connectForms } = N.formEvents;

  // ---------- Startup ----------

  async function start() {
    N.language.apply(document);
    // First, where everything is: the browser's database (and the folder, if one was chosen).
    await N.storage.start();
    N.storage.onStatusChange = () => saveNotice();
    window.addEventListener("beforeunload", (ev) => { if (N.storage.hasPending()) { ev.preventDefault(); ev.returnValue = ""; } });
    if (N.storage.folder() && !N.storage.folder().lista && N.storage.lastInFolder()) await askFolderPermission();
    App.prefs = readPreferences();
    await N.packs.loadAll(["paquetes/indice.js"]);
    const last = N.Game.lastId();
    let p = last ? N.Game.open(last) : null;
    // If the last one is not there (for example, in a folder without permission), the most recent of those there are.
    if (!p) { const another = N.Game.listSaved()[0]; if (another) p = N.Game.open(another.id); }
    useGame(p || newGame(T("app.my_game")));
    setInterval(copyDuringIfDue, 60 * 1000);
    connectEvents();
    N.help.onStart();
  }

  // ---------- Events ----------

  function connectEvents() {
    connectSearch();
    connectAutocomplete();
    connectDividers();
    connectPreferences();
    setPanelWidth();
    const entry = $("#entry-text");

    connectTyping();

    connectDrawings();

    connectClicks();

    connectForms();

    $("#file").addEventListener("change", async (ev) => {
      const file = ev.target.files[0];
      if (!file || !App.onFileChosen) return;
      try { App.onFileChosen(await file.text()); }
      catch (e) { alert(T("app.could_not_import", { message: e.message })); }
    });

    N.help.start();   // at the end: its clicks are processed after those of the app
    entry.focus();
  }

  // What the help (js/help.js) needs from the app.
  App.openDialog = openDialog;
  App.closeDialog = closeDialog;
  App.savePreferences = savePreferences;
  // Opens a view by name: mapa:<list>, generar-mapa:<list>, tablas, paquetes, opciones, ayuda, guias, partidas, mazmorra, conexiones or cerrar.
  App.openView = function (what) {
    const [type, ...r] = String(what).split(":");
    const id = r.join(":");
    switch (type) {
      case "mapa": mapDialog(id); break;
      case "generar-mapa": generateMapDialog(id); break;
      case "tablas": tablesDialog(); break;
      case "paquetes": packsDialog(); break;
      case "opciones": optionsDialog(); break;
      case "ayuda": helpDialog(); break;
      case "guias": N.help.dialog(); break;
      case "partidas": gamesDialog(); break;
      case "mazmorra": dungeonDialog({}); break;
      case "conexiones": connectionsDialog({}); break;
      case "cerrar": {
        // Closes the open window and, if a map or a plan was left next to the journal (a tutorial opens them), goes back to what was there before.
        closeDialog();
        const v = sidePanelView();
        if (v && /^(mapa|mazmorra):/.test(v.clave)) { if (App.side.stack.length > 1) sidePanelBack(true); else { showSidePanel(false); App.side.stack.length = 0; } }
        break;
      }
      default: break;
    }
  };
  App.sidePanelOpen = () => !!sidePanelView();

  // For the «[[tirar:procedimiento|Text]]» buttons of the guides and notes (js/help.js).
  App.launchProcedure = (procedure, text) => launchAction({ texto: text || procedure, procedimiento: procedure });
  N.app = App;
  document.addEventListener("DOMContentLoaded", start);
})(Narrador);
