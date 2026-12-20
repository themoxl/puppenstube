// Tests für das Pack „Gute Nacht & Sterne“ (sternenhimmel). Schlank nach Elternwunsch: Registrierung,
// Benutzen über Cmd.use, Antippen, eigene Aktionen über walkTo/busy, Render-Hooks, sanitize, Spielstand,
// Platzierungen, ohne optionale Packs. HD: jeder Typ über sein Bild, Hooks/Posen/Mütze/Partikel/Sticker als Bilder.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'sternenhimmel';
const T = (k) => ID + ':' + k;

function spiel(seed) { return H.game({ packs: [ID], seed: seed || 1 }); }
function def(g) { return g.PS.Packs.def(ID); }
function api(g) { return g.PS.Packs.api(ID); }

function stelle(g, type, level, x, st) {
  const o = g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
  Object.assign(o.state, st || {});
  return o;
}
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); r.cx = r.x + r.w / 2; return r; }
function tippen(g, o) { g.PS.R.types[o.type].tap(g.S, o, rect(g, o)); }
function abend(g) { g.S.clock = g.PS.Cal.at(g.S, 19, 0); }
const pyjama = (PS) => PS.Sim.outfits().findIndex((o) => o && o.style === 'pyjama');

test('Pack aktiviert: Typen, Posen, Klänge, Rad-Eintrag „vorlesen“ mit Symbol', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Packs.has(ID));
  assert.strictEqual(PS.Packs.errors().length, 0, JSON.stringify(PS.Packs.errors()));
  for (const k of ['sternenprojektor', 'nachttisch', 'spieluhr', 'teleskop', 'nachtlicht', 'ueberraschung']) assert.ok(PS.R.types[T(k)], k);
  for (const k of ['night_lullaby', 'night_shooting_star', 'night_owl_hoo', 'night_page']) assert.ok(PS.audio.has(T(k)), k);
  const ring = PS.R.actions[T('vorlesen')].ring;
  assert.ok(ring && PS.R.icons[ring.icon]);
  assert.strictEqual(PS.R.types[T('teleskop')].skill, 'lernen');
});

test('Cmd.use: Teleskop macht Spaß, Bilderbuch am Nachttisch gibt Energie', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const tele = stelle(g, T('teleskop'), 1, 166);
  const tisch = stelle(g, T('nachttisch'), 1, 93);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  kind.needs.fun = 30;
  mama.needs.energy = 30;
  assert.ok(PS.Sim.Cmd.use(S, kind, tele));
  assert.ok(PS.Sim.Cmd.use(S, mama, tisch));
  g.run(30);
  assert.ok(kind.needs.fun > 50, 'Spaß ' + kind.needs.fun);
  assert.ok(mama.needs.energy > 40, 'Energie ' + mama.needs.energy);
  g.check();
});

test('Antippen: Sterne an/aus, Nachtlicht, Buch blättert, Spieluhr spielt, Teleskop wechselt, Überraschung', () => {
  const g = spiel();
  const S = g.S;
  const p = stelle(g, T('sternenprojektor'), 1, 252);
  const l = stelle(g, T('nachtlicht'), 1, 150);
  const b = stelle(g, T('nachttisch'), 1, 93);
  const u = stelle(g, T('spieluhr'), 1, 252);
  const t = stelle(g, T('teleskop'), 1, 166);
  const n0 = S.particles.length;
  tippen(g, p); assert.strictEqual(p.state.on, true);
  tippen(g, p); assert.strictEqual(p.state.on, false);
  const vorher = l.state.on;
  tippen(g, l); assert.strictEqual(l.state.on, !vorher);
  tippen(g, b); assert.ok(b.state.open > 0); assert.strictEqual(b.state.seite, 1);
  tippen(g, u); assert.ok(u.state.bis > S.time);
  tippen(g, t); tippen(g, t);
  assert.strictEqual(t.state.motiv, 2);
  assert.ok(t.state.zeig > S.time);
  assert.ok(S.particles.length > n0, 'Antippen zeigt Partikel');
  // Teleskop nachts: Sternbild-Sticker
  S.clock = 0.85;
  tippen(g, t);
  assert.ok(S.ext[ID].sterne.includes('boot'));
  // Überraschung: auspacken, dann funkelnd weg
  const ue = stelle(g, T('ueberraschung'), 1, 270);
  tippen(g, ue);
  assert.strictEqual(ue.state.leer, true);
  assert.ok(S.ext[ID].sterne.includes('sternschnuppe'));
  tippen(g, ue);
  assert.ok(!S.objects.includes(ue));
  g.check();
});

