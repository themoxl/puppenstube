// Pack krabbeltiere: Insektenhotel, Wildblumen, Flieder, Ameisenhügel, Schnecke, Becherlupe, freie Tierchen.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'krabbeltiere';
const T = {
  hotel: ID + ':insektenhotel', wiese: ID + ':wildblumen', flieder: ID + ':fliederbusch',
  huegel: ID + ':ameisenhuegel', schnecke: ID + ':schnecke', lupe: ID + ':becherlupe',
};

function spiel(seed) {
  const g = H.game({ packs: [ID], seed: seed || 1 });
  g.S.clock = 0.3;                                  // Tag
  return g;
}
// Objekt in den Garten stellen
function stelle(g, type, x) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, type);
  return o;
}
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
const def = (g) => g.PS.Packs.def(ID);
const slow = (g, n) => { for (let i = 0; i < (n || 1); i++) g.PS.Packs.call(ID, 'tickSlow', g.S); };
const tick = (g, sec) => { for (let i = 0; i < Math.round(sec / 0.1); i++) g.PS.Packs.call(ID, 'tick', g.S, 0.1, 0.1); };
const tiere = (g, a) => (g.S._krabbel ? g.S._krabbel.b.filter((r) => r.a === a) : []);
// Zähl-Kontext mit Frame-Namen (plan/04 §9.1): was fn zeichnet, welche Bilder fehlen, Zufallsaufrufe
// Gespiegelte Bilder: der Zähl-Kontext nennt den Frame; Spiegeln wird über PS.Sprites.draw mitgeschrieben
// (flips[i] gehört zu sprites[i], solange alle Bilder über PS.Sprites.draw kommen)
function zeichne(g, fn) {
  const PS = g.PS, m0 = H.missingNow(PS), r0 = PS.U.rngCalls();
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  const sd = PS.Sprites.draw, flips = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
  try { fn(PS.Art); } finally { PS.Sprites.draw = sd; }
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: (cc.sprites || []).slice(),
    flips, missing: H.missingSince(PS, m0), rng: PS.U.rngCalls() - r0 };
}
// erster Tag der Jahreszeit setzen
function tagVon(g, jz) {
  for (let d = 0; d < 80; d++) { g.S.day = d; if (g.PS.Cal.season(g.S) === jz) return d; }
  throw new Error('keine Jahreszeit ' + jz);
}

test('Pack aktiviert allein (ohne optionale Packs, Geld aus) und alles ist gratis', () => {
  const g = spiel();
  const P = g.PS.Packs;
  assert.ok(P.has(ID));
  assert.strictEqual(P.errors().length, 0, JSON.stringify(P.errors()));
  for (const n of Object.values(T)) {
    assert.ok(g.PS.R.types[n], n);
    assert.strictEqual(g.PS.Wallet.canPay(g.S, g.PS.Wallet.price(n)), true, n + ' muss ohne Geld-Pack gratis sein');
  }
  assert.ok(g.PS.R.items[ID + ':lupe'] && g.PS.R.actions[ID + ':beobachten'] && g.PS.R.actions[ID + ':kaefer_zeigen']);
  g.run(60).check();
});

test('Benutzen über Cmd.use: jede Art hockt bzw. staunt und steht danach wieder auf', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const want = { [T.hotel]: ID + ':gucken', [T.wiese]: ID + ':gucken', [T.flieder]: ID + ':staunen',
    [T.huegel]: ID + ':gucken', [T.schnecke]: ID + ':gucken', [T.lupe]: ID + ':gucken' };
  let x = 392;
  for (const type of Object.keys(want)) {
    const o = stelle(g, type, x);
    x += 4;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), type);
    let pose = null;
    for (let i = 0; i < 400 && !pose; i++) { g.run(0.1); if (kind.mode === 'use' && kind.use) pose = kind.use.pose; }
    assert.strictEqual(pose, want[type], type);
    g.run(20);
    assert.ok(!(kind.use && kind.use.objId === o.id), type + ': hängt nicht fest');
    g.check();
    g.S.objects.splice(g.S.objects.indexOf(o), 1);
  }
});

