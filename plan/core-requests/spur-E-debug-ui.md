# Kern-Wunsch Spur E: Prüfer, Fuzz und Bedienung für mehrere Tiere, Ablage und Jahreszeiten

**An:** Spur C (falls sie noch läuft), sonst Integrator in R-Ende.
**Dringlichkeit:** später (R-Ende).

## 1. Invarianten (70-debug.js)

- **Tiere doppelt gezählt:** `check` zählt `S.cat` und `S.pets`. Auf `core/E` ist `S.cat` ein Verweis auf
  `S.pets[0]`, die Katze zählt also doppelt (heute harmlos: 2 ≤ 6). Bitte nur `PS.Pets.list(S)` zählen, und
  zwar **je Ort** (`petsPerLoc` 6) plus gesamt (`pets` 12). Gleiches für Figuren: `charsPerLoc` je Ort,
  `chars` (24) gesamt; heute wird `S.chars.length` mit 8 verglichen.
- **Getragene „hängen fest“:** Ein Baby auf dem Arm einer schlafenden Figur ändert 120 s lang nichts. Bitte
  Modus `carried` ausnehmen, wenn der Halter schläft (oder `carried` ganz ausnehmen).
- **Fuzz:** Tiere aus `PS.Pets.list(S)` antippen und tragen, nicht nur `S.cat`.

**Testfall:** `PS.Pets.spawn` bis 6 Tiere im Ort → `check()` grün; 7 Tiere in einem (Test-)Ort → Verstoß.

## 2. Bedienung (60-ui.js)

- Antippen eines Tieres: `PS.Pets.tap(st, tg.e)` statt `PS.Sim.Cmd.tapCat(st)`. Heute miaut bei jedem Tier die
  Katze. `Cmd.tapCat(S, pet)` nimmt das Tier übergangsweise auch als zweites Argument.
- Elternmenü: `PS.Life.awayFull(S)` anzeigen („Ablage voll: nur Auszüge“), 02 §4.10.
- Einstellung „Jahreszeiten: alle 8 Tage / wie draußen“: bei „wie draußen“ beim neuen Spiel und nach jedem Laden
  `S.seasonOffset = PS.Cal.seasonOffsetFor(S, new Date().getMonth())` setzen (Logik bleibt ohne Datum).
- Pause-Anzeige: `PS.Time.speed(S) === 0` (die Uhr selbst zeichnet das Pack `uhr`).

**Testfall:** Hund (Probe-Tierart) antippen → `petTapped` mit dem Hund, nicht mit der Katze.
