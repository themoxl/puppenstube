// Tests für das Pack „Malen & Basteln“ (basteln).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'basteln';
const N = (k) => ID + ':' + k;
const RAHMEN = N('bildrahmen'), KNETE = N('knetetisch'), PERLEN = N('perlenkasten'), KARTON = N('pappkarton');

function spiel(seed) { return H.game({ packs: [ID], seed: seed || 1 }); }
const api = (g) => g.PS.Packs.api(ID);
const def = (g) => g.PS.Packs.def(ID);

const neu = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const plain = (v) => JSON.parse(JSON.stringify(v));
const tap = (g, o) => def(g).types[o.type].tap(g.S, o, g.PS.Loc.of(o).objRect(o));

test('registriert sich: Typen, Hand-Ding, Klänge, Posen, Malmodus, ohne Fehler', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  assert.deepStrictEqual(plain(g.PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const t of [RAHMEN, KNETE, PERLEN, KARTON]) {
    assert.strictEqual(typeof g.PS.R.types[t].draw, 'function', t);         // Rückfall bis H3
    assert.strictEqual(typeof g.PS.R.types[t].sprite, 'function', t + ': sprite');
  }
  for (const s of ['craft_dab', 'craft_squish', 'craft_bead', 'craft_fold', 'craft_done', 'craft_rub']) assert.ok(g.PS.audio.has(N(s)), s);
  assert.ok(g.PS.R.items[N('bild')]);
  assert.ok(g.PS.R.ui.modes[N('malen')].blocksWorld);
  assert.ok(g.PS.R.actions[N('zusammen')].ring);
  // Belegungsplan: nur der Rahmen hat einen festen Platz (Kinderzimmer, Wand x 232)
  const fest = g.S.objects.filter((o) => o.type.indexOf(ID + ':') === 0).map((o) => [o.type, o.level, o.x]);
  assert.deepStrictEqual(plain(fest), [[RAHMEN, 1, 232]]);
});

test('Bildspeicher: kodieren und wieder lesen, höchstens 513 Zeichen, Unsinn wird leer', () => {
  const g = spiel();
  const a = api(g), rnd = g.PS.U.mulberry32(7);
  const leer = new Uint8Array(768), voll = new Uint8Array(768), zurueck = new Uint8Array(768);
  for (let i = 0; i < 768; i++) voll[i] = Math.floor(rnd() * 9);
  for (const z of [leer, voll]) {
    const s = a.enc(z);
    assert.ok(s.length <= 513, 'Länge ' + s.length);
    assert.ok(a.dec(s, zurueck));
    assert.deepStrictEqual(Array.from(zurueck), Array.from(z));
  }
  for (const junk of [null, 42, 'xyz', 'r' + 'Z'.repeat(40), 'p' + '_'.repeat(512)]) {
    assert.strictEqual(a.dec(junk, zurueck), false);
    assert.ok(zurueck.every((v) => v === 0));
  }
});

test('Malmodus: Farbe wählen, mit dem Finger malen, Entwurf bleibt, Häkchen hängt das Bild auf', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, mode = PS.R.ui.modes[N('malen')];
  PS.view.viewW = 288; PS.view.H = 216;
  const L = api(g).malen.layout(PS.view);
  mode.enter(S);
  assert.ok(mode.down({ sx: L.px + 18, sy: L.py + 5 }));          // zweiter Topf: Orange
  mode.down({ sx: L.cx + 3 * L.k, sy: L.cy + 3 * L.k });          // auf die Malfläche tippen …
  mode.move({ sx: L.cx + 20 * L.k, sy: L.cy + 3 * L.k });         // … und ziehen
  mode.up({});
  const z = api(g).malen.zellen();
  assert.strictEqual(z[3 * 32 + 3], 2);
  assert.strictEqual(z[3 * 32 + 12], 2, 'die Linie ist durchgezogen');
  mode.exit(S);                                                  // Zurück-Pfeil: Entwurf bleibt
  assert.ok(S.ext[ID].entwurf);
  mode.enter(S);
  assert.strictEqual(api(g).malen.zellen()[3 * 32 + 3], 2);
  const vorher = S.ext[ID].bilder.length;
  mode.down({ sx: L.hx + 8, sy: L.hy + 8 });                      // Häkchen
  mode.exit(S);
  assert.strictEqual(S.ext[ID].bilder.length, vorher + 1);
  const b = S.ext[ID].bilder[S.ext[ID].bilder.length - 1];
  assert.ok(typeof b.px === 'string');
  assert.strictEqual(S.ext[ID].entwurf, null);
  const hängt = S.objects.some((o) => o.type === RAHMEN && o.state.bild === b.id);
  assert.ok(hängt || S.ext[ID].offen.indexOf(b.id) >= 0, 'Bild hängt im Rahmen oder wartet auf einen');
});

