// Pack „Ausflug“, Datei 4 von 4: Klänge und Umgebung (03 §4: erzeugt, kurz, weich, Spitzen unter den
// Grenzen aus §4.2; Rechteckwellen gibt es hier keine). Signatur: fn(A, ctx, dest, t, pitch, volume) → Endzeit,
// A = PS.audio.synth (T Ton, N gefiltertes Rauschen, VO Vokal).
(function (PS) {
  'use strict';
  const ID = 'ausflug';

  const sounds = {
    // Schlitten saust: Rauschen, dessen Filter hinauf- und wieder hinunterwandert
    'ausflug:sled_whoosh'(A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 500 * p], [0.5, 2200 * p], [1.1, 700 * p]], q: 1.2, a: 0.15, h: 0.45, r: 0.5, v: 0.42 * v });
    },
    // Schnee festklopfen: zwei dumpfe Patscher
    'ausflug:snow_pat'(A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', f: 700 * p, q: 0.8, a: 0.004, r: 0.07, v: 0.5 * v });
      return A.N(c, d, t + 0.11, { ft: 'lowpass', f: 620 * p, q: 0.8, a: 0.004, r: 0.07, v: 0.42 * v });
    },
    // Schnee knirscht
    'ausflug:snow_crunch'(A, c, d, t, p, v) {
      A.N(c, d, t, { f: 1600 * p, q: 1.4, a: 0.003, h: 0.02, r: 0.09, v: 0.42 * v });
      return A.N(c, d, t + 0.09, { f: 1300 * p, q: 1.4, a: 0.003, h: 0.02, r: 0.1, v: 0.36 * v });
    },
    // Rutschen übers Eis: weicher, gleitender Ton
    'ausflug:ice_slide'(A, c, d, t, p, v) {
      return A.T(c, d, t, { w: 'triangle', fc: [[0, 520 * p], [0.6, 780 * p]], a: 0.05, h: 0.25, r: 0.4, v: 0.1 * v, lp: 2000 });
    },
    // Eis klingt wie ein kleines Glöckchen
    'ausflug:ice_ting'(A, c, d, t, p, v) {
      A.T(c, d, t, { f: 2093 * p, a: 0.002, r: 0.35, v: 0.1 * v });
      return A.T(c, d, t + 0.01, { f: 2637 * p, a: 0.002, r: 0.22, v: 0.04 * v });
    },
    // Drachen flattert im Wind: drei Stoffschläge
    'ausflug:kite_flap'(A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 3; i++) end = Math.max(end, A.N(c, d, t + i * 0.075, { f: 900 * p, q: 0.9, a: 0.004, r: 0.05, v: 0.34 * v }));
      return end;
    },
    // in den Laubhaufen springen: Rascheln
    'ausflug:leaves_jump'(A, c, d, t, p, v) {
      return A.N(c, d, t, { fc: [[0, 2600 * p], [0.35, 1400 * p]], q: 0.7, a: 0.02, h: 0.12, r: 0.25, v: 0.4 * v });
    },
    // Angelrolle: vier leise Klicks
    'ausflug:fish_reel'(A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 4; i++) end = Math.max(end, A.N(c, d, t + i * 0.06, { f: 2800 * p, q: 3, a: 0.002, r: 0.02, v: 0.3 * v }));
      return end;
    },
    // Fisch gefangen: helles Arpeggio (C-Dur-Pentatonik)
    'ausflug:fish_happy'(A, c, d, t, p, v) {
      const f = [784, 1047, 1175, 1568];
      let end = t;
      for (let i = 0; i < f.length; i++) end = Math.max(end, A.T(c, d, t + 0.25 + i * 0.08, { f: f[i] * p, a: 0.004, h: 0.02, r: 0.22, v: 0.16 * v }));
      return end;
    },
    // Fisch platscht zurück ins Wasser
    'ausflug:fish_splash'(A, c, d, t, p, v) {
      A.N(c, d, t, { ft: 'lowpass', fc: [[0, 1800 * p], [0.3, 400 * p]], q: 0.8, a: 0.005, h: 0.05, r: 0.3, v: 0.5 * v });
      return A.T(c, d, t + 0.02, { f: 420 * p, f2: 200 * p, gl: 0.08, a: 0.003, r: 0.1, v: 0.15 * v });
    },
    // Plopp im Teich
    'ausflug:pond_plop'(A, c, d, t, p, v) {
      A.T(c, d, t, { f: 620 * p, f2: 240 * p, gl: 0.07, a: 0.003, r: 0.09, v: 0.22 * v });
      return A.N(c, d, t, { f: 1200 * p, q: 1, a: 0.003, r: 0.08, v: 0.15 * v });
    },
    // Ente: zwei weiche Quaker
    'ausflug:duck_quack'(A, c, d, t, p, v) {
      A.VO(c, d, t, { fc: [[0, 300 * p], [0.12, 250 * p]], F: [[0, 900, 1500], [0.14, 650, 1100]], q: 4, a: 0.01, h: 0.05, r: 0.08, v: 0.13 * v, lp: 2200 });
      return A.VO(c, d, t + 0.2, { fc: [[0, 280 * p], [0.1, 235 * p]], F: [[0, 850, 1400], [0.12, 620, 1050]], q: 4, a: 0.01, h: 0.04, r: 0.08, v: 0.1 * v, lp: 2200 });
    },
    // Frosch: zwei schnurrende Quaktöne
    'ausflug:frog_ribbit'(A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 190 * p, trem: [28, 0.8], a: 0.01, h: 0.08, r: 0.06, v: 0.2 * v, lp: 1200 });
      return A.T(c, d, t + 0.22, { w: 'triangle', f: 175 * p, trem: [28, 0.8], a: 0.01, h: 0.07, r: 0.06, v: 0.17 * v, lp: 1200 });
    },
    // Jubel unten am Hang: „Juhuu!“ als steigender Vokal
    'ausflug:cheer'(A, c, d, t, p, v) {
      return A.VO(c, d, t, { fc: [[0, 330 * p], [0.25, 520 * p], [0.45, 480 * p]], F: [[0, 600, 1700], [0.3, 750, 1900]], q: 5, a: 0.02, h: 0.2, r: 0.25, v: 0.16 * v });
    },
    // Eichhörnchen: drei winzige Zwitscherer
    'ausflug:squirrel_chirp'(A, c, d, t, p, v) {
      let end = t;
      for (let i = 0; i < 3; i++) end = Math.max(end, A.T(c, d, t + i * 0.09, { f: 2400 * p, f2: 2900 * p, gl: 0.03, a: 0.002, r: 0.04, v: 0.08 * v }));
      return end;
    },
    // Blumen, Schmetterlinge, fertiger Schneemann: zwei weiche Glockentöne
    'ausflug:flower_chime'(A, c, d, t, p, v) {
      A.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.45, v: 0.12 * v });
      return A.T(c, d, t + 0.12, { f: 2093 * p, a: 0.003, r: 0.4, v: 0.09 * v });
    },
    // etwas rollt den Hang hinunter: leises Rumpeln
    'ausflug:ball_roll'(A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'lowpass', f: 500 * p, q: 0.7, trem: [12, 0.5], a: 0.05, h: 0.6, r: 0.3, v: 0.3 * v });
    },
  };

  PS.Packs.addTo(ID, {
    sounds,
    ambients: { 'ausflug:wiese': { day: [['bird', 3], ['ausflug:frog_ribbit', 1]], night: [['cricket', 2], ['ausflug:frog_ribbit', 1]], gap: [4, 12] } },
  });
})(globalThis.PS = globalThis.PS || {});