test('Benutzen füllt Spaß auf und zeigt die Großansicht (use.ads, use.start)', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.needs.fun = 30;
  const o = stelle(g, T.lupe, 420);
  g.PS.Sim.Cmd.use(g.S, kind, o);
  g.run(40);
  assert.ok(kind.needs.fun > 30);
  assert.strictEqual(typeof kind._kblick, 'number');
});

test('Antippen: jedes Ding reagiert sofort (Hotel, Wiese, Flieder, Hügel, Schnecke, Becherlupe)', () => {
  const g = spiel();
  const types = def(g).types;
  slow(g);                                           // Vorrat der Tierchen anlegen
  const tap = (o) => types[o.type].tap(g.S, o, rect(g, o));
  const hotel = stelle(g, T.hotel, 380);
  const ein = [];
  g.PS.on(ID + ':eingezogen', (e) => ein.push(e.gaeste));
  tap(hotel);                                        // leer: der erste Gast zieht sofort ein
  assert.strictEqual(hotel.state.gaeste, 1);
  assert.deepStrictEqual(ein, [1]);
  assert.ok(hotel.state.open > 0);
  const wiese = stelle(g, T.wiese, 400);
  tap(wiese);
  assert.ok(wiese.state.wiggle > 0);
  const flieder = stelle(g, T.flieder, 430);
  tap(flieder);
  assert.ok(tiere(g, 3).length >= 1, 'Falter flattern hoch');
  const huegel = stelle(g, T.huegel, 460);
  tap(huegel);
  assert.ok(huegel.state.wiggle > 0);
  const schnecke = stelle(g, T.schnecke, 480);
  tap(schnecke);
  assert.ok(schnecke.state.open > 0, 'Schnecke zieht sich ins Haus zurück');
  const lupe = stelle(g, T.lupe, 300);
  const seen = new Set();
  for (let i = 0; i < 5; i++) { tap(lupe); seen.add(lupe.state.v); }
  assert.strictEqual(seen.size, 5, 'Durchwechseln zeigt fünf Tierchen');
  assert.ok(g.S.particles.length > 0);
  g.run(5).check();
});

test('Antippen über Cmd.tapObj ruft die eigene Reaktion', () => {
  const g = spiel();
  const lupe = stelle(g, T.lupe, 300);
  g.PS.Sim.Cmd.tapObj(g.S, lupe);
  assert.strictEqual(lupe.state.v, 1);
});

test('Marienkäfer landen auf Blumen, fliegen beim Antippen weg; Winter und Schalter: keine Tierchen', () => {
  const g = spiel(3);
  const wiese = stelle(g, T.wiese, 420);
  stelle(g, T.flieder, 450);
  for (let i = 0; i < 8; i++) { slow(g); tick(g, 1); }
  const kaefer = tiere(g, 1);
  assert.ok(kaefer.length >= 2, 'Marienkäfer da');
  assert.ok(kaefer.some((r) => r.m === 2), 'einer sitzt');
  assert.ok(tiere(g, 2).length >= 1, 'Biene summt');
  assert.ok(kaefer.some((r) => r.h === 'blumen_rechts'), 'auch auf den Grundhaus-Blumen');
  const aufWiese = kaefer.filter((r) => r.h === wiese.id && r.m === 2).length;
  def(g).types[T.wiese].tap(g.S, wiese, rect(g, wiese));
  assert.ok(aufWiese === 0 || tiere(g, 1).some((r) => r.m === 4), 'fliegt weg');
  // Zeichnen: Render-Hooks ohne Zufall, im Budget; mit Blatt nur Bilder (je Tierchen höchstens ein drawImage)
  const r = zeichne(g, (A) => { for (const h of g.PS.R.render) if (h.id.indexOf(ID + ':') === 0) h.draw(A, g.S, { loc: 'zuhause' }); });
  assert.strictEqual(r.rng, 0);
  assert.deepStrictEqual(r.missing, []);
  assert.strictEqual(r.fillRect, 0, 'nur Bilder');
  const n = g.S._krabbel.b.filter((x) => x.a).length;
  assert.ok(r.drawImage > 0 && r.drawImage <= n, r.drawImage + ' Bilder für ' + n + ' Tierchen');
  // Winter: alle fliegen weg
  g.S.day = 24;
  assert.strictEqual(g.PS.Cal.season(g.S), 'winter');
  for (let i = 0; i < 12; i++) { slow(g); tick(g, 1); }
  assert.strictEqual(g.S._krabbel.b.filter((r) => r.a).length, 0);
  // Elternschalter aus
  g.S.day = 0;
  g.PS.Settings.set(ID, 'tiere', false);
  for (let i = 0; i < 5; i++) { slow(g); tick(g, 1); }
  assert.strictEqual(tiere(g, 1).length, 0);
  g.check();
});

