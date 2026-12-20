'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../helpers/harness');
const ID = 'beziehungen', plain = (o) => JSON.parse(JSON.stringify(o));
function fixture(extra) {
  const g = H.game({ packs: [ID, 'miteinander', 'stadt', ...(extra || [])], seed: 1 });
  const { PS, S } = g, api = PS.Packs.api(ID);
  function person(stage = 'erwachsen', x = 180, spec = {}) {
    const c = PS.Life.spawn(S, Object.assign({ stage }, spec), { loc: PS.Loc.home, level: 0, x });
    assert.ok(c); return c;
  }
  const a = person(), b = person('erwachsen', 195);
  const mode = () => PS.Haushalt.setModus(S, 'lebensgeschichte');
  const act = (art, p = a, q = b) => { assert.ok(api.begegnen(S, p, q, art), art); g.run(2); };
  return { g, PS, S, api, a, b, person, mode, act };
}

test('Registrierung, Kontaktbuch und Miteinander-Rad nur in Lebensgeschichte', () => {
  const { PS, S, api, a, b, mode } = fixture();
  assert.deepEqual(plain(PS.Packs.errors()), []);
  const entries = () => PS.Packs.api('miteinander').eintraege(S, a, b).map((e) => e.id);
  const buttons = () => PS.UI.layout(S).buttons.map((x) => x.id);
  assert.ok(!entries().includes(ID + ':kontakt'));
  assert.ok(!buttons().includes(ID + ':buch'));
  assert.equal(api.kontaktbuch(S, a), false);
  assert.equal(api.begegnen(S, a, b, 'vorstellen'), false);
  mode();
  assert.ok(entries().includes(ID + ':kontakt'));
  assert.ok(buttons().includes(ID + ':buch'));
  assert.ok(PS.Packs.api('miteinander').starten(S, a, ID + ':kontakt', b));
  assert.equal(PS.UI.panel.state().id, ID + ':menue');
  PS.Haushalt.setModus(S, 'puppenstube');
  assert.equal(PS.UI.panel.state(), null);
  assert.ok(!buttons().includes(ID + ':buch'));
});

test('Echte Begegnungen, Freundschaft und Romantik sind getrennt; Schutz von Minderjährigen und Verwandten', () => {
  const { g, PS, S, api, a, b, person, mode, act } = fixture();
  mode();
  const kind = person('kind', 210), teen = person('teen', 220);
  assert.ok(api.romantikMoeglich(S, a, b));
  assert.equal(api.romantikMoeglich(S, a, kind), false);
  assert.equal(api.romantikMoeglich(S, a, teen), false);
  assert.equal(api.kann(S, a, kind, 'blumen'), false);
  assert.ok(PS.Haushalt.elternSetzen(S, b, [a]));
  assert.equal(api.romantikMoeglich(S, a, b), false);
  assert.ok(PS.Haushalt.elternSetzen(S, b, []));
  assert.equal(api.kontakt(S, a, b).bekannt, false);
  act('vorstellen');
  assert.equal(api.kontakt(S, b, a).bekannt, true);
  assert.equal(api.kontakt(S, a, b).freundschaft, 10);
  assert.equal(api.kontakt(S, a, b).herz, 0);
  act('freundschaft');
  assert.equal(api.kontakt(S, a, b).freundschaft, 22);
  assert.equal(a.fam.partner, null);
  act('blumen');
  assert.equal(api.kontakt(S, a, b).herz, 15);
  assert.equal(a.fam.partner, null);
  assert.ok(!api.kann(S, a, b, 'paar'));
  assert.equal(api.begegnen(S, a, b, 'date'), false, 'kein Date zuhause vortäuschen');
  g.check();
});

