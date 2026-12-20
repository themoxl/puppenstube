// Tests für das Pack „post“ (Post & Bilderbriefe) gegen den echten Kern (core-v2).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'post';
const T = { botin: 'post:botin', karte: 'post:karte', paket: 'post:paeckchen', staender: 'post:kartenstaender',
  kreisel: 'post:kreisel', kugel: 'post:schneekugel' };
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel(opts) {
  const g = H.game(Object.assign({ packs: [ID], seed: 3 }, opts || {}));
  const PS = g.PS, S = g.S;
  const def = PS.Packs.def(ID);
  const api = PS.Packs.api(ID);
  return { g, PS, S, def, api, kasten: PS.Sim.findObj(S, 'briefkasten'), kind: PS.Sim.findChar(S, 'kind') };
}
const laufen = (k, sek) => k.g.run(sek);
const antippen = (k, o) => k.PS.Sim.Cmd.tapObj(k.S, o);
const karte = (k, m, x) => k.PS.World.addObject(k.S, { type: T.karte, loc: 'zuhause', level: 0, x, state: { itemData: { m: k.api.motiv(m), f: 0 } } });
const alle = (k, type) => k.S.objects.filter((o) => o.type === type);
const daten = (k) => k.api.daten(k.S);

test('Pack registriert sich: Typen, Hand-Ding, Posen, Aktionen mit Rad-Symbol, Töne, Einstellungen', () => {
  const { PS } = spiel();
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
  assert.ok(PS.Packs.has(ID));
  for (const t of Object.values(T)) assert.ok(PS.R.types[t], t);
  assert.ok(PS.R.items['post:karte'] && PS.R.types['post:karte'].tags.includes('ding'));
  for (const a of ['holen', 'anpinnen', 'einwerfen', 'zeigen']) assert.ok(PS.R.actions['post:' + a], a);
  assert.ok(PS.R.icons[PS.R.actions['post:zeigen'].ring.icon]);
  for (const s of ['bike_bell', 'mail_drop', 'card_flip', 'parcel_open', 'magnet_click', 'rack_spin', 'top_spin', 'globe_shimmer', 'pencil_scribble']) {
    assert.ok(PS.audio.has('post:' + s), s);
  }
  assert.strictEqual(PS.Settings.get(ID, 'runde'), 'werktags');
  assert.strictEqual(PS.Settings.get(ID, 'pakete'), 'manchmal');
  assert.strictEqual(PS.R.types[T.staender].catalog.price, 5);
});

test('Morgenrunde am Werktag: Postbotin radelt zum Briefkasten, Post liegt drin, sie fährt wieder weg', () => {
  const k = spiel();
  const { PS, S } = k;
  const gesehen = [], gefahren = [];
  PS.on('post:angekommen', (e) => gesehen.push(e.anzahl));
  PS.on('objectMoved', (e) => { if (e.o.type === T.botin) gefahren.push(e.reason); });
  S.clock = PS.Cal.at(S, 9, 45);                         // nach dem frühesten geplanten Zeitpunkt
  laufen(k, 1.2);
  const botin = alle(k, T.botin)[0];
  assert.ok(botin, 'Postbotin ist losgefahren');
  assert.ok(botin.x >= 0 && botin.x <= PS.Loc.get('zuhause').width - 22);
  laufen(k, 20);
  // sie fährt über PS.World.moveObject (K16), nicht über o.x
  assert.ok(gefahren.length >= 2 && gefahren.every((r) => r === 'post:fahren'), String(gefahren));
  // Post liegt im Kasten (oder die Familie hat sie schon geholt: echte Autonomie)
  assert.ok(daten(k).kasten.some((e) => e.k === 'karte') || daten(k).zaehler.karten >= 1, 'Post ist angekommen');
  assert.deepStrictEqual(gesehen.length, 1);
  assert.ok(gesehen[0] >= 1);
  assert.strictEqual(alle(k, T.botin).length, 0, 'Postbotin ist weggefahren');
  laufen(k, 10);
  assert.strictEqual(gesehen.length, 1, 'nur eine Runde je Tag');
  // Wochenende: keine Runde (Standard „werktags“)
  S.day = 5;
  daten(k).kasten.length = 0;
  laufen(k, 10);
  assert.strictEqual(alle(k, T.botin).length, 0);
  assert.strictEqual(daten(k).kasten.length, 0);
  k.g.check();
});

