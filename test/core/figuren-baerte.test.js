// Tests für die Bart-Stile im Figuren-Kern (Eltern 19.12.2026: „bei den Männergesichtern gibt es nur Vollbart“):
// look.beard false | 'voll' | 'kurz' | 'schnurr' | 'kinn' | 'koteletten', altes true = 'voll' (PS.Art.beardStyle);
// Frames fig.bart.<k>[.<stil>] aus src/core-art/art-src/figuren.mjs für jede Kopfklasse, nur in den Haar-Schlüsseln
// (Farbe = Haarfarbe, auch grau); gespiegelt mit dem Gesicht; Sicherheitsnetz: Baby bis Teen zeichnen nie einen Bart
// (Lücke wuerfel-9); Spielstand: true lädt als 'voll', Stile bleiben hin und zurück.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const H = require('../helpers/kern');

const STILE = ['voll', 'kurz', 'schnurr', 'kinn', 'koteletten'];
const KINDER = ['baby', 'kleinkind', 'kind', 'teen'];
const ART = path.join(H.ROOT, 'src', 'core-art', 'art', 'figuren.json');
const importMjs = (...p) => import(pathToFileURL(path.join(H.ROOT, ...p)).href);
const plain = (x) => JSON.parse(JSON.stringify(x));
const chr = (g, id) => g.PS.Sim.findChar(g.S, id);

// Kleiner Ersatz für PS.Sprites (wie in figuren.test.js): liest figuren.json, protokolliert draw und recolor
function spriteStub(ohne) {
  const j = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const has = new Set(Object.keys(j.frames).filter((n) => !(ohne || []).includes(n)));
  const st = { log: [], missing: [], recolors: [] };
  return Object.assign(st, {
    ready: () => true,
    has: (n) => has.has(n),
    drawable: (n) => has.has(n),
    frame: () => null,
    size: () => null,
    draw(g, name, x, y, o) {
      if (!has.has(name)) { st.missing.push(name); return; }
      st.log.push({ name, x, y, flip: !!(o && o.flip), pal: (o && o.pal) || null });
    },
    recolor(group, map) { st.recolors.push([group, map]); return group + '|' + st.recolors.length; },
  });
}
function zeichne(PS, S, c) {
  const cc = PS.Debug.countingContext();
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawChar(S, c);
  assert.strictEqual(PS.U.rngCalls() - r0, 0, 'Zeichnen ohne Zufall');
  assert.strictEqual(cc.counts.nan, 0);
  return cc.counts.fillRect;
}

test('Bart-Stile: beardStyle macht aus jedem Wert false oder einen Stil, beardOf lässt Baby bis Teen ohne Bart', () => {
  const A = H.load().Art;
  assert.deepStrictEqual(plain(A.BEARDS), STILE);
  assert.ok(Object.isFrozen(A.BEARDS));
  for (const v of [false, null, undefined, 0, '']) assert.strictEqual(A.beardStyle(v), false, String(v));
  for (const s of STILE) assert.strictEqual(A.beardStyle(s), s);
  for (const v of [true, 1, 'quatsch', 'Voll', {}]) assert.strictEqual(A.beardStyle(v), 'voll', 'altes/unbekanntes ' + String(v));
  for (const st of KINDER) for (const v of [true, 'schnurr']) assert.strictEqual(A.beardOf({ stage: st }, { beard: v }), false, st);
  for (const st of ['erwachsen', 'senior']) {
    assert.strictEqual(A.beardOf({ stage: st }, { beard: 'kinn' }), 'kinn');
    assert.strictEqual(A.beardOf({ stage: st }, { beard: true }), 'voll');
    assert.strictEqual(A.beardOf({ stage: st }, {}), false);
  }
  assert.strictEqual(A.beardOf({ stage: 'constructor' }, { beard: 'kurz' }), 'kurz', 'nur die vier Kinderstufen');
  assert.deepStrictEqual(STILE.map((b) => A.beardFrame('k10', b)),
    ['fig.bart.k10', 'fig.bart.k10.kurz', 'fig.bart.k10.schnurr', 'fig.bart.k10.kinn', 'fig.bart.k10.koteletten']);
});

