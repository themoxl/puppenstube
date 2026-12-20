// Mädchen/Junge, Spur G1 (plan/08 §1, §2): look.geschlecht im Spielstand (prüfen, Hin und zurück, alte Stände),
// Startfamilie, Oma/Opa, Neugeborene aus dem Spielzufall, PS.Life.geschlecht, Wimpern für 'w' (nicht Babys) im
// Figuren-Kern (Frames fig.wimpern.<k>.<gesicht> und alte Zeichnung) und im Figuren-Blatt.
// Offline:  node --test test/core/geschlecht.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const H = require('../helpers/kern');
const HA = require('../helpers/harness');

const plain = (x) => JSON.parse(JSON.stringify(x));
const chr = (g, id) => g.PS.Sim.findChar(g.S, id);
const ART = path.join(H.ROOT, 'src', 'core-art', 'art', 'figuren.json');
const importMjs = (...p) => import(pathToFileURL(path.join(H.ROOT, ...p)).href);
const LOOK = { skin: '#f6d0b1', hair: '#3b2a2a', hairStyle: 'short', outfit: 0 };

// Stand speichern und wieder laden (wie ein Neustart)
function reload(g, change) {
  const data = plain(g.PS.Save.serialize(g.S));
  if (change) change(data);
  const S = g.PS.Save.apply(data);
  g.PS.state = S;
  g.S = S;
  return S;
}
const ohneFeld = (data) => {
  for (const r of data.chars) delete r.look.geschlecht;
  for (const a of data.away || []) if (a.rec && a.rec.look) delete a.rec.look.geschlecht;
};

// ---------------------------------------------------------------------------
// Daten

test('Startfamilie: Mama w, Papa m, Kind w – in jeder Variante; Oma w, Opa m', () => {
  const g = H.game();
  assert.deepStrictEqual(plain(g.S.chars.map((c) => [c.id, c.look.geschlecht])), [['mama', 'w'], ['papa', 'm'], ['kind', 'w']]);
  const api = g.PS.Packs.api('grundhaus');
  for (let v = 0; v <= 5; v++) {
    const fam = api.startFamily(Object.assign(g.PS.Sim.newState(), { chars: [] }), v);
    assert.deepStrictEqual(plain(fam.map((c) => c.look.geschlecht)), ['w', 'm', 'w'], 'Variante ' + v);
  }
  const gg = HA.game({ packs: ['grosseltern'] });
  const d = gg.S.ext.grosseltern;
  assert.strictEqual(chr(gg, d.oma).look.geschlecht, 'w');
  assert.strictEqual(chr(gg, d.opa).look.geschlecht, 'm');
});

test('PS.Life.geschlecht: w | m, sonst null (fehlt, Unsinn, ohne look)', () => {
  const g = H.game();
  const G = g.PS.Life.geschlecht;
  assert.strictEqual(G(chr(g, 'mama')), 'w');
  assert.strictEqual(G(chr(g, 'papa')), 'm');
  for (const c of [{ look: {} }, { look: { geschlecht: 'x' } }, { look: { geschlecht: 'W' } }, { look: null }, {}, null, undefined]) {
    assert.strictEqual(G(c), null, JSON.stringify(c));
  }
  const gast = g.PS.Life.spawn(g.S, { stage: 'kind', look: LOOK }, { loc: 'zuhause', level: 0, x: 120 });
  assert.strictEqual(G(gast), null, 'neue Figur ohne Wahl bleibt offen');
  assert.ok(!('geschlecht' in gast.look));
});

