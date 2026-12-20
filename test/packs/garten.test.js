// Pack garten (Gemüsebeet): säen, gießen, wachsen, ernten, Riesengemüse, Samenkiste, Gießkanne, Autonomie,
// Zutaten für kochen. Kern-API 2 (core-v2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

function spiel(opts) { return H.game(Object.assign({ packs: ['garten'], seed: 1 }, opts || {})); }
const api = (g) => g.PS.Packs.api('garten');
// Werte aus dem vm-Kontext haben eigene Prototypen: über JSON vergleichen
const js = (v) => JSON.parse(JSON.stringify(v === undefined ? null : v));
const def = (g) => g.PS.Packs.def('garten');

// Objekt in den Garten stellen
function hinstellen(g, type, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  Object.assign(o.state, st || {});
  return o;
}
// Antippen wie der Kern (Cmd.tapObj); tx: Tipp-Punkt, sobald der Kern ihn liefert (K9)
function tippen(g, o, tx) {
  if (tx == null) return g.PS.Sim.Cmd.tapObj(g.S, o);
  const r = g.PS.Loc.of(o).objRect(o);
  r.cx = r.x + r.w / 2;
  r.tx = tx;
  g.PS.R.types[o.type].tap(g.S, o, r);
}
// Ernte gelandet? Als Ding neben dem Beet oder im Vorrat
function ernteDa(g, name) {
  return g.S.objects.some((o) => o.type === 'garten:' + name) || (api(g).vorrat(g.S)[name] || 0) > 0;
}

// Zähl-Kontext für Teile, die nicht über drawObject laufen (Bildtafel, Pose-Overlay, Partikel, Falter, Symbole).
// Frame-Namen über PS.Sprites.identify, damit auch gespiegelte Seiten (Blick nach links) ihren Namen zeigen.
function zaehlen(g, fn) {
  const cc = g.PS.Debug.countingContext({ sprites: true });
  const names = [], flips = [];
  const di = cc.drawImage;
  cc.drawImage = function (img, sx, sy, sw) {
    const id = g.PS.Sprites.identify(img, sx, sy, sw);
    names.push(id ? id.name : String(img && img.name));
    if (id && id.flip) flips.push(id.name);
    return di.apply(this, arguments);
  };
  const m0 = H.missingNow(g.PS);
  g.PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn(cc);
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: names, flips, missing: H.missingSince(g.PS, m0) };
}
const SORTEN = ['moehre', 'tomate', 'erdbeere', 'salat', 'kuerbis', 'sonnenblume'];

test('Pack aktiviert ohne Fehler; Typen zeichnen auch voll und riesig über Bilder im Budget, ohne Zufall', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has('garten'));
  assert.deepStrictEqual(js(g.PS.Packs.errors()), []);
  const voll = { p0: 1, p1: 6, p2: 5, g0: 1, g1: 1, g2: 1, r0: 1, r1: 1, r2: 1 };
  for (const typ of ['garten:beet', 'garten:hochbeet']) {
    for (const p of [1, 2, 3, 4, 5, 6]) {
      for (const gg of [0, 0.2, 0.5, 0.8, 1]) {
        const r = g.draw(typ, { state: Object.assign({}, g.PS.R.types[typ].state, { p0: p, p1: p, p2: p, g0: gg, g1: gg, g2: gg, r0: 1 }) });
        assert.strictEqual(r.nan, 0);
        assert.strictEqual(r.rngCalls, 0);
        assert.deepStrictEqual(r.missing, [], typ + ' Sorte ' + p + ' g ' + gg);
        assert.ok(r.fillRect + r.drawImage <= 12, typ + ' Sorte ' + p + ' g ' + gg + ': ' + r.fillRect + ' + ' + r.drawImage);
        assert.ok(r.fillRect <= 3, 'nur das Reif-Funkeln ist Code: ' + r.fillRect);
      }
    }
    const r = g.draw(typ, { state: Object.assign({}, g.PS.R.types[typ].state, voll) });
    assert.ok(r.fillRect + r.drawImage <= 12 && r.drawImage === 4, typ + ' voll: ' + r.fillRect + ' + ' + r.drawImage);
  }
  // Kontaktbogen zeichnet ohne type.state-Startwerte: darf nicht stolpern
  for (const typ of Object.keys(g.PS.R.types).filter((n) => n.startsWith('garten:'))) {
    const r = g.draw(typ, { state: { on: false, t: 0, open: 0, wiggle: 0, v: 0.5 } });
    assert.strictEqual(r.nan, 0, typ);
    assert.deepStrictEqual(r.missing, [], typ);
  }
});

