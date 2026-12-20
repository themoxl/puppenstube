// HD-Einbau des Kernpacks grundhaus (plan/04 §10 H2 Teil 2): jeder Möbeltyp zeichnet über sein Bild aus
// art/moebel.json (drawImage-Protokoll des Prüfstands, keine fehlenden Frames), Zustände wählen die richtigen
// Frames, Schaukel und Stehlampe zeichnen ihre Code-Teile im Budget, der Ort 'zuhause' nimmt 'ort.zuhause',
// Posen-Overlays nehmen pose.<name>.over. Die übrigen Grundhaus-Tests stehen in test/core/grundhaus.test.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const g = H.game({ packs: [], seed: 1 });
const { PS, S } = g;
const TYPES = Object.keys(PS.TYPES).filter((t) => PS.Packs.owner('types', t) === 'grundhaus').sort();

// Ein Objekt des Typs zeichnen (wie H.draw, aber mit Belegung, Zeit und Nacht); liefert Zähler, Frames, fehlende
function zeichne(type, st, opts) {
  opts = opts || {};
  const o = { id: opts.id || 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {}, occ: opts.occ || [],
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.TYPES[type].state || {}, st || {}) };
  const S2 = Object.assign({}, S, { time: opts.time != null ? opts.time : 0 });
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawObject(S2, o, !!opts.night);
  return { o, fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: Array.from(cc.sprites || []),
    missing: Array.from(H.missingSince(PS, m0)) };
}

test('alle 30 Möbeltypen des Grundhauses haben ein Bild (sprite) und spriteStates passen zum Blatt', () => {
  assert.strictEqual(TYPES.length, 30, TYPES.join(', '));
  const ohne = TYPES.filter((t) => !PS.TYPES[t].sprite);
  assert.deepStrictEqual(ohne, []);
  const fehlt = [];
  for (const t of TYPES) {
    for (const st of PS.TYPES[t].spriteStates || []) {
      const n = t + '.' + st;
      if (!PS.Sprites.has(n) && !PS.Sprites.tag(n)) fehlt.push(n);
    }
  }
  assert.deepStrictEqual(fehlt, []);
});