test('Leerer Rahmen nimmt ein wartendes Bild, volles Bild funkelt beim Antippen', () => {
  const g = spiel();
  const S = g.S, a = api(g);
  const o = neu(g, RAHMEN, 1, 272);
  a.malen.start(S);
  a.malen.tupfen(S, 5, 5, 3);
  const id = a.malen.fertig(S, {});                               // ohne Ort: wartet
  assert.deepStrictEqual(plain(S.ext[ID].offen), [id]);
  tap(g, o);
  assert.strictEqual(o.state.bild, id);
  assert.deepStrictEqual(plain(S.ext[ID].offen), []);
  const n = S.particles.length;
  tap(g, o);
  assert.ok(S.particles.length > n, 'Funkeln');
  // fertig mit Ziel-Rahmen
  const leer = neu(g, RAHMEN, 1, 200);
  a.malen.start(S, leer.id);
  a.malen.tupfen(S, 1, 1, 8);
  const id2 = a.malen.fertig(S, { ziel: leer.id });
  assert.strictEqual(leer.state.bild, id2);
  // ohne Ziel: neuer Rahmen an einer freien Wandstelle im Kinderzimmer, nicht über Fenster (202–222) und Bildern
  const g2 = spiel(), a2 = api(g2);
  a2.malen.start(g2.S);
  a2.malen.tupfen(g2.S, 2, 2, 5);
  const id3 = a2.malen.fertig(g2.S, { at: { loc: 'zuhause', level: 1, x: 212 } });
  const neuR = g2.S.objects.find((x) => x.type === RAHMEN && x.state.bild === id3);
  assert.ok(neuR && neuR.x >= 266 && neuR.x + 20 <= 296, 'Rahmen bei x ' + (neuR && neuR.x));
});

test('Antippen: Knete formt neu, Perlen klicken, Pappkarton wird Rakete, Burg, Auto und wieder Karton', () => {
  const g = spiel();
  const k = neu(g, KNETE, 0, 146), p = neu(g, PERLEN, 1, 93), b = neu(g, KARTON, 1, 152);
  tap(g, k);
  assert.strictEqual(k.state.form, 1);
  assert.ok(k.state.wiggle > 0);
  const n = g.S.particles.length;
  tap(g, p);
  assert.ok(p.state.open > 0 && g.S.particles.length > n);
  const formen = [];
  for (let i = 0; i < 4; i++) { tap(g, b); formen.push(b.state.form); }
  assert.deepStrictEqual(formen, [1, 2, 3, 0], 'ohne Können-Sterne: Rakete, Burg, Auto, Karton');
  for (const t of [KNETE, PERLEN, KARTON]) g.PS.Sim.Cmd.tapObj(g.S, neu(g, t, 0, 420));   // auch über den Kern ohne Fehler
});

test('Kind knetet über Cmd.use: Spaß steigt', () => {
  const g = spiel();
  const o = neu(g, KNETE, 1, 150);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.needs.fun = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o));
  g.run(25);
  assert.ok(kind.needs.fun > 30, 'Spaß ' + kind.needs.fun);
  assert.ok(o.state.form >= 1, 'use.end formt eine neue Figur');
  g.check();
});

