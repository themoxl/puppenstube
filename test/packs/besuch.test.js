// Tests für das Pack „besuch“ (Es klingelt!) gegen den echten Kern (core-v2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'besuch';

function spiel(seed, opts) {
  const g = H.game(Object.assign({ packs: [ID], seed: seed || 1 }, opts));
  const klingel = g.S.objects.find((o) => o.type === ID + ':klingel') ||
    g.PS.World.addObject(g.S, { type: ID + ':klingel', loc: 'zuhause', level: 0, x: 359 });
  return { g, PS: g.PS, S: g.S, klingel, def: g.PS.Packs.def(ID) };
}

const antippen = (g, o) => g.PS.Sim.Cmd.tapObj(g.S, o);
const j = (v) => JSON.parse(JSON.stringify(v));   // Werte aus dem vm-Kontext vergleichbar machen
const gaeste = (k) => k.PS.Packs.api(ID).gaeste(k.S);
const uhr = (k, h) => { k.S.clock = k.PS.Cal.at(k.S, h, 0); };

test('Pack registriert sich: Typen, Icons der Ring-Einträge, Klänge, Platzierung der Klingel', () => {
  const { PS } = spiel();
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  assert.ok(PS.Packs.has(ID));
  for (const a of ['begruessen', 'uebernachten', 'tschuess']) {
    const ring = PS.R.actions[ID + ':' + a].ring;
    assert.ok(PS.R.icons[ring.icon], a + ': Ring-Icon fehlt');
  }
  for (const s of ['doorbell', 'paper_rip', 'bye', 'rustle', 'unpack', 'cart', 'squeak']) assert.ok(PS.audio.has(ID + ':visit_' + s), s);
  assert.ok(PS.R.placements.some((p) => p.type === ID + ':klingel' && p.loc === 'zuhause' && p.ifFree));
  assert.ok(PS.R.types[ID + ':schlafsack'].tags.includes('bett'));
});

// Rückfall ohne Bilddaten (art: false): die alten Rechteck-Funktionen bleiben bis H3 (plan/04 §10)
test('Zeichnen ohne Bilder (Rückfall): Hand-Dinge, Partikel und Paketbote ohne Zufall, ohne NaN, im Budget', () => {
  const { g, PS, S } = spiel(1, { art: false });
  const cc = PS.Debug.countingContext();
  const messen = (fn) => { cc.reset(); const r0 = PS.U.rngCalls(); PS.Art.begin(cc, H.VIEW); fn(); return { n: cc.counts.fillRect, nan: cc.counts.nan, rng: PS.U.rngCalls() - r0 }; };
  for (const name of Object.keys(PS.R.items).filter((n) => n.startsWith(ID))) {
    const r = messen(() => PS.R.items[name].draw(100, 150, 1));
    assert.ok(r.n <= 12 && r.n > 0 && !r.nan && !r.rng, name + ': ' + JSON.stringify(r));
  }
  for (const name of Object.keys(PS.R.particles).filter((n) => n.startsWith(ID))) {
    const r = messen(() => PS.R.particles[name](PS.Art, { seed: 0.7, t: 0.2, life: 1 }, 100, 150));
    assert.ok(r.n <= 3 && !r.nan && !r.rng, name + ': ' + JSON.stringify(r));
  }
  const hook = PS.R.render.find((h) => h.id === ID + ':bote');
  for (const phase of ['kommt', 'winkt', 'geht']) {
    S.ext.besuch.bote = { phase, t: 1, x: 420, ziel: 382 };
    S.time = 12.3;
    const r = messen(() => hook.draw(PS.Art, S, H.VIEW));
    assert.ok(r.n > 20 && r.n <= 300 && !r.nan && !r.rng, phase + ': ' + JSON.stringify(r));
  }
  for (const t of Object.keys(PS.R.types).filter((n) => n.startsWith(ID))) {
    const r = g.draw(t);
    assert.ok(r.fillRect > 0 && r.fillRect <= 60 && r.drawImage === 0, t + ': ' + JSON.stringify(r));
  }
  for (const name of Object.keys(PS.R.icons).filter((n) => n.startsWith(ID))) {
    const r = messen(() => PS.Art.icon(name, 10, 10));
    assert.ok(r.n > 0, name + ': Symbol aus rows/pal');
  }
});

