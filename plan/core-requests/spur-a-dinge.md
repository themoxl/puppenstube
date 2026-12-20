# Kern-Wunsch Spur A (A4): Hand-Dinge und Zusammenbringen

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A4 · An: Spur B (Abschnitt 1), Spur C (2),
Spur D (3), Spur E (4), Integrator/R-Ende (5). Dringlichkeit: **später**. Alles läuft auf `core/A`; die Punkte
betreffen das Zusammenspiel nach dem Merge. Nachgeprüft in einer Wegwerf-Kopie (`core/A` + die Dateien von
`core/E` bzw. `core/D`, nichts committet): Tragen mit dem echten `PS.Sim.attach`, Tiere über `PS.Pets`, die
Testort-Leiter als Portal und die Haustür als Hotspot funktionieren mit A4 ohne Änderung.

Seit A4 gilt (Kopf von `src/core/25-dinge.js`, 02 §4.20):

- **Hand-Dinge:** `c.item` (Name in `PS.R.items` oder `null`) und `c.itemData` (JSON oder `null`). Neue Figuren
  brauchen die Felder nicht; der Kern liest `undefined` als „nichts in der Hand“. `PS.Sim.give/take/putDown/useItem`
  sind echt. Ereignisse `itemGiven { S, to, item, data, by }`, `itemTaken { S, from, item, data, by }`,
  `itemUsed { S, c, item, t, consumed }`.
- **Zusammenbringen:** `Cmd.drop` und `Cmd.dropObj` fragen zuerst `PS.Sim.dropAt(S, e, x, y)`; `e` darf auch ein
  Objekt sein (ein Ding mit Tag `ding` auf eine Figur). `charDropped`/`petDropped` sind übernehmbar. Wer übernimmt
  und die Figur in der Hand lässt (Modus `held`), bekommt sie gelandet (neben dem Ziel), aber ohne Grundreaktion.
- **Neu in `PS.Sim.Cmd`:** `drop(S, e, x, y, { plain: true })` und `dropObj(…, { plain: true })` landen nur, ohne
  Zusammenbringen. `select` sendet `charSelected`, `pickUp` sendet `charPickedUp`.
- **Grundaktionen:** `kern:umarmen` (Grundreaktion Figur auf Figur, autonom selten), `kern:handding` (Hand-Ding
  benutzen), `kern:streicheln` hat ein `done` (nach dem Fallenlassen eines Tiers auf eine Figur).
- **Grundposen:** `hug`, `item`; `carried` sitzt jetzt (kurze Beine). Armstellungen in Posen: 0 unten, 1 hoch,
  **2 vor dem Bauch** (tragen), **3 zur Seite** (umarmen).
- **Lebensphasen:** `carriable` (baby, kleinkind), `canCarry` (teen, erwachsen, senior), `softFall` (baby: sinkt mit
  höchstens 60 px/s, landet auf Funkeln, kein `whee`, 03 §2.1).
- **Welt:** `PS.World.makeObject(S, spec)` (Kern-Form, nicht eingetragen, ohne Ereignis, `spec.id` bleibt),
  `addObject` (freie id, `objectAdded`, höchstens 80 je Ort), `removeObject(S, id, reason)` (Plätze frei, Mitfahrer
  steigen ab, `objectRemoved`).

## 1. Spur B (`50-save.js`)

- **Kern-Wunsch `spur-B-laden-und-neues-spiel.md` Punkt 2 ist umgesetzt:** `PS.World.makeObject(S, { id, type, loc,
  level, x, state? })` liefert die Kern-Form `{ id, type, loc, level, x, state: { on, t, open, wiggle, v, …type.state,
  …spec.state }, ext: {} }`, trägt nicht ein und sendet nichts; `null` bei unbekanntem Typ, Ort oder Ebene. Die id
  bleibt, wie sie ist (keine Umbenennung, auch wenn das neue Spiel sie schon hat). `x` wird auf `[0, L.width − w]`
  begrenzt. Punkt 1 (`newState({ load })`) und 3 (`placePack`) kommen mit den Platzierungen in A5.
- **Speichern:** `c.item`/`c.itemData` wie gehabt. `c.dropAct` (wie `dropUse`) und `c.busy` sind Laufzeit, nicht
  speichern. Ein abgestelltes Ding trägt seine Daten in `o.state.itemData`; das bleibt nur erhalten, wenn der Typ
  `'itemData'` in `persist` nennt (Packs mit Dingen sollten das tun, die Vorlage zeigt es).
- **Testfall:** Figur mit `item: 'probe:kuchen', itemData: { q: 2 }` → speichern → laden: beides wieder da; ohne das
  Pack laden: maskiert, mit dem Pack wieder da (euer Weg über `S.orphans.masked`).

