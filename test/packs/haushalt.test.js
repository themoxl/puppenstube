// Tests für das Pack „Blitzeblank“ (haushalt), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'haushalt', T = (n) => ID + ':' + n;

function spiel(opts) { return H.game(Object.assign({ packs: [ID], seed: 1 }, opts)); }
function neu(g, n, level, x) {
  const o = g.PS.World.addObject(g.S, { type: T(n), loc: 'zuhause', level, x });
  assert.ok(o, n);
  return o;
}
const tippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
const def = (g) => g.PS.Packs.def(ID);
const api = (g) => def(g).api;
const daten = (g) => g.S.ext[ID];
const fehler = (g) => Array.from(g.PS.Packs.errors(), (e) => e.id + ': ' + e.msg);

test('Pack aktiviert ohne Fehler: Typen, Töne, Posen, Partikel, Symbole', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  assert.deepStrictEqual(fehler(g), []);
  const R = g.PS.R;
  for (const n of ['waschmaschine', 'waeschekorb', 'waescheleine', 'dusche', 'staubsauger', 'spuele', 'muelltonnen', 'schwamm', 'zahnbecher']) {
    const t = R.types[T(n)];
    assert.ok(t, n);
    assert.strictEqual(typeof t.tap, 'function', n + ': tap');
    if (t.use) assert.ok(R.poses[t.use.pose], n + ': Pose ' + t.use.pose);
  }
  for (const s of ['wash_spin', 'wash_rumble', 'vacuum_hum', 'sponge_squeak', 'shower_on', 'brush_teeth', 'bin_lid', 'laundry_flap', 'bin_gulp']) {
    assert.ok(g.PS.audio.has(T(s)), s);
  }
  for (const p of ['socke', 'tropfen', 'schaum', 'waesche']) assert.ok(R.particles[T(p)], p);
  assert.ok(R.icons[R.actions[T('zaehne')].ring.icon]);
  assert.ok(R.items[T('schwamm')]);
});

// Volle Zustände je Typ (Zeichenbudget) und das Raster für die HD-Abdeckung
const VOLL = {
  waschmaschine: [{ lauf: 6, ladung: 2 }, { lauf: 1 }, { sauber: 3 }],
  waeschekorb: [{ teile: 3 }, { sauber: 2 }],
  waescheleine: [{ stuecke: 4, nass: 1, flatterBis: 99 }],
  dusche: [{ on: true }],
  staubsauger: [{ brummBis: 99 }],
  spuele: [{ teller: 4, open: 1 }],
  muelltonnen: [{ open: 1, deckel: 2 }],
  schwamm: [{ wiggle: 1 }],
};
const TYPEN = ['waschmaschine', 'waeschekorb', 'waescheleine', 'dusche', 'staubsauger', 'spuele', 'muelltonnen', 'schwamm', 'zahnbecher'];
const RASTER = {
  waschmaschine: [{}, { ladung: 2 }, { sauber: 2 }, { lauf: 6 }, { lauf: 2 }, { drehBis: 99 }, { lauf: NaN, sauber: 'x' }],
  waeschekorb: [{}, { teile: 1 }, { teile: 2 }, { teile: 3 }, { teile: 9 }, { sauber: 2 }, { teile: -1 }],
  waescheleine: [{}, { stuecke: 7, nass: NaN }].concat(...[1, 2, 3, 4].map((n) => [{ stuecke: n }, { stuecke: n, flatterBis: 99 },
    { stuecke: n, nass: 1 }, { stuecke: n, nass: 1, flatterBis: 99 }])),
  dusche: [{}, { on: true }],
  staubsauger: [{}, { brummBis: 99 }],
  spuele: [0, 1, 2, 3, 4, 9, NaN].map((teller) => ({ teller })).concat([0, 1, 2, 3, 4].map((teller) => ({ teller, open: 1 }))),
  muelltonnen: [{}, { open: 1, deckel: 0 }, { open: 1, deckel: 1 }, { open: 1, deckel: 2 }, { open: 1, deckel: 7 }, { deckel: 1 }],
  schwamm: [{}, { wiggle: 1 }],
  zahnbecher: [{}],
};
const zustand = (g, n, st) => Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, g.PS.R.types[T(n)].state, st);

