'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const json = (v) => JSON.parse(JSON.stringify(v));
function spiel(extra) {
  const g = H.game(Object.assign({ packs: ['wohnraum'], seed: 8 }, extra));
  const { PS, S } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  return { g, PS, S, api: PS.Packs.api('wohnraum') };
}
const auf = (PS, S) => PS.UI.schloss(false, S);
const dazu = (PS, S, type, at) => PS.World.addObject(S, Object.assign({ type, loc: 'zuhause', level: 0, x: 55 }, at));

test('Wohnraum: fünf Pläne im laufenden Spiel, Bauarbeiten und tatsächliche sechs Schlafplätze', () => {
  const { PS, S, api, g } = spiel();
  assert.deepEqual(json(PS.Packs.errors()), []);
  const ausbau = PS.Packs.api('ausbau');
  const ev = [];
  PS.on('lebensabschnitt', (e) => ev.push(e.art));
  assert.equal(api.planen(S, 1, 'schlafzimmer'), true);
  assert.equal(api.planen(S, 1, 'atelier'), false, 'ein laufender Bau lässt sich nicht doppelt bestellen');
  g.run(5.5);
  assert.equal(ausbau.gebaut(S, 1), true);
  assert.equal(api.raumart(S, 1), 'schlafzimmer');
  const beds = S.objects.filter((o) => o.loc === 'ausbau:anbau' && PS.World.hasTag(o, 'bett'));
  assert.equal(beds.reduce((n, o) => n + PS.R.types[o.type].use.slots.length, 0), 6);
  assert.equal(api.zuweisen(S, S.chars[0], beds[0].id), true);
  assert.equal(api.zuweisen(S, S.chars[1], beds[0].id), true);
  assert.equal(api.zuweisen(S, S.chars[2], beds[0].id), false, 'Doppelbett nicht überbuchen');
  assert.equal(api.bett(S, S.chars[0]).id, beds[0].id);
  assert.equal(api.reserviert(S, S.chars[2], beds[0]), true);
  assert.ok(ev.includes('hausausbau') && ev.includes('zimmer'));
  const g2 = g.reload();
  const a2 = g2.PS.Packs.api('wohnraum');
  assert.equal(a2.raumart(g2.S, 1), 'schlafzimmer');
  assert.equal(a2.bett(g2.S, g2.S.chars[0]).id, beds[0].id);
  g2.check();
});

test('Zugewiesenes Bett im anderen Raum ist ein wirklich benutzbares Ziel', () => {
  const { PS, S, g, api } = spiel();
  PS.Packs.api('ausbau').fertigBauen(S, 2);
  const c = S.chars[2], bed = PS.Sim.findObj(S, 'ausbau:kinder-etagenbett');
  assert.equal(api.zuweisen(S, c, bed.id), true);
  for (const n of Object.keys(c.needs)) c.needs[n] = 100;
  c.needs.energy = 12;
  c.cmdT = 100;
  const a = PS.R.actions['wohnraum:zumBett'];
  const p = a.plan(S, c, { dl: 0, phase: 'nacht' });
  assert.equal(p.target, bed.id);
  assert.equal(g.rank(c)[0].id, 'wohnraum:zumBett', 'zugewiesenes Bett schlägt alternatives Bett/Notschlaf');
  let slept = false;
  for (let i = 0; i < 160; i++) {
    g.run(0.25);
    if (c.use && c.use.objId === bed.id) { slept = true; break; }
  }
  assert.ok(slept, 'Figur kommt tatsächlich am zugewiesenen Bett an und benutzt es');
  g.check();
});