test('HD: jeder Typ hat sprite und zeichnet über sein Bild, ohne fehlende Frames (Zustände, Tag und Nacht)', () => {
  const g = spiel();
  const PS = g.PS;
  const typen = Object.keys(PS.R.types).filter((n) => n.startsWith('garten:'));
  assert.strictEqual(typen.length, 13);
  for (const typ of typen) {
    const t = PS.R.types[typ];
    assert.ok(t.sprite, typ + ': sprite fehlt');
    assert.strictEqual(typeof t.draw, 'function', typ + ': draw bleibt als Rückfall bis H3');
    for (const st of t.spriteStates || []) assert.ok(PS.Sprites.has(typ + '.' + st), typ + '.' + st);
    for (const night of [false, true]) {
      for (const time of [0, 0.37, 1.1, 2.9, 20]) {
        g.S.time = time;
        for (const st of [{}, { on: true }, { open: 1 }, { open: 0.5, wiggle: 1 }]) {
          const r = g.draw(typ, { state: st, night });
          assert.deepStrictEqual(r.missing, [], typ + ' ' + JSON.stringify(st));
          assert.ok(r.drawImage >= 1 && r.sprites.length >= 1, typ + ': kein Bild gezeichnet');
          assert.ok(r.sprites.every((n) => PS.Sprites.has(n)), typ + ': ' + r.sprites.join(', '));
          assert.ok(r.fillRect + r.drawImage <= 12, typ + ': ' + r.fillRect + ' + ' + r.drawImage);
          assert.strictEqual(r.rngCalls, 0, typ);
        }
      }
    }
  }
  // Ernte-Dinge: genau ihr Bild, ohne Rechtecke
  for (const n of ['moehre', 'riesenmoehre', 'tomate', 'erdbeere', 'salat', 'kuerbis', 'riesenkuerbis', 'sonnenblume']) {
    const r = g.draw('garten:' + n);
    assert.deepStrictEqual(js(r.sprites), ['garten:' + n]);
    assert.strictEqual(r.fillRect, 0, n);
  }
});

test('HD: Beete zeigen Mulden, jede Sorte in jeder Stufe und riesig als Bild; nass dunkler; Bildtafel', () => {
  const g = spiel();
  const PS = g.PS;
  g.S.time = 100;
  const stufen = [[0, 'saat'], [0.2, 'keim'], [0.5, 'jung'], [0.8, 'gross'], [1, 'reif']];
  for (const typ of ['garten:beet', 'garten:hochbeet']) {
    const leer = g.draw(typ);
    assert.deepStrictEqual(js(leer.sprites), [typ, 'garten:mulde']);
    assert.strictEqual(leer.drawImage, 4, 'Beet + 3 Mulden');
    assert.strictEqual(leer.fillRect, 0);
    const nass = g.draw(typ, { state: Object.assign({}, PS.R.types[typ].state, { nass: 98 }) });
    assert.strictEqual(nass.sprites[0], typ + '.nass');
    SORTEN.forEach((sorte, k) => {
      for (const [gg, stufe] of stufen) {
        for (const riesig of [0, 1]) {
          const st = Object.assign({}, PS.R.types[typ].state, { p0: k + 1, g0: gg, r0: riesig, p1: k + 1, g1: gg, r1: riesig });
          const r = g.draw(typ, { state: st });
          const soll = stufe === 'saat' || stufe === 'keim' ? 'garten:pflanze.' + stufe
            : 'garten:pflanze.' + sorte + '.' + (stufe === 'reif' && riesig ? 'riesig' : stufe);
          assert.deepStrictEqual(js(r.sprites), [typ, 'garten:mulde', soll], typ + ' ' + sorte + ' ' + gg + ' ' + riesig);
          assert.strictEqual(r.drawImage, 4, 'Beet, Mulde, 2 Pflanzen');
          assert.deepStrictEqual(r.missing, []);
        }
      }
    });
  }
  // Bildtafel: fertiges Vorschaubild statt Zeichnen
  for (const typ of ['garten:beet', 'garten:hochbeet']) {
    const r = zaehlen(g, () => PS.R.types[typ].thumb(10, 10, { w: 48, h: 44 }));
    assert.deepStrictEqual(js(r.sprites), [typ + '.vorschau']);
    assert.strictEqual(r.fillRect, 0);
  }
});