// HD-Sprites (plan/04 §5, §9.2): jeder Typ, Zustand und jede Animation über ein Bild aus art/besuch.json
const ZUSTAENDE = [{}, { wiggle: 0.3 }, { wiggle: 1 }, { wiggle: 1.6 }, { farbe: 1 }, { farbe: 2, wiggle: 0.5 },
  { farbe: 3 }, { auf: 1 }, { auf: 1, farbe: 1 }, { auf: 1, farbe: 2 }, { weg: 1, farbe: 3 }, { open: 1.5 }, { on: true }, { open: 1 }];
const ZEITEN = [0, 0.05, 0.1, 0.17, 0.2, 0.37, 1.1, 2.9];

test('HD: jeder Typ zeichnet in jedem Zustand genau ein Bild, ohne fehlende Frames und ohne Rechtecke', () => {
  const { g, PS, S } = spiel();
  const typen = Object.keys(PS.R.types).filter((n) => n.startsWith(ID + ':'));
  assert.strictEqual(typen.length, 7);
  const gesehen = new Set();
  for (const t of typen) {
    assert.ok(PS.R.types[t].sprite, t + ': sprite fehlt');
    assert.strictEqual(typeof PS.R.types[t].draw, 'function', t + ': draw bleibt als Rückfall bis H3');
    for (const zeit of ZEITEN) {
      S.time = zeit;
      for (const st of ZUSTAENDE) {
        const r = g.draw(t, { state: st });
        const wo = t + ' ' + JSON.stringify(st) + ' t=' + zeit;
        assert.deepStrictEqual(r.missing, [], wo + ': fehlende Frames');
        assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke statt Bild');
        assert.strictEqual(r.drawImage, 1, wo + ': ein Bild');
        assert.strictEqual(r.sprites.length, 1, wo);
        assert.ok(r.sprites[0] === t || r.sprites[0].startsWith(t + '.'), wo + ': ' + r.sprites[0]);
        assert.ok(!r.nan && !r.rngCalls, wo + ': ' + JSON.stringify(r));
        gesehen.add(r.sprites[0]);
      }
    }
    assert.deepStrictEqual(g.draw(t, { night: true }).missing, [], t + ' nachts');
  }
  // Zustände wie in den alten draw-Funktionen
  const bildVon = (t, st, zeit) => { S.time = zeit || 0; return g.draw(ID + ':' + t, { state: st }).sprites[0]; };
  assert.strictEqual(bildVon('klingel', {}), ID + ':klingel');
  assert.strictEqual(bildVon('klingel', { wiggle: 0.3 }), ID + ':klingel.klingelt');
  assert.strictEqual(bildVon('klingel', { wiggle: 0.9 }), ID + ':klingel.gedrueckt');
  for (let k = 0; k < 4; k++) {
    assert.strictEqual(bildVon('paket', { farbe: k }), ID + ':paket.v' + k);
    assert.strictEqual(bildVon('paket', { farbe: k, weg: 1 }), ID + ':paket.v' + k + '.offen');
    assert.strictEqual(bildVon('schlafsack', { farbe: k + 4 }), ID + ':schlafsack.v' + k);
  }
  assert.strictEqual(bildVon('koffer', { open: 1.5 }), ID + ':koffer.offen');
  assert.strictEqual(bildVon('ball', { wiggle: 1.6 }, 0), ID + ':ball');
  assert.strictEqual(bildVon('ball', { wiggle: 1.6 }, Math.PI / 18), ID + ':ball.hupf.3');   // |sin| = 1: 4 px hoch
  assert.strictEqual(bildVon('strauss', { wiggle: 1 }, Math.PI / 40), ID + ':strauss.wackeln.0');
  assert.strictEqual(bildVon('strauss', { wiggle: 1 }, 3 * Math.PI / 40), ID + ':strauss.wackeln.1');
  // alle Typ-Frames des Blatts werden erreicht
  const typFrames = PS.Sprites.names(ID + ':').filter((n) => !n.startsWith(ID + ':bote.'));
  assert.ok(typFrames.length >= 20);
  assert.deepStrictEqual(j(typFrames.filter((n) => !gesehen.has(n))), []);
});