test('Briefkasten antippen: Karte und Päckchen hüpfen heraus, Fähnchen und Kühlschrank-Karten zeichnen ohne Zufall', () => {
  const k = spiel();
  const { PS, S, api } = k;
  assert.ok(api.karteSchicken(S, 'zoo'));
  assert.ok(api.paketSchicken(S));
  assert.ok(api.hatPost(S));
  // Render-Schicht: Fähnchen und Karte am Kasten
  const cc = PS.Debug.countingContext({ sprites: true });
  const r0 = PS.U.rngCalls();
  PS.Art.begin(cc, H.VIEW);
  PS.R.render.find((h) => h.id === 'post:kasten').draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
  // HD: Fähnchen und Karte im Schlitz sind Bilder (früher ≤ 300 Rechtecke)
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.counts.drawImage, 2);
  assert.deepStrictEqual([...cc.sprites].sort(), ['post:kasten.fahne', 'post:kasten.karte.zoo']);
  assert.strictEqual(PS.U.rngCalls(), r0);
  assert.strictEqual(cc.counts.nan, 0);
  antippen(k, k.kasten);
  assert.strictEqual(daten(k).kasten.length, 0);
  const zoo = alle(k, T.karte)[0];
  assert.ok(zoo && zoo.state.itemData.m === api.motiv('zoo'), 'Zoo-Karte liegt vor dem Kasten');
  assert.strictEqual(alle(k, T.paket).length, 1);
  const L = PS.Loc.get('zuhause');
  for (const o of [zoo, alle(k, T.paket)[0]]) assert.ok(L.isOutdoor(o.x + 6, L.floorY(0) - 4), 'bleibt im Garten');
  k.g.check();
  // höchstens 3 Karten im Garten: die älteste wandert an den Kühlschrank (die übrigen liegen im großen Garten)
  for (const [i, m] of ['oma', 'wald', 'ballon', 'berge'].entries()) karte(k, m, 400 + i * 20);
  assert.strictEqual(alle(k, T.karte).length, 5);
  k.def.tickSlow(S);
  assert.strictEqual(alle(k, T.karte).length, 5, 'frisch herausgeholte Karten bleiben erst liegen');
  for (const o of alle(k, T.karte)) o.state.t = 31;
  k.def.tickSlow(S); k.def.tickSlow(S);
  assert.strictEqual(alle(k, T.karte).length, 3);
  assert.deepStrictEqual(j(api.pinnwand(S).map((p) => p.m)), [api.motiv('zoo'), api.motiv('oma')]);
});

// QA hd (orte2-132b): drei Karten und ein Päckchen lagen am schmalen linken Gartenrand genau übereinander
test('Ablage: Post hüpft nebeneinander aus dem Kasten, nie übereinander; was keinen Platz hat, bleibt drin', () => {
  const k = spiel();
  const { PS, S, api } = k;
  const L = PS.Loc.get('zuhause'), fy = L.floorY(0) - 4, mb = k.kasten;
  const w = (o) => PS.R.types[o.type].w;
  const liegt = () => [...alle(k, T.karte), ...alle(k, T.paket)];
  const nebeneinander = () => {
    const l = liegt().map((o) => [o.x, o.x + w(o)]).concat([[mb.x, mb.x + w(mb)]]);
    for (let a = 0; a < l.length; a++) {
      for (let b = a + 1; b < l.length; b++) assert.ok(l[a][1] <= l[b][0] || l[b][1] <= l[a][0], 'überlappt: ' + JSON.stringify(l));
    }
    for (const o of liegt()) {
      assert.ok(L.isOutdoor(o.x, fy) && L.isOutdoor(o.x + w(o) - 1, fy), 'ganz im Garten');
      assert.ok(Math.abs(o.x - mb.x) < 40, 'beim Briefkasten');
    }
  };
  for (const m of ['oma', 'strand', 'blumen']) assert.ok(api.karteSchicken(S, m));
  assert.ok(api.paketSchicken(S));
  const alles = daten(k).kasten.length;
  assert.strictEqual(alles, 4);
  antippen(k, mb);
  assert.ok(liegt().length >= 2, 'es hüpft heraus, was nebeneinander passt');
  assert.strictEqual(liegt().length + daten(k).kasten.length, alles, 'nichts geht verloren');
  assert.ok(api.hatPost(S), 'der Rest wartet im Kasten');
  nebeneinander();
  // noch einmal antippen, ohne Platz: der Kasten wackelt, nichts stapelt sich
  const n = liegt().length;
  antippen(k, mb);
  assert.strictEqual(liegt().length, n);
  assert.ok(mb.state.wiggle > 0);
  nebeneinander();
  // liegen die Karten schon eine halbe Minute, wandert die älteste an den Kühlschrank und macht Platz
  for (const o of alle(k, T.karte)) o.state.t = 31;
  const pins = api.pinnwand(S).length, rest = daten(k).kasten.length;
  antippen(k, mb);
  assert.ok(api.pinnwand(S).length > pins && daten(k).kasten.length < rest);
  assert.strictEqual(liegt().length + daten(k).kasten.length + api.pinnwand(S).length, alles);
  nebeneinander();
  // Kartenständer im großen Garten: herausgedrehte Karten liegen nebeneinander, nicht auf dem Ständer
  const st = k.PS.World.addObject(S, { type: T.staender, loc: 'zuhause', level: 0, x: 500 });
  for (let i = 0; i < 3; i++) antippen(k, st);
  const lose = alle(k, T.karte).filter((o) => o.x > 300).map((o) => [o.x, o.x + 12]).concat([[st.x, st.x + w(st)]]);
  assert.strictEqual(lose.length, 4);
  for (let a = 0; a < lose.length; a++) for (let b = a + 1; b < lose.length; b++) assert.ok(lose[a][1] <= lose[b][0] || lose[b][1] <= lose[a][0], JSON.stringify(lose));
  k.g.check();
});

