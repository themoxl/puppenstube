// Tests für das Pack wachsen (Kugelbauch & Wiege). Schlank nach Elternwunsch „Gas geben“.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');
const ID = 'wachsen';
const LOOK = { skin: '#f6d0b1', hair: '#3b2a2a', hairStyle: 'short', outfit: 0 };

// Werte aus dem vm-Kontext haben eigene Prototypen: für deepStrictEqual als JSON vergleichen
const plain = (v) => JSON.parse(JSON.stringify(v));
const spiel = (opts) => H.game(Object.assign({ packs: [ID] }, opts || {}));

const ding = (g, type, level, x) => g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
function tippen(g, o) {
  const r = g.PS.Loc.of(o).objRect(o);
  r.cx = r.x + r.w / 2;
  g.PS.R.types[o.type].tap(g.S, o, r);
}
const morgen = (g) => { g.S.day = (g.S.day | 0) + 1; g.PS.emit('dayStart', { S: g.S, day: g.S.day, weekday: 0, workday: true }); };
const tick = (g, sek) => { for (let i = 0; i < sek * 10; i++) g.PS.Packs.call(ID, 'tick', g.S, 0.1, 0.1); };
const bauch = (c) => (c.ext && c.ext.wachsen && c.ext.wachsen.bauch) || 0;
function babyBei(g, stage, x) { return g.PS.Life.spawn(g.S, { stage: stage || 'baby', look: LOOK }, { loc: 'zuhause', level: 0, x: x || 300 }); }

test('registriert: Typen, Hand-Dinge, Kuscheln nur für Baby/Kleinkind, Rad-Symbole, Töne', () => {
  const g = spiel();
  const P = g.PS.Packs, R = g.PS.R;
  assert.ok(P.has(ID));
  assert.deepStrictEqual(plain(P.errors()), []);
  for (const t of ['wiege', 'wickeltisch', 'kinderwagen', 'spieldecke', 'hochstuhl', 'flasche', 'rassel', 'schnuller']) {
    assert.strictEqual(P.owner('types', ID + ':' + t), ID, t);
    assert.strictEqual(typeof R.types[ID + ':' + t].tap, 'function', t + ': tap');
  }
  for (const it of ['flasche', 'rassel', 'schnuller']) assert.ok(R.items[ID + ':' + it].use, it);
  assert.deepStrictEqual(plain(R.needs[ID + ':kuscheln'].stages), ['baby', 'kleinkind']);
  for (const a of Object.keys(R.actions)) if (R.actions[a].ring && P.owner('actions', a) === ID) assert.ok(R.icons[R.actions[a].ring.icon], a);
  for (const s of ['baby_heartbeat', 'baby_musicbox', 'baby_coo', 'baby_giggle']) assert.ok(g.PS.audio.has(ID + ':' + s), s);
});

test('Wiege antippen: schaukelt und leuchtet; nochmal tippen wechselt den Stoffhimmel', () => {
  const g = spiel();
  const o = ding(g, ID + ':wiege', 1, 100);
  tippen(g, o);
  assert.strictEqual(o.state.v, 1);
  assert.ok(o.state.glow > 0, 'leuchtet');
  const v0 = o.state.variant | 0;
  tippen(g, o);
  assert.strictEqual(o.state.variant, (v0 + 1) % 5);
  for (const t of ['wickeltisch', 'kinderwagen', 'spieldecke', 'hochstuhl', 'flasche', 'rassel', 'schnuller']) {
    const d = ding(g, ID + ':' + t, 0, 300);
    tippen(g, d);
    assert.ok(d.state.v > 0 || d.state.wiggle > 0, t + ': Reaktion sichtbar');
  }
});

test('Erwachsene auf die leuchtende Wiege ziehen: Kugelbauch; Kind-Figur und dunkle Wiege nicht', () => {
  const g = spiel();
  const o = ding(g, ID + ':wiege', 1, 100);
  const type = g.PS.R.types[o.type];
  const mama = g.PS.Sim.findChar(g.S, 'mama'), kind = g.PS.Sim.findChar(g.S, 'kind');
  assert.strictEqual(type.receive(g.S, o, mama), false, 'dunkle Wiege: normal');
  tippen(g, o);
  assert.strictEqual(type.receive(g.S, o, kind), false, 'Kind-Figur bekommt keinen Bauch');
  assert.strictEqual(type.receive(g.S, o, mama), true);
  assert.strictEqual(bauch(mama), 1);
  assert.strictEqual(o.state.glow, 0);
  assert.ok(g.PS.Packs.api(ID).istSchwanger(g.S, mama));
});

