// Tests für das Pack „Pfoten & Flossen“ (haustiere). Schlank: Registrierung, Zeichnen der Tiere, Benutzen,
// Antippen, Zusammenbringen, Apportieren, Hase, Aktionen, Säubern, Spielstand, ohne optionale Packs.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'haustiere', HUND = ID + ':hund', HASE = ID + ':hase';
const VIEW = { camX: 0, viewW: 504, H: 216, extra: 0 };

function spiel(seed) { return H.game({ packs: [ID], seed: seed || 1 }); }
function stelle(g, type, x, level) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level: level || 0, x });
  assert.ok(o, type + ' bei ' + x);
  return o;
}
function tier(g, species, x, extra) {
  const p = g.PS.Pets.spawn(g.S, species, { loc: 'zuhause', level: 0, x });
  assert.ok(p, species);
  return Object.assign(p, extra || {});
}
const rect = (g, o) => { const r = g.PS.Loc.of(o).objRect(o); return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 }; };
const def = (g) => g.PS.Packs.def(ID);
const decide = (g, p) => g.PS.R.species[p.species].decide(g.S, p, {});
// vm-Kontext hat eigene Prototypen: über JSON vergleichen
const same = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m);
const zaehler = (S, k) => (S.ext && S.ext.haustiere ? S.ext.haustiere[k] : 0);

test('Pack registriert sich: Typen, Tierarten, Aktionen mit Rad-Symbolen, Klänge', () => {
  const g = spiel();
  assert.ok(g.PS.Packs.has(ID));
  same(g.PS.Packs.errors(), []);
  // Belegungsplan: kein fester Platz im Zuhause, alles kommt über die Kiste
  assert.ok(!g.S.objects.some((o) => o.type.indexOf(ID + ':') === 0), 'keine Startaufstellung');
  for (const t of ['hundekorb', 'napf', 'hundehuette', 'kratzbaum', 'hasenstall', 'aquarium', 'hundewanne', 'ball', 'wollknaeuel']) {
    assert.ok(g.PS.R.types[ID + ':' + t], t);
  }
  assert.ok(g.PS.R.species[HUND] && g.PS.R.species[HASE]);
  for (const a of ['napf_fuellen', 'gassi', 'leckerli', 'ballwerfen']) {
    const act = g.PS.R.actions[ID + ':' + a];
    assert.ok(act, a);
    if (act.ring) assert.ok(g.PS.R.icons[act.ring.icon], a + ': ring.icon');
  }
  for (const s of ['dog_wuff', 'dog_shake', 'pet_squeak_toy', 'bunny_munch', 'fish_bubble']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
});

test('Hund und Hase zeichnen: alle Modi, Kunststücke, beide Richtungen, Bilder ohne Lücke, ohne Zufall und NaN', () => {
  const g = spiel(), PS = g.PS;
  const proben = [];
  for (const mode of ['sit', 'walk', 'sleep', 'held', 'fall', 'carried']) for (const dir of [1, -1]) {
    proben.push({ species: HUND, x: 100, y: 190, dir, mode, anim: 1.3, look: { color: '#4a3d3d', muster: 2 }, ext: { haustiere: { satt: 20 } } });
    proben.push({ species: HASE, x: 100, y: 190, dir, mode, anim: 0.35, look: {}, ext: {}, _ht: { ohrenBis: 99, mampfBis: 99 } });
  }
  for (let tr = 0; tr < 4; tr++) proben.push({ species: HUND, x: 100, y: 190, dir: -1, mode: 'sit', anim: 1, look: {}, ext: {}, _ht: { trick: tr, trickBis: 99, schuettelBis: 99 } });
  proben.push({ species: HUND, x: 100, y: 190, dir: 1, mode: 'sit', anim: 1, look: {}, ext: {}, _ht: { trick: -1, essenBis: 99, freudeBis: 99 } });
  for (const pet of proben) {
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, VIEW);
    const m0 = H.missingNow(PS);
    PS.R.species[pet.species].draw(g.S, pet);
    // HD (plan/04 §9.2): Körper als Bild (umgefärbt), dazu Muster-Auflage und Wunschblase; keine Rechtecke mehr
    const was = pet.species + ' ' + pet.mode + ' ' + pet.dir;
    assert.ok(cc.counts.drawImage >= 1 && cc.counts.drawImage <= 3, was + ': ' + cc.counts.drawImage + ' Bilder');
    assert.strictEqual(cc.counts.fillRect, 0, was + ': Rechtecke');
    same(H.missingSince(PS, m0), [], was + ': fehlende Frames');
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(PS.U.rngCalls() - r0, 0);
  }
});