## 2. Spur C (`60-ui.js`, `70-debug.js`)

- **Ablageziel-Knöpfe:** `dropOn` ruft nach einem Knopf mit `drop` (und beim Ortsknopf) `worldDrop` an der
  Bildschirmstelle des Knopfes. Seit A4 heißt das Zusammenbringen: Steht dort zufällig eine Figur, umarmen sie sich.
  **Bitte dort** `PS.Sim.Cmd.drop(st, e, x, y, { plain: true })` bzw. `dropObj(…, { plain: true })` **aufrufen**:
  nur landen. Das normale Loslassen in der Welt bleibt ohne `plain`.
- **Doppelte Ereignisse vermeiden:** `charSelected` und `charPickedUp` sendet jetzt der Kern (`Cmd.select`,
  `Cmd.pickUp`). Falls die Bedienung sie auch sendet, bitte dort streichen.
- **Treffertest:** Eine getragene Figur (Modus `carried`, auf dem Arm) liegt über ihrem Halter. Bitte in `hitWorld`
  Getragene vor ihrem Halter prüfen (z. B. Figuren mit `mode === 'carried'` zuerst), sonst lässt sich ein Baby nicht
  vom Arm ziehen, ohne den Halter zu erwischen. `Cmd.pickUp` nimmt es dann vom Arm (`PS.Sim.detach`).
- **Fuzzer** (`PS.Debug.fuzzer`): Er zieht Figuren schon auf Figuren und Tiere (Umarmen, Streicheln). Schön wäre,
  Objekte mit Tag `ding` öfter auf eine Figur zu ziehen (`rectPoint` einer Figur statt `point()`), damit Hand-Dinge im
  Smoke vorkommen, sobald Packs welche bringen.
- **Lauf-Hash im Smoke:** ab A4 **b776c0365ce49cdb** (Browser in 3 Viewports und Node gleich). Ursache: Der Fuzzer
  lässt Figuren auf Figuren fallen, die sich jetzt umarmen. Prüfstand-Hashes (`golden-A.json`) und alle 9
  Vergleichsbilder sind unverändert.
- **Testfall:** Kind auf den Kisten-Knopf ziehen, `drop` liefert `false` → Kind landet, keine Umarmung mit einer
  Figur unter dem Knopf.

## 3. Spur D (`10-orte.js`, `30-haus.js`)

Euer Wunsch `spur-d-sim-und-zeichnen.md` Punkt 3 ist umgesetzt, mit Feature-Abfrage:

- Objekt mit Portal: `PS.Loc.portalOf(o)` (ohne `pick`) → die Figur steht auf dem Boden vor dem Portal (Modus `idle`),
  dann `PS.Loc.usePortal(S, c, o, { fromUser: true })`; lehnt das ab, funkelt es freundlich. Reihenfolge: `receive`,
  Portal, `use`.
- Hotspot: `PS.Loc.hotspotAt(loc, x, y)` → `charDropped` mit `onHotspot`; unübernommen funkelt es, dann landet die
  Figur wie bisher.
- Landen und Tragen über `L.landing`, `L.floorY`, `L.objRect`, `L.width` und `L.placeX` (falls vorhanden; sonst
  `PS.W.placeX`). Ziele beim Loslassen nur im Ort der Figur.
- Noch offen für A5: `PS.World.isFree` über die Platzierungen (Punkt 7).
- **Hinweis zu eurem Test** „Ganzes Bild anderer Orte … `fillRect > 0`“ (`himmel.test.js`): Er schlägt schon mit A2
  zusammen fehl, nicht erst mit A4. `testort:keller` hat kein `backdrop` und keine Objekte; auf `core/D` kommen die
  Rechtecke nur von Figuren anderer Orte, die dort fälschlich mitgezeichnet werden (das hat A2 über `visibleIn`
  behoben). Bitte dem Keller ein `backdrop` geben oder die Zusicherung auf Orte mit `backdrop` beschränken.
- **Testfall** (in der Wegwerf-Kopie grün): Kind im Testort auf `testort:leiter1` fallen lassen → Modus `travel`,
  kommt in `testort:turm` an; Mama auf die Haustür → `charDropped` mit `onHotspot.id === 'haustuer'`.

## 4. Spur E (`22-leben.js`, `23-tiere.js`, `01-katze.js`)

Euer Wunsch `spur-E-sim-naht.md` Punkt 1 (Teil) und 5 sind umgesetzt:

