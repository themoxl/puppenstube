// Tests für das Pack „Familienbuch“ (familien-editor). Schlank nach Elternwunsch: Registrierung, Antippen,
// Benutzen, eigene Aktionen, Bildtafeln zeichnen, sanitize, Geld aus / ohne optionale Packs, Einzug und Auszug.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const H = require('../helpers/harness');

const ID = 'familien-editor';
const WAND = ID + ':familienwand', KOFFER = ID + ':koffer', BAU = ID + ':baukasten';
const LOOK = { skin: '#c68a5c', hair: '#c8642e', hairStyle: 'short', outfit: 1, beard: false, accessories: [] };

const spiel = (opts) => H.game(Object.assign({ packs: [ID] }, opts || {}));
const api = (g) => g.PS.Packs.api(ID);
const def = (g) => g.PS.Packs.def(ID);
const char = (g, id) => g.PS.Sim.findChar(g.S, id);
const plain = (x) => JSON.parse(JSON.stringify(x));   // vm-Kontext hat eigene Prototypen

const setze = (g, type, level, x) => g.S.objects.find((o) => o.type === type) || g.PS.World.addObject(g.S, { type, loc: 'zuhause', level, x });
function rect(g, o) { const r = g.PS.Loc.of(o).objRect(o); return Object.assign({ cx: r.x + r.w / 2 }, r); }

test('aktiviert: Buch-Knopf unten links, Familienwand, Koffer, Aktionen mit Ring, Klänge, Symbole, Preis', () => {
  const g = spiel();
  const P = g.PS;
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
  const b = P.R.ui.buttons.find((x) => x.id === ID + ':buch');
  assert.ok(b && b.slot === 'unten-links' && P.R.icons[b.icon]);
  for (const t of [WAND, KOFFER]) assert.ok(P.R.types[t].sprite && typeof P.R.types[t].draw === 'function', t);
  assert.ok(P.R.items[KOFFER] && P.R.items[KOFFER].objType === KOFFER);
  const ring = P.R.actions[ID + ':begruessen'].ring;
  assert.ok(ring && P.R.icons[ring.icon]);
  for (const s of ['family_doorbell', 'family_suitcase', 'family_welcome', 'family_dice', 'family_page']) assert.ok(P.audio.has(ID + ':' + s), s);
  for (const tab of api(g).bauTafel(g.S).tabs) assert.ok(P.R.icons[tab.icon], tab.icon);
  // Geld „aus“ bzw. ohne geld: alles gratis, Preis kommt nur aus catalog.price
  assert.strictEqual(P.Wallet.enabled(g.S), false);
  assert.strictEqual(P.Wallet.price(WAND), 3);
  assert.strictEqual(P.Wallet.pay(g.S, 3), true);
});

test('Familienwand: Antippen lässt die Porträts winken, Bewohner darauf freut sich', () => {
  const g = spiel();
  const o = setze(g, WAND, 0, 226), t = g.PS.R.types[WAND];
  const n0 = g.S.particles.length;
  t.tap(g.S, o, rect(g, o));
  assert.ok(o.state.open > 0);
  assert.ok(g.S.particles.length > n0);
  const mama = char(g, 'mama');
  assert.strictEqual(t.receive(g.S, o, mama), true);
  assert.ok(g.S.particles.some((p) => p.kind === 'heart'));
  for (const night of [false, true]) {   // Porträts der echten Bewohner, ohne Zufall (HD: Brett + 3 Porträts)
    const r = g.draw(WAND, { night });
    assert.strictEqual(r.rngCalls, 0);
    assert.strictEqual(r.fillRect, 0, r.fillRect + ' Rechtecke');
    assert.ok(r.drawImage >= 1 && r.drawImage <= 5, r.drawImage + ' Bilder');
  }
  // ohne Bilddaten (Laden) nur noch ein schlichter Platzhalter statt des alten Bilds (plan/08 §5: Platz im Budget)
  const alt = H.game({ packs: [ID], art: false });
  setze(alt, WAND, 0, 226);
  const r = alt.draw(WAND);
  assert.ok(r.fillRect > 0 && r.fillRect <= 4, r.fillRect + ' Rechtecke');
  assert.strictEqual(r.nan, 0);
  assert.deepStrictEqual(plain(alt.PS.Packs.errors()), []);
});

test('Familienwand benutzen (Cmd.use): Figur geht hin und schaut die Bilder an', () => {
  const g = spiel();
  const o = setze(g, WAND, 0, 226), mama = char(g, 'mama');
  assert.ok(g.PS.Sim.Cmd.use(g.S, mama, o));
  let benutzt = false;
  for (let i = 0; i < 300 && !benutzt; i++) { g.run(0.1); benutzt = mama.mode === 'use' && mama.use && mama.use.objId === o.id; }
  assert.ok(benutzt, 'Mama kommt nicht an der Familienwand an');
  const n0 = g.S.particles.length;
  g.PS.R.types[WAND].use.end(g.S, mama, o, false);
  assert.ok(g.S.particles.length > n0);
  g.check();
});

test('Koffer: Antippen öffnet ihn, Kleider und Funkeln fliegen heraus', () => {
  const g = spiel();
  const o = setze(g, KOFFER, 0, 420);
  const n0 = g.S.particles.length;
  g.PS.R.types[KOFFER].tap(g.S, o, rect(g, o));
  assert.ok(o.state.open > 0);
  assert.ok(g.S.particles.length >= n0 + 4);
  const r = g.draw(KOFFER);
  assert.strictEqual(r.rngCalls, 0);
});

