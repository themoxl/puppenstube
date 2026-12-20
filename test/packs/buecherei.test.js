// Tests des Packs „Bücherei & Museum“ (02 §8 Pack-eigene Tests), gegen core-v2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'buecherei';
const N = (k) => ID + ':' + k;
const spiel = (opts) => H.game(Object.assign({ packs: [ID], seed: 1 }, opts || {}));

// Objekt in den Garten von zuhause stellen
function stelle(g, kurz, x) {
  const type = N(kurz), t = g.PS.R.types[type];
  x = Math.min(x, g.PS.Loc.get('zuhause').width - t.w);
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: 0, x });
  assert.ok(o, kurz);
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function antippen(g, o) {
  const t = g.PS.R.types[o.type];
  if (typeof t.tap === 'function') t.tap(g.S, o, rechteck(g, o));
  else g.PS.Sim.Cmd.tapObj(g.S, o);
}
function toene(PS) {
  const list = [], sfx = PS.Sim.sfx;
  PS.Sim.sfx = (name, opts) => { list.push(name); return sfx(name, opts); };
  return list;
}
const api = (g) => g.PS.Packs.def(ID).api;
const plain = (x) => JSON.parse(JSON.stringify(x));   // Objekte aus dem vm-Kontext vergleichbar machen

test('Pack aktiviert: Ort, 19 Dinge mit Antippen, Töne, Rad-Symbol, Aufstellung ohne Überlappung', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(Array.from(PS.Packs.errors(), (e) => e.id + ': ' + e.msg), []);
  const L = PS.R.locations[ID];
  assert.ok(L && L.width === 560 && L.icon.rows.length === 7 && L.rooms.length === 2);
  const eigene = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID);
  assert.strictEqual(eigene.length, 19);
  for (const n of eigene) {
    const t = PS.R.types[n];
    assert.ok(t.tap, n + ': Antippen');
    if (t.use && t.use.sfx) assert.ok(PS.audio.has(t.use.sfx), n + ': ' + t.use.sfx);
    if (t.catalog) assert.ok(Number.isInteger(t.catalog.price) && t.catalog.price >= 0, n + ': Preis');
  }
  for (const k of Object.keys(PS.R.sounds || {})) if (k.indexOf(ID + ':') === 0) assert.ok(PS.audio.has(k), k);
  assert.ok(PS.R.icons[PS.R.actions[N('vorlesen')].ring.icon], 'Rad-Symbol');
  // Bodenobjekte im Ort: im Ort, ohne Überlappung (Wand- und Deckendinge zählen nicht)
  const boden = PS.Packs.def(ID).placements.filter((p) => !PS.R.types[p.type].wall && !PS.R.types[p.type].ceiling)
    .sort((a, b) => a.x - b.x);
  let ende = 0;
  for (const p of boden) {
    assert.strictEqual(p.loc, ID);
    assert.ok(p.x >= ende, p.id + ' überlappt');
    ende = p.x + PS.R.types[p.type].w;
  }
  assert.ok(ende <= L.width);
});