test('Lager behält ID, Typ, Zustand, persönliche Daten und Originalobjekte über Speicherstand und Packwechsel', () => {
  const { PS, S, api, g } = spiel();
  const o = dazu(PS, S, 'ausbau:sitzsack', { loc: 'ausbau:dachboden', x: 40, state: { v: 2, itemData: { besitzer: 'mama', sammlung: 7 } } });
  assert.ok(PS.Kiste.gekauft(S, o.type), 'kostenpflichtiger Kataloggegenstand');
  o.ext.person = { geschenkVon: 'kind', gekauft: true };
  assert.equal(api.lagern(S, o), false, 'geschlossenes Schloss schützt Möbel');
  auf(PS, S);
  assert.ok(api.lagern(S, o));
  assert.ok(!PS.Sim.findObj(S, o.id));
  assert.ok(api.eingelagert(S, o.id));
  assert.notEqual(dazu(PS, S, o.type).id, o.id, 'reservierte ID nicht wieder vergeben');
  const box = S.objects.find((q) => PS.World.hasTag(q, 'spielkiste'));
  assert.equal(api.lagern(S, box), false, 'Spielzeugkiste bleibt erhalten');
  const old = json(api.lager(S));
  const g2 = g.reload();
  const a2 = g2.PS.Packs.api('wohnraum');
  assert.deepEqual(json(a2.lager(g2.S)), old);
  const g3 = g.reload({ packs: ['ausbau'] });
  assert.notEqual(dazu(g3.PS, g3.S, o.type).id, o.id, 'auch deaktiviertes Lager reserviert die ID');
  const g4 = g3.reload({ packs: ['wohnraum'] });
  const a4 = g4.PS.Packs.api('wohnraum');
  assert.deepEqual(json(a4.lager(g4.S)), old);
  const recovered = a4.holen(g4.S, o.id, { loc: 'ausbau:dachboden', level: 0, x: 65 });
  assert.ok(recovered);
  assert.equal(recovered.id, o.id);
  assert.equal(recovered.type, o.type);
  assert.ok(g4.PS.Kiste.gekauft(g4.S, recovered.type));
  assert.deepEqual(json(recovered.ext), json(o.ext));
  assert.deepEqual(json(recovered.state.itemData), json(o.state.itemData));
  assert.equal(recovered.state.v, 2);
  assert.equal(a4.lager(g4.S).length, 0);
  g4.check();
});

test('Möbellager: benutzte Möbel und Portale bleiben, Platz- und Größenlimits verwerfen keine Einträge', () => {
  const { PS, S, api } = spiel();
  auf(PS, S);
  const portal = S.objects.find((q) => PS.R.types[q.type].portal);
  assert.equal(api.lagern(S, portal), false);
  const benutzt = dazu(PS, S, 'bed_kid');
  benutzt.occ = [S.chars[0].id];
  assert.equal(api.lagern(S, benutzt), false);
  benutzt.occ = null;
  const gross = dazu(PS, S, 'bed_kid');
  gross.ext.test = { data: 'x'.repeat(19000) };
  assert.equal(api.lagern(S, gross), false);
  assert.ok(S.objects.includes(gross));
  for (let i = 0; i < 48; i++) assert.ok(api.lagern(S, dazu(PS, S, 'bed_kid')));
  assert.equal(api.lager(S).length, 48);
  assert.equal(api.lagern(S, gross), false);
  const id = api.lager(S)[0].id;
  assert.equal(api.holen(S, id, { loc: 'ausbau:kinderzimmer', level: 0, x: 50 }), false, 'ungebauter Raum');
  assert.equal(api.lager(S).length, 48);
  PS.UI.schloss(true, S);
  assert.equal(api.holen(S, id), false);
  assert.equal(api.lager(S).length, 48);
});

test('Möbellager beachtet Innen- und Außenbereiche im selben Haupthaus, auch nach Laden', () => {
  const { PS, S, api, g } = spiel();
  auf(PS, S);
  const fridge = PS.Sim.findObj(S, 'kuehlschrank'), swing = PS.Sim.findObj(S, 'schaukel');
  assert.ok(api.lagern(S, fridge));
  assert.ok(api.lagern(S, swing));
  const g2 = g.reload(), a2 = g2.PS.Packs.api('wohnraum');
  const L = g2.PS.Loc.get('zuhause');
  assert.equal(L.outdoor, true, 'Hauptort hat Haus UND Garten');
  const k = a2.holen(g2.S, fridge.id, { loc: 'zuhause', level: 0, x: 410 }); // Garten gewünscht, Kühlschrank bleibt drinnen
  const s = a2.holen(g2.S, swing.id, { loc: 'zuhause', level: 0, x: 80 }); // Haus gewünscht, Schaukel bleibt draußen
  assert.ok(k && s);
  assert.equal(L.isOutdoor(k.x + g2.PS.R.types[k.type].w / 2, L.floorY(0) - 2), false);
  assert.equal(L.isOutdoor(s.x + g2.PS.R.types[s.type].w / 2, L.floorY(0) - 2), true);
  assert.equal(g2.S.objects.filter((o) => o.id === fridge.id).length, 1);
  assert.equal(g2.S.objects.filter((o) => o.id === swing.id).length, 1);
  g2.check();
});

