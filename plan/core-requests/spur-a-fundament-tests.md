# Kern-Wunsch Spur A: Fundament-Tests an die Spur-Umsetzungen anpassen

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A1 · An: Integrator / Kern-Agent
(Fundament-Dateien sind während der Spuren eingefroren, 02 §5.2)

## 1. `test/core/packs.test.js`: Übergangstest „bis A1“

**Problem.** Der Test „Übergang bis A1: Pack-Typen landen auch in PS.TYPES und lassen sich zeichnen“ prüft in
Zeile 241:

```js
assert.ok(PS.TYPES.fridge && !PS.R.types.fridge, 'Grundhaus-Möbel bleiben bis A1 in PS.TYPES');
```

A1 trägt die Grundhaus-Möbel in die Registry ein (02 §5.2: „Grundhaus in die Registry“). Danach ist
`PS.TYPES === PS.R.types`, und `PS.R.types.fridge` gibt es. Diese eine Zusicherung schlägt auf `core/A` deshalb
zwangsläufig fehl. Alle übrigen Zusicherungen des Tests gelten weiter (Pack-Typ in beiden, zeichnet mit 2 Rechtecken).
Spur A darf die Datei nicht ändern.

**Gewünschte Änderung** (gilt vor und nach A1, auf `main` und auf `core/A`):

```js
assert.ok(PS.TYPES.fridge, 'Grundhaus-Möbel sind über PS.TYPES erreichbar');
```

Danach steht in 02-packs.js `commit()` die Übergangszeile `if (PS.TYPES && PS.TYPES !== R.types) …`. Sie ist
nach A1 wirkungslos und kann in R-Ende weg.

**Testfall.** `npm test` auf `core/A`: 0 Fehler (heute 1: genau diese Zeile). Auf `main` bleibt der Test grün.

**Dringlichkeit:** blockiert. Ohne die Änderung ist `npm test` auf `core/A` rot, sonst ist alles grün.
Vorschlag nach 02 §6 Punkt 3: kleiner Kern-Commit auf `main`, Spur A übernimmt ihn mit `git merge main`.

## 2. `test/core/stubs.test.js`: neutrale Rückgabewerte für Einträge, die Spur A später umsetzt

**Problem (noch nicht akut, kommt ab A3).** Die Stub-Tabelle verlangt für Einträge, die Spur A umsetzen soll,
die neutralen Stub-Werte und einen unveränderten Zustand. Ein echter Einstiegspunkt kann das nicht erfüllen:

| Eintrag (Datei von Spur A) | Tabelle verlangt | echt (02 §4) | Teilschritt |
|---|---|---|---|
| `PS.Sim.walkTo(S, mama, sofa, { action: 'probe:x' })` | `false`, Zustand gleich | `true`, Figur läuft los | A3 |
| `PS.Sim.busy(S, mama, { dur: 2, pose: 'idle', … })` | `false`, Zustand gleich | `true` | A3 |
| `PS.Sim.Autonomy.runAction(S, mama, 'kern:objekt', 'sofa', …)` | `false` | `true` (`kern:objekt` gibt es dann) | A3 |
| `PS.World.addObject(S, { type: 'plant', … })` | `null`, Zustand gleich | neues Objekt | A3/A4 (Platzierungen) |
| `PS.World.removeObject(S, 'sofa')` | `false`, Zustand gleich | `true` | A3/A4 |
| `PS.World.isFree('zuhause', 0, 100, 10, S)` | `true` | `false` (der Esstisch steht bei 88–128) | A3/A4 |

Dasselbe betrifft andere Spuren: `PS.Life.spawn`/`remove`/`setStage` (E), `PS.Pets.spawn` (E),
`PS.Time.set` (E), `PS.Env.setWeather` (E), `PS.Theme.set` (D).

**Gewünschte Änderung** (Vorschlag, Wahl beim Integrator):

- Variante a: Stubs tragen eine Markierung, z. B. `fn.stub = true` (gesetzt in der Datei des Besitzers). Der
  Test prüft `returns` und „Zustand gleich“ nur, solange `f.stub` gesetzt ist. Die Prüfungen „entsteht in der
  richtigen Datei“ und „aufrufbar, wirft nicht“ bleiben für alle. Eine Spur entfernt die Markierung, sobald sie
  den Eintrag umsetzt.
- Variante b: Die Tabelle bekommt je Eintrag `{ until: 'A3' }`. Ab dann prüft der Test nur noch Ort und
  „wirft nicht“.

**Beispiel (Variante a):**

```js
// 24-welt.js
PS.World = { addObject(S, spec) { return null; }, … };
PS.World.addObject.stub = true;
// stubs.test.js
if (f.stub && 'returns' in e.opts) assert.strictEqual(r, e.opts.returns, …);
if (f.stub && !e.opts.effect) sameState(before, g.dump(), e.name);
```

**Testfall.** Ein Eintrag ohne `stub` mit anderem Rückgabewert lässt den Test grün. Ein Eintrag mit `stub`
und anderem Rückgabewert macht ihn rot.