test('Bart-Frames: jeder Stil für k8, k9, k10 im Blatt, Namen wie im Generator, nur Haar-Schlüsselfarben, alle verschieden', async () => {
  const PS = H.load();
  const gen = await importMjs('src', 'core-art', 'art-src', 'figuren.mjs');
  const lib = await importMjs('tools', 'pixel', 'lib.mjs');
  assert.deepStrictEqual(plain(gen.BEARDS), plain(PS.Art.BEARDS), 'gleiche Liste in Generator und Kern');
  const j = JSON.parse(fs.readFileSync(ART, 'utf8'));
  const png = lib.readPNG(ART.replace(/\.json$/, '.png'));
  const names = Object.keys(j.frames), pivots = new Set(j.meta.slices.map((s) => names[s.keys[0].frame]));
  const haar = new Set(gen.KEY.hair);
  for (const k of Object.keys(gen.HEADS)) {
    const bilder = new Set();
    for (const b of STILE) {
      const n = gen.bartName(k, b);
      assert.strictEqual(n, PS.Art.beardFrame(k, b));
      assert.ok(j.frames[n] && pivots.has(n), 'Frame fehlt: ' + n);
      const f = j.frames[n].frame, px = [];
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) px.push(png.px[y * png.w + x]);
      const farben = new Set(px.filter(Boolean));
      assert.ok(farben.size >= 2, n + ' leer');
      for (const c of farben) assert.ok(haar.has(c), n + ': Farbe ' + c + ' ist kein Haar-Schlüssel (Bart folgt der Haarfarbe)');
      // Pivot = Kopfmitte oben wie Kopf und Gesicht
      const kopf = j.meta.slices.find((s) => names[s.keys[0].frame] === 'fig.kopf.' + k);
      assert.ok(kopf, 'fig.kopf.' + k);
      bilder.add(f.w + 'x' + f.h + ':' + px.join(''));
    }
    assert.strictEqual(bilder.size, STILE.length, k + ': jeder Stil sieht anders aus');
  }
});

test('Zeichnen mit Frames: Stil-Frame in Haarfarbe (grau beim grauen Opa), gespiegelt mit dem Gesicht; Baby bis Teen nie', () => {
  const g = H.game({ seed: 4 });
  const PS = g.PS, SP = spriteStub(), papa = chr(g, 'papa');
  PS.Sprites = SP;
  const K = PS.Art.FIG_KEY;
  for (const hair of ['#3b2a2a', '#b8b2bf', '#eeeae4']) {
    papa.look.hair = hair;
    for (const st of ['erwachsen', 'senior']) {
      papa.stage = st;
      for (const b of STILE) {
        for (const dir of [1, -1]) {
          papa.look.beard = b;
          papa.dir = dir;
          SP.log.length = 0;
          zeichne(PS, g.S, papa);
          const bart = SP.log.filter((l) => l.name.startsWith('fig.bart.'));
          assert.deepStrictEqual(bart.map((l) => [l.name, l.flip]), [[PS.Art.beardFrame('k10', b), dir < 0]], st + ' ' + b + ' ' + dir);
          const gesicht = SP.log.find((l) => l.name.startsWith('fig.gesicht.'));
          assert.strictEqual(bart[0].x, gesicht.x, 'gleicher Bezugspunkt wie das Gesicht');
          assert.ok(SP.log.indexOf(bart[0]) > SP.log.indexOf(gesicht), 'Bart über dem Gesicht');
          // Umfärbung der Gruppe fig.bart.k10: Haar-Schlüssel → Rampe der Haarfarbe der Figur
          const key = bart[0].pal, rc = SP.recolors[Number(key.split('|')[1]) - 1];
          assert.strictEqual(rc[0], 'fig.bart.k10');
          assert.strictEqual(rc[1][K.hair[2]], hair, 'Bartfarbe = Haarfarbe ' + hair);
        }
      }
    }
  }
  // altes true → Vollbart-Frame; Stil fehlt im Blatt (Mischbetrieb) → Vollbart
  papa.stage = 'erwachsen'; papa.dir = 1; papa.look.beard = true;
  SP.log.length = 0;
  zeichne(PS, g.S, papa);
  assert.ok(SP.log.some((l) => l.name === 'fig.bart.k10'));
  PS.Sprites = spriteStub(['fig.bart.k10.kinn']);
  papa.look.beard = 'kinn';
  zeichne(PS, g.S, papa);
  assert.deepStrictEqual(PS.Sprites.log.filter((l) => l.name.startsWith('fig.bart.')).map((l) => l.name), ['fig.bart.k10']);
  assert.deepStrictEqual(PS.Sprites.missing, []);
  // Sicherheitsnetz (wuerfel-9): Baby bis Teen mit Bart in den Daten zeichnen keinen
  PS.Sprites = SP;
  const kind = chr(g, 'kind');
  for (const st of KINDER) {
    for (const b of [true].concat(STILE)) {
      kind.stage = st;
      kind.look.beard = b;
      SP.log.length = 0;
      zeichne(PS, g.S, kind);
      assert.ok(SP.log.some((l) => l.name.startsWith('fig.kopf.')), st);
      assert.ok(!SP.log.some((l) => l.name.startsWith('fig.bart.')), st + ' mit Bart ' + b);
      assert.strictEqual(kind.look.beard, b, 'die Daten bleiben');
    }
  }
  assert.deepStrictEqual(SP.missing, []);
});

