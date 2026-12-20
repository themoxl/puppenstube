// Tests für das Pack „album“ (Fotos & Sticker).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'album';
const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const api = (g) => g.PS.Packs.api(ID);
const def = (g) => g.PS.Packs.def(ID);

const obj = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
const rect = (g, o) => Object.assign(g.PS.Loc.of(o).objRect(o), { cx: o.x + g.PS.R.types[o.type].w / 2 });
// Objekte aus dem vm-Kontext vergleichen (eigene Prototypen): über JSON
const eq = (a, b, m) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m);
const kamera = (g) => g.PS.R.ui.buttons.find((b) => b.id === 'album:kamera');

test('Favoriten überleben Ersetzen, automatische Schnappschüsse und erneutes Laden', () => {
  const g = spiel(), A = api(g), S = g.S;
  const p = A.foto(S, {});
  assert.ok(p && A.favorit(S, p.i, true));
  g.PS.Settings.set(ID, 'voll', 'ersetzen');
  for (let i = 0; i < 80; i++) assert.ok(A.foto(S, {}));
  assert.ok(S.ext.album.f.some((q) => q.i === p.i && q.fav));
  const own = S.ext.album.f.map((q) => q.i);
  for (let i = 0; i < 80; i++) {
    for (let j = 0; j < S.chars.length; j++) S.chars[j].look.hair = '#' + (i * 19723 + j * 128 + 31).toString(16).padStart(6, '0');
    A.autoFoto(S, 'schnapp', {});
  }
  eq(S.ext.album.f.map((q) => q.i), own, 'Automatik darf kein eigenes Foto überschreiben');
  const next = g.reload();
  assert.ok(next.S.ext.album.f.some((q) => q.i === p.i && q.fav));
  assert.ok(JSON.stringify(next.S.ext.album).length < 20480);
});

test('registriert sich: Kamera-Knopf oben rechts, Dinge, Töne, Symbole, 26 eigene Sticker, Rahmen im Elternzimmer', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  eq(g.PS.Packs.errors(), []);
  assert.strictEqual(kamera(g).slot, 'oben-rechts');
  // Belegungsplan: nur der Rahmen hat einen Platz (Wand im Elternzimmer, OG x 76, ifFree), Fotowand und Fotoalbum
  // gibt es über die Kiste. Ob er hängt, entscheiden die Wandregeln des Kerns (Wand gegen Wand, core/pflege).
  eq(def(g).placements.map((p) => [p.type, p.level, p.x, p.ifFree]), [['album:fotorahmen', 1, 76, true]]);
  // familien-editor sucht familienbuchReiter: Fotos und Sticker als Reiter { icon, items }
  const tabs = api(g).familienbuchReiter(g.S);
  eq(tabs.map((t) => [t.icon, t.items.length > 0]), [['album:foto', true], ['album:sticker', true]]);
  for (const t of ['fotorahmen', 'fotowand', 'fotoalbum', 'stativ', 'stickerfund']) {
    const T = g.PS.R.types['album:' + t];
    assert.ok(T && typeof T.tap === 'function' && T.use, t);
    if (T.use.sfx) assert.ok(g.PS.audio.has(T.use.sfx));
  }
  for (const s of ['photo_click', 'photo_page', 'sticker_found', 'timer_beep']) assert.ok(g.PS.audio.has('album:' + s), s);
  assert.strictEqual(api(g).sticker().length, 26);
});

test('Kamera-Knopf: Foto der Ansicht mit der Familie, Polaroid fliegt, erste Sticker', () => {
  const g = spiel();
  kamera(g).press(g.S, { camX: 0, viewW: 504 });
  const d = g.S.ext.album;
  assert.strictEqual(d.f.length, 1);
  const p = d.f[0];
  assert.strictEqual(p.f.length, 3);                              // Mama, Papa, Kind
  assert.ok(p.f.every((e) => d.lk[e[0]]));                         // Aussehen gemerkt
  assert.ok(g.S._album.knips && g.S._album.knips.i === p.i);
  for (const s of ['kamera', 'herz', 'katze']) assert.ok(api(g).hat(g.S, 'album:' + s), s);
  // Nachtfoto gibt den Mond
  g.S.clock = 0.85;
  kamera(g).press(g.S, { camX: 0, viewW: 504 });
  assert.ok(api(g).hat(g.S, 'album:mond'));
  assert.ok(JSON.stringify(d).length < 2000);
  g.check();
});