test('Spielstand: Hin und zurück gleich, andere Werte fallen weg, offen bleibt offen', () => {
  const g = H.game({ seed: 4 });
  chr(g, 'kind').look.geschlecht = 'm';
  chr(g, 'mama').look.geschlecht = 'm';               // die Wahl der Familie gilt, auch gegen die Startfamilie
  const gast = g.PS.Life.spawn(g.S, { stage: 'teen', look: LOOK }, { loc: 'zuhause', level: 0, x: 140 });
  const before = plain(g.PS.Save.serialize(g.S));
  reload(g);
  assert.deepStrictEqual(plain(g.S.chars.map((c) => [c.id, g.PS.Life.geschlecht(c)])),
    [['mama', 'm'], ['papa', 'm'], ['kind', 'm'], [gast.id, null]]);
  assert.ok(!('geschlecht' in chr(g, gast.id).look), 'kein Feld erfunden');
  assert.deepStrictEqual(plain(g.PS.Save.serialize(g.S)).chars, before.chars, 'Hin und zurück');
  // Unsinn im Stand: fällt weg (Mama/Papa haben das Feld, also keine Ergänzung)
  for (const bad of ['x', 'W', 5, true, null, { w: 1 }, ['w'], '']) {
    reload(g, (d) => { d.chars.find((r) => r.id === 'kind').look.geschlecht = bad; d.chars.find((r) => r.id === 'mama').look.geschlecht = bad; });
    assert.ok(!('geschlecht' in chr(g, 'kind').look), 'kind: ' + JSON.stringify(bad));
    assert.ok(!('geschlecht' in chr(g, 'mama').look), 'mama: ' + JSON.stringify(bad));
    chr(g, 'mama').look.geschlecht = 'w';
  }
  // Unsinn zur Laufzeit wird nicht gespeichert
  chr(g, 'kind').look.geschlecht = 'irgendwas';
  const rec = plain(g.PS.Save.serialize(g.S)).chars.find((r) => r.id === 'kind');
  assert.ok(!('geschlecht' in rec.look));
  assert.strictEqual(chr(g, 'kind').look.geschlecht, 'irgendwas', 'Speichern ändert die Figur nicht');
});

test('Alte Stände ohne Feld: Mama w, Papa m, alle anderen offen (auch das Kind der Startfamilie); Ablage ebenso', () => {
  const g = H.game({ seed: 6 });
  const gast = g.PS.Life.spawn(g.S, { stage: 'erwachsen', look: LOOK, name: 'Mama' }, { loc: 'zuhause', level: 0, x: 140 });
  reload(g, ohneFeld);
  assert.deepStrictEqual(plain(g.S.chars.map((c) => [c.id, g.PS.Life.geschlecht(c)])),
    [['mama', 'w'], ['papa', 'm'], ['kind', null], [gast.id, null]]);
  // Mama in der Ablage (Ausflug): kommt mit 'w' zurück
  assert.ok(g.PS.Life.remove(g.S, 'mama', 'ausflug'));
  reload(g, ohneFeld);
  assert.ok(!chr(g, 'mama'));
  const back = g.PS.Life.recall(g.S, 'mama');
  assert.ok(back, 'zurück aus der Ablage');
  assert.strictEqual(back.look.geschlecht, 'w');
  // Fixtures aus früheren Fassungen
  for (const f of ['save-v1.json', 'save-v2-spur-b.json', 'save-core-v2.json']) {
    const data = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'test', 'fixtures', f), 'utf8'));
    const g2 = H.game({ seed: 9, save: data });
    const m = (id) => (chr(g2, id) ? g2.PS.Life.geschlecht(chr(g2, id)) : 'fehlt');
    assert.deepStrictEqual([m('mama'), m('papa'), m('kind')], ['w', 'm', null], f);
  }
});

test('Alte Stände mit Oma und Opa: nach dem Namen ergänzt; umbenannt bleibt offen', () => {
  const g = HA.game({ packs: ['grosseltern'], seed: 2 });
  const d = g.S.ext.grosseltern, oma = d.oma, opa = d.opa;
  reload(g, ohneFeld);
  assert.strictEqual(chr(g, oma).look.geschlecht, 'w');
  assert.strictEqual(chr(g, opa).look.geschlecht, 'm');
  reload(g, (data) => { ohneFeld(data); data.chars.find((r) => r.id === opa).name = 'Grandpa'; });
  assert.strictEqual(chr(g, oma).look.geschlecht, 'w');
  assert.ok(!('geschlecht' in chr(g, opa).look), 'umbenannt: offen');
  // Oma gewählt als m bleibt m
  reload(g, (data) => { data.chars.find((r) => r.id === oma).look.geschlecht = 'm'; });
  assert.strictEqual(chr(g, oma).look.geschlecht, 'm');
});

test('Neugeborene: Mädchen oder Junge aus dem Spielzufall, je Seed gleich, beide kommen vor', () => {
  function baby(seed) {
    const g = HA.game({ packs: ['wachsen'], seed });
    const api = g.PS.Packs.api('wachsen');
    let c = null;
    g.PS.on('wachsen:geburt', (e) => { c = e.c; });
    assert.ok(api.babyKommt(g.S, chr(g, 'mama')));
    for (let i = 0; i < 3; i++) { g.S.day = (g.S.day | 0) + 1; g.PS.emit('dayStart', { S: g.S, day: g.S.day, weekday: 0, workday: true }); }
    for (let i = 0; i < 30; i++) g.PS.Packs.call('wachsen', 'tick', g.S, 0.1, 0.1);
    assert.ok(c, 'Baby da (Seed ' + seed + ')');
    assert.strictEqual(c.stage, 'baby');
    return c.look.geschlecht;
  }
  const seen = new Set();
  for (let s = 1; s <= 10; s++) {
    const a = baby(s);
    assert.ok(a === 'w' || a === 'm', 'Seed ' + s + ': ' + a);
    assert.strictEqual(baby(s), a, 'Seed ' + s + ' gleich');
    seen.add(a);
  }
  assert.deepStrictEqual([...seen].sort(), ['m', 'w']);
});

