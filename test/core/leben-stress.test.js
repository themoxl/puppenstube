// Stresslauf Leben und Tiere (02 §8 Vertragstest 3, Teil von Spur E): 8 Figuren, 4 Tiere, 2 Stunden mit
// Tag/Nacht-Wechsel alle 5 Minuten und Kinder-Eingaben; dazu Weggehen und Zurückkommen. Offline:  npm test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/kern');

test('Stresslauf 2 h: 8 Figuren, 4 Tiere, Tag/Nacht alle 5 min, Fuzz — Invarianten halten', () => {
  const g = H.game({ seed: 12 });
  const { Life, Pets } = g.PS;
  g.run(0.1);
  for (const stage of ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior']) assert.ok(Life.spawn(g.S, { stage, look: { outfit: 3 } }), stage);
  ['#4a3d3d', '#fffaf2', '#a3a3ad'].forEach((color, i) => assert.ok(Pets.spawn(g.S, 'katze', { level: i % 2, x: 80 + i * 110, look: { color } })));
  assert.deepStrictEqual([g.S.chars.length, Pets.list(g.S).length], [8, 4]);
  const stats = g.fuzz(2 * 3600, { dayToggle: 300, checkEvery: 10 });
  assert.ok(stats.taps > 1000 && stats.drags > 500 && stats.days >= 20, JSON.stringify(stats));
  assert.ok(g.S.day >= 10, 'Tage gezählt: ' + g.S.day);
  // Spielstand hin und zurück mit 8 Figuren und 4 Tieren (Spielstand v2)
  g.roundtrip();
  const r = g.reload();
  assert.deepStrictEqual([r.S.chars.length, r.PS.Pets.list(r.S).length, r.S.day], [8, 4, g.S.day]);
  r.run(60).check();
});

test('Kommen und Gehen über Tage: sendAway an Werktagen, Gäste gehen heim, Ablage bleibt gültig', () => {
  const g = H.game({ seed: 13 });
  const { Life, Cal, Sim } = g.PS;
  g.run(0.1);
  let returned = 0, away = 0;
  g.PS.on('charReturned', () => returned++);
  g.PS.on('charAway', () => away++);
  // Papa geht an Werktagen um 8 zur Arbeit und kommt um 16 Uhr zurück; jeden Morgen kommt ein Gast
  g.PS.on('dayStart', (e) => {
    const papa = Sim.findChar(e.S, 'papa');
    if (e.workday && papa) Life.sendAway(e.S, papa, { reason: 'arbeit', until: { day: e.day, h: 16 } });
    const gast = Life.spawn(e.S, { stage: 'kind', look: {}, home: null }, { reason: 'besuch' });
    if (gast) Life.sendAway(e.S, gast, { reason: 'besuch-ende', until: e.S.gameTime + 10 * 3600 });
  });
  for (let d = 0; d < 7; d++) {
    g.run(Cal.DAY_SECONDS);
    g.check();
    // Gäste, die noch da sind, gehen abends heim (in die Ablage, ohne Rückkehr)
    for (const c of g.S.chars.slice()) if (c.home === null && !c._leave) Life.leave(g.S, c, 'heimweg');
  }
  assert.ok(g.S.day >= 7);
  assert.ok(returned >= 4, 'Papa kam zurück: ' + returned);
  assert.ok(away >= 10, 'in die Ablage: ' + away);
  assert.ok(Life.away(g.S).length <= g.PS.LIMITS.away);
  assert.ok(Sim.findChar(g.S, 'papa') || Life.away(g.S).some((e) => e.rec.id === 'papa'));
  g.run(60).check();
  g.roundtrip();      // Ablage, Rückkehrzeiten und Gäste überstehen Speichern und Laden
});
