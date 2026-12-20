// Tests für das Pack „Bühne & Puppentheater“ (src/packs/62-buehne.js), Kern-API 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'buehne';
const T = (k) => ID + ':' + k;
const BUDE = T('puppentheater'), BUEHNE = T('buehne'), LICHT = T('scheinwerfer'), BANK = T('zuschauerbank'), KORB = T('puppenkorb');
const TYPEN = [BUDE, BUEHNE, LICHT, BANK, KORB];
const MIT_USE = [BUDE, BUEHNE, BANK, KORB];

const spiel = (seed) => H.game({ packs: [ID], seed: seed || 1 });
const def = (g) => g.PS.Packs.def(ID);
const K = (g) => g.PS.Packs.api(ID)._k;
const plain = (v) => JSON.parse(JSON.stringify(v));

function stelle(g, type, level, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  assert.ok(o, type + ' bei x ' + x);
  Object.assign(o.state, st || {});
  return o;
}
function rechteck(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function tippe(g, o) { def(g).types[o.type].tap(g.S, o, rechteck(g, o)); }
function klaenge(g) { const list = []; g.PS.hooks.sfx = (name) => list.push(name); return list; }
const figur = (g, id) => g.PS.Sim.findChar(g.S, id);

test('Pack aktiviert ohne Fehler: Dinge, Posen, Aktionen, Handpuppen, Klänge, Bilder, Hooks', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.deepStrictEqual(plain(PS.Packs.errors().map((e) => e.id + ': ' + e.msg)), []);
  for (const t of TYPEN) {
    assert.ok(PS.R.types[t], t);
    assert.ok(PS.R.types[t].catalog && PS.R.types[t].catalog.price > 0, t + ': Preis in der Kiste');
  }
  for (const p of ['puppenspielen', 'auftritt', 'sitzschauen', 'verbeugung', 'handpuppe']) assert.ok(PS.R.poses[T(p)], p);
  for (const a of ['zuschauen', 'vorfuehren', 'verbeugen']) assert.ok(PS.R.actions[T(a)], a);
  for (const p of PS.Packs.api(ID).puppen()) assert.ok(PS.R.items[p] && PS.R.items[p].use, p);
  assert.deepStrictEqual(plain(PS.Packs.api(ID).puppen()), ['drache', 'prinzessin', 'froschkoenig', 'oma', 'igel'].map(T));
  for (const k of Object.keys(def(g).sounds)) assert.ok(PS.audio.has(k), k);
  assert.ok(PS.R.icons[PS.R.actions[T('vorfuehren')].ring.icon], 'Rad-Bild');
  assert.deepStrictEqual(plain(PS.R.render.filter((h) => h.id.indexOf(ID + ':') === 0).map((h) => h.id).sort()),
    [T('blasen'), T('kegel')]);                                 // Nachtleuchten über glow, nicht als Hook
  assert.ok(PS.R.particles[T('konfetti')]);
  // keine festen Plätze im vollen Haus, nur (weich) in der Kita, immer mit ifFree
  for (const pl of def(g).placements) { assert.notStrictEqual(pl.loc, 'zuhause'); assert.strictEqual(pl.ifFree, true); }
});

test('Jedes Ding mit use: Figur geht hin, benutzt es und hat danach mehr Spaß', () => {
  for (const type of MIT_USE) {
    const g = spiel(3);
    const o = stelle(g, type, 0, 300);
    const mama = figur(g, 'mama');
    mama.needs.fun = 20;
    assert.ok(g.PS.Sim.Cmd.use(g.S, mama, o), type + ': Cmd.use');
    let benutzt = false;
    for (let i = 0; i < 40 && !benutzt; i++) { g.run(1); benutzt = !!(mama.use && mama.use.objId === o.id); }
    assert.ok(benutzt, type + ': Mama benutzt es');
    g.run(9);
    assert.ok(mama.needs.fun > 40, type + ': Spaß ' + mama.needs.fun.toFixed(1));
    g.check();
  }
});

