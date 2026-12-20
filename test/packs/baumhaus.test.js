// Tests für das Pack „Baumhaus“ (src/packs/17-baumhaus.js). Schlank: Registrierung, Antippen, Bauen,
// Geheimkiste, Benutzen, eigene Aktionen, Ort, Reise, Ereignisse, Spielstand.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

function spiel(opts) {
  const g = H.game(Object.assign({ packs: ['baumhaus'], seed: 1 }, opts || {}));
  const PS = g.PS, S = g.S, def = PS.Packs.def('baumhaus');
  return { g, PS, S, def, T: def.api.T, B: def.api._b };
}
function obj(PS, type, loc, x, extra) {
  const t = PS.R.types[type];
  return { id: 'probe_' + type, type, loc: loc || 'zuhause', level: 0, x: x == null ? 420 : x, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, t.state || {}, extra || {}) };
}
function tap(PS, S, o) {
  const r = PS.Loc.of(o).objRect(o);
  r.cx = r.x + r.w / 2;
  PS.R.types[o.type].tap(S, o, r);
  return o.state;
}
const kit0 = (S, T) => S.objects.find((o) => o.type === T.bausatz);
function ctxFor(S, objs, extra) {
  return Object.assign({ dl: 1, phase: 'tag', chars: S.chars, objects: objs, urgency: () => 50,
    nearest: (c, pred) => objs.find(pred) || null }, extra || {});
}

test('Registrierung: aktiv, Ort als Unterraum von zuhause, Plätze, Klänge, Symbole', () => {
  const { PS, T } = spiel();
  assert.ok(PS.Packs.has('baumhaus'));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations.baumhaus;
  assert.ok(L && L.group === 'zuhause' && L.order === 6 && L.levels.length === 1 && L.rooms.length === 1);
  const own = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'baumhaus');
  assert.strictEqual(own.length, 13);
  for (const n of own) assert.strictEqual(typeof PS.R.types[n].tap, 'function', n + ': tap');
  const placed = PS.R.placements.filter((p) => p.pack === 'baumhaus');
  assert.strictEqual(placed.length, 10);
  for (const p of placed) {
    const t = PS.R.types[p.type];
    assert.ok(p.loc === 'baumhaus' && t, p.id);
    assert.ok(p.x >= 0 && p.x <= L.width - t.w, p.id + ': x im Ort');
  }
  for (const n of own) {
    const u = PS.R.types[n].use;
    if (u && u.sfx) assert.ok(PS.audio.has(u.sfx), n + ': ' + u.sfx);
  }
  for (const s of ['tree_hammer', 'tree_climb', 'tree_zip', 'tree_slide', 'chest_open', 'wind_chime', 'flag_flap', 'spyglass']) {
    assert.ok(PS.audio.has('baumhaus:' + s), s);
  }
  assert.strictEqual(PS.R.types[T.leiter].portal.to, 'baumhaus');
  assert.strictEqual(PS.R.types[T.rutsche].portal.to, 'zuhause');
  assert.ok(PS.R.icons[PS.R.actions['baumhaus:mitnehmen'].ring.icon]);
});

test('Antippen: jedes Ding reagiert, Fernrohr und Fahne wechseln durch', () => {
  const { PS, S, T } = spiel();
  const n0 = S.particles.length;
  for (const n of Object.values(T)) tap(PS, S, obj(PS, n, n === T.bausatz || n === T.leiter || n === T.huette ? 'zuhause' : 'baumhaus', 120));
  assert.ok(S.particles.length > n0, 'Partikel beim Antippen');
  const f = obj(PS, T.fernrohr, 'baumhaus', 120);
  const seen = [];
  for (let i = 0; i < 6; i++) seen.push(tap(PS, S, f).motiv);
  assert.deepStrictEqual(seen, [1, 2, 3, 4, 0, 1]);
  assert.ok(f.state.open > 0, 'Fernsicht offen');
  const fa = obj(PS, T.fahne, 'baumhaus', 206);
  assert.strictEqual(tap(PS, S, fa).motiv, 1);
  const li = obj(PS, T.lichter, 'baumhaus', 182);
  assert.strictEqual(tap(PS, S, li).on, true);
  assert.strictEqual(tap(PS, S, li).on, false);
  const lu = obj(PS, T.luke, 'baumhaus', 96);
  assert.strictEqual(tap(PS, S, lu).on, false);
  const hu = obj(PS, T.huette, 'zuhause', 461);
  assert.strictEqual(tap(PS, S, hu).on, true);
  const ki = obj(PS, T.kiste, 'baumhaus', 248);
  assert.ok(tap(PS, S, ki).open > 0);
});