test('Freies Tierchen direkt antippen: Lupenblick, Entdeckung und freundliches Wegfliegen', () => {
  const g = spiel(), S = g.S, PS = g.PS;
  S.selectedId = null;
  stelle(g, T.wiese, 420);
  for (let i = 0; i < 10; i++) { slow(g); tick(g, 1); }
  const r = tiere(g, 1).find(r => r.m === 2);
  assert.ok(r, 'es sitzt ein Marienkäfer');
  const e = PS.emit('worldTapped', { S, loc: 'zuhause', x: r.x, y: r.y - 2, handled: false });
  assert.strictEqual(e.handled, true);
  assert.strictEqual(S._krabbel.blick.art, 0);
  assert.strictEqual(r.m, 4, 'der Marienkäfer fliegt freundlich davon');
  assert.ok(PS.Packs.api(ID).gesehen(S, 'marienkaefer') >= 1);
  const bild = zeichne(g, (A) => {
    PS.R.render.find(h => h.id === ID + ':lupenblick').draw(A, S, { loc: 'zuhause', camX: 92, viewW: 352 });
  });
  assert.ok(bild.drawImage + bild.fillRect > 0);
  assert.deepStrictEqual(bild.missing, []);
  tick(g, 3);
  assert.strictEqual(S._krabbel.blick, null, 'Lupenblick verschwindet wieder');
  assert.strictEqual(PS.emit('worldTapped', { S, loc: 'stadt', x: r.x, y: r.y, handled: false }).handled, false);
});

test('Insektenhotel: jeden Morgen ein neuer Gast, höchstens 6, im Winter keiner', () => {
  const g = spiel();
  const hotel = stelle(g, T.hotel, 380);
  for (let d = 1; d <= 8; d++) g.PS.emit('dayStart', { S: g.S, day: d, weekday: d % 7, workday: true });
  assert.strictEqual(hotel.state.gaeste, 6);
  const leer = stelle(g, T.hotel, 470);
  g.S.day = 25;
  g.PS.emit('dayStart', { S: g.S, day: 25, weekday: 4, workday: true });
  assert.strictEqual(leer.state.gaeste, 0);
});

test('Schnecke kriecht draußen mit Glitzerspur, bleibt in der Welt, hält beim Antippen und im Winter an', () => {
  const g = spiel();
  const sn = stelle(g, T.schnecke, 470);
  const t = def(g).types[T.schnecke];
  const x0 = sn.x;
  for (let i = 0; i < 300; i++) t.tick(g.S, sn, 0.1);
  assert.ok(sn.x !== x0, 'bewegt sich');
  assert.ok(sn.state.spur >= 0 && sn.state.spur !== sn.x, 'Spur');
  for (let i = 0; i < 3000; i++) t.tick(g.S, sn, 0.1);
  assert.ok(sn.x >= 376 && sn.x <= 504 - 12, 'bleibt im Garten: ' + sn.x);
  sn.state.open = 2.5;
  const x1 = sn.x;
  for (let i = 0; i < 20; i++) t.tick(g.S, sn, 0.1);
  assert.strictEqual(sn.x, x1);
  sn.state.open = 0;
  g.S.day = 24;
  for (let i = 0; i < 50; i++) t.tick(g.S, sn, 0.1);
  assert.strictEqual(sn.x, x1);
  g.check();
});