test('Bauch wächst morgens in 3 Stufen, danach beginnt die Ankunft (Überblendung)', () => {
  const g = spiel();
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  assert.ok(g.PS.Packs.api(ID).babyKommt(g.S, mama));
  const stufen = [bauch(mama)];
  morgen(g); stufen.push(bauch(mama));
  morgen(g); stufen.push(bauch(mama));
  assert.deepStrictEqual(stufen, [1, 2, 3]);
  morgen(g);
  assert.deepStrictEqual(plain(g.S.ext[ID].warte), ['mama']);
  tick(g, 0.5);
  assert.ok(g.S.ext[ID].szene, 'Szene läuft');
  const r = g.draw('state');
  assert.strictEqual(r.nan, 0);
  tick(g, 5);
  assert.strictEqual(g.S.ext[ID].szene, null, 'Szene endet');
  g.check();
});

test('Ankunft: Baby liegt in der Wiege, Ereignis wachsen:geburt, Bauch weg, alle staunen', () => {
  const g = spiel();
  const o = ding(g, ID + ':wiege', 1, 100);
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  let geburt = null;
  g.PS.on(ID + ':geburt', (e) => { geburt = e; });
  g.PS.Packs.api(ID).babyKommt(g.S, mama);
  for (let i = 0; i < 3; i++) morgen(g);
  tick(g, 2);
  assert.ok(geburt && geburt.c, 'wachsen:geburt');
  assert.strictEqual(geburt.wiege, o.id);
  assert.strictEqual(geburt.loc, 'zuhause');
  assert.strictEqual(bauch(mama), 0);
  g.roundtrip();                                   // Dauertest: nach der Geburt gleich (kein bauch: 0, tage: 0)
  g.run(3);
  assert.strictEqual(geburt.c.use && geburt.c.use.objId, o.id, 'Baby liegt in der Wiege');
  g.run(60).check();
});

test('Elternmenü: Ein Baby kommt, ohne Bauch, alle wieder jung', () => {
  const g = spiel();
  const menu = {};
  for (const m of g.PS.R.ui.parentMenu) menu[m.id] = m;
  assert.match(menu[ID + ':baby'].run(g.S), /Kugelbauch/);
  assert.ok(g.S.chars.some((c) => bauch(c) === 1));
  assert.match(menu[ID + ':ohne-bauch'].run(g.S), /Baby/);
  assert.ok(g.S.ext[ID].szene);
  assert.strictEqual(typeof menu[ID + ':zuruecksetzen'].run(g.S), 'string');
  assert.strictEqual(menu[ID + ':zuruecksetzen'].danger, true);
});

test('Figur auf Kugelbauch: Kind-Figur lauscht (übernommen); schon übernommen: nichts', () => {
  const g = spiel();
  const mama = g.PS.Sim.findChar(g.S, 'mama'), kind = g.PS.Sim.findChar(g.S, 'kind');
  const e0 = { S: g.S, c: kind, onChar: mama, handled: false };
  g.PS.emit('charDropped', e0);
  assert.strictEqual(e0.handled, false, 'ohne Bauch keine Übernahme');
  g.PS.Packs.api(ID).babyKommt(g.S, mama);
  const e1 = { S: g.S, c: kind, onChar: mama, handled: true };
  g.PS.emit('charDropped', e1);
  assert.strictEqual(mama._wackelBis, undefined, 'Rad war schneller');
  const e2 = { S: g.S, c: kind, onChar: mama, handled: false };
  g.PS.emit('charDropped', e2);
  assert.strictEqual(e2.handled, true);
  g.run(12);
  assert.strictEqual(typeof mama._wackelBis, 'number', 'Bauch wackelt, Herzschlag');
  // echtes Loslassen aus der Hand: der Kern landet die Figur daneben, danach lauscht sie (dropAct)
  g.PS.Sim.Cmd.pickUp(g.S, kind);
  g.PS.Sim.Cmd.drop(g.S, kind, mama.x, mama.y - 10);
  g.run(1);
  assert.strictEqual(kind.busy && kind.busy.action, ID + ':lauschen');
});

