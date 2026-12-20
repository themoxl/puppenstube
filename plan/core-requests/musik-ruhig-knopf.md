# Kern-Wunsch musik-ruhig: Kinder-Knopf „Musik“ oben rechts

- **Problem:** Die Eltern: „Ich kann nur Ton an/aus, aber nicht sagen: andere Musik, Musik aus.“ Das Kind braucht einen
  Knopf mit einer Note, der eine Bildtafel öffnet (Musik aus, nächstes Stück, je Stück ein Bild, Radio, Vogelstimmen,
  Lautstärke). Die Knopfplätze sind im Kern fest vergeben (`src/core/02-packs.js`, `SLOTS`; 02 §4.16): `oben-rechts`
  nur `album`, `unten-links` nur `einrichten` und `familien-editor`. Ein Knopf von `musik-ruhig` wird abgelehnt (das
  Pack fällt ganz aus).
- **Gewünscht (im Zweig `musik/knopf` umgesetzt, 1 Zeile + Testkopie):**
  - `src/core/02-packs.js`: `const SLOTS = { 'oben-rechts': ['album', 'musik-ruhig'], 'unten-links': ['einrichten', 'familien-editor'] };`
  - `test/core/packs.contract.test.js` (Punkt 10): dieselbe Tabelle.
  - Platz oben rechts statt unten links: Die Note steht bei Ton und Tag/Nacht (Klang-Ecke), und die Reihe unten links
    bekommt auf anderen Zweigen schon Landkarte und Schloss. Reihenfolge oben rechts: Ton, Tag/Nacht, Kamera (order 30),
    Note (order 40). Kinder-Knöpfe der Packs danach: 4 von `LIMITS.buttons` 5.
- **Nutzung:** `ui.buttons: [{ id: 'musik-ruhig:knopf', slot: 'oben-rechts', order: 40, icon: 'musik-ruhig:note',
  visible() (Eltern-Einstellung musik-ruhig.knopf), active() (Tafel offen), press() (Tafel auf/zu) }]`.
- **Behelf ohne den Wunsch:** keiner (ohne Platz lehnt `PS.Packs.register` das ganze Pack ab).
- **Dringlichkeit:** blockiert (Musik-Knopf).
- **Testfall:** `test/packs/musik-ruhig-knopf.test.js` „Knopf: Note oben rechts nach der Kamera …“: mit allen Packs
  keine Fehler von `musik-ruhig`, der Knopf steht 20 px links von der Kamera, höchstens 5 Kinder-Knöpfe.
- **Beim Zusammenführen beachten:** Fügt ein anderer Zweig (Landkarte, Schloss) Packs zu `SLOTS` hinzu, beide Listen
  vereinen; die Testkopie in `packs.contract.test.js` gleich mit.