test('Antippen ohne Figur: jedes Ding antwortet sofort mit Bild und Ton und wechselt durch', () => {
  const g = spiel();
  const toene = klaenge(g);
  const S = g.S;
  const bude = stelle(g, BUDE, 0, 300), buehne = stelle(g, BUEHNE, 0, 200), licht = stelle(g, LICHT, 0, 250);
  const bank = stelle(g, BANK, 0, 340), korb = stelle(g, KORB, 0, 380);
  for (const o of [bude, buehne, licht, bank, korb]) {
    const vorher = { n: toene.length, p: S.particles.length, s: JSON.stringify(o.state) };
    tippe(g, o);
    assert.ok(toene.length > vorher.n, o.type + ': kein Ton');
    assert.ok(toene.length - vorher.n <= 3, o.type + ': höchstens drei Töne je Tippen');
    assert.ok(JSON.stringify(o.state) !== vorher.s || S.particles.length > vorher.p, o.type + ': keine sichtbare Reaktion');
  }
  // Durchwechseln: Puppen, Vorhang, Scheinwerferfarben, Kissen
  assert.strictEqual(bude.state.figur, 1);
  assert.ok(bude.state.open > 1);
  tippe(g, bude);
  assert.strictEqual(bude.state.figur, 2);
  assert.strictEqual(buehne.state.on, true);
  tippe(g, buehne);
  assert.strictEqual(buehne.state.on, false);
  const farben = [licht.state.farbe];
  for (let i = 0; i < 4; i++) { tippe(g, licht); farben.push(licht.state.farbe); }
  assert.deepStrictEqual(farben, [1, 2, 3, 4, 0]);
  assert.strictEqual(licht.state.on, false, 'nach Lila wieder aus');
  assert.strictEqual(bank.state.variant, 1);
  assert.strictEqual(korb.state.figur, 1);
});

test('Puppentheater: Stück in Takten mit Bildblasen, Verbeugung, Applaus, Konfetti, Freundschaft', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, k = K(g);
  const toene = klaenge(g);
  const bude = stelle(g, BUDE, 0, 300);
  const kind = figur(g, 'kind'), papa = figur(g, 'papa');
  const ereignisse = [];
  PS.on(T('vorstellung'), (e) => ereignisse.push(e.art + ':' + e.zuschauer));
  kind.item = T('igel');                                       // mit eigener Handpuppe in die Bude
  const u = def(g).types[BUDE].use;
  u.start(S, kind, bude);
  assert.strictEqual(bude.state._spiel, 1);
  assert.strictEqual(bude.state._a, 4, 'die Puppe aus der Hand spielt mit');
  assert.notStrictEqual(bude.state._b, bude.state._a);
  assert.ok(toene.indexOf(T('stage_fanfare')) >= 0);
  const stueck = plain(k.STUECKE[bude.state._stueck]);
  const fx = PS.R.poses[T('puppenspielen')].fx;
  const bilder = [], wer = [];
  for (let i = 0; i < 10; i++) {
    S.time += 1;
    fx.run(S, kind, bude);
    bilder.push(bude.state._bild); wer.push(bude.state._wer);
  }
  assert.deepStrictEqual(bilder.slice(0, 8), stueck, 'Bildblasen folgen dem Stück');
  assert.deepStrictEqual(wer.slice(0, 4), [0, 1, 0, 1], 'die Puppen erzählen abwechselnd');
  assert.deepStrictEqual(wer.slice(8), [2, 2], 'danach verbeugen sich beide');
  // zwei Aufrufe im selben Takt (zwei Spieler) machen es nicht schneller
  const b = bude.state._beat;
  fx.run(S, kind, bude);
  assert.strictEqual(bude.state._beat, b);
  // Publikum: Papa schaut zu
  papa._buehne = { schaut: bude.id, nummer: 0, klatsch: 0 };
  papa.needs.fun = 30;
  const p0 = S.particles.length;
  u.end(S, kind, bude, false);
  assert.strictEqual(bude.state._spiel, 0);
  assert.strictEqual(S.ext[ID].vorstellungen, 1);
  assert.ok(S.particles.slice(p0).some((p) => p.kind === T('konfetti')), 'Konfetti');
  assert.ok(toene.indexOf(T('stage_applause')) >= 0, 'Applaus');
  assert.ok(papa._buehne.klatsch > papa.anim, 'Papa klatscht');
  assert.ok(papa.needs.fun > 30);
  assert.deepStrictEqual(ereignisse, ['start:0', 'ende:1']);
  g.check();
});