test('Unsinnsdaten werden gesäubert (S.ext und c.ext)', () => {
  const g = spiel();
  const san = g.PS.Packs.def(ID).save.sanitize;
  assert.deepStrictEqual(plain(san(null)), { geburten: 0, warte: [], szene: null });
  assert.deepStrictEqual(plain(san({ geburten: 'viel', warte: [1, 'mama', null], szene: { t: NaN } })), { geburten: 0, warte: ['mama'], szene: null });
  assert.strictEqual(san({ geburten: -5, szene: { t: 99, loc: 3 } }).szene.t, 4.4);
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  mama.ext = { wachsen: { bauch: 9, tage: 'x', vorher: 'drache', eltern: [1, 'papa'] } };
  g.PS.Packs.call(ID, 'loaded', g.S);
  assert.deepStrictEqual(plain(mama.ext.wachsen), { bauch: 3, tage: 0, eltern: ['papa'] });
});

test('Spielstand: Bauch und Geburten bleiben erhalten (hin und zurück)', () => {
  const g = spiel();
  const mama = g.PS.Sim.findChar(g.S, 'mama');
  g.PS.Packs.api(ID).babyKommt(g.S, mama);
  morgen(g);
  g.S.ext[ID].geburten = 2;
  g.roundtrip();
  const h = g.reload();
  assert.strictEqual(h.S.ext[ID].geburten, 2);
  assert.strictEqual(bauch(h.PS.Sim.findChar(h.S, 'mama')), 2);
});

test('Babysachen gratis (auch mit Geld aus), ohne optionale Packs 2 min stabil', () => {
  const g = spiel();
  for (const t of Object.keys(g.PS.R.types)) if (g.PS.Packs.owner('types', t) === ID) assert.strictEqual(g.PS.Wallet.price(t), 0, t);
  assert.strictEqual(g.PS.Wallet.enabled(g.S), false);
  for (const t of ['wiege', 'wickeltisch', 'kinderwagen', 'spieldecke', 'hochstuhl']) ding(g, ID + ':' + t, 0, 380);
  g.PS.Packs.api(ID).babyKommt(g.S, g.PS.Sim.findChar(g.S, 'papa'));
  g.run(120).check();
});

test('Benutzen: Baby in Wiege/Wagen/Wickeltisch (loslassen), Kleinkind über Cmd.use (Decke, Hochstuhl)', () => {
  for (const t of ['wiege', 'kinderwagen', 'wickeltisch']) {
    const g = spiel();
    const o = ding(g, ID + ':' + t, 0, 300);
    const b = babyBei(g, 'baby', 290);
    const r = g.PS.Loc.of(o).objRect(o);
    g.PS.Sim.Cmd.pickUp(g.S, b);
    g.PS.Sim.Cmd.hold(g.S, b, r.x + r.w / 2, r.y - 4);
    g.PS.Sim.Cmd.drop(g.S, b, r.x + r.w / 2, r.y + 2);
    g.run(1.5);
    assert.strictEqual(b.use && b.use.objId, o.id, t);
  }
  for (const t of ['spieldecke', 'hochstuhl']) {
    const g = spiel();
    const o = ding(g, ID + ':' + t, 0, 300);
    const k = babyBei(g, 'kleinkind', 260);
    for (const n of Object.keys(k.needs)) k.needs[n] = 40;
    assert.ok(g.PS.Sim.Cmd.use(g.S, k, o), t);
    g.run(4);
    assert.strictEqual(k.use && k.use.objId, o.id, t);
    g.run(6).check();
  }
});