test('Zeichnen: volle Zustände als ein Bild (HD), ohne Zufall und NaN, auch nachts', () => {
  const g = spiel();
  for (const n of Object.keys(VOLL)) {
    for (const st of VOLL[n]) {
      for (const night of [false, true]) {
        const r = g.draw(T(n), { state: zustand(g, n, st), night });
        assert.strictEqual(r.drawImage, 1, n + ': ' + r.drawImage + ' Bilder');
        assert.strictEqual(r.fillRect, 0, n + ': ' + r.fillRect + ' Rechtecke');
        assert.deepStrictEqual(r.missing, [], n);
        assert.strictEqual(r.rngCalls, 0, n);
        assert.strictEqual(r.nan, 0, n);
      }
    }
  }
});

test('Zeichnen ohne Bilder (Mischbetrieb): alte draw im empfohlenen Budget, ohne Zufall und NaN', () => {
  const g = spiel({ art: false });
  for (const n of Object.keys(VOLL)) {
    for (const st of VOLL[n]) {
      for (const night of [false, true]) {
        const r = g.draw(T(n), { state: zustand(g, n, st), night });
        assert.ok(r.fillRect > 0 && r.fillRect <= 60, n + ': ' + r.fillRect + ' Rechtecke');
        assert.strictEqual(r.drawImage, 0, n);
        assert.deepStrictEqual(r.missing, [], n);
        assert.strictEqual(r.rngCalls, 0, n);
        assert.strictEqual(r.nan, 0, n);
      }
    }
  }
});

test('HD: jeder Typ zeichnet über sprite ein Bild ohne fehlende Frames; jedes Typ-Bild des Blatts wird erreicht', () => {
  const g = spiel(), PS = g.PS;
  const blatt = H.artSheets({ packs: [ID] }).filter((s) => s.pack === ID);
  assert.ok(blatt.length >= 1, 'Blatt haushalt.json');
  const frames = new Set();
  for (const s of blatt) for (const n of Object.keys(s.json.frames)) if (n.startsWith(ID + ':')) frames.add(n);
  const erreicht = new Set();
  for (const n of TYPEN) {
    const t = PS.R.types[T(n)];
    assert.ok(t.sprite, n + ': sprite');
    assert.strictEqual(typeof t.draw, 'function', n + ': draw bleibt Rückfall bis H3');
    for (const st of RASTER[n]) {
      for (const night of [false, true]) {
        // Zeichnen im groben Zeitraster: genau ein Bild des eigenen Typs, keine Rechtecke, nichts fehlt
        for (const time of [0, 0.37, 1.1, 2.9]) {
          g.S.time = time;
          const r = g.draw(T(n), { state: zustand(g, n, st), night });
          const was = n + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + time;
          assert.deepStrictEqual(r.missing, [], was);
          assert.strictEqual(r.drawImage, 1, was + ': ' + r.drawImage + ' Bilder');
          assert.strictEqual(r.fillRect, 0, was + ': ' + r.fillRect + ' Rechtecke');
          assert.ok(r.sprites.every((s) => s === T(n) || s.startsWith(T(n) + '.')), was + ': ' + r.sprites);
          assert.strictEqual(r.rngCalls, 0, was);
        }
        // Namen im feinen Zeitraster (alle Animationsbilder, Blinzeln)
        for (let k = 0; k <= 140; k++) {
          const o = { id: 'p', type: T(n), loc: 'zuhause', level: 0, x: 100, ext: {}, state: zustand(g, n, st) };
          const name = typeof t.sprite === 'function' ? t.sprite(o, Object.assign({}, g.S, { time: k * 0.05 }), night) : t.sprite;
          assert.ok(PS.Sprites.has(name), n + ': ' + name + ' fehlt');
          erreicht.add(name);
        }
      }
    }
  }
  g.S.time = 0;
  assert.deepStrictEqual([...frames].filter((f) => !erreicht.has(f)), [], 'ungenutzte Typ-Bilder');
});