test('Antippen: Rahmen und Wand blättern, Album schlägt auf, Stativ löst nach 2 s aus, Briefchen gibt Sticker', () => {
  const g = spiel();
  const A = api(g), S = g.S;
  const p1 = A.foto(S, {}), p2 = A.foto(S, {});
  const rahmen = obj(g, 'album:fotorahmen', 1, 270), wand = obj(g, 'album:fotowand', 0, 224);
  const T = g.PS.R.types;
  T['album:fotorahmen'].tap(S, rahmen, rect(g, rahmen));
  assert.strictEqual(rahmen.state.foto, p1.i);                     // vom neuesten zum älteren
  T['album:fotorahmen'].tap(S, rahmen, rect(g, rahmen));
  assert.strictEqual(rahmen.state.foto, p2.i);                     // danach wieder das neueste
  T['album:fotowand'].tap(S, wand, rect(g, wand));
  assert.ok(wand.state.foto > 0 && wand.state.wiggle > 0);
  const buch = obj(g, 'album:fotoalbum', 0, 150);
  T['album:fotoalbum'].tap(S, buch, rect(g, buch));
  assert.ok(buch.state.open > 0);
  // Selbstauslöser
  const stativ = obj(g, 'album:stativ', 0, 430);
  T['album:stativ'].tap(S, stativ, rect(g, stativ));
  assert.ok(stativ.state.ausl > 0);
  const vorher = S.ext.album.f.length;
  S.time += 1;
  g.PS.Packs.call(ID, 'tick', S, 0.1, 0.1);
  assert.strictEqual(S.ext.album.f.length, vorher);
  S.time += 1.2;
  g.PS.Packs.call(ID, 'tick', S, 0.1, 0.1);
  assert.strictEqual(S.ext.album.f.length, vorher + 1);
  assert.strictEqual(stativ.state.ausl, 0);
  // Glitzer-Briefchen
  const fund = obj(g, 'album:stickerfund', 0, 300);
  T['album:stickerfund'].tap(S, fund, rect(g, fund));
  assert.strictEqual(fund.state.gefunden, 1);
  assert.strictEqual(Object.keys(S.ext.album.st).filter((id) => A._intern.FUND.includes(id)).length, 1);
  g.PS.Packs.call(ID, 'tickSlow', S);
  assert.ok(!g.PS.Sim.findObj(S, fund.id));                        // aufgeräumt
});

test('Benutzen: anschauen macht glücklich, Stativ macht ein Schnappschuss-Foto, Figur sammelt Sticker', () => {
  const g = spiel();
  const S = g.S, T = g.PS.R.types, mama = g.PS.Sim.findChar(S, 'mama'), kind = g.PS.Sim.findChar(S, 'kind');
  const stativ = obj(g, 'album:stativ', 0, 100), fund = obj(g, 'album:stickerfund', 0, 120);
  const papa = g.PS.Sim.findChar(S, 'papa');
  papa.level = 0; papa.x = 150; kind.level = 1; kind.x = 120;
  T['album:stativ'].use.end(S, mama, stativ, false);
  assert.strictEqual(S.ext.album.a.length, 1);
  assert.strictEqual(S.ext.album.a[0].a, 'schnapp');
  assert.strictEqual(S.ext.album.a[0].f.length, 1);               // Papa; nicht die Fotografin, nicht das Kind oben
  T['album:stickerfund'].use.end(S, kind, fund, false);
  assert.strictEqual(fund.state.gefunden, 1);
  T['album:fotoalbum'].use.end(S, kind, fund, true);               // unterbrochen: nichts passiert
  assert.ok(T['album:fotorahmen'].use.appeal(S) > 1);              // mit Fotos lockt der Rahmen mehr
});

test('Cmd.use über den Kern: Kind blättert im Fotoalbum (Spaß steigt)', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const buch = obj(g, 'album:fotoalbum', 1, 300);
  kind.needs.fun = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, buch));
  g.run(30);
  assert.ok(kind.needs.fun > 30);
  g.check();
});

