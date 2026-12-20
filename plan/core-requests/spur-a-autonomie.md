# Kern-Wunsch Spur A (A3): Bedürfnisse, Stimmungen, Autonomie, walkTo und busy

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A3 · An: Spur B (Abschnitt 1), Spur C (2),
Spur D (3), Spur E (4), Integrator/R-Ende (5). Dringlichkeit: **später**. Alles läuft auf `core/A`; die Punkte
betreffen das Zusammenspiel nach dem Merge.

Seit A3 gilt (Kopf von `src/core/20-sim.js` und `src/core/21-autonomie.js`):

- `PS.NEEDS` ist die Liste aus `PS.R.needs` nach `order` (beim Aktivieren neu gefüllt, derselbe Verweis).
  Bedürfnisse können `stages` haben; für andere Phasen steht der Wert fest auf 100.
- `PS.Sim.mood(c)` liefert den Namen der gewinnenden Stimmung: eine Pack-Stimmung aus `PS.R.moods` oder
  `happy`/`neutral`/`sad`. Dazu `moodFace(c)`, `moodIcon(c)`, `moodBabble(c)`. Ereignis `moodChanged`.
- Ziele: `c.goal.type` ist ein Kernfeld (`use` mit reserviertem Platz, `goto`, `chat`, `pet`, `action`),
  die Aktion steht in `c.goal.action`. Unbekannte Zieltypen (z. B. `leave` von Spur E) enden bei Ankunft harmlos.
- `PS.Sim.walkTo` und `PS.Sim.busy` nehmen nur registrierte Aktionen. `busy` hat den Modus `'busy'` mit `c.busy`.
- Neu in `PS.Sim`: `initChar(S, c)`, `cancel(S, c)`, `setNeed`, `ensureNeeds`, `needApplies`, `adsOf`, `locOf`.
- Ticks der Packs (`tick(S, dt, realDt)`, `tickSlow(S)` einmal je Spielsekunde) laufen jetzt in `tickOnce`.

## 1. Spur B (`50-save.js`)

- **Problem:** `serialize` schreibt nur `hunger`, `energy`, `fun` und `hygiene`. Bedürfnisse von Packs gehen beim
  Speichern verloren. `apply` begrenzt alle Werte auf 5…100 statt auf `min` des Bedürfnisses.
- **Gewünscht:** alle Namen aus `PS.NEEDS` speichern; Werte unbekannter Bedürfnisse nach `orphans.needs[charId]`
  (02 §4.14). Untergrenze: `PS.R.needs[n].min` (Standard 5). Nach dem Laden je Figur `PS.Sim.initChar(S, c)`
  aufrufen (Feature-Abfrage): Das ergänzt fehlende Bedürfnisse mit Startwert und alle Laufzeitfelder.
- Nicht speichern: `c._mood`, `c._cd` (Abklingzeiten), `c.busy`, `c.goal` (nach dem Laden steht die Figur).
- **Testfall:** Pack mit Bedürfnis `probe:kuscheln` → speichern → ohne Pack laden → mit Pack laden: Wert wieder da.

## 2. Spur C (`60-ui.js`, `70-debug.js`)

- **Gefühlssymbol oben links:** Euer Weg über `PS.Feelings.current(S, sel).art` → `PS.R.moods[art].icon` passt
  (ohne Anbieter liefert der Dienst `PS.Sim.mood(c)`). Kürzer: `PS.Sim.moodIcon(sel)`. Über dem Kopf zeichnet
  `PS.Art.drawBubble` das Symbol selbst (2,6 s nach jedem Wechsel, bei der ausgewählten Figur dauerhaft).
- **Invariante „hängt fest“** (`sleeping(c)`): Ein `busy` mit langer Dauer (z. B. Arbeitstag von `berufe` in einem
  anderen Ort) gilt nach 120 s als festhängend. Vorschlag:
  `PS.Sim.isSleeping(c) || (c.use && c.use.dur === 0) || (c.mode === 'busy' && c.busy && c.busy.dur > 120)`.
- **Fuzz:** Die Kinder-Eingaben wirken weiter wie bisher. `Cmd.goto` und `Cmd.use` tun während einer Reise
  (Modus `travel`) nichts; die Reise lenkt `PS.Loc.travel` um.
- `PS.Art.sprite` ruft `PS.Render.sprite`, sobald es das gibt (euer Wunsch 1). Die Kern-Einstellungen
  `jahreszeiten`, `ausfluege`, `sparmodus` stehen in `ui.settings` von `kern` (euer Wunsch 4).

## 3. Spur D (`10-orte.js`)