test('HD: Hand-Ding, Posen-Zusätze, Schaumbart, Partikel, Flecken und Symbole als Bild; ohne Bild die alten Rechtecke', () => {
  const zeichne = (g, f) => {
    const cc = g.PS.Debug.countingContext({ sprites: true });
    g.PS.Art.begin(cc, H.VIEW);
    f(g.PS, g.S);
    return { bilder: Array.from(cc.sprites || []), drawImage: cc.counts.drawImage || 0, fillRect: cc.counts.fillRect };
  };
  const faelle = [
    ['item.haushalt:schwamm', (P) => P.R.items[T('schwamm')].draw(50, 60, 1)],
    ['item.haushalt:schwamm', (P) => P.R.items[T('schwamm')].draw(50, 60, -1)],
    ['pose.haushalt:wischen.over', (P, S) => P.R.poses[T('wischen')].overlay(S, {}, { handR: { x: 50, y: 60 } })],
    ['pose.haushalt:zaehneputzen.over.0', (P, S) => { S.time = 0.1; P.R.poses[T('zaehneputzen')].overlay(S, {}, { handR: { x: 50, y: 60 } }); }],
    ['pose.haushalt:zaehneputzen.over.1', (P, S) => { S.time = 0.3; P.R.poses[T('zaehneputzen')].overlay(S, {}, { handR: { x: 50, y: 60 } }); }],
    ['p.haushalt:socke.3', (P) => P.R.particles[T('socke')](P.Art, { seed: 0.55, x: 10.3, y: 20.6 }, 10, 21)],
    ['p.haushalt:waesche.3', (P) => P.R.particles[T('waesche')](P.Art, { seed: 0.9, x: 10, y: 20 }, 10, 20)],
    ['p.haushalt:tropfen', (P) => P.R.particles[T('tropfen')](P.Art, { seed: 0, x: 10, y: 20 }, 10, 20)],
    ['p.haushalt:schaum', (P) => P.R.particles[T('schaum')](P.Art, { seed: 0, x: 10, y: 20 }, 10, 20)],
    ['icon.haushalt:zahnbuerste', (P) => P.Art.icon(T('zahnbuerste'), 5, 5)],
    ['icon.haushalt:schwamm', (P) => P.Art.icon(T('schwamm'), 5, 5)],
  ];
  for (const [hw, k] of [[8, 'k8'], [9, 'k9'], [10, 'k10']]) {
    faelle.push(['fig.bart.' + k + '.haushalt:schaumbart', (P, S) => {
      const l = P.R.charLayers.find((x) => x.id === T('schaumbart'));
      l.draw(S, {}, { x: 50, headTop: 30, hh: hw - 1, hw, dir: 1 });
    }]);
  }
  const mit = spiel(), ohne = spiel({ art: false });
  assert.strictEqual(mit.PS.R.items[T('schwamm')].sprite, 'item.haushalt:schwamm', 'items.sprite für hd/figuren');
  for (const [name, f] of faelle) {
    const r = zeichne(mit, f);
    // Gespiegelte Seiten kennt der Zähl-Kontext (noch) nicht mit Namen ('<seite>~flip@x,y', Kern-Wunsch): nur zählen
    const gespiegelt = r.bilder.length === 1 && r.bilder[0].includes('~flip@');
    assert.deepStrictEqual([gespiegelt ? [name] : r.bilder, r.drawImage, r.fillRect], [[name], 1, 0], name);
    const r0 = zeichne(ohne, f);
    assert.ok(r0.fillRect > 0 && r0.drawImage === 0, name + ' ohne Bild: ' + r0.fillRect + ' Rechtecke');
  }
  // Flecken (Render-Hook): Krümel und Pfote als Bild unten links auf dem Boden
  for (const g of [mit, ohne]) {
    api(g).fleckHinzu(g.S, 'zuhause', 0, 100, 0);
    api(g).fleckHinzu(g.S, 'zuhause', 0, 120, 1);
  }
  const hook = (P, S) => P.R.render.find((h) => h.id === T('flecken')).draw(P.Art, S, { loc: 'zuhause' });
  const r = zeichne(mit, hook);
  assert.deepStrictEqual([r.bilder.sort(), r.drawImage, r.fillRect], [['p.haushalt:kruemel', 'p.haushalt:pfote'], 2, 0]);
  const r0 = zeichne(ohne, hook);
  assert.ok(r0.fillRect > 0 && r0.drawImage === 0);
  assert.deepStrictEqual(H.missingSince(mit.PS, {}), [], 'nichts fehlt');
});