test('Automatische Fotos mit Goldrahmen: Lebensphase, 5 Herzen, Geburtstag mit Kuchen-Sticker, nicht doppelt', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  PS.emit('charStageChanged', { S, c: kind, from: 'kind', to: 'teen' });
  PS.emit('charStageChanged', { S, c: kind, from: 'kind', to: 'teen' });   // gleich danach: kein zweites
  PS.emit('relChanged', { S, a: mama, b: papa, f: 100, prev: 90 });
  PS.emit('relChanged', { S, a: mama, b: papa, f: 100, prev: 100 });       // schon 5 Herzen: nichts
  PS.emit('party:geburtstag', { S, c: kind });
  const arten = S.ext.album.a.map((p) => p.a);
  eq(arten, ['stufe', 'freunde', 'geburtstag']);
  assert.ok(S.ext.album.a[2].m.some((m) => m[0] === 8));            // Kuchen im Bild
  assert.ok(api(g).hat(S, 'album:kuchen'));
  PS.Settings.set(ID, 'auto', false);
  PS.emit('feste:fest', { S });
  assert.strictEqual(S.ext.album.a.length, 3);                     // Elternschalter aus
});

test('Grenzen: 60 eigene (voll: Kamera wackelt oder ersetzen), 30 automatische (Schnappschüsse zuerst), < 20 KB', () => {
  const g = spiel();
  const A = api(g), S = g.S;
  for (let i = 0; i < 60; i++) assert.ok(A.foto(S, {}));
  assert.strictEqual(A.foto(S, {}), null);                         // voll: nichts geht verloren
  assert.ok(S._album.voll === S.time);                             // Hinweis: Buch wackelt
  g.PS.Settings.set(ID, 'voll', 'ersetzen');
  const erstes = S.ext.album.f[0].i;
  assert.ok(A.foto(S, {}));
  assert.strictEqual(S.ext.album.f.length, 60);
  assert.ok(S.ext.album.f[0].i > erstes);
  A.autoFoto(S, 'geburt', {});
  for (let i = 0; i < 40; i++) A.autoFoto(S, 'schnapp', {});
  assert.strictEqual(S.ext.album.a.length, 30);
  assert.ok(S.ext.album.a.some((p) => p.a === 'geburt'));          // großer Moment bleibt
  assert.ok(JSON.stringify(S.ext.album).length < 20480);
  g.check();
});

test('sanitize: Unsinnsdaten ergeben gültige, eindeutige Daten', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  for (const junk of [undefined, null, 7, 'x', [], { f: 'viel' }, { f: [null, 3, { i: 'a' }], a: [{}], lk: [], st: 5 }]) {
    const d = san(junk);
    eq([d.f, d.a], [[], []]);
    assert.ok(d.n >= 1);
  }
  const d = san({ n: -4, f: [{ i: 5, f: [['l1', 99, -3, 9], 'quatsch'], p: [['rot', 500]], m: [[999, 1]], b: 'blau', w: 77, dl: 'x' },
    { i: 5 }, { i: 2, h: NaN }], a: [{ i: 9, a: 'unbekannt' }], lk: { l1: ['#zzz', 3, 9, null, 1, 8, 'ja'], boese: [] },
  st: { 'album:mond': 3, 'kaputt': 1, 'x:y': 'z' }, orte: { 'Stadt!': 1, stadt: 1 }, zahl: -1, sm: 'ja' });
  eq(d.f.map((p) => p.i), [2, 5]);
  eq(d.f[1].f, [['l1', 5, 0, 5]]);
  eq(d.f[1].p, [['#f29b4a', 100]]);
  eq(d.f[1].m, []);
  assert.strictEqual(d.a[0].a, 'schnapp');
  assert.strictEqual(d.n, 10);
  eq(Object.keys(d.lk), ['l1']);
  eq(d.st, { 'album:mond': 3, 'x:y': 0 });
  eq(d.orte, { stadt: 1 });
  eq(san(JSON.parse(JSON.stringify(d))), d);   // stabil
});

