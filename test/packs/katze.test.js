// Tests für das Kernpack 'katze' (Katze und Körbchen), HD-Einbau (plan/04 §5.4, §6.4, §9, H2 Teil 2):
// Körbchen und Katze zeichnen über ihre Bilder aus art/katze.json (Prüfstand: Schein-Bilder aus dem JSON,
// drawImage-Protokoll), ohne fehlende Frames, mit Spiegeln, Umfärben nach look.color und dem Rückfall auf die
// Rechteck-Zeichnung, solange kein Bild da ist.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const MODES = ['sleep', 'walk', 'sit', 'hop', 'held', 'fall', 'carried', 'follow'];
// 0 … 2,2 s in 50-ms-Schritten (deckt Lauf 4 × 100 ms und Wedeln 6 × 350 ms ab), dazu große Zeiten
const TIMES = Array.from({ length: 45 }, (_, i) => i * 0.05).concat([7.3, 123.45]);
const TAG_OF = { walk: 'tier.katze.lauf', sit: 'tier.katze.sitzwedeln' };
const FIXED = { sleep: 'tier.katze.schlaf', fall: 'tier.katze.steh' };
const expectFrame = (PS, mode, t) => FIXED[mode] || PS.Sprites.anim(TAG_OF[mode] || 'tier.katze.wedeln', t);

// vm-Kontext hat eigene Prototypen: über JSON vergleichen
const plain = (v) => JSON.parse(JSON.stringify(v));
function spiel(opts) { return H.game(Object.assign({ packs: [], seed: 1 }, opts || {})); }
// Katze in einem bestimmten Zustand (Kopie der echten, damit der Spielzustand unberührt bleibt)
function katze(g, extra) {
  const k = g.PS.Pets.find(g.S, 'katze');
  assert.ok(k, 'Katze im neuen Spiel');
  return Object.assign({}, k, { look: Object.assign({}, k.look) }, extra || {});
}
// Eine Katze in einen Zähl-Kontext zeichnen; je drawImage den Frame über PS.Sprites.identify (auch gespiegelt/umgefärbt)
function zeichne(g, pet) {
  const { PS, S } = g;
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  const orig = cc.drawImage, seen = [];
  cc.drawImage = function (img, sx, sy, sw) { seen.push(PS.Sprites.identify(img, sx, sy, sw)); return orig.apply(this, arguments); };
  const m0 = H.missingNow(PS), r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  PS.Pets.draw(S, pet);
  return { cc, seen, missing: H.missingSince(PS, m0), rng: PS.U.rngCalls() - r0 };
}

test('Registrierung: catbed mit sprite, Tierart katze mit sprite (Frame je Modus), alle Frames im Blatt', () => {
  const { PS } = spiel();
  assert.strictEqual(PS.TYPES.catbed.sprite, 'catbed');
  assert.strictEqual(typeof PS.TYPES.catbed.draw, 'function', 'draw bleibt als Rückfall bis H3');
  const sp = PS.R.species.katze;
  assert.strictEqual(typeof sp.sprite, 'function');
  assert.strictEqual(typeof sp.draw, 'function');
  assert.deepStrictEqual(plain(PS.Sprites.size('catbed')), { w: 32, h: 12 }, '2w × 2h');
  for (const n of ['tier.katze.steh', 'tier.katze.sitz', 'tier.katze.schlaf']) assert.ok(PS.Sprites.has(n), n);
  assert.strictEqual(PS.Sprites.tag('tier.katze.lauf').length, 4);
  assert.strictEqual(PS.Sprites.tag('tier.katze.wedeln').length, 6);
  assert.strictEqual(PS.Sprites.tag('tier.katze.sitzwedeln').length, 6);
  // Pivot = Fußpunkt (Mitte unten): HD-x 18 von 38, Unterkante
  const f = PS.Sprites.frame('tier.katze.steh');
  assert.deepStrictEqual(plain([f.sw, f.sh, f.px, f.py, f.pivot]), [38, 26, 18, 26, true]);
});