test('Begrüßen und Auspacken: die anderen planen zur neuen Figur zu gehen, Auspacken nur mit Einzugskoffer', () => {
  const g = spiel();
  const P = g.PS, S = g.S, A = P.R.actions;
  const mama = char(g, 'mama'), papa = char(g, 'papa');
  S.ext = S.ext || {};
  S.ext[ID] = def(g).save.sanitize({ neu: [{ id: 'papa', bis: (S.gameTime || S.time) + 60, gruss: [] }] });
  const plan = A[ID + ':begruessen'].plan(S, mama, {});
  assert.deepStrictEqual(plain(plan), { score: 65, target: 'papa' });
  assert.strictEqual(A[ID + ':begruessen'].plan(S, papa, {}), null);
  assert.strictEqual(A[ID + ':begruessen'].ring.when(S, mama, papa), true);
  assert.ok(api(g).begruessen(S, mama, papa));
  assert.strictEqual(A[ID + ':begruessen'].plan(S, mama, {}), null, 'schon begrüßt');
  assert.ok(S.particles.filter((p) => p.kind === 'heart').length >= 4);

  const aus = A[ID + ':koffer_auspacken'];
  assert.strictEqual(aus.plan(S, mama, {}), null);
  mama.item = KOFFER; mama.itemData = { einzug: 1 };
  assert.strictEqual(aus.plan(S, mama, {}).score, 55);
  assert.ok(api(g).auspacken(S, mama));
  g.run(5).check();
});

test('Ausziehen über die Haustür übernimmt charDropped; die letzte Figur bleibt', () => {
  const g = spiel();
  const P = g.PS, S = g.S, kind = char(g, 'kind');
  const e = { S, c: kind, onHotspot: { id: 'haustuer', tags: ['haustuer'] }, handled: false };
  P.emit('charDropped', e);
  assert.strictEqual(e.handled, true);
  const e2 = { S, c: kind, onChar: char(g, 'mama'), handled: false };
  P.emit('charDropped', e2);
  assert.strictEqual(e2.handled, false, 'Figur auf Figur gehört miteinander/Kern');
  S.chars = [kind];
  assert.strictEqual(api(g).ausziehen(S, kind), false);
  g.run(2);
});

test('Baukasten: Bildtafeln zeichnen ohne Zufall/NaN, Kacheln ändern den Entwurf, Umstylen wirkt', () => {
  const g = spiel();
  const P = g.PS, S = g.S, a = api(g), mama = char(g, 'mama');
  const cc = P.Debug.countingContext();
  P.Art.begin(cc, H.VIEW);
  const r0 = P.U.rngCalls();
  const buch = a.buchTafel(S);
  assert.strictEqual(buch.tabs[0].items.length, 1 + 3, 'Plus und drei Bewohner');
  for (const t of buch.tabs) for (const it of t.items) it.draw(P.Art, 10, 10, 48, 44);

  assert.ok(a.oeffneBaukasten(S, mama));
  assert.strictEqual(a.entwurf().charId, 'mama');
  const bau = a.bauTafel(S);
  assert.ok(bau.tabs.length >= 7);
  for (const t of bau.tabs) for (const it of t.items) it.draw(P.Art, 10, 10, 48, 44);
  P.R.ui.modes[BAU].draw(cc, S, { viewW: 320, H: 216 });
  assert.strictEqual(P.U.rngCalls() - r0, 0, 'Zeichnen ruft den Zufall auf');
  assert.strictEqual(cc.counts.nan, 0);

  const stufe = bau.tabs[0].items.find((it) => it.id === ID + ':st_senior');
  assert.ok(stufe.tap(S));
  assert.strictEqual(a.entwurf().stage, 'senior');
  // Bedienung des Baukastens wie mit dem Finger (Ansicht 320×216): Reiter, Kachel, Wischen, Häkchen
  const M = P.R.ui.modes[BAU], kh = Math.min(100, Math.max(64, Math.round(216 / 2) - 30));
  const tabY = 26 + kh + 4, tileY = tabY + 21, tilesX = 26 + Math.round((290 - (5 * 50 - 2)) / 2);
  const tipp = (sx, sy, sx2) => { M.down({ sx, sy }); M.up({ sx: sx2 == null ? sx : sx2, sy }); };
  tipp(26 + 4 * 20 + 8, tabY + 8);                       // Reiter Haarfarbe (11 Farben → 3 Seiten)
  tipp(tilesX + 20, tileY + 20, tilesX - 30);            // nach links wischen → Seite 2
  tipp(tilesX + 20, tileY + 20);
  assert.strictEqual(a.entwurf().look.hair, a.bauTafel(S).tabs[4].items[5].id.slice((ID + ':haar_').length));   // 1. Kachel auf Seite 2
  tipp(26 + 7 * 20 + 8, tabY + 8);                       // Reiter Stimme, dritter Mund = tief
  tipp(tilesX + 2 * 50 + 20, tileY + 20);
  assert.strictEqual(a.entwurf().voice.pitch, 160);
  const hair = a.entwurf().look.hair;
  tipp(102 + 116 - 12, 26 + kh - 12);                    // Häkchen: Mama wird umgestylt
  assert.strictEqual(a.entwurf(), null);
  assert.strictEqual(mama.voice.pitch, 160);
  assert.strictEqual(mama.look.hair, hair);

  let ev = 0;
  P.on(ID + ':umgestylt', () => { ev++; });
  mama.voice.pitch = 235;
  assert.ok(a.umstylen(S, mama, { look: Object.assign({}, LOOK, { outfit: 2 }), voice: { pitch: 300 } }));
  assert.strictEqual(mama.look.outfit, 2);
  assert.strictEqual(mama.look.skin, LOOK.skin);
  assert.strictEqual(mama.voice.pitch, 300);
  assert.strictEqual(ev, 1);
  g.run(3).check();
});

