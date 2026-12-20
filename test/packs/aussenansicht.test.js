'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'aussenansicht', MODE = ID + ':strasse';
const HOME = 'zuhause', NEIGHBOR = 'nachbarn', GRAND = 'grosseltern:omahaus', LAND = 'grundstueck:landhaus';
const game = (others = ['nachbarn', 'grosseltern']) => H.game({ packs: [ID].concat(others), strict: true, seed: 53 });
const api = (g) => g.PS.Packs.api(ID);
function tap(P, x, y) { P.UI.input.down(x, y); P.UI.input.up(x, y); }
function screen(P, x, y) {
  const v = P.view, z = Math.min(v.viewW / 288, v.H / 216);
  return [(v.viewW - z * 288) / 2 + z * x, (v.H - z * 216) / 2 + z * y];
}
function press(P, x, y) { tap(P, ...screen(P, x, y)); }
function entities(g) {
  const s = g.PS.Save.serialize(g.S);
  return JSON.stringify([s.chars, s.objects, s.pets, s.ext]);
}
function frame(g) {
  const p = g.PS, cc = p.Debug.countingContext(), before = p.U.rngCalls();
  p.Render.frame(cc, g.S, p.view);
  assert.equal(p.U.rngCalls(), before, 'Zeichnung verbraucht keinen Spielzufall');
  assert.equal(cc.counts.nan, 0);
  return cc.counts.fillRect;
}

test('Straße und Fassaden sind echte Bildnavigation ohne einen zweiten Ortszustand', () => {
  const g = game(), {PS: P, S} = g;
  const list = JSON.parse(JSON.stringify(api(g).haeuser(S)));
  assert.deepEqual(list, [HOME, NEIGHBOR, GRAND]);
  assert.ok(!P.Loc.get(ID + ':strasse'), 'keine weiteren Ortsplätze nötig');
  const before = entities(g);
  assert.equal(api(g).oeffnen(S, HOME), true);
  assert.equal(P.UI.mode(), MODE); assert.equal(api(g).ansicht(), HOME);
  assert.ok(frame(g) > 80);
  press(P, 25, 16); // Überblick öffnen
  assert.equal(api(g).ansicht(), 'strasse');
  const cell = api(g).grundrissStrasse(S).find((c) => c.loc === NEIGHBOR);
  press(P, cell.x + cell.w / 2, 130);
  assert.equal(api(g).ansicht(), NEIGHBOR);
  assert.equal(P.UI.loc(), HOME, 'Ansehen alleine verschiebt weder Ansichtshauptort noch Figuren');
  press(P, 145, 190); // öffnen – echtes Haus
  assert.equal(P.UI.mode(), null); assert.equal(P.UI.loc(), NEIGHBOR);
  assert.equal(entities(g), before, 'kein Bewohner wurde versetzt, kein Gegenstand umgebaut');
  g.check();
});

test('Landkarte hat Außenansicht-Reiter neben normalen Orts- und Familienreitern', () => {
  const g = game(), {PS: P, S} = g;
  P.view.viewW = 288; P.view.H = 216;
  const t = api(g).kartenReiter(S);
  assert.equal(t.items.length, 4);
  P.UI.openMap();
  const p = P.UI.layout().panel;
  tap(P, p.tabsX + 3 * 20 + 6, p.tabY + 6);
  assert.equal(P.UI.panel.state().tab, 3);
  frame(g);
  tap(P, p.tilesX + 24, p.tileY + 23);
  assert.equal(P.UI.mode(), MODE); assert.equal(api(g).ansicht(), 'strasse');
  assert.equal(P.UI.panel.isOpen(), false);
  // Vom Außenblick zurück geht es in das vorherige, echte Haus.
  press(P, 26, 17);
  assert.equal(P.UI.mode(), null); assert.equal(P.UI.loc(), HOME);
});

test('Wegweiserschild im Garten lässt die Klingeln und Türen unverändert', () => {
  const g = game(), {PS: P, S} = g;
  const b = api(g).wegweiser(S, HOME);
  assert.ok(b);
  P.UI.centerWorld(b.x, undefined, true);
  // Blick so positionieren, dass das Schild zu sehen ist – normale Fingerkoordinaten.
  P.view.camX = Math.max(0, b.x - 100);
  P.UI.clampCam();
  tap(P, b.x + b.w / 2 - P.view.camX, b.y + 8 + P.view.extra);
  assert.equal(P.UI.mode(), MODE, 'durch normales Tippen auf den sichtbaren Wegweiser');
  assert.equal(api(g).ansicht(), HOME);
  P.UI.popMode();
  assert.equal(api(g).ansicht(), null);
  // Der bestehende Haustür-Hotspot ist vom Wegweiser räumlich getrennt.
  const hs = P.Loc.get(HOME).hotspots.find((h) => h.id === 'haustuer');
  assert.ok(b.y + b.h < hs.y0);
});