test('Jedes Ding mit use über Cmd.use: das passende Bedürfnis steigt, Invarianten halten', () => {
  const FAELLE = [['regal', 'kind', 'fun'], ['kissen', 'kind', 'fun'], ['sessel', 'mama', 'fun'], ['teppich', 'kind', 'fun'],
    ['buehne', 'kind', 'fun'], ['theke', 'kind', 'fun'], ['kiste', 'kind', 'fun'], ['gemaelde', 'mama', 'fun'],
    ['muschel', 'kind', 'fun'], ['kristalle', 'kind', 'fun'], ['dino', 'kind', 'fun'], ['globus', 'kind', 'fun'],
    ['ausgrabung', 'kind', 'fun'], ['bank', 'papa', 'energy']];
  for (const [kurz, wer, need] of FAELLE) {
    const g = spiel();
    const o = stelle(g, kurz, 420);
    const c = g.PS.Sim.findChar(g.S, wer);
    c.needs[need] = 25;
    assert.ok(g.PS.Sim.Cmd.use(g.S, c, o), kurz);
    let best = 25;
    for (let i = 0; i < 90; i++) { g.run(0.5); best = Math.max(best, c.needs[need]); }
    assert.ok(best > 33, kurz + ': ' + need + ' ' + best.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding reagiert mit Bild und Ton; Regal und Fundkiste wechseln durch', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const klang = toene(PS);
  const kurz = ['regal', 'kissen', 'sessel', 'teppich', 'buehne', 'theke', 'tuer', 'kiste', 'bilderbuch', 'wegweiser',
    'gemaelde', 'muschel', 'kristalle', 'dino', 'globus', 'ausgrabung', 'planeten'];
  const o = {};
  kurz.forEach((k, i) => { o[k] = stelle(g, k, 8 + i * 28); });
  for (const k of kurz) {
    const vorher = klang.length;
    antippen(g, o[k]);
    assert.ok(klang.length > vorher, k + ': Ton');
  }
  assert.strictEqual(typeof o.regal.state._bildAb, 'number');
  const erstes = o.regal.state._bild;
  antippen(g, o.regal);
  assert.notStrictEqual(o.regal.state._bild, erstes, 'nächstes Bild');
  assert.strictEqual(S.ext[ID].buch, (erstes + 4) % api(g).BILDER, 'Regal, Kiste, Bilderbuch und Regal: vier Bilder');
  assert.ok(o.kissen.state._hopAb >= 0 && o.sessel.state._klappAb >= 0 && o.teppich.state._ab >= 0);
  assert.ok(o.buehne.state.open > 0 && o.tuer.state.open > 0 && o.wegweiser.state.open > 0);
  assert.ok(o.theke.state._stempelAb >= 0 && o.dino.state._ab >= 0 && o.gemaelde.state._ab >= 0);
  assert.ok(S.particles.some((p) => p.kind === N('glitzer')), 'Kristalle glitzern');
  assert.strictEqual(o.ausgrabung.state.fund, 1);
  antippen(g, o.ausgrabung);
  assert.strictEqual(o.ausgrabung.state.fund, 2, 'nächster Fund');
  assert.strictEqual(S.ext[ID].funde, 2);
  // Bibliotheks-Tipps: Lampe geht an, Bank wackelt
  const lampe = stelle(g, 'lampe', 470), bank = stelle(g, 'bank', 440);
  antippen(g, lampe);
  antippen(g, bank);
  assert.ok(lampe.state.on === true && bank.state.wiggle > 0);
  assert.strictEqual(o.globus.state._ab, S.time, 'Globus angeschubst');
});

test('Bilderblasen und Nachtleuchten: zeichnen ohne Zufall und NaN, im Hook-Budget', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const regal = stelle(g, 'regal', 300), sessel = stelle(g, 'sessel', 340);
  stelle(g, 'kristalle', 380);
  const lampe = stelle(g, 'lampe', 410);
  antippen(g, regal);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  kind._bb = { ab: S.time, dauer: 10, folge: 2, bild: 0 };
  mama.mode = 'use'; mama.use = { objId: sessel.id, slot: 0, t: 5.3, dur: 14, pose: N('vorlesen') }; sessel.state._folge = 1;
  lampe.state.on = true; S.clock = 0.85;
  for (const id of [N('blasen'), N('leuchten')]) {
    const h = PS.R.render.find((x) => x.id === id);
    assert.ok(h, id);
    for (const dt of [0, 0.1, 1.5, 3, 7]) {
      S.time += dt;
      const cc = PS.Debug.countingContext();
      PS.Art.begin(cc, H.VIEW);
      const r0 = PS.U.rngCalls();
      h.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
      assert.strictEqual(PS.U.rngCalls(), r0, id + ': Zufall');
      assert.strictEqual(cc.counts.nan, 0, id + ': NaN');
      assert.ok(cc.counts.fillRect <= 300, id + ': ' + cc.counts.fillRect);
      // HD: je Blase drei Bilder (Blase, Bild, Spitze) statt ≥ 10 Rechtecke
      if (id === N('blasen') && dt === 0) assert.ok(cc.counts.drawImage >= 9, 'drei Blasen sichtbar: ' + cc.counts.drawImage);
    }
  }
  // 14 Bilder: HD je ein Frame buecherei:bild.<n>.<k>; der alte Rückfall (ohne Bilddaten) je höchstens 30 Rechtecke
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  for (let n = 0; n < api(g).BILDER; n++) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    api(g).bild(PS.Art, 10, 10, n, 1.2);
    assert.strictEqual(cc.counts.fillRect, 0, 'Bild ' + n);
    assert.strictEqual(cc.counts.drawImage, 1, 'Bild ' + n);
    assert.ok(cc.sprites[0].indexOf(N('bild.' + n + '.')) === 0, 'Bild ' + n + ': ' + cc.sprites[0]);
    const c2 = alt.PS.Debug.countingContext();
    alt.PS.Art.begin(c2, H.VIEW);
    alt.PS.Packs.def(ID).api.bild(alt.PS.Art, 10, 10, n, 1.2);
    assert.ok(c2.counts.fillRect > 5 && c2.counts.fillRect <= 30, 'Bild ' + n + ' (Rückfall): ' + c2.counts.fillRect);
  }
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §9): Typen, Ort, Posen-Overlays, Hand-Ding, Partikel, Symbole, Bilderblase

// Zustandsraster je Typ: Laufzeitfelder (…Ab = S.time − alter), Werte und Varianten aus den draw-Funktionen
function zustaende(now) {
  const out = [{}, { on: true }, { open: 0.5 }, { open: 1.6 }, { open: 2.5 }];
  for (const alter of [0.05, 0.2, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 2, 2.4, 2.9, 5]) {
    for (const k of ['_hopAb', '_klappAb', '_ab', '_stempelAb', '_bildAb']) out.push({ [k]: now - alter });
  }
  for (let b = 0; b < 14; b++) out.push({ _bildAb: now - 0.2, _bild: b });
  for (let v = 0; v < 6; v++) { out.push({ variant: v }); out.push({ variant: v, _ab: now - 0.5 }); }
  for (let f = 0; f < 4; f++) { out.push({ fund: f }); out.push({ fund: f, _ab: now - 0.3 }); }
  for (let k = 0; k < 24; k++) out.push({ _off: k });
  return out;
}
const ZEITEN = [0, 0.37, 1.1, 2.9];
for (let k = 0; k < 9; k++) ZEITEN.push(0.1 + k * 0.8727);
const probe = (PS, type, st) => ({ id: 'probe_' + type, type, loc: 'zuhause', level: 0, x: 100, ext: {},
  state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0.5 }, PS.R.types[type].state || {}, st) });