// HD-Einbau (plan/04 §10 H2 Teil 2): jeder Typ über sprite, Zustände und Animationen, Tiere, Rückfall
const ZUSTAENDE = {
  hundekorb: [[{}, 'hundekorb']],
  napf: [[{ futter: 0 }, 'napf.leer'], [{ futter: 0.3 }, 'napf.halb'], [{ futter: 1 }, 'napf.voll']],
  hundehuette: [[{}, 'hundehuette'], [{ open: 1 }, 'hundehuette']],
  kratzbaum: [[{}, 'kratzbaum'], [{ wiggle: 1 }, 'kratzbaum.wackeln.']],
  hasenstall: [[{}, 'hasenstall'], [{ open: 1 }, 'hasenstall.offen'], [{ moehre: 1 }, 'hasenstall.moehre'], [{ open: 1, moehre: 1 }, 'hasenstall.offen.moehre']],
  aquarium: [[{ fische: 4, futter: 1 }, 'aquarium.tag.']],
  hundewanne: [[{}, 'hundewanne'], [{ schaum: 1 }, 'hundewanne.schaum.']],
  ball: [[{}, 'ball']],
  wollknaeuel: [[{}, 'wollknaeuel']],
};

test('HD: jeder Typ zeichnet über sprite, Tag und Nacht, ohne fehlende Frames, ≤ 12 Zeichenaufrufe', () => {
  const g = spiel(), PS = g.PS;
  const typen = Object.keys(PS.TYPES).filter((t) => t.indexOf(ID + ':') === 0).sort();
  same(typen.map((t) => t.slice(ID.length + 1)).sort(), Object.keys(ZUSTAENDE).sort(), 'alle Typen geprüft');
  for (const t of typen) {
    assert.ok(PS.TYPES[t].sprite, t + ': sprite');
    for (const [st, frame] of ZUSTAENDE[t.slice(ID.length + 1)]) {
      for (const night of [false, true]) {
        const r = g.draw(t, { state: st, night });
        const was = t + ' ' + JSON.stringify(st) + (night ? ' nachts' : '');
        same(r.missing, [], was + ': fehlende Frames');
        assert.ok(r.drawImage >= 1, was + ': kein Bild');
        assert.ok(r.fillRect + r.drawImage <= 12, was + ': ' + (r.fillRect + r.drawImage) + ' Zeichenaufrufe');
        assert.strictEqual(r.nan, 0, was + ': NaN');
        assert.strictEqual(r.rngCalls, 0, was + ': Zufall');
        const want = ID + ':' + (frame === 'aquarium.tag.' && night ? 'aquarium.nacht.' : frame);
        const hit = r.sprites.some((n) => (want.endsWith('.') ? n.indexOf(want) === 0 : n === want));
        assert.ok(hit, was + ': ' + want + ' in ' + r.sprites.join(' '));
      }
    }
  }
  // Hütte offen: der Hund schaut heraus (zweites Bild, in Fellfarbe umgefärbt); Aquarium: Fische als Frames
  assert.strictEqual(g.draw(ID + ':hundehuette', { state: { open: 0 } }).drawImage, 1);
  assert.strictEqual(g.draw(ID + ':hundehuette', { state: { open: 1 } }).drawImage, 2);
  const aqua = g.draw(ID + ':aquarium', { state: { fische: 4, futter: 0 } });
  assert.strictEqual(aqua.drawImage, 5, 'Aquarium + 4 Fische');
  assert.strictEqual(aqua.fillRect, 2, 'nur die zwei Blasen');
});