test('Bühne: Tanzen bei Musik, sonst Nummern der Reihe nach; Scheinwerfer gehen mit an und wieder aus', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, k = K(g);
  const buehne = stelle(g, BUEHNE, 0, 300), licht = stelle(g, LICHT, 0, 360);
  const radio = S.objects.find((o) => o.type === 'radio');
  const mama = figur(g, 'mama');
  const u = def(g).types[BUEHNE].use;
  radio.state.on = true;
  u.start(S, mama, buehne);
  assert.strictEqual(mama._buehne.nummer, 0, 'Radio an: tanzen');
  assert.strictEqual(licht.state.on, true, 'Scheinwerfer geht mit an');
  assert.strictEqual(licht.state._auto, 1);
  assert.strictEqual(buehne.state.on, true, 'Vorhang offen');
  // Nummer-Effekte rufen keinen Fehler und erzeugen etwas Sichtbares
  const fx = PS.R.poses[T('auftritt')].fx;
  for (let nr = 0; nr < 7; nr++) { mama._buehne.nummer = nr; const p0 = S.particles.length; fx.run(S, mama, buehne); assert.ok(S.particles.length > p0, 'Nummer ' + nr); }
  u.end(S, mama, buehne, false);
  assert.ok(buehne.state._finZ != null, 'Vorhang fällt und geht wieder auf');
  // nach der Verbeugung geht das automatische Licht wieder aus; der Scheinwerfer zeigt zur Bühne
  S.time += 5;
  def(g).tickSlow(S);
  assert.strictEqual(licht.state.on, false);
  assert.strictEqual(licht.state._seite, -1);
  // ohne Musik: der Reihe nach
  radio.state.on = false;
  const nummern = [];
  for (let i = 0; i < 4; i++) {
    u.start(S, mama, buehne); nummern.push(mama._buehne.nummer); u.end(S, mama, buehne, true);
  }
  assert.deepStrictEqual(nummern.slice().sort(), [0, 1, 2, 3]);
  assert.ok(!k.musikDa(S, buehne));
});

test('Zuschauen: freie Figuren wollen zur laufenden Vorstellung, nicht ohne Vorstellung oder mit Elternschalter aus', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const bude = stelle(g, BUDE, 0, 300);
  const papa = figur(g, 'papa'), kind = figur(g, 'kind');
  const a = PS.R.actions[T('zuschauen')];
  const ctx = { objects: S.objects, chars: S.chars, pets: [] };
  assert.strictEqual(a.plan(S, papa, ctx), null, 'ohne Vorstellung');
  def(g).types[BUDE].use.start(S, kind, bude);
  bude.occ = [kind.id, null];
  const plan = a.plan(S, papa, ctx);
  assert.ok(plan && plan.target === bude.id && plan.score > 0);
  assert.strictEqual(a.plan(S, kind, ctx), null, 'wer spielt, schaut nicht zu');
  // Bank in der Nähe: Zuschauen auf der Bank macht mehr Spaß
  const bank = stelle(g, BANK, 0, 340);
  const bu = def(g).types[BANK].use;
  assert.ok(bu.appeal(S, papa, bank) > 1 && bu.rateMod(S, papa, bank) > 1);
  PS.Settings.set(ID, 'zuschauen', false);
  assert.strictEqual(a.plan(S, papa, ctx), null, 'Elternschalter aus');
  PS.Settings.set(ID, 'zuschauen', true);
  // Vorführen (Rad): plant eine freie Figur in der Nähe
  papa.level = kind.level = 0; papa.x = 200; kind.x = 230; papa.mode = 'idle'; kind.mode = 'idle';
  const v = PS.R.actions[T('vorfuehren')].plan(S, kind, ctx);
  assert.ok(v && v.target === 'papa');
  // im Rad nur mit Bühne oder Puppentheater bis 160 px (oder im Kostüm, verkleiden fehlt hier)
  const when = PS.R.actions[T('vorfuehren')].ring.when;
  assert.strictEqual(when(S, kind, papa), true, 'Puppentheater bei x 300');
  kind.x = 470;
  assert.strictEqual(when(S, kind, papa), false, 'zu weit weg');
  kind.level = 1; kind.x = 300;
  assert.strictEqual(when(S, kind, papa), false, 'anderes Stockwerk');
});