test('HD: alle 19 Typen haben sprite; jeder Zustand liefert einen vorhandenen Frame, jeder Typ-Frame wird erreicht', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, Sp = PS.Sprites;
  const eigene = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID).sort();
  assert.strictEqual(eigene.length, 19);
  const erreicht = new Set(), fehlt = [];
  for (const type of eigene) {
    const t = PS.R.types[type];
    assert.ok(t.sprite, type + ': sprite');
    assert.strictEqual(typeof t.draw, 'function', type + ': draw bleibt bis H3 als Rückfall');
    for (const time of ZEITEN) {
      for (const st of zustaende(time)) {
        for (const nutzt of [false, true]) {
          const o = probe(PS, type, st);
          // Nutzer (Regal, Sessel, Bühne, Gemälde): eine Figur benutzt genau dieses Objekt
          const chars = nutzt ? [{ id: 'x', mode: 'use', use: { objId: o.id }, loc: 'zuhause', x: 100 }] : S.chars;
          const S2 = Object.assign({}, S, { time, chars });
          for (const night of [false, true]) {
            const r0 = PS.U.rngCalls();
            const name = typeof t.sprite === 'function' ? t.sprite(o, S2, night) : t.sprite;
            assert.strictEqual(PS.U.rngCalls(), r0, type + ': Zufall');
            assert.ok(typeof name === 'string' && name.indexOf(type) === 0, type + ': ' + name);
            if (!Sp.has(name)) fehlt.push(type + ' ' + JSON.stringify(st) + ' → ' + name);
            erreicht.add(name);
          }
        }
      }
    }
  }
  assert.deepStrictEqual(fehlt.slice(0, 10), []);
  // Jeder Frame eines eigenen Typs im Blatt wird von sprite erreicht (Ausnahme: kristalle ohne Glanzpunkt, Katalog-Reserve)
  const frei = Sp.names(ID + ':').filter((n) => eigene.some((t) => n === t || n.indexOf(t + '.') === 0) && !erreicht.has(n));
  assert.deepStrictEqual(plain(frei), [N('kristalle')]);
});