test('Becherlupe: Großansicht, erstes Entdecken meldet sich; Hand-Ding und Plan des Beobachtens', () => {
  const g = spiel();
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const lupe = stelle(g, T.lupe, 400);
  lupe.state.v = 2;                                   // Schnecke im Becher
  const funde = [];
  g.PS.on(ID + ':entdeckt', (e) => funde.push(e.art));
  def(g).poses[ID + ':gucken'].fx.run(g.S, kind, lupe);
  assert.strictEqual(funde[0], 'schnecke');
  assert.strictEqual(g.S.ext[ID].gesehen.schnecke, 1);
  def(g).poses[ID + ':gucken'].fx.run(g.S, kind, lupe);
  assert.deepStrictEqual(funde, ['schnecke'], 'nur beim ersten Mal');
  assert.strictEqual(g.PS.R.items[ID + ':lupe'].objType, T.lupe);
  // Beobachten: an einer Blume draußen, tagsüber; nachts und im Winter nicht
  const plan = def(g).actions[ID + ':beobachten'].plan, ctx = () => g.PS.Sim.Autonomy.context(g.S, kind);
  kind.level = 0; kind.x = 400;
  const p = plan(g.S, kind, ctx());
  assert.ok(p && p.score > 0 && g.PS.Sim.findObj(g.S, p.target));
  // Rad „Käfer zeigen“ nur draußen am selben Ort (nicht im Haus, nicht im Winter)
  const when = def(g).actions[ID + ':kaefer_zeigen'].ring.when, mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.strictEqual(when(g.S, kind, mama), true);
  kind.x = 200;
  assert.strictEqual(when(g.S, kind, mama), false);
  g.S.clock = 0.85;
  assert.strictEqual(plan(g.S, kind, ctx()), null);
});

test('Autonomie: Beobachten steht in der Rangliste', () => {
  const g = spiel();
  stelle(g, T.wiese, 400);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 90;
  assert.ok(g.rank(kind).some((p) => p.id === ID + ':beobachten'));
});

test('Spielstand: Unsinn wird gesäubert; Hotelgäste und Funde überleben hin und zurück', () => {
  const g = spiel();
  const s = (d) => JSON.parse(JSON.stringify(def(g).save.sanitize(d)));
  assert.deepStrictEqual(s(null), { gesehen: {}, nass: 0, eingezogen: 0 });
  assert.deepStrictEqual(s({ gesehen: { schnecke: 'x', spinne: 3, biene: 2.7 }, nass: 1e9, eingezogen: -4 }),
    { gesehen: { biene: 2 }, nass: 240, eingezogen: 0 });
  assert.deepStrictEqual(s([1, 2]), { gesehen: {}, nass: 0, eingezogen: 0 });
  g.roundtrip();
});

test('Spielstand v2: Hotelgäste, Schnecke und Funde bleiben erhalten', () => {
  const g = spiel();
  const hotel = stelle(g, T.hotel, 380);
  hotel.state.gaeste = 4;
  g.S.ext[ID].gesehen.biene = 3;
  g.roundtrip();
  const h2 = g.reload();
  assert.strictEqual(h2.PS.Sim.findObj(h2.S, hotel.id).state.gaeste, 4);
  assert.strictEqual(h2.S.ext[ID].gesehen.biene, 3);
});

// --- HD-Bilder (plan/04 §5, §9): jedes Ding, Tierchen, Posen-Zusatz, Hand-Ding, Partikel, Sticker als Bild
test('HD: sprite jedes Typs liefert vorhandene Frames (Jahreszeiten, Tag/Nacht, Zustände, Zeiten), 2w×2h', () => {
  const g = spiel();
  const { PS } = g;
  const types = def(g).types;
  const zustaende = {
    [T.hotel]: [{}, { gaeste: 6 }, { gaeste: 6, open: 1 }],
    [T.wiese]: [{}, { wiggle: 1 }, { wurm: 3 }],
    [T.flieder]: [{}, { wiggle: 1.2 }],
    [T.huegel]: [{}, { ziel: 30, kruemel: 5 }, { wiggle: 2 }],
    [T.schnecke]: [{}, { open: 2 }, { dir: 1, spur: 80 }],
    [T.lupe]: [0, 1, 2, 3, 4, -1, 7].map((v) => ({ v })),
  };
  for (const type of Object.values(T)) {
    const tp = types[type];
    assert.strictEqual(typeof tp.sprite, 'function', type + ': sprite');
    for (const jz of ['fruehling', 'sommer', 'herbst', 'winter']) {
      tagVon(g, jz);
      for (const st of zustaende[type]) {
        for (const night of [false, true]) {
          for (const time of [0, 0.37, 1.1, 2.9, 7.3]) {
            const o = { id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
              state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, tp.state || {}, st) };
            const S2 = Object.assign({}, g.S, { time });
            const r0 = PS.U.rngCalls();
            const name = tp.sprite(o, S2, night);
            assert.strictEqual(PS.U.rngCalls(), r0, type + ': kein Zufall');
            assert.strictEqual(typeof name, 'string', type + ' ' + JSON.stringify(st));
            assert.ok(PS.Sprites.has(name), type + ': Frame ' + name + ' fehlt');
            const sz = PS.Sprites.size(name);
            assert.ok(sz.w === 2 * tp.w && sz.h === 2 * tp.h, name + ': ' + sz.w + '×' + sz.h);
          }
        }
      }
    }
  }
  // Schnecke mit Blick nach links: gleicher Name, der Kern spiegelt über spriteOpts (kein draw-Umweg mehr)
  tagVon(g, 'sommer');
  const o = { id: 'sn', type: T.schnecke, loc: 'zuhause', level: 0, x: 100, ext: {}, state: { dir: -1, open: 0, spur: -1 } };
  assert.ok(types[T.schnecke].sprite(o, g.S, false).indexOf(T.schnecke + '.kriecht.') === 0);
  assert.strictEqual(types[T.schnecke].spriteOpts(o, g.S, false).flip, true);
  o.state.dir = 1;
  assert.strictEqual(types[T.schnecke].spriteOpts(o, g.S, false), null);
});