test('Abendritual über walkTo/busy: Zähne, Schlafanzug, Geschichte, Licht aus, Sterne an, Bett; morgens Mütze ab', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const p = S.objects.find((o) => o.type === T('sternenprojektor'));
  const lampe = S.objects.find((o) => o.id === 'deckenlampe_kinder');
  lampe.state.on = true;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  const A = PS.R.actions[T('abendritual')];
  S.clock = 0.3;
  assert.strictEqual(A.plan(S, kind, {}), null, 'tagsüber kein Ritual');
  abend(g);
  assert.strictEqual(A.plan(S, mama, {}), null, 'nur Kinder');
  for (const k of Object.keys(kind.needs)) kind.needs[k] = 90;
  assert.strictEqual(g.rank(kind)[0].id, T('abendritual'), 'abends steht das Ritual oben');
  const tagOutfit = kind.look.outfit;
  assert.ok(PS.Sim.Autonomy.runAction(S, kind, T('abendritual'), null, {}));
  g.run(60);
  const cd = kind.ext[ID], tag = PS.Cal.day(S);
  assert.strictEqual(cd.muetze, true);
  assert.strictEqual(cd.zaehne, tag);
  assert.strictEqual(cd.geschichte, tag);
  assert.strictEqual(kind.look.outfit, pyjama(PS));
  assert.strictEqual(p.state.on, true, 'Projektor dreht sich');
  assert.strictEqual(lampe.state.on, false, 'Licht aus');
  assert.ok(api(g).schlaeft(kind), 'Kind schläft');
  assert.strictEqual(A.plan(S, kind, {}), null, 'einmal je Abend');
  g.check();
  // morgens
  def(g).on.dayStart({ S, day: tag + 1 });
  assert.strictEqual(cd.muetze, false);
  assert.strictEqual(kind.look.outfit, tagOutfit);
});

test('Vorlesen: abends wählt ein Großer ein Kind; Rad nur zur Gute-Nacht-Zeit', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  const A = PS.R.actions[T('vorlesen')];
  S.clock = 0.3;
  assert.ok(!A.ring.when(S, mama, kind), 'tagsüber nicht im Rad');
  abend(g);
  assert.ok(A.ring.when(S, mama, kind));
  assert.ok(!A.ring.when(S, mama, papa), 'nur für Kinder');
  kind.mode = 'idle';
  const plan = A.plan(S, mama, { chars: S.chars });
  assert.ok(plan && plan.target === 'kind');
  assert.strictEqual(A.plan(S, kind, { chars: S.chars }), null, 'Kinder lesen nicht vor');
  assert.ok(PS.Sim.Autonomy.runAction(S, mama, T('vorlesen'), 'kind', {}));
  g.run(30);
  assert.strictEqual(kind.ext[ID].geschichte, PS.Cal.day(S));
  assert.strictEqual(A.plan(S, mama, { chars: S.chars }), null, 'heute schon vorgelesen');
  g.check();
});

test('Sternschnuppe: Wunsch gemerkt, morgens Überraschung im Haus', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.85;
  assert.ok(api(g).schnuppe(S));
  assert.strictEqual(S.ext[ID].wunsch, true);
  assert.strictEqual(S.ext[ID].schnuppen, 1);
  def(g).on.dayStart({ S, day: 1 });
  assert.ok(S.objects.some((o) => o.type === T('ueberraschung')));
  assert.strictEqual(S.ext[ID].wunsch, false);
  g.check();
});