// Zustände, die die Zeichenwege abdecken (Puppen im Stück, nach dem Antippen, Vorhang-Fahrt, Finale)
const ZUSTAENDE = {
  [BUDE]: [{}, { open: 1, figur: 2 }, { _spiel: 1, _startZ: 49, _a: 1, _b: 2, _wer: 1, _beatZ: 49.8, _bild: 3 }, { _spiel: 1, _wer: 2, _beatZ: 49.9 }],
  [BUEHNE]: [{}, { on: true }, { _spiel: 1 }, { _finZ: 49.6 }, { on: true, _tapZ: 49.8 }],
  [LICHT]: [{}, { on: true, farbe: 3, _seite: -1 }],
  [BANK]: [{ variant: 3 }],
  [KORB]: [{ open: 1, figur: 4 }],
};

test('Zeichnen: alle Zustände, Posen und Render-Hooks ohne NaN und Zufall, im Budget', () => {
  // HD: mit Bildern zeichnet jedes Ding nur drawImage (Bild, Puppen, Vorderseite), ohne Bilder (art: false) wie bisher
  for (const mitBild of [true, false]) zeichnenPruefen(mitBild ? spiel() : H.game({ packs: [ID], seed: 1, art: false }), mitBild);
});

function zeichnenPruefen(g, mitBild) {
  const PS = g.PS, S = g.S;
  S.time = 50;
  const zustaende = ZUSTAENDE;
  const objekte = [];
  for (const type of TYPEN) {
    for (const st of zustaende[type]) {
      const r = g.draw(type, { state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, plain(PS.R.types[type].state || {}), st) });
      assert.strictEqual(r.nan, 0, type);
      assert.strictEqual(r.rngCalls, 0, type);
      if (mitBild) {
        assert.strictEqual(r.fillRect, 0, type + ': ' + r.fillRect + ' Rechtecke trotz Bild');
        assert.ok(r.drawImage >= 1 && r.drawImage <= 12, type + ': ' + r.drawImage + ' Bilder');
        assert.deepStrictEqual(r.missing, [], type);
      } else {
        assert.strictEqual(r.drawImage, 0, type + ': ohne Bilddaten keine Bilder');
        assert.ok(r.fillRect <= 90, type + ': ' + r.fillRect + ' Rechtecke');
      }
    }
    objekte.push(stelle(g, type, 0, 220 + objekte.length * 50, zustaende[type][zustaende[type].length - 1]));
  }
  // Render-Hooks bei Tag und Nacht
  for (const clock of [0.3, 0.85]) {
    S.clock = clock;
    for (const h of PS.R.render) {
      if (h.id.indexOf(ID + ':') !== 0) continue;
      const cc = PS.Debug.countingContext();
      const r0 = PS.U.rngCalls();
      PS.Art.begin(cc, H.VIEW);
      h.draw(PS.Art, S, { loc: 'zuhause', camX: 0, viewW: 504, H: 216 });
      assert.strictEqual(cc.counts.nan, 0, h.id);
      assert.strictEqual(PS.U.rngCalls(), r0, h.id + ': Zufall');
      assert.ok(cc.counts.fillRect <= 300, h.id + ': ' + cc.counts.fillRect);
      assert.strictEqual(cc._alpha, 1, h.id + ': globalAlpha zurück auf 1');
      assert.notStrictEqual(cc.globalCompositeOperation, 'lighter', h.id + ': Mischmodus zurück');
    }
  }
  // Konfetti und Posen (ohne Kern-Pipeline: Funktionen direkt)
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, H.VIEW);
  PS.R.particles[T('konfetti')](PS.Art, { t: 0.3, seed: 0.42, kind: T('konfetti') }, 10, 10);
  assert.ok(cc.counts.fillRect + (cc.counts.drawImage || 0) <= 3);
  assert.strictEqual(cc.counts.drawImage || 0, mitBild ? 1 : 0, 'Konfetti als Bild');
  const c = figur(g, 'mama');
  const r0 = PS.U.rngCalls();
  for (let nr = 0; nr < 7; nr++) {
    c._buehne = { nummer: nr, klatsch: c.anim + 1 };
    for (const p of ['auftritt', 'sitzschauen', 'verbeugung', 'handpuppe']) {
      const ps = PS.R.poses[T(p)];
      for (const t of [0, 0.4, 1.3]) {
        if (ps.arms) { const a = ps.arms(t, c); assert.ok(Array.isArray(a) && a.length === 2); }
        if (ps.bob) assert.ok(isFinite(ps.bob(t, c)));
        if (typeof ps.face === 'function') assert.ok(typeof ps.face(c, S) === 'string');
      }
    }
  }
  for (const i of Object.keys(PS.R.items).filter((x) => x.indexOf(ID + ':') === 0)) PS.R.items[i].draw(20, 40, 1);
  assert.strictEqual(PS.U.rngCalls(), r0, 'Posen und Hand-Dinge rufen keinen Zufall auf');
}