test('Perlenkette: Fädeln gibt ein Muster, nach dem vierten wird sie abgelegt; Kette zeichnet sich', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const muster = [];
  for (let i = 0; i < 5; i++) muster.push(api(g).kette(g.S, kind));
  assert.deepStrictEqual(muster, [1, 2, 3, 4, 0]);
  api(g).kette(g.S, kind);
  const layer = g.PS.R.charLayers.find((l) => l.id === N('kette'));
  assert.ok(layer.when(kind));
  // HD: Bild je Rumpfklasse (b7x5 = Kind) und Muster, Pivot = Körpermitte
  const cc = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cc, H.VIEW);
  layer.draw(g.S, kind, { bx: 100, bw: 7, bh: 5, bodyTop: 150 });
  assert.deepStrictEqual(plain(cc.sprites), ['fig.koerper.b7x5.basteln:kette.1']);
  assert.ok(cc.counts.fillRect === 0 && cc.counts.nan === 0);
  // ohne Bild für die Klasse: Pixel wie bisher
  const c2 = g.PS.Debug.countingContext();
  g.PS.Art.begin(c2, H.VIEW);
  layer.draw(g.S, kind, { bx: 100, bw: 7, bodyTop: 150 });
  assert.ok(c2.counts.fillRect > 0 && c2.counts.fillRect <= 12 && c2.counts.nan === 0);
});

test('Autonomie: Bild anschauen und Bild aufhängen werden geplant', () => {
  const g = spiel();
  const S = g.S, mama = g.PS.Sim.findChar(S, 'mama');
  const o = neu(g, RAHMEN, 0, 210);
  const ctx = { nearest: (c, pred) => (pred(o) ? o : null) };
  const anschauen = def(g).actions[N('anschauen')], haengen = def(g).actions[N('aufhaengen')];
  mama.needs.fun = 40;
  assert.strictEqual(anschauen.plan(S, mama, ctx), null, 'leerer Rahmen lockt nicht');
  o.state.bild = api(g).neuesBild(S, { m: 2, f: 1, q: 0 });
  assert.strictEqual(anschauen.plan(S, mama, ctx).target, o.id);
  assert.strictEqual(haengen.plan(S, mama), null);
  mama.item = N('bild'); mama.itemData = { bild: o.state.bild };
  mama.level = 0; mama.x = 220;                                   // im Wohnzimmer
  assert.ok(haengen.plan(S, mama).score > 0);
});

test('Autonomie über den Kern: rank zeigt anschauen', () => {
  const g = spiel();
  const o = neu(g, RAHMEN, 0, 210);
  o.state.bild = api(g).neuesBild(g.S, { m: 0, f: 0, q: 1 });
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 70;
  assert.ok(g.rank(mama).some((p) => p.id === N('anschauen')));
});

test('Figur malt an der Staffelei ein eigenes Bild, hält es und stellt es als Rahmen ab', () => {
  const g = spiel();
  const S = g.S, papa = g.PS.Sim.findChar(S, 'papa');
  const easel = S.objects.find((o) => api(g).istStaffelei(o));
  g.PS.emit('objectUseEnd', { S, c: papa, o: easel, slot: 0, t: 7 });
  assert.strictEqual(papa.item, N('bild'));
  const b = api(g).bild(S, papa.itemData.bild);
  assert.ok(b && b.m != null && b.von === 'papa');
  papa.level = 0; papa.x = 230;                                   // Wohnzimmer
  assert.ok(g.PS.Sim.putDown(S, papa));                           // der Kern stellt das Hand-Ding als Rahmen ab
  const r = S.objects.find((o) => o.type === RAHMEN && o.state.bild === b.id);
  assert.ok(r && r.level === 0 && r.state.itemData === undefined, 'das Bild hängt im abgestellten Rahmen');
});

test('Unsinnsdaten werden gesäubert, höchstens 30 Bilder und unter 20 KB', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { bilder: [], naechste: 1, entwurf: null, offen: [], gemalt: 0 };
  assert.deepStrictEqual(plain(san(undefined)), leer);
  assert.deepStrictEqual(plain(san('viel')), leer);
  const d = san({ bilder: [{ id: 'x' }, { id: 3, px: 'kaputt' }, { id: 4, m: 99 }, { id: 5, m: 2, f: 9, q: -1, von: 7 }, null],
    naechste: -5, entwurf: 12, offen: [5, 5, 77], gemalt: 'oft' });
  assert.deepStrictEqual(plain(d), { bilder: [{ id: 4, m: 7, f: 0, q: 0 }, { id: 5, m: 2, f: 7, q: 0 }], naechste: 6,
    entwurf: null, offen: [5], gemalt: 0 }, 'Zahlen werden begrenzt, kaputte Bilder fallen weg');
  const a = api(g), rnd = g.PS.U.mulberry32(3), z = new Uint8Array(768), viele = [];
  for (let i = 1; i <= 40; i++) { for (let j = 0; j < 768; j++) z[j] = Math.floor(rnd() * 9); viele.push({ id: i, px: a.enc(z) }); }
  const v = san({ bilder: viele, naechste: 41 });
  assert.ok(v.bilder.length <= 30 && JSON.stringify(v).length <= 20480);
  assert.strictEqual(v.bilder[v.bilder.length - 1].id, 40, 'die neuesten bleiben');
  // Speicher voll mit Originalen: ein automatisch gemaltes Bild darf kein Kinderbild verdrängen.
  g.S.ext[ID] = san({ bilder: viele.slice(0, 30), naechste: 31 });
  const r = neu(g, RAHMEN, 1, 272);
  r.state.bild = 1;
  const id = a.neuesBild(g.S, { m: 4, f: 0, q: 0 });
  const ids = g.S.ext[ID].bilder.map((b) => b.id);
  assert.strictEqual(id, null);
  assert.ok(ids.includes(1) && ids.includes(2) && ids.length === 30);
});