test('Körbchen zeichnet über sein Bild: ein drawImage, kein fillRect, nichts fehlt (Tag und Nacht, Wackeln)', () => {
  const g = spiel();
  for (const night of [false, true]) {
    const r = g.draw('catbed', { night });
    assert.deepStrictEqual(r.sprites, ['catbed'], 'Nacht ' + night);
    assert.deepStrictEqual(r.missing, []);
    assert.strictEqual(r.fillRect, 0);
    assert.strictEqual(r.drawImage, 1);
    assert.strictEqual(r.rngCalls, 0);
    assert.strictEqual(r.nan, 0);
  }
  const w = g.draw('catbed', { state: { wiggle: 1 } });
  assert.deepStrictEqual([w.sprites, w.fillRect, w.drawImage], [['catbed'], 0, 1]);
  // Lage: unten links auf (x, y + h) des Objekts, 16×6 logisch
  const { PS, S } = g;
  const o = PS.Sim.findObj(S, 'katzenkorb');
  const r = PS.Loc.of(o).objRect(o);
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawObject(S, o, false);
  assert.deepStrictEqual(plain(cc.log), ['I catbed ' + r.x + ' ' + r.y + ' 16 6 1 ']);
});

test('Katze zeichnet in jedem Modus, zu jeder Zeit und in beide Richtungen genau ein Bild, ohne fehlende Frames', () => {
  const g = spiel();
  const { PS } = g;
  const seenFrames = new Set();
  for (const mode of MODES) {
    for (const anim of TIMES) {
      for (const dir of [1, -1]) {
        const pet = katze(g, { mode, anim, dir });
        const want = expectFrame(PS, mode, anim);
        assert.strictEqual(PS.R.species.katze.sprite(pet, g.S), want, 'sprite() ' + mode + ' ' + anim);
        const r = zeichne(g, pet);
        const where = mode + ' t=' + anim + ' dir=' + dir;
        assert.deepStrictEqual(r.missing, [], where);
        assert.strictEqual(r.cc.counts.fillRect, 0, where + ': keine Rechtecke');
        assert.strictEqual(r.cc.counts.drawImage, 1, where);
        assert.strictEqual(r.cc.counts.nan, 0, where);
        assert.strictEqual(r.rng, 0, where + ': kein Spielzufall');
        assert.ok(r.seen[0], where + ': Frame erkannt');
        assert.strictEqual(r.seen[0].name, want, where);
        assert.strictEqual(r.seen[0].flip, dir < 0, where + ': gespiegelt nach Blickrichtung');
        assert.strictEqual(r.seen[0].pal, null, where + ': Grundfarbe ohne Umfärben');
        seenFrames.add(want);
      }
    }
  }
  // alle Frames des Blattes außer dem Körbchen und dem ruhigen Sitzen (Vertrags-Frame, = sitzwedeln.0) kommen vor
  const all = plain(PS.Sprites.names('tier.katze.')).filter((n) => n !== 'tier.katze.sitz');
  assert.strictEqual(all.length, 18);
  assert.deepStrictEqual(all.filter((n) => !seenFrames.has(n)), []);
});

test('Lage: Pivot auf dem Fußpunkt, gespiegelt um den Fußpunkt, Halbpixel-Raster', () => {
  const g = spiel();
  const pet = katze(g, { mode: 'fall', x: 120.3, y: 150, dir: 1 });
  assert.deepStrictEqual(plain(zeichne(g, pet).cc.log), ['I tier.katze.steh 111.5 137 19 13 1 ']);   // 120,5 − 18/2
  pet.dir = -1;
  const r = zeichne(g, pet);
  assert.strictEqual(r.cc.log.length, 1);
  assert.match(r.cc.log[0], / 110\.5 137 19 13 1 $/);                                          // 120,5 − 20/2
});