test('Sticker anderer Packs und Zeichnen: grau bis gefunden, kein Zufall, kein NaN, im Budget', () => {
  const g = spiel();
  const A = api(g), S = g.S, PS = g.PS;
  const gemalt = [];
  assert.ok(A.registriere({ id: 'strand:muschel', draw(x, y, grau) { gemalt.push(grau); PS.Art.R(x, y, 16, 16, grau ? '#cccccc' : '#f49ac1'); } }));
  assert.ok(!A.registriere({ id: 'strand:muschel', draw() {} }));   // doppelt
  assert.ok(!A.registriere({ id: 'ohne-doppelpunkt', draw() {} }));
  const items = A.stickerReiter(S).items;
  assert.strictEqual(items.length, 27);
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  let rng = 0;
  // Zeichenaufrufe (HD: fillRect + drawImage; Karten, Sticker und feste Motive sind Bilder)
  const zeichne = (fn) => {
    const r0 = PS.U.rngCalls(); cc.reset(); fn(); rng += PS.U.rngCalls() - r0; assert.strictEqual(cc.counts.nan, 0);
    return cc.counts.fillRect + (cc.counts.drawImage || 0);
  };
  zeichne(() => items[26].draw(PS.Art, 0, 0, 48, 44));
  assert.ok(A.gefunden(S, 'strand:muschel', { c: PS.Sim.findChar(S, 'kind') }));
  assert.ok(!A.gefunden(S, 'strand:muschel'));
  zeichne(() => items[26].draw(PS.Art, 0, 0, 48, 44));
  eq(gemalt, [true, false]);
  // Fotos groß und klein, Kacheln, Blende mit Polaroid-Flug und Sticker, Großansicht
  const p = A.foto(S, { x0: 0, x1: 504 });
  A.autoFoto(S, 'fest', {});
  for (const [w, h, max] of [[144, 108, 300], [36, 27, 120], [10, 7, 40]]) {
    const n = zeichne(() => A.zeichneFoto(p, 0, 0, w, h));
    assert.ok(n <= max, w + ': ' + n);
  }
  for (const it of A.fotoReiter(S).items.concat(items)) assert.ok(zeichne(() => it.draw(PS.Art, 0, 0, 48, 44)) <= 120);
  for (const dt of [0.1, 0.3, 0.8, 1.2]) {
    const n = zeichne(() => def(g).render[0].draw(PS.Art, Object.assign({}, S, { time: S._album.knips.t + dt }), { viewW: 352, H: 216 }));
    assert.ok(n <= 300, 'Blende ' + n);
  }
  assert.ok(A.zeige(S, p.i));
  const n = zeichne(() => def(g).ui.modes['album:ansehen'].draw(cc, S, { viewW: 352, H: 216 }));
  assert.ok(n > 20 && n <= 300, 'Großansicht ' + n);
  assert.strictEqual(rng, 0);
});

test('Erinnerungsfoto: Erwachsene knipsen nur, wenn zwei andere beisammen sind', () => {
  const g = spiel();
  const S = g.S, PS = g.PS, act = PS.R.actions['album:erinnerungsfoto'];
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => PS.Sim.findChar(S, id));
  const ctx = { dl: 1 };
  assert.strictEqual(act.plan(S, mama, ctx), null);                // Familie verteilt
  papa.level = kind.level = mama.level; papa.x = mama.x + 20; kind.x = mama.x - 20;
  const plan = act.plan(S, mama, ctx);
  assert.ok(plan && plan.score > 0);
  act.done(S, mama, {}, false);
  assert.strictEqual(S.ext.album.a.length, 1);
  assert.strictEqual(S.ext.album.a[0].f.length, 2);                // ohne die Fotografin
  assert.strictEqual(act.plan(S, mama, ctx), null);                // gerade erst geknipst
  assert.strictEqual(act.plan(S, kind, ctx), null);                // Kinder knipsen nicht von selbst
  // Miteinander-Rad: „mach ein Foto von mir“ wird ein eigenes Foto vom Gegenüber
  assert.strictEqual(act.ring.icon, 'album:kamera');
  act.done(S, mama, { ziel: 'kind' }, false);
  assert.strictEqual(S.ext.album.f.length, 1);
  assert.ok(S.ext.album.f[0].f.length >= 1);
  PS.Settings.set(ID, 'knipsen', false);
  S.ext.album.snap = -1e6;
  assert.strictEqual(act.plan(S, mama, ctx), null);
});

test('Erinnerungsfoto erscheint in g.rank', () => {
  const g = spiel();
  const [mama, papa, kind] = ['mama', 'papa', 'kind'].map((id) => g.PS.Sim.findChar(g.S, id));
  papa.level = kind.level = mama.level; papa.x = mama.x + 20; kind.x = mama.x - 20;
  for (const n in mama.needs) mama.needs[n] = 95;
  g.S.clock = 0.3;
  assert.ok(g.rank(mama).some((p) => p.id === 'album:erinnerungsfoto'));
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  api(g).foto(g.S, {});
  api(g).gefunden(g.S, 'album:mond');
  g.roundtrip();
  const wieder = g.reload({ exclude: [ID] }).reload();
  assert.strictEqual(wieder.S.ext.album.f.length, 1);
  assert.ok(api(wieder).hat(wieder.S, 'album:mond'));
});