// ---------------------------------------------------------------------------
// Aussehen: Wimpern

// Kleiner Ersatz für PS.Sprites mit der API aus plan/04 §5.1 (wie figuren.test.js): liest figuren.json, protokolliert
function withSprites(PS) {
  const frames = new Map(), j = JSON.parse(fs.readFileSync(ART, 'utf8'));
  for (const n of Object.keys(j.frames)) frames.set(n, true);
  const st = { log: [], missing: [] };
  PS.Sprites = Object.assign(st, {
    ready: () => true, has: (n) => frames.has(n), drawable: (n) => frames.has(n), frame: () => null, size: () => ({ w: 1, h: 1 }),
    draw(g, name, x, y, o) {
      if (!frames.has(name)) { st.missing.push(name); return; }
      st.log.push({ name, x, y, flip: !!(o && o.flip), pal: (o && o.pal) || null });
    },
    recolor: (group) => group,
  });
  return st;
}
function drawOne(PS, S, c) {
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawChar(S, c);
  return cc.counts.fillRect;
}

test('Wimpern im Sprite-Weg: direkt nach dem Gesicht, gleich gespiegelt, umgefärbt; nur w und nicht Baby', () => {
  const g = H.game({ seed: 3 });
  const PS = g.PS, SP = withSprites(PS);
  const mama = chr(g, 'mama'), papa = chr(g, 'papa'), kind = chr(g, 'kind');
  const names = () => SP.log.map((l) => l.name);
  for (const dir of [1, -1]) {
    mama.dir = dir;
    SP.log.length = 0;
    drawOne(PS, g.S, mama);
    const i = names().findIndex((n) => n.startsWith('fig.gesicht.k10.'));
    const face = SP.log[i], lash = SP.log[i + 1];
    assert.ok(lash && lash.name === 'fig.wimpern.k10.' + face.name.slice(16), names().join(' '));
    assert.deepStrictEqual([lash.x, lash.y, lash.flip], [face.x, face.y, face.flip], 'gleicher Bezugspunkt und Blick');
    assert.strictEqual(lash.flip, dir < 0);
    assert.strictEqual(lash.pal, 'fig.wimpern.k10', 'umgefärbt (Augenfarbe je Hautton)');
    assert.strictEqual(SP.missing.length, 0);
  }
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(names().some((n) => n.startsWith('fig.wimpern.k9.')), 'Kind w (Kopf k9)');
  SP.log.length = 0;
  drawOne(PS, g.S, papa);
  assert.ok(!names().some((n) => n.startsWith('fig.wimpern')), 'Papa m: keine');
  delete kind.look.geschlecht;
  SP.log.length = 0;
  drawOne(PS, g.S, kind);
  assert.ok(!names().some((n) => n.startsWith('fig.wimpern')), 'offen: keine (wie bisher)');
  for (const st of ['baby', 'kleinkind', 'teen', 'senior']) {
    const c = PS.Life.spawn(g.S, { stage: st, look: Object.assign({ geschlecht: 'w' }, LOOK) }, { loc: 'zuhause', level: 0, x: 200 });
    SP.log.length = 0;
    drawOne(PS, g.S, c);
    assert.strictEqual(names().some((n) => n.startsWith('fig.wimpern')), st !== 'baby', st);
    PS.Life.remove(g.S, c.id, 'heimweg');
  }
  // Alle Kern-Gesichter und jede Lebensstufe außer Baby haben ihren Frame
  for (const f of ['neutral', 'happy', 'sad', 'sleep', 'wow', 'open']) {
    for (const k of ['k8', 'k9', 'k10']) assert.ok(PS.Sprites.has('fig.wimpern.' + k + '.' + f), k + '.' + f);
  }
  // Bildchen (Spielauswahl, Familienwand, Baukasten): drawHead nimmt look und Stufe der Figur
  SP.log.length = 0;
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.Art.drawHead(mama, 10, 10, 10, 9, 'happy', mama.look);
  assert.deepStrictEqual(names(), ['fig.haar.k10.long.hinten', 'fig.kopf.k10', 'fig.gesicht.k10.happy', 'fig.wimpern.k10.happy', 'fig.haar.k10.long.vorn']);
  SP.log.length = 0;
  PS.Art.drawHead({ dir: 1, stage: 'baby' }, 10, 10, 8, 7, 'happy', mama.look);
  assert.ok(!names().some((n) => n.startsWith('fig.wimpern')), 'Baby-Bildchen ohne');
  // Pack-Gesichter: ':' im Namen wird '.'
  assert.strictEqual(PS.Art.lashFrame('fig.gesicht.k9.gefuehle:muede.gaehnen'), 'fig.wimpern.k9.gefuehle.muede.gaehnen');
  assert.strictEqual(PS.Art.lashes({ stage: 'kind' }, { geschlecht: 'w' }), true);
  assert.strictEqual(PS.Art.lashes({ stage: 'baby' }, { geschlecht: 'w' }), false);
  assert.strictEqual(PS.Art.lashes({}, { geschlecht: 'm' }), false);
  assert.strictEqual(PS.Art.lashes({}, {}), false);
});