test('Volles Bilderbuch erhält alle Kinderbilder und den noch nicht speicherbaren Entwurf', () => {
  const g = spiel(), S = g.S, a = api(g);
  const z = new Uint8Array(768); z[20] = 4;
  // Kein automatisches Startbild soll diesen Grenztest verfälschen.
  S.ext[ID].bilder = []; S.ext[ID].offen = [];
  const ids = Array.from({ length: 30 }, () => a.neuesBild(S, { px: a.enc(z) }));
  a.malen.start(S);
  a.malen.tupfen(S, 4, 5);
  const entwurf = a.enc(a.malen.zellen());
  assert.strictEqual(a.malen.fertig(S, {}), null);
  assert.strictEqual(S.ext[ID].entwurf, entwurf);
  assert.deepStrictEqual(plain(S.ext[ID].bilder.map((b) => b.id)), ids);
  assert.ok(a.malen.offen());
  a.malen.ende(S);
  const r = g.reload();
  assert.strictEqual(r.S.ext[ID].entwurf, entwurf);
  assert.strictEqual(r.S.ext[ID].bilder.length, 30);
});

test('Originale stehen dauerhaft im Familienbuch, auch ohne Rahmen', () => {
  const g = H.game({ packs: ['basteln', 'album'], seed: 1 }), S = g.S, a = api(g);
  const z = new Uint8Array(768); z[20] = 4;
  const id = a.neuesBild(S, { px: a.enc(z) });
  const album = g.PS.Packs.api('album');
  const page = album.reiter(S).find((t) => t.seite === 'basteln:bilderbuch');
  assert.ok(page && page.items.some((i) => i.id === 'basteln:archiv-' + id));
  assert.ok(page.items.find((i) => i.id === 'basteln:archiv-' + id).tap(S));
  assert.strictEqual(g.PS.UI.mode(), 'basteln:bilderbuch');
  g.PS.UI.popMode();
  assert.ok(a.persoenlich(S, id));
});

test('Ohne Geld und ohne optionale Packs: Bild hat Wert 3, alles bezahlbar', () => {
  const g = spiel();
  const c = g.PS.Sim.findChar(g.S, 'kind');
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  assert.strictEqual(g.PS.Wallet.value(g.S, N('bild'), c), 3);
  assert.strictEqual(g.PS.Wallet.price(KNETE), 4);
  assert.ok(g.PS.Wallet.canPay(g.S, 4));
});

