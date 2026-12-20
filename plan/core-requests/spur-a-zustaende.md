# Kern-Wunsch Spur A (A5): Zustände, Spiel- und Echtzeit, grobe Simulation, Platzierungen

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A5 (letzter Teilschritt der Spur) · An: Spur B
(Abschnitt 1), Spur C (2), Spur D (3), Spur E (4), Integrator/R-Ende (5). Dringlichkeit: **später** (alles läuft auf
`core/A`). Nachgeprüft in einer Wegwerf-Kopie: `core/A` mit `git merge --no-ff` von `core/E`, `core/D`, `core/C`,
`core/B` (Reihenfolge aus 02 §5.3, keine Konflikte, nichts committet). Dort gelten die Abnahmen von A5 auch mit dem
echten `PS.Time.step`: Pause über `PS.Time.set(S, 0)` (60 s: Bedürfnisse, `clock`, `day` und Zustände stehen, `c.anim`
läuft, `Cmd.goto` kommt an, Antippen reagiert), Tempo 3 (3 s Spielzeit je Sekunde), Zustand endet nach `dauerMax`,
ein Ort ohne Zuschauer (5 min) erzeugt 0 Töne, 0 Plappern, 0 Partikel; Invarianten grün.

Seit A5 gilt (Köpfe von `src/core/20-sim.js`, `27-zustaende.js`, `24-welt.js`, `packs/00-grundhaus/40-familie.js`):

- **Zeit** (02 §4.13): `tickOnce(S, dt, realDt)`. Spielzeit `dt` treibt `clock`, Bedürfnisse, Zustände, Benutzen,
  `busy`, Gespräche, Entscheiden, Abklingzeiten, `tick`/`tickSlow` der Packs (`tickSlow` je angefangener
  Spielsekunde). Echte Zeit treibt `S.time`, `c.anim`, Mund, Freuen, Blasen, Fallen, Partikel, Antippen (`open`,
  `wiggle`, `state.t`), `S._later` und Wege mit `goal.fromUser` (mit `max(dt, realDt)`). `type.tick(S, o, dt, realDt)`
  (die Schaukel schwingt in echter Zeit aus). Spielzeit lesen: `PS.Sim.gameNow(S)` = `S.gameTime`; ohne Spur E zählt
  `tickOnce` sie im Laufzeitfeld `S._gt`. `tickOnce` erhöht `S.gameTime` nie selbst.
- **Grobe Simulation** (02 §4.12, KW3): Ist `S._viewLoc` gesetzt, rechnet `tickOnce` Figuren und Objekte anderer Orte
  nur alle 0,5 s echter Zeit mit der gesammelten Zeit (Laufzeitfelder `e._accG`, `e._accR`), still: `PS.Sim.sfx`,
  `say`, Partikel des Kerns und `fx` (Posen, `use.fx`, Zustände) bleiben aus. Wird der Ort angezeigt, holt der nächste
  Schritt die Zeit nach. `PS.Sim.isVisible(S, loc)`; `loc` `null` (alte Form ohne Ort) = der gerade gerechnete Ort.
  `PS.Sim.sfx(name, { at })`: `at` ist eine Orts-Id, Figur, Tier oder Objekt; still, wenn es nicht angezeigt wird.
- **Zustände** (02 §4.21): `PS.Life.addCondition/cureCondition/hasCondition/conditions`, `c.cond[id] = { bis, punkte }`
  in Spielzeit, höchstens 2 bekannte je Figur. Ereignisse `conditionStart`, `conditionEnd { reason: 'geheilt' | 'vorbei' }`.
  Grundaktion `kern:zustand`. Felder siehe Kopf von `27-zustaende.js`.
- **Platzierungen** (02 §4.3): Die Startaufstellung des Grundhauses ist `placements` (Ort `zuhause`, Kern-Form mit
  `loc` und `ext`). `PS.World.placeAll(S)`, `placePack(S, packId)` (über `addObject`, `objectAdded` mit `reason
  'platzierung'`), `isFree(loc, level, x, w, S, exceptId)` echt.