test('HD: Ball im Flug und rollendes Wollknäuel (beide Richtungen) als Bild mit Versatz bzw. gespiegelt', () => {
  const g = spiel(), PS = g.PS, S = g.S;
  const zeichne = (o) => {
    const m0 = H.missingNow(PS);
    const cc = PS.Debug.countingContext({ log: true });
    PS.Art.begin(cc, VIEW);
    PS.Art.drawObject(S, o, false);
    same(H.missingSince(PS, m0), [], o.type + ': fehlende Frames');
    assert.strictEqual(cc.counts.fillRect, 0, o.type + ': Rechtecke');
    assert.strictEqual(cc.counts.drawImage, 1, o.type + ': ein Bild');
    return cc.log[0].split(' ');
  };
  const ball = stelle(g, ID + ':ball', 200);
  const unten = zeichne(ball);
  const tb = PS.TYPES[ball.type];
  assert.strictEqual(tb.spriteOpts(ball, S, false), null, 'am Boden ohne Versatz');
  ball._hoch = 12;
  same(tb.spriteOpts(ball, S, false), { dy: -12 }, 'im Flug: spriteOpts.dy statt draw-Umweg');
  const db = tb.draw, aufrufe = [];
  tb.draw = function () { aufrufe.push(1); return db.apply(this, arguments); };
  let oben;
  try { oben = zeichne(ball); } finally { tb.draw = db; }
  same(aufrufe, [], 'im Flug zeichnet der Kern das Bild, nicht draw');
  assert.strictEqual(Number(unten[3]) - Number(oben[3]), 12, 'Ball 12 px höher');
  assert.strictEqual(oben[2], unten[2], 'Ball bleibt waagerecht an seiner Stelle');
  ball.held = true;
  assert.strictEqual(tb.spriteOpts(ball, S, false), null, 'in der Hand kein Versatz');
  ball.held = false; ball._hoch = 0;
  const wolle = stelle(g, ID + ':wollknaeuel', 300);
  wolle._roll = 1; wolle._rollDir = 1;
  const rechts = zeichne(wolle);
  assert.ok(rechts[1].indexOf(ID + ':wollknaeuel.rollt.') === 0, rechts[1]);
  wolle._rollDir = -1;
  const sd = PS.Sprites.draw, flips = [];
  PS.Sprites.draw = function (gg, n, x, y, o) { flips.push(!!(o && o.flip)); return sd.apply(this, arguments); };
  const tw = PS.TYPES[wolle.type], dw = tw.draw, wAufrufe = [];
  tw.draw = function () { wAufrufe.push(1); return dw.apply(this, arguments); };
  let links;
  try { links = zeichne(wolle); } finally { PS.Sprites.draw = sd; tw.draw = dw; }
  same(wAufrufe, [], 'nach links zeichnet der Kern (spriteOpts.flip), nicht draw');
  assert.strictEqual(tw.spriteOpts(wolle, S, false).flip, true);
  assert.ok(links[1].indexOf(ID + ':wollknaeuel.rollt.') === 0, links[1]);
  same(flips, [true], 'nach links gespiegelt');
  assert.strictEqual(links[2], rechts[2], 'gleiche Stelle (Faden wechselt die Seite im eigenen Rechteck)');
  // Hand-Ding und Partikel als Frames
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, VIEW);
  PS.R.items[ID + ':ball'].draw(100, 150, -1);
  const teil = (k) => ({ kind: ID + ':' + k, x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' });
  PS.Art.drawParticles({ particles: ['knochen', 'futter', 'tropfen'].map(teil) }, Object.assign({ loc: 'zuhause' }, VIEW));
  assert.strictEqual(cc.counts.fillRect, 0);
  same(cc.sprites, ['item.haustiere:ball', 'p.haustiere:knochen', 'p.haustiere:futter', 'p.haustiere:tropfen']);
  assert.strictEqual(PS.R.items[ID + ':ball'].sprite, 'item.haustiere:ball');
});

test('HD: Wanne mit badendem Hund: Vorderwand und Schaum als Frame über dem Hund', () => {
  const g = spiel(), PS = g.PS, S = g.S;
  const wanne = stelle(g, ID + ':hundewanne', 330);
  wanne.state.schaum = 3;
  const hund = tier(g, HUND, rect(g, wanne).cx);
  hund._ht = Object.assign(hund._ht || {}, { badBis: 99 });
  const hook = PS.R.render.find((h) => h.id === ID + ':vorne');
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, VIEW);
  hook.draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, VIEW));
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.ok(cc.sprites.length === 1 && cc.sprites[0].indexOf(ID + ':hundewanne.vorn.') === 0, cc.sprites.join(' '));
});

