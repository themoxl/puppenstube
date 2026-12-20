// Tests für das Pack „Planschen & Schaumbad“ (wasserspass) auf core-v2 (Kern-API 2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'wasserspass', T = (n) => ID + ':' + n;

function spiel(opts) { return H.game(Object.assign({ packs: [ID], seed: 1 }, opts)); }
const neu = (g, n, level, x) => g.PS.World.addObject(g.S, { type: T(n), loc: 'zuhause', level, x });
const wanne = (g) => g.PS.Sim.findObj(g.S, 'badewanne');     // ersetzt über placements.replace
const tippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
const typ = (g, n) => g.PS.R.types[T(n)];
const api = (g) => g.PS.Packs.def(ID).api;
const fehler = (g) => Array.from(g.PS.Packs.errors(), (e) => e.id + ': ' + e.msg);
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);
const GRUND = { on: false, t: 0, open: 0, wiggle: 0, v: 0 };
const rein = (x) => JSON.parse(JSON.stringify(x));   // Objekte aus dem vm-Kontext vergleichbar machen

test('Pack aktiviert: Typen mit tap, Posen, Hand-Dinge, Töne, Partikel, Wanne ersetzt die Badewanne', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  assert.deepStrictEqual(fehler(g), []);
  const R = g.PS.R;
  for (const n of ['becken', 'rasensprenger', 'wasserrutsche', 'liegestuhl', 'sonnenschirm', 'wanne', 'quietscheente', 'badebombe', 'schaumbad']) {
    const t = R.types[T(n)];
    assert.ok(t, n);
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) assert.ok(R.poses[t.use.pose], n + ': Pose ' + t.use.pose);
  }
  for (const n of ['quietscheente', 'badebombe', 'schaumbad']) {
    assert.ok(R.items[T(n)], n);
    assert.ok(R.poses[R.items[T(n)].use.pose], n + ': Pose');
    assert.ok(R.types[T(n)].tags.includes('ding'), n + ': Tag ding');
  }
  for (const s of ['pool_splash', 'pool_fill', 'water_sprinkler', 'water_slide', 'bath_duck', 'bath_fizz', 'bath_foam', 'chair_fold', 'umbrella_spin']) {
    assert.ok(g.PS.audio.has(T(s)), s);
  }
  for (const p of ['tropfen', 'schaum', 'sprudel']) assert.ok(R.particles[T(p)], p);
  const pl = g.PS.Packs.def(ID).placements.find((p) => p.replace === 'badewanne');
  assert.strictEqual(pl.type, T('wanne'));
  assert.deepStrictEqual(rein(typ(g, 'wanne').tags.slice(0, 3)), ['wanne', 'bad', 'waschen'], 'Tags wie die alte Wanne');
  assert.strictEqual(wanne(g).type, T('wanne'));
  assert.strictEqual(wanne(g).base, 'tub');
  assert.ok(!g.S.objects.some((o) => o.type === T('becken')), 'kein fester Platz im Garten');
});

test('Zeichnen: volle Zustände, Posen, Schichten und Partikel im Budget, ohne Zufall und NaN (HD: Zeichenaufrufe)', () => {
  const g = spiel(), P = g.PS;
  const voll = {
    becken: [{ wasser: 1, wiggle: 1 }, { wasser: 0.3 }, { wasser: 0 }],
    rasensprenger: [{ on: true }],
    wasserrutsche: [{ glanz: g.S.time - 0.5 }],
    liegestuhl: [{ zu: false }, { zu: true }],
    sonnenschirm: [{ dreh: g.S.time + 2 }],
    wanne: [{ on: true, schaum: 3, ente: 1, farbe: 2, sprudel: g.S.time + 3 }, { on: true, schaum: 2 }],
    quietscheente: [{ wiggle: 1 }], badebombe: [{ wiggle: 1 }], schaumbad: [{ wiggle: 1 }],
  };
  for (const n of Object.keys(voll)) {
    for (const st of voll[n]) {
      for (const night of [false, true]) {
        const r = g.draw(T(n), { state: Object.assign({}, GRUND, typ(g, n).state, st), night });
        const n0 = r.fillRect + r.drawImage;                    // HD (plan/04 §9.2): ≤ 12 Aufrufe je Objekt mit sprite
        assert.ok(r.drawImage > 0 && n0 <= 12, n + ': ' + r.fillRect + ' Rechtecke, ' + r.drawImage + ' Bilder');
        assert.deepStrictEqual(r.missing, [], n);
        assert.strictEqual(r.rngCalls, 0, n);
        assert.strictEqual(r.nan, 0, n);
      }
    }
  }
  // Posen mit eigener Zeichnung, Figuren-Schichten, Hand-Dinge, Partikel: mit Zähl-Kontext direkt
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, H.VIEW);
  const kind = figur(g, 'kind');
  kind.ext = { [ID]: { mantel: 10, schaum: 0, frisur: 3 } };
  const F = { x: 100, y: 120, bx: 96, bw: 7, bh: 5, lh: 4, hw: 9, hh: 8, bodyTop: 110, headTop: 103, armL: 1, armR: 0, sitting: false };
  // Zeichenaufrufe (fillRect + drawImage), ohne Zufall
  const zaehle = (fn) => {
    const a = cc.counts.fillRect + cc.counts.drawImage, r0 = P.U.rngCalls();
    fn();
    assert.strictEqual(P.U.rngCalls(), r0);
    return cc.counts.fillRect + cc.counts.drawImage - a;
  };
  for (let v = 0; v < 4; v++) {
    kind.ext[ID].frisur = v;
    assert.ok(zaehle(() => P.R.poses[T('baden')].draw(g.S, kind, F)) <= 60);
    assert.strictEqual(zaehle(() => P.R.poses[T('baden')].overlay(g.S, kind, F)), 1, 'Schaumfrisur als Bild');
  }
  for (const l of P.R.charLayers.filter((x) => x.id.indexOf(ID) === 0)) {
    assert.strictEqual(l.when(kind), true, l.id);
    assert.ok(zaehle(() => l.draw(g.S, kind, F)) <= 20, l.id);
  }
  kind.ext[ID] = { mantel: 0, schaum: 5, frisur: 1 };
  assert.ok(zaehle(() => P.R.charLayers.find((x) => x.id === T('kopfschmuck')).draw(g.S, kind, F)) > 0);
  for (const n of ['quietscheente', 'badebombe', 'schaumbad']) assert.ok(zaehle(() => P.R.items[T(n)].draw(100, 100, -1)) <= 12, n);
  for (const n of ['tropfen', 'schaum', 'sprudel']) assert.ok(zaehle(() => P.R.particles[T(n)](P.Art, { color: null }, 50, 50)) <= 3, n);
  for (const n of ['rutschen', 'sprengerlauf']) assert.strictEqual(P.R.poses[T(n)].anchor(g.S, kind, null), null, n + ': ohne Objekt');
  assert.strictEqual(cc.counts.nan, 0);
});