test('HD: Schaumbart einer Figur erscheint im ganzen Bild als Frame', () => {
  const g = spiel();
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.ext[ID] = Object.assign(mama.ext[ID] || {}, { schaum: 5 });
  const r = g.draw('state', { log: true, view: { loc: mama.loc || 'zuhause' } });
  assert.ok(r.log.some((l) => l.startsWith('I fig.bart.k10.haushalt:schaumbart ')), 'Schaumbart im Protokoll');
});

// Lage eines Bilds im Zeichenprotokoll (logische px): erste Zeile 'I <name> x y w h …'
function lage(log, name) {
  const l = log.find((s) => s.startsWith('I ' + name + ' '));
  if (!l) return null;
  const p = l.split(' ');
  return { x: +p[2], y: +p[3], w: +p[4], h: +p[5] };
}

test('HD: Schaumbart über charLayers.sprite, Pivot Kopfmitte oben wie die Kern-Köpfe, Schaum auf Mundhöhe', () => {
  const g = spiel(), P = g.PS, S = g.S;
  const l = P.R.charLayers.find((x) => x.id === T('schaumbart'));
  assert.strictEqual(typeof l.sprite, 'function', 'Kern setzt den Schaumbart (plan/04 §6.2)');
  const c = P.Sim.findChar(S, 'mama');
  let n = 0;
  for (const st of Object.keys(P.R.stages)) {
    const m = P.R.stages[st], k = 'k' + m.hw, name = 'fig.bart.' + k + '.haushalt:schaumbart', fr = P.Sprites.frame(name);
    assert.strictEqual(l.sprite(c, S, { hw: m.hw }), name);
    for (const dir of [1, -1]) {
      c.stage = st; c.pose = 'idle'; c.item = null; c.anim = 0.3; c.dir = dir;
      c.ext[ID] = Object.assign(c.ext[ID] || {}, { schaum: 5 });
      const cc = P.Debug.countingContext({ log: true });
      P.Art.begin(cc, H.VIEW);
      P.Art.drawChar(S, c);
      const kopf = lage(cc.log, 'fig.kopf.' + k), b = lage(cc.log, name), kf = P.Sprites.frame('fig.kopf.' + k);
      const what = st + ' / ' + dir;
      assert.ok(kopf && b, what + ': Kopf und Schaumbart gezeichnet');
      const mitte = kopf.x + kf.px / 2, oben = kopf.y + kf.py / 2;
      // Pivot (7, …) bzw. gespiegelt (sw − 7): der Schaum (mittig um x = 7 im Bild) liegt mittig auf dem Kopf
      assert.strictEqual(b.x + (dir < 0 ? fr.sw - fr.px : fr.px) / 2, mitte, what + ': Pivot Kopfmitte');
      assert.strictEqual(b.x + 3.5 + (dir < 0 ? 1 : 0), mitte, what + ': Schaum mittig');
      assert.strictEqual(b.y + fr.py / 2, oben, what + ': Pivot Kopfoberkante');
      assert.strictEqual(b.y, oben + m.hh - 3 - 0.5, what + ': Schaum auf Mundhöhe wie bisher');
      n++;
    }
  }
  assert.ok(n >= 12);
  // Rückfall ohne Figuren-Bilder (draw): dasselbe Bild an derselben Stelle
  for (const hw of [8, 9, 10]) {
    const F = { x: 50, headTop: 30, hh: hw - 1, hw, dir: 1 }, name = 'fig.bart.k' + hw + '.haushalt:schaumbart';
    const fr = P.Sprites.frame(name);
    const cc = P.Debug.countingContext({ log: true });
    P.Art.begin(cc, H.VIEW);
    l.draw(S, c, F);
    const b = lage(cc.log, name);
    assert.ok(b, hw + ': ' + cc.log.join(' | '));
    assert.strictEqual(b.x + fr.px / 2, 50 - Math.floor(hw / 2) + hw / 2, hw + ': Kopfmitte');
    assert.strictEqual(b.y + fr.py / 2, 30, hw + ': Kopfoberkante');
  }
});