test('jeder Typ zeichnet über sein Bild: Zustände × Tag/Nacht × Zeit ohne fehlende Frames, ≤ 12 Zeichenaufrufe', () => {
  const probleme = [];
  const states = [{}, { on: true }, { open: 1 }, { open: 0.5 }, { wiggle: 1 }, { v: 0 }, { v: 1 }];
  for (const t of TYPES) {
    for (const st of states) {
      for (const night of [false, true]) {
        for (const time of [0, 0.37, 1.1, 2.9]) {
          const r = zeichne(t, st, { night, time });
          const wo = t + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          if (r.missing.length) probleme.push(wo + ': fehlt ' + r.missing.join(', '));
          if (r.drawImage < 1 || !r.sprites.length) probleme.push(wo + ': kein Bild gezeichnet');
          if (r.fillRect + r.drawImage > 12) probleme.push(wo + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
          // Rechtecke nur für Code-Teile: Schein der Stehlampe, Ketten der Schaukel
          if (r.fillRect && !(t === 'lamp' && st.on) && t !== 'swing') probleme.push(wo + ': ' + r.fillRect + ' fillRect');
        }
      }
    }
  }
  assert.deepStrictEqual(probleme.slice(0, 20), []);
});

test('Zustände wählen die Frames wie die alte draw: offen/zu, an/aus, Nacht, Motiv, Bild der Staffelei', () => {
  const eins = (t, st, opts) => { const r = zeichne(t, st, opts); assert.deepStrictEqual(r.missing, []); return r.sprites; };
  assert.deepStrictEqual(eins('fridge', {}), ['fridge.zu']);
  assert.deepStrictEqual(eins('fridge', { open: 1.6 }), ['fridge.offen']);
  assert.deepStrictEqual(eins('lamp', { on: true }), ['lamp.an']);
  assert.deepStrictEqual(eins('ceilinglamp', {}), ['ceilinglamp.aus']);
  assert.deepStrictEqual(eins('window', {}, { night: true }), ['window.offen.nacht']);
  assert.deepStrictEqual(eins('window', {}, { night: false }), ['window.offen']);
  assert.deepStrictEqual(eins('window', { on: true }, { night: true }), ['window.zu'], 'Vorhang zu deckt das Nachtglas');
  assert.deepStrictEqual(eins('easel', { v: 0 }), ['easel.bild0']);
  assert.deepStrictEqual(eins('easel', { v: 0.99 }), ['easel.bild4']);
  for (const id of ['bild', 'bild_', 'bild__']) assert.deepStrictEqual(eins('picture', {}, { id }), ['picture.motiv' + (id.length % 3)]);
  // Animationen: Tag über S.time
  assert.deepStrictEqual(eins('stove', { on: true }, { time: 0 }), ['stove.an.0']);
  assert.deepStrictEqual(eins('stove', { on: true }, { time: 0.2 }), ['stove.an.1']);
  assert.deepStrictEqual(eins('tv', { on: true }, { time: 0.6 }), ['tv.an.2']);
  assert.deepStrictEqual(eins('tv', {}, { time: 0.6 }), ['tv.aus']);
  // Schaukelpferd und Wanne: bewegt, sobald jemand darin ist (wie die alte draw)
  assert.deepStrictEqual(eins('rockinghorse', {}), ['rockinghorse']);
  assert.match(eins('rockinghorse', {}, { occ: ['mama'] })[0], /^rockinghorse\.schaukeln\.\d$/);
  assert.match(eins('tub', {}, { occ: ['mama'] })[0], /^tub\.an\.\d$/);
  // Baum: wiegt sich leise ±1 px, wackelt beim Antippen
  const baum = new Set();
  for (let t = 0; t < 8; t += 0.25) baum.add(eins('tree', {}, { time: t })[0]);
  assert.deepStrictEqual([...baum].sort(), ['tree', 'tree.wackeln.0', 'tree.wackeln.2']);
  assert.match(eins('flowers', { wiggle: 1 })[0], /^flowers\.wackeln\.\d$/);
});

test('Schaukel: in Ruhe ein Bild, schwingend Gestell + Sitz + Ketten; Sitzposition für die Pose wie die alte draw', () => {
  const ruhe = zeichne('swing', { v: 0 });
  assert.deepStrictEqual(ruhe.sprites, ['swing']);
  assert.strictEqual(ruhe.fillRect, 0);
  const r = PS.Loc.of(ruhe.o).objRect(ruhe.o);
  assert.strictEqual(ruhe.o._seatX, r.x + 15);
  assert.strictEqual(ruhe.o._seatY, r.y + 28);
  for (const time of [0.2, 0.37, 1.1]) {
    const z = zeichne('swing', { v: 1 }, { time });
    assert.deepStrictEqual(z.sprites, ['swing.gestell', 'swing.sitz'], 't=' + time);
    assert.ok(z.fillRect >= 2 && z.fillRect <= 10, 'Ketten ' + z.fillRect);
    // dieselbe Sitzposition wie die alte draw (die sie für die Pose swing setzt)
    const o2 = Object.assign({}, z.o, { _seatX: null, _seatY: null });
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    PS.TYPES.swing.draw(r.x, r.y, 30, 42, o2.state, Object.assign({}, S, { time }), o2, false);
    assert.ok(Math.abs(o2._seatX - z.o._seatX) < 1e-9 && Math.abs(o2._seatY - z.o._seatY) < 1e-9);
  }
});

test('Stehlampe: Schein bleibt Code (ein Rechteck mit Alpha), aus ohne Schein', () => {
  const an = zeichne('lamp', { on: true });
  assert.strictEqual(an.fillRect, 1);
  assert.strictEqual(an.drawImage, 1);
  assert.strictEqual(zeichne('lamp', {}).fillRect, 0);
});

test('ohne Bild (fehlende Bilddaten) zeichnet weiter die alte draw (Mischbetrieb)', () => {
  const g0 = H.game({ packs: [], seed: 1, art: false });
  const cc = g0.PS.Debug.countingContext({ sprites: true });
  g0.PS.Art.begin(cc, H.VIEW);
  const o = { id: 'k', type: 'fridge', loc: 'zuhause', level: 0, x: 100, ext: {}, state: { open: 0, wiggle: 0 } };
  g0.PS.Art.drawObject(g0.S, o, false);
  assert.ok(cc.counts.fillRect > 5, 'alte Rechtecke: ' + cc.counts.fillRect);
  assert.strictEqual(cc.counts.drawImage || 0, 0);
});

test('Ort zuhause: backdropSprite ort.zuhause (2·Breite × 528), im Bild statt der Hintergrund-Rechtecke', () => {
  const L = PS.Loc.get('zuhause');
  assert.strictEqual(L.backdropSprite, 'ort.zuhause');
  assert.deepStrictEqual(Object.assign({}, PS.Sprites.size('ort.zuhause')), { w: 2 * L.width, h: 2 * PS.MAX_H });
  const view = Object.assign({ loc: 'zuhause' }, H.VIEW);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, S, view, { maxZ: PS.Z.BACKDROP });
  assert.ok(cc.sprites.includes('ort.zuhause'), cc.sprites.join(', '));
  // Himmel allein (ohne Hintergrund) zum Vergleich: der Hintergrund kostet nur noch das Bild
  const sky = PS.Debug.countingContext();
  PS.Render.frame(sky, S, view, { maxZ: PS.Z.SKY });
  assert.strictEqual(cc.counts.fillRect, sky.counts.fillRect, 'keine Rechtecke für Haus und Garten');
  // Rauch (backdropDyn): drei Wölkchen-Bilder, keine Rechtecke (QA hd-1)
  const dyn = PS.Debug.countingContext();
  PS.Art.begin(dyn, view);
  L.backdropDyn(PS.Art, S, view);
  assert.ok(dyn.counts.fillRect === 0 && (dyn.counts.drawImage || 0) === 3);
});

