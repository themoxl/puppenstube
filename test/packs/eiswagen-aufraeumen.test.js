// Aufräumen (plan/07 §3) im Pack eiswagen: Abgestellte Ballons merken sich ihren Tag, fliegen ab dem nächsten Tag
// sichtbar davon (oder am übernächsten Morgen still), danach kommt einmal eine Ballon-Postkarte. Ballons in der Hand
// bleiben. Am Kern-Filter 'aufraeumen' (52-kiste.js) liefert eiswagen für Ballons false (keine Kiste).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'eiswagen';
const ROT = 'eiswagen:ballon_rot', BLAU = 'eiswagen:ballon_blau';
const j = (v) => JSON.parse(JSON.stringify(v));

function spiel(packs) {
  const g = H.game({ packs: packs || [ID], seed: 2 });
  return { g, PS: g.PS, S: g.S, api: g.PS.Packs.api(ID), def: g.PS.Packs.def(ID) };
}
const ballon = (k, type, x) => k.PS.World.addObject(k.S, { type: type || ROT, loc: 'zuhause', level: 0, x: x || 300 });
const ballons = (k) => k.S.objects.filter((o) => o.type.indexOf('eiswagen:ballon_') === 0);
// Spieltag d, Uhrzeit h (ohne dayStart)
function zeit(k, d, h) { k.S.day = d; k.S.clock = k.PS.Cal.at(k.S, h, 0); }
const morgen = (k, d) => { zeit(k, d, 6); k.PS.emit('dayStart', { S: k.S, day: d, weekday: 1, workday: true }); };

test('Filter aufraeumen: abgestellte Ballons → false (keine Kiste), andere Dinge unverändert', () => {
  const k = spiel();
  const o = ballon(k);
  assert.strictEqual(k.api.filterAufraeumen('kiste', { S: k.S, o }), false);
  const fremd = k.S.objects.find((x) => x.type.indexOf('eiswagen:') < 0);
  assert.strictEqual(k.api.filterAufraeumen('kiste', { S: k.S, o: fremd }), 'kiste');
  assert.strictEqual(k.PS.filter('aufraeumen', 'kiste', { S: k.S, o, why: 'morgen' }), false);
  assert.strictEqual(k.PS.Kiste.istKram(k.S, o, 'morgen'), false, 'der Kern räumt Ballons nicht in die Kiste');
  assert.strictEqual(k.PS.Kiste.rein(k.S, o, 'kind'), false);
  assert.deepStrictEqual(j(k.PS.Packs.errors()), []);
});

test('Abgestellter Ballon merkt sich den Tag (persist), alte Spielstände bekommen ihn beim Laden', () => {
  const k = spiel();
  zeit(k, 3, 10);
  const o = ballon(k);
  assert.strictEqual(o.state.tag, 3);
  assert.ok(k.PS.R.types[ROT].persist.includes('tag'));
  k.g.roundtrip();
  const w = k.g.reload();
  assert.strictEqual(w.PS.Sim.findObj(w.S, o.id).state.tag, 3);
  // alter Stand: tag fehlt → beim Laden der heutige Tag (fliegt also frühestens morgen)
  const alt = ballon(k, BLAU, 200);
  alt.state.tag = -1;
  k.def.loaded(k.S);
  assert.strictEqual(alt.state.tag, 3);
});

test('Im Bild am nächsten Tag (8–18 Uhr), draußen: Ballon steigt in ~6 s wippend aus dem Bild, Figuren winken, dann eine Postkarte', () => {
  const k = spiel([ID, 'post']);
  const { S, PS, api, def } = k;
  zeit(k, 1, 10);
  const o = ballon(k, ROT, 450);                     // im Garten (draußen)
  S._viewLoc = 'zuhause';
  Object.assign(PS.view, { loc: 'zuhause', camX: 0, viewW: 352 });
  def.tickSlow(S);
  assert.ok(!(o.state.flug > 0), 'am selben Tag bleibt er');
  zeit(k, 2, 7);
  def.tickSlow(S);
  assert.ok(!(o.state.flug > 0), 'vor 8 Uhr bleibt er');
  // Figur in der Nähe
  const c = S.chars[0];
  c.loc = 'zuhause'; c.level = 0; c.x = 430; c.mode = 'idle';
  const davon = [];
  PS.on('eiswagen:ballonDavon', (e) => davon.push(e.still));
  zeit(k, 2, 10);
  def.tickSlow(S);
  assert.ok(!(o.state.flug > 0), 'Ort angezeigt, aber der Ballon ist nicht im Kameraausschnitt (QA aufr-1): bleibt');
  assert.strictEqual(api.imBild(S, o), false);
  PS.view.camX = 200;                                  // jetzt im Bild
  assert.strictEqual(api.imBild(S, o), true);
  def.tickSlow(S);
  assert.ok(o.state.flug > 0, 'fliegt los');
  assert.strictEqual(o.state.innen, 0, 'draußen');
  assert.strictEqual(c.emote.kind, 'wave');
  assert.deepStrictEqual(davon, [false]);
  // Bild ohne Gewicht, Lage steigt und wippt (Halbpixel), kein Zufall
  const T = PS.R.types[ROT], r0 = PS.U.rngCalls();
  const S2 = Object.assign({}, S, { time: o.state.flug + 3 });
  assert.match(T.sprite(o, S2), /^eiswagen:ballon_rot\.fliegt\.[01]$/);
  const lage = T.spriteOpts(o, S2);
  assert.ok(lage.dy < -40 && lage.dy > -200, String(lage.dy));
  assert.ok(T.spriteOpts(o, Object.assign({}, S, { time: o.state.flug + 5.9 })).dy < lage.dy, 'steigt weiter');
  assert.strictEqual(PS.U.rngCalls(), r0);
  // nach FLUG Sekunden ist er weg
  k.g.run(api.FLUG + 0.8);
  assert.ok(!PS.Sim.findObj(S, o.id), 'aus dem Bild geflogen');
  const karten = api.ballonKarten(S);
  assert.strictEqual(karten.length, 1);
  assert.ok(karten[0] >= 3 && karten[0] <= 5, String(karten));
  // 1–3 Tage später: Ballon-Postkarte im Briefkasten (post), nur einmal
  const post = PS.Packs.api('post');
  post.daten(S).kasten.length = 0;
  morgen(k, karten[0]);
  assert.deepStrictEqual(j(post.kasten(S).filter((e) => e.k === 'karte').map((e) => e.m)), [post.motiv('ballon')]);
  morgen(k, karten[0] + 1);
  assert.strictEqual(post.kasten(S).filter((e) => e.m === post.motiv('ballon')).length, 1);
  assert.deepStrictEqual(j(api.ballonKarten(S)), []);
  k.g.check();
});

