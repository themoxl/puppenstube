// Pack charakter, Teil 3: Klänge (03 §4). Alle weich, kurz, Spitze ≤ 0,20 (Höhepunkt) bzw. ≤ 0,25 (Matte).
// Signatur (02 §4.15): fn(A, ctx, dest, t, pitch, volume) → Endzeit; A = PS.audio.synth { T, N, VO, … }.
// C-Dur-Pentatonik wie das Radio. Kein Fehlerton, kein Knall.
(function (PS) {
  'use strict';
  const ID = 'charakter';

  PS.Packs.addTo(ID, {
    sounds: {
      // neuer Können-Stern: 3 Töne steigend (G, A, C) mit hellem Oberton
      [ID + ':skill_star'](A, c, d, t, p, v) {
        const fs = [784, 880, 1047];
        let end = t;
        for (let i = 0; i < 3; i++) {
          const s = t + i * 0.09;
          A.T(c, d, s, { f: fs[i] * 2 * p, a: 0.004, r: 0.12, v: 0.03 * v });
          end = A.T(c, d, s, { w: 'triangle', f: fs[i] * p, a: 0.005, h: 0.03, r: i === 2 ? 0.4 : 0.12, v: 0.15 * v });
        }
        return end;
      },
      // Wunsch erfüllt: kleine Harfe abwärts-aufwärts und ein weicher Glockenton
      [ID + ':wish_done'](A, c, d, t, p, v) {
        const fs = [1047, 1175, 1319, 1568, 1760];
        let end = t;
        for (let i = 0; i < fs.length; i++) end = A.T(c, d, t + i * 0.055, { f: fs[i] * p, a: 0.003, r: 0.22, v: 0.09 * v, vib: [10, 6] });
        end = Math.max(end, A.T(c, d, t + 0.32, { w: 'triangle', f: 2093 * p, a: 0.004, h: 0.02, r: 0.5, v: 0.08 * v }));
        return end;
      },
      // Wunschblase erscheint: leises Blubb
      [ID + ':wish_pop'](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'bandpass', f: 1200 * p, q: 1.2, a: 0.003, r: 0.04, v: 0.15 * v });
        return A.T(c, d, t, { f: 520 * p, f2: 880 * p, gl: 0.06, a: 0.003, r: 0.09, v: 0.16 * v });
      },
      // Sternenglas: zwei helle Funkeltöne
      [ID + ':jar_twinkle'](A, c, d, t, p, v) {
        A.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.2, v: 0.08 * v, vib: [12, 8] });
        return A.T(c, d, t + 0.08, { f: 2093 * p, a: 0.003, r: 0.28, v: 0.07 * v, vib: [12, 8] });
      },
      // Turnmatte: weiches Plumpsen
      [ID + ':mat_bounce'](A, c, d, t, p, v) {
        A.N(c, d, t, { ft: 'lowpass', f: 420 * p, a: 0.004, r: 0.09, v: 0.35 * v });
        return A.T(c, d, t, { f: 170 * p, f2: 110 * p, gl: 0.08, a: 0.004, r: 0.1, v: 0.18 * v });
      },
    },
  });
})(globalThis.PS = globalThis.PS || {});