test('HD: jeder Typ zeichnet genau ein Bild (kein fillRect, keine fehlenden Frames), Tag und Nacht, mit Wackeln', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const eigene = Object.keys(PS.R.types).filter((n) => PS.Packs.owner('types', n) === ID).sort();
  const m0 = H.missingNow(PS);
  for (const type of eigene) {
    for (const night of [false, true]) {
      const r = g.draw(type, { night });
      assert.deepStrictEqual(plain(r.missing), [], type);
      assert.strictEqual(r.fillRect, 0, type + ': fillRect');
      assert.strictEqual(r.drawImage, 1, type + ': drawImage');
      assert.ok(r.sprites.length && r.sprites.every((n) => n.indexOf(type) === 0), type + ': ' + r.sprites.join(', '));
    }
    // Zustände mit Laufzeitfeldern und Wackeln (Halbpixel) im echten Zeichenweg
    for (const st of [{ _ab: S.time - 0.3, wiggle: 0.6 }, { _hopAb: S.time - 0.3 }, { _bildAb: S.time - 0.1, _bild: 5 }, { open: 0.5 }]) {
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, H.VIEW);
      PS.Art.drawObject(S, probe(PS, type, st), false);
      assert.strictEqual(cc.counts.fillRect, 0, type + ' ' + JSON.stringify(st));
      assert.strictEqual(cc.counts.drawImage, 1, type + ' ' + JSON.stringify(st));
      assert.strictEqual(cc.counts.nan, 0, type + ': NaN');
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // Ohne Bilddaten zeichnet draw wie bisher (Mischbetrieb)
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  for (const type of eigene) {
    const r = alt.draw(type);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, type + ' (Rückfall): ' + r.fillRect);
  }
});

test('HD: Ort Bücherei aus dem Ortsbild, nachts Fensterteile, Stäubchen im Halbpixel-Raster', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, Sp = PS.Sprites;
  const L = PS.Loc.get(ID);
  assert.strictEqual(L.backdropSprite, 'ort.' + ID);
  assert.deepStrictEqual(plain(Sp.size('ort.' + ID)), { w: 2 * L.width, h: 2 * PS.MAX_H });
  const view = Object.assign({}, H.VIEW, { loc: ID, camX: 100 });
  const m0 = H.missingNow(PS);
  for (const [clock, nacht] of [[0.3, false], [0.85, true]]) {
    S.clock = clock;
    assert.strictEqual(PS.Cal.daylight(S) < 0.5, nacht);
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Render.frame(cc, S, view, { maxZ: PS.Z.BACKDROP_DYN });
    assert.ok(cc.sprites.includes('ort.' + ID), 'Ortsbild: ' + cc.sprites.join(', '));
    assert.strictEqual(cc.sprites.filter((n) => n === 'ort.' + ID + '.fenster.nacht').length, nacht ? 3 : 0, 'Nachtfenster');
    // nur der Hintergrund-Teil (ohne Himmel): bewegter Hintergrund allein
    const dyn = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(dyn, view);
    L.backdropDyn(PS.Art, S, view);
    assert.strictEqual(dyn.counts.drawImage, nacht ? 3 : 0);
    assert.strictEqual(dyn.counts.fillRect, nacht ? 0 : 4, 'Tag: nur die vier Stäubchen');
    assert.strictEqual(dyn.counts.nan, 0);
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  // Ohne Ortsbild (Bilddaten fehlen): Fenster wieder aus Rechtecken
  const alt = H.game({ packs: [ID], seed: 1, art: false });
  alt.S.clock = 0.85;
  const cc = alt.PS.Debug.countingContext();
  alt.PS.Art.begin(cc, view);
  alt.PS.Loc.get(ID).backdropDyn(alt.PS.Art, alt.S, view);
  assert.ok(cc.counts.fillRect >= 30 && cc.counts.drawImage === 0, 'Rückfall: ' + cc.counts.fillRect);
});