test('Bausatz am Baum: Antippen startet, in 3 s stehen Hütte und Strickleiter, Bausatz ist weg', () => {
  const { PS, S, T, B } = spiel();
  const baum = PS.Sim.findObj(S, 'baum');
  const kit = kit0(S, T);
  assert.ok(baum && kit, 'Gartenbaum und Bausatz aus newGame');
  assert.strictEqual(kit.x, baum.x + 13, 'Mitte des Stamms (Belegungsplan 471–485)');
  assert.ok(B.treeNear(S, kit));
  tap(PS, S, kit);
  assert.ok(kit.state.bau > 0 && kit.state.baum === 'baum');
  const tick = PS.R.types[T.bausatz].tick, pack = PS.Packs.def('baumhaus');
  for (let i = 0; i < 35; i++) { tick(S, kit, 0.1); pack.tick(S, 0.1); }
  const hut = S.objects.find((o) => o.type === T.huette), lad = S.objects.find((o) => o.type === T.leiter);
  assert.ok(hut && lad, 'Hütte und Leiter');
  assert.strictEqual(hut.state.baum, 'baum');
  assert.ok(!S.objects.some((o) => o.type === T.bausatz), 'Bausatz verbraucht');
  assert.strictEqual(B.dat(S).gebaut, 1);
  assert.ok(pack.api.steht(S));
  // Ein zweiter Bausatz am selben Baum baut nichts doppelt (Inhaltsregel: nie zwei Häuser übereinander)
  const kit2 = PS.World.addObject(S, { type: T.bausatz, loc: 'zuhause', level: 0, x: baum.x + 13 });
  assert.strictEqual(pack.api.bauen(S, kit2), false);
  // Weit weg vom Baum: nur Wackeln und Hämmern
  const kit3 = PS.World.addObject(S, { type: T.bausatz, loc: 'zuhause', level: 0, x: 200 });
  tap(PS, S, kit3);
  assert.ok(!(kit3.state.bau > 0) && kit3.state.wiggle > 0);
});

test('Neues Spiel: Bausatz liegt am Gartenbaum bereit; Elternschalter aus: nicht; Elternmenü baut sofort', () => {
  const { PS, S, T, B } = spiel();
  const kit = kit0(S, T);
  assert.ok(kit && kit.id === 'baumhaus:bausatz' && B.treeNear(S, kit));
  assert.ok(!(kit.state.bau > 0), 'wartet aufs Kind');
  assert.strictEqual(B.bausatzHinlegen(S), null, 'nur einer');
  const menu = PS.R.ui.parentMenu.find((m) => m.id === 'baumhaus:aufbauen');
  assert.strictEqual(menu.run(S), 'Das Baumhaus steht.');
  assert.ok(S.objects.some((o) => o.type === T.huette) && !S.objects.some((o) => o.type === T.bausatz));
  const b = spiel();
  b.PS.World.removeObject(b.S, 'baumhaus:bausatz');
  b.PS.Settings.set('baumhaus', 'bausatz', false);
  assert.strictEqual(b.B.bausatzHinlegen(b.S), null);
});

test('Geheimkiste: Schätze reihum, Münze höchstens einmal je Spieltag, auch mit Geld aus und ohne Album', () => {
  const { PS, S, T, B } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const k = obj(PS, T.kiste, 'baumhaus', 248);
  let verdient = 0;
  PS.Wallet.earn = (S2, n) => { verdient += n; };      // zählt nur mit; ohne geld wäre es neutral
  const was = [];
  for (let i = 0; i < 12; i++) {
    was.push(B.kisteBenutzt(S, kind, k));
    if (kind.item) PS.Sim.take(S, kind);              // Schatzkarte weglegen, sonst wird sie versteckt
  }
  assert.ok(verdient <= 1, 'höchstens eine Münze am selben Tag');
  assert.strictEqual(B.dat(S).funde, 12);
  assert.ok(k.state.fund >= 0 && k.state.fund < B.SCHAETZE);
  assert.ok(was.every((w) => ['schatz', 'muenze', 'karte'].indexOf(w) >= 0));
  assert.ok(k.state.open > 0);
});