test('Autonomie: Große versorgen ein hungriges Baby; Neugeborenes wird Kleinkind; Geburtstag nur mit Älterwerden', () => {
  const g = spiel();
  const b = babyBei(g, 'baby', 200);
  b.needs.hunger = 12;
  const papa = g.PS.Sim.findChar(g.S, 'papa');
  for (const n of Object.keys(papa.needs)) papa.needs[n] = 90;
  g.S.clock = 0.3;
  assert.strictEqual(g.rank(papa)[0].id, ID + ':versorgen');
  b.ext = { wachsen: { geboren: g.S.day | 0, seit: g.S.day | 0 } };
  for (let i = 0; i < 3; i++) morgen(g);
  assert.strictEqual(g.PS.Life.stage(b), 'kleinkind');
  const kind = g.PS.Sim.findChar(g.S, 'kind');
  for (let i = 0; i < 10; i++) morgen(g);
  assert.strictEqual(g.PS.Life.stage(kind), 'kind', 'Älterwerden ist aus');
  // party:geburtstag: Kleinkind wächst nur mit Älterwerden an, Kind-Figuren nie weiter
  g.PS.emit('party:geburtstag', { S: g.S, c: b });
  assert.strictEqual(g.PS.Life.stage(b), 'kleinkind');
  g.PS.Settings.set(ID, 'alter', 'langsam');
  for (const c of [b, kind]) g.PS.emit('party:geburtstag', { S: g.S, c });
  assert.deepStrictEqual([g.PS.Life.stage(b), g.PS.Life.stage(kind)], ['kind', 'kind']);
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, §10 H2 Teil 2): Bilder aus art/wachsen.json, alte draw-Funktionen als Rückfall

// Zähl-Kontext um einen Zeichenaufruf: Rechtecke, Bilder (Frame-Namen), neu fehlende Frames
function gezaehlt(g, fn) {
  const PS = g.PS, m0 = H.missingNow(PS);
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, Object.assign({ loc: 'zuhause' }, H.VIEW));
  fn();
  return { fillRect: cc.counts.fillRect, drawImage: cc.counts.drawImage || 0, sprites: (cc.sprites || []).slice(), missing: H.missingSince(PS, m0) };
}
const eigene = (g, reg) => Object.keys(g.PS.R[reg]).filter((n) => g.PS.Packs.owner(reg, n) === ID);

test('HD: jeder Typ zeichnet über sein Bild (ein drawImage, kein Rechteck), keine fehlenden Frames', () => {
  const g = spiel();
  const { PS, S } = g;
  const typen = eigene(g, 'types');
  assert.strictEqual(typen.length, 8);
  const zustaende = [{}, { v: 1 }, { v: 0 }, { wiggle: 1 }, { glow: 3 }];
  for (let v = 0; v < 5; v++) zustaende.push({ glow: 3, variant: v }, { variant: v });
  for (const typ of typen) {
    const tp = PS.R.types[typ];
    assert.ok(tp.sprite, typ + ': sprite');
    assert.strictEqual(typeof tp.draw, 'function', typ + ': draw bleibt als Rückfall (bis H3)');
    const gesehen = new Set();
    for (const st of zustaende) {
      for (const time of [0, 0.2, 0.37, 0.55, 0.8, 1.1, 2.9]) {
        for (const night of [false, true]) {
          S.time = time;
          const r = g.draw(typ, { state: st, night });
          const was = typ + ' ' + JSON.stringify(st) + ' t=' + time + (night ? ' Nacht' : '');
          assert.deepStrictEqual(r.missing, [], was + ': fehlende Frames');
          assert.strictEqual(r.drawImage, 1, was + ': ein Bild');
          assert.strictEqual(r.fillRect, 0, was + ': keine Rechtecke');
          assert.strictEqual(r.rngCalls, 0, was + ': kein Zufall');
          for (const n of r.sprites) { assert.ok(n.startsWith(typ), was + ': ' + n); gesehen.add(n); }
        }
      }
    }
    // jede Zustandsgruppe (spriteStates) existiert, Tags vollständig
    for (const st of tp.spriteStates || []) {
      const n = typ + '.' + st, tag = PS.Sprites.tag(n);
      assert.ok(PS.Sprites.has(n) || (tag && tag.length && tag.every((f) => PS.Sprites.has(f))), typ + ': ' + n);
    }
    assert.ok(gesehen.size >= 1, typ);
  }
  // Wiege: alle 5 Stoffhimmel, leuchtend blinkend; Wagen fährt im Takt des alten Wippens
  const wiege = PS.R.types[ID + ':wiege'].sprite;
  const o = (state) => ({ type: ID + ':wiege', state });
  for (let v = 0; v < 5; v++) {
    assert.strictEqual(wiege(o({ variant: v, glow: 0 }), { time: 0 }), ID + ':wiege.v' + v);
    assert.strictEqual(wiege(o({ variant: v, glow: 2 }), { time: 0.1 }), ID + ':wiege.v' + v + '.leuchten.0');
    assert.strictEqual(wiege(o({ variant: v, glow: 2 }), { time: 0.6 }), ID + ':wiege.v' + v + '.leuchten.1');
  }
  const wagen = PS.R.types[ID + ':kinderwagen'].sprite;
  assert.strictEqual(wagen({ state: { v: 0 } }, { time: 0.2 }), ID + ':kinderwagen');
  assert.strictEqual(wagen({ state: { v: 1 } }, { time: 0.2 }), ID + ':kinderwagen.faehrt.1');
  assert.strictEqual(wagen({ state: { wiggle: 1 } }, { time: 0.4 }), ID + ':kinderwagen.faehrt.0');
});