test('Postkarte: Antippen klappt sie hoch, Anschauen gibt sie der Figur in die Hand', () => {
  const k = spiel();
  const { PS, S, kind } = k;
  const o = karte(k, 'ballon', 420);
  antippen(k, o);
  assert.ok(o.state.open > 0);
  assert.ok(daten(k).gesehen.includes(k.api.motiv('ballon')));
  const hand = [];
  PS.on('itemGiven', (e) => { if (e.to === kind) hand.push(j(e.data)); });
  assert.ok(PS.Sim.Cmd.use(S, kind, o), 'Figur geht hin');
  laufen(k, 30);
  assert.deepStrictEqual(hand[0], { m: k.api.motiv('ballon'), f: 0 }, 'Karte mit Motiv in der Hand');
  assert.ok(!PS.Sim.findObj(S, o.id), 'Karte liegt nicht mehr da');
  // abgestellt (Kern: o.state.itemData) und wieder aufgenommen: das Motiv bleibt
  if (kind.item !== 'post:karte') { PS.Sim.take(S, kind); PS.Sim.give(S, kind, 'post:karte', { data: hand[0] }); }
  assert.ok(PS.Sim.putDown(S, kind));
  const lag = alle(k, T.karte)[0];
  assert.strictEqual(lag.state.itemData.m, k.api.motiv('ballon'));
  k.g.check();
});

test('Karte an den Kühlschrank: hängt an der Tür, beim siebten Mal hüpft die älteste herunter', () => {
  const k = spiel();
  const { PS, S, kind, api } = k;
  const kuehl = PS.Sim.findObj(S, 'kuehlschrank');
  PS.Sim.give(S, kind, 'post:karte', { data: { m: api.motiv('oma'), f: 0 } });
  k.def.on.objectUseStart({ S, c: kind, o: kuehl });       // Kind zieht die Figur zum Kühlschrank
  assert.strictEqual(kind.item, null);
  assert.deepStrictEqual(j(api.pinnwand(S).map((p) => p.m)), [api.motiv('oma')]);
  for (let i = 0; i < 6; i++) {
    PS.Sim.give(S, kind, 'post:karte', { data: { m: api.motiv('strand'), f: 1 } });
    assert.ok(api.anpinnen(S, kind, kuehl));
  }
  assert.strictEqual(api.pinnwand(S).length, 6);
  const runter = alle(k, T.karte);
  assert.strictEqual(runter.length, 1);
  assert.strictEqual(runter[0].state.itemData.m, api.motiv('oma'), 'die älteste Karte ist nicht verloren');
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.R.render.find((h) => h.id === 'post:kasten').draw(PS.Art, S, Object.assign({ loc: 'zuhause' }, H.VIEW));
  // HD: je Karte ein Bild und ein Magnet (früher ≥ 3 Rechtecke je Karte)
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.counts.drawImage, 6 * 2);
  assert.ok(cc.sprites.includes('post:pin.strand') && cc.sprites.includes('post:pin.magnet.0'), cc.sprites.join(', '));
});