test('Würfel: zufällige Figuren sind gültig (Stufe, Farben, Alltags-Outfit, Stimme)', () => {
  const g = spiel();
  const P = g.PS, a = api(g);
  for (let i = 0; i < 40; i++) {
    const z = a.zufallsFigur(g.S);
    assert.ok(['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'].includes(z.stage));
    assert.match(z.look.skin, /^#[0-9a-f]{6}$/);
    assert.match(z.look.hair, /^#[0-9a-f]{6}$/);
    const out = P.OUTFITS[z.look.outfit];
    assert.ok(out && out.style !== 'pyjama');
    assert.ok([140, 150, 215, 235, 280, 320, 380, 420].includes(z.voice.pitch), String(z.voice.pitch));   // Standard je Stufe (plan/08)
    assert.ok(!z.look.beard || z.stage === 'erwachsen' || z.stage === 'senior');
    assert.ok(z.look.beard === false || P.Art.BEARDS.includes(z.look.beard), 'Bart ist ein Stil: ' + z.look.beard);
    assert.ok(z.look.geschlecht === 'w' || z.look.geschlecht === 'm');
  }
});

test('Unsinnsdaten werden gesäubert', () => {
  const g = spiel();
  const s = (d) => plain(def(g).save.sanitize(d));
  const leer = { neu: [], einzuege: 0 };
  assert.deepStrictEqual(s(undefined), leer);
  assert.deepStrictEqual(s(null), leer);
  assert.deepStrictEqual(s('quatsch'), leer);
  assert.deepStrictEqual(s({ neu: 'x', einzuege: 'viel' }), leer);
  const d = s({ einzuege: -5, neu: [{ id: 'a', bis: 'nie' }, { id: 7 }, null, { id: 'b', bis: 12, gruss: ['mama', 3, null] },
    { id: 'c', bis: 1 }, { id: 'd', bis: 1 }, { id: 'e', bis: 1 }, { id: 'f', bis: 1 }] });
  assert.strictEqual(d.einzuege, 0);
  assert.strictEqual(d.neu.length, 4);
  assert.deepStrictEqual(d.neu[0], { id: 'c', bis: 1, gruss: [] });
  assert.deepStrictEqual(s({ neu: [{ id: 'b', bis: 12, gruss: ['mama', 3] }], einzuege: 2.7 }), { neu: [{ id: 'b', bis: 12, gruss: ['mama'] }], einzuege: 2 });
});

test('ohne optionale Packs, Elternschalter aus, Grenze: Einziehen scheitert freundlich, Spielstand hin und zurück', () => {
  const g = spiel();
  const P = g.PS, a = api(g);
  for (const id of ['charakter', 'album', 'besuch', 'wachsen', 'miteinander', 'gefuehle', 'geld']) assert.strictEqual(P.Packs.has(id), false);
  assert.ok(!a.bauTafel(g.S).tabs.some((t) => t.icon === ID + ':herz'), 'Eigenschaften nur mit charakter');
  P.Settings.set(ID, 'einziehen', false);
  assert.strictEqual(a.einziehen(g.S, { stage: 'kind', look: LOOK }), null);
  assert.ok(!a.buchTafel(g.S).tabs[0].items.some((it) => it.id === ID + ':plus'));
  assert.strictEqual(a.oeffneBaukasten(g.S, null), false);
  P.Settings.set(ID, 'einziehen', true);
  g.run(10).check().roundtrip();
});

test('Einziehen: klingelt, Koffer, wohnt zuhause, Begrüßung wird geplant', () => {
  const g = spiel();
  const a = api(g);
  let ev = null, grund = null;
  g.PS.on(ID + ':einzug', (e) => { ev = e; });
  g.PS.on('charSpawned', (e) => { grund = e.reason; });
  const c = a.einziehen(g.S, { stage: 'kind', look: LOOK, voice: { pitch: 320 } });
  assert.ok(c && c.home === 'zuhause' && c.item === KOFFER);
  assert.ok(ev && ev.c === c && ev.neu === true);
  assert.strictEqual(grund, 'editor');
  assert.ok(a.istNeu(g.S, c.id));
  assert.ok(g.rank(char(g, 'mama')).some((p) => p.id === ID + ':begruessen'));
  g.run(60).check();
  assert.notStrictEqual(c.item, KOFFER, 'Koffer ist ausgepackt');
});

test('Dunkelster Hautton: helleres Lächeln und Wangen, Augen fast schwarz; andere Töne und fremde Farben bleiben', () => {
  const g = spiel();
  const P = g.PS, S = g.S, a = api(g);
  const DUNKEL = '#6e4430', G = { cheek: '#c8705e', faceInk: '#0f090b', mouthOpen: '#e08a7c' };
  const gesicht = (l) => ({ cheek: l.cheek, faceInk: l.faceInk, mouthOpen: l.mouthOpen });
  const c = a.einziehen(S, { stage: 'kleinkind', look: Object.assign({}, LOOK, { skin: DUNKEL }) });
  assert.deepStrictEqual(gesicht(c.look), G);
  const map = P.Art.figMap(c.look, P.Sim.outfits()[c.look.outfit]);      // der Figuren-Kern nimmt sie
  assert.strictEqual(map[P.Art.FIG_KEY.eye], G.faceInk);
  assert.strictEqual(map[P.Art.FIG_KEY.mouth], G.mouthOpen);
  // Umstylen auf hellere Haut: die eigenen Gesichtsfarben gehen wieder weg (Kernfarben je Hautton)
  assert.ok(a.umstylen(S, c, { look: LOOK, voice: { pitch: 300 } }));
  assert.deepStrictEqual(gesicht(c.look), { cheek: undefined, faceInk: undefined, mouthOpen: undefined });
  // Farben, die ein anderes Pack gesetzt hat, bleiben
  assert.ok(a.umstylen(S, c, { look: Object.assign({}, LOOK, { skin: DUNKEL, faceInk: '#123456' }), voice: { pitch: 300 } }));
  assert.strictEqual(c.look.faceInk, '#123456');
  assert.strictEqual(c.look.mouthOpen, G.mouthOpen);
  // Baukasten: Haut-Kachel antippen setzt die Farben im Entwurf, eine hellere nimmt sie wieder weg
  assert.ok(a.oeffneBaukasten(S, char(g, 'mama')));
  const haut = a.bauTafel(S).tabs.find((t) => t.icon === ID + ':haut').items;
  haut.find((it) => it.id === ID + ':haut_' + DUNKEL).tap(S);
  assert.deepStrictEqual(gesicht(a.entwurf().look), G);
  haut.find((it) => it.id === ID + ':haut_#f6d0b1').tap(S);
  assert.strictEqual(a.entwurf().look.faceInk, undefined);
  g.run(5).check().roundtrip();
});

test('Ausziehen in die Ablage und aus dem Familienbuch zurückholen (Koffer bleibt einer)', () => {
  const g = spiel();
  const a = api(g), kind = char(g, 'kind');
  assert.ok(a.ausziehen(g.S, kind));
  g.run(40);
  assert.ok(a.ablage(g.S).some((e) => e.rec.id === 'kind' && e.reason === 'auszug'));
  const tab = a.buchTafel(g.S).tabs.find((t) => t.icon === ID + ':ablage');
  assert.ok(tab && tab.items[0].tap(g.S));
  const wieder = char(g, 'kind');
  assert.ok(wieder && wieder.item === KOFFER && wieder.itemData.einzug);
  assert.ok(!g.S.objects.some((o) => o.type === KOFFER), 'kein zweiter Koffer vor der Tür');
  g.run(30).check();
  assert.notStrictEqual(wieder.item, KOFFER, 'Koffer ist ausgepackt');
});

// Umfärbe-Schlüssel je Bild: PS.Sprites.draw mitschreiben (der Zähl-Kontext nennt den Frame, pal steht in opts)
function mitPal(P, fn) {
  const sd = P.Sprites.draw, pals = [], namen = [];
  P.Sprites.draw = function (gg, n, x, y, o) { namen.push(n); pals.push((o && o.pal) || ''); return sd.apply(this, arguments); };
  let r;
  try { r = fn(); } finally { P.Sprites.draw = sd; }
  return { r, pals, namen };
}

test('HD: jeder Typ zeichnet über sprite ohne fehlende Frames, Porträts umgefärbt, Koffer zu/offen', () => {
  const g = spiel();
  const P = g.PS;
  assert.ok(P.Sprites && P.Sprites.has(WAND), 'Bilddaten des Packs geladen');
  const eigene = Object.keys(P.TYPES).filter((t) => P.Packs.owner('types', t) === ID);
  assert.deepStrictEqual(eigene.sort(), [WAND, KOFFER].sort());
  for (const type of eigene) {
    assert.ok(P.TYPES[type].sprite, type + ' ohne sprite');
    for (const night of [false, true]) {
      const r = g.draw(type, { night });
      assert.deepStrictEqual(r.missing, [], type + ': fehlende Frames');
      assert.strictEqual(r.fillRect, 0, type + ': Rechtecke statt Bild');
      assert.strictEqual(r.nan, 0);
      assert.ok(r.drawImage >= 1 && r.fillRect + r.drawImage <= 12, type + ': ' + r.drawImage + ' Bilder');
    }
  }
  const k = g.draw(KOFFER);
  assert.ok(k.sprites.includes(KOFFER) && k.sprites.includes(KOFFER + '.offen'), k.sprites.join(', '));
  // Familienwand: Brett, dann je Bewohner ein umgefärbtes Porträt; winkend aus dem Frame-Tag
  const { r: w, pals } = mitPal(P, () => g.draw(WAND, { state: { open: 0 } }));
  assert.ok(w.sprites.includes(WAND));
  const portraets = pals.filter((k) => k.indexOf('fig.' + ID + ':portraet|') === 0);
  assert.strictEqual(portraets.length, 3, 'Mama, Papa, Kind: ' + w.sprites.join(', ') + ' / ' + pals.join(', '));
  assert.strictEqual(new Set(portraets).size, 3, 'je Bewohner eigene Farben');
  const P0 = P.Sprites.anim('fig.' + ID + ':portraet.wink', 0), P1 = P.Sprites.anim('fig.' + ID + ':portraet.wink', 0.25);
  assert.notStrictEqual(P0, P1, 'Porträts wippen');
  assert.strictEqual(g.draw(WAND, { state: { open: 1.6 } }).missing.length, 0);
  // Hand-Ding, Konfetti, Symbole und Figurenteile des Packs sind als Frames da
  assert.strictEqual(P.R.items[KOFFER].sprite, 'item.' + KOFFER);
  for (let i = 0; i < 6; i++) assert.ok(P.Sprites.has('p.' + ID + ':konfetti.' + i));
  for (const n of Object.keys(P.R.icons).filter((x) => x.indexOf(ID + ':') === 0)) assert.ok(P.Sprites.has('icon.' + n), 'icon.' + n);
  for (const kl of ['k8', 'k9', 'k10']) {
    for (const st of ['bob', 'locken', 'dutt', 'zopf']) assert.ok(P.Sprites.has('fig.haar.' + kl + '.' + ID + ':' + st + '.vorn'));
    for (const z of ['brille', 'sommersprossen']) assert.ok(P.Sprites.has('fig.zub.' + kl + '.' + ID + ':' + z));
  }
});

test('HD: Tafeln, Baukasten, Konfetti und Koffer an der Hand zeichnen Bilder statt Rechtecke', () => {
  const g = spiel();
  const P = g.PS, S = g.S, a = api(g), mama = char(g, 'mama');
  const cc = P.Debug.countingContext({ sprites: true });
  P.Art.begin(cc, H.VIEW);
  const m0 = H.missingNow(P);
  const buch = a.buchTafel(S);
  buch.tabs[0].items[0].draw(P.Art, 10, 10, 48, 44);                         // Plus-Kachel
  assert.ok(cc.sprites.includes('ui.' + ID + ':plus') && cc.sprites.includes('item.' + ID + ':koffer'), cc.sprites.join(', '));
  assert.ok(a.oeffneBaukasten(S, mama));
  const bau = a.bauTafel(S);
  const f0 = cc.counts.fillRect;
  const stimmen = bau.tabs.find((t) => t.icon === ID + ':mund');
  const { pals, namen } = mitPal(P, () => {
    bau.tabs[0].items.forEach((it) => it.draw(P.Art, 10, 10, 48, 44));      // Stufen-Silhouetten
    stimmen.items.forEach((it) => it.draw(P.Art, 10, 10, 48, 44));
  });
  // Code bleiben nur die gelbe Markierung (gewählte Stufe, gewählte Stimme) und die Notenpunkte (≤ 2)
  assert.ok(cc.counts.fillRect - f0 <= 4, (cc.counts.fillRect - f0) + ' Rechtecke');
  assert.ok(pals.filter((k) => k.indexOf('fig.' + ID + ':silhouette|') === 0).length >= 6, 'Silhouetten umgefärbt');
  // Stimmen-Gesichter in Hautfarbe: Vorlagen-Hautton (#f6d0b1) bleibt wie gemalt, sonst umgefärbt
  const stimmBilder = namen.map((n, i) => [n, pals[i]]).filter(([n]) => n.indexOf('ui.' + ID + ':stimme.') === 0);
  assert.strictEqual(stimmBilder.length, 3, 'drei Stimmen-Gesichter: ' + namen.join(', '));
  for (const [, k] of stimmBilder) assert.ok(k === '' || k.indexOf('ui.' + ID + ':stimme|') === 0, 'Umfärbe-Gruppe ' + k);
  const f1 = cc.counts.fillRect, d1 = cc.counts.drawImage;
  P.R.particles[ID + ':konfetti'](P.Art, { seed: 0.5 }, 20, 20);
  assert.strictEqual(cc.counts.fillRect, f1);
  assert.strictEqual(cc.counts.drawImage, d1 + 1);
  assert.deepStrictEqual(H.missingSince(P, m0), []);
  assert.strictEqual(cc.counts.nan, 0);
});

test('S.ext des Packs übersteht Speichern und Laden ohne das Pack', () => {
  const g = spiel();
  g.S.ext[ID] = def(g).save.sanitize({ einzuege: 3 });
  g.roundtrip();
  const ohne = g.reload({ exclude: [ID] });
  const wieder = ohne.reload();
  assert.strictEqual(wieder.S.ext[ID].einzuege, 3);
});

// ---------------------------------------------------------------------------
// Familie gründen (plan/06 §3, Spur T2): Ablauf über dem leeren Haus, ohne Startbildschirm und ohne PS.Spiele
const GR = ID + ':gruenden';
function gruendenSpiel(packs) {
  const g = H.game({ packs: packs || [ID, 'haustiere'] });
  g.S = g.PS.Sim.newState({ familie: 'leer' });
  g.PS.state = g.S;
  const log = { done: [], cancel: 0 };
  const ok = api(g).gruenden({ S: g.S, onDone: (S, n) => log.done.push([S, n]), onCancel: () => { log.cancel++; } });
  return Object.assign(g, { log, ok, st: api(g).gruendenSchritte, stand: () => plain(api(g).gruendenStand()) });
}
// Baukasten-Häkchen antippen (die Anordnung entsteht beim Zeichnen)
function bauHaken(g) {
  const V = Object.assign({}, H.VIEW, { viewW: 380, H: 216, scale: 3 });
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, V);
  const w = 116, h = Math.max(64, Math.min(100, Math.round(V.H / 2) - 30)), x = Math.round(V.viewW / 2 - w / 2), y = 26;
  g.PS.UI.input.down(x + w - 12, y + h - 12);
  g.PS.UI.input.up(x + w - 12, y + h - 12);
}

test('Gründen: startet als Vollbild-Modus über dem leeren Haus, Uhr auf Vormittag, Reiter Figuren', () => {
  const g = gruendenSpiel();
  assert.strictEqual(g.ok, true);
  assert.strictEqual(g.PS.UI.mode(), GR);
  assert.strictEqual(api(g).gruenden({ S: g.S }), false, 'nur ein Ablauf zugleich');
  const s = g.stand();
  assert.deepStrictEqual([s.schritt, s.figuren.length, s.erwachsen, s.haus], [0, 0, false, 0]);
  g.run(30);
  assert.strictEqual(g.S.clock, 0.3);
  assert.strictEqual(g.S.chars.length, 0, 'bis zum Einzug zieht niemand ein');
  // Tippziele >= 48 CSS-px bei kleinem und großem Maßstab
  for (const sc of [1.8, 3.4]) {
    const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: sc });
    const L = g.st.layout(V);
    for (const r of [L.back, L.check].concat(L.tabs)) assert.ok(r.w * sc >= 48 && r.h * sc >= 48, JSON.stringify(r) + ' bei ' + sc);
    assert.ok(L.plus.w * sc >= 48 && L.wuerfel.w * sc >= 48);
  }
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, Object.assign({}, H.VIEW, { scale: 2 }));
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});

