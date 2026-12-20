// HD-Bilder von Kino und Flughafen (Pack freizeitorte, art/ort-kino.json und art/ort-flughafen.json, plan/04):
// jeder Zustand hat sein Bild in richtiger Größe, die Bilder liegen auf der Ortsseite (ort.<Ort>.*, laden mit dem Ort),
// overlay und sprite zeichnen nur vorhandene Frames, ändern den Spielstand nicht und bleiben im Zeichenbudget.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');

const N = (n) => 'freizeitorte:' + n;
const ORTE = { kino: ['eingang', 'leinwand', 'sessel', 'popcorn'], flughafen: ['eingang', 'gepaeck', 'flugtafel', 'flugzeug'] };
const ZEITEN = [0, 0.37, 1.1, 2.9, 4.4, 7.7];

// Index der Blätter des Packs: Name → { w, h, file }
function blaetter() {
  const idx = new Map();
  for (const sh of H.artSheets({ packs: ['freizeitorte'] })) {
    if (sh.pack !== 'freizeitorte') continue;
    for (const [n, f] of Object.entries(sh.json.frames)) {
      assert.ok(!idx.has(n), 'Frame doppelt: ' + n);
      idx.set(n, { w: f.sourceSize.w, h: f.sourceSize.h, file: sh.file });
    }
  }
  return idx;
}

test('Ortsbilder, Ortssymbole und Dinge von Kino und Flughafen: vorhanden, richtig groß, auf der Ortsseite', () => {
  const g = H.game({ packs: ['freizeitorte'], seed: 3 }), { PS } = g;
  const idx = blaetter();
  for (const [ort, dinge] of Object.entries(ORTE)) {
    const L = PS.Loc.get(N(ort));
    assert.equal(L.backdropSprite, 'ort.' + N(ort));
    assert.deepEqual(idx.get(L.backdropSprite) && [idx.get(L.backdropSprite).w, idx.get(L.backdropSprite).h], [2 * L.width, 2 * PS.MAX_H]);
    // Ortssymbol der Landkarte: 14×14 wie die anderen Orte, nur einmal (nicht mehr aus der 7×7-Vorlage)
    const sym = idx.get('ui.ort.' + N(ort));
    assert.ok(sym && sym.w === 14 && sym.h === 14, ort + ': ui.ort');
    assert.match(sym.file, new RegExp('ort-' + ort + '\\.json$'));
    for (const d of dinge) {
      const t = PS.R.types[N(ort + '-' + d)];
      assert.ok(t && t.sprite && typeof t.draw === 'function', d + ': sprite und draw (Rückfall)');
    }
    // alles außer dem Ortssymbol heißt ort.<Ort>.*: tools/art.py legt es auf die (lazy) Ortsseite
    for (const [n, e] of idx) if (e.file.endsWith('ort-' + ort + '.json') && !n.startsWith('ui.ort.')) assert.ok(n === 'ort.' + N(ort) || n.startsWith('ort.' + N(ort) + '.'), n);
  }
});

test('jeder Zustand zeichnet ein vorhandenes Bild in 2w×2h, overlay nur vorhandene Frames, höchstens 12 Aufrufe', () => {
  const g = H.game({ packs: ['freizeitorte'], seed: 3 }), { PS, S } = g;
  const idx = blaetter();
  const faelle = [];
  for (const p of [0, 1, 2]) for (const night of [false, true]) for (const ziel of [0, 1, 2, 3]) faelle.push({ p, night, ziel });
  for (const [ort, dinge] of Object.entries(ORTE)) {
    for (const d of dinge) {
      const type = N(ort + '-' + d), t = PS.R.types[type];
      const namen = new Set();
      for (const f of faelle) {
        PS.Packs.api('freizeitorte').datum(S).reiseziel = f.ziel;
        for (const time of ZEITEN) {
          S.time = time;
          const o = { id: 'probe', type, loc: N(ort), level: 0, x: 10, ext: {}, state: { phase: f.p, wiggle: 0 } };
          let n = typeof t.sprite === 'function' ? t.sprite(o, S, f.night) : t.sprite;
          if (n && typeof n === 'object') n = n.name;
          assert.equal(typeof n, 'string', type);
          namen.add(n);
          const e = idx.get(n);
          assert.ok(e, type + ': Frame fehlt ' + n);
          assert.deepEqual([e.w, e.h], [2 * t.w, 2 * t.h], n);
        }
        const r = g.draw(type, { state: { phase: f.p, wiggle: 0 }, night: f.night });
        assert.deepEqual(r.missing, [], type);
        assert.ok(r.fillRect + r.drawImage <= 12, type + ': ' + (r.fillRect + r.drawImage) + ' Aufrufe');
        assert.equal(r.rngCalls, 0, type + ': Zufall beim Zeichnen');
      }
      // Zustände mit eigenem Bild: Leinwand 3 Filme, Gepäck 3 Koffer, Tafel 4 Ziele, Gate Tag/Nacht
      const erwartet = { leinwand: 3, gepaeck: 3, flugtafel: 4, flugzeug: 2, popcorn: 3, sessel: 1, eingang: 1 }[d];
      assert.equal(namen.size, erwartet, type + ': ' + [...namen].join(', '));
    }
  }
  // overlay-Frames (Darsteller, Flugzeug, Treppe, Zielbild) über die Zeit: nie ein fehlender Frame
  const m0 = H.missingNow(PS);
  for (const [type, ort] of [[N('kino-leinwand'), 'kino'], [N('flughafen-flugzeug'), 'flughafen']]) {
    for (const p of [0, 1, 2]) for (const time of ZEITEN) for (const night of [false, true]) {
      S.time = time;
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, Object.assign({}, H.VIEW, { loc: N(ort) }));
      PS.Art.drawObject(S, { id: 'probe', type, loc: N(ort), level: 0, x: 10, ext: {}, state: { phase: p, wiggle: 0 } }, night);
      assert.ok(cc.counts.drawImage >= 2, type + ' phase ' + p + ': Bild und Darsteller');
      assert.ok(cc.counts.nan === 0);
    }
  }
  assert.deepEqual(H.missingSince(PS, m0), []);
});

test('sprite und overlay legen keinen Spielstand an (Flugtafel liest das Ziel nur)', () => {
  const g = H.game({ packs: ['freizeitorte'], seed: 4 }), { PS, S } = g;
  delete S.ext.freizeitorte;
  const tafel = PS.R.types[N('flughafen-flugtafel')], gate = PS.R.types[N('flughafen-flugzeug')];
  assert.equal(tafel.sprite({ state: {} }, S, false), 'ort.' + N('flughafen') + '.flugtafel.camping');
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({}, H.VIEW, { loc: N('flughafen') }));
  gate.overlay(10, 10, gate.w, gate.h, { phase: 2 }, S, null, true);
  assert.equal(S.ext.freizeitorte, undefined);
  // gewähltes Ziel aus dem Spielstand, außerhalb des Bereichs begrenzt
  S.ext.freizeitorte = { tier: 0, adoptiert: [], reiseziel: 2 };
  assert.match(tafel.sprite({ state: {} }, S, false), /flugtafel\.markt$/);
  S.ext.freizeitorte.reiseziel = 99;
  assert.match(tafel.sprite({ state: {} }, S, false), /flugtafel\.atelier$/);
});