- **Neuer Zustand**: `PS.Sim.newState(opts)`: Platzierungen aller aktiven Packs, Startfamilie
  (`PS.Packs.def('grundhaus').api.startFamily`, auch beim Laden), Katze (Übergang). Ohne `opts.load`: `PS.Save.initExt`
  (falls vorhanden), `charSpawned { reason: 'start' }` je Startfigur, `newGame`, `loaded`, `stateNew`.
- Neu in `PS.Sim`: `gameNow`, `walkSpeed(S, c)` (Maße × `walkMul` der Zustände, dann Filter `walkSpeed`), `loop`
  → `PS.audio.loop`. `objectUseStart.fromUser`, `itemUsed.fromUser`, `PS.Sim.useItem(S, c, { fromUser })`.

## 1. Spur B (`50-save.js`)

Euer Wunsch `spur-B-laden-und-neues-spiel.md` Punkte 1 und 3 sind umgesetzt (Punkt 2 und 4 schon in A4 bzw. A1).

- `newState({ load: true })`: Grundzustand mit Startfamilie und Platzierungen aller aktiven Packs, ohne `initExt`,
  `charSpawned`, `newGame`, `loaded`, `stateNew`. Ein neues Spiel ruft `PS.Save.initExt(S)` selbst auf.
- `PS.World.placePack(S, packId)`: wie euer Behelf, aber mit dem echten `isFree`; legt über `PS.World.addObject` an.
- **Zwei eurer Tests passen nach dem Merge nicht mehr zum gewünschten Verhalten** (in der Wegwerf-Kopie rot, mit
  diesen Änderungen grün zu machen; beides Test-Daten, nicht der Spielstand):
  - `spielstand.test.js` „Neues Pack in einem alten Stand …“: Die Probe-Platzierung `probe:kiste1` steht bei
    `level 0, x 4` mit `ifFree: true`. Dort stehen die Blumen `blumen_links` (x 4, w 16); mit dem echten `isFree` entfällt
    die Kiste. Bitte einen freien Platz nehmen, z. B. `level: 1, x: 168` (Treppenabsatz oben), und dieselbe Stelle in
    den anderen Probe-Tests, die die Kiste erwarten.
  - `spielstand.test.js` „sanitize: …“, letzter Block: `fresh.Sim.newState()` ruft `initExt` jetzt selbst auf (euer
    Wunsch 1). Die Zeile `fresh.Save.initExt(S2);` bitte streichen (sonst zählt `sanitize` zweimal `['neu', 0]`).
- Zustände: `bis` ist Spielzeit (`PS.Sim.gameNow(S)`), so wie ihr es begrenzt. Laufzeitfelder nicht speichern:
  `S._gt`, `S._sec`, `e._accG`, `e._accR`, `c._condFx`, `c._mood`, `c._cd`.

## 2. Spur C (`60-ui.js`, `61-eltern.js`, `70-debug.js`, `26-partikel.js`)

- **`S._viewLoc` setzen**: Die Bedienung schreibt den angezeigten Ort (`view.loc`) nach `S._viewLoc`, sobald es mehr
  als einen Ort gibt (bei jedem `showLocation` und nach dem Laden/neuen Spiel). Ohne das Feld ist alles sichtbar und
  wird in jedem Schritt gerechnet (so bleibt ein Ort mit allen Hashes wie heute). In Tests und `PS.Debug.run` bleibt
  es fest (Determinismus).
- **`puff`**: Euer `puff` fragt `PS.Sim.isVisible(S, loc)`. Mit A5 liefert `isVisible(S, null)` während der groben
  Simulation `false`; so bleiben auch Pack-Aufrufe in der alten Form (ohne Ort) still. Bitte so lassen.
- **Invariante „hängt fest“** (`70-debug.js`, `watch().stuck`): Sie misst mit `S.time` (echte Zeit). In der Pause
  bewegt sich niemand; nach 120 s Pause meldet sie fälschlich „hängt fest“. Bitte Spielzeit nehmen:
  `PS.Sim.gameNow ? PS.Sim.gameNow(S) : S.time` (02 §8: „innerhalb von 120 Spielsekunden“). **Testfall:**
  `PS.Time.set(S, 0)`, 200 s `update`, `check()` grün.