test('Bild verschicken: Figur auf den Briefkasten, Stunden später kommt eine Dankeskarte mit Herzen (ohne Münze ohne Geld)', () => {
  const k = spiel();
  const { PS, S, kind, api } = k;
  const antworten = [];
  PS.on('post:antwort', (e) => antworten.push(e.m));
  PS.Sim.give(S, kind, 'post:karte', { data: { m: api.motiv('eigen'), f: 2 } });
  const r = PS.Loc.of(k.kasten).objRect(k.kasten), mx = r.x + r.w / 2, my = r.y + r.h / 2;
  // das Kind zieht die Figur auf den Briefkasten (echte Befehle, der Kern liefert charDropped.onObject)
  PS.Sim.Cmd.pickUp(S, kind);
  PS.Sim.Cmd.hold(S, kind, mx, my);
  PS.Sim.Cmd.drop(S, kind, mx, my);
  assert.strictEqual(kind.item, null);
  assert.strictEqual(daten(k).antworten.length, 1);
  // auch eine Karte, die das Kind auf den Briefkasten zieht, geht auf die Reise (niemand steht davor)
  laufen(k, 1);
  kind.x = 200;
  const o = karte(k, 'wald', 300);
  PS.Sim.Cmd.pickObj(S, o);
  PS.Sim.Cmd.holdObj(S, o, mx, my);
  laufen(k, 0.2);                                          // ein paar Bilder am Finger
  PS.Sim.Cmd.dropObj(S, o, mx, my);
  laufen(k, 0.3);
  assert.ok(!PS.Sim.findObj(S, o.id));
  assert.strictEqual(daten(k).antworten.length, 2);
  // Stunden später (Spielzeit), tagsüber an einem Werktag: Postbotin bringt beide Dankeskarten
  daten(k).tag = PS.Cal.day(S); daten(k).runde = null;     // Morgenrunde schon vorbei
  S.clock = PS.Cal.at(S, 14, 0);
  S.gameTime += 400;
  laufen(k, 20);
  assert.deepStrictEqual(antworten, [api.motiv('danke'), api.motiv('danke')]);
  assert.strictEqual(daten(k).zaehler.antworten, 2);
  assert.strictEqual(PS.Wallet.enabled(S), false);
  assert.strictEqual(PS.Wallet.balance(S), 0);
  k.g.check();
});

test('Persönliche Post: gezieltes Freundesporträt, gespeicherter Absender und Antwortkarte', () => {
  const k = spiel({ packs: [ID, 'freunde'] }), { PS, S, kind, api, def } = k;
  const r = PS.Loc.of(k.kasten).objRect(k.kasten), mx = r.x + r.w / 2, my = r.y + r.h / 2;
  PS.Sim.give(S, kind, 'post:karte', { data: { m: api.motiv('eigen'), f: 2 } });
  PS.Sim.Cmd.pickUp(S, kind); PS.Sim.Cmd.hold(S, kind, mx, my); PS.Sim.Cmd.drop(S, kind, mx, my);
  assert.ok(PS.UI.panel.isOpen(ID + ':empfaenger'));
  assert.strictEqual(kind.item, 'post:karte', 'noch nichts ohne Auswahl versandt');
  // Nach dem Landen gezielt das dritte Freundeskind wählen, nicht die vorgegebene allgemeine Karte.
  laufen(k, 0.6);
  const t = api.empfaengerTafel(S, kind, k.kasten);
  assert.strictEqual(t.tabs[0].items.length, 4);
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 264, extra: 0 });
  t.tabs[0].items[3].draw(PS.Art, 100, 160, 48, 44);
  assert.strictEqual(cc.counts.nan, 0);
  assert.ok(t.tabs[0].items[3].tap(S));
  assert.strictEqual(kind.item, null);
  assert.strictEqual(daten(k).antworten[0].von, 'freund:2');
  assert.strictEqual(def.save.sanitize(daten(k)).antworten[0].von, 'freund:2');
  const antworten = [];
  PS.on('post:antwort', e => antworten.push(e.von));
  daten(k).tag = PS.Cal.day(S); daten(k).runde = null;
  S.clock = PS.Cal.at(S, 14, 0); S.gameTime += 400;
  laufen(k, 20);
  assert.ok(antworten.includes('freund:2'), 'der gewählte Freund schickt die Antwort');
  // Empfänger bleibt auf der ausgeholten Karte sichtbar und beim Spielstand erhalten.
  api.karteSchicken(S, 'danke', { von: 'freund:2' });
  assert.ok(api.holen(S, k.kasten, null));
  const o = alle(k, T.karte).find(o => o.state.itemData && o.state.itemData.von === 'freund:2');
  assert.ok(o, 'persönliche Karte hat Absender-Metadaten');
  o.state.open = 2;
  const cc2 = PS.Debug.countingContext();
  PS.Art.begin(cc2, { camX: 0, viewW: 352, H: 264, extra: 0 });
  PS.Art.drawObject(S, o, false);
  assert.strictEqual(cc2.counts.nan, 0);
  assert.ok(cc2.counts.drawImage + cc2.counts.fillRect > 0);
});

