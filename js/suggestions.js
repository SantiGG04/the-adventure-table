// Accepting or discarding what a roll suggests writing down.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const App = N.app;
  const { visibleName, readFields } = N.sheetFields;
  const { linkIfInDungeon } = N.placePlans;
  const { featureTerrain } = N.mapGeneration;
  const { renderJournal } = N.journalView;
  const { moveSuggestions, runSteps } = N.rolling;

  // ---------- Suggestions to write down ----------

  // `button`: the button the form was sent with (for the extra buttons of a note suggestion).
  async function acceptSuggestion(form, button) {
    const e = App.game.journalEntry(form.dataset.entry);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    if (s.tipo === "nombre") {
      const fresh = form.texto.value.trim();
      if (!fresh) { form.texto.focus(); return; }
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      if (el) { s.nombre = el.nombre; s.texto = fresh; App.game.edit(s.lista, el.id, { nombre: fresh }); App.game.mention(s.lista, fresh, el.id); }
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "marcar") {
      e.texto = s.texto;
      for (const m of s.marcas) App.game.mention(m.lista, m.nombre);
      s.estado = "anotada";
      // In a note or roll, a tracker just marked («!Thread») offers to move it with that message (if the roll did not already move it).
      if ((e.tipo === "nota" && !e.aviso) || e.tipo === "jugada") e.sugerencias = e.sugerencias.concat(moveSuggestions(e.texto, e.sugerencias, e.movio));
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "mover") {
      // Moves a bar of the tracker with its `al_mover` (like the − / + of the panel), with the text of the message (today's, in case
      // it was corrected; a roll, «question → answer») as `entrada.<nota_como>`: it does not ask «What happened?». It is done;
      // to move more, the panel or the sheet.
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      const ck = button && button.dataset.moveField, delta = button ? Number(button.dataset.delta) : 0;
      const cd = el && ck && ((App.content.estado.listas[s.lista] || {}).campos || {})[ck];
      const am = cd && cd.al_mover && App.content.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
      if (!am || !delta || App.busy) return;
      const name = N.barLabel(App.content, s.lista, el, ck) || cd.texto || ck;
      s.estado = "anotada";
      s.hecho = name + (delta > 0 ? " +1" : " −1");
      App.game.change();
      renderJournal();
      const entry = Object.assign({ texto: "" }, am.entrada || {}, { lista: s.lista, id: el.id, campo: ck, cuanto: delta });
      // (From the question of a roll the shortcuts written by the player are removed, e.g. the «+» of the likelihood.)
      const msg = e.tipo === "jugada" && e.texto ? Object.assign({}, e, { texto: N.interpreter.extractShortcuts(e.texto, App.content).texto.trim() }) : e;
      if (am.nota_como) entry[am.nota_como] = N.hints.entryText(App.game, msg);
      await runSteps(am.procedimiento, entry, { texto: "", interpretacion: visibleName(s.lista, el) + ": " + s.hecho });
      return;
    }
    if (s.tipo === "campos") {
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      if (el) App.game.edit(s.lista, el.id, { campos: Object.assign({}, el.campos, s.campos) });
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "nota-en") {
      const text = form.notas.value.trim();
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      const def = App.content.estado.listas[s.lista];
      // If the list has a log, the note goes there; otherwise, in a separate box of the sheet (with «↩ see in the journal»).
      const annotate = () => {
        if (!el || !text) return;
        if (def && def.registro && def.registro.texto) App.game.addLog(s.lista, s.id, { texto: text, origen: "nota", diario: form.dataset.entry });
        else App.game.annotateIn(s.lista, el.id, { texto: text, diario: form.dataset.entry });
      };
      // An extra button of the suggestion (e.g. «Write down and advance»): besides writing down, it runs its procedure on the item.
      // With `nota_como`, the text goes inside what the procedure writes down (a single note, e.g. that of the advance).
      const b = button && button.dataset.sugButton !== undefined && s.botones ? s.botones[Number(button.dataset.sugButton)] : null;
      const runs = b && el && !App.busy;
      const inside = runs && b.nota_como && text;
      if (!inside) annotate();
      s.texto = text;
      s.estado = "anotada";
      if (b) s.boton = b.texto;
      App.game.change();
      renderJournal();
      if (!runs) return;
      const howMany = () => { const x = App.game.list(s.lista).find((y) => y.id === s.id) || {}; return (x.anotaciones || []).length + (x.registro || []).length; };
      const before = howMany();
      const entry = Object.assign({ texto: "" }, b.entrada || {}, { lista: s.lista, id: el.id });
      if (inside) entry[b.nota_como] = text;
      await runSteps(b.procedimiento, entry, { texto: "", interpretacion: b.texto });
      // If the procedure wrote nothing down (e.g. the thread was already full), what was written is not lost: it is written down separately.
      if (inside && howMany() === before) { annotate(); App.game.change(); renderJournal(); }
      return;
    }
    if (s.tipo === "registro") {
      const text = form.texto.value.trim();
      if (!text) { form.texto.focus(); return; }
      App.game.addLog(s.lista, s.id, { texto: text, origen: form.origen ? form.origen.value : "", diario: form.dataset.entry });
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    const name = form.nombre.value.trim();
    if (!name) { form.nombre.focus(); return; }
    const fields = readFields(form, s.lista);
    const noteList = form.notas ? form.notas.value.trim() : (s.notas || "");
    const over = s.id ? App.game.list(s.lista).find((x) => x.id === s.id) : null;
    const prior = over || App.game.find(s.lista, name);
    if (over) {
      // Completes the item that already existed (e.g. the hex): new name, fields and notes; what is not touched is kept.
      const oldNote = String(over.notas || "");
      const freshOnes = Object.assign({}, over.campos, fields);
      for (const k of s.vaciar || []) if (!(k in fields)) freshOnes[k] = "";
      // A single terrain per hex: if the new feature is also a terrain (hills, swamp…), that one becomes the terrain.
      const defL = App.content.estado.listas[s.lista], gen = defL && defL.mapa && defL.mapa.generador, tr = featureTerrain(defL, freshOnes);
      if (gen && tr) freshOnes[gen.campo_terreno] = tr;
      // If the feature changed, the old notes talked about the earlier one: they are replaced by the new ones.
      const featureChange = gen && gen.campo_principal && String(over.campos[gen.campo_principal] || "") !== String(freshOnes[gen.campo_principal] || "");
      const baseNote = featureChange ? "" : oldNote;
      App.game.edit(s.lista, over.id, { nombre: name, campos: freshOnes, notas: noteList && !baseNote.includes(noteList) ? (baseNote ? baseNote + "\n" + noteList : noteList) : baseNote });
    }
    const before = App.game.last(s.lista);
    const fresh = !over && !prior ? App.game.add(s.lista, { nombre: name, notas: noteList, campos: fields, diario: form.dataset.entry }) : null;
    // If you are in a dungeon, the new place stays inside, in the room where you are.
    if (fresh) { const en = linkIfInDungeon(s.lista, fresh, before); if (en) s.enSala = en; }
    if (!over && prior && noteList && !N.Game.notesText(prior).includes(noteList)) App.game.annotateIn(s.lista, prior.id, { texto: noteList, diario: form.dataset.entry });
    s.notas = noteList;
    // A hex is mentioned by its name or, if another one has the same name (e.g. two «Lake»), by its code.
    App.game.mention(s.lista, over ? App.game.uniqueName(s.lista, App.game.list(s.lista).find((x) => x.id === over.id) || over) : name, (over || fresh || prior).id);
    s.nombre = name;
    s.campos = fields;
    s.estado = "anotada";
    App.game.change();
    renderJournal();
  }

  function discardSuggestion(form) {
    const e = App.game.journalEntry(form.dataset.entry);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    s.estado = "descartada";
    App.game.change();
    renderJournal();
  }

  N.suggestions = { acceptSuggestion, discardSuggestion };
})(Narrador);