test('Geheimkiste: Hand-Ding verstecken und wieder herausholen', () => {
  const { PS, S, T, B } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.give(S, kind, 'baumhaus:schatzkarte', {}));
  const k = obj(PS, T.kiste, 'baumhaus', 248);
  assert.strictEqual(B.kisteBenutzt(S, kind, k), 'versteckt');
  assert.ok(!kind.item && k.state.schatz === 'baumhaus:schatzkarte');
  assert.strictEqual(B.kisteBenutzt(S, kind, k), 'geholt');
  assert.ok(kind.item === 'baumhaus:schatzkarte' && !k.state.schatz);
});

test('Fernrohr über Cmd.use: Figur geht hin, schaut, Spaß steigt', () => {
  const { g, PS, S, T } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  const f = PS.World.addObject(S, { type: T.fernrohr, loc: 'zuhause', level: 0, x: 420 });
  kind.needs.fun = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, f));
  let schaut = false;
  for (let i = 0; i < 400 && !schaut; i++) { g.run(0.1); schaut = kind.mode === 'use' && kind.use && kind.use.objId === f.id; }
  assert.ok(schaut, 'Figur benutzt das Fernrohr');
  assert.strictEqual(kind.use.pose, 'baumhaus:schauen');
  g.run(8);
  assert.ok(kind.needs.fun > 30);
  g.check();
});

test('Aktionen: Bauen (Große, Bausatz am Baum), Runterrutschen nach einer Weile oben, Hinauf erst mit Baumhaus', () => {
  const { PS, S, T } = spiel();
  const A = PS.R.actions;
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  const kit = kit0(S, T);
  const p = A['baumhaus:bauen'].plan(S, mama, ctxFor(S, [kit]));
  assert.ok(p && p.score > 0 && p.target === kit.id);
  assert.strictEqual(A['baumhaus:bauen'].plan(S, mama, ctxFor(S, [kit], { dl: 0.2 })), null, 'nachts nicht');
  // oben: erst nach 40 s rutschen (Rutsche, Seilbahn und Luke stehen aus den Platzierungen im Ort)
  const ru = S.objects.find((o) => o.type === T.rutsche && o.loc === 'baumhaus');
  const sb = S.objects.find((o) => o.type === T.seilbahn && o.loc === 'baumhaus');
  const lu = S.objects.find((o) => o.type === T.luke && o.loc === 'baumhaus');
  assert.ok(ru && sb && lu, 'Rutsche, Seilbahn und Luke oben');
  kind.loc = 'baumhaus';
  kind.level = 0;
  kind.x = 200;
  kind.ext = kind.ext || {};
  kind.ext.baumhaus = { seit: PS.Sim.gameNow(S) };
  assert.strictEqual(A['baumhaus:runterrutschen'].plan(S, kind, ctxFor(S, [ru])), null);
  kind.ext.baumhaus.seit = PS.Sim.gameNow(S) - 90;
  const r = A['baumhaus:runterrutschen'].plan(S, kind, ctxFor(S, [ru]));
  assert.ok(r && (r.target === ru.id || r.target === sb.id) && r.score >= 20);
  // Hunger oder Nacht oben: über die Luke heim (Band routine), sonst nicht
  for (const n in kind.needs) kind.needs[n] = 80;
  assert.strictEqual(A['baumhaus:heimklettern'].plan(S, kind, ctxFor(S, [lu])), null);
  kind.needs.hunger = 20;
  const hm = A['baumhaus:heimklettern'].plan(S, kind, ctxFor(S, [lu]));
  assert.ok(hm && hm.target === lu.id && A['baumhaus:heimklettern'].band === 'routine');
  kind.needs.hunger = 80;
  assert.ok(A['baumhaus:heimklettern'].plan(S, kind, ctxFor(S, [lu], { dl: 0.1 })), 'nachts heim');
  kind.loc = 'zuhause';
  kind.level = 1;
  // Ins Baumhaus erst, wenn es steht (Filter travelAllowed)
  assert.strictEqual(PS.filter('travelAllowed', true, { S, e: kind, to: 'baumhaus' }), false);
  assert.strictEqual(PS.filter('travelAllowed', true, { S, e: kind, to: 'zuhause' }), true);
  assert.strictEqual(A['baumhaus:hinaufklettern'].plan(S, kind, ctxFor(S, S.objects)), null, 'ohne Baumhaus kein Klettern');
});