- **Fuzzer/Debug-Lauf**: Der Lauf-Hash des Smoke ist ab A5 **893e937472d83ca9** (Browser in 3 Viewports und Node
  gleich, Smoke grün, alle 9 Vergleichsbilder byteweise gleich). Ursache: Objekte haben jetzt `loc` und `ext`.
- **Radio**: grundhaus schaltet die Musik über `PS.Sim.loop('radio', on)` (euer Wunsch 3) und stellt sie in
  `loaded(S)` her; ohne Schleife über `PS.hooks.radio`. Der Übergang in `60-ui.js` `applySound` kann weg.
- **Zustände anzeigen**: `PS.Feelings.current(S, c)` liefert als `art` auch die Id eines Zustands mit `mood`, wenn er
  gewinnt; `PS.Sim.moodIcon(c)` dann dessen `icon`. Für ein Zustands-Symbol oben links ohne `mood`:
  `PS.Life.conditions(S, c)` und `PS.R.conditions[id].icon`.
- „Möbel zurück an ihren Platz“: Euer `aufraeumen` liest schon `PS.R.placements` (Grundhaus jetzt dabei). Den
  Rückfall `PS.W.defaultObjects` gibt es als Übergang weiter (alte Form ohne `loc`/`ext`).

## 3. Spur D (`10-orte.js`, `30-haus.js`)

- `PS.Loc.tickTravel(S, e, dt, realDt)` bekommt jetzt die echte Zeit als 4. Argument. Vorschlag: Die Phase `walk`
  einer Reise, die das Kind befohlen hat (`fromUser`), mit `max(dt, realDt)` laufen lassen (wie Wege mit
  `goal.fromUser` im Kern), `away` mit Spielzeit. Sonst steht eine vom Kind geschickte Figur in der Pause vor der Tür.
- `PS.World.isFree` rechnet wie euer `L.isFree` (Bodenobjekte des Ortes, ohne Wand, Decke, Getragenes; `exceptId`).
- Platzierungen in unbekannten Orten überspringt `placeAll`/`placePack` still (euer Punkt 7).
- Die Deckenlampen des Grundhauses stehen in `10-moebel.js` als Zahlen (Mitte je Zimmer aus `W.COLS`, `room` = id aus
  `W.ROOMS`), weil eure Geometrie erst mit `30-haus.js` vollständig ist. Ändert sich die Zimmeraufteilung, bitte
  Bescheid geben (Test `welt-platzierungen.test.js` prüft die Mitte je Zimmer).

## 4. Spur E (`11-kalender.js`, `22-leben.js`, `23-tiere.js`, `01-katze.js`)

Euer Wunsch `spur-E-sim-naht.md` Punkte 1 (`newState` → `newGame`) und 2 (`toggleDay` → `PS.Time.sync`) sind umgesetzt.
Zwei eurer Tests beschreiben noch den Stand davor (in der Wegwerf-Kopie rot, beides Testzeilen):

- `kalender.test.js` „toggleDay zählt richtig“, Zeile `assert.strictEqual(g.S.day, 0, 'gezählt wird beim nächsten
  Schritt oder mit sync')`: Nach `toggleDay` (Nacht → Morgen) ist `S.day` jetzt sofort 1, und `dayStart` kam schon
  (euer Testfall aus dem Wunsch). Bitte auf `1` ändern und `days` direkt danach prüfen.
- `tiere.test.js` „S.cat wird S.pets …“, Zeile `assert.ok(!Array.isArray(g.S.pets))`: `newState` ruft jetzt
  `newGame`, das Pack `katze` legt `S.pets` also sofort an. Bitte streichen (die übrigen Zusicherungen gelten).
- `newState` legt `S.cat` noch an (Übergang, damit `core/A` allein die Katze hat). Nach dem Merge kann R-Ende das
  Feld aus `newState` streichen, wenn `katze.newGame` die Katze selbst anlegt.
- `tickOnce` erhöht `S.gameTime` nicht (euer Wunsch); ohne `S.gameTime` zählt der Kern `S._gt`.
- `dayStart` würfelt die Zustände mit `chancePerDay` (Kern, `27-zustaende.js`). Bitte `dayStart` weiter mit `S` senden.
- `newState` sendet `charSpawned { reason: 'start' }` je Startfigur, bevor `newGame` läuft.
- Tiere in Orten ohne Zuschauer: In der Wegwerf-Kopie still. Grobe Simulation (alle 0,5 s) für Tiere wäre schön,
  ist aber nicht nötig (`PS.Pets.update(S, dt, realDt)` läuft je Teilschritt).