// HD (plan/04 §5, §9): Bilder aus src/packs/15-wasserspass/art/wasserspass.json, Prüfstand mit Schein-Bildern
const W = (n) => T(n);                                    // Typ-Frames tragen den Typnamen samt Präfix
const namenGleich = (ist, soll, was) => {
  const ok = ist.length === soll.length && soll.every((s) => ist.some((n) => (s instanceof RegExp ? s.test(n) : n === s)));
  assert.ok(ok, was + ': ' + JSON.stringify(ist) + ' statt ' + soll.map(String).join(', '));
};
// Objekt wie im Prüfstand zeichnen, aber mit eigenem Objekt (z. B. besetzt): gezeichnete Frames und Zähler
function zeichneObjekt(g, o, night) {
  const P = g.PS, cc = P.Debug.countingContext({ sprites: true }), m0 = H.missingNow(P);
  P.Art.begin(cc, H.VIEW);
  P.Art.drawObject(g.S, o, !!night);
  return { sprites: Array.from(new Set(cc.sprites)), fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage, missing: H.missingSince(P, m0) };
}

test('HD: jeder Typ zeichnet über sprite, Zustand → Frame wie die alte draw, keine fehlenden Frames', () => {
  const g = spiel(), P = g.PS, t0 = g.S.time;
  const eigene = Object.keys(P.R.types).filter((n) => n.indexOf(ID + ':') === 0);
  assert.strictEqual(eigene.length, 9);
  for (const n of eigene) assert.ok(P.R.types[n].sprite, n + ': sprite fehlt');
  const faelle = [
    ['becken', { wasser: 0 }, [W('becken.leer')]],
    ['becken', { wasser: 0.04, wiggle: 1 }, [W('becken.leer')]],
    ['becken', { wasser: 0.3 }, [/^wasserspass:becken\.halb\.[0-3]$/]],
    ['becken', { wasser: 1, wiggle: 1 }, [/^wasserspass:becken\.voll\.[0-3]$/, 'p.wasserspass:tropfen']],
    ['rasensprenger', {}, [W('rasensprenger.aus')]],
    ['rasensprenger', { on: true }, [/^wasserspass:rasensprenger\.an\.[0-3]$/]],
    ['wasserrutsche', {}, [W('wasserrutsche')]],
    ['wasserrutsche', { glanz: t0 - 0.5 }, [W('wasserrutsche'), 'p.wasserspass:glitzer']],
    ['liegestuhl', { zu: false }, [W('liegestuhl.offen')]],
    ['liegestuhl', { zu: true }, [W('liegestuhl.zu')]],
    ['sonnenschirm', {}, [W('sonnenschirm')]],
    ['sonnenschirm', { dreh: t0 + 2 }, [/^wasserspass:sonnenschirm\.dreh\.[0-4]$/]],
    ['wanne', {}, [W('wanne.leer')]],
    ['wanne', { on: true }, [W('wanne.voll.klar'), /^wasserspass:wanne\.strahl\.[01]$/]],
    ['wanne', { on: true, schaum: 1, farbe: 1 }, [W('wanne.voll.rosa'), /^wasserspass:wanne\.strahl\.[01]$/, W('wanne.schaum1'), 'p.wasserspass:blase']],
    ['wanne', { on: true, schaum: 3, ente: 1, farbe: 2, sprudel: t0 + 3 },
      [W('wanne.voll.lila'), /^wasserspass:wanne\.strahl\.[01]$/, W('wanne.schaum3'), 'p.wasserspass:blase', 'p.wasserspass:sprudel.1', W('wanne.ente')]],
    ['wanne', { ente: 1, farbe: 3 }, [W('wanne.leer'), W('wanne.ente')]],
    ['quietscheente', {}, [W('quietscheente')]],
    ['quietscheente', { wiggle: 1 }, [W('quietscheente.wackel')]],
    ['badebombe', {}, [W('badebombe')]],
    ['badebombe', { wiggle: 1 }, [/^wasserspass:badebombe\.wackel\.[0-2]$/]],
    ['schaumbad', {}, [W('schaumbad')]],
    ['schaumbad', { wiggle: 1 }, [/^wasserspass:schaumbad\.wackel\.[0-2]$/]],
  ];
  for (const [n, st, soll] of faelle) {
    for (const night of [false, true]) {
      const r = g.draw(T(n), { state: Object.assign({}, GRUND, typ(g, n).state, st), night });
      const was = n + ' ' + JSON.stringify(st) + (night ? ' Nacht' : '');
      assert.deepStrictEqual(r.missing, [], was);
      namenGleich(r.sprites, soll, was);
      assert.ok(r.fillRect <= (n === 'wasserrutsche' ? 1 : 0), was + ': ' + r.fillRect + ' Rechtecke');
      assert.ok(r.fillRect + r.drawImage <= 12, was);
      assert.strictEqual(r.rngCalls, 0, was);
      assert.strictEqual(r.nan, 0, was);
    }
  }
  // besetzte Wanne: voll ohne Strahl, Schaumberg mit freier Mitte für den Kopf
  const w = wanne(g);
  Object.assign(w.state, { on: false, schaum: 2, farbe: 0, ente: 0, sprudel: 0 });
  w.occ = ['kind'];
  const r = zeichneObjekt(g, w);
  assert.deepStrictEqual(r.missing, []);
  namenGleich(r.sprites, [W('wanne.voll.klar'), W('wanne.schaum2.frei'), 'p.wasserspass:blase'], 'besetzte Wanne');
  w.occ = [null];
  // Animationen laufen über die frameTags der Datei (Dauern wie die alte draw)
  const sp = (n, st, time) => typ(g, n).sprite({ type: T(n), state: Object.assign({}, GRUND, typ(g, n).state, st) }, { time }, false);
  assert.deepStrictEqual([0, 0.6, 1.1, 1.6, 2.1].map((t) => sp('becken', { wasser: 1 }, t)),
    [0, 1, 2, 3, 0].map((k) => W('becken.voll.' + k)), 'Wellen 2 Hz');
  assert.deepStrictEqual([0.08, 0.25, 0.42, 0.59, 0.76, 0.92].map((t) => sp('sonnenschirm', { dreh: 9 }, t)),
    [0, 1, 2, 3, 4, 0].map((k) => W('sonnenschirm.dreh.' + k)), 'Schirm 6 Bilder/s');
  assert.strictEqual(sp('sonnenschirm', { dreh: 1 }, 1), W('sonnenschirm'), 'nach dem Drehen still');
  assert.deepStrictEqual([0, 0.13, 0.26].map((t) => sp('badebombe', { wiggle: 1 }, t)), [0, 1, 2].map((k) => W('badebombe.wackel.' + k)));
  assert.strictEqual(sp('rasensprenger', { on: true }, 0.05), W('rasensprenger.an.1'));
});