test('Wimpern in der alten Zeichnung (ohne Frames): 4 Halbpixel bei w, keine bei m, offen und Baby; kein Zufall', () => {
  const g = H.game({ seed: 3, art: false });
  const PS = g.PS, mama = chr(g, 'mama');
  const rects = (look, stage, face) => {
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, H.VIEW);
    const r0 = PS.U.rngCalls();
    PS.Art.drawHead(Object.assign({}, mama, { stage }), 20, 20, 10, 9, face, look);
    assert.strictEqual(PS.U.rngCalls(), r0);
    assert.strictEqual(cc.counts.nan, 0);
    return cc.counts.fillRect;
  };
  for (const face of ['neutral', 'happy', 'sleep', 'wow', 'sad', 'open']) {
    const base = rects(Object.assign({}, mama.look, { geschlecht: undefined }), 'erwachsen', face);
    assert.strictEqual(rects(mama.look, 'erwachsen', face), base + 4, face);
    assert.strictEqual(rects(Object.assign({}, mama.look, { geschlecht: 'm' }), 'erwachsen', face), base, face + ' m');
    assert.strictEqual(rects(mama.look, 'baby', face), base, face + ' Baby');
  }
});

test('Figuren-Blatt: jedes Gesicht (Kern und Packs) hat Wimpern mit Pivot, nur auf freien Pixeln, dicht am Auge', async () => {
  const sheet = await importMjs('tools', 'pixel', 'sheet.mjs');
  const gen = await importMjs('src', 'core-art', 'art-src', 'figuren.mjs');
  const core = sheet.readSheet(ART);
  const faces = new Map();
  for (const [n, f] of core.frames) if (n.startsWith('fig.gesicht.')) faces.set(n, f);
  for (const [n, f] of gen.packFaces()) faces.set(n, f);
  assert.ok(faces.size >= 18 + 12 * 3, 'Gesichter: ' + faces.size);
  for (const [n, face] of faces) {
    const ln = gen.lashName(n), lash = core.frames.get(ln);
    assert.ok(lash, ln + ' fehlt – node src/core-art/art-src/figuren.mjs neu laufen lassen');
    const k = n.split('.')[2];
    const eyes = gen.eyesOf(face, k);
    assert.ok(eyes && eyes[0].length && eyes[1].length, n + ': zwei Augen');
    let near = 0, count = 0;
    for (let y = 0; y < lash.sprite.h; y++) for (let x = 0; x < lash.sprite.w; x++) {
      const col = lash.sprite.get(x, y);
      if (!col) continue;
      count++;
      // in Gesichts-Koordinaten (gleicher Bezugspunkt)
      const fx = x - lash.pivot.x + face.pivot.x, fy = y - lash.pivot.y + face.pivot.y;
      assert.strictEqual(face.sprite.get(fx, fy), null, ln + ': überdeckt das Gesicht bei ' + fx + ',' + fy);
      if ([].concat(eyes[0], eyes[1]).some((p) => Math.abs(p[0] - fx) <= 2 && Math.abs(p[1] - fy) <= 3)) near++;
    }
    assert.strictEqual(count, 4, ln + ': ' + count + ' Pixel (je Auge 2)');
    assert.strictEqual(near, count, ln + ': alle Pixel dicht am Auge');
  }
});