test('Antippen: jedes Ding reagiert sofort, Durchwechseln bei den Tonnen', () => {
  const g = spiel(), S = g.S;
  const teilchen = () => S.particles.length;
  const m = neu(g, 'waschmaschine', 0, 140);
  tippen(g, m);
  assert.ok(m.state.drehBis > S.time, 'Trommel dreht');
  let n = teilchen();
  tippen(g, neu(g, 'waeschekorb', 0, 100));
  assert.ok(teilchen() > n, 'Socke hüpft');
  const l = neu(g, 'waescheleine', 0, 400);
  tippen(g, l);
  assert.ok(l.state.flatterBis > S.time, 'Leine flattert');
  const d = neu(g, 'dusche', 1, 150);
  tippen(g, d);
  assert.strictEqual(d.state.on, true, 'Wasser an');
  tippen(g, d);
  assert.strictEqual(d.state.on, false, 'Wasser aus');
  const sg = neu(g, 'staubsauger', 0, 300);
  tippen(g, sg);
  assert.ok(sg.state.brummBis > S.time, 'Sauger brummt');
  const sp = neu(g, 'spuele', 0, 60);
  tippen(g, sp);
  assert.ok(sp.state.open > 0);
  assert.strictEqual(sp.state.teller, 1, 'ein Teller blitzeblank');
  const tn = neu(g, 'muelltonnen', 0, 420);
  const deckel = [];
  for (let i = 0; i < 3; i++) { tippen(g, tn); deckel.push(tn.state.deckel); }
  assert.deepStrictEqual(deckel, [1, 2, 0]);
  assert.ok(tn.state.open > 0);
  for (const k of ['schwamm', 'zahnbecher']) {
    const o = neu(g, k, k === 'zahnbecher' ? 1 : 0, k === 'zahnbecher' ? 345 : 210);
    n = teilchen();
    tippen(g, o);
    assert.ok(o.state.wiggle > 0 && teilchen() > n, k);
  }
});

test('Wäsche: Umziehen → Korb → Maschine → Leine → trocken → in den Schrank', () => {
  const g = spiel(), S = g.S, P = g.PS;
  const korb = neu(g, 'waeschekorb', 0, 100), m = neu(g, 'waschmaschine', 0, 140), leine = neu(g, 'waescheleine', 0, 200);
  assert.ok(api(g).waescheInKorb(S, korb, 3));
  assert.strictEqual(korb.state.teile, 3);
  korb.x = m.x + 1;                                 // Korb auf die Maschine ziehen
  P.emit('objectMoved', { S, o: korb });
  assert.ok(m.state.lauf > 0, 'Maschine läuft');
  assert.strictEqual(m.state.ladung, 3);
  assert.strictEqual(korb.state.teile, 0);
  assert.ok(korb.x >= m.x + 16 || korb.x + 14 <= m.x, 'Korb steht wieder daneben');
  const t = P.R.types[m.type];
  for (let i = 0; i < 130; i++) t.tick(S, m, 0.1);  // Waschgang mit Schleudern
  assert.ok(m.state.sauber > 0 && !(m.state.lauf > 0), 'Wäsche ist sauber');
  tippen(g, m);                                     // saubere Wäsche auf die Leine
  assert.ok(leine.state.stuecke > 0 && leine.state.nass === 1);
  for (let i = 0; i < 45; i++) def(g).tickSlow(S);  // trocknet
  assert.strictEqual(leine.state.nass, 0);
  tippen(g, leine);                                 // fliegt in den Schrank
  assert.strictEqual(leine.state.stuecke, 0);
  assert.ok(daten(g).waschgaenge >= 1);
});

test('Duschen über Cmd.use: Sauberkeit steigt (Kind)', () => {
  const g = spiel();
  const d = neu(g, 'dusche', 1, 150);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  kind.needs.hygiene = 30;
  assert.ok(g.PS.Sim.Cmd.use(g.S, kind, d));
  g.run(30);
  assert.ok(kind.needs.hygiene > 50, 'hygiene ' + kind.needs.hygiene);
  g.check();
});

