// Hobbys: echte abgeschlossene Spielhandlungen, Meilensteine, Save und Kindermodus.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'hobbygeschichte';
const plain = (x) => JSON.parse(JSON.stringify(x));
function spiel(extra) {
  const g = H.game({ packs: [ID, 'familien-editor'].concat(extra || []) });
  return Object.assign(g, { api: g.PS.Packs.api(ID), kind: g.PS.Sim.findChar(g.S, 'kind') });
}
function bei(g, c, o) {
  Object.assign(c, { loc: o.loc, level: o.level, x: o.x, mode: 'idle', route: [], goal: null, autoWait: 99 });
}
// Dieselben Start-/Ende-Hooks wie nach einer Benutzeraktion (mit der tatsächlichen Nutzungsdauer).
function benutzen(g, c, o, unterbrochen) {
  bei(g, c, o);
  const sim = g.PS.Sim._internal;
  sim.beginUse(g.S, c, o.id, 0, true);
  assert.ok(c.use, o.type + ' benutzt');
  c.use.t = g.PS.R.types[o.type].use.dur;
  sim.finishUse(g.S, c, !!unterbrochen);
}
const anzahl = (g, id) => g.api.fortschritt(g.S, g.kind, id).anzahl;

test('Ponyhof: Füttern, Pflegen und abgebrochene Runde zählen nicht — abgeschlossene Reitrunden zählen nur Lebensgeschichte', () => {
  const g = spiel(['bauernhof']), { PS, S, kind } = g;
  const pony = S.objects.find((o) => o.type === 'bauernhof:pony');
  assert.ok(pony);
  pony.state.akt = 2;
  benutzen(g, kind, pony, false);
  assert.equal(anzahl(g, 'reiten'), 0);
  assert.equal(g.api.familienbuchReiter(S), null);
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  pony.state.akt = 0;
  benutzen(g, kind, pony, false);
  pony.state.akt = 2;
  benutzen(g, kind, pony, true);
  assert.equal(anzahl(g, 'reiten'), 0);
  const meilensteine = [];
  PS.on('lebensabschnitt', (e) => { if (e.art === 'hobby') meilensteine.push(e.other.stufe); });
  for (let i = 0; i < 4; i++) { pony.state.akt = 2; benutzen(g, kind, pony, false); }
  assert.equal(anzahl(g, 'reiten'), 4);
  assert.equal(g.api.fortschritt(S, kind, 'reiten').stufe, 2);
  assert.deepEqual(meilensteine, [1, 2]);
  const tab = g.api.familienbuchReiter(S);
  assert.ok(tab.items.some((i) => i.id.endsWith(kind.id)));
  const buch = PS.Packs.api('familien-editor').buchTafel(S);
  const index = buch.tabs.findIndex((t) => t.icon === ID + ':hobby');
  assert.ok(index >= 0, 'Hobbyregister im bestehenden Familienbuch');
  assert.ok(PS.UI.panel.open(Object.assign({}, buch, { tab: index })));
  const cc = PS.Debug.countingContext(), rng = PS.U.rngCalls();
  PS.UI.draw(cc, S, H.VIEW);
  assert.equal(cc.counts.nan, 0);
  assert.equal(PS.U.rngCalls(), rng, 'Zeichnen verändert keinen Spielzufall');
  assert.deepEqual(plain(PS.Packs.errors()), []);

  const copy = PS.Save.apply(plain(PS.Save.serialize(S)));
  assert.equal(g.api.fortschritt(copy, kind.id, 'reiten').anzahl, 4);
  PS.Haushalt.setModus(copy, 'puppenstube');
  assert.equal(g.api.familienbuchReiter(copy), null);
  assert.equal(g.api.fortschritt(copy, kind.id, 'reiten').anzahl, 4);
});

test('Ausflug: nur echte Winter-Rodelrunde zählt, Sommerrunde und Unterbrechung nicht', () => {
  const g = spiel(['ausflug']), { PS, S, kind } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  const o = S.objects.find((x) => x.type === 'ausflug:hang');
  const t = PS.R.types[o.type];
  bei(g, kind, o);
  const runde = (day, abbruch) => {
    S.day = day; S.seasonOffset = 0;
    PS.Packs.api('ausflug').saisonPruefen(S);
    t.use.start(S, kind, o);
    t.use.end(S, kind, o, abbruch);
  };
  runde(8, false); runde(24, true);
  assert.equal(anzahl(g, 'rodeln'), 0);
  runde(24, false);
  assert.equal(anzahl(g, 'rodeln'), 1);
});

test('Atelier/Töpfern, fertiges Figurenbild und Musikübung werden tatsächlich erfasst', () => {
  const g = spiel(['freizeitorte', 'basteln', 'musik']), { PS, S, kind } = g;
  PS.Haushalt.setModus(S, 'lebensgeschichte');
  const o = S.objects.find((x) => x.type === 'freizeitorte:atelier-toepfern');
  assert.ok(o);
  benutzen(g, kind, o, false);
  assert.equal(anzahl(g, 'kunst'), 1);
  PS.Sim.take(S, kind); // Vase weg, Platz für das eigene Bild
  const b = PS.Packs.api('basteln').figurMalt(S, kind, o, 7);
  assert.ok(b);
  assert.equal(anzahl(g, 'kunst'), 2);
  const musik = S.objects.find((x) => PS.Packs.api('musik').istInstrument(x));
  assert.ok(musik);
  benutzen(g, kind, musik, true);
  assert.equal(anzahl(g, 'buehne'), 0);
  benutzen(g, kind, musik, false);
  assert.equal(anzahl(g, 'buehne'), 1);
  assert.ok(g.api.uebersicht(S).includes('Kunst'));
  assert.deepEqual(plain(PS.Packs.errors()), []);
});