test('Reale Bedienung: Möbel in Spielkiste ziehen, dann über Lagerreiter zurückholen', () => {
  const { PS, S, api } = spiel();
  auf(PS, S);
  Object.assign(PS.view, { camX: 0, viewW: 352, H: 216, extra: 0 });
  PS.UI.reset();
  const box = S.objects.find((q) => PS.World.hasTag(q, 'spielkiste'));
  const o = dazu(PS, S, 'ausbau:sitzsack', { level: box.level, x: box.x + 25 });
  const r = PS.Loc.of(box).objRect(box);
  PS.Sim.Cmd.pickObj(S, o, true);
  PS.Sim.Cmd.holdObj(S, o, r.x + 7, r.y + 5);
  PS.Sim.Cmd.dropObj(S, o, r.x + 7, r.y + 5);
  assert.equal(api.eingelagert(S, o.id), true);
  const click = (sx, sy) => { PS.UI.input.down(sx, sy); PS.UI.input.up(sx, sy); };
  PS.Kiste.zeigen(S, box);
  assert.ok(PS.UI.panel.isOpen('kern:kiste'));
  PS.UI.update(0.5);
  let geo = PS.UI.layout().panel;
  click(geo.tabsX + 2 * 20 + 7, geo.tabY + 6);
  assert.equal(PS.UI.panel.state().tab, 2);
  PS.UI.update(0.5);
  geo = PS.UI.layout().panel;
  // Für das Bodending muss der Bildschirmmittelpunkt einen freien Innenraum treffen.
  PS.UI.showLocation('ausbau:dachboden');
  PS.UI.panel.close();
  assert.ok(api.zeigen(S));
  PS.UI.update(0.5);
  geo = PS.UI.layout().panel;
  click(geo.tabsX + 20 + 7, geo.tabY + 6);
  assert.equal(PS.UI.panel.state().tab, 1);
  PS.UI.update(0.5);
  geo = PS.UI.layout().panel;
  click(geo.tilesX + 20, geo.tileY + 20);
  assert.equal(api.eingelagert(S, o.id), false);
  assert.ok(PS.Sim.findObj(S, o.id));
});

test('Puppenstube bleibt einfach: keine Zimmer- oder Bettwahl ohne Lebensgeschichte', () => {
  const { PS, S, api } = spiel();
  PS.Haushalt.setModus(S, 'puppenstube');
  assert.deepEqual(json(api.reiter(S)), []);
  assert.equal(api.planen(S, 1, 'atelier'), false);
  assert.equal(api.zuweisen(S, S.chars[0], 'doppelbett'), false);
  assert.equal(PS.Packs.api('ausbau').fertigBauen(S, 1), true);
  assert.ok(PS.Sim.findObj(S, 'ausbau:anbau-sessel'));
});

test('Baustellenschild öffnet im Lebensmodus die Bauplan-Bildtafel; Bettkachel bestellt das Schlafzimmer', () => {
  const { PS, S, api, g } = spiel();
  Object.assign(PS.view, { camX: 0, viewW: 352, H: 216, extra: 0 });
  PS.UI.reset();
  const schild = dazu(PS, S, 'ausbau:baustelle', { x: 380 });
  PS.Sim.Cmd.tapObj(S, schild);
  assert.ok(PS.UI.panel.isOpen('wohnraum:bauplan'));
  PS.UI.update(0.5);
  const geo = PS.UI.layout().panel;
  const sx = geo.tilesX + 48 + 4 + 20, sy = geo.tileY + 20;
  PS.UI.input.down(sx, sy); PS.UI.input.up(sx, sy);
  assert.equal(api.raumart(S, 1), 'schlafzimmer');
  g.run(5.5);
  assert.ok(PS.Packs.api('ausbau').gebaut(S, 1));
  assert.equal(PS.Sim.findObj(S, schild.id).type, 'ausbau:anbautuer');
});
