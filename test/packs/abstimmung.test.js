// Pack abstimmung (Integrator): Gewichte und Pack-Zahlen werden beim Aktivieren gesetzt, nur für geladene Packs.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness.js');

test('Mit allen Packs: Ausflugsgewichte und Pack-Zahlen sind gesetzt', () => {
  const g = H.game({ packs: 'all', seed: 1 });
  const { PS } = g;
  const api = PS.Packs.def('abstimmung').api;
  for (const id of Object.keys(api.AKTIONEN)) if (PS.R.actions[id]) assert.strictEqual(PS.Tuning.actions[id], api.AKTIONEN[id], id);
  for (const id of Object.keys(api.PACKS)) {
    if (!PS.Packs.has(id)) continue;
    for (const k of Object.keys(api.PACKS[id])) assert.strictEqual(PS.Packs.def(id).tune[k], api.PACKS[id][k], id + '.' + k);
  }
  assert.strictEqual(PS.Packs.errors().length, 0);
  g.run(60).check();
});

test('Allein (ohne die abgestimmten Packs): keine Fehler, nichts gesetzt', () => {
  const g = H.game({ packs: ['abstimmung'] });
  assert.ok(g.PS.Packs.has('abstimmung'));
  assert.strictEqual(g.PS.Packs.errors().length, 0);
  assert.strictEqual(Object.keys(g.PS.Tuning.actions).filter((a) => g.PS.R.actions[a]).length, 0);
  g.run(30).check();
});

// Querprüfung (Integrator, nach dem QA-Lauf zu spielbar-2): Jeder Sticker, den ein Pack beim Album anmeldet, zeichnet
// im Album-Vertrag draw(x, y, grau), grau und bunt, mehrmals (Quarantäne nach 3 Fehlern), ohne Zufall und NaN.
test('Mit allen Packs: jeder Album-Sticker zeichnet grau und bunt ohne Fehler (keine Quarantäne beim Blättern)', () => {
  const g = H.game({ packs: 'all', seed: 3 });
  const { PS, S } = g;
  const A = PS.Packs.api('album');
  if (!A) return;
  const cc = PS.Debug.countingContext();
  PS.Art.begin(cc, { camX: 0, viewW: 352, H: 216, extra: 0 });
  const zeichneAlle = (wie) => {
    const items = A.stickerReiter(S).items;
    for (const it of items) {
      for (let k = 0; k < 3; k++) {
        const r0 = PS.U.rngCalls();
        cc.reset();
        it.draw(PS.Art, 0, 0, 48, 44);
        assert.strictEqual(cc.counts.nan, 0, it.id + ' ' + wie + ': NaN');
        assert.strictEqual(PS.U.rngCalls(), r0, it.id + ' ' + wie + ': Zufall beim Zeichnen');
      }
    }
    return items;
  };
  const items = zeichneAlle('grau');
  assert.ok(items.length > 50, items.length + ' Sticker');
  // alle als gefunden markieren (Sticker-ids aus den Kachel-ids zurückgewinnen) und bunt zeichnen
  const kind = PS.Sim.findChar(S, 'kind');
  let gefunden = 0;
  for (const it of items) {
    const teile = it.id.slice('album:sticker-'.length).split('-');
    for (let i = 1; i < teile.length; i++) {
      if (A.gefunden(S, teile.slice(0, i).join('-') + ':' + teile.slice(i).join('-'), { c: kind })) { gefunden++; break; }
    }
  }
  assert.strictEqual(gefunden, items.length, 'alle Sticker gefunden');
  zeichneAlle('bunt');
  g.run(5);
  assert.strictEqual(JSON.stringify(PS.Packs.list().filter((p) => p.quarantined).map((p) => p.id)), '[]');
  assert.strictEqual(PS.Packs.errors().length, 0);
});

// Querprüfung (Integrator, Stresslauf Seed 56): Ein Wandding, das eine Figur über einer Innenwand abstellt
// (PS.World.addObject schiebt Wanddinge nicht ins Zimmer), kommt nach dem Laden an derselben Stelle zurück.
test('Wandding über einer Innenwand: Spielstand hin und zurück gleich (Laden schiebt Wanddinge nicht)', () => {
  const g = H.game({ packs: ['basteln'], seed: 2 });
  const { PS, S } = g;
  const t = PS.R.types['basteln:bildrahmen'];
  assert.ok(t && t.wall);
  const L = PS.Loc.get('zuhause');
  let x = -1;
  for (let v = 120; v < 400 && x < 0; v++) if (L.placeX(0, v, t.w) !== v) x = v;
  assert.ok(x > 0, 'eine Stelle über einer Innenwand');
  const o = PS.World.addObject(S, { type: 'basteln:bildrahmen', loc: 'zuhause', level: 0, x, reason: 'abgestellt' });
  assert.ok(o && o.x === x);
  g.roundtrip();
});