test('Zeichnen: Rahmen mit Kinder- und Figurenbildern, Malmodus – ohne Zufall, NaN und im Budget', () => {
  const g = spiel();
  const a = api(g);
  a.malen.start(g.S);
  const z = a.malen.zellen();
  for (let i = 0; i < 768; i++) z[i] = ((i + Math.floor(i / 32)) % 8) + 1;   // schlimmster Fall: Schachbrett
  const ids = [a.malen.fertig(g.S, {})];
  for (let m = 0; m < 8; m++) ids.push(a.neuesBild(g.S, { m, f: m, q: m % 3 }));
  for (const id of ids) {
    const r = g.draw(RAHMEN, { state: { bild: id } });
    assert.ok(r.fillRect <= 120 && r.nan === 0 && r.rngCalls === 0, 'Bild ' + id + ': ' + JSON.stringify(r));
    assert.strictEqual(r.drawImage, 1, 'Rahmen-Bild');
  }
  for (let f = 0; f < 6; f++) {
    const r = g.draw(KARTON, { state: { form: f } });
    assert.ok(r.fillRect === 0 && r.drawImage === 1, JSON.stringify(r));
  }
  a.malen.start(g.S);
  for (let x = 0; x < 32; x++) a.malen.tupfen(g.S, x, (x * 7) % 24, (x % 8) + 1);
  const cc = g.PS.Debug.countingContext(), view = { viewW: 288, H: 216, camX: 0, extra: 0 };
  g.PS.Art.begin(cc, view);
  const r0 = g.PS.U.rngCalls();
  g.PS.R.ui.modes[N('malen')].draw(cc, g.S, view);
  assert.strictEqual(g.PS.U.rngCalls(), r0);
  assert.strictEqual(cc.counts.nan, 0);
  assert.ok(cc.counts.fillRect < 800, cc.counts.fillRect + ' Rechtecke');
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): jedes Bild kommt aus art/basteln.json, nichts fehlt

// Objekt zeichnen und gezeichnete bzw. fehlende Frames liefern
function zeichne(g, o) {
  const m0 = H.missingNow(g.PS);
  const cc = g.PS.Debug.countingContext({ sprites: true });
  g.PS.Art.begin(cc, H.VIEW);
  const r0 = g.PS.U.rngCalls();
  g.PS.Art.drawObject(g.S, o, false);
  return { sprites: plain(cc.sprites), fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage, nan: cc.counts.nan,
    rng: g.PS.U.rngCalls() - r0, missing: H.missingSince(g.PS, m0) };
}

test('HD: jeder Typ zeichnet sein Bild in allen Zuständen, ohne fehlende Frames', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, a = api(g), Sp = PS.Sprites;
  const erwartet = [];
  const fall = (type, state, extra, want) => {
    const o = neu(g, type, 1, 300);
    Object.assign(o.state, state);
    Object.assign(o, extra || {});
    const name = PS.R.types[type].sprite(o, S, false);
    assert.strictEqual(name, want, type + ' ' + JSON.stringify(state));
    assert.ok(Sp.has(name), name + ' fehlt im Blatt');
    assert.strictEqual(PS.R.types[type].sprite(o, S, true), name, 'nachts gleich');
    const r = zeichne(g, o);
    assert.deepStrictEqual(r.missing, [], name);
    assert.strictEqual(r.sprites[0], name, 'gezeichnet über das Bild: ' + JSON.stringify(r));
    assert.ok(r.nan === 0 && r.rng === 0, name);
    erwartet.push(name);
    S.objects.splice(S.objects.indexOf(o), 1);
    return r;
  };
  // Rahmen: leer, Kinderbild, Figurenbild, Goldrahmen; das Bild selbst als Halbpixel-Overlay im Budget
  assert.strictEqual(fall(RAHMEN, { bild: 0 }, null, RAHMEN + '.leer').fillRect, 0);
  a.malen.start(S);
  a.malen.tupfen(S, 4, 4, 2);
  const kind = a.malen.fertig(S, {});
  const rk = fall(RAHMEN, { bild: kind }, null, RAHMEN + '.kind');
  assert.ok(rk.fillRect > 0 && rk.fillRect <= 12, 'Kinderbild: ' + rk.fillRect + ' Halbpixel-Läufe');
  assert.ok(fall(RAHMEN, { bild: a.neuesBild(S, { m: 3, f: 2, q: 0 }) }, null, RAHMEN + '.figur').fillRect <= 120);
  assert.ok(fall(RAHMEN, { bild: a.neuesBild(S, { m: 5, f: 1, q: 2 }) }, null, RAHMEN + '.gold').fillRect <= 120);
  // Knete: ein Bild je Form
  ['schnecke', 'katze', 'pilz', 'schneemann', 'herz', 'raupe', 'hase', 'blume'].forEach((f, i) => {
    assert.strictEqual(fall(KNETE, { form: i, farbe: (3 * i) % 8 }, null, KNETE + '.' + f).fillRect, 0);
  });
  // Perlen: zu, offen mit hüpfenden Perlen (wie drawPerlen aus s.t)
  fall(PERLEN, { open: 0 }, null, PERLEN + '.zu');
  fall(PERLEN, { open: 1.5, t: 0 }, null, PERLEN + '.offen.0');
  fall(PERLEN, { open: 1.5, t: 0.13 }, null, PERLEN + '.offen.1');
  // Karton: je Form, mit Kind drin Rakete und Auto eigen
  ['karton', 'rakete', 'burg', 'auto', 'schiff', 'flugzeug'].forEach((f, i) => {
    fall(KARTON, { form: i }, null, KARTON + '.' + f);
    fall(KARTON, { form: i }, { occ: ['kind'] }, KARTON + '.' + f + (i === 1 || i === 3 ? '.drin' : ''));
  });
  // spriteStates nennt genau die Bilder, die sprite liefern kann
  const states = [];
  for (const t of [RAHMEN, KNETE, PERLEN, KARTON]) for (const st of PS.R.types[t].spriteStates) states.push(t + '.' + st);
  assert.deepStrictEqual([...new Set(erwartet)].sort(), states.sort());
  // Zähl-Prüfstand wie im Vertrag (≤ 12 Zeichenaufrufe ohne Bild im Rahmen)
  for (const t of [RAHMEN, KNETE, PERLEN, KARTON]) {
    const r = g.draw(t);
    assert.ok(r.fillRect + r.drawImage <= 12 && r.missing.length === 0 && r.sprites.length > 0, t + ': ' + JSON.stringify(r));
  }
});