test('Zeichnen ohne Bilder (Rückfall): jeder Stil malt etwas, Vollbart wie früher, Kinder ohne Bart', () => {
  const g = H.game({ seed: 4, art: false });
  const PS = g.PS, papa = chr(g, 'papa'), kind = chr(g, 'kind');
  papa.look.beard = false;
  const ohne = zeichne(PS, g.S, papa);
  const mit = {};
  for (const b of STILE) { papa.look.beard = b; mit[b] = zeichne(PS, g.S, papa); }
  for (const b of STILE) assert.ok(mit[b] > ohne, b + ' malt Rechtecke');
  assert.strictEqual(mit.voll, ohne + 2, 'Vollbart: Kinn und Mund wie vor den Stilen');
  papa.look.beard = true;
  assert.strictEqual(zeichne(PS, g.S, papa), mit.voll);
  for (const st of KINDER) {
    kind.stage = st;
    kind.look.beard = false;
    const k0 = zeichne(PS, g.S, kind);
    for (const b of STILE) { kind.look.beard = b; assert.strictEqual(zeichne(PS, g.S, kind), k0, st + ' ' + b); }
  }
});

test('Echte Bilder: jede Stufe × Stil × Richtung zeichnet ohne fehlende Frames, Bart nur ab erwachsen', () => {
  const g = H.game({ seed: 6 });
  const PS = g.PS, papa = chr(g, 'papa'), m0 = H.missingNow(PS);
  for (const st of Object.keys(PS.R.stages)) {
    for (const b of STILE) {
      for (const dir of [1, -1]) {
        Object.assign(papa, { stage: st, dir });
        papa.look.beard = b;
        const cc = PS.Debug.countingContext({ sprites: true });
        PS.Art.begin(cc, H.VIEW);
        PS.Art.drawChar(g.S, papa);
        const bart = plain(cc.sprites.filter((n) => n.startsWith('fig.bart.')));
        if (KINDER.includes(st)) assert.deepStrictEqual(bart, [], st);
        else assert.deepStrictEqual(bart, [PS.Art.beardFrame('k' + PS.R.stages[st].hw, b)], st + ' ' + b);
      }
    }
  }
  assert.deepStrictEqual(plain(H.missingSince(PS, m0)), []);
});

test('Spielstand: altes true lädt als voll, jeder Stil bleibt hin und zurück, Unsinn wird voll, Ablage wird beim Zurückholen Stil', () => {
  const g = H.game({ seed: 3 });
  const PS = g.PS, S = g.S;
  assert.strictEqual(chr(g, 'papa').look.beard, true, 'Vorlage der Startfamilie (altes Format)');
  assert.strictEqual(PS.Save.charRecord(S, chr(g, 'papa')).look.beard, 'voll', 'gespeichert wird der Stil');
  for (const b of STILE.concat([false])) {
    chr(g, 'papa').look.beard = b;
    g.roundtrip();
    assert.strictEqual(chr(g.reload(), 'papa').look.beard, b, String(b));
  }
  // alte Stände: true → 'voll'; unbekannte Werte → 'voll'; kein Feld → bleibt ohne (nichts von der Vorlage)
  const data = JSON.parse(JSON.stringify(PS.Save.serialize(S)));
  const rec = (id) => data.chars.find((r) => r.id === id);
  rec('papa').look.beard = true;
  rec('mama').look.beard = 'zauberbart';
  delete rec('kind').look.beard;
  const g2 = H.game({ seed: 3, save: data });
  assert.deepStrictEqual(['papa', 'mama', 'kind'].map((id) => chr(g2, id).look.beard), ['voll', 'voll', undefined]);
  // Ablage: der Datensatz bleibt wörtlich, beim Zurückholen wird true zu 'voll'
  const papa = chr(g2, 'papa');
  papa.look.beard = 'schnurr';
  assert.ok(g2.PS.Life.remove(g2.S, 'papa', 'auszug'));
  const away = g2.PS.Life.away(g2.S)[0];
  assert.strictEqual(away.rec.look.beard, 'schnurr');
  away.rec.look.beard = true;
  const zurueck = g2.PS.Life.recall(g2.S, 'papa');
  assert.strictEqual(zurueck.look.beard, 'voll');
  g2.check();
});