test('Render-Hooks nachts: Sterne, Eule, Schein, Glühwürmchen, Blasen – ohne NaN, Zufall, im Budget', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.85; S.time = 100.3;
  stelle(g, T('sternenprojektor'), 1, 252, { on: true });
  stelle(g, T('nachtlicht'), 1, 150, { on: true });
  stelle(g, T('ueberraschung'), 0, 210);
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.Cmd.use(S, kind, S.objects.find((o) => o.id === 'kinderbett')));
  g.run(4);
  assert.ok(api(g).schlaeft(kind), 'Kind schläft');
  const mama = PS.Sim.findChar(S, 'mama');
  mama._sb = 3; mama._sbT = S.time + 2;
  S._sh = { schnuppe: { t0: S.time - 0.5, fx: 0.6, fy: 20 }, eulT: S.time + 1, schnuppeAt: 0 };
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', L: PS.Loc.get('zuhause'), dl: PS.Cal.daylight(S) };
  let summe = 0;
  for (const h of def(g).render) {
    const cc = PS.Debug.countingContext();
    const r0 = PS.U.rngCalls();
    PS.Art.begin(cc, view);
    h.draw(PS.Art, S, view);
    assert.strictEqual(cc.counts.nan, 0, h.id);
    assert.strictEqual(PS.U.rngCalls(), r0, h.id + ': Zufall beim Zeichnen');
    assert.ok(cc.counts.fillRect <= 300, h.id + ': ' + cc.counts.fillRect);
    assert.strictEqual(cc._alpha, 1, h.id + ': globalAlpha zurück');
    summe += cc.counts.fillRect + cc.counts.drawImage;
  }
  assert.ok(summe > 12, 'es wird etwas gezeichnet (Rechtecke und Bilder): ' + summe);
  // Schlafmütze im Bett und im Stehen
  api(g).schlafanzugAn(S, kind);
  const L = def(g).charLayers[0];
  assert.ok(L.when(kind));
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view);
  L.draw(S, kind, { x: 200, y: 120, hw: 9, hh: 8, headTop: 103, pose: 'lie' });
  L.draw(S, kind, { x: 200, y: 120, hw: 9, hh: 8, headTop: 103, pose: 'idle' });
  assert.ok(cc.counts.fillRect + cc.counts.drawImage > 0 && cc.counts.nan === 0);
});

test('sanitize mit Unsinnsdaten; Spielstand hin und zurück', () => {
  const g = spiel();
  const san = def(g).save.sanitize;
  const s = (d) => JSON.parse(JSON.stringify(san(d)));   // vm-Kontext hat eigene Prototypen
  const leer = { schnuppen: 0, wunsch: false, sterne: [] };
  assert.deepStrictEqual(s(undefined), leer);
  assert.deepStrictEqual(s(null), leer);
  assert.deepStrictEqual(s([1, 2]), leer);
  assert.deepStrictEqual(s({ schnuppen: 'viele', wunsch: 'ja', sterne: 'boot' }), leer);
  assert.deepStrictEqual(s({ schnuppen: -3.7, wunsch: true, sterne: ['boot', 'boot', 7, 'drache', 'mond'] }),
    { schnuppen: 0, wunsch: true, sterne: ['boot', 'mond'] });
  assert.deepStrictEqual(s({ schnuppen: 1e12 }).schnuppen, 1e6);
  api(g).schnuppe(g.S);
  api(g).schlafanzugAn(g.S, g.PS.Sim.findChar(g.S, 'kind'));
  g.run(5);
  g.roundtrip();
});