test('HD: Posen-Overlays, Leihbuch in der Hand, Partikel, Symbole und Bilderblase aus Frames', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const m0 = H.missingNow(PS);
  const zaehle = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    fn();
    assert.strictEqual(cc.counts.nan, 0);
    return cc;
  };
  // Overlays: Buch klein (lesen, lesen_sitzen, anschauen), groß mit Seite (vorlesen, vorlesen_stehen), Muschel
  const F = { x: 100, y: 160, bodyTop: 130, headTop: 118, handR: { x: 104, y: 140 }, handL: { x: 96, y: 140 }, t: 0 };
  const erwartet = { lesen: 'over', lesen_sitzen: 'over', anschauen: 'over', vorlesen: 'over.', vorlesen_stehen: 'over.', lauschen: 'over' };
  for (const [kurz, ende] of Object.entries(erwartet)) {
    for (const t of [0.1, 1.2]) {
      const def = PS.R.poses[N(kurz)];
      const cc = zaehle(() => def.overlay(S, { id: 'kind' }, Object.assign({}, F, { t })));
      assert.strictEqual(cc.counts.fillRect, 0, kurz);
      assert.strictEqual(cc.counts.drawImage, 1, kurz);
      const name = 'pose.' + N(kurz) + '.' + ende + (ende.endsWith('.') ? (t < 0.35 ? '1' : '0') : '');
      assert.deepStrictEqual(plain(cc.sprites), [name], kurz);
    }
  }
  // Leihbuch: sprite für das Figuren-System, draw zeichnet bis dahin dasselbe Bild (gespiegelt bei dir < 0)
  const it = PS.R.items[N('buch')];
  assert.strictEqual(it.sprite, 'item.' + N('buch'));
  for (const dir of [-1, 1]) {
    const cc = zaehle(() => it.draw(100, 150, dir));
    assert.strictEqual(cc.counts.fillRect, 0);
    assert.strictEqual(cc.counts.drawImage, 1);
    // Der Zähl-Kontext kennt gespiegelte Seiten noch nicht beim Namen ("<seite>~flip@x,y", Kern-Wunsch)
    if (dir > 0) assert.deepStrictEqual(plain(cc.sprites), ['item.' + N('buch')]);
    else assert.ok(cc.sprites[0] === 'item.' + N('buch') || /~flip@/.test(cc.sprites[0]), cc.sprites[0]);
  }
  // Partikel: Seite und Welle als Frame-Name, Glitzer nach seed
  assert.strictEqual(PS.R.particles[N('seite')], 'p.' + N('seite'));
  assert.strictEqual(PS.R.particles[N('welle')], 'p.' + N('welle'));
  for (const [kind, seed, frame] of [[N('seite'), 0.5, 'p.' + N('seite')], [N('welle'), 0.5, 'p.' + N('welle')],
    [N('glitzer'), 0.1, 'p.' + N('glitzer') + '.0'], [N('glitzer'), 0.8, 'p.' + N('glitzer') + '.3']]) {
    const one = { particles: [{ kind, x: 100.3, y: 100.6, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed, loc: 'zuhause' }] };
    const cc = zaehle(() => PS.Art.drawParticles(one, { loc: 'zuhause' }));
    assert.strictEqual(cc.counts.fillRect, 0, kind);
    assert.deepStrictEqual(plain(cc.sprites), [frame], kind);
  }
  // Symbole: icon.<name> statt der 7×7-Karte
  for (const ic of [N('buch'), N('dino')]) {
    const cc = zaehle(() => PS.Art.icon(ic, 10, 10));
    assert.deepStrictEqual(plain(cc.sprites), ['icon.' + ic]);
    assert.strictEqual(cc.counts.fillRect, 0);
  }
  // Bilderblase: Blase, Bild, Spitze
  const cc = zaehle(() => api(g).blase(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW), 200, 120, 4, 1));
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.sprites.length, 3);
  assert.deepStrictEqual([cc.sprites[0], cc.sprites[2]], [N('blase'), N('blase.spitze')]);
  assert.ok(cc.sprites[1].indexOf(N('bild.4.')) === 0, cc.sprites[1]);
  // Nachtleuchten: Lichtkegel bleibt Code, der Schirm kommt als Ausschnitt aus buecherei:lampe.an
  const lampe = stelle(g, 'lampe', 300);
  lampe.state.on = true; S.clock = 0.85;
  const h = PS.R.render.find((x) => x.id === N('leuchten'));
  const cl = zaehle(() => h.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW)));
  // Ausschnitt (PS.Sprites.part): der Zähl-Kontext nennt ihn "<seite>@x,y" an der Ecke des Frames
  const fa = PS.Sprites.frame(N('lampe.an'));
  assert.ok(cl.sprites.includes(N('lampe.an')) || cl.sprites.includes(fa.pageName + '@' + fa.ax + ',' + fa.ay), plain(cl.sprites).join(', '));
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
});