**Dringlichkeit:** später. Spätestens bevor A3 beginnt, sonst blockiert. A1 setzt keinen Eintrag der Tabelle um.

### Stand A3: jetzt blockiert, aber nur ein Eintrag (Ein-Zeilen-Lösung)

Seit A3 sind `walkTo`, `busy` und `runAction` echt. Zwei der drei Einträge bleiben trotzdem grün, weil die echten
Funktionen **nicht registrierte Aktionen ablehnen** (02 §4.7: `goal.action` bzw. `opts.action` muss eine Aktion aus
`PS.R.actions` sein, sonst `false` ohne Änderung). Die Tabelle ruft beide mit `'probe:x'` auf, also gilt dort
weiter `false` und „Zustand gleich“. Das ist Absicht (Tippfehler in Packs fallen sofort auf), kein Trick.

Rot ist nur noch dieser Eintrag: `runAction(S, mama, 'kern:objekt', 'sofa', { fromUser: true })` startet jetzt
wirklich (Mama geht zum Sofa) und liefert `true`. Der Test bricht dort ab und prüft die Einträge danach
(22-leben … 60-ui) nicht mehr. Nachgeprüft mit einer Kopie des Tests ohne diesen Eintrag: Alle übrigen Einträge
und Tests der Datei sind auf `core/A` grün.

**Kleinste Änderung** (`test/core/stubs.test.js`, Zeile mit `PS.Sim.Autonomy.runAction`), gleiche Form wie bei
`walkTo`/`busy`, gilt mit Stub und mit echter Funktion:

```js
['PS.Sim.Autonomy.runAction', (k) => [k.S, k.c, 'probe:x', 'sofa', { fromUser: true }], { returns: false }],
```

`PS.World.addObject/removeObject/isFree` (A4) und die Einträge der Spuren D und E brauchen danach trotzdem
Variante a oder b. **Dringlichkeit:** blockiert (`npm test` auf `core/A`: dieser Test und der aus Abschnitt 1).

## 3. Hinweis: Lauf-Hash im Browser-Smoke (`tools/smoke/baseline.json`, Spur C)

Ab A1 ist der Lauf-Hash des Smoke (`PS.Debug.run`, 600 s, Fuzz, jedes 10. Bild gezeichnet) **a15b06b31354a63b**
statt 468480bae851494a. Browser und Node stimmen überein, der Smoke ist grün.

Ursache: Die Schaukel hat beim Zeichnen `seatX`/`seatY` in `o.state` geschrieben (02 §1, Befund 4). Seit A1 stehen
die Werte im Laufzeitfeld `o._seatX`/`_seatY`, und das zählt nicht zum Zustand. Nachgeprüft: Entfernt man im alten
Stand `seatX`/`seatY` vor dem Hashen, ergibt der alte Zustand genau a15b06b31354a63b. Das Verhalten ist also gleich.

Der Prüfstand-Hash (`golden.json`) ändert sich nicht, weil er ohne Zeichnen rechnet. Alle 9 Vergleichsbilder sind
byteweise gleich.

`baseline.json` vergleicht den Hash nicht (nur Viewports untereinander und mit Node). Bei der nächsten Basis
(`--write-baseline`, Spur C oder R-Ende) wird der neue Wert übernommen. **Dringlichkeit:** später.

**Nachtrag A2.** Ab A2 ist der Lauf-Hash **0f7f1c88e8aadc14** (Browser und Node gleich, Smoke grün, alle 9
Vergleichsbilder byteweise gleich). Ursache ist nur die Umbenennung `c.kind` → `c.stage`: Benennt man im Endzustand
`stage` wieder in `kind` um (`erwachsen` → `adult`, `kind` → `kid`), ergibt sich genau a15b06b31354a63b aus A1.

**Nachtrag A3.** Ab A3 ist der Lauf-Hash **500994f6b011d261** (Browser in allen 3 Viewports und Node gleich, Smoke
grün, alle 9 Vergleichsbilder byteweise gleich). Ursache: Die Figuren entscheiden jetzt über Aktionen mit Nutzwert
(02 §4.7), und im Schlaf sinken Hunger, Spaß und Sauberkeit langsamer. Das ist gewolltes neues Verhalten
(`test/fixtures/golden-A.json`), keine bloße Umbenennung. Bench: Mittel ≈ 0,63 ms, p95 ≤ 1 ms je Bild.

### Stand A4: zwei weitere Einträge sind echt

Seit A4 legen `PS.World.addObject` und `PS.World.removeObject` wirklich an bzw. entfernen (Hand-Dinge abstellen,
Ding an eine Figur geben, Kern-Wunsch von Spur B). Mit der Ein-Zeilen-Lösung für `runAction` (oben) bleiben in der
Stub-Tabelle genau diese zwei Abweichungen (nachgeprüft mit einer Kopie des Tests, die alle Fehler sammelt):