test('Ohne optionale Packs und mit Geld aus: Preise sind ganze Zahlen, alles gratis, Glitzer-Briefchen morgens', () => {
  const g = spiel(3);
  for (const t of ['fotorahmen', 'fotowand', 'fotoalbum', 'stativ']) {
    const price = g.PS.Wallet.price('album:' + t);
    assert.ok(Number.isInteger(price) && price >= 0);
    assert.ok(g.PS.Wallet.canPay(g.S, price));
  }
  assert.strictEqual(g.PS.Packs.api('geld'), null);
  let n = 0;
  for (let i = 0; i < 20 && !n; i++) { g.PS.emit('dayStart', { S: g.S, day: i }); n = g.S.objects.filter((o) => o.type === 'album:stickerfund').length; }
  assert.strictEqual(n, 1);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Bilder aus src/packs/53-album/art/album.json

// Zähl-Kontext mit Frame-Namen und Protokoll; liefert { fillRect, drawImage, sprites, log, missing }
function hdZeichne(g, fn) {
  const PS = g.PS, m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn(cc);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: cc.sprites.slice(),
    log: cc.log.filter((l) => l[0] === 'I'), missing: H.missingSince(PS, m0) };
}

test('HD: jeder Typ zeichnet über sprite ohne fehlende Frames (Tag/Nacht, Zustände, Animationen)', () => {
  const g = spiel();
  const T = g.PS.R.types;
  // ohne Fotos: genau ein Bild (das Kinderbild ist im Bild), kein Rechteck
  const erwartet = {
    'album:fotorahmen': ['album:fotorahmen'], 'album:fotowand': ['album:fotowand'],
    'album:fotoalbum': ['album:fotoalbum.zu', 'album:fotoalbum.offen'], 'album:stativ': ['album:stativ'],
    'album:stickerfund': ['album:stickerfund.0'],
  };
  for (const t of Object.keys(erwartet)) {
    assert.ok(T[t].sprite && typeof T[t].draw === 'function', t + ': sprite, draw bleibt als Rückfall');
    for (const night of [false, true]) {
      const r = g.draw(t, { night });
      eq(r.missing, [], t);
      eq(r.sprites, erwartet[t], t);
      assert.strictEqual(r.fillRect, 0, t);
      assert.strictEqual(r.drawImage, 1, t);
    }
  }
  // Lämpchen 2 Hz (je 250 ms rot/aus), Funkeln wandert je 0,5 s; eingesammelt: nichts
  const bei = (t, state, time) => {
    const t0 = g.S.time;
    g.S.time = time;
    const r = g.draw(t, { state });
    g.S.time = t0;
    eq(r.missing, []);
    return r.sprites;
  };
  eq([0, 0.3, 0.55].map((s) => bei('album:stativ', { ausl: 9 }, s)), [['album:stativ.an.0'], ['album:stativ.an.1'], ['album:stativ.an.0']]);
  eq([0, 0.6, 1.2, 1.7].map((s) => bei('album:stickerfund', {}, s)),
    [['album:stickerfund.0'], ['album:stickerfund.1'], ['album:stickerfund.2'], ['album:stickerfund.3']]);
  const weg = g.draw('album:stickerfund', { state: { gefunden: 1 } });
  eq([weg.fillRect, weg.drawImage, weg.missing], [0, 0, []]);
  // Anker: Briefchen ragt 1 px nach oben, offenes Album 2 px links und rechts über objRect
  const probe = (t, state) => ({ id: 'p', type: t, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ wiggle: 0, open: 0 }, T[t].state || {}, state) });
  const lage = (t, state) => hdZeichne(g, () => g.PS.Art.drawObject(g.S, probe(t, state), false)).log[0].split(' ').slice(2).join(' ');
  const rf = g.PS.Loc.of(probe('album:stickerfund')).objRect(probe('album:stickerfund'));
  const rb = g.PS.Loc.of(probe('album:fotoalbum')).objRect(probe('album:fotoalbum'));
  assert.strictEqual(lage('album:stickerfund', {}), [rf.x, rf.y - 1, 10, 9, 1, ''].join(' '));
  assert.strictEqual(lage('album:fotoalbum', { open: 1 }), [rb.x - 2, rb.y, 18, 10, 1, ''].join(' '));
});