test('Ohne optionale Packs und mit „Geld aus“: alles gratis, nichts wirft', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  assert.strictEqual(PS.Packs.api('album'), null);
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.ok(PS.Wallet.price(T('teleskop')) > 0, 'Preis steht im Katalog');
  assert.ok(PS.Wallet.canPay(S, PS.Wallet.price(T('teleskop'))));
  const ue = stelle(g, T('ueberraschung'), 1, 270);
  assert.ok(api(g).oeffnen(S, ue, PS.Sim.findChar(S, 'kind')));
  assert.strictEqual(PS.Wallet.balance(S), 0);
  PS.Settings.set(ID, 'ritual', false);
  abend(g);
  assert.strictEqual(PS.R.actions[T('abendritual')].plan(S, PS.Sim.findChar(S, 'kind'), {}), null);
});

test('Traumblasen nur ohne traeume (Entscheidung 19)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.85;
  const kind = PS.Sim.findChar(S, 'kind');
  assert.ok(PS.Sim.Cmd.use(S, kind, S.objects.find((o) => o.id === 'kinderbett')));
  g.run(4);
  const hook = def(g).render.find((h) => h.id === T('blasen'));
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', L: PS.Loc.get('zuhause'), dl: 0 };
  const zaehle = () => {
    const cc = PS.Debug.countingContext();
    PS.Art.begin(cc, view);
    for (let k = 0; k < 8; k++) { S.time = 100 + k; hook.draw(PS.Art, S, view); }
    return cc.counts.fillRect + cc.counts.drawImage;
  };
  assert.ok(zaehle() > 0, 'ohne traeume: eigene Traumblasen');
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'traeume' ? { traeumt: () => true } : api0(id));
  assert.strictEqual(zaehle(), 0, 'mit traeume: keine eigenen');
  PS.Packs.api = api0;
});

test('Platzierungen nach Belegungsplan; Laden ohne das Pack: Dinge und Daten kommen wieder', () => {
  const g = spiel();
  const ids = Array.from(g.S.objects.filter((o) => o.type.indexOf(ID + ':') === 0), (o) => o.id).sort();
  assert.deepStrictEqual(ids, [T('nachtlicht_treppe'), T('projektor_kinder'), T('spieluhr_kinder')]);
  api(g).schnuppe(g.S);
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].schnuppen, 1);
  assert.ok(wieder.S.objects.some((o) => o.type === T('sternenprojektor')));
});

// ---------------------------------------------------------------------------
// HD-Sprites (plan/04 §5, H2 Teil 2): Bilder aus src/packs/16-sternenhimmel/art/sternenhimmel.json über das
// drawImage-Protokoll des Prüfstands (Schein-Bilder)
const TYPEN = ['sternenprojektor', 'nachttisch', 'spieluhr', 'teleskop', 'nachtlicht', 'ueberraschung'];
const ZUSTAENDE = {
  sternenprojektor: [{ on: false }, { on: true }],
  nachttisch: [{ open: 0 }, { open: 1.6 }, { open: 1.35 }, { open: 1.1 }, { open: 0.3 }],   // Blätterstufen 0–3
  spieluhr: [{ bis: 0 }, { bis: 1e9 }],
  teleskop: [{ zeig: 0 }].concat([0, 1, 2, 3, 4].map((m) => ({ zeig: 1e9, motiv: m }))),
  nachtlicht: [{ on: true }, { on: false }],
  ueberraschung: [{ leer: false }, { leer: true }],
};
// alle Frames des Pack-Blatts (Namen aus dem JSON)
function packFrames() {
  const out = [];
  for (const sh of H.artSheets({ packs: [ID] })) if (sh.pack === ID) out.push(...Object.keys(sh.json.frames));
  return out;
}
// Typen in allen Zuständen, Tag und Nacht, über 5 s Animation; ruft je Ergebnis fn(k, r, wo)
function alleTypen(g, fn) {
  for (const k of TYPEN) for (const st of ZUSTAENDE[k]) for (const night of [false, true]) {
    for (let i = 0; i <= 50; i++) {
      g.S.time = i * 0.1;
      fn(k, g.draw(T(k), { state: st, night }), k + ' ' + JSON.stringify(st) + (night ? ' nachts' : '') + ' t=' + g.S.time.toFixed(1));
    }
  }
}