test('HD: Samenkiste je Sorte, Vogelscheuche mit Vogel, winkend, auffliegend; Gießkanne gießt', () => {
  const g = spiel();
  SORTEN.forEach((sorte, n) => {
    assert.deepStrictEqual(js(g.draw('garten:samenkiste', { state: { sorte: n } }).sprites), ['garten:samenkiste.' + sorte]);
    assert.deepStrictEqual(js(g.draw('garten:samenkiste', { state: { sorte: n, open: 1 } }).sprites), ['garten:samenkiste.' + sorte + '.offen']);
  });
  g.S.time = 100;
  const scheuche = (st) => js(g.draw('garten:vogelscheuche', { state: Object.assign({ vogel: 0, open: 0 }, st) }).sprites);
  assert.deepStrictEqual(scheuche({}), ['garten:vogelscheuche']);                         // Vogel sitzt
  assert.deepStrictEqual(scheuche({ vogel: 80 }), ['garten:vogelscheuche']);              // nach 12 s wieder da
  assert.deepStrictEqual(scheuche({ vogel: 95 }), ['garten:vogelscheuche.leer']);         // weg
  const flug = scheuche({ vogel: 99.5, open: 1 });
  assert.ok(/^garten:vogelscheuche\.winkt\.[01]$/.test(flug[0]) && /^garten:vogel\.flug\.[01]$/.test(flug[1]), flug.join(', '));
  const winkt = scheuche({ open: 1 });
  assert.ok(/^garten:vogelscheuche\.winkt\.[01]$/.test(winkt[0]) && winkt[1] === 'garten:vogel', winkt.join(', '));
  // winkt mit 2 Hz wie bisher (f = floor(t·4) % 2)
  g.S.time = 0.1;
  assert.strictEqual(scheuche({ open: 1, vogel: 50 })[0], 'garten:vogelscheuche.winkt.0');
  g.S.time = 0.3;
  assert.strictEqual(scheuche({ open: 1, vogel: 50 })[0], 'garten:vogelscheuche.winkt.1');
  g.S.time = 100;
  assert.deepStrictEqual(js(g.draw('garten:giesskanne', { state: { gp: -99 } }).sprites), ['garten:giesskanne']);
  assert.ok(/^garten:giesskanne\.giesst\.[012]$/.test(g.draw('garten:giesskanne', { state: { gp: 99.9 } }).sprites[0]));
  assert.deepStrictEqual(g.draw('garten:giesskanne', { state: { open: 1 } }).missing, []);
});