test('HD: die Wiege schaukelt (Bild samt Leuchten versetzt, Halbpixel), ruhig steht sie still', () => {
  const g = spiel();
  const { PS, S } = g;
  const tp = PS.R.types[ID + ':wiege'];
  assert.strictEqual(typeof tp.spriteOpts, 'function', 'spriteOpts');
  // x des gezeichneten Bilds über eine Schaukel-Periode (sin(t·3): 2π/3 s)
  function lagen(state) {
    const xs = new Set();
    for (let i = 0; i < 21; i++) {
      S.time = i * 0.1;
      const o = { id: 'probe', type: ID + ':wiege', loc: 'zuhause', level: 0, x: 100, ext: {}, state: Object.assign({ variant: 0, glow: 0, v: 0, wiggle: 0 }, state) };
      const cc = PS.Debug.countingContext({ log: true, sprites: true });
      PS.Art.begin(cc, H.VIEW);
      PS.Art.drawObject(S, o, false);
      const img = cc.log.filter((l) => l.startsWith('I '));
      assert.strictEqual(img.length, 1, JSON.stringify(state));
      assert.strictEqual(cc.counts.fillRect, 0, JSON.stringify(state));
      xs.add(Number(img[0].split(' ')[2]));
    }
    return [...xs].sort((a, b) => a - b);
  }
  assert.deepStrictEqual(lagen({ v: 0 }), [100], 'ruhig');
  assert.deepStrictEqual(lagen({ v: 0.04 }), [100], 'ausgeschaukelt');
  const an = lagen({ v: 1 });
  assert.deepStrictEqual([an[0], an[an.length - 1]], [99, 101], 'angetippt: ±1');
  for (const x of an) assert.strictEqual(x * 2, Math.round(x * 2), 'Halbpixel');
  assert.deepStrictEqual(lagen({ v: 0.4 }), [99.5, 100, 100.5], 'Baby schläft: sanft');
  const leucht = lagen({ v: 1, glow: 3 });
  assert.deepStrictEqual([leucht[0], leucht[leucht.length - 1]], [99, 101], 'leuchtend schaukelt mit');
  // keine Allokation je Bild: dasselbe Objekt
  const o = { state: { v: 1 } };
  assert.strictEqual(tp.spriteOpts(o, { time: 0.5 }), tp.spriteOpts(o, { time: 0.9 }));
});