test('HD: jeder Typ zeichnet über sein Bild (alle Zustände, Tag/Nacht, Animation), ohne fehlende Frames und ohne Rückfall-Code', () => {
  const g = spiel();
  const PS = g.PS;
  assert.ok(PS.Sprites && PS.Sprites.has(T('teleskop')), 'Bilddaten des Packs geladen');
  const gesehen = {};
  for (const k of TYPEN) {
    assert.ok(PS.R.types[T(k)].sprite, k + ': sprite');
    assert.strictEqual(typeof PS.R.types[T(k)].draw, 'function', k + ': draw bleibt als Rückfall (bis H3)');
    gesehen[k] = new Set();
  }
  alleTypen(g, (k, r, wo) => {
    assert.deepStrictEqual(r.missing, [], wo + ': fehlende Frames');
    assert.strictEqual(r.fillRect, 0, wo + ': Rückfall auf Rechtecke');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 12, wo + ': ' + r.drawImage + ' Bilder');
    assert.strictEqual(r.nan + r.rngCalls, 0, wo + ': NaN oder Zufall');
    for (const n of r.sprites) gesehen[k].add(n);
  });
  // jedes Bild des Typs (Zustände, Animationsstufen, Teleskop-Ausschnitte Tag/Nacht) kommt vor
  for (const k of TYPEN) {
    const own = PS.Sprites.names(T(k) + '.').concat(PS.Sprites.has(T(k)) ? [T(k)] : []);
    assert.ok(own.length > 0, k);
    for (const n of own) assert.ok(gesehen[k].has(n), k + ': ' + n + ' wird nie gezeichnet');
  }
  // Bilderblase über dem Buch: Blase und Motiv
  const tisch = gesehen.nachttisch;
  assert.ok(tisch.has(T('blase.bild.1')) && [...tisch].some((n) => n.startsWith(T('motiv.'))), 'Bilderblase am Nachttisch');
});