test('HD: Hand-Dinge, Pose-Overlay, Partikel, Symbole und Falter als Bilder', () => {
  const g = spiel();
  const PS = g.PS;
  // Hand-Dinge: item.<typ> mit Griff-Anker (zeichnet der Figuren-Kern ab hd/figuren)
  const dinge = Object.keys(PS.R.items).filter((n) => n.startsWith('garten:'));
  assert.strictEqual(dinge.length, 9);
  for (const name of dinge) {
    const it = PS.R.items[name];
    assert.strictEqual(it.sprite, 'item.' + name);
    const f = PS.Sprites.frame(it.sprite);
    assert.ok(f && (f.grip || f.pivot), name + ': Frame mit Griff');
    assert.strictEqual(typeof it.draw, 'function', name + ': draw bleibt als Rückfall');
  }
  // Pose garten:gaertnern: Kanne und Wasser an der rechten Hand, Tüte an der linken, beide Richtungen
  const pose = PS.R.poses['garten:gaertnern'];
  const F = { handR: { x: 100, y: 150 }, handL: { x: 92, y: 150 }, t: 0.2 };
  for (const dir of [1, -1]) {
    const giessen = zaehlen(g, () => pose.overlay(g.S, { dir, _gartenTut: 'giessen', item: null }, F));
    assert.strictEqual(giessen.fillRect, 0);
    assert.strictEqual(giessen.sprites[0], 'pose.garten:gaertnern.over.kanne');
    assert.ok(/^pose\.garten:gaertnern\.over\.wasser\.[012]$/.test(giessen.sprites[1]), giessen.sprites.join(', '));
    const mitKanne = zaehlen(g, () => pose.overlay(g.S, { dir, _gartenTut: 'giessen', item: 'garten:giesskanne' }, F));
    assert.strictEqual(mitKanne.drawImage, 1, 'eigene Kanne in der Hand: nur das Wasser');
    const saeen = zaehlen(g, () => pose.overlay(g.S, { dir, _gartenTut: 'saeen', item: null }, F));
    assert.deepStrictEqual(js(saeen.sprites), ['pose.garten:gaertnern.over.tuete']);
    assert.strictEqual(saeen.fillRect, 0);
    assert.strictEqual(giessen.flips.length + saeen.flips.length, dir < 0 ? 3 : 0, 'nach links gespiegelt');
  }
  // Partikel
  const P = PS.R.particles;
  const teil = (kind, color) => zaehlen(g, () => P[kind](PS.Art, { kind, x: 50.3, y: 60.7, t: 0.1, life: 1, color: color || null }, 50, 61));
  assert.deepStrictEqual(js(teil('garten:tropfen').sprites), ['p.garten:tropfen']);
  assert.deepStrictEqual(js(teil('garten:samen').sprites), ['p.garten:samen']);
  assert.deepStrictEqual(js(teil('garten:erde').sprites), ['p.garten:erde']);
  const C = PS.C, U = PS.U;
  assert.deepStrictEqual(js(teil('garten:knolle', C.orange).sprites), ['p.garten:knolle.moehre']);
  assert.deepStrictEqual(js(teil('garten:knolle', U.mix(C.orange, C.yellow, 0.12)).sprites), ['p.garten:knolle.kuerbis']);
  assert.deepStrictEqual(js(teil('garten:knolle', C.red).sprites), ['p.garten:knolle.tomate']);
  for (const k of ['garten:tropfen', 'garten:samen', 'garten:erde', 'garten:knolle']) assert.strictEqual(teil(k).fillRect, 0, k);
  // Symbole
  for (const n of ['garten:moehre', 'garten:giesskanne']) {
    const r = zaehlen(g, () => PS.Art.icon(n, 10, 10));
    assert.deepStrictEqual(js(r.sprites), ['icon.' + n]);
  }
  // Schmetterlinge und Marienkäfer über einem reifen Hochbeet (Render-Hook)
  hinstellen(g, 'garten:hochbeet', 440, { p0: 1, g0: 1 });
  g.S.clock = 0.5;
  const hook = def(g).render.find((h) => h.id === 'garten:falter');
  const seen = new Set();
  let links = 0;
  for (let time = 0; time < 18; time += 0.7) {
    g.S.time = time;
    const r = zaehlen(g, () => hook.draw(PS.Art, g.S, Object.assign({ loc: 'zuhause', L: PS.Loc.get('zuhause') }, H.VIEW)));
    assert.strictEqual(r.fillRect, 0);
    assert.deepStrictEqual(r.missing, []);
    for (const n of r.sprites) seen.add(n);
    links += r.flips.length;
  }
  assert.ok([...seen].some((n) => /^garten:falter\.(gelb|rosa|weiss|lila)\.0$/.test(n)), [...seen].join(', '));
  assert.ok([...seen].some((n) => /^garten:falter\.(gelb|rosa|weiss|lila)\.1$/.test(n)), [...seen].join(', '));
  assert.ok(seen.has('garten:marienkaefer'), [...seen].join(', '));
  assert.ok(links > 0, 'Marienkäfer krabbelt auch nach links (gespiegelt)');
});