test('Gründen: Plus öffnet den Baukasten im Modus gründen, Häkchen stellt die Figur in die Reihe (kein Einzug)', () => {
  const g = gruendenSpiel();
  assert.strictEqual(g.st.neueFigur(g.S, 'erwachsen'), true);
  assert.strictEqual(g.PS.UI.mode(), BAU);
  const e = api(g).entwurf();
  assert.strictEqual(e.stage, 'erwachsen');
  e.name = 'Mama';
  bauHaken(g);
  assert.strictEqual(g.PS.UI.mode(), GR, 'zurück im Gründen');
  const s = g.stand();
  assert.strictEqual(s.figuren.length, 1);
  assert.strictEqual(s.figuren[0].stage, 'erwachsen');
  assert.strictEqual(s.figuren[0].name, 'Mama');
  assert.strictEqual(g.S.chars.length, 0);
  // Antippen in der Reihe: umstylen (gleiche Figur, neue Stufe)
  assert.strictEqual(g.st.umstylenInReihe(g.S, 0), true);
  assert.strictEqual(api(g).entwurf().name, 'Mama');
  api(g).entwurf().stage = 'senior';
  bauHaken(g);
  assert.strictEqual(g.stand().figuren.length, 1);
  assert.strictEqual(g.stand().figuren[0].stage, 'senior');
});