test('Reise: über die Strickleiter hinauf, mit der Rutsche hinunter', () => {
  const { g, PS, S } = spiel();
  const api = PS.Packs.api('baumhaus');
  assert.ok(api.aufbauen(S));
  const kind = PS.Sim.findChar(S, 'kind');
  let oben = null, unten = null;
  PS.on('locationEnter', (e) => {
    if (e.e === kind && e.to === 'baumhaus' && oben == null) oben = kind.x;
    if (e.e === kind && e.from === 'baumhaus' && unten == null) unten = kind.x;
  });
  assert.ok(api.hinauf(S, kind, { fromUser: true }));
  g.run(40);
  assert.strictEqual(kind.loc, 'baumhaus');
  assert.ok(oben != null && Math.abs(oben - 103) < 4, 'kommt an der Luke an');
  const ru = S.objects.find((o) => o.type === 'baumhaus:baumrutsche' && o.loc === 'baumhaus');
  assert.ok(ru, 'Rutsche oben platziert');
  assert.ok(PS.Sim.Cmd.travel(S, kind, 'zuhause', { via: ru.id, arriveAt: 'baumhaus:strickleiter' }));
  g.run(10);
  const lad = S.objects.find((o) => o.type === 'baumhaus:strickleiter');
  assert.ok(unten != null && Math.abs(unten - (lad.x + 5)) < 4, 'landet an der Strickleiter');
  g.check();
});

test('Ort: Geländer fängt alles auf, Hütte ist drinnen, Dachlinie für Schnee', () => {
  const { PS, B } = spiel();
  const L = PS.R.locations.baumhaus;
  const lp = (x, y) => { const a = L.landing(x, y); return [a.level, a.x]; };
  assert.deepStrictEqual(lp(0, 10), [0, 64]);
  assert.deepStrictEqual(lp(399, 215), [0, 336]);
  assert.strictEqual(L.isOutdoor(200, 150), false);
  assert.strictEqual(L.isOutdoor(90, 150), true);
  const tt = L.tapTarget(120, 160);
  assert.ok(tt && tt.level === 0 && tt.x === 120);
  assert.strictEqual(L.tapTarget(120, 20), null);
  assert.ok(B.dachY(210) < 112 && B.dachY(20) === null);
});

test('Ereignisse: erster Besuch funkelt und merkt sich die Ankunftszeit; Rutsche unten macht verspielt', () => {
  const { PS, S, T, B } = spiel();
  const kind = PS.Sim.findChar(S, 'kind');
  kind.loc = 'baumhaus';
  PS.emit('locationEnter', { S, e: kind, from: 'zuhause', to: 'baumhaus', via: null });
  assert.strictEqual(B.dat(S).besucht, true);
  assert.strictEqual(typeof kind.ext.baumhaus.seit, 'number');
  const ru = obj(PS, T.rutsche, 'baumhaus', 306);
  S.objects.push(ru);
  kind.loc = 'zuhause';
  const n0 = S.particles.length;
  PS.emit('locationEnter', { S, e: kind, from: 'baumhaus', to: 'zuhause', via: ru.id });
  assert.ok(S.particles.length > n0, 'Blätter bei der Landung');
  assert.strictEqual(kind.ext.baumhaus.seit, undefined);
});

test('Spielstand: Unsinnsdaten werden gesäubert, hin und zurück', () => {
  const { g, def } = spiel();
  const blank = { besucht: false, gebaut: 0, muenzeTag: -1, funde: 0 };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(def.save.sanitize(null))), blank);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(def.save.sanitize({ besucht: 'ja', gebaut: -5, muenzeTag: 'x', funde: 1e12 }))),
    { besucht: false, gebaut: 0, muenzeTag: -1, funde: 1e6 });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(def.save.sanitize({ besucht: true, gebaut: 2.7, muenzeTag: 4, funde: 9 }))),
    { besucht: true, gebaut: 2, muenzeTag: 4, funde: 9 });
  g.run(30).check();
  g.roundtrip();
});

test('Spielstand v2: Kistenschatz und Pack-Daten überstehen Laden ohne das Pack', () => {
  const { g, PS, S, T, B } = spiel();
  const k = PS.World.addObject(S, { type: T.kiste, loc: 'zuhause', level: 0, x: 420 });
  k.state.schatz = 'baumhaus:schatzkarte';
  B.dat(S).funde = 7;
  g.roundtrip();
  const ohne = g.reload({ exclude: ['baumhaus'] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.baumhaus.funde, 7);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, k.id).state.schatz, 'baumhaus:schatzkarte');
});