test('HD: echte Fotos liegen im Loch der Bilder (Rahmen mit Glanz, Wand mit Karten und Nadeln, offenes Album)', () => {
  const g = spiel();
  const A = api(g), S = g.S, T = g.PS.R.types;
  A.foto(S, {}); A.foto(S, {}); A.autoFoto(S, 'fest', {});
  const rahmen = g.draw('album:fotorahmen', { state: {} });
  eq(rahmen.sprites, ['album:fotorahmen', 'album:fotorahmen.glanz']);
  assert.ok(rahmen.fillRect > 0);
  const wand = g.draw('album:fotowand', { state: {} });
  eq(wand.missing, []);
  eq(wand.sprites.slice().sort(), ['album:fotowand', 'album:fotowand.karte', 'album:fotowand.karte.gold', 'album:fotowand.nadel.blau',
    'album:fotowand.nadel.gelb', 'album:fotowand.nadel.rot']);
  // weniger Zeichenaufrufe als der alte Code (der als Rückfall bleibt)
  const alt = hdZeichne(g, () => T['album:fotowand'].draw(100, 50, 26, 18, { foto: 0 }, S));
  assert.ok(wand.fillRect + wand.drawImage < alt.fillRect, wand.fillRect + wand.drawImage + ' < ' + alt.fillRect);
  const buch = g.draw('album:fotoalbum', { state: { open: 1 } });
  eq([buch.sprites, buch.missing], [['album:fotoalbum.offen'], []]);
  assert.ok(buch.fillRect > 0 && buch.fillRect <= 20, 'zwei Mini-Fotos: ' + buch.fillRect);
  // ein einziges Foto: die anderen Wandkarten bleiben das Kinderbild im Bild
  const g1 = spiel(2);
  api(g1).foto(g1.S, {});
  eq(g1.draw('album:fotowand', { state: {} }).sprites, ['album:fotowand', 'album:fotowand.karte', 'album:fotowand.nadel.rot']);
});