test('HD: Bilder sitzen wie die alte Zeichnung (Anker unten links bzw. Anker-Slice)', () => {
  const g = spiel(), P = g.PS;
  const lage = (n, st) => {
    const o = { id: 'probe', type: T(n), loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({}, GRUND, typ(g, n).state, st) };
    const cc = P.Debug.countingContext({ log: true });
    P.Art.begin(cc, H.VIEW);
    P.Art.drawObject(g.S, o, false);
    return { r: P.Loc.of(o).objRect(o), log: Array.from(cc.log).filter((l) => l[0] === 'I') };
  };
  let { r, log } = lage('becken', { wasser: 0 });
  assert.deepStrictEqual(log, ['I ' + W('becken.leer') + ' ' + r.x + ' ' + r.y + ' 34 10 1 '], 'deckt genau objRect');
  ({ r, log } = lage('wanne', {}));
  assert.deepStrictEqual(log, ['I ' + W('wanne.leer') + ' ' + r.x + ' ' + (r.y - 10) + ' 34 24 1 '], 'Wanne: Hahn ragt 10 px hoch');
  ({ r, log } = lage('rasensprenger', { on: true }));
  assert.strictEqual(log.length, 1);
  assert.match(log[0], new RegExp(' ' + (r.x - 25) + ' ' + (r.y + 10 - 25) + ' 60 25 1 $'), 'Bögen ragen über (Pivot 50, 50)');
  ({ r, log } = lage('sonnenschirm', {}));
  assert.deepStrictEqual(log, ['I ' + W('sonnenschirm') + ' ' + r.x + ' ' + (r.y - 1) + ' 20 29 1 '], 'Schirmspitze 1 px über dem Rechteck');
});