test('Album-Sticker: erster Besuch meldet sie, das Album zeichnet jeden bunt und grau (Vertrag draw(x, y, grau), strikt)', () => {
  const { PS, S } = spiel({ packs: ['baumhaus', 'album'] });
  const al = PS.Packs.api('album');
  const eigene = () => al.sticker().filter((id) => id.indexOf('baumhaus:') === 0);
  assert.strictEqual(eigene().length, 3, 'schon beim Start im Album (grau)');
  const kind = PS.Sim.findChar(S, 'kind');
  kind.loc = 'baumhaus';
  PS.emit('locationEnter', { S, e: kind, from: 'zuhause', to: 'baumhaus', via: null });
  assert.ok(al.hat(S, 'baumhaus:sticker_baumhaus'));
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  for (const id of eigene()) {
    for (const grau of [false, true]) {
      const n0 = cc.counts.fillRect + cc.counts.drawImage;
      al.zeichneSticker(id, 20, 30, grau);
      assert.ok(cc.counts.fillRect + cc.counts.drawImage > n0, id + (grau ? ' grau' : ' bunt'));
    }
  }
  assert.strictEqual(cc.counts.nan, 0);
  assert.ok(PS.Packs.has('baumhaus') && !PS.Packs.blocked('baumhaus'), 'nicht in Quarantäne');
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
});

test('Antippen im Garten über den Kern: Dach der Hütte schaltet Licht, Stamm darunter schüttelt den Baum (type.hit)', () => {
  const { PS, S, T } = spiel();
  const hut = PS.Packs.api('baumhaus').aufbauen(S), baum = PS.Sim.findObj(S, 'baum');
  const r = PS.Loc.of(hut).objRect(hut), x = r.x + r.w / 2 + 8;
  const oben = PS.UI.hitWorld(x, r.y + 12), unten = PS.UI.hitWorld(x, r.y + 56);
  assert.strictEqual(oben.e, hut);
  assert.strictEqual(unten.e, baum, 'Stamm unter der Plattform gehört dem Baum');
  assert.strictEqual(PS.UI.hitWorld(r.x + 6, r.y + 56).e.type, T.leiter);
  PS.Sim.Cmd.tapObj(S, hut, x, r.y + 12);
  assert.strictEqual(hut.state.on, true);
  PS.Sim.Cmd.tapObj(S, baum, x, r.y + 56);
  assert.ok(baum.state.wiggle > 0, 'Baum wackelt');
  assert.ok(S.particles.some((p) => p.kind === 'leaf'), 'Blätter fallen');
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 H2 Teil 2): jeder Typ zeichnet über sprite, ohne fehlende Frames (Harness-Protokoll)

// Zustandsraster je Typ: alle Fälle, die sprite unterscheidet (Zustand, Motiv, Fund, Wackeln, Bauen, Seilbahn)
const RASTER = {
  bausatz: [{}, { bau: 0.05, bx: 90 }, { bau: 0.2, bx: 90 }, { bau: 0.4, bx: 90 }, { bau: 0.6, bx: 90 }, { bau: 0.9, bx: 90 }],
  leiter: [{}, { wiggle: 2 }],
  huette: [{}, { on: true }],
  luke: [{ on: true }, { on: false }],
  rutsche: [{}, { open: 1.6 }, { open: 1.2 }, { open: 0.7 }, { open: 0.1 }, { open: 2 }],
  seilbahn: [{}, { _z: 0 }, { _z: -0.5 }, { _z: -1 }, { _z: -1.6 }, { _z: -5 }],
  fernrohr: [0, 1, 2, 3, 4].map((m) => ({ open: 3, motiv: m })).concat([{}, { motiv: 9 }]),
  kiste: [{}, { schatz: 'baumhaus:schatzkarte' }, { open: 1, schatz: 'baumhaus:schatzkarte' }]
    .concat([0, 1, 2, 3, 4].map((f) => ({ open: 1, fund: f }))),
  fahne: [0, 1, 2, 3, 4].map((m) => ({ motiv: m })).concat([{ motiv: 2, wiggle: 1 }]),
  lichter: [{}, { on: true }],
  vogelhaus: [{}, { open: 2 }],
  windspiel: [{}, { wiggle: 1.6 }],
  kissen: [{}],
};
const AUSSEN = ['bausatz', 'huette', 'leiter'];
const ZEITEN = [0.37, 1.1, 2.9].concat(Array.from({ length: 12 }, (_, i) => i * 0.11));   // auch jedes Animationsbild
const liste = (a) => Array.from(a || []);                     // Arrays aus dem Spiel-Kontext (vm) vergleichbar machen     // stehen im Garten (zuhause), der Rest oben im Baumhaus

function zeichne(PS, S, o, night) {
  const cc = PS.Debug.countingContext({ sprites: true });
  const m0 = H.missingNow(PS);
  PS.Art.begin(cc, Object.assign({ loc: o.loc }, H.VIEW));
  PS.Art.drawObject(S, o, night);
  return { cc, missing: H.missingSince(PS, m0) };
}

test('HD: jeder Typ zeichnet über sprite, alle Zustände, Tag und Nacht, ohne fehlende Frames', () => {
  const { g, PS, S, T } = spiel();
  assert.ok(PS.Sprites && PS.Sprites.has('baumhaus:huette.an.0'), 'Blatt baumhaus geladen');
  const own = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === 'baumhaus');
  for (const k of Object.keys(T)) assert.ok(RASTER[k], 'Raster für ' + k);
  for (const n of own) {
    assert.ok(PS.R.types[n].sprite, n + ': sprite');
    for (const night of [false, true]) {
      const r = g.draw(n, { night });
      assert.deepStrictEqual(r.missing, [], n + ': fehlende Frames');
      assert.ok(r.drawImage >= 1 && r.fillRect === 0, n + ': nur Bild (' + r.drawImage + ' drawImage, ' + r.fillRect + ' fillRect)');
    }
  }
  const gesehen = new Set();
  for (const k of Object.keys(T)) {
    const type = T[k], tp = PS.R.types[type];
    for (const st of RASTER[k]) {
      for (const night of [false, true]) {
        for (const time of ZEITEN) {
          S.time = time;
          const o = obj(PS, type, AUSSEN.indexOf(k) >= 0 ? 'zuhause' : 'baumhaus', 120, st);
          const nm = typeof tp.sprite === 'function' ? tp.sprite(o, S, night) : tp.sprite;
          const what = type + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          assert.ok(PS.Sprites.has(nm), what + ': Frame ' + nm);
          const { cc, missing } = zeichne(PS, S, o, night);
          assert.deepStrictEqual(missing, [], what);
          assert.strictEqual(cc.counts.fillRect, 0, what + ': kein fillRect');
          assert.ok(cc.counts.drawImage >= 1 && cc.counts.drawImage <= 3, what + ': drawImage ' + cc.counts.drawImage);
          for (const s of cc.sprites) gesehen.add(s);
        }
      }
    }
  }
  // Gerüst wächst in 4 Stufen am Baum (Overlay), der Bretterstapel bleibt davor
  for (let i = 0; i < 4; i++) assert.ok(gesehen.has('baumhaus:bausatz.geruest.' + i), 'Gerüst ' + i);
  // Jeder Zustandsframe des Blatts wird erreicht (außer den Leuchtbildern, die der Glanz-Durchgang zeichnet)
  const frei = liste(PS.Sprites.names('baumhaus:')).filter((n) => !gesehen.has(n) && !/\.glanz$/.test(n));
  assert.deepStrictEqual(frei, []);
  // Ohne Bild (Frame fehlt) zeichnet weiter die alte draw-Funktion (Mischbetrieb)
  const alt = PS.R.types[T.kissen].sprite;
  PS.R.types[T.kissen].sprite = 'baumhaus:gibtsnicht';
  try {
    const { cc } = zeichne(PS, S, obj(PS, T.kissen, 'baumhaus', 156), false);
    assert.ok(cc.counts.fillRect > 0 && !cc.counts.drawImage, 'Rückfall draw');
  } finally { PS.R.types[T.kissen].sprite = alt; }
});