test('Date verlangt tatsächlichen Ortswechsel; Paar, Verlobung und Hochzeit sind ausdrücklich und dauerhaft', () => {
  const { g, PS, S, api, a, b, person, mode, act } = fixture();
  mode();
  PS.Life.bump(S, a, b, 60);
  act('blumen'); act('blumen');
  const before = api.kontakt(S, a, b);
  assert.ok(api.date(S, a, b, 'stadt'));
  assert.equal(api.kontakt(S, a, b).dates, 0);
  g.run(15);
  assert.equal(a.loc, 'stadt'); assert.equal(b.loc, 'stadt');
  assert.equal(api.kontakt(S, b, a).dates, 1);
  assert.ok(api.kontakt(S, a, b).herz > before.herz);
  assert.equal(a.fam.partner, null);
  a.x = PS.Loc.get(b.loc).clampX(b.level, b.x - 12); a.level = b.level;
  act('paar');
  assert.equal(a.fam.partner, b.id); assert.equal(b.fam.partner, a.id);
  assert.equal(api.kontakt(S, a, b).status, 'paar');
  assert.ok(api.date(S, a, b, 'stadt')); g.run(3);
  a.x = PS.Loc.get(b.loc).clampX(b.level, b.x - 12); a.level = b.level;
  act('haendchen'); act('verloben');
  if (api.kontakt(S, a, b).herz < 80) act('blumen');
  act('heiraten');
  assert.equal(api.kontakt(S, a, b).status, 'verheiratet');
  const c = person('erwachsen', 230);
  assert.equal(api.romantikMoeglich(S, a, c), false);
  assert.equal(api.romantikMoeglich(S, b, c), false);
  assert.equal(a.fam.partner, b.id);
  const r = g.reload(), ar = r.PS.Packs.api(ID);
  assert.equal(ar.kontakt(r.S, a.id, b.id).status, 'verheiratet');
  assert.deepEqual(plain(ar.kontakt(r.S, b.id, a.id)), plain(api.kontakt(S, a, b)));
  assert.ok(ar.kann(r.S, a.id, b.id, 'trennen'));
  g.roundtrip();
  a.x = PS.Loc.get(b.loc).clampX(b.level, b.x - 12); a.level = b.level;
  act('trennen');
  assert.equal(a.fam.partner, null); assert.equal(b.fam.partner, null);
  assert.equal(api.kontakt(S, b, a).status, null);
  assert.equal(api.kontakt(S, b, a).herz, 0);
  assert.ok(api.romantikMoeglich(S, a, c));
});

test('Keine implizite Überschreibung einseitiger Altpartner; Kontakt zu abgelegter Figur einladen', () => {
  const { PS, S, api, a, b, person, mode } = fixture();
  mode();
  const c = person('erwachsen', 230);
  a.fam.partner = c.id; // Defekter/altersbedingt vorhandener Altstand, nicht stillschweigend ändern.
  assert.equal(api.romantikMoeglich(S, a, b), false);
  assert.equal(api.romantikMoeglich(S, a, c), false);
  assert.equal(a.fam.partner, c.id);
  PS.Life.bump(S, a, b, 20);
  assert.ok(PS.Life.remove(S, b, 'heimweg'));
  assert.ok(api.kontakte(S, a).some((p) => p.id === b.id));
  assert.ok(api.einladen(S, a, b));
  assert.ok(PS.Sim.findChar(S, b.id));
  assert.ok(PS.Life.remove(S, b, 'arbeit'));
  assert.equal(api.einladen(S, a, b), false);
});

test('Adoption erzeugt einen neuen beaufsichtigten Hausbewohner mit verknüpftem Elternteil', () => {
  const { PS, S, api, a, mode } = fixture();
  assert.equal(api.adoptieren(S, a), false);
  mode();
  const kid = api.adoptieren(S, a);
  assert.ok(kid);
  assert.equal(kid.stage, 'kind');
  assert.deepEqual(plain(kid.fam.parents), [a.id]);
  assert.ok(PS.Haushalt.verwandt(S, a, kid));
  assert.ok(PS.Haushalt.bewohner(S, PS.Loc.home).some((c) => c.id === kid.id));
});

test('Kontaktbuch ist über echten Knopf und Kacheltipp erreichbar; enger HUD-Rand überlappt nicht', () => {
  const { g, PS, S, api, a, b, mode } = fixture();
  mode(); PS.Sim.Cmd.select(S, a);
  const geo = PS.UI.layout(S), button = geo.buttons.find((e) => e.id === ID + ':buch');
  assert.ok(button);
  PS.UI.input.down(button.x + 5, button.y + 5); PS.UI.input.up(button.x + 5, button.y + 5);
  assert.equal(PS.UI.panel.state().id, ID + ':kontaktbuch');
  PS.UI.panel.close();
  assert.ok(api.pairPanel(S, a, b));
  const p = PS.UI.layout(S).panel;
  PS.UI.input.down(p.tilesX + 23, p.tileY + 18); PS.UI.input.up(p.tilesX + 23, p.tileY + 18);
  g.run(2);
  assert.ok(api.kontakt(S, a, b).bekannt);
  const full = H.game({ seed: 2 });
  full.PS.Haushalt.setModus(full.S, 'lebensgeschichte');
  const layout = full.PS.UI.layout(full.S, { camX: 0, viewW: 288, H: 216, extra: 0 });
  const top = layout.buttons.filter((e) => e.y === 4);
  for (const x of top) for (const h of layout.hud) assert.ok(x.x + 16 <= h.x || h.x + h.w <= x.x, `${x.id} kollidiert mit ${h.id}`);
});