test('HD: Hand-Dinge, Partikel, Symbol, Vorschau, Badepose und Figuren-Schichten zeichnen Bilder', () => {
  const g = spiel(), P = g.PS, S = g.S;
  const cc = P.Debug.countingContext({ sprites: true });
  P.Art.begin(cc, H.VIEW);
  const m0 = H.missingNow(P);
  const bilder = (fn) => {
    const f0 = cc.counts.fillRect, i0 = cc.counts.drawImage;
    cc.sprites.length = 0;
    fn();
    assert.strictEqual(cc.counts.fillRect - f0, 0, 'keine Rechtecke');
    return { n: cc.counts.drawImage - i0, names: Array.from(cc.sprites) };
  };
  // Hand-Dinge: item.<name> mit Anker-Slice (Handpunkt), für 41-figuren auch als items.sprite
  for (const n of ['quietscheente', 'badebombe', 'schaumbad']) {
    const it = P.R.items[T(n)];
    assert.strictEqual(it.sprite, 'item.' + T(n));
    assert.ok(P.Sprites.frame(it.sprite).pivot, n + ': Anker');
    assert.deepStrictEqual(bilder(() => it.draw(100, 100, 1)).names, ['item.' + T(n)], n);
    assert.strictEqual(bilder(() => it.draw(100, 100, -1)).n, 1, n + ' gespiegelt');
  }
  // Partikel (Funktion mit Bild, ≤ 3 Aufrufe), Sprudel je Bombenfarbe
  for (const [n, name] of [['tropfen', 'p.wasserspass:tropfen'], ['schaum', 'p.wasserspass:schaum'], ['sprudel', 'p.wasserspass:sprudel.0']]) {
    assert.deepStrictEqual(bilder(() => P.R.particles[T(n)](P.Art, { x: 50.3, y: 40.6, color: null }, 50, 41)).names, [name], n);
  }
  // Symbol im Miteinander-Rad: icon.wasserspass:tropfen (A.icon nimmt das Bild von selbst)
  assert.deepStrictEqual(bilder(() => P.Art.icon(T('tropfen'), 10, 10)).names, ['icon.' + T('tropfen')]);
  // Vorschaubilder der Kiste
  assert.deepStrictEqual(bilder(() => typ(g, 'becken').thumb(0, 0, { w: 40, h: 30 })).names, [W('becken.voll.0')]);
  assert.deepStrictEqual(bilder(() => typ(g, 'wasserrutsche').thumb(0, 0, { w: 48, h: 30 })).names, [W('wasserrutsche')]);
  // Badepose: Schaumfrisur je Kopfklasse als Bild (overlay), Schultern und Kopf für 41-figuren (sprite, head)
  const kind = figur(g, 'kind'), pose = P.R.poses[T('baden')];
  const F = { x: 100, y: 120, t: 0.4, bx: 96, bw: 7, bh: 5, lh: 4, hw: 9, hh: 8, bodyTop: 110, headTop: 103, armL: 1, armR: 0, sitting: false };
  for (const [hw, k] of [[8, 'k8'], [9, 'k9'], [10, 'k10']]) {
    const Fk = Object.assign({}, F, { hw });
    assert.strictEqual(pose.sprite(kind, S, Fk), 'pose.' + T('baden.' + k));
    const h = pose.head(kind, Fk);
    assert.strictEqual(h.x, 100 - Math.floor(hw / 2));
    assert.ok(h.y === 120 - 8 - 14 || h.y === 120 - 8 - 13, 'Kopf wippt nur nach unten: ' + h.y);
    for (let v = 0; v < 4; v++) {
      kind.ext = { [ID]: { mantel: 0, schaum: 0, frisur: v } };
      assert.deepStrictEqual(bilder(() => pose.overlay(S, kind, Fk)).names, ['fig.kopf.' + k + '.' + T('schaum.' + v)]);
    }
  }
  assert.strictEqual(pose.sprite(kind, S, Object.assign({}, F, { hw: 11 })), null, 'unbekannte Kopfklasse: alte draw');
  // Figuren-Schichten: Bademantel (auch als charLayers.sprite), Ärmel je Seite, Turban, Schaumfrisur
  const schicht = (id) => P.R.charLayers.find((l) => l.id === T(id));
  kind.ext = { [ID]: { mantel: 10, schaum: 0, frisur: 2 } };
  assert.strictEqual(schicht('mantel').sprite(kind, S, F), 'fig.rumpf.b7x5.' + T('mantel'));
  assert.deepStrictEqual(bilder(() => schicht('mantel').draw(S, kind, F)).names, ['fig.rumpf.b7x5.' + T('mantel')]);
  const Fs = Object.assign({}, F, { sitting: true });
  assert.deepStrictEqual(bilder(() => schicht('mantel').draw(S, kind, Fs)).names, ['fig.rumpf.b7x5.' + T('mantel.sitz')]);
  assert.deepStrictEqual(bilder(() => schicht('aermel').draw(S, kind, F)).names,
    ['fig.arm.b7x5.' + T('aermel.1.l'), 'fig.arm.b7x5.' + T('aermel.0.r')]);
  assert.deepStrictEqual(bilder(() => schicht('kopfschmuck').draw(S, kind, F)).names, ['fig.kopf.k9.' + T('turban')]);
  kind.ext[ID] = { mantel: 0, schaum: 5, frisur: 1 };
  assert.deepStrictEqual(bilder(() => schicht('kopfschmuck').draw(S, kind, F)).names, ['fig.kopf.k9.' + T('schaum.1')]);
  // alle Rumpf- und Kopfklassen der Lebensstufen haben ihre Frames
  for (const st of Object.keys(P.R.stages)) {
    const m = P.Life.metrics ? P.Life.metrics(Object.assign({}, kind, { stage: st })) : null;
    if (!m || !m.bw) continue;
    const b = 'b' + m.bw + 'x' + m.bh, k = 'k' + m.hw;
    for (const n of ['fig.rumpf.' + b + '.' + T('mantel'), 'fig.rumpf.' + b + '.' + T('mantel.sitz'), 'fig.arm.' + b + '.' + T('aermel.0.l'),
      'fig.arm.' + b + '.' + T('aermel.1.r'), 'fig.kopf.' + k + '.' + T('turban'), 'fig.kopf.' + k + '.' + T('schaum.3'), 'pose.' + T('baden.' + k)]) {
      assert.ok(P.Sprites.has(n), st + ': ' + n);
    }
  }
  assert.deepStrictEqual(H.missingSince(P, m0), []);
  assert.strictEqual(cc.counts.nan, 0);
});

// Lage eines Bilds im Zeichenprotokoll (logische px): erste Zeile 'I <name> x y w h …'
function lage(log, name) {
  const l = log.find((s) => s.startsWith('I ' + name + ' '));
  if (!l) return null;
  const p = l.split(' ');
  return { x: +p[2], y: +p[3], w: +p[4], h: +p[5] };
}