test('HD: Hooks, Blasen, Posen, Mütze, Partikel, Symbol und Sticker zeichnen Bilder; jedes Bild des Blatts wird erreicht', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  const alle = new Set();
  const m0 = H.missingNow(PS);
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', L: PS.Loc.get('zuhause'), dl: 0 };
  const zeichne = (fn) => {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, view);
    fn(cc);
    assert.strictEqual(cc.counts.nan, 0);
    assert.strictEqual(cc._alpha, 1, 'globalAlpha zurück');
    for (const n of cc.sprites) alle.add(n);
    return cc;
  };
  alleTypen(g, (k, r) => { for (const n of r.sprites) alle.add(n); });
  // Render-Hooks nachts und in der Dämmerung: Sternschnuppe, Eule (wach, zu, ruft), Nachtlicht-Mond, Blasen, Glühwürmchen
  S.clock = 0.85;
  stelle(g, T('nachtlicht'), 1, 150, { on: true });
  stelle(g, T('ueberraschung'), 0, 210);
  const kind = PS.Sim.findChar(S, 'kind'), mama = PS.Sim.findChar(S, 'mama');
  assert.ok(PS.Sim.Cmd.use(S, kind, S.objects.find((o) => o.id === 'kinderbett')));
  g.run(4);
  const hooks = def(g).render, blasen = hooks.find((h) => h.id === T('blasen'));
  for (let i = 0; i < 160; i++) {
    S.time = 200 + i * 0.05;
    mama._sb = i % 12; mama._sbT = S.time + (i % 2 ? 2.15 : 1);
    S._sh = { schnuppe: { t0: S.time - 0.5, fx: 0.6, fy: 20 }, eulT: i % 3 ? S.time + 1 : 0, schnuppeAt: 0 };
    for (const dl of [0, 0.5]) {
      view.dl = dl;
      zeichne(() => { for (const h of hooks) h.draw(PS.Art, S, view); });
    }
  }
  view.dl = 0;
  mama._sbT = 0;
  // Traumblasen über die ganze Traumzeit (Punkt, zwei Punkte, Wolke mit Motiven)
  for (let i = 0; i < 400; i++) { S.time = 300 + i * 0.07; zeichne(() => blasen.draw(PS.Art, S, view)); }
  // Bilderblase mit jedem Motiv
  for (let m = 0; m < 12; m++) { mama._sb = m; mama._sbT = S.time + 1; zeichne(() => blasen.draw(PS.Art, S, view)); }
  mama._sbT = 0;
  // Posen-Overlays
  const F = { x: 100, y: 150, bodyTop: 120, headTop: 104, hh: 8, hw: 9, pose: 'idle' };
  for (const p of ['lesen', 'zaehneputzen']) {
    const cc = zeichne(() => PS.R.poses[T(p)].overlay(S, kind, F));
    assert.strictEqual(cc.counts.fillRect, 0, p + ': Bild statt Rechtecke');
    assert.strictEqual(cc.counts.drawImage, 1, p);
  }
  // Schlafmütze: stehend (sprite für hd/figuren und draw), liegend nur über draw; unbekannte Kopfklasse: Code
  const L = def(g).charLayers[0];
  for (const hw of [8, 9, 10]) {
    const st = Object.assign({}, F, { hw, hh: hw - 1 });
    assert.strictEqual(L.sprite(kind, S, st), 'fig.kopf.k' + hw + '.' + T('schlafmuetze'));
    assert.strictEqual(L.sprite(kind, S, Object.assign({}, st, { pose: 'lie' })), null, 'liegend über draw');
    for (const pose of ['idle', 'lie']) {
      const cc = zeichne(() => L.draw(S, kind, Object.assign({}, st, { pose })));
      assert.strictEqual(cc.counts.fillRect, 0, 'Mütze ' + hw + ' ' + pose + ': Bild');
      assert.strictEqual(cc.counts.drawImage, 1);
    }
  }
  assert.strictEqual(L.sprite(kind, S, Object.assign({}, F, { hw: 7 })), null);
  assert.ok(zeichne(() => L.draw(S, kind, Object.assign({}, F, { hw: 7 }))).counts.fillRect > 0, 'ohne Bild: Code');
  // Partikel (Sternchen) und Symbol (Miteinander-Rad)
  const teil = { particles: [{ kind: T('sternchen'), x: 100.3, y: 100, vx: 0, vy: 0, t: 0.1, life: 1, color: '#fff3b0', g: 0, floor: null, seed: 0.5, loc: 'zuhause' }] };
  assert.strictEqual(zeichne(() => PS.Art.drawParticles(teil, view)).counts.fillRect, 0, 'Sternchen als Bild');
  assert.strictEqual(zeichne(() => PS.Art.icon(T('buch'), 10, 10)).counts.fillRect, 0, 'Symbol als Bild');
  // Sticker (album weich): Anmeldung abfangen und jeden zeichnen
  const reg = [];
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'album' ? { registriere: (d) => reg.push(d) } : api0(id));
  try { def(g).on.activated({ S }); } finally { PS.Packs.api = api0; }
  assert.strictEqual(reg.length, 6);
  for (const d of reg) assert.strictEqual(zeichne(() => d.draw(20, 30, false)).counts.fillRect, 0, d.id + ' als Bild');
  // nichts fehlt; jedes Bild des Blatts wird auf irgendeinem Weg gezeichnet
  assert.deepStrictEqual(H.missingSince(PS, m0), []);
  assert.deepStrictEqual(packFrames().filter((n) => !alle.has(n)), [], 'nie gezeichnete Frames');
});