test('HD: jedes Ding zeichnet über sein Bild, ohne fehlende Frames und ohne Rechtecke (drawImage-Protokoll)', () => {
  const g = spiel();
  g.S.time = 1.3;
  const all = [];
  const fall = (jz, type, state, night, pruefe) => {
    tagVon(g, jz);
    g.S.clock = night ? 0.9 : 0.3;                    // Nacht der Uhr (Falter, Ameisen) und Nacht-Glas (night)
    const sd = g.PS.Sprites.draw, flips = [];
    g.PS.Sprites.draw = function (gg, n, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
    let r;
    try { r = g.draw(type, { state, night }); } finally { g.PS.Sprites.draw = sd; }
    r.flips = flips;
    const wo = type + ' ' + jz + ' ' + JSON.stringify(state) + (night ? ' nachts' : '');
    assert.deepStrictEqual(r.missing, [], wo);
    assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' Bilder');
    assert.strictEqual(r.rngCalls, 0, wo);
    if (pruefe) pruefe(r.sprites, r, wo);
    all.push(...r.sprites);
  };
  const hat = (pre) => (sp, r, wo) => assert.ok(sp.some((n) => n.indexOf(pre) === 0), wo + ': ' + pre + ' fehlt in ' + sp.join(', '));
  const nicht = (pre) => (sp, r, wo) => assert.ok(!sp.some((n) => n.indexOf(pre) === 0), wo + ': ' + pre + ' zu viel');
  const und = (...fs) => (sp, r, wo) => fs.forEach((f) => f(sp, r, wo));
  // Insektenhotel: Gäste je Fach, herausschauend, im Winter schlafend
  fall('sommer', T.hotel, {}, false, (sp) => assert.deepStrictEqual(sp, [T.hotel]));
  fall('sommer', T.hotel, { gaeste: 6 }, false, (sp, r, wo) => {
    assert.strictEqual(r.drawImage, 7, wo);
    hat(T.hotel + '.gast.biene.')(sp, r, wo);
    hat(T.hotel + '.gast.rosenkaefer.')(sp, r, wo);
  });
  fall('sommer', T.hotel, { gaeste: 3, open: 1 }, false, hat(T.hotel + '.gast.marienkaefer.raus.'));
  fall('winter', T.hotel, { gaeste: 2 }, true, und(hat(T.hotel + '.winter'), hat(T.hotel + '.gast.schlaf')));
  // Wildblumen: wiegen, Winter, Regenwurm
  fall('fruehling', T.wiese, {}, false, (sp) => assert.deepStrictEqual(sp, [T.wiese]));
  fall('sommer', T.wiese, { wiggle: 1 }, false, hat(T.wiese + '.wackeln.'));
  fall('winter', T.wiese, { wiggle: 1, wurm: 2 }, false, und(hat(T.wiese + '.winter.wackeln.'), hat('tier.' + ID + ':regenwurm.')));
  // Flieder: Falter tagsüber im Frühling/Sommer, Herbst ohne, Winter mit Schnee
  fall('sommer', T.flieder, {}, false, hat(T.flieder + '.falter.'));
  fall('sommer', T.flieder, {}, true, nicht(T.flieder + '.falter.'));
  fall('herbst', T.flieder, { wiggle: 1 }, false, und(hat(T.flieder + '.herbst'), nicht(T.flieder + '.falter.')));
  fall('winter', T.flieder, {}, false, und(hat(T.flieder + '.winter'), nicht(T.flieder + '.falter.')));
  // Ameisenhügel: Straße mit Ameisen und Krümel, nachts und im Winter still
  fall('sommer', T.huegel, { ziel: 40, kruemel: 5 }, false, (sp, r, wo) => {
    hat('p.' + ID + ':kruemel')(sp, r, wo);
    assert.ok(r.drawImage >= 4, wo + ': ' + sp.join(', '));
  });
  fall('sommer', T.huegel, { ziel: -40 }, true, (sp) => assert.deepStrictEqual(sp, [T.huegel]));
  fall('winter', T.huegel, {}, false, (sp) => assert.deepStrictEqual(sp, [T.huegel + '.winter']));
  // Schnecke: kriecht mit Glitzerspur, versteckt, Winter; Blick links gespiegelt (spriteOpts)
  fall('sommer', T.schnecke, { spur: 78 }, false, und(hat(T.schnecke + '.kriecht.'), hat(T.schnecke + '.spur')));
  fall('sommer', T.schnecke, { open: 2 }, false, (sp) => assert.deepStrictEqual(sp, [T.schnecke + '.versteckt']));
  fall('winter', T.schnecke, {}, false, (sp) => assert.deepStrictEqual(sp, [T.schnecke + '.winter']));
  fall('sommer', T.schnecke, { dir: -1, spur: 117 }, false, (sp, r, wo) => {
    assert.ok(r.drawImage >= 2 && r.flips.some((f) => f) && sp.some((n) => n.indexOf(T.schnecke + '.kriecht.') === 0), wo + ': ' + sp.join(', '));
  });
  // Becherlupe: jedes Tierchen, Tag und Nacht
  ['marienkaefer', 'ameise', 'schnecke', 'regenwurm', 'rosenkaefer'].forEach((art, v) => {
    fall('sommer', T.lupe, { v }, false, hat(T.lupe + '.' + art));
    fall('sommer', T.lupe, { v }, true, hat(T.lupe + '.nacht.' + art));
  });
  // angetippt: ein zweiter Glanz (Halbpixel-Rechteck), sonst nur das Bild
  const r = g.draw(T.lupe, { state: { wiggle: 0.5 } });
  assert.strictEqual(r.fillRect, 1);
  assert.deepStrictEqual(r.missing, []);
  assert.ok(all.length > 30);
});