test('HD: Turban und Schaumfrisur über charLayers.sprite, Pivot Kopfmitte oben wie die Kern-Köpfe, auch in der Wanne', () => {
  const g = spiel(), P = g.PS, S = g.S;
  const schicht = P.R.charLayers.find((l) => l.id === T('kopfschmuck'));
  assert.strictEqual(typeof schicht.sprite, 'function', 'Kern setzt den Kopfschmuck (plan/04 §6.2)');
  const c = figur(g, 'mama');
  let n = 0;
  for (const st of Object.keys(P.R.stages)) {
    const k = 'k' + P.R.stages[st].hw;
    for (const [e, teil] of [[{ mantel: 10, schaum: 0, frisur: 0 }, 'turban'], [{ mantel: 0, schaum: 5, frisur: 2 }, 'schaum.2'],
      [{ mantel: 0, schaum: 5, frisur: 7 }, 'schaum.3']]) {
      c.stage = st; c.pose = 'idle'; c.item = null; c.anim = 0.3;
      c.ext = { [ID]: Object.assign({}, e) };
      const name = 'fig.kopf.' + k + '.' + T(teil), fr = P.Sprites.frame(name);
      assert.ok(fr.pivot && fr.px === fr.sw / 2, name + ': Pivot Kopfmitte, Rand links = rechts');
      for (const dir of [1, -1]) {
        c.dir = dir;
        const cc = P.Debug.countingContext({ log: true });
        P.Art.begin(cc, H.VIEW);
        P.Art.drawChar(S, c);
        const kopf = lage(cc.log, 'fig.kopf.' + k), h = lage(cc.log, name), kf = P.Sprites.frame('fig.kopf.' + k);
        const what = st + ' / ' + teil + ' / ' + dir;
        assert.ok(kopf && h, what + ': Kopf und Kopfschmuck gezeichnet');
        assert.strictEqual(h.x + fr.px / 2, kopf.x + kf.px / 2, what + ': mittig auf dem Kopf');
        assert.strictEqual(h.y + fr.py / 2, kopf.y + kf.py / 2, what + ': Pivot auf der Kopfoberkante');
        n++;
      }
    }
  }
  assert.ok(n >= 6 * 3 * 2);
  // Rückfall ohne Figuren-Bilder (draw) und Badepose (overlay): dasselbe Bild an der Kopfmitte
  const F = { x: 100, y: 120, t: 0.4, bx: 96, bw: 7, bh: 5, lh: 4, hw: 9, hh: 8, bodyTop: 110, headTop: 103, armL: 1, armR: 0, sitting: false };
  const bad = P.R.poses[T('baden')];
  for (const hw of [8, 9, 10]) {
    const Fk = Object.assign({}, F, { hw, hh: hw - 1, dir: 1 });
    c.ext = { [ID]: { mantel: 0, schaum: 5, frisur: 1 } };
    for (const [was, f, y0] of [['draw', () => schicht.draw(S, c, Fk), Fk.headTop],
      ['baden', () => bad.overlay(S, c, Fk), bad.head(c, Fk).y]]) {
      const name = 'fig.kopf.k' + hw + '.' + T('schaum.1'), fr = P.Sprites.frame(name);
      const cc = P.Debug.countingContext({ log: true });
      P.Art.begin(cc, H.VIEW);
      f();
      const h = lage(cc.log, name);
      assert.ok(h, was + ' / ' + hw + ': ' + cc.log.join(' | '));
      assert.strictEqual(h.x + fr.px / 2, Fk.x - Math.floor(hw / 2) + hw / 2, was + ' / ' + hw + ': Kopfmitte');
      assert.strictEqual(h.y + fr.py / 2, y0, was + ' / ' + hw + ': Kopfoberkante');
    }
  }
});

test('HD-Rückfall: ohne Bilddaten zeichnet der alte Code (Mischbetrieb)', () => {
  const g = spiel({ art: false }), P = g.PS;
  assert.deepStrictEqual(fehler(g), []);
  for (const n of ['becken', 'rasensprenger', 'wasserrutsche', 'liegestuhl', 'sonnenschirm', 'wanne', 'quietscheente', 'badebombe', 'schaumbad']) {
    const r = g.draw(T(n), { state: Object.assign({}, GRUND, typ(g, n).state, { on: true, wasser: 1, schaum: 2, wiggle: 1 }) });
    assert.ok(r.fillRect > 0 && r.fillRect <= 60 && r.drawImage === 0, n + ': ' + r.fillRect + '/' + r.drawImage);
  }
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, H.VIEW);
  const kind = figur(g, 'kind');
  kind.ext = { [ID]: { mantel: 10, schaum: 0, frisur: 3 } };
  const F = { x: 100, y: 120, t: 0, bx: 96, bw: 7, bh: 5, lh: 4, hw: 9, hh: 8, bodyTop: 110, headTop: 103, armL: 1, armR: 0, sitting: false };
  for (const l of P.R.charLayers.filter((x) => x.id.indexOf(ID) === 0)) l.draw(g.S, kind, F);
  P.R.poses[T('baden')].overlay(g.S, kind, F);
  for (const n of ['quietscheente', 'badebombe', 'schaumbad']) P.R.items[T(n)].draw(100, 100, 1);
  for (const n of ['tropfen', 'schaum', 'sprudel']) P.R.particles[T(n)](P.Art, { color: null }, 50, 50);
  typ(g, 'becken').thumb(0, 0, { w: 40, h: 30 });
  typ(g, 'wasserrutsche').thumb(0, 0, { w: 48, h: 30 });
  assert.strictEqual(cc.counts.drawImage, 0);
  assert.ok(cc.counts.fillRect > 20);
  assert.strictEqual(cc.counts.nan, 0);
});

test('Antippen: jedes Ding reagiert, Wanne wechselt durch die Schaumstufen', () => {
  const g = spiel(), S = g.S;
  const teilchen = () => S.particles.length;
  const b = neu(g, 'becken', 0, 4);
  tippen(g, b);
  assert.ok(b.state.wiggle > 0, 'Becken plätschert');
  b.state.wasser = 0.1;
  tippen(g, b);
  assert.strictEqual(b.state.wasser, 1, 'leeres Becken füllt sich');
  const sp = neu(g, 'rasensprenger', 0, 470);
  tippen(g, sp);
  assert.ok(sp.state.on && sp.state.bis > S.time, 'Wasserbögen');
  tippen(g, sp);
  assert.strictEqual(sp.state.on, false, 'noch einmal: aus');
  const ru = neu(g, 'wasserrutsche', 0, 380);
  tippen(g, ru);
  assert.strictEqual(ru.state.glanz, S.time, 'Glitzer läuft');
  const li = neu(g, 'liegestuhl', 0, 10);
  tippen(g, li);
  assert.strictEqual(li.state.zu, true, 'klappt zu');
  tippen(g, li);
  assert.strictEqual(li.state.zu, false, 'klappt auf');
  const sch = neu(g, 'sonnenschirm', 0, 14);
  tippen(g, sch);
  assert.ok(sch.state.dreh > S.time, 'dreht sich');
  const w = wanne(g), stufen = [];
  for (let i = 0; i < 5; i++) { tippen(g, w); stufen.push(w.state.schaum); }
  assert.ok(w.state.on);
  assert.deepStrictEqual(stufen, [1, 2, 3, 1, 2], 'Schaum wächst, dann Blubb');
  for (const n of ['quietscheente', 'badebombe', 'schaumbad']) {
    const o = neu(g, n, 0, 200);
    const vorher = teilchen();
    tippen(g, o);
    assert.ok(o.state.wiggle > 0 && teilchen() > vorher, n);
  }
});