test('Posen: Overlays aus pose.<name>.over, Decke und Schultern für alle Kopfklassen (für hd/figuren)', () => {
  const P = PS.R.poses;
  const F = { x: 100, y: 150, bx: 96, bw: 8, bodyTop: 130, headTop: 121, hw: 10, hh: 9, armR: 1, t: 0 };
  for (const name of ['eat', 'sit_eat', 'paint', 'wash', 'read']) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    P[name].overlay(S, {}, Object.assign({ pose: name }, F));
    assert.deepStrictEqual(Array.from(cc.sprites), ['pose.' + name + '.over'], name);
    assert.strictEqual(cc.counts.fillRect, 0, name);
  }
  for (const [hw, hh, k] of [[8, 7, 'k8'], [9, 8, 'k9'], [10, 9, 'k10']]) {
    const f = Object.assign({}, F, { hw, hh });
    for (const name of ['lie', 'bath']) {
      const n = P[name].sprite({}, S, f);
      assert.strictEqual(n, 'pose.' + name + '.' + k);
      assert.ok(PS.Sprites.has(n), n);
      const h = P[name].head({}, f);
      assert.ok(Number.isFinite(h.x) && Number.isFinite(h.y));
    }
  }
});

test('Türen (hd-int): offen, solange jemand durch Haus- oder Gartentür geht; sonst nur das Ortsbild', () => {
  const g = H.game({ packs: [], seed: 1 });
  const { PS, S } = g;
  const L = PS.Loc.get('zuhause');
  const W = PS.W;
  const bilder = () => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
    L.backdropDyn(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
    return Array.from(cc.sprites);
  };
  for (const c of S.chars) { c.mode = 'idle'; c.level = 0; c.x = 200; c.travel = null; }
  for (const p of S.pets || []) { p.x = 200; p.mode = 'sit'; }
  assert.deepStrictEqual(bilder().filter((n) => /tuer/.test(n)), []);
  const kind = PS.Sim.findChar(S, 'kind');
  kind.mode = 'walk'; kind.x = W.HOUSE_R - 1;
  assert.deepStrictEqual(bilder().filter((n) => /tuer/.test(n)), ['ort.zuhause.tuer.offen']);
  kind.x = W.HOUSE_L + 3;
  assert.deepStrictEqual(bilder().filter((n) => /tuer/.test(n)), ['ort.zuhause.gartentuer.offen']);
  kind.mode = 'idle';
  assert.deepStrictEqual(bilder().filter((n) => /tuer/.test(n)), [], 'steht nur da: Tür zu');
  kind.level = 1; kind.mode = 'walk';
  assert.deepStrictEqual(bilder().filter((n) => /tuer/.test(n)), [], 'oben: Tür zu');
});