test('Mischbetrieb: ohne Bilddaten zeichnen die alten Funktionen wie bisher (Rückfall bis H3)', () => {
  const g = spiel({ art: false });
  const voll = { p0: 1, p1: 6, p2: 5, g0: 1, g1: 1, g2: 1, r0: 1, r1: 1, r2: 1 };
  for (const typ of ['garten:beet', 'garten:hochbeet']) {
    for (const p of [1, 2, 3, 4, 5, 6]) {
      for (const gg of [0, 0.2, 0.5, 0.8, 1]) {
        const r = g.draw(typ, { state: Object.assign({}, g.PS.R.types[typ].state, { p0: p, p1: p, p2: p, g0: gg, g1: gg, g2: gg, r0: 1 }) });
        assert.strictEqual(r.nan, 0);
        assert.strictEqual(r.rngCalls, 0);
        assert.strictEqual(r.drawImage, 0);
        assert.ok(r.fillRect > 0 && r.fillRect <= 60, typ + ' Sorte ' + p + ' g ' + gg + ': ' + r.fillRect);
      }
    }
    assert.ok(g.draw(typ, { state: Object.assign({}, g.PS.R.types[typ].state, voll) }).fillRect <= 60);
  }
  for (const typ of Object.keys(g.PS.R.types).filter((n) => n.startsWith('garten:'))) {
    const r = g.draw(typ);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, typ);
    assert.deepStrictEqual(r.missing, [], typ);
  }
  // Pose-Overlay, Partikel und Bildtafel ohne Bilder: alter Code
  const F = { handR: { x: 100, y: 150 }, handL: { x: 92, y: 150 }, t: 0.2 };
  const r = zaehlen(g, () => g.PS.R.poses['garten:gaertnern'].overlay(g.S, { dir: 1, _gartenTut: 'giessen', item: null }, F));
  assert.ok(r.fillRect >= 5 && r.drawImage === 0, r.fillRect + ' / ' + r.drawImage);
  const k = zaehlen(g, () => g.PS.R.particles['garten:knolle'](g.PS.Art, { x: 50, y: 60, t: 0, life: 1, color: null }, 50, 60));
  assert.strictEqual(k.fillRect, 2);
  const t = zaehlen(g, () => g.PS.R.types['garten:beet'].thumb(10, 10, { w: 48, h: 44 }));
  assert.ok(t.fillRect > 10 && t.drawImage === 0);
});

test('Beet antippen: leere Mulden werden besät, Reifes geerntet (plopp, Ernte liegt da)', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440);
  const gesaet = [];
  g.PS.on('garten:gesaet', (e) => gesaet.push(e.sorte));
  tippen(g, bed); tippen(g, bed); tippen(g, bed);
  assert.deepStrictEqual(gesaet, ['moehre', 'tomate', 'erdbeere']);   // ohne Samenkiste der Reihe nach
  assert.deepStrictEqual([bed.state.p0, bed.state.p1, bed.state.p2], [1, 2, 3]);
  // alles wächst: Antippen lässt nur wackeln
  tippen(g, bed);
  assert.strictEqual(bed.state.wiggle, 1);
  assert.strictEqual(g.S.ext.garten.geerntet, 0);
  // reif → ernten
  bed.state.g1 = 1;
  tippen(g, bed);
  assert.strictEqual(bed.state.p1, 0);
  assert.strictEqual(g.S.ext.garten.geerntet, 1);
  assert.ok(ernteDa(g, 'tomate'));
  // mit Tipp-Punkt (K9): die getippte Mulde zuerst
  bed.state.g2 = 1;
  bed.state.g0 = 1;
  tippen(g, bed, bed.x + 25);
  assert.deepStrictEqual([bed.state.p0, bed.state.p2], [1, 0]);
  g.check();
});

test('Samenkiste: Antippen wechselt die Tüte; gesät wird die Tüte der nächsten Kiste', () => {
  const g = spiel();
  const kiste = hinstellen(g, 'garten:samenkiste', 476);
  const bed = hinstellen(g, 'garten:hochbeet', 440);
  for (let i = 0; i < 4; i++) tippen(g, kiste);
  assert.strictEqual(kiste.state.sorte, 4);                           // Kürbis
  tippen(g, bed);
  assert.strictEqual(api(g).sorteVon(bed, 0), 'kuerbis');
  for (let i = 0; i < 2; i++) tippen(g, kiste);
  assert.strictEqual(kiste.state.sorte, 0);                           // rundherum wieder zur Möhre
});