test('Benutzen über Cmd.use: planschen, rutschen, durch den Sprenger, baden, dösen', () => {
  const faelle = [['becken', 'kind', 0, 4, 'fun'], ['wasserrutsche', 'kind', 0, 380, 'fun'], ['rasensprenger', 'kind', 0, 470, 'fun'],
    ['wanne', 'kind', 1, 302, 'hygiene'], ['liegestuhl', 'mama', 0, 400, 'energy']];
  for (const [n, wer, level, x, need] of faelle) {
    const g = spiel();
    const o = n === 'wanne' ? wanne(g) : neu(g, n, level, x);
    const c = figur(g, wer);
    for (const k of Object.keys(c.needs)) c.needs[k] = 80;
    c.needs[need] = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), n);
    g.run(45);
    assert.ok(c.needs[need] > 30, n + ': ' + need + ' ' + c.needs[need].toFixed(1));
    g.check();
  }
});

test('Benutzen-Hooks: Wasser schwappt, Regenbogen, Schaumfrisur wechselt, danach Bademantel', () => {
  const g = spiel(), S = g.S, P = g.PS;
  const kind = figur(g, 'kind'), b = neu(g, 'becken', 0, 4);
  const bu = typ(g, 'becken').use, regen = [];
  P.on(T('regenbogen'), (e) => regen.push(e.c.id));
  for (let i = 0; i < 10; i++) bu.end(S, kind, b, false);
  assert.ok(Math.abs(b.state.wasser) < 1e-9, 'leer geplanscht');
  assert.strictEqual(S.ext[ID].platscher, 10);
  assert.deepStrictEqual(regen, ['kind'], 'beim zehnten Mal Regenbogen');
  assert.ok(bu.rateMod(S, kind, b) < 1, 'ohne Wasser macht es weniger Spaß');
  const w = wanne(g), wu = typ(g, 'wanne').use, frisuren = [];
  for (let i = 0; i < 4; i++) { wu.start(S, kind, w); frisuren.push(api(g).frisur(kind)); wu.end(S, kind, w, false); }
  assert.deepStrictEqual(frisuren, [1, 2, 3, 0], 'jedes Bad eine andere Schaumfrisur');
  assert.strictEqual(S.ext[ID].baeder, 4);
  assert.strictEqual(kind.ext[ID].mantel, 45, 'Bademantel und Turban');
  const schicht = P.R.charLayers.find((l) => l.id === T('mantel'));
  assert.strictEqual(schicht.when(kind), true);
  kind.mode = 'use'; kind.use = { objId: w.id, slot: 0, t: 1, pose: T('baden') };
  assert.strictEqual(schicht.when(kind), false, 'in der Wanne zeichnet die Badepose selbst');
  kind.mode = 'idle'; kind.use = null;
  for (let i = 0; i < 50; i++) P.Packs.def(ID).tickSlow(S);
  assert.strictEqual(kind.ext[ID].mantel, 0, 'Bademantel läuft ab');
  assert.strictEqual(schicht.when(kind), false);
  // Wanne läuft ab, wenn niemand badet; Sprenger auch
  w.state.on = true; w.state.bis = S.time - 1;
  typ(g, 'wanne').tick(S, w, 0.1);
  assert.strictEqual(w.state.on, false);
});

test('Badedinge: auf die Wanne ziehen, aus der Hand benutzen, mit dem Ding in die Wanne', () => {
  const g = spiel(), S = g.S, P = g.PS, w = wanne(g);
  const ente = neu(g, 'quietscheente', 1, w.x + 10), bombe = neu(g, 'badebombe', 1, w.x + 4), flasche = neu(g, 'schaumbad', 1, w.x + 20);
  for (const o of [ente, bombe, flasche]) P.emit('objectMoved', { S, o });
  assert.strictEqual(w.state.ente, 1, 'Ente schwimmt');
  assert.strictEqual(w.state.farbe, 1, 'Bombe färbt das Wasser');
  assert.ok(w.state.sprudel > S.time, 'und sprudelt');
  assert.strictEqual(w.state.schaum, 3, 'Schaumbad: voller Schaumberg');
  assert.ok(flasche.x >= w.x + 34 || flasche.x + 10 <= w.x, 'Flasche steht daneben');
  assert.ok(w.state.on);
  // Schaumbad aus der Hand (nicht in der Wanne): Schaumfrisur
  const kind = figur(g, 'kind');
  P.emit('itemUsed', { S, c: kind, item: T('schaumbad'), t: 2.5, consumed: false });
  assert.strictEqual(kind.ext[ID].schaum, 30);
  assert.strictEqual(P.R.charLayers.find((l) => l.id === T('kopfschmuck')).when(kind), true);
  // Badebombe in der Wanne benutzt: nächste Farbe
  kind.mode = 'use'; kind.use = { objId: w.id, slot: 0, t: 1, pose: T('baden') };
  P.emit('itemUsed', { S, c: kind, item: T('badebombe'), t: 2.5, consumed: true });
  assert.strictEqual(w.state.farbe, 2);
  // fremde Dinge bleiben unberührt
  P.emit('itemUsed', { S, c: kind, item: 'kochen:kuchen', t: 1, consumed: true });
  assert.strictEqual(w.state.farbe, 2);
});

test('Figur mit Ente auf die Wanne gezogen: Ente hinein, dann baden', () => {
  const g = spiel(), S = g.S, P = g.PS, w = wanne(g), kind = figur(g, 'kind');
  assert.ok(P.Sim.give(S, kind, T('quietscheente')));
  assert.strictEqual(typ(g, 'wanne').receive(S, w, kind), false);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(w.state.ente, 1);
});