test('Gründen: mindestens ein Erwachsener, höchstens 6, Würfel, Wegziehen in den Koffer und zurück', () => {
  const g = gruendenSpiel();
  const kind = (stage) => ({ stage, look: LOOK, voice: { pitch: 300 }, eigenschaften: [] });
  g.st.dazu(kind('kind'));
  assert.strictEqual(g.stand().erwachsen, false);
  assert.strictEqual(g.st.weiter(g.S), false, 'Haken grau: kein Kind allein zu Hause');
  assert.strictEqual(g.st.schritt(2), false);
  assert.strictEqual(g.stand().schritt, 0);
  assert.strictEqual(g.st.einzug(g.S), false);
  g.st.zufallsDazu(g.S);
  assert.ok(['erwachsen', 'senior'].indexOf(g.stand().figuren[1].stage) >= 0, 'Würfel ohne Erwachsenen: zuerst einer');
  for (let i = 0; i < 6; i++) g.st.zufallsDazu(g.S);
  assert.strictEqual(g.stand().figuren.length, 6, 'höchstens 6');
  assert.strictEqual(g.st.neueFigur(g.S), false);
  assert.strictEqual(g.PS.UI.mode(), GR);
  // Ziehen nach unten (Finger): in den Koffer; antippen holt zurück
  const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, V);
  const r = g.st.layout(V).slots[0], cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  g.PS.UI.input.down(cx, cy); g.PS.UI.input.move(cx, cy + 12); g.PS.UI.input.move(cx, cy + 40); g.PS.UI.input.up(cx, cy + 40);
  assert.strictEqual(g.stand().figuren.length, 5);
  assert.strictEqual(g.stand().weg, 1);
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, V);
  const k = g.st.layout(V).koffer;
  g.PS.UI.input.down(k.x + 4, k.y + 4); g.PS.UI.input.up(k.x + 4, k.y + 4);
  assert.strictEqual(g.stand().figuren.length, 6);
  assert.strictEqual(g.stand().weg, 0);
  // kurzes Ziehen (schnappt zurück) entfernt nichts
  g.PS.UI.draw(g.PS.Debug.countingContext(), g.S, V);
  const r2 = g.st.layout(V).slots[1];
  g.PS.UI.input.down(r2.x + 5, r2.y + 30); g.PS.UI.input.move(r2.x + 5, r2.y + 40); g.PS.UI.input.up(r2.x + 5, r2.y + 40);
  assert.strictEqual(g.stand().figuren.length, 6);
});