test('HD: Ameisen laufen hinter dem Hügel hinein; Schnecke nach links gespiegelt mit Spur rechts', () => {
  const g = spiel();
  tagVon(g, 'sommer');
  const PS = g.PS, sd = PS.Sprites.draw, w = def(g).types[T.huegel].w;
  let calls = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { calls.push({ n, x, flip: !!(o && o.flip) }); return sd.apply(this, arguments); };
  let rand = 0;
  try {
    for (const ziel of [26, -26, 40]) {
      for (let k = 0; k < 120; k++) {
        g.S.time = k * 0.37;
        calls = [];
        const r = g.draw(T.huegel, { state: { ziel } });
        const wo = 'Ziel ' + ziel + ', Zeit ' + g.S.time.toFixed(2);
        assert.deepStrictEqual(r.missing, [], wo);
        const hx = calls[0].x, huegel = calls.map((c, i) => (c.n === T.huegel ? i : -1)).filter((i) => i >= 0);
        assert.strictEqual(calls[0].n, T.huegel, wo);
        assert.ok(huegel.length <= 2, wo);
        calls.forEach((c, i) => {
          if (c.n.indexOf('tier.' + ID + ':ameise.') !== 0) return;
          const a = c.x - hx, amRand = a - 2.5 < w && a + 2.5 > 0;
          assert.ok(!(a >= 3 && a <= w - 3), wo + ': Ameise bei ' + a + ' wäre ganz verdeckt');
          // am Rand: vor dem zweiten Hügelbild (dahinter); sonst danach oder ohne zweites Bild
          if (amRand) assert.ok(huegel.length === 2 && i < huegel[1], wo + ': Ameise bei ' + a + ' vor dem Hügel');
          else assert.ok(huegel.length === 1 || i > huegel[1], wo + ': Ameise bei ' + a);
        });
        if (huegel.length === 2) {
          rand++;
          assert.ok(calls.slice(1, huegel[1]).some((c) => c.n.indexOf('tier.' + ID + ':ameise.') === 0), wo + ': Hügel ohne Grund doppelt');
        }
      }
    }
    assert.ok(rand > 10, 'Ameisen am Hügelrand kommen vor (' + rand + ')');
    // Schnecke nach links: Bild gespiegelt, Glitzerspur rechts davon; nach rechts: ungespiegelt, Spur links
    for (const dir of [-1, 1]) {
      calls = [];
      const r = g.draw(T.schnecke, { state: { dir, spur: dir < 0 ? 400 : 1 } });
      assert.deepStrictEqual(r.missing, []);
      const sn = calls.find((c) => c.n.indexOf(T.schnecke + '.kriecht.') === 0), sp = calls.filter((c) => c.n === T.schnecke + '.spur');
      assert.ok(sn && sn.flip === (dir < 0), 'Schnecke ' + dir);
      assert.ok(sp.length >= 1 && sp.every((c) => (dir < 0 ? c.x >= sn.x + 12 : c.x < sn.x)), 'Spur ' + dir + ': ' + JSON.stringify(sp));
    }
  } finally { PS.Sprites.draw = sd; }
});