test('HD-Rückfall: ohne Bilddaten zeichnen Typen, Tiere und Hand-Ding wie bisher mit Rechtecken', () => {
  const g = H.game({ packs: [ID], seed: 2, art: false }), PS = g.PS;
  for (const t of Object.keys(ZUSTAENDE)) {
    const r = g.draw(ID + ':' + t);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, t + ': ' + r.fillRect + ' Rechtecke, ' + r.drawImage + ' Bilder');
  }
  const proben = [{ species: HUND, x: 100, y: 190, dir: 1, mode: 'walk', anim: 0.4, look: { muster: 1 }, ext: { haustiere: { satt: 10 } } },
    { species: HASE, x: 100, y: 190, dir: -1, mode: 'sleep', anim: 0, look: {}, ext: {} }];
  for (const pet of proben) {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, VIEW);
    PS.R.species[pet.species].draw(g.S, pet);
    assert.ok(cc.counts.fillRect > 0 && cc.counts.fillRect <= PS.LIMITS.rectsPerChar, pet.species + ': ' + cc.counts.fillRect);
  }
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, VIEW);
  PS.R.items[ID + ':ball'].draw(100, 150, 1);
  assert.ok(cc.counts.fillRect > 0);
});

test('Benutzen über Cmd.use: jedes Ding mit use, Spaß steigt, Invarianten halten', () => {
  for (const t of ['napf', 'kratzbaum', 'hasenstall', 'aquarium', 'hundewanne', 'ball', 'wollknaeuel']) {
    const g = spiel();
    const o = stelle(g, ID + ':' + t, t === 'hasenstall' ? 420 : 446);
    const kind = g.PS.Sim.findChar(g.S, 'kind');
    kind.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, kind, o), t);
    g.run(45);
    if (g.PS.R.types[o.type].use.need || g.PS.R.types[o.type].use.ads) assert.ok(kind.needs.fun > 20, t + ': Spaß');
    g.check();
  }
});

test('Napf füllen nach dem Benutzen, Hund kommt gelaufen', () => {
  const g = spiel();
  const napf = stelle(g, ID + ':napf', 446);
  napf.state.futter = 0;
  const hund = tier(g, HUND, 300);
  hund.ext.haustiere = { satt: 30 };
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.ok(g.PS.Sim.Cmd.use(g.S, mama, napf));
  g.run(40);
  assert.ok(napf.state.futter > 0 || hund.ext.haustiere.satt === 100);
  g.check();
});