test('HD: Bild im Rahmen wackelt auf Halbpixel mit, sehr unruhige Bilder nehmen die 2:1-Vorschau', () => {
  const g = spiel();
  const a = api(g);
  const o = neu(g, RAHMEN, 1, 272);
  o.state.bild = a.neuesBild(g.S, { m: 1, f: 2, q: 0 });
  o.state.wiggle = 1;
  g.S.time = 0.05;                                  // sin(1,5)·1,5 → Versatz ≈ 1,5 logische px (Halbpixel)
  const cc = g.PS.Debug.countingContext({ log: true });
  g.PS.Art.begin(cc, H.VIEW);
  g.PS.Art.drawObject(g.S, o, false);
  const rahmen = cc.log.find((l) => l.startsWith('I '));
  const erstes = cc.log.find((l) => !l.startsWith('I '));
  assert.ok(rahmen && erstes, 'Rahmen-Bild und Bild-Overlay gezeichnet');
  // Rahmen-Bild oben links = (x, y − 2); Papier 2 px rechts davon: das Overlay wackelt im gleichen Halbpixel-Raster
  const x0 = Number(rahmen.split(' ')[2]);
  const lauf = Number(erstes.split(',')[0]);
  assert.ok(Number.isInteger(x0 * 2) && Number.isInteger(lauf * 2) && !Number.isInteger(x0), 'Halbpixel: ' + x0 + ', ' + lauf);
  assert.ok(lauf - x0 >= 2 && lauf - x0 < 18, 'Overlay auf dem Papier: ' + (lauf - x0));
  // Mit Offscreen-Fläche (Browser): das Bild wird einmal gemalt, danach Rahmen + Bild = 2 drawImage, 0 Rechtecke
  const made = [];
  g.PS.Render.setFactory((w, h) => {
    const c = g.PS.Debug.countingContext();
    const cv = { width: w, height: h, getContext: () => c, ctx: c };
    made.push(cv);
    return cv;
  });
  try {
    for (let i = 0; i < 3; i++) {
      const c3 = g.PS.Debug.countingContext();
      g.PS.Art.begin(c3, H.VIEW);
      g.PS.Art.drawObject(g.S, o, false);
      assert.deepStrictEqual([c3.counts.drawImage, c3.counts.fillRect], [2, 0], 'Durchgang ' + i);
    }
    assert.strictEqual(made.length, 1, 'eine Fläche je Bild');
    assert.deepStrictEqual([made[0].width, made[0].height], [32, 24], '2×-Raster: 1 Zelle = 1 Bildpunkt');
    assert.ok(made[0].ctx.counts.fillRect > 0 && made[0].ctx.counts.fillRect <= 120);
  } finally { g.PS.Render.setFactory(null); }
  // schlimmster Fall: Schachbrett → zu viele Halbpixel-Läufe → Vorschau 2:1 (ganze px, ≤ 96 Läufe)
  a.malen.start(g.S);
  const z = a.malen.zellen();
  for (let i = 0; i < 768; i++) z[i] = ((i + Math.floor(i / 32)) % 8) + 1;
  o.state.bild = a.malen.fertig(g.S, {});
  o.state.wiggle = 0;
  const c2 = g.PS.Debug.countingContext({ log: true });
  g.PS.Art.begin(c2, H.VIEW);
  g.PS.Art.drawObject(g.S, o, false);
  const rects = c2.log.filter((l) => !l.startsWith('I '));
  assert.ok(rects.length > 0 && rects.length <= 120, rects.length + ' Rechtecke');
  assert.ok(rects.every((l) => Number.isInteger(Number(l.split(',')[2]))), 'Vorschau in ganzen px');
});