test('HD: Posen-Overlays, Konfetti, Sticker, Polaroid-Karten, Buch, Jahreszeit und Motive großer Fotos als Bilder', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = api(g), D = def(g);
  // Posen: Buch vor dem Bauch blättert im Takt der Arme (c.anim), Kamera vor dem Gesicht; Anker wie der alte Code
  const F = { x: 100, bodyTop: 150, headTop: 140 };
  const bl = (anim) => hdZeichne(g, () => D.poses['album:blaettern'].overlay(S, { anim }, F));
  eq(bl(0).log, ['I pose.album:blaettern.over.0 96 150 9 6 1 ']);
  eq(bl(0.8).sprites, ['pose.album:blaettern.over.1']);
  eq([0, 0.8, 1.4].map((t) => D.poses['album:blaettern'].arms(t)[1]), [0, 1, 0]);   // gleicher Takt
  eq(hdZeichne(g, () => D.poses['album:knipsen'].overlay(S, {}, F)).log, ['I pose.album:knipsen.over 96 140 8 8 1 ']);
  // Konfetti nach p.seed, oben links am Partikel (Halbpixel)
  for (let i = 0; i < 5; i++) {
    const r = hdZeichne(g, () => PS.R.particles['album:konfetti'](PS.Art, { seed: (i + 0.5) / 5, x: 10.3, y: 20 }, 10, 20));
    eq([r.fillRect, r.log], [0, ['I p.album:konfetti.' + i + ' 10.5 20 2 2 1 ']]);
  }
  // Sticker: alle 26 eigenen bunt und grau als Bild (Schneiderand 1 px um x, y), fremde ohne Grau-Form grau umrissen
  for (const id of A.sticker()) {
    for (const grau of [false, true]) {
      const r = hdZeichne(g, () => A.zeichneSticker(id, 10, 20, grau));
      eq([r.fillRect, r.log], [0, ['I sticker.' + id + (grau ? '.grau' : '') + ' 9 19 18 18 1 ']]);
    }
  }
  A.registriere({ id: 'strand:muschel', draw(x, y) { PS.Art.R(x, y, 16, 16, '#f49ac1'); } });
  eq(hdZeichne(g, () => A.zeichneSticker('strand:muschel', 10, 20, true)).sprites, ['sticker.album:fremd.grau']);
  eq(hdZeichne(g, () => A.zeichneSticker('strand:muschel', 10, 20, false)).fillRect, 1);   // fremde Zeichnung bleibt
  // Polaroid-Flug (weiß/Gold), Bildtafel-Kachel, Großansicht mit Jahreszeit, „Album voll“-Buch
  const p = A.foto(S, { x0: 0, x1: 504 });
  const blende = (dt) => hdZeichne(g, () => D.render[0].draw(PS.Art, Object.assign({}, S, { time: S._album.knips.t + dt }), { viewW: 352, H: 216 }));
  assert.ok(blende(0.8).sprites.includes('ui.album:polaroid.flug'));
  A.autoFoto(S, 'geburtstag', {});
  assert.ok(blende(0.8).sprites.includes('ui.album:polaroid.flug.gold'));
  const kachel = hdZeichne(g, () => A.fotoReiter(S).items[1].draw(PS.Art, 0, 0, 48, 44));
  eq([kachel.sprites[0], kachel.missing], ['ui.album:polaroid.kachel', []]);
  A.zeige(S, p.i);
  const gross = hdZeichne(g, () => D.ui.modes['album:ansehen'].draw(null, S, { viewW: 352, H: 216 }));
  eq(gross.missing, []);
  assert.ok(gross.sprites.includes('ui.album:polaroid.gross'));
  assert.ok(gross.sprites.includes('ui.album:jahreszeit.' + ['fruehling', 'sommer', 'herbst', 'winter'][p.s]));
  S._album.voll = S.time;
  eq(hdZeichne(g, () => D.render[0].draw(PS.Art, S, { viewW: 352, H: 216 })).sprites.filter((n) => n === 'ui.album:buch'), ['ui.album:buch']);
  // Motive großer Fotos (Stufe 2): draußen am Tag, draußen nachts im Regen, drinnen nachts und am Tag
  const foto = (o) => Object.assign({ i: 7, a: '', t: 0, h: 0.5, dl: 10, l: 'zuhause', o: 1, b: '', w: 0, s: 1, f: [], p: [], m: [] }, o);
  const motive = (o) => {
    const r = hdZeichne(g, () => A.zeichneFoto(foto(o), 0, 0, 144, 108));
    eq(r.missing, []);
    return [...new Set(r.sprites)].sort();   // Girlande: 9 Wimpel aus 5 Bildern
  };
  eq(motive({ m: [[0, 10], [17, 50], [13, 50]] }), ['album:motiv.baum', 'album:motiv.lampe', 'album:motiv.sonne', 'album:motiv.wimpel.0',
    'album:motiv.wimpel.1', 'album:motiv.wimpel.2', 'album:motiv.wimpel.3', 'album:motiv.wimpel.4']);
  eq(motive({ dl: 2, w: 2, m: [[17, 50], [8, 20], [12, 80]] }), ['album:motiv.kuchen', 'album:motiv.lampe.an', 'album:motiv.mond',
    'album:motiv.schneemann', 'album:motiv.wolke.gross.grau', 'album:motiv.wolke.klein.grau']);
  eq(motive({ dl: 2, o: 0, b: '#e6def5', m: [[9, 30], [11, 50], [7, 70]] }), ['album:motiv.fenster.nacht', 'album:motiv.fernseher',
    'album:motiv.haengelampe.an', 'album:motiv.herz', 'album:motiv.wiege']);
  eq(motive({ o: 0, b: '#e6def5', m: [[2, 20], [3, 40], [4, 60]] }), ['album:motiv.bett', 'album:motiv.fenster', 'album:motiv.haengelampe',
    'album:motiv.sofa', 'album:motiv.wanne']);
  eq(motive({ w: 1, m: [[1, 20], [16, 40], [6, 60]] }), ['album:motiv.blume', 'album:motiv.pflanze', 'album:motiv.schaukel',
    'album:motiv.wolke.gross', 'album:motiv.wolke.klein']);
  eq(motive({ m: [[5, 20], [10, 50], [14, 80]] }), ['album:motiv.koffer', 'album:motiv.messlatte', 'album:motiv.sonne', 'album:motiv.tisch']);
  eq(motive({ m: [[18, 20], [19, 50], [20, 80]] }), ['album:motiv.haus', 'album:motiv.krone', 'album:motiv.robbe', 'album:motiv.sonne']);
  eq(motive({ o: 0, b: '#e6def5', m: [[21, 50]] }), ['album:motiv.buehne', 'album:motiv.fenster', 'album:motiv.haengelampe']);
});