## 5. Integrator / R-Ende

- **02 §4.21 ergänzen** (so umgesetzt):
  - Das Kind heilt sofort und **ganz**: Figur in ein Heilmittel-Objekt fallen lassen oder hinschicken
    (`objectUseStart.fromUser`) bzw. ihr ein Heilmittel-Ding geben, das sie sofort benutzt (`itemUsed.fromUser`).
    Von selbst gibt es `punkte` je Heilmittel bis `heiltBei` (Standard 1).
  - Heilmittel `{ action, minSek, punkte }`: Ende eines `busy` dieser Aktion (nicht unterbrochen), z. B. Praxis.
  - Hand-Dinge tragen Tags in `items[n].tags` (sonst zählen die Tags ihres `objType`), für `itemTag`.
  - An einem Heilmittel-Objekt bleibt die Figur mindestens `minSek` (auch tagsüber ausgeruht im Bett).
  - `when(S, c)`: optional; `false` = nicht würfeln (Elternschalter „aus“ des Packs).
  - Ein Zustand mit `mood` ist eine Stimmung mit dessen Id (`PS.Sim.mood(c)` = Zustands-Id), Gesicht `mood.face`,
    Symbol `icon`; bei gleicher `priority` gewinnt die Pack-Stimmung. Beim Beginn erscheint `icon` 2,6 s über dem Kopf.
  - Grenze 2 zählt nur bekannte Zustände; unbekannte bleiben im Datensatz.
- **02 §4.13 ergänzen**: `type.tick(S, o, dt, realDt)`; `tickSlow` je Spielsekunde; Abklingzeiten in Spielzeit;
  Antippen (`open`, `wiggle`) und Objekt-Animation `state.t` in echter Zeit.
- **02 §4.12 ergänzen**: grobe Simulation je Entität mit Nachholen beim Wechsel; `isVisible(S, null)`.
- **02 §4.3 ergänzen**: Platzierungen dürfen `room` und `state` tragen; `replace` beendet Benutzen/Hingehen am Objekt.
- **02 §4.10**: Die Startfamilie legt `00-grundhaus/40-familie.js` über `api.startFamily(S)` an; `newState` ruft das
  bei jedem neuen Zustand, auch beim Laden (Spur B legt die Werte darauf). Andere Packs ändern sie in `newGame`.
- **Vertragstest 10, Zustände**: Vorlage in `test/core/zustaende.test.js` („Vorlage Vertragstest 10, Zustände“):
  `dauerMax ≤ 480`; für jeden Zustand des Packs heilt das Kind ihn über das Bett (Figur ins Kinderbett ziehen) oder
  Tee (Ding-Objekt mit Hand-Ding-Tag `tee` auf die Figur). Ohne Bett- und Tee-Heilmittel: Fehler.
- **Vertragstest 10, Pause**: `PS.Time.set(S, 0)`, 60 s: in der Wegwerf-Kopie grün (siehe oben); auf `core/A` allein
  zeigt `test/core/sim-zeit.test.js` dasselbe mit `tickOnce(S, 0, dt)`.
- **Merge-Probe (A → E → D → C → B)**: 12 rote Tests. Durch A5 neu und mit den Testzeilen aus Abschnitt 1 und 4 zu
  beheben: `kalender.test.js` toggleDay, `tiere.test.js` S.cat → S.pets, `spielstand.test.js` „Neues Pack …“ und
  „sanitize …“. Schon mit A4 rot (unverändert): Zustands-Hash (R-Ende schreibt `golden.json` neu), Katzenkörbchen
  über das Tag `tierbett` (`spur-a-typnamen.md`), „Ganzes Bild anderer Orte“ (Spur D), `setStage` (Spur E),
  Größenbudget, Übergangstest bis A1, Stub-Tabelle, „Mit Pack speichern → ohne laden → mit laden“ (Spur B).
- **Größenbudget**: Kern auf `core/A` jetzt 331,8 KB (siehe `spur-a-fundament-tests.md` Abschnitt 4).