test('HD: Hand-Ding, Partikel je Farbe, Symbole und Malmodus-Knöpfe zeichnen Bilder', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  // Hand-Ding am Handpunkt (Pivot), auch für den Figuren-Kern als sprite angemeldet
  assert.strictEqual(PS.R.items[N('bild')].sprite, 'item.basteln:bild');
  PS.R.items[N('bild')].draw(100, 120, 1);
  assert.deepStrictEqual(plain(cc.sprites), ['item.basteln:bild']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Partikel: Farbe → Bild, unbekannte Farbe → alter Standard (rosa Perle, orange Knete, blauer Klecks)
  const C = PS.C;
  S.particles.length = 0;
  for (const [kind, color] of [['perle', C.yellow], ['perle', null], ['knete', C.teal], ['knete', '#123456'], ['klecks', C.red], ['klecks', C.ink], ['klecks', null]]) {
    S.particles.push({ kind: N(kind), x: 100.3, y: 90.6, vx: 0, vy: 0, t: 0.1, life: 1, color, g: 0, floor: null, seed: 0.5 });
  }
  cc.sprites.length = 0;
  const f0 = cc.counts.fillRect;
  PS.Art.drawParticles(S, Object.assign({ loc: PS.Loc.home }, H.VIEW));
  assert.deepStrictEqual(plain(cc.sprites), ['p.basteln:perle.1', 'p.basteln:perle.4', 'p.basteln:knete.7', 'p.basteln:knete.1',
    'p.basteln:klecks.0', 'p.basteln:klecks.7', 'p.basteln:klecks.4']);
  assert.strictEqual(cc.counts.fillRect, f0);
  S.particles.length = 0;
  // Symbole: der Kern nimmt icon.<name>, sobald es das Bild gibt
  cc.sprites.length = 0;
  PS.Art.icon(N('pinsel'), 10, 10);
  PS.Art.icon(N('knete'), 20, 10);
  assert.deepStrictEqual(plain(cc.sprites), ['icon.basteln:pinsel', 'icon.basteln:knete']);
  // Malmodus: Töpfe, aktiver Topf, Wolke, Häkchen und Klebestreifen als Bilder; Tisch, Papier und Bild bleiben Code
  const mode = PS.R.ui.modes[N('malen')];
  mode.enter(S);
  const m0 = H.missingNow(PS);
  const c2 = PS.Debug.countingContext({ sprites: true }), view = { viewW: 288, H: 216, camX: 0, extra: 0 };
  PS.Art.begin(c2, view);
  mode.draw(c2, S, view);
  const want = ['ui.basteln:klebe', 'ui.basteln:klebe', 'ui.basteln:topf.1.aktiv'];
  for (let v = 2; v <= 8; v++) want.push('ui.basteln:topf.' + v);
  want.push('ui.basteln:wolke', 'ui.basteln:haken');
  assert.deepStrictEqual(plain(c2.sprites), want);
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.ok(c2.counts.fillRect <= 20, c2.counts.fillRect + ' Rechtecke (Tisch, Papier, Auswahlfläche)');
  mode.exit(S);
});

test('Spielstand: Bilder und Rahmen bleiben, auch ohne das Pack dazwischen', () => {
  const g = spiel();
  const o = neu(g, RAHMEN, 1, 272);
  o.state.bild = api(g).neuesBild(g.S, { m: 6, f: 1, q: 1 });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.bild, o.state.bild);
  assert.ok(wieder.S.ext[ID].bilder.some((b) => b.id === o.state.bild));
});