test('HD: Paketbote, Partikel, Symbole und Hand-Dinge aus dem Blatt', () => {
  const { PS, S } = spiel();
  const protokoll = (fn) => {
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    const m0 = H.missingNow(PS), r0 = PS.U.rngCalls();
    PS.Art.begin(cc, H.VIEW);
    fn();
    return { cc, missing: H.missingSince(PS, m0), rng: PS.U.rngCalls() - r0 };
  };
  // Bote: Wagen + Figur = 2 Bilder, Fußpunkt auf dem Boden; „kommt“ und „winkt“ gespiegelt (Wagen rechts davon)
  const hook = PS.R.render.find((h) => h.id === ID + ':bote');
  const boden = PS.Loc.get('zuhause').floorY(0);
  for (const phase of ['kommt', 'winkt', 'geht']) {
    for (const zeit of [0, 0.2, 0.37, 12.3]) {
      S.ext.besuch.bote = { phase, t: 1, x: 420, ziel: 382 };
      S.time = zeit;
      const r = protokoll(() => hook.draw(PS.Art, S, H.VIEW));
      const wo = phase + ' t=' + zeit;
      assert.deepStrictEqual(r.missing, [], wo);
      assert.strictEqual(r.cc.counts.fillRect, 0, wo + ': keine Rechtecke');
      assert.strictEqual(r.cc.counts.drawImage, 2, wo + ': Wagen und Figur');
      assert.ok(!r.cc.counts.nan && !r.rng, wo);
      const [wagen, figur] = r.cc.log.map((l) => l.split(' '));
      assert.strictEqual(+wagen[3] + +wagen[5], boden, wo + ': Wagen steht am Boden');
      assert.strictEqual(+figur[3] + +figur[5], boden, wo + ': Füße am Boden');
      assert.strictEqual(+figur[2] + +figur[4] / 2, 420, wo + ': Figur mittig auf b.x');
      assert.strictEqual(+wagen[2], phase === 'geht' ? 420 - 27 : 420, wo + ': Wagen hinter dem Boten');
    }
  }
  S.ext.besuch.bote = { phase: 'geht', t: 1, x: 420, ziel: 382 };
  S.time = 0.2;
  assert.deepStrictEqual(j(protokoll(() => hook.draw(PS.Art, S, H.VIEW)).cc.sprites), [ID + ':bote.wagen.halb.1', ID + ':bote.lauf.1']);
  S.ext.besuch.bote = { phase: 'warten', t: 1, x: 420, ziel: 382 };
  assert.strictEqual(protokoll(() => hook.draw(PS.Art, S, H.VIEW)).cc.counts.drawImage, 0, 'wartet: unsichtbar');
  // Partikel: je ein Bild nach p.seed, Pivot = alter Rechteck-Punkt
  const erwartet = { papier: [[0.2, 'papier.0'], [0.8, 'papier.1']], kleid: [[0, 'kleid.0'], [0.99, 'kleid.5']],
    konfetti: [[0.1, 'konfetti.0'], [0.99, 'konfetti.4']] };
  for (const [art, liste] of Object.entries(erwartet)) {
    for (const [seed, frame] of liste) {
      const r = protokoll(() => PS.R.particles[ID + ':' + art](PS.Art, { seed, t: 0.2, life: 1 }, 100, 150));
      assert.deepStrictEqual(j(r.cc.sprites), ['p.' + ID + ':' + frame], art + ' ' + seed);
      assert.strictEqual(r.cc.counts.fillRect, 0);
      assert.deepStrictEqual(r.missing, []);
    }
  }
  // Symbole: icon.<name> statt rows/pal
  for (const name of Object.keys(PS.R.icons).filter((n) => n.startsWith(ID))) {
    const r = protokoll(() => PS.Art.icon(name, 10, 10));
    assert.deepStrictEqual(j(r.cc.sprites), ['icon.' + name], name);
    assert.strictEqual(r.cc.counts.fillRect, 0, name);
  }
  // Hand-Dinge: sprite = item.<name> (zeichnet erst die HD-Figur, hd/figuren), Frame mit Pivot am Handpunkt
  for (const name of Object.keys(PS.R.items).filter((n) => n.startsWith(ID))) {
    const it = PS.R.items[name];
    if (name === ID + ':blumen') assert.strictEqual(typeof it.sprite, 'function', name + ': lang oder tief gehalten');
    else assert.strictEqual(it.sprite, 'item.' + name);
    for (const fr of name === ID + ':blumen' ? ['item.' + name, 'item.' + name + '.tief'] : [it.sprite]) {
      const f = PS.Sprites.frame(fr);
      assert.ok(f && f.pivot, fr + ': Frame mit Pivot');
    }
    assert.strictEqual(typeof it.draw, 'function', name + ': draw bleibt als Rückfall');
  }
});

