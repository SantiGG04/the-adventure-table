// What the files of the interface share: a single object, `N.app`, with everything that is kept while the app is open.
// What belongs to a game is not here but in the game itself (js/game.js).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  N.app = {
    content: null,
    game: null,
    engine: null,
    interp: null,       // interpretation waiting to be confirmed (only in the mode with confirmation)
    busy: false,     // there is a procedure running
    question: null,     // { resolve } if a procedure waits for an answer
    prefs: null,
    menuOpen: null,  // key of the open shortcuts menu (f:<pack> or g:<group>)
    moving: null,     // index of the shortcut whose group is being changed
    side: { stack: [], refreshing: false },   // what was opened next to the journal, the last one at the end

    // These start without a value and each one is filled by the file that uses it.
    // The roll in progress:
    running: undefined,            // its data, for «Other…» of the open question
    sentText: undefined,           // what was written: if a question is canceled, it goes back to the box
    learnedInQuestion: undefined,  // the correction learned from the answer to a question
    mapMark: undefined,            // what the map draws while it grows, which is not of this roll
    noScene: undefined,            // the «>» note written without an open scene, until it is decided what to do with it
    askCtx: undefined,             // { end } while a context note is being asked for
    // The journal:
    noteEditor: undefined,         // { id, modo } of the note form that is open
    buttonTexts: undefined,        // what was written in the text box of each group of buttons
    aiSend: undefined,             // entry with «See what is sent» open
    notes: undefined,              // what was last known of the folder of Obsidian notes (see js/ai-view.js)
    lastView: undefined,           // the last entry that was drawn
    lastWatcher: undefined,        // the observer of its size
    locateLast: undefined,         // it has to be placed again when its boxes take their height
    // The panel and the shortcuts:
    search: undefined,             // what is searched for in the panel
    panelMatches: undefined,       // how many things match it
    sections: undefined,           // title and content of each section, to open it at the side
    colorsPanel: undefined,        // color of each pack
    menuFilters: undefined,        // what is written in the filter of each menu
    menuSearch: undefined,         // { abierto, q } of the search in all the menus
    whatItDoesOpen: undefined,     // «What each one does», open on the sheets
    // The windows: what is chosen and how each one is being seen
    ctx: undefined,                // Context
    cx: undefined,                 // Connections
    dg: undefined,                 // Dungeon
    st: undefined,                 // Settlement
    settlementHistory: undefined,  // earlier plans of each settlement, for «Undo»
    dgDragged: undefined,          // something of a plan was just dragged: the click that follows does not count
    panDragged: undefined,         // the same, with the background
    // Files and copies:
    onFileChosen: null,            // what to do with the file the player chooses
    autoCopy: undefined,           // { id, desde, actualizada }: when to make the next automatic copy

    // js/app.js adds what the help needs: openDialog, closeDialog, savePreferences, openView, sidePanelOpen and launchProcedure.
  };
})(Narrador);