test('HD: Nachtlicht-Schein ist rund und sitzt um den Mond (fünf Scheiben, keine hellen Kästen)', () => {
  const g = spiel();
  const PS = g.PS, S = g.S;
  S.clock = 0.85; S.time = 50;
  const o = stelle(g, T('nachtlicht'), 1, 150, { on: true });
  const L = PS.Loc.get('zuhause');
  const t = PS.R.types[T('nachtlicht')];
  const y = L.objRect(o).y;
  const view = { camX: 100, viewW: 120, H: 216, extra: 0, loc: 'zuhause', L, dl: 0 };
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, view);
  def(g).render.find((h) => h.id === T('leuchten')).draw(PS.Art, S, view);
  const bilder = cc.log.filter((e) => e.startsWith('I ')).map((e) => {
    const p = e.split(' ');
    return { name: p[1], cx: +p[2] + p[4] / 2, cy: +p[3] + p[5] / 2, a: +p[6] };
  });
  const SCHEIBEN = ['aussen', 'weit', 'mitte', 'nah', 'kern'].map((k) => T('schein.' + k));
  // der eben gestellte Mond: letzter Eintrag nachtlicht.an mit (x, y) des Objekts; davor seine fünf Scheiben
  const im = bilder.map((b) => b.name).lastIndexOf(T('nachtlicht.an'));
  assert.ok(im >= 5, 'Mond im Glanz-Durchgang');
  const mond = bilder[im], scheiben = bilder.slice(im - 5, im);
  assert.deepStrictEqual(Array.from(scheiben, (b) => b.name), SCHEIBEN, 'außen → Kern');   // vm-Arrays: eigene Prototypen
  // Protokoll in logischen px (Zähl-Kontext ohne Kamera): alle Scheiben haben dieselbe Mitte, höchstens 0,5 px
  // neben der Mondmitte (zur Masse der Sichel hin)
  const s0 = scheiben[0];
  for (const b of scheiben) {
    assert.ok(Math.abs(b.cx - s0.cx) < 0.01 && Math.abs(b.cy - s0.cy) < 0.01, b.name + ': gleiche Mitte');
    assert.ok(b.a > 0 && b.a < 0.2, b.name + ': halbdurchsichtig ' + b.a);
  }
  assert.ok(Math.abs(s0.cx - mond.cx) <= 0.51 && Math.abs(s0.cy - mond.cy) <= 0.51,
    'Schein-Mitte ' + s0.cx + ',' + s0.cy + ' um den Mond ' + mond.cx + ',' + mond.cy);
  assert.ok(Math.abs(mond.cx - (o.x + t.w / 2)) < 0.01 && Math.abs(mond.cy - (y + t.h / 2)) < 0.01, 'Mond an seinem Platz');
  for (let i = 1; i < 5; i++) assert.ok(scheiben[i].a >= scheiben[i - 1].a, 'zur Mitte hin heller');
  // keine Rechtecke in Schein-Farbe (der alte Kasten-Schein)
  const warm = PS.C.lightWarm.toLowerCase();
  assert.deepStrictEqual(Array.from(cc.log).filter((e) => !e.startsWith('I ') && e.toLowerCase().includes(warm)), [], 'kein Kasten-Schein');
  assert.strictEqual(cc._alpha, 1, 'globalAlpha zurück');
});

test('HD: ohne Bilddaten zeichnet der alte Code (Mischbetrieb)', () => {
  const g = H.game({ packs: [ID], seed: 1, art: false });
  const PS = g.PS;
  for (const k of TYPEN) {
    const r = g.draw(T(k));
    assert.ok(r.fillRect > 0 && r.drawImage === 0, k + ': ' + r.fillRect + ' Rechtecke, ' + r.drawImage + ' Bilder');
    assert.strictEqual(r.nan, 0);
  }
  const view = { camX: 0, viewW: 504, H: 216, extra: 0, loc: 'zuhause', L: PS.Loc.get('zuhause'), dl: 0 };
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, view);
  def(g).charLayers[0].draw(g.S, PS.Sim.findChar(g.S, 'kind'), { x: 200, y: 120, hw: 9, hh: 8, headTop: 103, pose: 'idle' });
  assert.ok(cc.counts.fillRect > 0 && cc.counts.drawImage === 0);
});