// QA haus-07: Das Kind sitzt mit dem Strauß vor dem Fernseher, die Blüten lagen auf Mund und Wange. Kinder (kurzer
// Rumpf) und Sitzende halten ihn tief über der Faust; hochgereckt (Freuen) und stehende Erwachsene den langen.
test('HD: Blumenstrauß in der Hand bleibt unter Mund und Wangen, bei Kindern und im Sitzen tief gehalten', () => {
  const { PS, S } = spiel();
  const zeichne = (stage, pose, emote, dir) => {
    const c = JSON.parse(JSON.stringify(S.chars[0]));
    Object.assign(c, { id: 'probe', stage, item: ID + ':blumen', dir: dir || 1, x: 100, y: 150, anim: 0.1, bounce: 0,
      carrier: null, use: null, emote: emote ? { kind: emote, t: 0.05 } : null });
    if (pose === 'idle') { c.mode = 'idle'; c.busy = null; } else { c.mode = 'busy'; c.busy = { pose, t: 1 }; }
    const cc = PS.Debug.countingContext({ log: true, sprites: true });
    PS.Art.begin(cc, H.VIEW);
    PS.Art.drawChar(S, c);
    const zeile = (re) => { const l = cc.log.find((s) => re.test(s)); return l ? l.split(' ') : null; };
    const it = zeile(/^I item\./), ge = zeile(/^I fig\.gesicht\./);
    assert.ok(it && ge, stage + ' ' + pose + ': Strauß und Gesicht gezeichnet');
    return { frame: it[1], oben: +it[3], gesichtUnten: +ge[3] + +ge[5] };
  };
  const lang = 'item.' + ID + ':blumen', tief = lang + '.tief';
  const faelle = [
    ['kleinkind', 'idle', null, tief], ['kind', 'idle', null, tief], ['kind', 'floor', null, tief],
    ['teen', 'idle', null, tief], ['erwachsen', 'idle', null, lang], ['erwachsen', 'floor', null, tief],
    ['senior', 'idle', null, lang],
  ];
  for (const [stage, pose, emote, soll] of faelle) {
    for (const dir of [1, -1]) {
      const r = zeichne(stage, pose, emote, dir);
      const wo = stage + ' ' + pose + ' dir ' + dir;
      assert.strictEqual(r.frame, soll, wo);
      assert.ok(r.oben >= r.gesichtUnten, wo + ': Blüten oben ' + r.oben + ' liegen im Gesicht (bis ' + r.gesichtUnten + ')');
    }
  }
  // Arm hoch (Freuen): der lange Strauß über dem Kopf, auch bei Kindern
  assert.strictEqual(zeichne('kind', 'idle', 'happy').frame, lang);
});

