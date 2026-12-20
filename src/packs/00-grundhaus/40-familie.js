// Puppenstube – Grundhaus: die Startfamilie Mama, Papa und Kind (02 §4.10). Spur A, Stand A5.
// Teil des Ordner-Packs 'grundhaus' (PS.Packs.addTo). Die ids bleiben 'mama', 'papa', 'kind' (Spielstände, Tests).
//
// api.startFamily(S, v): PS.Sim.newState ruft das bei jedem neuen Zustand auf, auch beim Laden (v: Variante, s. VARIANTEN)
// (newState({ load: true }): der Spielstand legt seine Werte über die ids auf diese Figuren). Danach sendet der
// Kern bei einem neuen Spiel charSpawned { reason: 'start' } je Figur, dann newGame, loaded und stateNew.
// Andere Packs ändern die Startfamilie nur über diese Ereignisse bzw. ihren newGame (z. B. Familien-Editor).
// Beim Laden gilt look.geschlecht aus dem Spielstand (50-save.js; alte Stände: Mama w, Papa m, Kind offen).
// api.FAMILIE: die Daten (nur lesen).
// Nutzt: PS.Sim.initChar (Laufzeitfelder, Bedürfnisse mit Startwerten; Zufall in fester Reihenfolge).
(function (PS) {
  'use strict';

  // Aussehen (03 §2.4/§2.5): look.outfit ist ein Index in PS.Sim.outfits(); voice.pitch in Hz;
  // look.geschlecht 'w' | 'm' (plan/08 §1: Mama w, Papa m, Kind w), auch in jeder Variante
  const FAMILIE = [
    { id: 'mama', stage: 'erwachsen', look: { skin: '#f6d0b1', hair: '#8a4b2a', hairStyle: 'long', outfit: 0, geschlecht: 'w' }, pitch: 235, level: 0, x: 90 },
    { id: 'papa', stage: 'erwachsen', look: { skin: '#e2a982', hair: '#3b2a2a', hairStyle: 'short', outfit: 5, beard: true, geschlecht: 'm' }, pitch: 150, level: 0, x: 220 },
    { id: 'kind', stage: 'kind', look: { skin: '#f6d0b1', hair: '#f2c14e', hairStyle: 'pigtails', outfit: 4, geschlecht: 'w' }, pitch: 330, level: 1, x: 240 },
  ];

  // Weitere Startfamilien (plan/05, hd-3): Jedes weitere Spiel beginnt mit einer anderen Familie (Haut, Haare, Frisur,
  // Kleider), damit das Kind seine Spiele auf den Karten der Spielauswahl ohne Lesen auseinanderhält. Je Variante
  // [mama, papa, kind]; Farben aus den Listen des Familienbuchs (03 §2.3/§2.4), Kleider Alltagskleider des Kerns,
  // Bärte als Stil (PS.Art.BEARDS; Eltern 19.12.2026: nicht nur Vollbart).
  const VARIANTEN = [
    [{ skin: '#9c6440', hair: '#2e2326', hairStyle: 'long', outfit: 3 }, { skin: '#c68a5c', hair: '#2e2326', hairStyle: 'short', outfit: 1, beard: false },
      { skin: '#c68a5c', hair: '#2e2326', hairStyle: 'pigtails', outfit: 2 }],
    [{ skin: '#fbe3cf', hair: '#c8642e', hairStyle: 'long', outfit: 8 }, { skin: '#fbe3cf', hair: '#c8642e', hairStyle: 'short', outfit: 7, beard: 'kurz' },
      { skin: '#fbe3cf', hair: '#c8642e', hairStyle: 'short', outfit: 1 }],
    [{ skin: '#e2a982', hair: '#3b2a2a', hairStyle: 'pigtails', outfit: 5 }, { skin: '#f6d0b1', hair: '#f2c14e', hairStyle: 'short', outfit: 6, beard: false },
      { skin: '#f6d0b1', hair: '#f2c14e', hairStyle: 'short', outfit: 8 }],
    [{ skin: '#c68a5c', hair: '#f49ac1', hairStyle: 'short', outfit: 4 }, { skin: '#9c6440', hair: '#3b2a2a', hairStyle: 'short', outfit: 0, beard: 'schnurr' },
      { skin: '#9c6440', hair: '#a27ad8', hairStyle: 'pigtails', outfit: 7 }],
    [{ skin: '#f6d0b1', hair: '#f7e3a1', hairStyle: 'long', outfit: 1 }, { skin: '#f6d0b1', hair: '#b8b2bf', hairStyle: 'long', outfit: 2, beard: 'kinn' },
      { skin: '#e2a982', hair: '#8a4b2a', hairStyle: 'short', outfit: 3 }],
  ];

  /**
   * Startfamilie in S.chars eintragen (ohne Ereignisse; Laufzeitfelder über PS.Sim.initChar).
   * @param {number} [v]  Variante 1–5 (VARIANTEN, PS.Spiele für weitere Spiele); 0 oder ohne: die bekannte Familie
   * @returns {object[]} die neuen Figuren
   */
  function startFamily(S, v) {
    const out = [], V = VARIANTEN[((v | 0) - 1) % VARIANTEN.length] || null;
    for (let i = 0; i < FAMILIE.length; i++) {
      const f = FAMILIE[i];
      const c = { id: f.id, stage: f.stage, look: Object.assign(JSON.parse(JSON.stringify(f.look)), V && V[i]), voice: { pitch: f.pitch },
        level: f.level, x: f.x, dir: 1, needs: {}, home: PS.Loc.home || 'zuhause', ext: {} };
      PS.Sim.initChar(S, c);
      S.chars.push(c);
      out.push(c);
    }
    return out;
  }

  PS.Packs.addTo('grundhaus', { api: { startFamily, FAMILIE, VARIANTEN } });
})(globalThis.PS = globalThis.PS || {});