test('Gießen: Ruck, reif; reif weiter gießen macht eine Riesenmöhre', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440);
  const A = api(g);
  assert.ok(A.saeen(g.S, bed, 'moehre'));
  const reif = [], riesig = [];
  g.PS.on('garten:reif', (e) => reif.push(e.sorte));
  g.PS.on('garten:riesig', (e) => riesig.push(e.sorte));
  g.S.time = 50;
  A.giessen(g.S, bed);
  assert.ok(bed.state.g0 > 0.2 && bed.state.j0 === 50, 'Ruck sofort sichtbar');
  for (let i = 0; i < 4; i++) A.giessen(g.S, bed);
  assert.deepStrictEqual(reif, ['moehre']);
  assert.strictEqual(A.reife(bed), 1);
  for (let i = 0; i < 6; i++) A.giessen(g.S, bed);
  assert.deepStrictEqual(riesig, ['moehre']);
  assert.strictEqual(bed.state.r0, 1);
  assert.strictEqual(A.ernten(g.S, bed), 1);
  assert.ok(ernteDa(g, 'riesenmoehre'));
  assert.strictEqual(g.S.ext.garten.riesen, 1);
});

test('Wachsen über tickSlow: Regen schneller, Winter langsamer, nie verwelkt', () => {
  const wuchs = (setup) => {
    const g = spiel();
    const bed = hinstellen(g, 'garten:beet', 440, { p0: 2, g0: 0 });
    setup(g);
    for (let i = 0; i < 20; i++) def(g).tickSlow(g.S);
    return bed.state.g0;
  };
  const normal = wuchs(() => {});
  const regen = wuchs((g) => { g.S.env = { weather: 'regen', intensity: 1, temp: 14 }; });
  const winter = wuchs((g) => { g.S.day = 24; });
  assert.ok(regen > normal && normal > winter && winter > 0, [regen, normal, winter].join(' / '));
  // lange stehen lassen: bleibt reif, verwelkt nie
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440, { p0: 6, g0: 0.9 });
  for (let i = 0; i < 2000; i++) def(g).tickSlow(g.S);
  assert.strictEqual(bed.state.p0, 6);
  assert.strictEqual(bed.state.g0, 1);
});

test('Gießkanne: über dem Beet getragen gießt sie, daneben abstellen oder antippen auch', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440, { p0: 1, g0: 0, p1: 3, g1: 0.1 });
  const kanne = hinstellen(g, 'garten:giesskanne', 300);
  const Cmd = g.PS.Sim.Cmd, boden = g.PS.Loc.of(bed).floorY(0);
  // mit dem Finger getragen (Kern: pickObj/holdObj), Tülle 30 px über dem Beet
  g.S.time = 10;
  Cmd.pickObj(g.S, kanne);
  Cmd.holdObj(g.S, kanne, 433, boden - 40);
  g.run(0.5);
  assert.ok(bed.state.g0 > 0.2 && bed.state.g1 > 0.3, 'gegossen beim Tragen');
  // weit weg abgestellt: nichts; neben dem Beet abgestellt: gießt
  let vorher = bed.state.g0;
  Cmd.holdObj(g.S, kanne, 300, boden - 40);
  g.S.time = 20;
  Cmd.dropObj(g.S, kanne, 300, boden - 2, { plain: true });
  g.run(0.5);
  assert.ok(bed.state.g0 - vorher < 0.1, 'weit weg: nur das normale Wachsen');
  Cmd.pickObj(g.S, kanne);
  Cmd.holdObj(g.S, kanne, 433, boden - 40);
  g.S.time = 30;
  g.run(0.1);
  Cmd.dropObj(g.S, kanne, 433, boden - 2, { plain: true });
  vorher = bed.state.g0;
  g.S.time = 40;
  g.run(1.5);
  assert.ok(!kanne.held && bed.state.g0 > vorher + 0.1, 'abgestellt neben dem Beet');
  // angetippt
  vorher = bed.state.g0;
  g.S.time = 50;
  tippen(g, kanne);
  assert.ok(bed.state.g0 > vorher);
  assert.ok(kanne.state.open > 0);
  // Figur mit Kanne in der Hand auf das Beet ziehen (receive)
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.item = 'garten:giesskanne';
  g.S.time = 30;
  const v2 = bed.state.g0;
  assert.strictEqual(g.PS.R.types['garten:beet'].receive(g.S, bed, kind), true);
  assert.ok(bed.state.g0 > v2);
  kind.item = null;
});