test('Aktionen: auffüllen, Sprenger an, mit Badeding in die Wanne (Pläne direkt)', () => {
  const g = spiel(), S = g.S, P = g.PS, A = P.R.actions;
  const ctx = (c) => ({ dl: 1, phase: 'tag', chars: S.chars, objects: S.objects,
    nearest(c2, pred, o) { return S.objects.find((x) => pred(x) && (!(o && o.free) || !x.occ || x.occ.some((s) => !s))) || null; } });
  const mama = figur(g, 'mama'), kind = figur(g, 'kind');
  const b = neu(g, 'becken', 0, 4), sp = neu(g, 'rasensprenger', 0, 470), w = wanne(g);
  assert.strictEqual(A[T('auffuellen')].plan(S, mama, ctx(mama)), null, 'volles Becken');
  b.state.wasser = 0;
  assert.deepStrictEqual(rein(A[T('auffuellen')].plan(S, mama, ctx(mama))), { score: 35, target: b.id });
  A[T('auffuellen')].done(S, mama, { obj: b.id }, false);
  assert.strictEqual(b.state.wasser, 1);
  const an = A[T('sprenger_an')].plan(S, mama, ctx(mama));
  assert.ok(an && an.target === sp.id && an.score > 0, 'Kinder da, Sprenger aus');
  A[T('sprenger_an')].done(S, mama, { obj: sp.id }, false);
  assert.ok(sp.state.on);
  assert.strictEqual(A[T('sprenger_an')].plan(S, mama, Object.assign(ctx(mama), { dl: 0.2 })), null, 'nachts nicht');
  assert.strictEqual(A[T('badespass')].plan(S, kind, ctx(kind)), null, 'ohne Badeding');
  kind.item = T('quietscheente');
  assert.deepStrictEqual(rein(A[T('badespass')].plan(S, kind, ctx(kind))), { score: 45, target: w.id });
});

test('Nassspritzen: Rad-Eintrag nur am Wasser, im Sommer auch von selbst', () => {
  const g = spiel(), S = g.S, P = g.PS, a = P.R.actions[T('nassspritzen')];
  assert.ok(P.R.icons[a.ring.icon], 'Symbol fürs Rad');
  assert.strictEqual(a.ring.on, 'char');
  const kind = figur(g, 'kind'), papa = figur(g, 'papa');
  kind.level = 0; kind.x = 20; kind.y = 190; papa.x = 30; papa.level = 0; papa.mode = 'idle';
  assert.strictEqual(a.ring.when(S, kind, papa), false, 'ohne Wasser in der Nähe nicht');
  neu(g, 'becken', 0, 4);
  assert.strictEqual(a.ring.when(S, kind, papa), true, 'am Planschbecken');
  const ctx = { dl: 1, chars: S.chars, objects: S.objects, nearest() { return null; } };
  assert.strictEqual(a.plan(S, kind, ctx), null, 'Frühling: nicht von selbst');
  S.day = 8;                                    // Sommer
  assert.deepStrictEqual(rein(a.plan(S, kind, ctx)), { score: 12, target: 'papa' });
  assert.ok(P.Sim.Autonomy.runAction(S, kind, T('nassspritzen'), 'papa', { fromUser: true }));
  g.run(4);
  assert.ok(P.Life.rel(S, kind, papa) > 0);
});

test('Autonomie: rank zeigt die eigenen Aktionen', () => {
  const g = spiel(), S = g.S;
  const b = neu(g, 'becken', 0, 4);
  b.state.wasser = 0; S.clock = 0.3;
  const mama = figur(g, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === T('auffuellen')));
  g.PS.Sim.Autonomy.runAction(S, mama, T('auffuellen'), b.id);
  g.run(30);
  assert.ok(b.state.wasser > 0.8);
});

test('Wetter und Jahreszeit: Regen füllt, im Winter leer; Elternschalter', () => {
  const g = spiel(), S = g.S, P = g.PS;
  const b = neu(g, 'becken', 0, 4), sp = neu(g, 'rasensprenger', 0, 470);
  b.state.wasser = 0.2; sp.state.on = true;
  P.emit('weatherChange', { S, weather: 'regen', prev: 'klar', intensity: 1 });
  assert.strictEqual(b.state.wasser, 1, 'Regen füllt');
  assert.strictEqual(sp.state.on, false, 'Sprenger hat Pause');
  S.day = 24;                                   // Tag 24: Winter (8 Tage je Jahreszeit)
  assert.strictEqual(P.Cal.season(S), 'winter');
  P.emit('dayStart', { S, day: 24, weekday: 3, workday: true });
  assert.strictEqual(b.state.wasser, 0, 'im Winter leer');
  assert.strictEqual(P.R.ui.settings[ID].winterLeer.default, true);
});

test('Spielstand: sanitize mit Unsinn, Figuren-Daten gesäubert, hin und zurück, Geld aus', () => {
  const g = spiel(), S = g.S, P = g.PS, def = P.Packs.def(ID);
  assert.deepStrictEqual(rein(def.save.sanitize({ platscher: 'viel', baeder: -3, rutscher: 2.7, sprenger: Infinity })), { platscher: 0, baeder: 0, rutscher: 2, sprenger: 0 });
  assert.deepStrictEqual(rein(def.save.sanitize(null)), { platscher: 0, baeder: 0, rutscher: 0, sprenger: 0 });
  assert.deepStrictEqual(rein(def.save.sanitize([1, 2])), { platscher: 0, baeder: 0, rutscher: 0, sprenger: 0 });
  const kind = figur(g, 'kind'), mama = figur(g, 'mama');
  kind.ext = { [ID]: { mantel: 'lang', schaum: -4, frisur: 99 } };
  mama.ext = { [ID]: [1, 2] };
  def.loaded(S);
  assert.deepStrictEqual(rein(kind.ext[ID]), { mantel: 0, schaum: 0, frisur: 3 });
  assert.deepStrictEqual(rein(mama.ext[ID]), { mantel: 0, schaum: 0, frisur: 0 });
  assert.deepStrictEqual(rein(S.ext[ID]), { platscher: 0, baeder: 0, rutscher: 0, sprenger: 0 });
  const b = neu(g, 'becken', 0, 4);
  b.state.wasser = 0.5;
  S.ext[ID].platscher = 7;
  g.roundtrip();
  // ohne geld (und ohne wetter, gefuehle): alles gratis, nichts geht kaputt
  assert.strictEqual(P.Wallet.enabled(S), false);
  assert.strictEqual(P.Wallet.price(T('becken')), 6);
  assert.strictEqual(P.Wallet.canPay(S, 6), true);
  assert.strictEqual(P.Wallet.price(T('wanne')), 0, 'Wanne ist Grundbedarf');
});