// QA (hd-1): Im Doppelbett lag die zweite Figur mit dem Kopf unter der Decke der ersten, allein auf Platz 2 ragte
// die Decke über das Fußende. Jetzt: Platz 2 mit kurzer Decke (pose.lie.<k>.kurz) liegt immer vorn, egal in welcher
// Reihenfolge S.chars steht; beide Decken enden vor dem Fußteil (x + 40).
test('Doppelbett: Platz 2 liegt vorn (kurze Decke), Decken bleiben im Bett, unabhängig von S.chars', () => {
  const g2 = H.game({ packs: [], seed: 1 });
  const P2 = g2.PS, S2 = g2.S;
  const o = S2.objects.find((x) => x.type === 'bed_double');
  const mama = P2.Sim.findChar(S2, 'mama'), papa = P2.Sim.findChar(S2, 'papa');
  P2.Sim._internal.beginUse(S2, mama, o.id, 0, true);
  P2.Sim._internal.beginUse(S2, papa, o.id, 1, true);
  const k = 'k' + P2.Sim.metricsOf(papa).hw;
  for (const order of [['mama', 'papa'], ['papa', 'mama']]) {
    S2.chars.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const cc = P2.Debug.countingContext({ sprites: true, log: true });
    P2.Art.begin(cc, H.VIEW);
    for (const c of S2.chars) if (order.indexOf(c.id) >= 0) P2.Art.drawChar(S2, c);
    const decken = cc.sprites.filter((n) => /^pose\.lie\./.test(n));
    assert.strictEqual(decken[decken.length - 1], 'pose.lie.' + k + '.kurz', order.join(',') + ': ' + decken.join(','));
    assert.strictEqual(cc.sprites[cc.sprites.length - 1].indexOf('fig.'), 0, 'zuletzt Kopf von Platz 2');
    for (const l of cc.log.filter((x) => /^I pose\.lie\./.test(x))) {
      const [, , x, , w] = l.split(' ');
      assert.ok(Number(x) + Number(w) <= o.x + 40, 'Decke endet vor dem Fußteil: ' + l);
    }
  }
  // allein auf Platz 2: auch im Bett
  P2.Sim._internal.finishUse(S2, mama);
  const cc = P2.Debug.countingContext({ sprites: true, log: true });
  P2.Art.begin(cc, H.VIEW);
  P2.Art.drawChar(S2, papa);
  const l = cc.log.find((x) => /^I pose\.lie\./.test(x));
  const [, , x, , w] = l.split(' ');
  assert.ok(Number(x) + Number(w) <= o.x + 40, l);
});

test('Schornsteinrauch: runde Wölkchen ort.zuhause.rauch.* statt Rechtecken', () => {
  const L = PS.Loc.get('zuhause');
  for (const time of [0, 0.7, 1.6, 2.2]) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
    L.backdropDyn(PS.Art, Object.assign({}, S, { time }), Object.assign({ loc: 'zuhause' }, H.VIEW));
    const rauch = cc.sprites.filter((n) => /^ort\.zuhause\.rauch\.(klein|mittel|gross)$/.test(n));
    assert.strictEqual(rauch.length, 3, String(time));
    assert.strictEqual(cc.counts.fillRect, 0, 'kein Rechteck-Rauch');
  }
});