test('Klingel antippen: Ding-Dong, ein Gast kommt, höchstens alle 30 s', () => {
  const k = spiel();
  const vorher = k.S.chars.length;
  let angekommen = 0;
  k.PS.on(ID + ':angekommen', () => angekommen++);
  antippen(k.g, k.klingel);
  assert.ok(k.klingel.state.wiggle > 0, 'Klingel wackelt');
  assert.strictEqual(k.S.chars.length, vorher + 1);
  const gast = gaeste(k)[0];
  assert.ok(gast && gast.home === null && gast.ext.besuch.gast);
  assert.strictEqual(angekommen, 1);
  antippen(k.g, k.klingel);                       // gleich noch einmal: nur Ton
  assert.strictEqual(gaeste(k).length, 1);
  k.S.time += 31;
  antippen(k.g, k.klingel);
  assert.strictEqual(gaeste(k).length, 2);
  k.g.check();
});

test('Gast abends aufs Bett gezogen übernachtet; morgens Koffer antippen = wohnt hier', () => {
  const k = spiel();
  const gast = k.PS.Packs.api(ID).klingeln(k.S, { spec: { stage: 'kind', look: {} } });
  uhr(k, 20);
  k.PS.emit('charPickedUp', { S: k.S, c: gast });
  k.PS.emit('objectUseStart', { S: k.S, c: gast, o: k.PS.Sim.findObj(k.S, 'kinderbett'), slot: 0 });
  assert.ok(gast.ext.besuch.bleibt, 'bleibt über Nacht');
  assert.strictEqual(gast.home, null, 'bleibt Gast (kein Bewohner für eine Nacht, Welle B2)');
  assert.strictEqual(gast.ext.besuch.ort, 'zuhause');
  k.PS.emit('dayStart', { S: k.S, day: 1, weekday: 1, workday: true });
  const koffer = k.S.objects.find((o) => o.type === ID + ':koffer');
  assert.ok(koffer && koffer.state.gast === gast.id, 'Koffer steht da');
  let eingezogen = 0;
  k.PS.on(ID + ':eingezogen', () => eingezogen++);
  antippen(k.g, koffer);
  assert.strictEqual(eingezogen, 1);
  assert.strictEqual(gast.home, 'zuhause');
  assert.ok(!k.PS.Packs.api(ID).istGast(k.S, gast), 'kein Gast mehr');
  k.S.time += 2;
  k.def.tickSlow(k.S);
  assert.ok(!k.S.objects.includes(koffer), 'Koffer funkelt weg');
});

test('Koffer stehen lassen: Gast geht mittags winkend heim, Ablage merkt sich den Gast', () => {
  const k = spiel();
  const api = k.PS.Packs.api(ID);
  const gast = api.klingeln(k.S, { spec: { stage: 'erwachsen', look: {} } });
  assert.ok(api.bleibenLassen(k.S, gast));
  k.PS.emit('dayStart', { S: k.S, day: 1, weekday: 1, workday: true });
  uhr(k, 13);
  k.def.tickSlow(k.S);
  assert.ok(!k.S.objects.some((o) => o.type === ID + ':koffer'), 'Koffer nimmt er mit');
  k.g.run(40);                                    // zur Tür, winken, in die Ablage
  assert.ok(!k.S.chars.includes(gast), 'Gast ist gegangen');
  const rec = k.S.away.find((a) => a.rec.id === gast.id);
  assert.ok(rec && rec.reason === 'besuch-ende' && !rec.rec.ext.besuch.bleibt && rec.rec.ext.besuch.war);
});