test('Antippen: jedes Ding reagiert sichtbar; der Ball fliegt und landet im Ort', () => {
  const g = spiel(), S = g.S, T = def(g).types;
  const erwart = { hundekorb: (s) => s.wiggle > 0, napf: (s) => s.wiggle > 0, hundehuette: (s) => s.open > 0, kratzbaum: (s) => s.wiggle > 0,
    hasenstall: (s) => s.open > 0, aquarium: (s) => s.futter > 0, hundewanne: (s) => s.schaum > 0 };
  let x = 20;
  for (const n of Object.keys(erwart)) {
    const o = stelle(g, ID + ':' + n, x);
    x += 30;
    T[o.type].tap(S, o, rect(g, o));
    assert.ok(erwart[n](o.state), n);
  }
  const ball = stelle(g, ID + ':ball', 440);
  T[ball.type].tap(S, ball, rect(g, ball));
  assert.ok(ball._flug, 'Ball fliegt');
  for (let i = 0; i < 12; i++) T[ball.type].tick(S, ball, 0.1);
  assert.ok(!ball._flug && ball.x !== 440 && ball.x >= 0 && ball.x <= 504 - 10, 'gelandet bei ' + ball.x);
  const wolle = stelle(g, ID + ':wollknaeuel', 300);
  T[wolle.type].tap(S, wolle, rect(g, wolle));
  for (let i = 0; i < 20; i++) T[wolle.type].tick(S, wolle, 0.1);
  assert.notStrictEqual(wolle.x, 300);
});

test('Ball und Wollknäuel bewegen sich über PS.World.moveObject; über die Mülltonnen fliegt der Ball hinweg', () => {
  const g = H.game({ packs: [ID, 'haushalt'], seed: 1 }), S = g.S, T = def(g).types;
  const gruende = [];
  g.PS.on('objectMoved', (e) => { if (e.o && e.o.type.indexOf(ID + ':') === 0) gruende.push(e.reason); });
  const wolle = stelle(g, ID + ':wollknaeuel', 120);
  T[wolle.type].tap(S, wolle, rect(g, wolle));
  for (let i = 0; i < 20; i++) T[wolle.type].tick(S, wolle, 0.1);
  assert.ok(wolle.x !== 120 && gruende.includes(ID + ':rollen'), 'Wolle rollt über moveObject');
  // objectMoved heißt für haushalt „abgelegt“: Ein Ding auf den Tonnen wird geschluckt. Im Flug darf das nicht passieren.
  stelle(g, 'haushalt:muelltonnen', 320);
  const ball = stelle(g, ID + ':ball', 300);
  def(g).api.wirf(S, ball, 1, null);
  ball._flug.x1 = 380;
  for (let i = 0; i < 12; i++) T[ball.type].tick(S, ball, 0.1);
  assert.ok(S.objects.indexOf(ball) >= 0, 'Ball nicht geschluckt');
  assert.strictEqual(ball.x, 380);
  assert.ok(gruende.includes(ID + ':flug'), 'Ball fliegt über moveObject');
});

test('Hund antippen: erste Spielstunde Fell und Muster, danach Kunststücke reihum', () => {
  const g = spiel(), S = g.S, sp = g.PS.R.species[HUND];
  const hund = tier(g, HUND, 200, { look: { color: '#c98b55', muster: 0 } });
  hund.ext.haustiere = { satt: 80, geboren: S.time, trick: 0 };
  sp.tap(S, hund);
  assert.notStrictEqual(hund.look.color, '#c98b55');
  hund.ext.haustiere.geboren = S.time - 4000;
  const gesehen = [];
  g.PS.on(ID + ':kunststueck', (e) => gesehen.push(e.trick));
  for (let i = 0; i < 5; i++) sp.tap(S, hund);
  assert.deepStrictEqual(gesehen, [0, 1, 2, 3, 0]);
});