test('Gründen: Haustier nur aus aktiven Packs (Fellfarbe durch nochmal Tippen), Hausfarbe sofort im Zustand', () => {
  const ohne = gruendenSpiel([ID]);
  assert.deepStrictEqual(ohne.stand().arten, ['katze', null], 'ohne haustiere: Katze oder keins');
  const g = gruendenSpiel();
  assert.deepStrictEqual(g.stand().arten, ['katze', 'hund', 'hase', null]);
  g.st.zufallsDazu(g.S);
  g.st.weiter(g.S);
  assert.strictEqual(g.stand().schritt, 1);
  g.st.tierWahl(2);
  assert.strictEqual(g.stand().tier.art, 'hase');
  const f0 = g.stand().tier.farbe;
  g.st.tierWahl(2);
  assert.notStrictEqual(g.stand().tier.farbe, f0, 'dasselbe Tier noch einmal: andere Fellfarbe');
  g.st.weiter(g.S);
  assert.strictEqual(g.stand().schritt, 2);
  g.st.hausWahl(g.S, 4);
  assert.strictEqual(g.PS.Packs.api('grundhaus').hausfarbe(g.S), 4, 'Vorschau: das Haus dahinter färbt sich sofort');
  g.st.zurueck();
  assert.strictEqual(g.stand().schritt, 1, 'Zurück: einen Schritt');
});