test('Besuchen nutzt normale Reise, die Auswahl einer Fassade teleportiert keine Figur', () => {
  const g = game(), {PS: P, S} = g;
  const c = S.chars.find((p) => p.id === 'mama') || S.chars.find((p) => p.stage === 'adult');
  assert.ok(c); S.selectedId = c.id;
  const before = P.Life.locOf(c), home = c.home;
  assert.equal(api(g).oeffnen(S, NEIGHBOR), true);
  assert.equal(P.Life.locOf(c), before);
  press(P, 225, 190); // Person hinreisen lassen
  assert.equal(P.UI.mode(), null); assert.equal(P.UI.loc(), NEIGHBOR);
  assert.ok(c.travel || c.mode === 'travel');
  assert.equal(P.Life.locOf(c), before, 'Reise ist noch nicht beendet');
  for (let i = 0; i < 80 && P.Life.locOf(c) !== NEIGHBOR; i++) g.run(.5);
  assert.equal(P.Life.locOf(c), NEIGHBOR);
  assert.equal(c.home, home); // Standard-Zuhause bleibt wie zuvor
  g.check();
});

test('288px, größere Höhe, Tag/Nacht, optional fehlende Orte und Speichern sind sicher', () => {
  const g = game([]), {PS: P, S} = g;
  assert.deepEqual(JSON.parse(JSON.stringify(api(g).haeuser(S))), [HOME]);
  P.view.viewW = 288; P.view.H = 264;
  const before = entities(g);
  assert.ok(api(g).oeffnen(S, HOME));
  frame(g); press(P, 25, 17); frame(g);
  const old = S.clock; S.clock = P.Cal.at(S, 23, 30); frame(g); S.clock = old;
  press(P, 25, 17); assert.equal(P.UI.mode(), null);
  assert.equal(entities(g), before);
  g.roundtrip();
  const disabled = g.reload({exclude:[ID]});
  assert.equal(disabled.PS.Packs.api(ID), null);
  disabled.check();
});

test('Grundstücksplan wird als vierte Fassade angeboten, sofern der neue Ort vorhanden ist', (t) => {
  // Das Erweiterungspack ist unabhängig abschaltbar. Dieser Test bleibt auch
  // beim Einzeltest in einem Auslieferungsbaum ohne Grundstückspack sinnvoll.
  if (!H.packList().some((p) => p.id === 'grundstueck')) { t.skip('Grundstückspack nicht installiert'); return; }
  const g = game(['nachbarn','grosseltern','grundstueck']), {PS: P, S} = g;
  assert.ok(P.Loc.get(LAND));
  assert.ok(!api(g).haeuser(S).includes(LAND), 'kein leerer Bauplatz in der kleinen Puppenstube');
  P.Haushalt.setModus(S, 'lebensgeschichte');
  assert.ok(api(g).haeuser(S).includes(LAND));
  assert.ok(api(g).oeffnen(S, LAND));
  frame(g); press(P, 140, 190);
  assert.equal(P.UI.loc(), LAND);
  assert.equal(P.UI.mode(), null);
  const c = S.chars.find((p) => p.id === 'mama') || S.chars.find((p) => p.stage === 'adult');
  S.selectedId = c.id;
  assert.ok(api(g).oeffnen(S, LAND));
  press(P, 225, 190);
  assert.equal(P.UI.mode(), null, 'auch eine Baustelle kann besucht werden');
  assert.equal(c.travel.to, LAND);
  assert.equal(c.home, HOME);
  g.check();
});

test('Fertige Module, Fassadenfarbe und Garten werden in beide Spielweisen übernommen', (t) => {
  if (!H.packList().some((p) => p.id === 'grundstueck')) { t.skip('Grundstückspack nicht installiert'); return; }
  const g = game(['grundstueck']), { PS: P, S } = g;
  const property = P.Packs.api('grundstueck');
  P.Haushalt.setModus(S, 'lebensgeschichte');
  assert.equal(property.vorlage(S, 'villa'), true);
  assert.equal(property.fertigBauen(S), true);
  assert.equal(property.gestalten(S, 'fassade', 'blau'), true);
  assert.equal(property.gestalten(S, 'dach', 'gruen'), true);
  assert.equal(property.gestalten(S, 'garten', 'gewaechshaus'), true);
  P.Haushalt.setModus(S, 'puppenstube');
  const before = entities(g);
  assert.ok(api(g).haeuser(S).includes(LAND));
  assert.ok(api(g).oeffnen(S, LAND));
  const cc = P.Debug.countingContext({log: true});
  P.Render.frame(cc, S, P.view);
  assert.ok(JSON.stringify(cc.log).includes('#8ab8cc'), 'blaues Fassadenraster');
  assert.ok(JSON.stringify(cc.log).includes('#bcdfc8'), 'Glas des Gewächshauses');
  press(P, 91, 128); // Tür im linken Modul statt nur mittig
  assert.equal(P.UI.mode(), null);
  assert.equal(P.UI.loc(), LAND);
  assert.equal(entities(g), before);
  g.check();
});