test('Päckchen: Antippen reißt es auf, eine Überraschung hüpft heraus, der Karton löst sich auf', () => {
  const k = spiel();
  const { PS, S } = k;
  const vorher = S.objects.length;
  const p = PS.World.addObject(S, { type: T.paket, loc: 'zuhause', level: 0, x: 410 });
  const inhalte = [];
  PS.on('post:geoeffnet', (e) => inhalte.push(e.inhalt));
  antippen(k, p);
  assert.strictEqual(p.state.auf, 1);
  assert.strictEqual(inhalte.length, 1);
  assert.ok(PS.R.types[inhalte[0]].catalog, 'Überraschung kommt aus dem Katalog');
  assert.strictEqual(S.objects.length, vorher + 2);
  antippen(k, p);                                          // noch einmal: nur ein Pop, nichts Neues
  assert.strictEqual(inhalte.length, 1);
  S.time += 2;
  k.def.tickSlow(S);
  assert.ok(!PS.Sim.findObj(S, p.id), 'Karton ist weg');
  assert.strictEqual(S.objects.length, vorher + 1);
  k.g.check();
});

test('Kartenständer, Kreisel, Schneekugel: drehen, summen, schneien; Malen ergibt eine eigene Karte', () => {
  const k = spiel();
  const { PS, S, kind, api } = k;
  const st = PS.World.addObject(S, { type: T.staender, loc: 'zuhause', level: 0, x: 400 });
  for (let i = 0; i < 7; i++) antippen(k, st);
  assert.ok(st.state.bis > S.time);
  assert.strictEqual(alle(k, T.karte).length, 4, 'höchstens 4 lose Karten je Ort');
  const kr = PS.World.addObject(S, { type: T.kreisel, loc: 'zuhause', level: 0, x: 440 });
  antippen(k, kr);
  assert.ok(kr.state.bis > S.time);
  const ku = PS.World.addObject(S, { type: T.kugel, loc: 'zuhause', level: 0, x: 460 });
  antippen(k, ku);
  assert.ok(ku.state.bis > S.time);
  PS.R.types[T.staender].use.end(S, kind, st, false);
  assert.strictEqual(kind.item, 'post:karte');
  assert.strictEqual(kind.itemData.m, api.motiv('eigen'));
});

test('Autonomie: holen, anpinnen, einwerfen und zeigen stehen in der Rangliste', () => {
  const k = spiel();
  const { g, PS, S, api } = k;
  S.clock = PS.Cal.at(S, 10, 0);
  const mama = PS.Sim.findChar(S, 'mama'), papa = PS.Sim.findChar(S, 'papa');
  for (const c of [mama, papa]) for (const n in c.needs) c.needs[n] = 90;
  api.karteSchicken(S, 'strand');
  assert.ok(g.rank(mama).some((p) => p.id === 'post:holen'));
  PS.Sim.give(S, papa, 'post:karte', { data: { m: api.motiv('strand') } });
  assert.ok(g.rank(papa).some((p) => p.id === 'post:anpinnen'));
  PS.Sim.take(S, papa);
  PS.Sim.give(S, papa, 'post:karte', { data: { m: api.motiv('eigen') } });
  assert.ok(g.rank(papa).some((p) => p.id === 'post:einwerfen'));
  // ein gemaltes Bild verschickt niemand von selbst (Entscheidung 18), nur wenn das Kind es auslöst
  PS.Sim.take(S, papa);
  papa.item = 'basteln:bild';
  assert.ok(!g.rank(papa).some((p) => p.id === 'post:einwerfen'));
  const vorher = daten(k).zaehler.gesendet;
  S.selectedId = papa.id;
  antippen(k, k.kasten);
  g.run(30);
  assert.strictEqual(daten(k).zaehler.gesendet, vorher + 1);
  assert.strictEqual(papa.item, null);
});

