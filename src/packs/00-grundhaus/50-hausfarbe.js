// Puppenstube – Grundhaus: Hausfarbe (plan/06 §3 Schritt 4, „Familie gründen“). Spur D.
// Teil des Ordner-Packs 'grundhaus'.
// S.ext.grundhaus = { hausfarbe: 1–5 } (fehlt bei 0 = rotes Dach wie gemalt; so bleiben alte Stände und die
// Prüfstand-Hashes gleich). Ein Render-Haken ganz unten (vor dem Himmel) setzt je Bild die Themenfarbe 'dach'
// (PS.Theme.set('grundhaus', …), der Kern färbt damit Ortsbild und Rückfall-Dach um, plan/04 §5.6) aus dem
// gezeichneten Zustand, solange das Zuhause zu sehen ist, sonst nimmt er sie zurück. So trägt jedes Spiel sein Dach,
// auch im Vorschaubild (snapshot zeichnet fremde Zustände) und nach jedem Wechsel, und Häuser anderer Orte bleiben rot.
// api: HAUSFARBEN (Dachfarben, [0] = null), FARBTON (Anzeige je Eintrag), hausfarbe(S), setzeHausfarbe(S, i).
(function (PS) {
  'use strict';
  const ID = 'grundhaus';
  // rot (gemalt), blau, grün, lila, sonnengelb, rosa: kräftig und freundlich, gut unterscheidbar (Spielkarten)
  const HAUSFARBEN = [null, '#4f8fd9', '#4fae5a', '#9a6ad6', '#eea23a', '#ea7fb0'];
  const FARBTON = [PS.C.roof].concat(HAUSFARBEN.slice(1));
  const ok = (n) => Number.isInteger(n) && n > 0 && n < HAUSFARBEN.length;

  function sanitize(d) {
    const n = d && typeof d === 'object' && !Array.isArray(d) ? d.hausfarbe : 0;
    return ok(n) ? { hausfarbe: n } : undefined;
  }
  /** Hausfarbe des Zustands (0 = gemalt) */
  function hausfarbe(S) {
    const d = S && S.ext && S.ext[ID];
    return d && ok(d.hausfarbe) ? d.hausfarbe : 0;
  }
  /** Hausfarbe setzen (0–5); wirkt ab dem nächsten Bild. @returns {boolean} */
  function setzeHausfarbe(S, i) {
    if (!S || !(i === 0 || ok(i))) return false;
    if (!S.ext || typeof S.ext !== 'object') S.ext = {};
    if (i) S.ext[ID] = { hausfarbe: i };
    else delete S.ext[ID];
    return true;
  }

  let jetzt = 0;
  function anwenden(i) {
    if (i === jetzt) return;
    jetzt = i;
    if (HAUSFARBEN[i]) PS.Theme.set(ID, { dach: HAUSFARBEN[i] });
    else PS.Theme.clear(ID);
  }

  PS.Packs.addTo(ID, {
    save: { sanitize },
    render: [{ id: 'grundhaus:hausfarbe', z: 0, draw(A, S, view) { anwenden(view.loc === PS.Loc.home ? hausfarbe(S) : 0); } }],
    api: { HAUSFARBEN, FARBTON, hausfarbe, setzeHausfarbe },
  });
})(globalThis.PS = globalThis.PS || {});