// HD (plan/04 §5, §9): jedes Ding zeichnet über sprite, ohne fehlende Frames (drawImage-Protokoll des Prüfstands);
// Puppen, Leucht-Bilder, Bildblasen, Handpuppen, Posen-Zusätze, Konfetti und Symbole nehmen die Bilder; jeder Frame
// in art/buehne.json wird von irgendeinem Zeichenweg erreicht.
test('HD: jedes Ding über sprite ohne fehlende Frames, Stufen richtig, alle Frames des Blatts erreichbar', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const Sp = PS.Sprites;
  const blatt = require('../../src/packs/62-buehne/art/buehne.json');
  const alle = Object.keys(blatt.frames);
  for (const n of alle) assert.ok(Sp.drawable(n), n + ' ist geladen');
  const m0 = H.missingNow(PS);
  const erreicht = new Set();
  const view = { loc: 'zuhause', camX: 0, viewW: 504, H: 216 };
  // Zähl-Kontext mit Namen: fn zeichnen, gezeichnete Frames merken
  function mit(fn) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    fn(cc);
    for (const n of cc.sprites) erreicht.add(n);
    return cc;
  }
  const base = (type, st) => Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, plain(PS.R.types[type].state || {}), st);
  // Ding im Zustand st zeichnen: erstes Bild = erwartet, keine Rechtecke, höchstens 12 Bilder
  function bild(type, st, erwartet, extra) {
    const r = g.draw(type, { state: base(type, st) });
    const wo = type + ' ' + JSON.stringify(st);
    assert.deepStrictEqual(r.missing, [], wo);
    assert.strictEqual(r.fillRect, 0, wo + ': Rechtecke');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' Bilder');
    assert.strictEqual(r.sprites[0], erwartet, wo);
    for (const n of extra || []) assert.ok(r.sprites.includes(n), wo + ': ' + n + ' fehlt in ' + r.sprites.join(', '));
    for (const n of r.sprites) erreicht.add(n);
    return r;
  }
  S.time = 50;
  // Puppentheater: Vorhang zu (ohne Puppen), halb und offen mit Puppe und Vorderseite, im Stück zwei Puppen
  assert.deepStrictEqual(bild(BUDE, {}, BUDE).sprites, [BUDE]);
  bild(BUDE, { open: 0.2, figur: 1 }, BUDE + '.halb', [T('puppe.prinzessin'), BUDE + '.halb.vorn']);
  bild(BUDE, { open: 1, figur: 0 }, BUDE + '.offen', [T('puppe.drache'), BUDE + '.offen.vorn']);
  const stueck = bild(BUDE, { _spiel: 1, _startZ: 40, _a: 3, _b: 4, _wer: 2, _beatZ: 49.9 }, BUDE + '.offen');
  assert.deepStrictEqual(stueck.sprites, [BUDE + '.offen', T('puppe.oma'), T('puppe.igel'), BUDE + '.offen.vorn'], 'Tuch, Puppen, Vorderseite');
  // Bühne: Vorhangstufen beim Auf- und Zuziehen (_tapZ), Rampenlicht an bei on oder im Spiel
  const stufen = ['', '.halbzu', '.halboffen', '.offen'];
  [[0.45, 0], [0.3, 1], [0.15, 2], [0.05, 3]].forEach(([dt, k]) => {
    bild(BUEHNE, { on: false, _tapZ: S.time - dt }, k ? BUEHNE + stufen[k] : BUEHNE);
    bild(BUEHNE, { on: true, _tapZ: S.time - (0.5 - dt) }, (k ? BUEHNE + stufen[k] : BUEHNE + '.zu') + '.an');
  });
  bild(BUEHNE, { _spiel: 1 }, BUEHNE + '.offen.an');
  bild(BUEHNE, { _spiel: 1, _finZ: S.time - 0.8 }, BUEHNE + '.zu.an');
  // Scheinwerfer: aus und vier Farben, Linse rechts oder links
  ['', '.warm', '.rosa', '.tuerkis', '.lila'].forEach((f, farbe) => {
    for (const links of [false, true]) bild(LICHT, { on: farbe > 0, farbe, _seite: links ? -1 : 1 }, LICHT + f + (links ? '.links' : ''));
  });
  bild(LICHT, { on: true, farbe: 0 }, LICHT + '.warm');
  // Bank: vier Kissenfarben (im Kreis)
  for (let v = 0; v < 6; v++) bild(BANK, { variant: v }, v % 4 ? BANK + '.v' + (v % 4) : BANK);
  // Korb: Puppe hüpft heraus (mit und ohne offenen Mund), der Korb liegt davor
  for (const t of [50, 50.25]) {
    S.time = t;
    for (let i = 0; i < 5; i++) {
      const r = bild(KORB, { open: 1, figur: i }, KORB);
      assert.strictEqual(r.drawImage, 3, 'Korb, Puppe, Korb');
    }
  }
  S.time = 50;
  assert.deepStrictEqual(bild(KORB, {}, KORB).sprites, [KORB]);
  // Leucht-Bilder (glowSprite) nachts: der Kern-Glanzdurchgang zeichnet Linse und Rampenlichter als Bild
  S.clock = 0.9;
  const licht = stelle(g, LICHT, 0, 220), buehne = stelle(g, BUEHNE, 0, 300, { on: true });
  for (let farbe = 1; farbe <= 4; farbe++) {
    for (const seite of [1, -1]) {
      Object.assign(licht.state, { on: true, farbe, _seite: seite });
      const cc = mit(() => PS.Render.glow(S, Object.assign({ night: true }, view)));
      assert.ok(cc.sprites.includes(PS.R.types[LICHT].glowSprite(licht, S)), 'Linse leuchtet');
      assert.ok(cc.sprites.includes(T('buehne.glanz')), 'Rampenlichter leuchten');
      // Linse und Rampenlichter als Bild; Code bleiben nur Lichtkegel und weicher Schein (globalAlpha, type.glow)
      assert.ok(cc.counts.fillRect <= 16, 'Glanz: nur Kegel und Schein als Rechtecke: ' + cc.counts.fillRect);
    }
  }
  licht.state.on = false; buehne.state.on = false;
  assert.strictEqual(PS.R.types[LICHT].glowSprite(licht, S), null);
  assert.strictEqual(PS.R.types[BUEHNE].glowSprite(buehne, S), null);
  // type.glow (spielbar-3, statt Glanz-Hook): nur Kegel und Schimmer (Code); Linse und Rampe kommen als Bild
  Object.assign(licht.state, { on: true, farbe: 2 }); buehne.state.on = true;
  const hook = (id) => PS.R.render.find((h) => h.id === T(id));
  const glanz = mit(() => {
    for (const o of [licht, buehne]) { const r = PS.Loc.of(o).objRect(o); PS.R.types[o.type].glow(r.x, r.y, r.w, r.h, o.state, S, o); }
  });
  assert.ok(glanz.counts.fillRect <= 11, 'Kegel (9) und zwei Schimmer: ' + glanz.counts.fillRect);
  S.clock = 0.3;
  // Bildblasen mit allen zehn Bildern
  const bude = stelle(g, BUDE, 0, 400, { _spiel: 1, _wer: 0 });
  for (let b = 0; b < 10; b++) {
    Object.assign(bude.state, { _bild: b, _beatZ: S.time - 0.3 });
    const cc = mit(() => hook('blasen').draw(PS.Art, S, view));
    assert.ok(cc.sprites.includes(T('blase')) && cc.sprites.includes('icon.' + T('bild_' + K(g).BILDER[b])), 'Blase mit Bild ' + b);
    assert.strictEqual(cc.counts.fillRect, 0, 'Blase als Bild');
  }
  // Rad-Symbol, Handpuppen (auch gespiegelt), Posen-Zusätze, Konfetti in allen Farben und beiden Lagen
  mit(() => PS.Art.icon(PS.R.actions[T('vorfuehren')].ring.icon, 0, 0));
  for (const id of PS.Packs.api(ID).puppen()) {
    assert.strictEqual(PS.R.items[id].sprite, 'item.' + id);
    for (const dir of [1, -1]) {
      const cc = mit(() => PS.R.items[id].draw(20, 40, dir));
      assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], id);
    }
  }
  const mama = figur(g, 'mama');
  for (const nr of [1, 2]) {
    mama._buehne = { nummer: nr };
    const cc = mit(() => PS.R.poses[T('auftritt')].overlay(S, mama, { handR: { x: 30, y: 50 } }));
    assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], 'Pose ' + nr);
  }
  for (let k = 0; k < 6; k++) {
    for (const t of [0, 0.125]) {
      const cc = mit(() => PS.R.particles[T('konfetti')](PS.Art, { t, seed: (k + 0.5) / 6, kind: T('konfetti') }, 10, 10));
      assert.deepStrictEqual([cc.counts.drawImage, cc.counts.fillRect], [1, 0], 'Konfetti ' + k);
    }
  }
  assert.deepStrictEqual(H.missingSince(PS, m0), [], 'keine fehlenden Frames');
  assert.deepStrictEqual(alle.filter((n) => !erreicht.has(n)), [], 'jeder Frame wird gezeichnet');
});

