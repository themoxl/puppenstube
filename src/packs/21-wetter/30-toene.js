// Pack „wetter“ – Klänge und Loops (03 §4): erzeugt, kurz, weich. Spitzen: Loops ≤ 0,15, sonst ≤ 0,30.
// Je Klang eine Liste [Helfer, Versatz s, Werte]; f/f2 wachsen mit pitch, v mit volume.
(function (PS) {
  'use strict';
  const ID = 'wetter';
  const TAB = {
    puddle_splash: [['N', 0, { ft: 'bandpass', f: 1200, q: 0.9, a: 0.004, r: 0.2, v: 0.55 }],
      ['N', 0.05, { ft: 'bandpass', f: 2200, q: 1.2, a: 0.003, r: 0.12, v: 0.3 }], ['T', 0.01, { f: 420, f2: 220, gl: 0.08, a: 0.003, r: 0.1, v: 0.12 }]],
    snow_step: [['N', 0, { ft: 'bandpass', f: 900, q: 0.6, a: 0.003, h: 0.02, r: 0.09, v: 0.35 }],
      ['N', 0.06, { ft: 'bandpass', f: 1300, q: 0.7, a: 0.003, h: 0.01, r: 0.08, v: 0.25 }]],
    icicle_ting: [['T', 0, { f: 1568, a: 0.003, r: 0.35, v: 0.1 }], ['T', 0.04, { f: 2349, a: 0.003, r: 0.25, v: 0.05 }]],
    rainbow_chime: [523, 659, 784, 880, 1047].map((f, i) => ['T', i * 0.09, { f, a: 0.005, r: 0.35, v: 0.06 }]),
    house_click: [['N', 0, { ft: 'bandpass', f: 1800, q: 3, a: 0.002, r: 0.04, v: 0.45 }],
      ['T', 0.06, { w: 'triangle', f: 660, a: 0.004, r: 0.1, v: 0.12 }], ['T', 0.16, { w: 'triangle', f: 880, a: 0.004, r: 0.14, v: 0.12 }]],
    cloud_puff: [['N', 0, { ft: 'lowpass', f: 700, a: 0.05, h: 0.05, r: 0.3, v: 0.35 }]],
    sun_shine: [['T', 0, { f: 784, f2: 1047, gl: 0.2, a: 0.02, r: 0.3, v: 0.09 }], ['T', 0.12, { f: 1319, a: 0.01, r: 0.3, v: 0.06 }]],
    kite_flutter: [['N', 0, { ft: 'bandpass', f: 600, q: 1.5, a: 0.02, h: 0.1, r: 0.15, v: 0.3, trem: [18, 0.6] }]],
    sled_whoosh: [['N', 0, { ft: 'bandpass', f: 500, f2: 1400, gl: 0.5, q: 0.8, a: 0.08, h: 0.2, r: 0.3, v: 0.3 }]],
    page_flip: [['N', 0, { ft: 'highpass', f: 2500, a: 0.005, r: 0.08, v: 0.18 }], ['N', 0.07, { ft: 'highpass', f: 2000, a: 0.005, r: 0.1, v: 0.14 }]],
    umbrella_pop: [['N', 0, { ft: 'bandpass', f: 1500, q: 1, a: 0.003, r: 0.05, v: 0.2 }],
      ['T', 0, { w: 'triangle', f: 300, f2: 600, gl: 0.05, a: 0.003, r: 0.08, v: 0.16 }]],
  };
  function klang(list) {
    return function (A, c, d, t, p, v) {
      let end = t;
      for (const [fn, dt, o] of list) {
        const x = Object.assign({}, o, { f: o.f * p, v: o.v * v });
        if (o.f2) x.f2 = o.f2 * p;
        end = Math.max(end, A[fn](c, d, t + dt, x));
      }
      return end;
    };
  }
  const sounds = {};
  for (const n of Object.keys(TAB)) sounds[ID + ':' + n] = klang(TAB[n]);

  // Loops: leises Rauschen (Wind mit langsam wanderndem Filter), 0,6 s ein- und 0,4 s ausblenden
  function rauschen(A, c, d, f1, f2, vol, wind) {
    const src = c.createBufferSource(), hp = A.filt(c, 'highpass', f1, 0.5), lp = A.filt(c, wind ? 'bandpass' : 'lowpass', f2, 0.6);
    const g = c.createGain(), t = c.currentTime, nodes = [src, hp, lp, g];
    src.buffer = A.noiseBuf(c);
    src.loop = true;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.6);
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(d);
    if (wind) {
      const o = c.createOscillator(), og = c.createGain();
      o.frequency.value = 0.15; og.gain.value = 180;
      o.connect(og); og.connect(lp.frequency); o.start(t);
      nodes.push(o, og);
    }
    src.start(t);
    return function stop() {
      const n = c.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n);
      g.gain.linearRampToValueAtTime(0.0001, n + 0.4);
      for (const x of nodes) if (x.stop) x.stop(n + 0.45);
      src.onended = function () { for (const x of nodes) { try { x.disconnect(); } catch (e) { /* schon getrennt */ } } };
    };
  }
  const loops = {
    [ID + ':rain_soft']: { start(A, c, d) { return rauschen(A, c, d, 300, 1400, 0.06, false); } },
    [ID + ':wind_soft']: { start(A, c, d) { return rauschen(A, c, d, 120, 520, 0.05, true); } },
  };

  PS.Packs.addTo(ID, { sounds, loops });
})(globalThis.PS = globalThis.PS || {});