test('Leihbuch: ausleihen, tauschen statt stapeln, auf der Theke zurückgeben', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const theke = stelle(g, 'theke', 400), kind = PS.Sim.findChar(S, 'kind');
  const ev = [];
  PS.on(N('ausgeliehen'), (e) => ev.push(e.inHand));
  assert.ok(api(g).ausleihen(S, kind, theke));
  assert.ok(api(g).ausleihen(S, kind, theke));
  assert.deepStrictEqual(ev, [true, true]);
  assert.strictEqual(S.ext[ID].ausgeliehen, 2);
  assert.strictEqual(S.objects.filter((o) => o.type === N('bilderbuch')).length, 0, 'nichts abgestellt');
  assert.ok(theke.state._stempelAb >= 0);
  assert.strictEqual(kind.item, N('buch'));
  // Figur ohne Buch auf die Theke ziehen: kein Zurückgeben, sondern Benutzen
  assert.strictEqual(PS.R.types[N('theke')].receive(S, theke, PS.Sim.findChar(S, 'papa')), false);
  assert.strictEqual(PS.R.types[N('theke')].receive(S, theke, kind), true);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(S.ext[ID].zurueck, 1);
});

test('Im Bett mit Leihbuch: Geschichte als Blase, Spaß und Übung „lernen“', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind'), bett = PS.Sim.findObj(S, 'kinderbett');
  const geuebt = [];
  PS.on('practice', (e) => geuebt.push(e.skill));
  kind.item = N('buch'); kind.itemData = { folge: 2, tag: 0 };
  kind.needs.fun = 30;
  PS.emit('objectUseStart', { S, c: kind, o: bett, slot: 0 });
  assert.ok(kind._bb && kind._bb.folge === 2);
  assert.ok(kind.needs.fun > 30);
  assert.deepStrictEqual(geuebt, ['lernen']);
  // ohne Buch passiert nichts
  const papa = PS.Sim.findChar(S, 'papa');
  PS.emit('objectUseStart', { S, c: papa, o: PS.Sim.findObj(S, 'doppelbett'), slot: 0 });
  assert.ok(!papa._bb);
  kind.item = null; kind.itemData = null;
});