test('Zusammenbringen: Hund auf Napf frisst, in der Wanne baden und schütteln, auf Figur Leine; Katze klettert', () => {
  const g = spiel(), S = g.S, PS = g.PS;
  const napf = stelle(g, ID + ':napf', 300);
  const wanne = stelle(g, ID + ':hundewanne', 330);
  const baum = stelle(g, ID + ':kratzbaum', 260);
  const hund = tier(g, HUND, 280);
  hund.ext.haustiere = { satt: 20 };
  const e1 = { S, pet: hund, onObject: napf, handled: false };
  PS.emit('petDropped', e1);
  assert.ok(e1.handled);
  assert.strictEqual(hund.ext.haustiere.satt, 100);
  assert.ok(napf.state.futter < 1);
  const e2 = { S, pet: hund, onObject: wanne, handled: false };
  PS.emit('petDropped', e2);
  assert.ok(e2.handled && wanne.state.schaum > 0);
  assert.strictEqual(hund.mode, 'carried', 'sitzt in der Wanne (seats)');
  const vorher = zaehler(S, 'gebadet');
  S.time += 5;
  if (typeof S.gameTime === 'number') S.gameTime += 5;
  def(g).tickSlow(S);
  assert.strictEqual(zaehler(S, 'gebadet'), vorher + 1);
  assert.ok(hund._ht.schuettelBis > S.time);
  const kind = PS.Sim.findChar(S, 'kind');
  const e3 = { S, pet: hund, onChar: kind, handled: false };
  PS.emit('petDropped', e3);
  assert.ok(e3.handled);
  assert.strictEqual(hund.ext.haustiere.leine, 'kind');
  same(decide(g, hund), { kind: 'follow', id: 'kind', dur: 6 });
  const katze = tier(g, 'katze', 250, { species: 'katze' });
  const e4 = { S, pet: katze, onObject: baum, handled: false };
  PS.emit('petDropped', e4);
  assert.ok(e4.handled && katze._ht.klettern > 0);
  assert.ok(katze.mode === 'carried' && katze.y === rect(g, baum).y + 4, 'sitzt auf dem oberen Brett');
});

test('Apportieren: Ball fliegt, Hund holt ihn und legt ihn der nächsten Figur vor die Füße', () => {
  const g = spiel(), S = g.S, T = def(g).types;
  const kind = g.PS.Sim.findChar(S, 'kind');
  kind.level = 0; kind.x = 420; kind.mode = 'idle';
  const hund = tier(g, HUND, 400);
  const ball = stelle(g, ID + ':ball', 440);
  def(g).api.wirf(S, ball, 1, kind);
  for (let i = 0; i < 12; i++) T[ball.type].tick(S, ball, 0.1);
  assert.ok(hund._ht && hund._ht.hol, 'Hund will holen');
  let ziel = decide(g, hund);
  assert.strictEqual(ziel.x, ball.x + 5);
  hund.x = ziel.x;                         // angekommen
  ziel = decide(g, hund);
  assert.strictEqual(hund._ht.hol.phase, 1);
  def(g).tick(S, 0.1, 0.1);                // Ball im Maul
  assert.ok(Math.abs(ball.x + 5 - hund.x) <= 7);
  hund.x = ziel.x;
  decide(g, hund);
  assert.strictEqual(hund._ht.hol, null);
  assert.strictEqual(zaehler(S, 'apportiert'), 1);
  assert.ok(Math.abs(ball.x + 5 - kind.x) < 14);
});

test('Hase bleibt beim Stall, bekommt die Möhre und schläft nachts', () => {
  const g = spiel(), S = g.S;
  const stall = stelle(g, ID + ':hasenstall', 430);
  const hase = tier(g, HASE, 460);
  hase.ext.haustiere = { stall: stall.id };
  for (let i = 0; i < 20; i++) {
    const z = decide(g, hase);
    assert.ok(z.kind === 'goto' && Math.abs(z.x - (stall.x + 13)) <= 46, JSON.stringify(z));
  }
  stall.state.moehre = 1;
  let z = decide(g, hase);
  hase.x = z.x;
  z = decide(g, hase);
  assert.strictEqual(stall.state.moehre, 0);
  assert.ok(hase._ht.mampfBis > S.time);
  S.clock = 0.85;
  same(decide(g, hase), { kind: 'sleep' });
});