test('Figur benutzt das Beet über Cmd.use', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  for (const n in kind.needs) kind.needs[n] = 90;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, bed));
  let benutzt = false;
  for (let i = 0; i < 400 && !benutzt; i++) {
    g.run(0.1);
    benutzt = kind.mode === 'use' && kind.use && kind.use.pose === 'garten:gaertnern';
  }
  assert.ok(benutzt, 'Kind steht gärtnernd am Beet');
  g.check();
});

test('Figur gärtnert per Cmd.use wirklich: säen, dann ernten', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  const gesaet = [];
  g.PS.on('garten:gesaet', (e) => gesaet.push(e.c && e.c.id));
  kind.level = 0;                                                     // gleich daneben (sonst sät Papa schneller)
  kind.x = 430;
  for (const n in kind.needs) kind.needs[n] = 90;
  g.PS.Sim.Cmd.use(g.S, kind, bed);
  for (let i = 0; i < 400 && !gesaet.includes('kind'); i++) g.run(0.1);
  assert.ok(gesaet.includes('kind'), 'das Kind hat gesät');
  Object.assign(bed.state, { p0: 1, g0: 1, p1: 1, g1: 1, p2: 1, g2: 1 });
  const geerntet = [];
  g.PS.on('garten:geerntet', (e) => geerntet.push(e.c && e.c.id));
  for (const n in kind.needs) kind.needs[n] = 90;
  g.PS.Sim.Cmd.use(g.S, kind, bed);
  for (let i = 0; i < 400 && !geerntet.includes('kind'); i++) g.run(0.1);
  assert.ok(geerntet.includes('kind'), 'das Kind hat geerntet');
  g.check();
});

test('Autonomie: garten:gaertnern plant Ernte tagsüber, nachts nicht; done erntet alles', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440, { p0: 1, g0: 1, p1: 2, g1: 1, p2: 3, g2: 0.4 });
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  const a = def(g).actions['garten:gaertnern'];
  const ctx = (dl) => ({ dl, phase: dl > 0.5 ? 'tag' : 'nacht', nearest: (c, pred) => g.S.objects.find((o) => pred(o)) || null });
  assert.deepStrictEqual(js(a.plan(g.S, mama, ctx(1))), { score: 45, target: bed.id });
  assert.strictEqual(a.plan(g.S, mama, ctx(0.2)), null);
  const stolz = [];
  g.PS.on('garten:geerntet', (e) => stolz.push(e.c && e.c.id));
  a.done(g.S, mama, { obj: bed.id, tut: 'ernten' }, false);
  assert.deepStrictEqual(stolz, ['mama', 'mama']);
  assert.strictEqual(api(g).reife(bed), 0);
  // nur noch Wachsendes: gießen lohnt, bei Regen nicht
  assert.strictEqual(a.plan(g.S, mama, ctx(1)).score, 26);           // zwei Mulden leer → säen
  a.done(g.S, mama, { obj: bed.id, tut: 'saeen' }, false);
  assert.strictEqual(a.plan(g.S, mama, ctx(1)).score, 18);
  g.S.env = { weather: 'regen', intensity: 1, temp: 14 };
  assert.strictEqual(a.plan(g.S, mama, ctx(1)), null);
});

test('Autonomie über g.rank: Erwachsene ernten ein reifes Beet', () => {
  const g = spiel();
  hinstellen(g, 'garten:beet', 440, { p0: 1, g0: 1 });
  g.S.clock = 0.3;
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === 'garten:gaertnern'));
});

