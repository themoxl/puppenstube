# Kern-Wunsch Spur B → Integrator (R-Ende): Vertragstest 4, Übergänge aufräumen

Von: Spur B (Spielstand, `src/core/50-save.js`). An: Integrator, R-Ende (Fundament-Dateien).
Dringlichkeit: **später**.

## 1. Vertragstest 4 in `test/core/packs.contract.test.js` (heute `todo: 'Spur B (Spielstand v2)'`)

Der Spielstand kann es jetzt. Vorschlag (je Pack `p`, nach dem Muster aus `test/core/spielstand.test.js`
„Mit Pack speichern → ohne laden → mit laden“):
```js
const save = (g) => JSON.parse(JSON.stringify(g.PS.Save.serialize(g.S)));
// wiederbelebte Objekte stehen hinten in S.objects (Reihenfolge nur Gleichstand beim Zeichnen): nach id sortieren
const canonSave = (d) => { const c = Object.assign({}, d); delete c.gespeichert; c.objects = c.objects.slice().sort((a, b) => (a.id < b.id ? -1 : 1)); return H.canon(c); };
const g = H.game({ seed: 7 }).run(600);
g.fuzz(60);
const vorher = g.reload();                        // einmal geladen (resetOnLoad, Lage normiert): Vergleichsstand
const ohne = vorher.reload({ exclude: [p.id] });  // ohne das Pack: Waisen statt Verlust
const mit = ohne.reload();                        // wieder mit allen Packs, ohne Weiterspielen dazwischen
assert.strictEqual(canonSave(save(mit)), canonSave(save(vorher)));   // Daten, Objekte, Waisen wieder da
ohne.run(30).check();                             // und ohne das Pack spielbar
```

## 2. Aufräumen

- `LEGACY_RESET` in `50-save.js` löschen, sobald Herd und Wanne `resetOnLoad` haben (Spur A, A1).
- Behelfe mit Feature-Abfrage (`PS.World.makeObject`, `PS.World.placePack`, `PS.Life.blank`, `PS.Pets.blank`,
  `L.placeX`, Übergang `PS.W.placeX`) bleiben harmlos; wenn die Spuren sie liefern, können die Behelfe weg.
- `PS.API = 2` (R-Ende) steht dann auch als `api` im Spielstand.
- Fixture der Welle: `test/fixtures/save-v2-spur-b.json` (echtes Spiel, 5 min) und `save-v2-kuenstlich.json` (alle Felder
  aus 02 §4.14 mit fremden Packs) laden in jeder späteren Fassung (Vertragstest 5). `core-v2` kann dazu einen eigenen
  Stand `save-core-v2.json` ablegen.
- Wird das Fundament angefasst: `test/helpers/harness.js` `roundtrip()` vergleicht `serialize → apply → serialize`. Weil
  der Spielstand `resetOnLoad` schon beim Speichern anwendet, ist das auch bei laufendem Herd gleich.