```
PS.World.addObject: liefert [object Object]   (Tabelle: null, Zustand gleich)
PS.World.removeObject: liefert true           (Tabelle: false, Zustand gleich)
```

`PS.World.isFree` bleibt bis zu den Platzierungen (A5) der Stub. `give`, `take`, `putDown`, `useItem` und `dropAt`
sind echt, erfüllen die Tabelle aber weiter: Die Tabelle ruft sie mit einem unbekannten Ding, mit leerer Hand bzw.
mit einem Loslasspunkt, an dem nichts ist. Dort liefern auch die echten Funktionen `false`/`null` und ändern nichts.

**Gewünscht:** Variante a oder b aus Abschnitt 2 für `addObject`/`removeObject`.
Alternativ diese zwei Zeilen so, dass sie mit dem Stub und mit der echten Funktion gelten:

```js
['PS.World.addObject', (k) => [k.S, { type: 'probe:gibtsnicht', loc: 'zuhause', level: 0, x: 100 }], { returns: null }],
['PS.World.removeObject', (k) => [k.S, 'probe:gibtsnicht'], { returns: false }],
```

### Stand A5: auch `isFree` ist echt

Seit A5 prüft `PS.World.isFree` wirklich (Platzierungen mit `ifFree`). Die Tabelle fragt
`isFree('zuhause', 0, 100, 10, S)`; dort steht der Esstisch (88–128), also `false`. Mit der Ein-Zeilen-Lösung für
`runAction` bleiben damit genau drei Abweichungen (nachgeprüft mit einer Kopie des Tests, die alle Fehler sammelt):

```
PS.World.addObject: liefert [object Object]   (Tabelle: null, Zustand gleich)
PS.World.removeObject: liefert true           (Tabelle: false, Zustand gleich)
PS.World.isFree: liefert false                (Tabelle: true)
```

Alle übrigen Einträge von Spur A sind echt und erfüllen die Tabelle (`addCondition` … mit dem unbekannten
`probe:schniefig`, `isVisible`, `sfx`, `loop`, `tickOnce`). **Gewünscht** (gilt mit Stub und echter Funktion):

```js
['PS.World.isFree', (k) => ['zuhause', 1, 168, 12, k.S], { returns: true }],   // Treppenabsatz oben ist frei
```

**Nachtrag A5 (Smoke):** Lauf-Hash ab A5 **893e937472d83ca9** (Browser in 3 Viewports und Node gleich, Smoke grün,
alle 9 Vergleichsbilder byteweise gleich). Ursache: Objekte haben jetzt `loc` und `ext` (Platzierungen, 02 §4.2).

## 4. `test/core/manifest.test.js`: Größenbudget des Kerns (`build.py --budget`)

**Problem.** Der Test „build.py --budget: … im Budget Exit-Code 0“ verlangt Kern ≤ 280 KB (02 §8, Größenbudget).
Auf `core/A` sind es nach A4 **304,8 KB** (nach A3: 266 KB). A4 bringt ≈ 38 KB: `25-dinge.js` (Hand-Dinge,
Zusammenbringen) und die Welt (`24-welt.js`), samt der Kopf- und JSDoc-Kommentare, die 02 §6/§8 verlangt.
Die anderen Spuren wachsen ebenso (gemessen am 18.12., KB = 1024 Byte: `kern-fundament` 216 KB, `core/B` 252 KB,
`core/C` 278 KB, `core/D` 248 KB, `core/E` 255 KB; Summe der Zuwächse aller Spuren ≈ 260 KB). Nach dem Merge in
R-Ende liegt der Kern bei rund **475 KB**, mit A5 etwas mehr. 280 KB sind mit dem Umfang aus 02 §5 (≈ 4.500 Zeilen Kern, kommentiert) nicht
erreichbar. Das ganze Spiel (≤ 1 MB) und jedes Pack (≤ 60 KB) bleiben im Budget.

**Stand A5:** Kern auf `core/A` **331,8 KB** (A5 bringt ≈ 27 KB: Zustände, Spiel-/Echtzeit, grobe Simulation,
Platzierungen, je mit Kopf- und JSDoc-Kommentaren); das ganze Spiel 385 KB, Pack grundhaus 47,9 KB.

**Gewünschte Entscheidung (Integrator, R-Ende):** eine von beiden:
- Kern-Grenze in `tools/build.py --budget` und 02 §8 auf **600 KB** setzen (lesbarer Kern, wie die Packs), oder
- `build.py` entfernt in Kern-Dateien beim Einbetten Zeilenkommentare (`//` am Zeilenanfang) und misst danach;
  der Quelltext bleibt kommentiert. Das spart grob 35–40 %.

**Testfall.** `npm test` auf dem zusammengeführten Stand: der Budget-Test ist grün, `dist/puppenstube.html` ≤ 1 MB.

**Dringlichkeit:** blockiert für einen grünen `npm test` auf `core/A` (heute 3 bekannte Fehler: Abschnitt 1, 2 und 4).