test('Spielstand und Elternfälle: sanitize säubert Unsinn, ohne optionale Packs und mit Geld „aus“ gratis', () => {
  const g = spiel();
  const PS = g.PS, S = g.S, san = def(g).save.sanitize;
  for (const junk of [undefined, null, 7, 'x', [], { vorstellungen: 'viel' }, { vorstellungen: -3 }, { vorstellungen: NaN }]) {
    assert.deepStrictEqual(plain(san(junk, 0, S)), { vorstellungen: 0 });
  }
  assert.deepStrictEqual(plain(san({ vorstellungen: 4.7, fremd: 1 }, 1, S)), { vorstellungen: 4 });
  // ohne verkleiden/musik/kita: weiche Teile still, Nummern laufen
  for (const p of ['verkleiden', 'musik', 'kita']) assert.strictEqual(PS.Packs.api(p), null);
  const buehne = stelle(g, BUEHNE, 0, 300);
  assert.ok(K(g).nummerFuer(S, buehne, figur(g, 'kind')) >= 0);
  // Geld: ohne Anbieter (oder „Geld aus“) ist alles gratis, nie negativ
  assert.strictEqual(PS.Wallet.enabled(S), false);
  for (const t of TYPEN) { assert.ok(PS.Wallet.price(t) > 0); assert.strictEqual(PS.Wallet.canPay(S, PS.Wallet.price(t)), true); }
  assert.strictEqual(PS.Wallet.value(S, T('drache'), null), 2);
  // 10 Minuten Spiel mit dem Pack: Invarianten (Spielstand hin und zurück: Vertragstest 2 und unten ab v2)
  spiel(11).run(600).check();
});