test('Aktionen: Vorlesen abends (Größere lesen Kindern vor), Ausflug nie ohne Erwachsene und nach Kern-Regel, Zurückgeben', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, A = PS.R.actions;
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind'), papa = PS.Sim.findChar(S, 'papa');
  for (const c of S.chars) { c.cmdT = 99; c.mode = 'idle'; c.level = 0; }
  mama.x = 200; kind.x = 240; papa.x = 450;
  const ctx = (phase) => ({ phase, dl: 1, chars: S.chars, objects: S.objects, pets: [] });
  assert.strictEqual(A[N('vorlesen')].plan(S, mama, ctx('abend')).target, 'kind');
  assert.strictEqual(A[N('vorlesen')].plan(S, mama, ctx('tag')), null, 'tagsüber nur in der Bücherei');
  assert.strictEqual(A[N('vorlesen')].plan(S, kind, ctx('abend')), null, 'das Kind liest den Großen nicht vor');
  // Rad: nur in der Bücherei oder mit Leihbuch (sonst das 4. Vorlesen im Rad)
  const rad = A[N('vorlesen')].ring.when;
  assert.ok(!rad(S, kind, mama), 'zu Hause ohne Buch nicht');
  kind.item = N('buch');
  assert.ok(rad(S, kind, mama) && rad(S, mama, kind), 'mit Leihbuch');
  kind.item = null; mama.loc = kind.loc = ID;
  assert.ok(rad(S, kind, mama), 'in der Bücherei');
  mama.loc = kind.loc = 'zuhause';
  // Ausflug: das Kind nimmt einen Erwachsenen mit; Mama nimmt das Kind mit, Papa bleibt
  const gk = api(g).ausflugGruppe(S, kind);
  assert.ok(gk && gk[0] === 'kind' && (gk[1] === 'mama' || gk[1] === 'papa'));
  assert.deepStrictEqual(plain(api(g).ausflugGruppe(S, mama)), ['mama', 'kind']);
  // Ausflug nur, wenn die Kern-Regel es erlaubt (Schalter, Ausflugs-Takt); sonst lehnt travel ab und die Figur
  // winkt umsonst
  for (const c of [kind, mama]) { c.needs.fun = 40; c.needs.hunger = c.needs.energy = 90; }
  assert.ok(A[N('hingehen')].plan(S, mama, ctx('tag')), 'Ausflug');
  PS.Settings.set('kern', 'ausfluege', false);
  assert.strictEqual(A[N('hingehen')].plan(S, mama, ctx('tag')), null, 'Schalter aus');
  PS.Settings.set('kern', 'ausfluege', true);
  S._kernAusflugT = typeof S.gameTime === 'number' ? S.gameTime : S.time;   // wie der Kern-Takt
  assert.strictEqual(A[N('hingehen')].plan(S, mama, ctx('tag')), null, 'gerade erst ein Ausflug (Takt)');
  delete S._kernAusflugT;
  assert.ok(!A[N('heimgehen')], 'heim geht es mit kern:heimweg');
  // Zurückgeben ab dem nächsten Spieltag, nur in der Bücherei mit Theke
  const theke = PS.Sim.findObj(S, N('theke'));
  kind.item = N('buch'); kind.itemData = { folge: 0, tag: 0 }; S.day = 1;
  kind.loc = 'zuhause';
  assert.strictEqual(A[N('zurueckgeben')].plan(S, kind, ctx('tag')), null, 'zu Hause nicht');
  kind.loc = ID;
  assert.strictEqual(A[N('zurueckgeben')].plan(S, kind, ctx('tag')).target, theke.id);
  S.day = 0;
  assert.strictEqual(A[N('zurueckgeben')].plan(S, kind, ctx('tag')), null, 'am selben Tag behalten');
  kind.loc = 'zuhause'; kind.item = null; kind.itemData = null;
});

test('Vorlesen und Leihbuch anschauen (busy): Seitenrascheln über fx.noObj, Geschichte als Blase aus c.busy', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  for (const c of S.chars) { c.cmdT = 99; c.mode = 'idle'; c.level = 0; }
  mama.x = 200; kind.x = 210;
  const klang = toene(PS);
  const hook = PS.R.render.find((x) => x.id === N('blasen'));
  const blasen = () => {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    hook.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
    // HD: Blase und Bild sind Frames (je ein drawImage), ohne Bilddaten Rechtecke
    return cc.counts.fillRect + 10 * (cc.counts.drawImage || 0);
  };
  PS.R.actions[N('vorlesen')].arrive(S, mama, { partner: 'kind', fromUser: true });
  assert.strictEqual(mama.busy.pose, N('vorlesen_stehen'));
  g.run(1);
  assert.ok(blasen() > 10, 'Geschichte über der Vorleserin');
  g.run(6);
  assert.ok(klang.filter((k) => k === N('book_page')).length >= 2, 'Seiten rascheln: ' + klang.join(','));
  g.run(6);
  assert.notStrictEqual(mama.mode, 'busy');
  assert.strictEqual(blasen(), 0, 'nach dem Vorlesen keine Blase');
  // Leihbuch in der Hand anschauen: die ausgeliehene Geschichte über dem Kopf
  kind.item = N('buch'); kind.itemData = { folge: 1, tag: 0 };
  assert.ok(PS.Sim.useItem(S, kind, { fromUser: true }));
  g.run(1);
  assert.strictEqual(kind.busy && kind.busy.pose, N('anschauen'));
  assert.ok(blasen() > 10, 'Geschichte über dem Kind');
});

test('Vorlesen im Rang der Autonomie (abends)', () => {
  const g = spiel();
  const S = g.S, mama = g.PS.Sim.findChar(S, 'mama'), kind = g.PS.Sim.findChar(S, 'kind');
  S.clock = g.PS.Cal.at(S, 19, 0) - 0.01;
  for (const c of [mama, kind]) { for (const n in c.needs) c.needs[n] = 90; c.level = 0; c.cmdT = 99; c.mode = 'idle'; }
  mama.x = 200; kind.x = 230;
  assert.ok(g.rank(mama).some((p) => p.id === N('vorlesen')));
});