test('Paketdienst: morgens kommt der Bote mit Bollerwagen; Paket antippen bringt Neues in die Kiste', () => {
  const k = spiel();
  const api = k.PS.Packs.api(ID);
  k.S.ext.besuch.offen = ['besuch:teddy'];                       // so, als wäre der Teddy aus einem neuen Pack
  assert.ok(api.gesperrt(k.S, 'besuch:teddy'));
  k.PS.emit('dayStart', { S: k.S, day: 1, weekday: 1, workday: true });
  assert.ok(k.S.ext.besuch.bote, 'Bote ist bestellt');
  let da = 0;
  k.PS.on(ID + ':paketDa', () => da++);
  for (let i = 0; i < 1200 && k.S.ext.besuch.bote; i++) k.def.tick(k.S, 0.1);
  assert.strictEqual(k.S.ext.besuch.bote, null, 'Bote ist wieder weg');
  assert.strictEqual(da, 1);
  const paket = k.S.objects.find((o) => o.type === ID + ':paket');
  assert.ok(paket);
  antippen(k.g, paket);
  assert.ok(paket.state.weg, 'Schnur gerissen, Paket offen');
  assert.deepStrictEqual(j(api.neu(k.S)), ['besuch:teddy']);
  assert.ok(!api.gesperrt(k.S, 'besuch:teddy'));
  assert.strictEqual(k.S.ext.besuch.zaehler.pakete, 1);
  k.S.time += 2;
  k.def.tickSlow(k.S);
  assert.ok(!k.S.objects.includes(paket), 'Pappe funkelt weg');
  // nichts Neues mehr: Überraschung (Ding fällt neben das Paket bzw. Hand-Ding für die Figur)
  const mama = k.PS.Sim.findChar(k.S, 'mama');
  k.PS.emit('itemUsed', { S: k.S, c: mama, item: ID + ':paket', t: 2, consumed: true });
  assert.strictEqual(k.S.ext.besuch.zaehler.pakete, 2);
  k.g.check();
});

test('Ring-Einträge: begrüßen (auch autonom), übernachten, tschüss', () => {
  const k = spiel();
  const api = k.PS.Packs.api(ID), A = k.PS.R.actions;
  const gast = api.klingeln(k.S, { spec: { stage: 'kind', look: {} } });
  const papa = k.PS.Sim.findChar(k.S, 'papa');
  assert.ok(A[ID + ':begruessen'].ring.when(k.S, papa, gast));
  assert.ok(!A[ID + ':tschuess'].ring.when(k.S, gast, papa), 'Familie verabschiedet man nicht');
  const plan = A[ID + ':begruessen'].plan(k.S, papa, { chars: k.S.chars });
  assert.ok(plan && plan.score > 0 && plan.target === gast.id);
  A[ID + ':begruessen'].done(k.S, papa, { gast: gast.id }, false);
  assert.ok(gast.ext.besuch.begruesst.includes('papa'));
  assert.strictEqual(A[ID + ':begruessen'].plan(k.S, papa, { chars: k.S.chars }), null, 'nur einmal begrüßen');
  assert.ok(A[ID + ':uebernachten'].run(k.S, papa, { score: 0, target: gast.id, fromUser: true }));
  assert.ok(gast.ext.besuch.bleibt);
  assert.ok(!A[ID + ':uebernachten'].ring.when(k.S, papa, gast));
  assert.ok(A[ID + ':tschuess'].run(k.S, papa, { score: 0, target: gast.id, fromUser: true }));
});