test('Aktion napf_fuellen: Erwachsene planen den leeren Napf, wenn der Hund hungrig ist', () => {
  const g = spiel(), S = g.S;
  const napf = stelle(g, ID + ':napf', 300);
  napf.state.futter = 0;
  const hund = tier(g, HUND, 280);
  hund.ext.haustiere = { satt: 30 };
  const mama = g.PS.Sim.findChar(S, 'mama');
  const plan = g.PS.R.actions[ID + ':napf_fuellen'].plan(S, mama, { pets: g.PS.Pets.list(S) });
  same(plan, { score: 32, target: napf.id });
  hund.ext.haustiere.satt = 90;
  assert.strictEqual(g.PS.R.actions[ID + ':napf_fuellen'].plan(S, mama, {}), null);
});

test('Autonomie: Rangliste mit napf_fuellen', () => {
  const g = spiel(), S = g.S;
  const napf = stelle(g, ID + ':napf', 300);
  napf.state.futter = 0;
  tier(g, HUND, 280).ext.haustiere = { satt: 30 };
  S.clock = 0.3;
  const mama = g.PS.Sim.findChar(S, 'mama');
  for (const n in mama.needs) mama.needs[n] = 90;
  assert.ok(g.rank(mama).some((p) => p.id === ID + ':napf_fuellen'));
});

test('Säubern: Unsinn wird zu sauberen Zählern, Tierdaten werden begrenzt', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const leer = { welpen: 0, hasen: 0, apportiert: 0, gebadet: 0, kunststuecke: 0 };
  same(san(undefined), leer);
  same(san(null), leer);
  same(san([1, 2]), leer);
  same(san({ welpen: 'viele', gebadet: -3, apportiert: 2.7, kunststuecke: Infinity }), Object.assign({}, leer, { apportiert: 2 }));
  const hund = tier(g, HUND, 200);
  hund.ext.haustiere = { satt: 'x', trick: 99, leine: 5, nass: 'ja', geboren: NaN };
  def(g).loaded(g.S);
  same(hund.ext.haustiere, { satt: 80, geboren: 0, trick: 3, leine: null, leineBis: 0, nass: 1, gassi: 0, stall: null });
});

test('Spielstand hin und zurück mit Hund und Hase', () => {
  const g = spiel();
  stelle(g, ID + ':hundekorb', 148);
  const hund = tier(g, HUND, 200);
  hund.ext.haustiere = { satt: 55, geboren: 10, trick: 2, leine: null, leineBis: 0, nass: 0, gassi: 0, stall: null };
  g.S.ext.haustiere.apportiert = 4;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext.haustiere.apportiert, 4);
});

test('Ohne optionale Packs und mit Geld aus: alles gratis, 10 Minuten ohne Fehler', () => {
  const g = spiel(3);
  assert.ok(!g.PS.Packs.has('wetter') && !g.PS.Packs.has('geld'));
  assert.strictEqual(g.PS.Wallet.canPay(g.S, g.PS.Wallet.price(ID + ':hundekorb')), true);
  stelle(g, ID + ':napf', 446);
  stelle(g, ID + ':ball', 470);
  tier(g, HUND, 420);
  for (let i = 0; i < 600; i++) { g.run(1); def(g).tickSlow(g.S); }
  g.check();
  JSON.stringify(g.S);
});

test('Hundekorb aufstellen: ein Welpe hüpft heraus (nur einmal je Korb), Hasenstall bringt einen Hasen', () => {
  const g = spiel();
  const vorher = g.PS.Pets.list(g.S).length;
  const korb = stelle(g, ID + ':hundekorb', 430);
  assert.strictEqual(korb.state.welpe, 1);
  stelle(g, ID + ':hasenstall', 460);
  const liste = g.PS.Pets.list(g.S);
  assert.strictEqual(liste.length, vorher + 2);
  assert.ok(liste.some((p) => p.species === HUND) && liste.some((p) => p.species === HASE));
  g.PS.emit('objectAdded', { S: g.S, o: korb });
  assert.strictEqual(g.PS.Pets.list(g.S).length, vorher + 2);
  g.run(120).check();
});