test('Päckchen bringt nichts, was bei besuch noch gesperrt oder im Katalog ausgeblendet ist', () => {
  const k = spiel();
  const { PS, S } = k;
  assert.strictEqual(PS.R.types[T.kreisel].catalog.hidden, true);
  const api0 = PS.Packs.api;
  PS.Packs.api = (id) => (id === 'besuch' ? { gesperrt: (S2, n) => n !== T.staender } : api0(id));
  try {
    const inhalte = [];
    PS.on('post:geoeffnet', (e) => inhalte.push(e.inhalt));
    for (let i = 0; i < 4; i++) antippen(k, PS.World.addObject(S, { type: T.paket, loc: 'zuhause', level: 0, x: 380 + i * 30 }));
    assert.strictEqual(inhalte.length, 4);
    for (const n of inhalte) assert.ok(n === T.staender || n === T.kreisel, n);
  } finally { PS.Packs.api = api0; }
});

test('Spielstand: hin und zurück, ohne Pack und wieder mit Pack', () => {
  const k = spiel();
  const { S, api } = k;
  api.karteSchicken(S, 'leuchtturm');
  karte(k, 'zoo', 430);
  k.g.roundtrip();
  const ohne = k.g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.PS.Packs.api(ID).kasten(wieder.S)[0].m, api.motiv('leuchtturm'));
  const lag = wieder.S.objects.find((o) => o.type === T.karte);
  assert.strictEqual(lag && lag.state.itemData.m, api.motiv('zoo'), 'liegende Karte behält ihr Motiv');
});

test('Unsinnsdaten werden gesäubert, Geld aus ist alles gratis', () => {
  const k = spiel();
  const s = k.def.save.sanitize;
  const leer = s(undefined);
  assert.deepStrictEqual(j(s(null)), j(leer));
  assert.deepStrictEqual(j(leer.kasten), []);
  const d = s({ tag: 'heute', runde: { um: 'x' }, kasten: [{ k: 'karte', m: 99 }, { k: 'bombe' }, 'x', { k: 'paket', f: -3 }],
    antworten: [{ due: 'bald' }, { due: 50, m: 10, von: 'oma' }], pinnwand: [{ o: 5 }, { o: 'kuehlschrank', m: 2, f: 99 }],
    gesehen: [1, 1, 'x', 40], zaehler: { karten: -5, pakete: Infinity } });
  assert.strictEqual(d.tag, -1);
  assert.strictEqual(d.runde, null);
  assert.deepStrictEqual(j(d.kasten), [{ k: 'karte', m: 1, f: 0 }, { k: 'paket', m: 1, f: 0 }]);
  assert.deepStrictEqual(j(d.antworten), [{ due: 50, m: 10, von: 'oma' }]);
  assert.deepStrictEqual(j(d.pinnwand), [{ o: 'kuehlschrank', m: 2, f: 7 }]);
  assert.deepStrictEqual(j(d.gesehen), [1]);
  assert.deepStrictEqual(j(d.zaehler), { karten: 0, pakete: 0, gesendet: 0, antworten: 0 });
  assert.ok(JSON.stringify(d).length < 20480);
  // ohne geld: Preise stehen im Katalog, bezahlen klappt immer
  assert.strictEqual(k.PS.Wallet.canPay(k.S, 5), true);
  assert.strictEqual(k.PS.Wallet.pay(k.S, 5), true);
});

// HD-Sprites (plan/04 §5, §9): Bilder aus art/post.json, Teile im overlay, alter Code nur als Rückfall
test('HD: jeder Typ zeichnet über sein Bild, ohne fehlende Frames und ohne Rechtecke (Tag und Nacht)', () => {
  const { g, PS } = spiel();
  for (const type of Object.values(T)) {
    assert.ok(PS.R.types[type].sprite, type + ' hat sprite');
    for (const night of [false, true]) {
      const r = g.draw(type, { night });
      assert.deepStrictEqual(r.missing, [], type);
      assert.strictEqual(r.fillRect, 0, type + ': keine Rechtecke');
      assert.ok(r.drawImage >= 1 && r.drawImage <= 12, type + ': ' + r.drawImage + ' Bilder');
      assert.ok(r.sprites.some((n) => n === type || n.indexOf(type + '.') === 0), type + ': ' + r.sprites.join(', '));
    }
  }
});