- `Cmd.pickUp/hold/drop` nehmen für Tiere `PS.Pets.pickUp/hold/drop` (Feature-Abfrage über `PS.Pets.isPet`, sonst
  die Liste der Tiere). Vorher fragt `drop` `PS.Sim.dropAt`: `petDropped` mit `onChar` bzw. `onObject`.
  Unübernommen und auf einer Figur: `dropAt` ruft `PS.Pets.drop(S, pet, x, y)` mit einer Stelle neben der Figur, die
  Figur wartet (`busy`, Pose `idle`) und streichelt danach.
- `PS.Sim.dropAt`: Baby oder Kleinkind (`carriable`) auf eine Figur, die tragen kann (`canCarry`, ab teen) →
  `PS.Sim.attach(S, baby, figur, {})`, nicht übernehmbar. Lehnt `attach` ab, folgt `charDropped`/Umarmen.
  `Cmd.pickUp` einer getragenen Figur ruft zuerst `PS.Sim.detach`.
- Zeichnen: Wer auf dem Arm ist (`mode === 'carried'`, `carrier.kind` `'char'`/`'pet'`), wird direkt nach seinem
  Halter gezeichnet; der Halter hält die Arme vor dem Bauch und legt Unterarme und Hände danach noch einmal davor.
- **Vorschlag Tragehöhe:** Mit `dy = -round(h/3)` (Erwachsene −8) liegt der Babykopf etwas über der Schulter und
  deckt die halbe Gesichtshälfte des Halters. Schöner ist `dx = 6, dy = -6` bei Figuren auf Figuren (Kopf neben dem
  Kopf, auf Schulterhöhe). Spur A hat das in einer Kopie angesehen; die Entscheidung liegt bei euch bzw. bei `wachsen`.
- `PS.Life.bump` nutzt der Kern jetzt: Umarmen +2, Geschenk +3 (einmal, die Umarmung danach zählt nicht doppelt).
- **Katzenkörbchen:** `PS.Pets.drop` erkennt das Körbchen über `o.type !== sp.bed`. Ein Pack-Körbchen mit Tag
  `tierbett` findet es so nicht (`grundhaus.test.js` „Katze: Körbchen über das Tag tierbett, auch ein Pack-Körbchen“
  schlägt in der Kopie A + E fehl). Bitte zusätzlich `PS.World.hasTag(o, 'tierbett')` gelten lassen (siehe
  `spur-a-typnamen.md`).
- `newState` → `PS.Packs.run('newGame', S)` folgt mit den Platzierungen in A5 (Abstimmung mit Spur B, `newState({ load })`).

## 5. Integrator / R-Ende

- **02 §4.20 ergänzen** (so umgesetzt):
  - `PS.Sim.dropAt(S, e, x, y)` nimmt Figuren, Tiere **und Objekte** (Ding auf Figur). Ziele: Figuren, die stehen,
    gehen, sitzen oder beschäftigt sind; nicht schlafende, unsichtbare, getragene, fallende oder reisende.
    Großzügig nach 03 §5.2 (4 px daneben, 12 px darüber).
  - `charDropped` kommt auch ohne Ziel (Boden) und bei Objekten ohne `use` (`onObject`, z. B. Spiegel); nicht bei
    Tragen, Geschenk, `receive` = true, Portal und Möbeln mit `use` (die benutzt die Figur wie bisher).
  - Übernommen und noch `held`: Der Kern lässt landen (neben dem Ziel), ohne Grundreaktion.
  - Ein Möbel, das die Lebensphase nicht benutzen darf (`use.stages`), ist kein Ziel (03 §5.2: etwas Freundliches
    statt „Nein“); die Figur landet daneben, `charDropped` mit `onObject`.
  - `items[n].use`: `dur` Standard 2, `pose` Standard `item`, dazu `sfx`; `consume` nur bei vollständigem Benutzen.
    Unterbrochen: kein `itemUsed`, Übung zählt. Abgestellte Dinge tragen ihre Daten in `o.state.itemData`.
  - `kern:umarmen`: `target` ist eine Figur-id oder `{ id, bump }` (Freundschaft, Standard +2).
  - Armstellungen 2 (vor dem Bauch) und 3 (zur Seite) in `arms(t, c)`; Lebensphasen-Felder `carriable`, `canCarry`,
    `softFall`.
- **Vertragstest 6, Hand-Dinge:** Vorlage in `test/core/dinge.test.js` („Vorlage Vertragstest 6, Hand-Dinge“): jedes
  Ding in beide Richtungen ≤ 12 Rechtecke, ohne NaN und Zufall. Für den Vertragstest nur die Dinge des Packs nehmen
  (`PS.Packs.owner('items', n) === p.id`).
- **Größenbudget des Kerns:** siehe `spur-a-fundament-tests.md` Abschnitt 4.
