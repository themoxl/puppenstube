# Kern-Wunsch Spur B → Spur E: Figuren und Tiere still herstellen, Ablage im Spielstand-Format

Von: Spur B (Spielstand, `src/core/50-save.js`). An: Spur E (`22-leben.js`, `23-tiere.js`, `01-katze.js`, `11-kalender.js`).
Dringlichkeit: **später** (Behelfe mit Feature-Abfrage sind in `50-save.js`).

## 1. `PS.Life.blank(S, rec)` und `PS.Pets.blank(S, rec)`

**Problem.** Figuren und Tiere im Stand, die das neue Spiel nicht hat (Gäste, Babys, Nachbarn, weitere Tiere), muss
`PS.Save.apply` herstellen, **ohne** `charSpawned`/`petSpawned` und ohne Grenzprüfung (die macht `apply` selbst:
24 gesamt / 8 je Ort, Tiere 12 / 6; der Rest wird Waise in `orphans.chars`/`orphans.pets`). Behelf heute: Kopie einer
frischen Figur bzw. eines frischen Tieres aus `newState`, Laufzeitfelder zurückgesetzt (`mode`, `route`, `goal`, …).

**Signatur.** `PS.Life.blank(S, rec)` → Laufzeit-Figur mit allen Kern- und Laufzeitfeldern der Phase `rec.stage`
(nicht in `S.chars`, ohne Ereignis). `PS.Pets.blank(S, rec)` → Laufzeit-Tier der Art `rec.species` (nicht in `S.pets`).
Werte aus `rec` (Aussehen, Ort, Bedürfnisse …) setzt danach `apply`; `blank` braucht nur die Form.

**Testfall.** `test/core/spielstand.test.js` „Künstlicher v2-Stand …“: Figuren `c7` (Gast, `kind`) und `oma` (`senior`)
entstehen, `g.run(60).check()` bleibt grün; mit `S.pets` auch der Hund, sobald `haustiere:hund` registriert ist.

## 2. Ablage über das Spielstand-Format

**Wunsch.** `S.away[].rec` ist laut 02 §4.10 „der vollständige Figur-Datensatz wie im Spielstand“. Dafür gibt es:

- `PS.Save.charRecord(S, c)` → Datensatz genau wie in `chars` (inklusive unbekannter Werte eines fehlenden Packs:
  Hand-Ding, Zustand, Zuhause, Ort, Kleid). Für `leave`/`remove`/`sendAway`.
- `PS.Save.restoreChar(S, rec)` → Laufzeit-Figur (nicht eingetragen, ohne Ereignisse; Unbekanntes bleibt aufbewahrt).
  Für `recall`: danach eintragen, Grenzen prüfen, `charSpawned` (Grund `zurueck`) senden.

**Testfall.** `leave` → `recall`: `charRecord` vorher und nachher gleich (bis auf Ort und Lage).

## 3. Was der Spielstand von Spur E erwartet

- **Tiere:** Sobald es `S.pets` gibt, braucht jede Tierart einen Eintrag in `PS.R.species` – auch die Katze
  (`katze`, Kernpack ohne Präfix). Ein Tier unbekannter Art wird Waise (`orphans.pets`), solange die Art fehlt. Vor
  `S.pets` gibt es nur `S.cat` (Art = id `katze`), weitere Tiere bleiben Waisen. Gespeichert: `id, species, home, loc,
  level, x, look, ext`. Nach dem Laden setzt `apply` `mode 'sit'`, `wait 2`, `route []`, `goal null`, `vy 0` (nur Felder,
  die es gibt).
- **Zeit:** `apply` schreibt `S.day`, `S.gameTime`, `S.time`, `S.weekOffset` (0–6), `S.seasonOffset` (0–31) und
  `S.env = { weather (PS.Env.KINDS), intensity 0–1, temp }`. `S.speed` wird nicht gespeichert (nach dem Laden Tempo 1).
- **Figuren:** `c.home` (`null` = Gast; ein unbekanntes Zuhause macht zur Laufzeit zum Gast), `c.born` (≤ `S.day`;
  ohne Wert setzt ihn das neue Spiel), `c.fam = { partner, parents[] }`, `S.rel['a|b']` (Zahl oder `{ f, … }`, `f` 0–100),
  `S.away` (höchstens 24; Einträge, deren Figur im Haus ist, fallen weg).
- **Zustände:** `c.cond[id] = { bis, punkte }` in `S.gameTime`; `apply` begrenzt `bis` auf `gameTime + dauerMax`
  und behält höchstens 2 bekannte Zustände.