test('Gründen: Einzug mit Koffern, Tier, Konfetti, Familienbande und Namen; das Spiel läuft weiter', () => {
  const g = gruendenSpiel();
  const P = g.PS;
  const spec = (stage, name) => ({ stage, look: LOOK, voice: { pitch: 250 }, eigenschaften: [], name });
  g.st.dazu(spec('erwachsen', 'Mama'));
  g.st.dazu(spec('erwachsen'));
  g.st.dazu(spec('kind', 'Lina'));
  g.st.weiter(g.S);
  g.st.tierWahl(1, 2);
  g.st.weiter(g.S);
  g.st.hausWahl(g.S, 1);
  g.st.familie('  Sonnenschein ');
  assert.strictEqual(g.st.weiter(g.S), true);
  assert.strictEqual(P.UI.mode(), null, 'Ebene zu');
  assert.strictEqual(g.log.done.length, 1);
  assert.strictEqual(g.log.done[0][0], g.S);
  assert.strictEqual(g.log.done[0][1], 'Familie Sonnenschein');
  const fam = g.S.chars.filter((c) => c.home === 'zuhause');
  assert.strictEqual(fam.length, 3);
  assert.deepStrictEqual(plain(fam.map((c) => c.name)), ['Mama', null, 'Lina']);
  assert.ok(fam.every((c) => c.item === KOFFER), 'alle tragen einen Koffer');
  assert.strictEqual(fam[0].fam.partner, fam[1].id);
  assert.deepStrictEqual(plain(fam[2].fam.parents), [fam[0].id, fam[1].id]);
  const hund = g.S.pets.find((p) => p.species === 'haustiere:hund');
  assert.ok(hund, 'der Hund zieht mit ein');
  assert.strictEqual(hund.look.color, P.Packs.api('haustiere').FELL[2]);
  assert.ok(g.S.objects.some((o) => o.type === 'haustiere:hundekorb'));
  assert.ok(g.S.particles.some((p) => p.kind === ID + ':konfetti'));
  assert.strictEqual(g.S.ext[ID].familie, 'Sonnenschein');
  assert.strictEqual(P.Packs.api('grundhaus').hausfarbe(g.S), 1);
  g.run(90).check();
  assert.ok(fam.every((c) => c.item !== KOFFER), 'ausgepackt');
  g.roundtrip();
  const g2 = g.reload();
  assert.strictEqual(g2.S.ext[ID].familie, 'Sonnenschein');
  assert.strictEqual(g2.PS.Packs.api('grundhaus').hausfarbe(g2.S), 1);
  assert.deepStrictEqual(plain(g2.S.chars.filter((c) => c.home === 'zuhause').map((c) => c.name)), ['Mama', null, 'Lina']);
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('Gründen: Katze in gewählter Farbe, „keins“ ohne Tier, Zurück im ersten Schritt bricht ab (mit Figuren beim 2. Tipp)', async () => {
  const g = gruendenSpiel([ID]);
  g.st.zufallsDazu(g.S);
  g.st.weiter(g.S);
  g.st.tierWahl(0, 3);
  g.st.weiter(g.S);
  g.st.weiter(g.S);
  assert.strictEqual(g.S.pets.length, 1);
  assert.strictEqual(g.S.pets[0].look.color, g.PS.Packs.api('katze').FARBEN[3]);
  const k = gruendenSpiel([ID]);
  k.st.zufallsDazu(k.S); k.st.weiter(k.S); k.st.tierWahl(1); k.st.weiter(k.S); k.st.weiter(k.S);
  assert.strictEqual(k.S.pets.length, 0, 'keins');
  const z = gruendenSpiel([ID]);
  z.st.zufallsDazu(z.S);
  assert.strictEqual(z.st.zurueck(), true, 'erster Tipp: der Pfeil wackelt nur');
  assert.strictEqual(z.log.cancel, 0);
  assert.strictEqual(z.st.zurueck(), false);
  assert.strictEqual(z.log.cancel, 1);
  assert.strictEqual(z.PS.UI.mode(), null);
  assert.strictEqual(z.S.chars.length, 0);
  assert.strictEqual(z.log.done.length, 0);
  // Zurück-Pfeil des Kerns (popMode) wirkt wie unser Pfeil: ein Schritt zurück, der Ablauf bleibt
  const c = gruendenSpiel([ID]);
  c.st.zufallsDazu(c.S); c.st.weiter(c.S);
  c.PS.UI.popMode();
  await Promise.resolve();
  assert.strictEqual(c.PS.UI.mode(), GR);
  assert.strictEqual(c.stand().schritt, 0);
  assert.strictEqual(c.log.cancel, 0);
});

test('Namen (Eltern): setzeName, der Baukasten im Spiel übernimmt den Namen beim Umstylen; Familienname im Spielstand', () => {
  const g = spiel();
  const mama = char(g, 'mama');
  assert.strictEqual(api(g).setzeName(g.S, mama, '  Anna   Maria '), true);
  assert.strictEqual(mama.name, 'Anna Maria');
  api(g).oeffneBaukasten(g.S, mama);
  assert.strictEqual(api(g).entwurf().name, 'Anna Maria');
  api(g).entwurf().name = 'Mami';
  bauHaken(g);
  assert.strictEqual(mama.name, 'Mami');
  api(g).setzeName(g.S, mama, '');
  assert.strictEqual(mama.name, null);
  assert.strictEqual(api(g).namensFeld('x', () => {}), false, 'ohne DOM kein Textfeld');
  assert.deepStrictEqual(plain(def(g).save.sanitize({ familie: 'Sonne', einzuege: 1 })), { neu: [], einzuege: 1, familie: 'Sonne' });
  assert.ok(!('familie' in def(g).save.sanitize({ familie: 7 })));
});

// ---------------------------------------------------------------------------
// QA start-1: Vollbild (keine Spielleiste), Spielzeit steht, Tippschutz am Haken, Zurück im Baukasten, Hase mit allen Packs
test('Gründen (QA start-1): nur Ton und Zahnrad, keine Orte und Anzeigen; Spielzeit steht, kein Besuch; Einzug: Tempo zurück', () => {
  const g = gruendenSpiel([ID, 'haustiere', 'besuch', 'uhr']);
  const P = g.PS, V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  const L = P.UI.layout(g.S, V);
  assert.deepStrictEqual(plain(L.buttons.map((b) => b.id)).sort(), ['kern:ton', 'kern:zahnrad'], 'keine Spielleiste');
  assert.deepStrictEqual(plain(L.bar), [], 'keine Ortsleiste');
  assert.deepStrictEqual(plain(L.hud), [], 'keine Uhr, keine Münzen');
  assert.strictEqual(P.Time.speed(g.S), 0, 'Spielzeit steht');
  const t0 = g.S.time, tag0 = g.S.day;
  g.run(240);
  assert.ok(g.S.time > t0 + 200, 'die Bilder laufen weiter');
  assert.strictEqual(g.S.chars.length, 0, 'kein Zufallsbesuch im leeren Haus');
  assert.strictEqual(g.S.day, tag0);
  // auch im Baukasten des Gründens keine Spielleiste
  g.st.neueFigur(g.S, 'erwachsen');
  assert.deepStrictEqual(plain(P.UI.layout(g.S, V).buttons.map((b) => b.id)).sort(), ['kern:ton', 'kern:zahnrad']);
  bauHaken(g);
  g.st.weiter(g.S); g.st.weiter(g.S); g.st.weiter(g.S);
  assert.strictEqual(g.log.done.length, 1);
  assert.strictEqual(P.Time.speed(g.S), 1, 'nach dem Einzug läuft die Zeit');
  assert.ok(P.UI.layout(g.S, V).buttons.length > 2, 'Spielleiste wieder da');
});

test('Gründen (QA start-1): schnelle Mehrfach-Tipps auf den Haken überspringen keinen Schritt (0,4 s Ruhe)', () => {
  const g = gruendenSpiel();
  const P = g.PS, V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  // Die Finger gelten in der Ansicht des Spiels (plan/10: Finger außerhalb von PS.view zählen nicht); sie ist hier V
  Object.assign(P.view, V);
  g.st.zufallsDazu(g.S);
  let ms = 1000;
  P.Sprites.tick(ms);
  const tippen = () => {
    P.UI.draw(P.Debug.countingContext(), g.S, V);
    const c = g.st.layout(V).check, x = c.x + c.w / 2, y = c.y + c.h / 2;
    P.UI.input.down(x, y); P.UI.input.up(x, y);
  };
  tippen(); tippen(); tippen();
  assert.strictEqual(g.stand().schritt, 1, 'drei Tipps in einem Augenblick: nur ein Schritt');
  ms += 200; P.Sprites.tick(ms); tippen();
  assert.strictEqual(g.stand().schritt, 1);
  ms += 300; P.Sprites.tick(ms); tippen();
  assert.strictEqual(g.stand().schritt, 2, 'nach der Ruhe geht es weiter');
  tippen();
  assert.strictEqual(g.log.done.length, 0, 'der Einzug braucht wieder Ruhe');
  ms += 500; P.Sprites.tick(ms); tippen();
  assert.strictEqual(g.log.done.length, 1);
});

test('Gründen (QA start-1): großer Zurück-Pfeil im Baukasten führt ohne neue Figur zur Reihe', () => {
  const g = gruendenSpiel();
  const P = g.PS, V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  g.st.zufallsDazu(g.S);
  g.st.neueFigur(g.S);
  assert.strictEqual(P.UI.mode(), BAU);
  const cc = P.Debug.countingContext();
  P.UI.draw(cc, g.S, V);
  const b = g.st.layout(V).back;
  P.UI.input.down(b.x + b.w / 2, b.y + b.h / 2); P.UI.input.up(b.x + b.w / 2, b.y + b.h / 2);
  assert.strictEqual(P.UI.mode(), GR, 'zurück in der Reihe');
  assert.strictEqual(g.stand().figuren.length, 1, 'keine neue Figur');
  assert.strictEqual(g.log.cancel, 0);
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
});

test('Gründen (QA start-1): Hase mit allen Packs (Garten voll) kommt trotzdem, sein Stall wartet in der Möbelkiste', () => {
  const g = H.game();
  g.S = g.PS.Sim.newState({ familie: 'leer' });
  g.PS.state = g.S;
  api(g).gruenden({ S: g.S });
  const st = api(g).gruendenSchritte;
  st.zufallsDazu(g.S);
  st.weiter(g.S);
  st.tierWahl(plain(api(g).gruendenStand()).arten.indexOf('hase'), 2);
  st.weiter(g.S);
  st.weiter(g.S);
  const hase = g.S.pets.find((p) => p.species === 'haustiere:hase');
  assert.ok(hase, 'der Hase zieht ein');
  assert.strictEqual(hase.look.color, g.PS.Packs.api('haustiere').HASENFELL[2]);
  const stall = g.S.objects.find((o) => o.type === 'haustiere:hasenstall');
  const kiste = plain(g.PS.Packs.api('einrichten').kiste(g.S));
  assert.ok(stall || kiste.some((r) => r.type === 'haustiere:hasenstall' && r.state.hase === 1), 'Stall im Garten oder in der Kiste (mit Hase)');
  g.run(60).check();
  assert.strictEqual(g.S.pets.filter((p) => p.species === 'haustiere:hase').length, 1);
  assert.deepStrictEqual(plain(g.PS.Packs.errors()), []);
});


test('Gründen: Lebensgeschichte durch Moduskarte wählen, Wechsel nur im Entwurf, keine automatischen Familienbande', () => {
  const g = gruendenSpiel(), P = g.PS;
  const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  P.UI.draw(P.Debug.countingContext(), g.S, V);
  const karte = g.st.layout(V).modi[1];
  P.UI.input.down(karte.x + karte.w / 2, karte.y + karte.h / 2);
  P.UI.input.up(karte.x + karte.w / 2, karte.y + karte.h / 2);
  assert.strictEqual(g.stand().modus, 'lebensgeschichte');
  assert.strictEqual(P.Haushalt.modus(g.S), 'puppenstube', 'Moduswahl bis zum Einzug ist Entwurf');
  for (const stage of ['erwachsen', 'erwachsen', 'kind']) g.st.dazu({ stage, look: LOOK, voice: { pitch: 235 } });
  assert.strictEqual(g.st.weiter(g.S), true);
  assert.strictEqual(g.st.weiter(g.S), true);
  assert.strictEqual(g.st.weiter(g.S), true);
  assert.strictEqual(g.stand().schritt, 3);
  assert.strictEqual(g.st.weiter(g.S), true);
  assert.strictEqual(P.Haushalt.modus(g.S), 'lebensgeschichte');
  assert.strictEqual(g.S.chars.length, 3);
  assert.ok(g.S.chars.every((c) => !c.fam.partner && c.fam.parents.length === 0));
});

test('Gründen: explizite Eltern und erwachsene Partner, unzulässige Kombinationen und entfernte Figur werden verworfen', () => {
  const g = gruendenSpiel(), P = g.PS;
  g.st.modusWahl('lebensgeschichte');
  for (const stage of ['erwachsen', 'senior', 'erwachsen', 'kind']) g.st.dazu({ stage, look: LOOK, voice: { pitch: 235 } });
  g.st.schritt(3);
  assert.strictEqual(g.st.rolle('partner', 0, 3), false);
  assert.strictEqual(g.st.rolle('partner', 0, 0), false);
  assert.strictEqual(g.st.rolle('eltern', 0, 1), false);
  assert.strictEqual(g.st.rolle('partner', 0, 1), true);
  assert.strictEqual(g.st.rolle('partner', 0, 2), false);
  assert.strictEqual(g.st.rolle('eltern', 3, 0), true);
  assert.strictEqual(g.st.rolle('eltern', 2, 3), true);
  assert.strictEqual(g.st.entfernen(2), true);
  assert.deepStrictEqual(g.stand().rollen, { partner: [[0, 1]], eltern: [[2, 0]] });
  const V = Object.assign({}, H.VIEW, { viewW: 400, H: 216, scale: 2 });
  const tippe = (r) => {
    P.UI.input.down(r.x + r.w / 2, r.y + r.h / 2);
    P.UI.input.up(r.x + r.w / 2, r.y + r.h / 2);
  };
  P.UI.draw(P.Debug.countingContext(), g.S, V);
  const L = g.st.layout(V);
  tippe(L.roleSlots[0]); tippe(L.roleSlots[1]); tippe(L.roleButtons[0]);
  assert.deepStrictEqual(g.stand().rollen.partner, [], 'erneut tippen löscht das Paar');
  tippe(L.roleButtons[0]);
  assert.deepStrictEqual(g.stand().rollen.partner, [[0, 1]], 'nur explizit wieder anlegen');
  assert.deepStrictEqual(plain(P.Packs.errors()), []);
  assert.strictEqual(g.st.einzug(g.S), true);
  const [a, b, k] = g.S.chars;
  assert.strictEqual(a.fam.partner, b.id);
  assert.strictEqual(b.fam.partner, a.id);
  assert.deepStrictEqual(plain(k.fam.parents), [a.id]);
  const ladung = P.Save.apply(plain(P.Save.serialize(g.S)));
  assert.strictEqual(P.Haushalt.modus(ladung), 'lebensgeschichte');
  assert.strictEqual(ladung.chars[0].fam.partner, b.id);
  assert.deepStrictEqual(plain(ladung.chars[2].fam.parents), [a.id]);
});

test('Gründen: Abbrechen nach Moduswahl und Rollen legt keinen Modus oder Figuren im Zustand an', () => {
  const g = gruendenSpiel(), P = g.PS;
  g.st.modusWahl('lebensgeschichte');
  g.st.zufallsDazu(g.S);
  g.st.abbrechen();
  assert.strictEqual(P.Haushalt.modus(g.S), 'puppenstube');
  assert.strictEqual(g.S.chars.length, 0);
  assert.strictEqual(g.log.cancel, 1);
});