test('HD: freie Tierchen, Lupenblase und Großansicht als Bilder', () => {
  const g = spiel();
  const { PS, S } = g;
  S.time = 2.2;
  const e = (a, m, x, y, s, extra) => Object.assign({ a, m, x, y, tx: x, ty: y, t: 0.4, w: 1, h: '', ci: -1, cw: 2, s }, extra || {});
  const b = [e(1, 2, 400, 200, 0.1), e(1, 1, 420, 180, 0.5), e(2, 2, 440, 200, 0.2), e(2, 1, 460, 170, 0.3, { tx: 300 }),
    e(3, 1, 480, 160, 0.0), e(3, 2, 490, 190, 0.3), e(4, 5, 500, 240, 0.4)];
  while (b.length < 14) b.push(e(0, 0, 0, 0, 0));
  S._krabbel = { loc: 'zuhause', ruhe: false, b };
  const hooks = PS.R.render.filter((h) => h.id === ID + ':boden' || h.id === ID + ':tierchen');
  const r = zeichne(g, (A) => hooks.forEach((h) => h.draw(A, S, { loc: 'zuhause' })));
  assert.deepStrictEqual(r.missing, []);
  assert.strictEqual(r.rng, 0);
  assert.strictEqual(r.fillRect, 0);
  assert.strictEqual(r.drawImage, 7, r.sprites.join(', '));
  for (const n of ['tier.' + ID + ':marienkaefer.sitzt', 'tier.' + ID + ':biene.sitzt', 'tier.' + ID + ':schmetterling.gelb.fliegt.',
    'tier.' + ID + ':schmetterling.rosa.sitzt', 'tier.' + ID + ':regenwurm.']) {
    assert.ok(r.sprites.some((s) => s.indexOf(n) === 0), n + ' fehlt in ' + r.sprites.join(', '));
  }
  assert.ok(r.flips.some((f) => f), 'Biene fliegt nach links: gespiegelt');
  // Großansicht jeder Art und die Lupenblase über einer Figur, die genau hinsieht
  const kind = PS.Sim.findChar(S, 'kind');
  const o = stelle(g, T.lupe, 420);
  PS.Sim.Cmd.use(S, kind, o);
  let ok = false;
  for (let i = 0; i < 400 && !ok; i++) {
    g.run(0.1);
    ok = PS.Sim.poseName(kind) === ID + ':gucken' && typeof kind._kblick === 'number';
  }
  assert.ok(ok, 'Figur guckt');
  const hook = PS.R.render.find((h) => h.id === ID + ':lupenblick');
  for (let a = 0; a < 7; a++) {
    kind._kblick = a;
    kind._kblickT = S.time;
    const rb = zeichne(g, (A) => hook.draw(A, S, { loc: 'zuhause' }));
    assert.deepStrictEqual(rb.missing, [], 'Art ' + a);
    assert.strictEqual(rb.fillRect, 0, 'Art ' + a);
    assert.strictEqual(rb.sprites[0], ID + ':lupenblick');
    assert.ok(rb.sprites[1].indexOf(ID + ':gross.') === 0, rb.sprites.join(', '));
  }
});