test('Ernte: Wert für den Verkaufsstand, essen; aufgegessen ist nicht mehr zu haben; Geld aus = gratis', () => {
  const g = spiel();
  const W = g.PS.Wallet;
  assert.strictEqual(W.enabled(g.S), false);                          // ohne geld: neutral
  assert.strictEqual(W.canPay(g.S, 999), true);
  assert.strictEqual(W.price('garten:hochbeet'), 4);
  assert.strictEqual(W.value(g.S, 'garten:riesenmoehre'), 6);
  assert.strictEqual(api(g).zutat('garten:erdbeere'), 'beeren');
  assert.strictEqual(api(g).zutat('garten:salat'), null);
  const m = hinstellen(g, 'garten:moehre', 470);
  tippen(g, m);                                                        // kullert
  assert.ok(m.state.wiggle > 0);
  m.state.gegessen = 1;
  assert.strictEqual(g.PS.filter('objectAvailable', true, { S: g.S, c: null, o: m }), false);
  def(g).tickSlow(g.S);
  assert.ok(!g.S.objects.includes(m));
});

test('Zutaten für kochen: Tag zutat:<z> am Typ, Feld zutat am Hand-Ding (wie kochen.zutatVon)', () => {
  const g = spiel();
  const R = g.PS.R;
  const zutatVon = (id) => {
    const t = R.types[id];
    for (const tag of (t && t.tags) || []) if (tag.indexOf('zutat:') === 0) return tag.slice(6);
    const it = R.items[(t && t.item) || id];
    return (it && it.zutat) || null;
  };
  const soll = { moehre: 'moehre', riesenmoehre: 'moehre', tomate: 'tomate', erdbeere: 'beeren', salat: null, kuerbis: null };
  for (const n of Object.keys(soll)) {
    assert.strictEqual(zutatVon('garten:' + n), soll[n], n);
    assert.strictEqual(R.items['garten:' + n].zutat || null, soll[n], 'Hand-Ding ' + n);
  }
});

test('sanitize mit Unsinnsdaten; loaded säubert kaputte Beete', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { geerntet: 0, gesaet: 0, riesen: 0, naechste: 0, vorrat: {} };
  assert.deepStrictEqual(js(san(undefined)), leer);
  assert.deepStrictEqual(js(san(null)), leer);
  assert.deepStrictEqual(js(san([1, 2])), leer);
  assert.deepStrictEqual(js(san({ geerntet: 'viel', gesaet: -4, riesen: 2.7, naechste: 99, vorrat: { moehre: '3', gift: 5, salat: NaN } })),
    { geerntet: 0, gesaet: 0, riesen: 2, naechste: 5, vorrat: { moehre: 3 } });
  const bed = hinstellen(g, 'garten:beet', 440, { p0: 'x', g0: NaN, p1: 99, g1: 7, r1: 1, r0: 'ja', p2: 0, g2: 0.5, r2: 1 });
  const kiste = hinstellen(g, 'garten:samenkiste', 476, { sorte: -3 });
  def(g).loaded(g.S);
  assert.deepStrictEqual([bed.state.p0, bed.state.g0, bed.state.p1, bed.state.g1, bed.state.r1, bed.state.g2, bed.state.r2],
    [0, 0, 6, 1.6, 1, 0, 0]);
  assert.strictEqual(kiste.state.sorte, 0);
  g.check();
});

test('Spielstand: Beete und Vorrat hin und zurück, ohne Pack verwaist, mit Pack wieder da', () => {
  const g = spiel();
  const bed = hinstellen(g, 'garten:beet', 440, { p0: 1, g0: 0.5, p2: 5, g2: 1, r2: 1 });
  g.S.ext.garten.vorrat = { moehre: 2 };
  g.roundtrip();
  const ohne = g.reload({ exclude: ['garten'] });
  assert.ok(ohne.S.orphans.objects.some((o) => o.type === 'garten:beet'));
  const wieder = ohne.reload();
  const b2 = wieder.PS.Sim.findObj(wieder.S, bed.id);
  assert.deepStrictEqual([b2.state.p0, b2.state.g0, b2.state.p2, b2.state.r2], [1, 0.5, 5, 1]);
  assert.deepStrictEqual(js(wieder.S.ext.garten.vorrat), { moehre: 2 });
});