test('HD: Kiste zeigt das versteckte Hand-Ding nur über der Vorderwand', () => {
  const { PS, S, T } = spiel();
  const o = obj(PS, T.kiste, 'baumhaus', 248, { open: 1, schatz: 'baumhaus:schatzkarte' });
  const cc = PS.Debug.countingContext({ sprites: true, log: true });
  PS.Art.begin(cc, Object.assign({ loc: 'baumhaus' }, H.VIEW));
  PS.Art.drawObject(S, o, false);
  assert.strictEqual(cc.counts.drawImage, 2);
  assert.deepStrictEqual(liste(cc.sprites).slice(0, 1), ['baumhaus:geheimkiste.offen']);
  const r = PS.Loc.of(o).objRect(o);
  const teil = cc.log.filter((l) => l[0] === 'I')[1].split(' ');   // I <frame> dx dy dw dh …
  assert.ok(+teil[3] + +teil[5] <= r.y + 2 + 0.01, 'Unterkante an der Vorderwand: ' + teil.join(' '));
  assert.strictEqual(PS.R.items['baumhaus:schatzkarte'].sprite, 'item.baumhaus:schatzkarte');
  assert.ok(PS.Sprites.has('item.baumhaus:schatzkarte'));
});

test('HD: Ortsbild, Halbpixel-Kulisse, Leuchtbilder, Posen-Overlays, Partikel, Symbol und Sticker aus dem Blatt', () => {
  const { PS, S, B } = spiel();
  const L = PS.R.locations.baumhaus;
  assert.strictEqual(L.backdropSprite, 'ort.baumhaus');
  assert.deepStrictEqual(Object.assign({}, PS.Sprites.size('ort.baumhaus')), { w: 2 * L.width, h: 2 * PS.MAX_H });
  // Ganzes Bild des Ortes bei Nacht: Ortsbild statt hintergrund(), kein fehlender Frame
  assert.ok(PS.Packs.api('baumhaus').aufbauen(S));
  for (const o of S.objects) if (o.type === 'baumhaus:lichterkette' || o.type === 'baumhaus:huette') o.state.on = true;
  S.clock = 0.85;                                         // mitten in der Nacht
  assert.ok(PS.Sim.daylight(S.clock) < 0.5, 'Nacht');
  const m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(cc, S, Object.assign({}, H.VIEW, { loc: 'baumhaus', camX: -77 }), { maxZ: PS.Z.UI - 1 });
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.ok(cc.sprites.includes('ort.baumhaus'), 'Ortsbild gezeichnet');
  assert.ok(cc.sprites.includes('ort.baumhaus.fenster.nacht'), 'nachts: Hüttenfenster mit Nachthimmel über dem Ortsbild');
  assert.strictEqual(cc.sprites.filter((n) => n === 'baumhaus:lichterkette.glanz').length, 1,
    'Leuchtbild einmal (der Kern zeichnet es nachts, der Haken nicht)');
  // Zuhause bei Nacht: Hüttenfenster leuchtet
  const c2 = PS.Debug.countingContext({ sprites: true });
  PS.Render.frame(c2, S, Object.assign({}, H.VIEW, { loc: 'zuhause' }), { maxZ: PS.Z.UI - 1 });
  assert.strictEqual(c2.sprites.filter((n) => n === 'baumhaus:huette.glanz').length, 1);
  // Dämmerung: der Haken blendet das Leuchtbild selbst ein
  const c3 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c3, Object.assign({ loc: 'baumhaus' }, H.VIEW));
  const hook = PS.R.render.find((h) => h.id === 'baumhaus:glanz');
  hook.draw(PS.Art, S, { loc: 'baumhaus', L: PS.Loc.get('baumhaus'), dl: 0.7, night: false });
  assert.ok(c3.sprites.includes('baumhaus:lichterkette.glanz'));
  // Kulisse in Bewegung: Halbpixel (R2); nachts dazu genau ein Bild, das Hüttenfenster mit Sternen (linke obere
  // Ecke (200, 122), 22×18), tagsüber keins
  const c4 = PS.Debug.countingContext({ log: true, sprites: true });
  PS.Art.begin(c4, Object.assign({ loc: 'baumhaus' }, H.VIEW));
  S.time = 0.9;
  L.backdropDyn(PS.Art, S, { loc: 'baumhaus', L: PS.Loc.get('baumhaus'), dl: 0.1, night: true });
  assert.ok(c4.counts.fillRect > 0 && c4.counts.drawImage === 1);
  assert.deepStrictEqual(liste(c4.sprites), ['ort.baumhaus.fenster.nacht']);
  assert.ok(c4.log.some((l) => /^I ort\.baumhaus\.fenster\.nacht 200 122 22 18 /.test(l)), c4.log.filter((l) => l[0] === 'I').join('|'));
  assert.deepStrictEqual(Object.assign({}, PS.Sprites.size('ort.baumhaus.fenster.nacht')), { w: 44, h: 36 });
  const clock = S.clock;
  S.clock = 0.5;                                          // mittags
  assert.ok(PS.Sim.daylight(S.clock) > 0.9, 'Tag');
  const c4t = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c4t, Object.assign({ loc: 'baumhaus' }, H.VIEW));
  L.backdropDyn(PS.Art, S, { loc: 'baumhaus', L: PS.Loc.get('baumhaus'), dl: 1, night: false });
  assert.ok(c4t.counts.fillRect > 0 && !c4t.counts.drawImage, 'tagsüber kein Nachtfenster');
  S.clock = clock;
  // Hütte im Garten färbt ihr Dach nach der Themenfarbe 'dach' (spriteTheme): ohne Themenfarbe wie gemalt, mit
  // Umfärbe-Schlüssel
  assert.strictEqual(PS.R.types['baumhaus:huette'].spriteTheme, true);
  const hut = S.objects.find((o) => o.type === 'baumhaus:huette');
  const hutLog = () => {
    const c = PS.Debug.countingContext({ log: true });
    PS.Art.begin(c, Object.assign({ loc: 'zuhause' }, H.VIEW));
    PS.Art.drawObject(S, hut, false);
    return c.log.find((l) => l.startsWith('I baumhaus:huette.'));
  };
  assert.match(hutLog(), / $/, 'ohne Themenfarbe kein Umfärben');
  assert.ok(PS.Theme.set('baumhaus', { dach: '#5b6fb5' }));
  assert.match(hutLog(), /\|/, 'Themenfarbe dach: Hütte mit Umfärbe-Schlüssel');
  PS.Theme.clear('baumhaus');
  assert.match(hutLog(), / $/, 'Themenfarbe wieder weg: wie gemalt');
  // Posen-Overlays: ein Bild an der Hand, auch nach links gespiegelt
  const kind = PS.Sim.findChar(S, 'kind');
  const F = { handL: { x: 100, y: 150 }, handR: { x: 104, y: 150 } };
  for (const p of ['baumhaus:schauen', 'baumhaus:haemmern']) {
    for (const dir of [1, -1]) {
      const c5 = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(c5, Object.assign({ loc: 'zuhause' }, H.VIEW));
      PS.R.poses[p].overlay(S, Object.assign({}, kind, { dir }), F);
      assert.ok(c5.counts.drawImage === 1 && c5.counts.fillRect === 0, p + ' dir ' + dir);
      if (dir > 0) assert.deepStrictEqual(liste(c5.sprites), ['pose.' + p + '.over'], p);   // gespiegelt: Kopie der Seite
    }
  }
  // Partikel: ein Bild je Partikel, Farbvariante nach seed bzw. Schatzfarbe; fremde Farbe: alter Code
  const part = (art, extra) => {
    const c6 = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c6, Object.assign({ loc: 'baumhaus' }, H.VIEW));
    PS.R.particles[art](PS.Art, Object.assign({ seed: 0.2, color: null }, extra), 100.3, 80.6);
    return c6;
  };
  assert.deepStrictEqual(liste(part('baumhaus:span').sprites), ['p.baumhaus:span.0']);
  assert.deepStrictEqual(liste(part('baumhaus:span', { seed: 0.9 }).sprites), ['p.baumhaus:span.1']);
  assert.deepStrictEqual(liste(part('baumhaus:korn', { seed: 0.9 }).sprites), ['p.baumhaus:korn.0']);
  assert.deepStrictEqual(liste(part('baumhaus:korn').sprites), ['p.baumhaus:korn.1']);
  assert.deepStrictEqual(liste(part('baumhaus:glanz').sprites), ['p.baumhaus:glanz']);
  assert.deepStrictEqual(liste(part('baumhaus:glanz', { color: PS.C.blue }).sprites), ['p.baumhaus:glanz.murmel']);
  const fremd = part('baumhaus:glanz', { color: '#123456' });
  assert.ok(fremd.counts.fillRect === 3 && !fremd.counts.drawImage);
  // Symbol des Ortes und des Miteinander-Rads: icon.baumhaus:ort
  const c7 = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(c7, Object.assign({ loc: 'baumhaus' }, H.VIEW));
  PS.Art.icon('baumhaus:ort', 10, 10);
  assert.deepStrictEqual(liste(c7.sprites), ['icon.baumhaus:ort']);
  // Album-Sticker: draw(x, y, grau) wie im Album; bunt ein Bild (12×12 mittig im 16er-Feld), grau Rechtecke
  for (const [k, fn] of Object.entries(B.sticker)) {
    const c8 = PS.Debug.countingContext({ sprites: true, log: true });
    PS.Art.begin(c8, Object.assign({ loc: 'baumhaus' }, H.VIEW));
    fn(20, 30, false);
    assert.deepStrictEqual(liste(c8.sprites), ['sticker.baumhaus:sticker_' + k]);
    assert.ok(c8.log.some((l) => / 22 32 12 12 /.test(l)), 'linke obere Ecke (22, 32): ' + c8.log.join('|'));
    const c9 = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(c9, Object.assign({ loc: 'baumhaus' }, H.VIEW));
    fn(20, 30, true);
    assert.ok(c9.counts.fillRect > 0 && !c9.counts.drawImage, 'grau aus Rechtecken');
    assert.strictEqual(fn.length, 3);
  }
});