test('Unterbrochene Begegnung zählt nicht; WG-Umzug bewahrt Freundschaft und prüft Aufsicht', () => {
  const { g, PS, S, api, a, b, mode } = fixture(['nachbarn']);
  mode();
  assert.ok(api.begegnen(S, a, b, 'vorstellen'));
  PS.Sim.cancel(S, b); g.run(2);
  assert.equal(api.kontakt(S, a, b).bekannt, false);
  // Zwei freiwillige erwachsene Freunde können ohne Partnerschaft gemeinsam wohnen.
  assert.ok(PS.Life.setHome(S, b, 'nachbarn'));
  PS.Life.bump(S, a, b, 64);
  assert.ok(api.kann(S, a, b, 'zusammenziehen'));
  assert.ok(api.zusammenziehen(S, a, b));
  assert.equal(PS.Life.homeOf(b), PS.Loc.home);
  assert.equal(b.fam.partner, null);
  assert.equal(a.fam.partner, null);
});

test('Bekannten Gast des Nachbarsleben-Packs ohne neue ID oder verlorene Freundschaft zurückholen', () => {
  const { g, PS, S, api, a, mode } = fixture(['nachbarsleben']);
  mode();
  const n = PS.Packs.api('nachbarsleben');
  const t = n.kontakte(S).find((row) => row.id === 'lindenweg').bewohner.find((c) => c.stage === 'erwachsen');
  const b = n.gast(S, t.id, PS.Loc.home);
  assert.ok(b);
  PS.Life.bump(S, a, b, 48);
  assert.ok(n.heimweg(S, b.id)); g.run(10);
  assert.ok((S.away || []).some((w) => w.rec.id === b.id && w.reason === 'nachbarsleben'));
  assert.ok(api.einladen(S, a, b.id));
  assert.equal(PS.Sim.findChar(S, b.id).id, b.id);
  assert.equal(api.kontakt(S, a, b.id).freundschaft, 48);
});


test('Freundesausflug aus gewählter Kontaktgruppe reist wirklich und verbessert nur Freundschaft', () => {
  const { g, PS, S, api, a, b, person, mode } = fixture();
  mode(); const c = person('erwachsen', 215);
  PS.Life.bump(S, a, b, 25); PS.Life.bump(S, a, c, 30);
  assert.deepEqual(plain(api.ausflugFreunde(S, a).map((p) => p.id)).sort(), [b.id, c.id].sort());
  // Dritter Kontaktbuch-Reiter führt zur gemeinsamen Unternehmung.
  assert.ok(api.kontaktbuch(S, a));
  const p = PS.UI.layout(S).panel;
  PS.UI.input.down(p.tabsX + 45, p.tabY + 5); PS.UI.input.up(p.tabsX + 45, p.tabY + 5);
  assert.equal(PS.UI.panel.state().tab, 2);
  PS.UI.panel.close();
  assert.equal(api.ausflug(S, a, [a], 'stadt'), false);
  assert.equal(api.ausflug(S, a, [b, c], PS.Loc.home), false);
  assert.ok(api.ausflug(S, a, [b, c], 'stadt'));
  assert.equal(api.kontakt(S, a, b).freundschaft, 25);
  g.run(12);
  assert.equal(a.loc, 'stadt'); assert.equal(b.loc, 'stadt'); assert.equal(c.loc, 'stadt');
  assert.ok(api.kontakt(S, a, b).freundschaft >= 35);
  assert.ok(api.kontakt(S, a, c).freundschaft >= 40);
  assert.equal(api.kontakt(S, a, b).herz, 0);
  assert.equal(api.kontakt(S, a, c).herz, 0);
  assert.equal(a.fam.partner, null);
});