test('HD: Posen-Zusätze, Hand-Ding, Partikel, Katalogbild, Symbol und Album-Sticker als Bilder', () => {
  const g = H.game({ packs: [ID, 'album'], seed: 1 });
  const { PS, S } = g;
  const d = PS.Packs.def(ID);
  const eins = (fn, name) => {
    const r = zeichne(g, fn);
    assert.deepStrictEqual(r.missing, [], name);
    assert.strictEqual(r.fillRect, 0, name + ': Rechtecke');
    assert.strictEqual(r.drawImage, 1, name);
    assert.ok(name ? r.sprites[0] === name && !r.flips[0] : r.flips[0], name + ' / ' + r.sprites[0]);
  };
  for (const dir of [1, -1]) {
    const F = { handR: { x: 60, y: 50 }, handL: { x: 50, y: 46 }, t: 0.3, dir };
    eins(() => d.poses[ID + ':gucken'].overlay(S, { item: null }, F), dir > 0 ? 'pose.' + ID + ':gucken.over.0' : '');
    eins(() => d.poses[ID + ':zeigen'].overlay(S, {}, F), dir > 0 ? 'pose.' + ID + ':zeigen.over' : '');
    eins(() => d.poses[ID + ':staunen'].overlay(S, {}, F), 'pose.' + ID + ':staunen.over.1');
    eins(() => PS.R.items[ID + ':lupe'].draw(60, 50, dir), dir > 0 ? 'item.' + ID + ':lupe' : '');
  }
  assert.strictEqual(PS.R.items[ID + ':lupe'].sprite, 'item.' + ID + ':lupe');
  const p = { t: 0.1, seed: 0.3, x: 40.3, y: 30.6, life: 1 };
  eins((A) => d.particles[ID + ':kaefer'](A, p, 40, 31), 'p.' + ID + ':kaefer.0');
  eins((A) => d.particles[ID + ':kruemel'](A, p, 40, 31), 'p.' + ID + ':kruemel');
  eins((A) => d.particles[ID + ':glitzer'](A, p, 40, 31), 'p.' + ID + ':glitzer.0');
  eins(() => d.types[T.huegel].thumb(10, 10, { w: 40, h: 24 }), T.huegel + '.vorschau');
  eins((A) => A.icon(ID + ':marienkaefer', 10, 10), 'icon.' + ID + ':marienkaefer');
  const al = PS.Packs.api('album');
  assert.ok(al && typeof al.zeichneSticker === 'function');
  for (const art of d.api.ARTEN) {
    eins(() => al.zeichneSticker(ID + ':' + art, 20, 20, false), ID + ':sticker.' + art);
    eins(() => al.zeichneSticker(ID + ':' + art, 20, 20, true), ID + ':sticker.' + art + '.grau');
  }
});

test('HD-Rückfall: ohne Blatt zeichnen die alten Rechtecke, nichts fehlt', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  g.S.clock = 0.3;
  for (const type of Object.values(T)) {
    const r = g.draw(type, { state: { gaeste: 3, wurm: 2, ziel: 30, spur: 80 } });
    assert.ok(r.fillRect > 0 && r.fillRect <= 120, type + ': ' + r.fillRect);
    assert.strictEqual(r.drawImage, 0, type);
    assert.deepStrictEqual(r.missing, [], type);
  }
  const d = g.PS.Packs.def(ID);
  const r = zeichne(g, () => d.poses[ID + ':staunen'].overlay(g.S, {}, { handR: { x: 9, y: 9 }, handL: { x: 5, y: 5 }, t: 0, dir: 1 }));
  assert.ok(r.fillRect > 0 && r.drawImage === 0);
});