test('HD-Fix: Ausflugs- und Moment-Fotos zeigen Figuren und Requisite, Figuren und Motive als HD-Bilder', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = api(g), kind = PS.Sim.findChar(S, 'kind');
  // Ausflug: locationEnter kommt, solange die Figur noch reist; sie ist trotzdem auf dem Foto, neben dem Koffer
  const alt = { mode: kind.mode, loc: kind.loc };
  kind.mode = 'travel'; kind.loc = 'park';
  PS.emit('locationEnter', { S, e: kind, from: 'zuhause', to: 'park' });
  kind.mode = alt.mode; kind.loc = alt.loc;
  const aus = S.ext.album.a.find((p) => p.a === 'ausflug');
  assert.ok(aus, 'Ausflugsfoto');
  eq([aus.f.length, aus.m.map((m) => m[0])], [1, [10]]);
  // Großer Moment ohne Figur (baustelle:fertig): Haus als Requisite, alle vor Ort kommen mit aufs Bild
  const o = obj(g, 'album:stativ', 0, 40);
  PS.emit('baustelle:fertig', { S, o, c: null });
  const mo = S.ext.album.a.find((p) => p.a === 'moment');
  eq(mo.m.map((m) => m[0]), [18]);
  const vorOrt = S.chars.filter((c) => c.loc === 'zuhause' || c.loc == null).length;
  assert.strictEqual(mo.f.length, Math.min(4, vorOrt));
  // Krone, Robbe, Bühne je nach Moment (nicht doppelt binnen 20 s, darum Zeit weiter)
  for (const [ev, m, extra] of [['schloss:gekroent', 19, {}], ['zoo:show', 20, {}], ['buehne:vorstellung', 21, { art: 'ende' }]]) {
    S.time += 30;
    PS.emit(ev, Object.assign({ S, c: kind }, extra));
    const p = S.ext.album.a[S.ext.album.a.length - 1];
    eq([p.a, p.m.map((x) => x[0]), p.f.length > 0], ['moment', [m], true], ev);
  }
  // Gespeichert und wieder geladen: neue Motive überstehen sanitize
  const roh = JSON.parse(JSON.stringify(S.ext.album));
  eq(def(g).save.sanitize(roh).a.map((p) => p.m.map((m) => m[0])), S.ext.album.a.map((p) => p.m.map((m) => m[0])));
  // Zeichnen: Figuren über die Kern-Pipeline (HD-Bilder fig.*), Kachel mit halb so großen Motiv-Bildern
  const gross = hdZeichne(g, () => A.zeichneFoto(mo, 0, 0, 144, 108));
  eq(gross.missing, []);
  assert.ok(gross.sprites.some((n) => /^fig\./.test(n)), 'HD-Figuren: ' + gross.sprites.join(','));
  assert.ok(gross.sprites.includes('album:motiv.haus'));
  const kachel = hdZeichne(g, () => A.zeichneFoto(aus, 0, 0, 36, 27));
  eq(kachel.missing, []);
  assert.ok(kachel.sprites.includes('album:motiv.koffer'), 'Koffer als Bild: ' + kachel.sprites.join(','));
  assert.ok(kachel.sprites.some((n) => /^fig\./.test(n)));
  // Posen: Bett (Kinderbett des Grundhauses), Wanne, Tanz, Freude ohne Fehler und fehlende Bilder
  const posen = Object.assign({}, mo, { o: 0, b: '#e6def5', m: [], f: [0, 1, 2, 3, 4, 5].map((k) => [mo.f[0][0], k, k * 20, k]) });
  const r = hdZeichne(g, () => A.zeichneFoto(posen, 0, 0, 144, 108));
  eq([r.missing, PS.Packs.errors()], [[], []]);
  assert.ok(r.sprites.includes('bed_kid') && r.sprites.includes('album:motiv.wanne'));
  // Eingesammeltes Briefchen: sprite false = bewusst nichts
  const fund = obj(g, 'album:stickerfund', 0, 200);
  fund.state.gefunden = 1;
  assert.strictEqual(PS.R.types['album:stickerfund'].sprite(fund, S), false);
});

test('HD: ohne Bilddaten zeichnet der alte Code (Rückfall, Mischbetrieb)', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  for (const t of ['fotorahmen', 'fotowand', 'fotoalbum', 'stativ', 'stickerfund']) {
    const r = g.draw('album:' + t);
    eq([r.drawImage, r.missing], [0, []], t);
    assert.ok(r.fillRect > 0, t);
  }
  const A = api(g), p = A.foto(g.S, {});
  const r = hdZeichne(g, () => {
    A.zeichneFoto(p, 0, 0, 144, 108);
    A.zeichneSticker('album:mond', 0, 0, true);
    A._intern.polaroid(p, 0, 0, 30, 27);
  });
  eq([r.drawImage, r.missing], [0, []]);
  assert.ok(r.fillRect > 30);
});