// ---------------------------------------------------------------------------
// Mit dem echten Kern (Cmd, Autonomie, Hand-Dinge, Spielstand v2)
test('Kern: Cmd.tapObj nutzt die Funktions-Tipps des Packs', () => {
  const g = spiel();
  const bude = stelle(g, BUDE, 0, 300);
  g.PS.Sim.Cmd.tapObj(g.S, bude);
  assert.strictEqual(bude.state.figur, 1);
  assert.ok(bude.state.open > 1);
});

test('Kern: Zuschauer kommen von selbst, klatschen am Ende, die Spielerin verbeugt sich', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  const bude = stelle(g, BUDE, 0, 300);
  const kind = figur(g, 'kind'), papa = figur(g, 'papa');
  for (const c of S.chars) for (const nd in c.needs) c.needs[nd] = 90;
  assert.ok(PS.Sim.Cmd.use(S, kind, bude));
  for (let i = 0; i < 40 && !bude.state._spiel; i++) g.run(1);
  assert.strictEqual(bude.state._spiel, 1);
  assert.ok(g.rank(papa).some((p) => p.id === T('zuschauen')));
  PS.Sim.Autonomy.runAction(S, papa, T('zuschauen'), bude.id, {});
  g.run(25);
  assert.ok(S.ext[ID].vorstellungen >= 1);
  g.check();
});