test('Gemälde bekommen verschiedene Motive; Spielstand-Daten werden gesäubert', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, def = PS.Packs.def(ID);
  [40, 80, 120].forEach((x) => stelle(g, 'gemaelde', x));
  const motive = () => plain(S.objects.filter((o) => o.type === N('gemaelde')).map((o) => o.state.variant).sort());
  assert.deepStrictEqual(motive(), [0, 1, 2, 3, 4, 5], 'drei im Museum, drei aus der Kiste');
  def.loaded(S);
  assert.deepStrictEqual(motive(), [0, 1, 2, 3, 4, 5], 'bleibt beim Laden');
  const leer = { buch: 0, geschichte: 0, ausgeliehen: 0, zurueck: 0, vorgelesen: 0, funde: 0, gemaelde: 0 };
  assert.deepStrictEqual(plain(def.save.sanitize(null)), leer);
  assert.deepStrictEqual(plain(def.save.sanitize({ buch: 'viel', geschichte: 99, ausgeliehen: -5, funde: NaN, gemaelde: 7.8, x: {} })),
    Object.assign({}, leer, { geschichte: 3, gemaelde: 5 }));
  assert.deepStrictEqual(plain(def.save.sanitize([1, 2])), leer);
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const o = stelle(g, 'ausgrabung', 420);
  o.state.fund = 3;
  g.S.ext[ID].funde = 7;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  assert.ok(ohne.S.orphans.objects.some((x) => x.type === N('ausgrabung')));
  const wieder = ohne.reload({ packs: [ID] });
  assert.strictEqual(wieder.S.ext[ID].funde, 7);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, o.id).state.fund, 3);
});

test('Ohne Geld-Pack und ohne optionale Packs: alles gratis, Bücherei läuft 10 Minuten mit Fuzz', () => {
  const g = spiel({ seed: 3 });
  const PS = g.PS;
  assert.strictEqual(PS.Wallet.enabled(g.S), false);
  assert.strictEqual(PS.Wallet.canPay(g.S, PS.Wallet.price(N('regal'))), true);
  assert.strictEqual(PS.Wallet.value(g.S, N('buch')), 0, 'Leihbücher verkauft man nicht');
  for (const [k, x] of [['regal', 300], ['dino', 330], ['globus', 400], ['kissen', 440]]) stelle(g, k, x);
  g.fuzz(600, { checkEvery: 5 });
  g.check();
});

test('Heim aus der Bücherei mit kern:heimweg: das Kind geht mit der hungrigen Mama, keins bleibt allein', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = PS.Cal.at(S, 11, 0);
  S.chars.forEach((c, i) => { c.loc = ID; c.level = 0; c.x = 150 + i * 20; c.mode = 'idle'; c.cmdT = 99; for (const n in c.needs) c.needs[n] = 80; });
  const mama = PS.Sim.findChar(S, 'mama'), kind = PS.Sim.findChar(S, 'kind');
  mama.needs.hunger = 20;
  const klein = (c) => ['baby', 'kleinkind', 'kind'].indexOf(PS.Life.stage(c)) >= 0;
  for (let t = 0; t < 40; t++) {
    g.run(1);
    const hier = S.chars.filter((c) => c.loc === ID && c.mode !== 'travel');
    assert.ok(!hier.some(klein) || hier.some((c) => !klein(c)), 'Kind allein in der Bücherei bei t=' + t);
  }
  assert.strictEqual(mama.loc, 'zuhause');
  assert.strictEqual(kind.loc, 'zuhause');
  g.check();
});

test('Im Ort Bücherei: Aufstellung beim neuen Spiel, Figuren reisen hin', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const hier = S.objects.filter((o) => o.loc === ID);
  assert.ok(hier.length >= 19, 'Aufstellung: ' + hier.length);
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.Cmd.travel(S, kind, ID, { fromUser: true }));   // allein nur auf Befehl (Kern-Regel B5)
  g.run(30);
  assert.strictEqual(kind.loc, ID);
  g.check();
});