test('Spielstand v2: ohne das Pack laden und wieder mit', () => {
  const g = spiel(), S = g.S;
  const b = neu(g, 'becken', 0, 4);
  b.state.wasser = 0.5;
  S.ext[ID].platscher = 7;
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === T('becken')));
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].platscher, 7);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, b.id).state.wasser, 0.5);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, 'badewanne').type, T('wanne'));
});

test('Alles aufgestellt: 10 Minuten Leben und Fuzzing, Invarianten halten', () => {
  const g = spiel({ seed: 3 });
  neu(g, 'becken', 0, 4); neu(g, 'rasensprenger', 0, 470); neu(g, 'wasserrutsche', 0, 380);
  neu(g, 'liegestuhl', 0, 210); neu(g, 'sonnenschirm', 0, 236); neu(g, 'quietscheente', 1, 290);
  const w = wanne(g);
  g.run(600).check();
  g.fuzz(120, { checkEvery: 5 });
  w.state.on = false;
  g.roundtrip();
});

test('Nur ein Hut: Kochmütze nimmt den Turban ab (Bademantel bleibt), Bad nimmt die Kochmütze ab, unterwegs angezogen (QA)', () => {
  const g = H.game({ packs: ['kochen', ID, 'spielplatz'], seed: 1 }), S = g.S, P = g.PS;
  assert.deepStrictEqual(fehler(g), []);
  const papa = figur(g, 'papa'), w = wanne(g);
  const schicht = (id) => P.R.charLayers.find((l) => l.id === id);
  const huete = (c) => ['kochen:muetze', T('kopfschmuck')].filter((id) => schicht(id).when(c));
  // nach dem Bad: Bademantel und Turban
  typ(g, 'wanne').use.start(S, papa, w);
  typ(g, 'wanne').use.end(S, papa, w, false);
  assert.deepStrictEqual(huete(papa), [T('kopfschmuck')]);
  // er fängt an zu kochen: Kochmütze statt Turban, der Bademantel bleibt an
  const herd = S.objects.find((o) => o.type === 'kochen:herd');
  P.R.types[herd.type].use.start(S, papa, herd);
  assert.deepStrictEqual(huete(papa), ['kochen:muetze'], 'Kochmütze, kein Turban darunter');
  assert.strictEqual(schicht(T('mantel')).when(papa), true, 'Bademantel bleibt');
  // Mütze ab (Zeit um): der Turban kommt nicht wieder
  for (let i = 0; i < 20; i++) P.Packs.def('kochen').tickSlow(S);
  assert.deepStrictEqual(huete(papa), []);
  assert.strictEqual(schicht(T('mantel')).when(papa), true);
  // nach dem Kochen ins Bad: die Kochmütze kommt ab, der Turban ist wieder da
  P.R.types[herd.type].use.start(S, papa, herd);
  typ(g, 'wanne').use.start(S, papa, w);
  assert.deepStrictEqual(huete(papa), [], 'in der Wanne keine Kochmütze');
  typ(g, 'wanne').use.end(S, papa, w, false);
  assert.deepStrictEqual(huete(papa), [T('kopfschmuck')]);
  // Schaumfrisur aus der Flasche und Kochmütze: der neueste gewinnt
  const kind = figur(g, 'kind');
  P.emit('itemUsed', { S, c: kind, item: T('schaumbad'), t: 2.5, consumed: false });
  assert.deepStrictEqual(huete(kind), [T('kopfschmuck')]);
  P.R.types['kochen:herd'].use.start(S, kind, herd);
  assert.deepStrictEqual(huete(kind), ['kochen:muetze']);
  assert.strictEqual(kind.ext[ID].schaum, 0);
  P.emit('itemUsed', { S, c: kind, item: T('schaumbad'), t: 2.5, consumed: false });
  assert.deepStrictEqual(huete(kind), [T('kopfschmuck')]);
  // Speichern: turbanAb übersteht das Laden, Unsinn wird 1 bzw. fällt weg
  papa.ext[ID].turbanAb = 'ja';
  kind.ext[ID].turbanAb = 0;
  P.Packs.def(ID).loaded(S);
  assert.strictEqual(papa.ext[ID].turbanAb, 1);
  assert.ok(!('turbanAb' in kind.ext[ID]));
  // Mama reist im Bademantel los: unterwegs angezogen, Kochmütze auch ab
  const mama = figur(g, 'mama');
  typ(g, 'wanne').use.end(S, mama, w, false);
  P.Packs.api('kochen').muetzeAb(mama);
  assert.strictEqual(schicht(T('mantel')).when(mama), true);
  for (let i = 0; i < 50; i++) P.Packs.def(ID).tickSlow(S);
  assert.ok(!('turbanAb' in papa.ext[ID]), 'Bademantel abgelaufen: turbanAb fällt weg');
  typ(g, 'wanne').use.end(S, mama, w, false);
  assert.ok(P.Loc.travel(S, mama, 'spielplatz', {}));
  assert.strictEqual(schicht(T('mantel')).when(mama), false, 'kein Bademantel unterwegs');
  assert.deepStrictEqual(huete(mama), [], 'kein Turban unterwegs');
  g.run(2).check();
});