test('Flecken: höchstens 6 je Zimmer, Schwamm und Sauger putzen, nach einem Tag weg', () => {
  const g = spiel(), S = g.S, a = api(g);
  for (let i = 0; i < 10; i++) a.fleckHinzu(S, 'zuhause', 0, 205 + i * 8, i % 2);
  assert.strictEqual(a.flecken(S, 'zuhause'), 6, 'höchstens 6 im Wohnzimmer');
  assert.strictEqual(a.fleckHinzu(S, 'zuhause', 0, 450, 0), false, 'im Garten keine Flecken');
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.level = 0; mama.x = 214;
  g.PS.emit('itemUsed', { S, c: mama, item: T('schwamm'), t: 3, consumed: false });
  const nachSchwamm = a.flecken(S, 'zuhause');
  assert.ok(nachSchwamm < 6, 'Schwamm wischt');
  const sg = neu(g, 'staubsauger', 0, 202);
  tippen(g, sg);
  assert.ok(a.flecken(S, 'zuhause') < nachSchwamm, 'Sauger saugt');
  assert.ok(daten(g).geputzt >= 2);
  a.fleckHinzu(S, 'zuhause', 0, 60, 0);
  for (const f of daten(g).flecken) f.bis = -1;     // ein Tag ist um
  def(g).tickSlow(S);
  assert.strictEqual(a.flecken(S, 'zuhause'), 0);
});

test('Autonomie (plan): putzen, abwaschen, Wäsche, Zähneputzen; nachts nichts', () => {
  const g = spiel(), S = g.S, A = g.PS.R.actions;
  const mama = g.PS.Sim.findChar(S, 'mama');
  const tag = { dl: 1, phase: 'tag' };
  assert.strictEqual(A[T('putzen')].plan(S, mama, tag), null, 'ohne Flecken kein Putzen');
  api(g).fleckHinzu(S, 'zuhause', 0, 100, 0);
  const p = A[T('putzen')].plan(S, mama, tag);
  assert.ok(p && p.score > 0 && p.target.x === 100);
  assert.strictEqual(A[T('putzen')].plan(S, mama, { dl: 0.1, phase: 'nacht' }), null);
  const sp = neu(g, 'spuele', 0, 60);
  sp.state.teller = 3;
  assert.strictEqual(A[T('abwasch')].plan(S, mama, tag).target, sp.id);
  A[T('abwasch')].done(S, mama, { obj: sp.id }, false);
  assert.strictEqual(sp.state.teller, 0);
  const korb = neu(g, 'waeschekorb', 0, 100), m = neu(g, 'waschmaschine', 0, 140);
  korb.state.teile = 2;
  const w = A[T('waesche')].plan(S, mama, tag);
  assert.deepStrictEqual([w.target.schritt, w.target.obj], ['laden', m.id]);
  A[T('waesche')].done(S, mama, { schritt: 'laden', obj: m.id, korb: korb.id }, false);
  assert.ok(m.state.lauf > 0);
  neu(g, 'zahnbecher', 0, 120);
  const z = A[T('zaehne')];
  assert.ok(z.plan(S, mama, { dl: 1, phase: 'morgen' }).score > 0);
  assert.strictEqual(z.plan(S, mama, tag), null, 'tagsüber nicht');
  let gesehen = 0;
  g.PS.on(T('zaehne'), () => { gesehen++; });
  S.clock = 0.02;                                   // morgens
  z.done(S, mama, { obj: null }, false);
  assert.strictEqual(gesehen, 1, 'Ereignis haushalt:zaehne');
  assert.ok(mama.ext[ID].schaum > 0, 'Schaumbart');
  assert.strictEqual(z.plan(S, mama, { dl: 1, phase: 'morgen' }), null, 'einmal je Morgen');
});

test('Autonomie: rank kennt haushalt:putzen bei Flecken', () => {
  const g = spiel();
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  g.S.clock = 0.3;
  api(g).fleckHinzu(g.S, 'zuhause', 0, 100, 0);
  api(g).fleckHinzu(g.S, 'zuhause', 0, 110, 1);
  assert.ok(g.rank(mama).some((p) => p.id === T('putzen')));
});