test('HD: Zustände wählen die richtigen Frames (Karte mit Motiv und Marke, Päckchen, Ständer, Kreisel, Kugel, Botin)', () => {
  const { g, PS, S, api } = spiel();
  const bilder = (type, state, night) => {
    const r = g.draw(type, { state, night: !!night });
    assert.deepStrictEqual(r.missing, [], type + ' ' + JSON.stringify(state));
    assert.strictEqual(r.fillRect, 0, type + ' ' + JSON.stringify(state));
    return r.sprites;
  };
  assert.deepStrictEqual(bilder(T.karte, { itemData: { m: api.motiv('eigen'), f: 3 }, open: 1 }),
    ['post:karte.offen', 'post:motiv.eigen.f3', 'post:marke.3', 'post:motiv.eigen.f3.gross', 'post:marke.3.gross']);
  assert.deepStrictEqual(bilder(T.karte, { itemData: { m: api.motiv('zoo'), f: 1 } }), ['post:karte', 'post:motiv.zoo', 'post:marke.1']);
  assert.deepStrictEqual(bilder(T.paket, { farbe: 4 }), ['post:paeckchen.v4']);
  assert.deepStrictEqual(bilder(T.paket, { farbe: 4, auf: 1, bis: S.time + 1 }), ['post:paeckchen.offen']);
  assert.deepStrictEqual(bilder(T.staender, { k: 13 }), ['post:kartenstaender.v5']);
  assert.ok(/^post:kartenstaender\.dreht\.\d$/.test(bilder(T.staender, { bis: S.time + 1 })[0]));
  assert.deepStrictEqual(bilder(T.kreisel, { f: -1 }), ['post:kreisel.v3']);
  assert.ok(/^post:kreisel\.v2\.dreht\.\d$/.test(bilder(T.kreisel, { f: 2, bis: S.time + 3 })[0]));
  assert.deepStrictEqual(bilder(T.kugel, { motiv: 1 }, true), ['post:schneekugel.v1.nacht']);
  assert.ok(/^post:schneekugel\.v0\.schneit\.\d$/.test(bilder(T.kugel, { motiv: 2, bis: S.time + 2 })[0]));
  assert.deepStrictEqual(bilder(T.botin, { live: 1, p: 100, ph: 1, pt: 0.2 }), ['post:botin.halt']);
  // Postbotin unterwegs: Bild an s.p, nach links gespiegelt, in ihrem eigenen Rechteck – über den Kern-Bildpfad
  // (sprite liefert den Namen, spriteOpts { dx, flip }), nicht mehr über draw
  const cc = PS.Debug.countingContext({ log: true });
  PS.Art.begin(cc, H.VIEW);
  const o = { id: 'b', type: T.botin, loc: 'zuhause', level: 0, x: 100, ext: {},
    state: Object.assign({ on: false, t: 0, open: 0, wiggle: 0, v: 0 }, PS.R.types[T.botin].state, { live: 1, p: 90, ph: 0, dir: -1 }) };
  const tb = PS.R.types[T.botin];
  assert.ok(/^post:botin\.hin\.\d$/.test(tb.sprite(o, S, false)), 'fahrend: Bildname statt null');
  assert.deepStrictEqual(j(tb.spriteOpts(o, S, false)), { flip: true, dx: -10 });
  const dw = tb.draw;
  tb.draw = () => { throw new Error('draw darf mit Bildern nicht laufen'); };
  const sd = PS.Sprites.draw, flips = [];
  PS.Sprites.draw = function (gg, n, x, y, op) { flips.push(!!(op && op.flip)); return sd.apply(this, arguments); };
  try { PS.Art.drawObject(S, o, false); } finally { PS.Sprites.draw = sd; tb.draw = dw; }
  assert.strictEqual(cc.counts.fillRect, 0);
  assert.strictEqual(cc.counts.drawImage, 1);
  assert.ok(/^I post:botin\.\S+ 90 \S+ 23 34 /.test(cc.log[0]) && flips[0] === true, cc.log[0]);
  o.state.weg = 1;
  assert.strictEqual(tb.sprite(o, S, false), false, 'weggefahren: bewusst nichts');
  const c2 = PS.Debug.countingContext();
  PS.Art.begin(c2, H.VIEW);
  PS.Art.drawObject(S, o, false);
  assert.strictEqual(c2.counts.drawImage + c2.counts.fillRect, 0, 'weggefahren: nichts');
  // Ohne Bilder (Bau ohne Bilddaten): der alte Code zeichnet weiter
  const ohne = spiel({ art: false });
  for (const type of Object.values(T)) {
    const r = ohne.g.draw(type);
    assert.ok(r.fillRect > 0 && r.drawImage === 0, type + ' Rückfall');
    assert.deepStrictEqual(r.missing, [], type);
  }
});

