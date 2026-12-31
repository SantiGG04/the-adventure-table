// What is still undecided about a roll: the AI's proposal that the player has neither used nor discarded yet (`propuesta`), and
// what they wrote by hand in the «Interpretation» box without saving it (`borrador`). At most one of each per roll.
// It is not part of the game: it goes in this browser, under a key of its own for each game (`narrador.propuestas.<id of the
// game>` → { id of the roll: { propuesta?, borrador? } }), which storage.js never takes to the folder. So it is not in the game,
// nor in what is exported, nor in the copies, and neither the query to the AI nor the Hints read it.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  function createProposals() {
    // What was read or written so far. It rules over what is saved: if the browser does not let it be saved, it stays here.
    const games = new Map();
    const keyOf = (game) => N.storage.PROPOSALS + game;

    function ofGame(game) {
      if (!games.has(game)) {
        let saved = null;
        try { saved = JSON.parse(N.storage.read(keyOf(game))); } catch (e) { /* no storage, or damaged: it starts empty */ }
        games.set(game, new Map(Object.entries(saved && typeof saved === "object" ? saved : {})));
      }
      return games.get(game);
    }

    function write(game) {
      const rolls = ofGame(game);
      try {
        if (rolls.size) N.storage.write(keyOf(game), JSON.stringify(Object.fromEntries(rolls)));
        else N.storage.drop(keyOf(game));
      } catch (e) { /* no storage, or no room: it stays in memory */ }
    }

    const P = {
      onForget: null,   // (game, ids | null) → whoever is waiting for an answer for those rolls stops waiting

      of(game, id) {
        const x = ofGame(game).get(id) || {};
        return { propuesta: String(x.propuesta || ""), borrador: String(x.borrador || "") };
      },

      // `what`: "propuesta" or "borrador". An empty text removes it.
      save(game, id, what, text) {
        const now = P.of(game, id), rolls = ofGame(game);
        if (now[what] === text) return;
        now[what] = text;
        const left = Object.fromEntries(Object.entries(now).filter(([, t]) => t));
        if (Object.keys(left).length) rolls.set(id, left); else rolls.delete(id);
        write(game);
      },

      // Those rolls were deleted for good; without `ids`, the whole game.
      forget(game, ids) {
        const rolls = ofGame(game), gone = (ids || Array.from(rolls.keys())).filter((id) => rolls.delete(id));
        if (gone.length) write(game);
        if (P.onForget) P.onForget(game, ids || null);
      },
    };
    return P;
  }

  N.createProposals = createProposals;
  N.proposals = createProposals();
})(Narrador);