test('Unsinnsdaten werden gesäubert, sanitize ist Initialisierer', () => {
  const g = spiel(), san = def(g).save.sanitize;
  const leer = '{"flecken":[],"waschgaenge":0,"geputzt":0,"zaehne":0,"regen":false}';
  assert.strictEqual(JSON.stringify(san(undefined)), leer);
  assert.strictEqual(JSON.stringify(san(null)), leer);
  assert.strictEqual(JSON.stringify(san([1, 2])), leer);
  const d = san({ flecken: [null, 7, { loc: 'zuhause', l: 'x', x: 1, bis: 3 }, { loc: 'zuhause', l: 0, x: 1e9, k: 'ja', bis: 5 }],
    waschgaenge: 'viel', geputzt: -4, zaehne: 2.7, regen: 'ja' });
  assert.strictEqual(JSON.stringify(d), '{"flecken":[{"loc":"zuhause","l":0,"x":4000,"k":1,"bis":5}],"waschgaenge":0,"geputzt":0,"zaehne":2,"regen":false}');
  const viele = [];
  for (let i = 0; i < 99; i++) viele.push({ loc: 'zuhause', l: 0, x: i, bis: 1 });
  assert.strictEqual(san({ flecken: viele }).flecken.length, 40);
});

test('Spielstand: hin und zurück, ohne Pack, wieder mit Pack', () => {
  const g = spiel();
  const m = neu(g, 'waschmaschine', 0, 140);
  m.state.sauber = 2;
  api(g).fleckHinzu(g.S, 'zuhause', 0, 100, 1);
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload({ packs: [ID] });
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, m.id).state.sauber, 2);
  assert.strictEqual(wieder.S.ext[ID].flecken.length, 1);
});

test('Geld aus, ohne optionale Packs: Münzfund bleibt neutral; Tiere und Figuren landen neben der Maschine', () => {
  const g = spiel(), S = g.S, P = g.PS;
  assert.strictEqual(P.Wallet.enabled(S), false);
  const sg = neu(g, 'staubsauger', 0, 250);
  for (let i = 0; i < 30; i++) { api(g).fleckHinzu(S, 'zuhause', 0, 254, 0); tippen(g, sg); }
  assert.strictEqual(P.Wallet.balance(S), 0);
  assert.deepStrictEqual(fehler(g), []);
  const m = neu(g, 'waschmaschine', 0, 140), w = P.R.types[m.type].w;
  for (const s of P.R.types[m.type].use.slots) assert.ok(s < 0 || s > w, 'Platz neben der Maschine');
  const pet = { id: 'probe', x: m.x + 6, level: 0 };
  P.emit('petDropped', { S, pet, onObject: m, handled: false });
  assert.ok(pet.x < m.x || pet.x > m.x + w, 'Tier landet daneben');
});

test('Mülltonnen schlucken ein Hand-Ding fröhlich, abgelegte Ding-Objekte auch', () => {
  const g = spiel();
  const tn = neu(g, 'muelltonnen', 0, 420);
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  assert.ok(g.PS.Sim.give(g.S, kind, T('schwamm')));
  assert.strictEqual(g.PS.R.types[tn.type].receive(g.S, tn, kind), true);
  assert.strictEqual(kind.item, null);
  assert.ok(tn.state.open > 0);
  const sw = neu(g, 'schwamm', 0, 426);           // auf die Tonnen gelegt: weg beim nächsten tickSlow
  g.PS.Packs.def(ID).tickSlow(g.S);
  assert.ok(!g.PS.Sim.findObj(g.S, sw.id), 'geschluckt');
});

// Der Becher (Wand über der Toilette) steht erst, wenn ifFree Wandsachen nur gegen Wandsachen prüft (core/pflege)
test('Belegungsplan: Korb im OG-Treppenhaus, Sauger und Schwamm nur über die Kiste, putzen-Tag', () => {
  const g = spiel(), S = g.S;
  const ids = S.objects.map((o) => o.id);
  assert.ok(ids.indexOf(T('korb')) >= 0, ids.join());
  assert.ok(ids.indexOf(T('sauger')) < 0 && ids.indexOf(T('schwamm')) < 0);
  for (const n of ['staubsauger', 'schwamm']) assert.ok(g.PS.World.hasTag(T(n), 'putzen'), n);
  const pl = {};
  for (const p of g.PS.R.placements) if (p.pack === ID) pl[p.id] = p.x;
  assert.deepStrictEqual([pl[T('maschine')], pl[T('kellerkorb')], pl[T('leine')]], [60, 80, 145]);
});