test('HD: ohne Bilddaten zeichnen die alten draw-Funktionen (Mischbetrieb)', () => {
  const g = spiel({ art: false });
  for (const typ of eigene(g, 'types')) {
    const r = g.draw(typ);
    assert.ok(r.fillRect > 0, typ + ': Rechtecke');
    assert.strictEqual(r.drawImage, 0, typ + ': kein Bild');
  }
  // Löffel und Schälchen, Puder: alte Rechtecke
  const F = { x: 100, y: 150, t: 0, handR: { x: 104, y: 140 } };
  for (const pose of [ID + ':hochstuhl', ID + ':fuettern']) {
    const r = gezaehlt(g, () => g.PS.R.poses[pose].overlay(g.S, {}, F));
    assert.ok(r.fillRect > 0 && r.drawImage === 0, pose);
  }
  const one = { particles: [{ kind: ID + ':puder', x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
  const rp = gezaehlt(g, () => g.PS.Art.drawParticles(one, Object.assign({ loc: 'zuhause' }, H.VIEW)));
  assert.deepStrictEqual([rp.fillRect, rp.drawImage], [2, 0], 'Puder');
});

test('HD: Hand-Dinge, Posen, Bauch und Bündel nennen vorhandene Frames; Löffel, Schälchen, Puder, Sterne als Bild', () => {
  const g = spiel();
  const { PS, S } = g;
  const has = (n) => PS.Sprites.has(n);
  for (const n of eigene(g, 'items')) assert.ok(has(PS.R.items[n].sprite), n + ': ' + PS.R.items[n].sprite);
  // Posen mit draw: sprite für Kopfklasse k8 (Babys/Kleinkinder), andere Klassen null (draw zeichnet), head am Fußpunkt
  const mitBild = eigene(g, 'poses').filter((n) => PS.R.poses[n].draw);
  assert.strictEqual(mitBild.length, 7);
  const c = { anim: 0 };
  for (const n of mitBild) {
    const def = PS.R.poses[n];
    for (const t of [0, 0.3, 0.6, 1.1]) {
      const name = def.sprite(c, S, { k: 'k8', t, x: 100, y: 150 });
      assert.ok(typeof name === 'string' && has(name), n + ' t=' + t + ': ' + name);
    }
    assert.strictEqual(def.sprite(c, S, { k: 'k10', t: 0, x: 100, y: 150 }), null, n + ': k10 → draw');
    const h = def.head(c, { x: 100, y: 150 });
    assert.ok(h.x < 100 && h.y < 150 && Number.isInteger(h.x) && Number.isInteger(h.y), n + ': head');
  }
  // charLayers: Bauch Stufe 1–3 (Rumpf b8x8), Bündel (Baby, b6x3); andere Rümpfe null
  const lay = {};
  for (const l of PS.R.charLayers) if (PS.Packs.owner('charLayers', l.id) === ID) lay[l.id] = l;
  for (let n = 1; n <= 3; n++) {
    const name = lay[ID + ':bauch'].sprite({ ext: { wachsen: { bauch: n } } }, S, { b: 'b8x8' });
    assert.strictEqual(name, 'fig.rumpf.b8x8.' + ID + ':bauch.' + n);
    assert.ok(has(name), name);
  }
  assert.strictEqual(lay[ID + ':bauch'].sprite({ ext: { wachsen: { bauch: 2 } } }, S, { b: 'b7x5' }), null);
  assert.ok(has(lay[ID + ':buendel'].sprite({}, S, { b: 'b6x3' })));
  // Overlays der Posen zeichnen Bilder statt Rechtecke
  const F = { x: 100, y: 150, t: 0, handR: { x: 104, y: 140 } };
  for (const [pose, t] of [[ID + ':hochstuhl', 0], [ID + ':hochstuhl', 1.7], [ID + ':fuettern', 0]]) {
    F.t = t;
    const r = gezaehlt(g, () => PS.R.poses[pose].overlay(S, {}, F));
    assert.deepStrictEqual([r.drawImage, r.fillRect, r.missing], [1, 0, []], pose + ' t=' + t);
  }
  // Puder-Partikel und Ankunfts-Sterne
  const one = { particles: [{ kind: ID + ':puder', x: 100, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: null, g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
  const rp = gezaehlt(g, () => PS.Art.drawParticles(one, Object.assign({ loc: 'zuhause' }, H.VIEW)));
  assert.deepStrictEqual([rp.drawImage, rp.fillRect, rp.missing], [1, 0, []], 'Puder');
  S.ext[ID].szene = { t: 1.5, loc: null };
  const hook = PS.R.render.find((h) => h.id === ID + ':ankunft');
  const view = Object.assign({ loc: 'zuhause', L: PS.Loc.get(), night: false, dl: 1 }, H.VIEW);
  const ra = gezaehlt(g, () => hook.draw(PS.Art, S, view));
  assert.deepStrictEqual([ra.drawImage, ra.fillRect, ra.missing], [18, 1, []], 'Ankunft: Schleier + 18 Sterne');
  assert.ok(ra.sprites.includes('p.' + ID + ':stern.1') && ra.sprites.includes('p.' + ID + ':stern.0'));
});