test('Kern: Vorführen ohne Bühne – Effekte kommen über fx.noObj im Takt, die Zuschauerin klatscht mit', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.3;
  for (const c of S.chars) for (const nd in c.needs) c.needs[nd] = 90;
  const kind = figur(g, 'kind'), papa = figur(g, 'papa');
  kind.level = papa.level; kind.x = papa.x + 18;                 // gleich da, Papa ist noch frei
  // fx-Aufrufe zählen: der Kern liest run bei jedem Takt neu
  const zaehle = (pose) => {
    const fx = PS.R.poses[T(pose)].fx, run = fx.run, aufrufe = [];
    fx.run = function (S2, c, o) { aufrufe.push([c.id, o]); return run.apply(this, arguments); };
    return aufrufe;
  };
  const auftritt = zaehle('auftritt'), sitz = zaehle('sitzschauen');
  assert.ok(PS.Packs.api(ID).vorfuehren(S, kind, papa));
  for (let i = 0; i < 80 && kind.mode !== 'busy'; i++) g.run(0.1);
  assert.strictEqual(kind.busy && kind.busy.action, T('vorfuehren'));
  g.run(4.5);
  const vonKind = auftritt.filter((a) => a[0] === 'kind');
  assert.ok(vonKind.length >= 4, 'Takt etwa alle 0,8 s: ' + vonKind.length);
  assert.ok(vonKind.every((a) => a[1] === null), 'ohne Objekt');
  assert.ok(sitz.some((a) => a[0] === 'papa' && a[1] === null), 'Papa sitzt und schaut zu (fx ohne Objekt)');
  // tickSlow treibt den Auftritt nicht mehr zusätzlich an
  const n = auftritt.length;
  def(g).tickSlow(S);
  assert.strictEqual(auftritt.length, n);
  g.check();
});

test('Nachtleuchten: Scheinwerfer und Rampenlicht über den Kern-Durchgang glow, nur nachts', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.time = 50;
  const buehne = stelle(g, BUEHNE, 0, 200, { on: true }), licht = stelle(g, LICHT, 0, 260, { on: true, farbe: 2 });
  stelle(g, LICHT, 0, 330);                                      // aus: leuchtet nicht
  def(g).tickSlow(S);
  assert.strictEqual(licht.state._seite, -1, 'zeigt zur Bühne');
  for (const t of [BUEHNE, LICHT]) assert.strictEqual(typeof PS.R.types[t].glow, 'function', t);
  const nacht = (night, ein) => {
    buehne.state.on = licht.state.on = ein;
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, H.VIEW);
    const n = PS.Render.glow(S, { loc: 'zuhause', camX: 0, viewW: 554, night });
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(cc._alpha, 1, 'globalAlpha zurück auf 1');
    assert.notStrictEqual(cc.globalCompositeOperation, 'lighter', 'Mischmodus zurück');
    return { n, rects: cc.counts.fillRect, img: cc.counts.drawImage || 0 };
  };
  const an = nacht(true, true), aus = nacht(true, false), tag = nacht(false, true);
  // HD: Linse und Rampe als Leuchtbild (glowSprite, je ein drawImage), Kegel und Schein als Rechtecke
  assert.ok(an.n >= 3 && an.rects >= 8 && an.img >= 2, 'nachts leuchten Kegel, Linse und Rampe: ' + an.rects + '/' + an.img);
  assert.strictEqual(aus.rects + aus.img, 0, 'ausgeschaltet bleibt es dunkel');
  assert.strictEqual(tag.n, 0, 'bei Tag zeichnet der Kegel-Hook');
  // ein ganzes Nachtbild ohne NaN
  S.clock = 0.85;
  buehne.state.on = licht.state.on = true;
  assert.strictEqual(g.draw('state').nan, 0);
});

test('Kern: Figur auf den Korb ziehen gibt Handpuppen der Reihe nach', () => {
  const g = spiel();
  const korb = stelle(g, KORB, 0, 300);
  const kind = figur(g, 'kind');
  const receive = def(g).types[KORB].receive;
  assert.strictEqual(receive(g.S, korb, kind), true);
  assert.strictEqual(kind.item, T('prinzessin'));
  assert.strictEqual(receive(g.S, korb, kind), true);
  assert.strictEqual(kind.item, T('froschkoenig'), 'getauscht, nicht verloren');
});

test('Kern: Spielstand v2 – Dinge und Pack-Daten bleiben auch über ein Laden ohne das Pack erhalten', () => {
  const g = spiel();
  const licht = stelle(g, LICHT, 0, 300, { on: true, farbe: 3 });
  g.S.ext[ID].vorstellungen = 5;
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload({});
  assert.strictEqual(wieder.S.ext[ID].vorstellungen, 5);
  assert.strictEqual(wieder.PS.Sim.findObj(wieder.S, licht.id).state.farbe, 3);
});