test('HD: Hand-Ding, Pose-Overlays und Partikel als Bilder; Zappeln und Eiern über das Wackeln des Kerns', () => {
  const { PS, S } = spiel();
  assert.strictEqual(PS.R.items['post:karte'].sprite, 'item.post:karte');
  assert.ok(PS.Sprites.has('item.post:karte'));
  assert.strictEqual(PS.R.particles['post:kaertchen'], 'p.post:kaertchen');
  const F = { handR: { x: 50, y: 60 } };
  for (const [pose, frame] of [['post:anschauen', 'pose.post:anschauen.over'], ['post:anpinnen', 'pose.post:anpinnen.over'], ['post:malen', 'pose.post:malen.over']]) {
    for (const dir of [1, -1]) {
      const cc = PS.Debug.countingContext({ sprites: true });
      PS.Art.begin(cc, H.VIEW);
      PS.R.poses[pose].overlay(S, { item: null, dir }, F);
      assert.strictEqual(cc.counts.fillRect, 0, pose);
      assert.strictEqual(cc.counts.drawImage, 1, pose);
      if (dir > 0) assert.deepStrictEqual([...cc.sprites], [frame]);
    }
  }
  const cc = PS.Debug.countingContext({ sprites: true });
  PS.Art.begin(cc, H.VIEW);
  PS.R.particles['post:schnipsel'](PS.Art, { x: 10.3, y: 20, seed: 0.5 }, 10, 20);
  assert.deepStrictEqual([...cc.sprites], ['p.post:schnipsel.2']);
  assert.strictEqual(cc.counts.fillRect, 0);
  // Päckchen zappelt im Zeitfenster, der Kreisel eiert in der letzten Sekunde: s.wiggle, kein Zufall
  const t0 = S.time;
  const pk = { type: T.paket, x: 0, state: { auf: 0, wiggle: 0 } };
  const r0 = PS.U.rngCalls();
  S.time = 0; PS.R.types[T.paket].tick(S, pk, 0.1);
  assert.strictEqual(pk.state.wiggle, 0.7, 'Fenster bei t = 0, x = 0');
  pk.state.wiggle = 0; S.time = 4; PS.R.types[T.paket].tick(S, pk, 0.1);
  assert.strictEqual(pk.state.wiggle, 0, 'außerhalb des Fensters still');
  const kr = { type: T.kreisel, x: 0, state: { bis: S.time + 0.5, wiggle: 0 } };
  PS.R.types[T.kreisel].tick(S, kr, 0.1);
  assert.strictEqual(kr.state.wiggle, 0.5);
  kr.state.wiggle = 0; kr.state.bis = S.time + 3;
  PS.R.types[T.kreisel].tick(S, kr, 0.1);
  assert.strictEqual(kr.state.wiggle, 0);
  assert.strictEqual(PS.U.rngCalls(), r0);
  S.time = t0;
});

test('HD: Album-Sticker je Motiv als Bild (bunt und grau)', () => {
  const { PS } = spiel({ packs: [ID, 'album'] });
  const al = PS.Packs.api('album');
  for (const [grau, frame] of [[false, 'post:album.zoo'], [true, 'post:album.grau']]) {
    const cc = PS.Debug.countingContext({ sprites: true });
    PS.Art.begin(cc, H.VIEW);
    al.zeichneSticker('post:motiv_zoo', 10, 20, grau);
    assert.strictEqual(cc.counts.fillRect, 0);
    assert.deepStrictEqual([...cc.sprites], [frame]);
  }
});