test('Gast mit dem Finger auf die Haustür ziehen = Tschüss, Familie nicht', () => {
  const k = spiel();
  const { PS, S } = k;
  const gast = PS.Packs.api(ID).klingeln(S, { spec: { stage: 'teen', look: {} } });
  k.g.run(5);
  const ziehen = (c) => { PS.Sim.Cmd.pickUp(S, c); PS.Sim.Cmd.hold(S, c, 375, 176); PS.Sim.Cmd.drop(S, c, 375, 176); };
  ziehen(gast);
  k.g.run(30);
  assert.ok(!S.chars.includes(gast), 'Gast ist gegangen');
  assert.ok(S.away.some((a) => a.rec.id === gast.id && a.reason === 'besuch-ende'));
  const tuer = { id: 'haustuer', tags: ['haustuer', 'tuer'] };
  const mama = PS.Sim.findChar(S, 'mama');
  assert.ok(!PS.emit('charDropped', { S, c: mama, onHotspot: tuer, handled: false }).handled);
});

test('Unsinnsdaten werden gesäubert; Daten bleiben klein', () => {
  const { def } = spiel();
  const s = def.save.sanitize;
  const leer = s(undefined);
  assert.deepStrictEqual(j(s(null)), j(leer));
  assert.deepStrictEqual(j(s('quatsch')), j(leer));
  const r = s({ init: 'ja', klingelAb: NaN, neu: [1, 'a', 'a', null, 'b'], offen: 'x', bekannt: [{}],
    bote: { phase: 'fliegt', x: 3 }, zaehler: { gaeste: -4, pakete: 2.7, einzuege: 'viele' }, tag: Infinity });
  assert.strictEqual(r.init, false);
  assert.strictEqual(r.klingelAb, 0);
  assert.deepStrictEqual(j(r.neu), ['a', 'b']);
  assert.deepStrictEqual(j(r.offen), []);
  assert.strictEqual(r.bote, null);
  assert.deepStrictEqual(j(r.zaehler), { gaeste: 0, pakete: 2, einzuege: 0 });
  assert.strictEqual(s({ bote: { phase: 'kommt', x: 'weit', t: 5 } }).bote.x, 0);
  assert.ok(JSON.stringify(s({ neu: new Array(500).fill('besuch:ball') })).length < 20480);
});

test('Mehrere Pakete im vollen Garten stehen nebeneinander, nie übereinander', () => {
  const k = spiel();
  const api = k.PS.Packs.api(ID);
  for (let n = 0; n < 3; n++) {
    assert.ok(api.paketBringen(k.S));
    for (let i = 0; i < 1200 && k.S.ext.besuch.bote; i++) k.def.tick(k.S, 0.1);
  }
  const xs = k.S.objects.filter((o) => o.type === ID + ':paket').map((o) => o.x).sort((a, b) => a - b);
  const w = k.PS.R.types[ID + ':paket'].w;
  assert.strictEqual(xs.length, 3);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] > w, 'Pakete überlappen: ' + xs.join(', '));
  k.g.check();
});

test('Mit Geld „aus“ und ohne optionale Packs: alles läuft, Spielstand hin und zurück', () => {
  const k = spiel(3);
  assert.strictEqual(k.PS.Wallet.enabled(k.S), false);
  assert.ok(k.PS.Wallet.canPay(k.S, k.PS.Wallet.price(ID + ':schlafsack')));
  H.game({ packs: [ID], seed: 3 }).roundtrip();     // Pack stört den Spielstand nicht
  k.PS.Packs.api(ID).klingeln(k.S, {});
  k.PS.Packs.api(ID).paketBringen(k.S);
  k.g.run(120);
  k.g.check();
  k.g.roundtrip();
});

test('Klingel über Cmd.tapObj, Begrüßen über rank, ohne Pack laden und wieder mit', () => {
  const k = spiel();
  k.PS.Sim.Cmd.tapObj(k.S, k.klingel);
  const gast = gaeste(k)[0];
  assert.ok(gast);
  const mama = k.PS.Sim.findChar(k.S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(k.g.rank(mama).some((p) => p.id === ID + ':begruessen'));
  k.S.ext.besuch.zaehler.pakete = 7;
  const ohne = k.g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.besuch.zaehler.pakete, 7);
});