Umgesetzt nach eurem Wunsch (`spur-d-sim-und-zeichnen.md`, Punkte 4–6, Teile von 2):

- `walkTo` in einen anderen Ort ruft `PS.Loc.travel(S, c, loc, { then: { level, x, goal }, fromUser })`.
  `goal` hat `type: 'action'` und `action`. Bei Ankunft bitte `c.goal = then.goal` setzen und gehen lassen; am Ende
  ruft der Kern `arrive` der Aktion. `walkTo` reserviert keinen Platz (nur `Cmd.use`/`kern:objekt` tun das, und nur
  im eigenen Ort).
- Wege und Böden über `PS.Loc.of(e)` (`route`, `floorY`, `clampX`, `roomAt`, `distance`, `levels`), Gehen über
  `PS.Loc.walk(e, dt, speed)`, Ort über `PS.Loc.locId(e)`, Ortsgruppe über `PS.Loc.groupOf(id)`, jeweils mit
  Feature-Abfrage. Die Autonomie sieht nur Objekte, Figuren und Tiere im eigenen Ort.
- Noch offen (A4): `Cmd.hold/drop/dropObj` über `L.landing`, `L.placeX`, `L.width`; Portale und Hotspots in `dropAt`.

## 4. Spur E (`22-leben.js`, `23-tiere.js`)

Umgesetzt nach eurem Wunsch (`spur-E-sim-naht.md`): Punkt 3 (`PS.Sim.initChar(S, c)`), Punkt 4 (`arrive` bleibt
harmlos, `PS.Sim.cancel`), aus Punkt 1 die Tiere in der Autonomie (`PS.Pets.list`, Ziel `{ type: 'pet', petId }`)
und `PS.Pets.update(S, dt, realDt)` in `tickOnce` (statt `Sim.updateCat`, falls vorhanden).

- **Streicheln:** Bei Ankunft setzt der Kern ein wachsames Tier auf `mode = 'sit'`, `wait = 3.5` (schlafende bleiben
  liegen) und sendet `petPetted { S, pet, c }`. Bitte diese Modi so lassen oder eine Funktion
  `PS.Pets.hold(S, pet, sek)` anbieten, die der Kern dann nimmt.
- **`kern:heimweg`** liest `c.home` (nur wenn das Feld existiert). Gäste (`home: null`) gehen über
  `PS.Life.leave(S, c, 'heimweg', {})`.
- Noch offen (A4): `Cmd.pickUp/hold/drop` für alle Tiere über `PS.Pets`, `newState` → `PS.Packs.run('newGame', S)`.

## 5. Integrator / R-Ende

- **Vertragstest 8** (`packs.contract.test.js`, todo „Spur A (A3: Aktionen, rank)“): Die Prüfung steht fertig in
  `test/core/autonomie.test.js` („Abnahme A3: Aktivitätsmix …“). Für alle Packs dieselbe Rechnung mit
  `H.game({ packs: 'all' })`. Wichtig: `kern:objekt` steht für alle Möbel und zählt deshalb je Objekttyp
  (`kern:objekt/<typ>`), sonst liegt es über 30 %.
- **Stub-Tabelle:** siehe `spur-a-fundament-tests.md`, Abschnitt „Stand A3“ (eine Zeile).
- **02 §4.7 ergänzen** (Pack-API, so umgesetzt):
  - `plan` darf `band` zurückgeben und damit das Band der Aktion für diesen Plan überschreiben. `kern:objekt` nutzt
    das: notfall unter 20, routine unter `low`. So geht niemand hungrig ins Bett.
  - `run` gilt als fehlgeschlagen nur bei `false` oder einem Fehler. Dann versucht der Kern den nächsten Plan
    (höchstens 3).
  - `walkTo`/`busy` lehnen nicht registrierte Aktionen ab. `goal.type` setzt der Kern (`'action'`).
  - `busy`: `fx` der Pose läuft nur, wenn `data.obj` ein Objekt nennt (Grundhaus-Posen brauchen ihr Objekt).
  - Stimmungen ohne `test` gewinnen nie von selbst (nur über einen Anbieter von `PS.Feelings`).
  - Bedürfnisse: Zusatzfeld `start: [von, bis]` (Startwert neuer Figuren).
- **Abstimmung:** Grundaktionen haben feste Werte (Plaudern 11 + 0,15 · Dringlichkeit Spaß, Abklingzeit 20 s;
  Streicheln 9 + …, 40 s; Schlendern 5–9). Mit vielen Pack-Aktionen bitte über `PS.Tuning.actions` nachstellen.