test('Drinnen: Ballon steigt nur bis unter die Zimmerdecke und löst sich dort in Funkeln auf (nie durch die Decke)', () => {
  const k = spiel([ID]);
  const { S, PS, api, def } = k;
  zeit(k, 1, 10);
  const o = ballon(k, BLAU, 300);                    // Flur im Erdgeschoss
  S._viewLoc = 'zuhause';
  Object.assign(PS.view, { loc: 'zuhause', camX: 100, viewW: 352 });
  zeit(k, 2, 10);
  def.tickSlow(S);
  assert.ok(o.state.flug > 0, 'fliegt los');
  assert.strictEqual(o.state.innen, 1, 'drinnen');
  const L = PS.Loc.of(o), r = L.objRect(o), decke = L.ceilY(o.level);
  const T = PS.R.types[BLAU];
  let hoechst = 0;
  for (let t = 0; t <= api.FLUG_INNEN; t += 0.25) {
    const lage = T.spriteOpts(o, Object.assign({}, S, { time: o.state.flug + t }));
    assert.ok(r.y + lage.dy >= decke, 'nicht durch die Decke: t ' + t + ', dy ' + lage.dy);
    hoechst = Math.min(hoechst, lage.dy);
  }
  assert.ok(r.y + hoechst <= decke + 2, 'steigt bis unter die Decke: ' + (r.y + hoechst) + ' / ' + decke);
  const teile0 = (S.particles || []).length;
  k.g.run(api.FLUG_INNEN + 0.5);
  assert.ok(!PS.Sim.findObj(S, o.id), 'aufgelöst');
  assert.ok((S.particles || []).length > teile0 || PS.Sim.isVisible(S, 'zuhause'), 'Funkeln');
  assert.strictEqual(api.ballonKarten(S).length, 1, 'die Ballon-Postkarte kommt trotzdem');
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});

test('Nicht zu sehen: Ballon bleibt, am übernächsten Morgen still weg; höchstens eine Ballon-Karte je Tag', () => {
  const k = spiel([ID, 'post']);
  const { S, PS, api, def } = k;
  zeit(k, 1, 10);
  const a = ballon(k, ROT, 300), b = ballon(k, BLAU, 340);
  S._viewLoc = 'anderswo';
  zeit(k, 2, 12);
  def.tickSlow(S);
  assert.ok(!(a.state.flug > 0) && !(b.state.flug > 0), 'ungesehen fliegt keiner los');
  morgen(k, 2);
  assert.strictEqual(ballons(k).length, 2, 'am nächsten Morgen noch da');
  const davon = [];
  PS.on('eiswagen:ballonDavon', (e) => davon.push(e.still));
  morgen(k, 3);
  assert.strictEqual(ballons(k).length, 0, 'am übernächsten Morgen still davon');
  assert.deepStrictEqual(davon, [true, true]);
  // zwei Karten fällig am selben Tag: nur eine je Morgen
  const d = S.ext[ID];
  d.karten = [5, 5];
  const post = PS.Packs.api('post');
  post.daten(S).kasten.length = 0;
  morgen(k, 5);
  assert.strictEqual(post.kasten(S).length, 1);
  morgen(k, 6);
  assert.strictEqual(post.kasten(S).length, 2);
  assert.deepStrictEqual(j(api.ballonKarten(S)), []);
});

test('Ballon in der Hand bleibt; gefangener Ballon bleibt noch einen Tag; ohne post keine Karte, kein Fehler', () => {
  const k = spiel([ID]);
  const { S, PS, def } = k;
  const c = S.chars.find((x) => !x.item);
  zeit(k, 1, 10);
  assert.ok(PS.Sim.give(S, c, ROT, {}));
  S._viewLoc = 'zuhause';
  for (const d of [2, 3, 4]) { morgen(k, d); zeit(k, d, 11); def.tickSlow(S); }
  assert.strictEqual(c.item, ROT, 'in der Hand bleibt er');
  // fliegt los, das Kind fängt ihn (getragen): Flug aus, neuer Tag
  const o = ballon(k, BLAU, 300);
  o.state.tag = 3;
  def.tickSlow(S);
  assert.ok(o.state.flug > 0);
  o.held = true;
  PS.R.types[BLAU].tick(S, o, 0.1);
  assert.strictEqual(o.state.flug, 0);
  assert.strictEqual(o.state.tag, 4);
  o.held = false;
  // ohne post: fällige Karte verfällt still
  S.ext[ID].karten = [5];
  morgen(k, 5);
  assert.deepStrictEqual(j(S.ext[ID].karten), []);
  assert.deepStrictEqual(j(PS.Packs.errors()), []);
});