test('Fellfarbe: andere Farbe färbt das Bild um (ein Schlüssel je Farbe), Grundfarbe nicht', () => {
  const g = spiel();
  const { PS } = g;
  const blau = zeichne(g, katze(g, { mode: 'sit', anim: 0.4, dir: 1, look: { color: '#5b9bd5' } }));
  assert.strictEqual(blau.cc.counts.fillRect, 0);
  assert.ok(blau.seen[0] && /^tier\.katze\|/.test(blau.seen[0].pal), 'Umfärbe-Schlüssel der Gruppe tier.katze');
  assert.strictEqual(blau.seen[0].name, PS.Sprites.anim('tier.katze.sitzwedeln', 0.4));
  const n0 = PS.Sprites.stats().recolor;
  for (let i = 0; i < 20; i++) zeichne(g, katze(g, { mode: 'walk', anim: i * 0.1, dir: i % 2 ? 1 : -1, look: { color: '#5b9bd5' } }));
  assert.strictEqual(PS.Sprites.stats().recolor, n0, 'gleiche Farbe: keine neue Variante');
  const gross = zeichne(g, katze(g, { mode: 'sit', anim: 0.4, dir: 1, look: { color: '#5B9BD5' } }));
  assert.strictEqual(gross.seen[0].pal, blau.seen[0].pal, 'Groß-/Kleinschreibung egal');
  const orange = zeichne(g, katze(g, { mode: 'sit', anim: 0.4, dir: 1, look: { color: '#f29b4a' } }));
  assert.strictEqual(orange.seen[0].pal, null);
  // Fellwechsel (zauber färbt bunt): je Farbe eine Variante, danach stabil
  const BUNT = ['#ff6b6b', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5'];
  for (const c of BUNT) zeichne(g, katze(g, { mode: 'hop', anim: 1, look: { color: c } }));
  const n1 = PS.Sprites.stats().recolor;
  for (let i = 0; i < 30; i++) zeichne(g, katze(g, { mode: 'hop', anim: i * 0.2, look: { color: BUNT[i % BUNT.length] } }));
  assert.strictEqual(PS.Sprites.stats().recolor, n1);
});

test('Fellfarbe ohne #rrggbb: Rückfall auf die Rechteck-Katze in genau dieser Farbe', () => {
  const g = spiel();
  const r = zeichne(g, katze(g, { mode: 'walk', anim: 0.3, dir: 1, look: { color: 'rgb(1,2,3)' } }));
  assert.strictEqual(r.cc.counts.drawImage, 0);
  assert.ok(r.cc.counts.fillRect > 0 && r.cc.counts.fillRect <= 120);
  assert.ok(r.cc.log.some((l) => l.includes('rgb(1,2,3)')));
  assert.deepStrictEqual(r.missing, []);
});

test('Ohne Bilddaten zeichnen Körbchen und Katze wie bisher aus Rechtecken (Mischbetrieb), ohne Fehlmeldung', () => {
  const g = spiel({ art: false });
  const b = g.draw('catbed');
  assert.strictEqual(b.drawImage, 0);
  assert.ok(b.fillRect > 0 && b.fillRect <= 120);
  for (const mode of ['sleep', 'walk', 'sit', 'held']) {
    for (const dir of [1, -1]) {
      const r = zeichne(g, katze(g, { mode, anim: 0.7, dir }));
      assert.strictEqual(r.cc.counts.drawImage, 0, mode);
      assert.ok(r.cc.counts.fillRect > 0 && r.cc.counts.fillRect <= 120, mode + ': ' + r.cc.counts.fillRect);
      assert.strictEqual(r.cc.counts.nan, 0);
      assert.deepStrictEqual(r.missing, []);
    }
  }
});

test('Ganzes Bild: Körbchen und Katze als Bilder, keine fehlenden Katzen-Frames; Simulation zeichnet sauber', () => {
  const g = spiel({ seed: 7 });
  const { PS } = g;
  const m0 = H.missingNow(PS);
  for (let i = 0; i < 12; i++) {
    g.run(5);
    const cc = PS.Debug.countingContext({ sprites: true });
    const r0 = PS.U.rngCalls();
    PS.Render.frame(cc, g.S, Object.assign({}, H.VIEW), { maxZ: PS.Z.UI - 1 });
    assert.strictEqual(PS.U.rngCalls(), r0, 'Zeichnen ohne Spielzufall');
    assert.strictEqual(cc.counts.nan, 0);
    assert.ok(cc.sprites.includes('catbed'), 'Körbchen als Bild (t=' + g.S.time.toFixed(1) + ')');
  }
  const miss = H.missingSince(PS, m0).filter((n) => n === 'catbed' || n.startsWith('tier.katze'));
  assert.deepStrictEqual(miss, []);
  g.check();
});
