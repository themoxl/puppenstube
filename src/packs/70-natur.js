// Pack „natur“ – Vogelstimmen und Naturklänge (Untermalung, 02 §4.15, 03 §4).
//
// Tut: Wo ein Ort keine eigene Untermalung hat (L.ambient leer: zuhause, die Anbau-Räume, nachbarn), spielt statt
//      des Kern-Standards (ein einzelner 'bird' am Tag, 'cricket' nachts) eine ruhige Klanglandschaft:
//      Morgenchor (viele Vögel durcheinander), ruhiger Mittag, Abendamsel, Sommernacht mit Grillen, stiller Winter.
//      Jahreszeit aus PS.Cal, Wetter aus PS.Env (ohne Pack wetter immer klar), Uhrzeit aus PS.Cal.time.
// Stimmen (alles erzeugt, keine Aufnahmen; jede Strophe anders): Amsel (flötende Motive aus dem Repertoire eines
//      Vogels), Kohlmeise („zi-zi-bä“), Buchfink (fallender Triller mit Schnörkel), Spatz („tschilp“), Rotkehlchen
//      (perlend, leise), Ringeltaube (weiches Gurren), Kuckuck (nur Frühling, fern), Waldkauz (selten, leise
//      „hu-huu“), Grillen (Sommer- und frühe Herbstnächte), Bienen (Sommergarten), Wind im Laub, Tropfen bei Regen.
//      Je Art zwei Vögel mit eigenem Grundton, damit es nach Nachbarn klingt und nie nach Schleife.
// Wie: Der Kern-Filter 'ambient' (boot/main.js) fragt nach der Untermalung des angezeigten Ortes. Orte mit eigener
//      (stadt, wald, strand, kita, bauernhof, ausflug …) behalten sie unverändert: nie doppelt. Sonst kommt
//      natur:garten (zuhause), natur:draussen oder natur:drinnen. Deren einziger Klang ist eine Szene
//      (natur:scene_*), die der Kern alle 1,2–2,6 s aufruft; sie plant nach Lage 0–5 Stimmen (plan(), testbar).
// Lautstärke: Hintergrund unter den Geräuschen, Spitze im Spiel ≈ 0,02–0,05 (Radio 0,15). Im Haus leiser und
//      gedämpft („durchs Fenster“), im Garten je nach Kamera mehr Garten, draußen am vollsten. Ton aus gilt (Kern).
// Elternschalter „Vogelstimmen und Natur“ (an): aus = an diesen Orten Stille (Orte mit eigener Untermalung bleiben).
// Kern-Wunsch: Filter 'ambient' (plan/core-requests/natur-ambient-filter.md). Ohne ihn bleibt der alte Standard.
(function (PS) {
  'use strict';
  const ID = 'natur';
  const N = (k) => ID + ':' + k;
  const AMB = { garten: N('garten'), draussen: N('draussen'), drinnen: N('drinnen'), still: N('still') };
  const PEGEL = 0.5;            // ganze Szene (vor dem Master 0,5 des Kerns)
  const VORLAUF = 0.5;          // Stimmen einer Szene beginnen 0–0,5 s nach ihrem Aufruf (Überlappen im Chor)

  const int = (A, n) => Math.min(n - 1, Math.floor(A.rnd(0, n)));
  const pick = (A, list) => list[int(A, list.length)];
  // kleinster gesetzter Tiefpass (0 = keiner)
  const tief = (a, b) => (a && b ? Math.min(a, b) : a || b || 0);

  // ---------------------------------------------------------------------------
  // Einzelne Vögel: je Art zwei mit festem Grundton und Repertoire (beim ersten Lied angelegt, nur Laufzeit)
  const STUFEN = [1, 1.125, 1.25, 1.333, 1.5, 1.667, 1.78];
  const FORMEN = [[0.92, 1, 1.08], [1.1, 1, 0.9], [0.95, 1.12, 0.97], [1, 1.01, 1.02], [1.06, 0.94, 1.04]];
  function motiv(A) {
    const n = 2 + int(A, 3), notes = [];
    let s = 0;
    for (let i = 0; i < n; i++) {
      const len = A.rnd(0.09, 0.24);
      notes.push({ s, len, st: pick(A, STUFEN), fo: pick(A, FORMEN), v: A.rnd(0.75, 1) });
      s += len + A.rnd(0.03, 0.08);
    }
    return { notes, len: s };
  }
  const MACHER = {
    amsel: (A) => { const m = []; for (let i = 0; i < 6; i++) m.push(motiv(A)); return { k: A.rnd(0.9, 1.1), motive: m }; },
    meise: (A) => ({ hi: A.rnd(3300, 3700), lo: A.rnd(2350, 2800), step: A.rnd(0.26, 0.34), drei: A.rnd(0, 1) < 0.4 }),
    fink: (A) => ({ top: A.rnd(3250, 3600), n1: 6 + int(A, 3), n2: 3 + int(A, 2) }),
    spatz: (A) => ({ f: A.rnd(2700, 3300) }),
    rotkehlchen: (A) => ({ k: A.rnd(0.92, 1.05) }),
    taube: (A) => ({ f: A.rnd(430, 500) }),
    kuckuck: (A) => ({ f: A.rnd(650, 720) }),
    eule: (A) => ({ f: A.rnd(380, 430) }),
    grille: (A) => ({ f: A.rnd(3100, 3450), per: A.rnd(0.42, 0.6), n: 3 + int(A, 2) }),
  };
  const LEUTE = {};
  function vogel(A, art) {
    const l = LEUTE[art] || (LEUTE[art] = [MACHER[art](A), MACHER[art](A)]);
    return l[A.rnd(0, 1) < 0.6 ? 0 : 1];
  }

  // Pulszug auf einem Oszillator (Grillen): list = [[start, länge], …] aufsteigend, weiche Rampen (≥ 4 ms)
  function puls(A, c, d, t, f, list, v, lp) {
    const o = c.createOscillator(), g = c.createGain(), nodes = [o, g];
    let last = g, end = t;
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    for (const [s, len] of list) {
      const a = t + s;
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(v, a + 0.004);
      g.gain.setValueAtTime(v, a + Math.max(0.004, len - 0.008));
      g.gain.linearRampToValueAtTime(0, a + len);
      end = a + len;
    }
    o.connect(g);
    if (lp) { const fl = A.filt(c, 'lowpass', lp, 0.7); g.connect(fl); last = fl; nodes.push(fl); }
    last.connect(d);
    o.start(t);
    o.stop(end + 0.02);
    o.onended = function () { for (const n of nodes) { try { n.disconnect(); } catch (e) { /* schon getrennt */ } } };
    return end;
  }

  // ---------------------------------------------------------------------------
  // Stimmen: (A, c, d, t, pitch, volume, lp, opt) → Endzeit. lp = Tiefpass für „fern“ und „durchs Fenster“.
  // v ist so gewählt, dass jede Stimme bei volume 1 hinter dem Master (0,5) unter 0,1 Spitze bleibt.
  const V = {
    amsel(A, c, d, t, p, v, lp) {
      const b = vogel(A, 'amsel'), base = 1500 * b.k * p * A.rnd(0.97, 1.03), tf = A.rnd(0.92, 1.08);
      const m1 = pick(A, b.motive), m2 = A.rnd(0, 1) < 0.5 ? pick(A, b.motive) : null;
      let s = 0, end = t;
      for (const m of m2 && m1.len + m2.len < 1.3 ? [m1, m2] : [m1]) {
        for (const x of m.notes) {
          const f = base * x.st, len = x.len * tf;
          end = Math.max(end, A.T(c, d, t + s + x.s * tf, {
            fc: [[0, f * x.fo[0]], [len * 0.45, f * x.fo[1]], [len, f * x.fo[2]]],
            a: 0.014, h: len * 0.4, r: Math.max(0.03, len * 0.6 - 0.014), v: 0.14 * v * x.v, vib: [A.rnd(9, 13), f * 0.01], lp,
          }));
        }
        s += m.len * tf + A.rnd(0.05, 0.12);
      }
      if (A.rnd(0, 1) < 0.5) {                       // leises Zwitschern zum Schluss
        const n = 3 + int(A, 3);
        for (let i = 0; i < n; i++) {
          const f = A.rnd(2600, 3400) * b.k;
          end = Math.max(end, A.T(c, d, t + s + i * 0.055, { fc: [[0, f], [0.035, f * A.rnd(0.88, 1.12)]], a: 0.004, h: 0.01, r: 0.025, v: 0.045 * v, lp }));
        }
      }
      return end;
    },
    meise(A, c, d, t, p, v, lp) {
      const b = vogel(A, 'meise'), st = b.step * A.rnd(0.95, 1.05), k = p * A.rnd(0.98, 1.02), n = 3 + int(A, 3);
      const hi = b.hi * k, lo = b.lo * k, zi = { fc: [[0, hi * 1.02], [0.05, hi * 0.97]], a: 0.005, h: 0.02, r: 0.035, lp };
      let end = t;
      for (let i = 0; i < n; i++) {
        const s = t + i * st;
        A.T(c, d, s, Object.assign({}, zi, { v: 0.1 * v }));
        if (b.drei) A.T(c, d, s + 0.075, Object.assign({}, zi, { v: 0.085 * v }));
        end = A.T(c, d, s + (b.drei ? 0.15 : 0.08), { fc: [[0, lo * 1.03], [0.09, lo * 0.95]], a: 0.007, h: 0.04, r: 0.05, v: 0.12 * v, lp });
      }
      return end;
    },
    fink(A, c, d, t, p, v, lp) {
      const b = vogel(A, 'fink'), top = b.top * p * A.rnd(0.97, 1.03);
      let s = 0, end = t;
      for (let i = 0; i < b.n1; i++) {               // Triller: fallend und schneller werdend
        const q = i / (b.n1 - 1), f = top * (1 - 0.18 * q);
        end = A.T(c, d, t + s, { fc: [[0, f * 1.05], [0.04, f * 0.9]], a: 0.004, h: 0.012, r: 0.03, v: 0.09 * v, lp });
        s += 0.105 - 0.03 * q;
      }
      const f2 = top * 0.7;
      for (let i = 0; i < b.n2; i++) {               // tieferer Teil
        end = A.T(c, d, t + s, { fc: [[0, f2 * 1.08], [0.055, f2 * 0.92]], a: 0.005, h: 0.02, r: 0.035, v: 0.1 * v, lp });
        s += 0.1;
      }
      // Schnörkel am Ende
      return Math.max(end, A.T(c, d, t + s + 0.03, { fc: [[0, top * 0.62], [0.09, top * 0.98], [0.26, top * 0.56]], a: 0.01, h: 0.08, r: 0.17, v: 0.1 * v, lp }));
    },
    spatz(A, c, d, t, p, v, lp) {
      const b = vogel(A, 'spatz'), n = 2 + int(A, 4);
      let s = 0, end = t;
      for (let i = 0; i < n; i++) {
        const f = b.f * p * A.rnd(0.94, 1.06);
        A.N(c, d, t + s, { f: f * 1.1, q: 2, a: 0.003, r: 0.03, v: 0.05 * v, lp });
        end = A.T(c, d, t + s, { fc: [[0, f * 0.82], [0.025, f * 1.12], [0.085, f * 0.9]], a: 0.004, h: 0.02, r: 0.065, v: 0.085 * v, lp });
        s += A.rnd(0.14, 0.32);
      }
      return end;
    },
    rotkehlchen(A, c, d, t, p, v, lp) {
      const k = vogel(A, 'rotkehlchen').k * p;
      let s = 0, end = t;
      if (A.rnd(0, 1) < 0.5) {                       // dünner hoher Anfangston
        const f = A.rnd(3300, 3700) * k;
        end = A.T(c, d, t, { fc: [[0, f], [0.2, f * 0.97]], a: 0.03, h: 0.08, r: 0.1, v: 0.045 * v, lp });
        s = 0.26;
      }
      const n = 4 + int(A, 5);
      for (let i = 0; i < n; i++) {
        const f = A.rnd(2500, 3700) * k, len = A.rnd(0.04, 0.13);
        const o = { fc: [[0, f], [len, Math.min(4000, f * A.rnd(0.8, 1.25))]], a: 0.006, h: len * 0.3, r: len * 0.7, v: A.rnd(0.05, 0.075) * v, lp };
        if (A.rnd(0, 1) < 0.25) o.vib = [A.rnd(28, 40), f * 0.05];
        end = A.T(c, d, t + s, o);
        s += len + A.rnd(0.015, 0.06);
      }
      return end;
    },
    taube(A, c, d, t, p, v, lp) {
      const f0 = vogel(A, 'taube').f * p * A.rnd(0.98, 1.02), tf = A.rnd(0.95, 1.05), n = A.rnd(0, 1) < 0.35 ? 3 : 5;
      let end = t;
      for (let i = 0; i < n; i++) {
        const [s, l0, fr, acc] = RUF[i], len = l0 * tf, f = f0 * fr;
        end = A.T(c, d, t + s * tf, { w: 'triangle', fc: [[0, f * 0.95], [len * 0.35, f * 1.04], [len, f * 0.93]],
          a: len * 0.3, h: len * 0.2, r: len * 0.5, v: 0.16 * v * acc, lp: tief(lp, 1100) });
      }
      return end;
    },
    kuckuck(A, c, d, t, p, v, lp) {
      const f1 = vogel(A, 'kuckuck').f * p, f2 = f1 * 0.84, l = tief(lp, 1500), n = A.rnd(0, 1) < 0.5 ? 2 : 1;
      let end = t;
      for (let i = 0; i < n; i++) {
        const s = t + i * A.rnd(0.85, 0.95);
        A.T(c, d, s, { fc: [[0, f1 * 1.02], [0.16, f1 * 0.98]], a: 0.025, h: 0.06, r: 0.09, v: 0.12 * v, lp: l });
        end = A.T(c, d, s + 0.22, { fc: [[0, f2 * 1.02], [0.3, f2 * 0.97]], a: 0.03, h: 0.1, r: 0.18, v: 0.13 * v, lp: l });
      }
      return end;
    },
    eule(A, c, d, t, p, v, lp) {                     // weich und rund wie eine Spieluhr-Eule, kein Heulen
      const f = vogel(A, 'eule').f * p, l = tief(lp, 800);
      A.T(c, d, t, { w: 'triangle', fc: [[0, f * 1.03], [0.22, f * 0.98]], a: 0.05, h: 0.06, r: 0.12, v: 0.13 * v, lp: l });
      return A.T(c, d, t + 0.36, { w: 'triangle', fc: [[0, f], [0.25, f * 1.01], [0.6, f * 0.95]], a: 0.08, h: 0.17, r: 0.35, v: 0.14 * v, vib: [5, f * 0.008], lp: l });
    },
    grille(A, c, d, t, p, v, lp) {
      const b = vogel(A, 'grille'), per = b.per * A.rnd(0.97, 1.03), list = [];
      for (let s = A.rnd(0, per); s + b.n * 0.034 < 2; s += per * A.rnd(0.96, 1.04)) {
        for (let i = 0; i < b.n; i++) list.push([s + i * 0.034, 0.018]);
      }
      return puls(A, c, d, t, b.f * p, list, 0.06 * v, lp);
    },
    biene(A, c, d, t, p, v, lp) {
      const f = A.rnd(195, 240) * p, len = A.rnd(1.5, 1.9);
      return A.T(c, d, t, { w: 'triangle', fc: [[0, f * 1.05], [len * 0.5, f], [len, f * 0.95]], a: len * 0.4, h: len * 0.15, r: len * 0.45,
        v: 0.08 * v, vib: [A.rnd(4, 7), f * 0.02], trem: [A.rnd(18, 26), 0.2], lp: tief(lp, 800) });
    },
    wind(A, c, d, t, p, v, lp, kahl) {               // kahl: Winter, ohne Blätterrascheln, tiefer
      const len = A.rnd(1.6, 1.95), top = (kahl ? A.rnd(550, 700) : A.rnd(800, 1100)) * p;
      const end = A.N(c, d, t, { fc: [[0, top * 0.6], [len * 0.5, top], [len, top * 0.65]], q: 0.9, a: len * 0.4, h: len * 0.15, r: len * 0.45,
        v: 0.08 * v, lp: tief(lp, kahl ? 1400 : 2600) });
      if (!kahl) {
        const n = 5 + int(A, 6);
        for (let i = 0; i < n; i++) A.N(c, d, t + len * A.rnd(0.2, 0.75), { f: A.rnd(1800, 3000), q: 1.4, a: 0.006, r: A.rnd(0.03, 0.07), v: A.rnd(0.025, 0.05) * v, lp });
      }
      return end;
    },
    tropfen(A, c, d, t, p, v, lp) {                  // einzelne Tropfen von der Dachrinne (das Rauschen macht wetter)
      const n = 1 + int(A, 2);
      let s = 0, end = t;
      for (let i = 0; i < n; i++) {
        const f = A.rnd(950, 1600) * p;
        end = A.T(c, d, t + s, { fc: [[0, f], [0.035, f * 1.5]], a: 0.003, h: 0.005, r: 0.05, v: 0.1 * v, lp });
        s += A.rnd(0.25, 0.8);
      }
      return end;
    },
  };
  // Ringeltaube: [Start, Länge, Tonhöhe, Betonung] – „ruh-RUUH-ru, ru-ru“
  const RUF = [[0, 0.22, 1, 0.7], [0.28, 0.42, 1.06, 1], [0.76, 0.2, 0.97, 0.7], [1.14, 0.2, 1, 0.65], [1.4, 0.22, 0.95, 0.6]];

  // ---------------------------------------------------------------------------
  // Planung: Lage → Stimmen. Rein (Zufall über r), damit Tests sie ohne Ton prüfen können.
  const PHASEN = [[4.5, 'nacht'], [8.5, 'morgen'], [11.5, 'vormittag'], [16, 'mittag'], [18.5, 'nachmittag'], [21, 'abend'], [24, 'nacht']];
  function phase(h) {
    for (const [bis, p] of PHASEN) if (h < bis) return p;
    return 'nacht';
  }
  // erwartete Vogelstrophen je Aufruf (alle ≈ 1,9 s) und Gewichte der Arten
  const DICHTE = { morgen: 2.1, vormittag: 0.7, mittag: 0.4, nachmittag: 0.45, abend: 0.65, nacht: 0 };
  const ART = {
    morgen: { amsel: 3, rotkehlchen: 2, fink: 2, meise: 2, spatz: 1.5, taube: 1, kuckuck: 0.5 },
    vormittag: { amsel: 1, rotkehlchen: 1, fink: 2, meise: 2, spatz: 2, taube: 1, kuckuck: 0.4 },
    mittag: { amsel: 0.3, rotkehlchen: 0.5, fink: 1, meise: 1, spatz: 2, taube: 1.2 },
    nachmittag: { amsel: 1, rotkehlchen: 1, fink: 1.5, meise: 1.5, spatz: 1.5, taube: 1 },
    abend: { amsel: 5, rotkehlchen: 2, meise: 0.5, spatz: 0.5, taube: 0.4 },
    nacht: {},
  };
  // Jahreszeit: d = Faktor auf die Dichte, w = Faktoren auf die Arten; Insekten, Wind und Eule
  const JAHR = {
    fruehling: { d: 1, w: {}, wind: 0.1, biene: 0.06, grille: 0, eule: 0.02 },
    sommer: { d: 0.8, w: { kuckuck: 0, taube: 1.5 }, wind: 0.1, biene: 1, grille: 0.85, eule: 0.012 },
    herbst: { d: 0.45, w: { kuckuck: 0, amsel: 0.4, fink: 0.3, rotkehlchen: 2.5, taube: 0.5 }, wind: 0.2, biene: 0, grille: 0.3, eule: 0.03 },
    winter: { d: 0.22, w: { kuckuck: 0, amsel: 0.15, fink: 0, taube: 0, rotkehlchen: 2, meise: 1.5, spatz: 1.5 }, wind: 0.06, biene: 0, grille: 0, eule: 0 },
  };
  const WETTER = { klar: 1, wolkig: 0.8, wind: 0.5, regen: 0.12, schnee: 0.25 };
  const TAG = { vormittag: 1, mittag: 1, nachmittag: 1 };

  // Wo: v = Lautstärke, lp = Tiefpass. garten: je mehr Garten im Bild, desto lauter und heller.
  function platz(L) {
    if (L.where === 'draussen') return { v: 1, lp: 0, drin: false };
    if (L.where === 'drinnen') return { v: 0.4, lp: 1800, drin: true };
    const g = typeof L.garten === 'number' ? Math.max(0, Math.min(1, L.garten)) : 0.3;
    return { v: 0.6 + 0.4 * g, lp: g < 0.35 ? 3800 : 0, drin: false };
  }
  function waehleArt(w, r) {
    let sum = 0;
    for (const k of Object.keys(w)) sum += Math.max(0, w[k]);
    if (!(sum > 0)) return null;
    let x = r() * sum, last = null;
    for (const k of Object.keys(w)) {
      if (!(w[k] > 0)) continue;
      last = k;
      x -= w[k];
      if (x <= 0) return k;
    }
    return last;
  }

  /**
   * Stimmen für einen Aufruf der Szene.
   * @param {{h:number, season:string, weather:string, where:string, garten?:number, nachRegen?:number}} L
   * @param {function():number} r  Zufall 0..1
   * @returns {Array<{s:string, dt:number, vol:number, lp:number, opt?:boolean}>}
   */
  function plan(L, r) {
    const ph = phase(L.h), jz = JAHR[L.season] || JAHR.fruehling, pl = platz(L), ev = [];
    const wf = WETTER[L.weather] == null ? 1 : WETTER[L.weather];
    const add = (s, vol, lp, opt) => ev.push({ s, dt: r() * VORLAUF, vol, lp, opt: !!opt });
    // Vögel
    const w = Object.assign({}, ART[ph]);
    for (const k of Object.keys(w)) if (jz.w[k] != null) w[k] *= jz.w[k];
    if (w.kuckuck && L.season !== 'fruehling') w.kuckuck = 0;
    let dichte = (DICHTE[ph] || 0) * jz.d * wf;
    if (L.nachRegen > 0 && ph !== 'nacht') { dichte += 0.6; w.amsel = (w.amsel || 0.5) * 4; }   // nach dem Regen singt die Amsel
    let n = Math.floor(dichte);
    if (r() < dichte - n) n++;
    for (let i = 0; i < Math.min(n, 3); i++) {
      const art = waehleArt(w, r);
      if (!art) break;
      const fern = art === 'kuckuck' || r() < 0.4;
      add(art, pl.v * (fern ? 0.45 : 1) * (0.85 + 0.3 * r()), tief(pl.lp, fern ? (art === 'kuckuck' ? 1500 : 2600) : 0));
    }
    const ruhig = L.weather === 'klar' || L.weather === 'wolkig';
    // Wind im Laub, nur bei Tag und nicht bei Wind oder Regen (da rauscht schon der Loop von wetter)
    if (!pl.drin && ph !== 'nacht' && (ruhig || L.weather === 'schnee') && r() < jz.wind) add('wind', pl.v * 0.8, pl.lp, L.season === 'winter');
    // Bienen im Sommergarten
    if (!pl.drin && ruhig && TAG[ph] && r() < jz.biene * (L.where === 'garten' ? 0.22 : 0.14)) add('biene', pl.v, pl.lp);
    // Grillen in Sommernächten und am späten Sommerabend
    const gp = jz.grille * (ph === 'nacht' ? 1 : ph === 'abend' && L.h >= 19 && L.season === 'sommer' ? 0.6 : 0) *
      (L.weather === 'schnee' ? 0 : L.weather === 'regen' ? 0.3 : L.weather === 'wind' ? 0.6 : 1);
    if (r() < gp) {
      add('grille', pl.v * (0.8 + 0.2 * r()), pl.lp);
      if (r() < 0.4) add('grille', pl.v * 0.5, tief(pl.lp, 2600));
    }
    // Waldkauz: selten, fern und leise
    if (ph === 'nacht' && ruhig && r() < jz.eule) add('eule', pl.v * 0.7, tief(pl.lp, 1500));
    // Tropfen bei Regen
    if (L.weather === 'regen' && r() < 0.5) add('tropfen', pl.v * 0.8, pl.lp);
    return ev.slice(0, 5);
  }

  // ---------------------------------------------------------------------------
  // Lage aus dem Spiel (Browser: PS.state, PS.view)
  function gartenAnteil() {
    const Vw = PS.view, L = PS.Loc.get(PS.Loc.home);
    if (!Vw || !L || !(Vw.viewW > 0) || typeof L.isOutdoor !== 'function') return 0.3;
    let n = 0;
    for (let i = 0; i < 8; i++) {
      const x = Vw.camX + ((i + 0.5) * Vw.viewW) / 8;
      if (L.isOutdoor(x, L.ground(x) - 6)) n++;
    }
    return n / 8;
  }
  function lage(S, where) {
    const z = PS.Cal.time(S);
    return { h: z.h + z.m / 60, season: PS.Cal.season(S), weather: PS.Env.weather(S), where,
      garten: where === 'garten' ? gartenAnteil() : where === 'draussen' ? 1 : 0, nachRegen: 0 };
  }

  let regenWar = false, nachRegen = 0;
  // Szene: der eine Klang der Untermalung. Kern-Lautstärke (Tag 0,25–0,4, Nacht 0,35–0,5) dient nur als Streuung.
  function szene(where) {
    return function (A, c, d, t, p, v) {
      const S = PS.state;
      if (!S || (PS.audio && PS.audio.isMuted())) return t;
      const L = lage(S, where);
      if (L.weather === 'regen') { regenWar = true; nachRegen = 0; } else if (regenWar) { regenWar = false; nachRegen = 10; } else if (nachRegen > 0) nachRegen--;
      L.nachRegen = nachRegen;
      const j = Math.max(0.7, Math.min(1.3, v / (PS.Cal.daylight(S) > 0.5 ? 0.325 : 0.425)));
      let end = t;
      for (const e of plan(L, () => A.rnd(0, 1))) end = Math.max(end, V[e.s](A, c, d, t + e.dt, 1, e.vol * j * PEGEL, e.lp, e.opt));
      return end;
    };
  }

  // Filter 'ambient' (Kern): nur Orte ohne eigene Untermalung bekommen eine von natur
  const an = () => PS.Settings.get(ID, 'an') !== false;
  function waehle(v, e) {
    if (v) return v;
    if (!an()) return AMB.still;
    const L = PS.Loc.get(e && e.loc);
    if (!L) return v;
    if (L.id === PS.Loc.home) return AMB.garten;
    return L.outdoor ? AMB.draussen : AMB.drinnen;
  }

  // ---------------------------------------------------------------------------
  // Klänge: jede Stimme einzeln (für andere Packs und audio-test.html) und die drei Szenen
  const KLANG = { bird_blackbird: 'amsel', bird_tit: 'meise', bird_chaffinch: 'fink', bird_sparrow: 'spatz', bird_robin: 'rotkehlchen',
    bird_pigeon: 'taube', bird_cuckoo: 'kuckuck', owl_hoot: 'eule', cricket_chirp: 'grille', bee_hum: 'biene', wind_leaves: 'wind', rain_drip: 'tropfen' };
  const sounds = {};
  for (const k of Object.keys(KLANG)) sounds[N(k)] = (A, c, d, t, p, v) => V[KLANG[k]](A, c, d, t, p, v, 0, false);
  const SZENE = { garten: N('scene_garden'), draussen: N('scene_outdoor'), drinnen: N('scene_indoor') };
  for (const w of Object.keys(SZENE)) sounds[SZENE[w]] = szene(w);
  const GAP = [1.2, 2.6];
  const ambients = { [AMB.still]: { day: [], night: [], gap: [20, 40] } };
  for (const w of Object.keys(SZENE)) ambients[AMB[w]] = { day: [[SZENE[w], 1]], night: [[SZENE[w], 1]], gap: GAP };

  const hatFilter = !!(PS.Events && PS.Events.isFilter && PS.Events.isFilter('ambient'));

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Vogelstimmen und Natur', canDisable: true,
    requires: ['grundhaus'], optional: ['wetter'],
    sounds, ambients,
    filters: hatFilter ? { ambient: waehle } : {},
    ui: { settings: { an: { label: 'Vogelstimmen und Natur', type: 'toggle', default: true } } },
    api: { AMB, SZENE, KLANG, GAP, plan, phase, platz, lage, waehle, an, gartenAnteil, hatFilter, stimmen: V },
  });
})(globalThis.PS = globalThis.PS || {});
