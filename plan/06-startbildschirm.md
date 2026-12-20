# 06 – Startbildschirm und „Familie gründen“

Stand 19.12.2026, verbindlich für die Spuren T1 (Startbildschirm) und T2 (Familie gründen) und den Integrator. Baut auf hd-3 (plan/05, mehrere Spiele) auf.

## 0. Ausgangslage (hd-3)

- Kein Startbildschirm. Mit einem Spiel geht es direkt ins Haus, ab zwei Spielen kommt die Bildauswahl (`63-spielauswahl.js`).
- Ein neues Spiel („+“ in der Auswahl oder im Elternmenü) startet mit einer fertigen Familie (Variante über `newState({ familie })`) und öffnet danach das Familienbuch.
- Figuren entstehen im Familienbuch (`51-familien-editor.js`, Baukasten mit Lebensstufe, Haut, Frisur, Haarfarbe, Outfit, Bart/Brille/Sommersprossen, Stimme, Eigenschaften, Würfel, Haken → Einzug mit Koffer).
- Alle Spiele haben dasselbe Haus.
- Bei offener Start-Auswahl ist das Elternmenü nicht erreichbar.

## 1. Ziel

Wie in großen Spielen (GTA, Sims, Mario …) beginnt jeder Start mit einem **Startbildschirm**: **Weiterspielen**, **Spiel wählen** (Spielstand laden), **Neue Familie**, **Eltern** (Einstellungen). Ein neues Spiel beginnt mit **„Familie gründen“**: Das Kind baut mit den Eltern die eigene Familie (z. B. „das bin ich, das ist Mama, das ist Papa“), wählt ein Haustier und die Hausfarbe, dann ziehen alle ein.

## 2. Startbildschirm (Spur T1)

- Erscheint bei **jedem Start** nach dem Ladebild (nicht mit `#smoke`/`#seed`, dort wie bisher direkt ins Spiel; ein Debug-Schalter darf ihn für Tests erzwingen). Nicht beim Zurückkehren aus dem Hintergrund (die Seite lädt dann nicht neu).
- **Bild:** das Haus des zuletzt gespielten Spiels von außen bzw. als lebendige Puppenstube (gerendert aus dessen Stand, Tageszeit und Jahreszeit wie im Spiel, sanft bewegt: Wolken, Rauch, Vögel, Figuren winken oder schauen aus dem Fenster). Ohne Spiel: das Starthaus. Darüber das **Logo „Puppenstube“** in Pixelschrift als Sprite (Generator in `src/core-art/art-src`, Frames `ui.titel.*`), freundlich, warm.
- **Knöpfe** (groß, Symbol zuerst, darunter kleiner Text für Eltern; das Kind braucht ihn nicht):
  1. **Weiterspielen** – größter Knopf: Abspiel-Dreieck + Vorschaubild und Köpfe des letzten Spiels (wie seine Karte). Ein Tipp → direkt hinein. Fehlt ein Spiel, entfällt er.
  2. **Spiel wählen** – zwei Häuschen → die Bildauswahl (`PS.Spielauswahl`), deren Zurück-Pfeil führt zum Startbildschirm zurück. Nur ab 2 Spielen.
  3. **Neue Familie** – Häuschen mit Plus → „Familie gründen“ (§3). Bei 6 Spielen aus (ausgegraut, Hinweis für Eltern).
  4. **Eltern** – Zahnrad unten rechts, **1,5 s halten** wie im Spiel → Elternmenü (auch Datei laden, Einstellungen). Damit ist das offene Problem aus hd-3 gelöst.
  5. Ton an/aus wie im Spiel.
- **Erster Start überhaupt** (keine Spiele): großer Knopf **Neue Familie** und ein kleinerer **Gleich losspielen** (bekannte Startfamilie).
- **Ton:** Der erste Tipp auf dem Startbildschirm schaltet den Ton frei (Browser erlauben Ton erst nach einer Berührung). Liefert ein Pack eine Titelmusik (`PS.Packs.api('musik-ruhig')` mit `titel(on)`; das Pack entsteht parallel), läuft sie leise, sonst Stille mit Vogelstimmen.
- **Übergang:** sanftes Aufblenden ins Spiel, die Kamera fährt ins Haus.
- Doppeltipp-Schutz wie in der Auswahl (0,4 s), Tippziele ≥ 48 CSS-px, alle Größen: 1280×800, 1024×768, 844×390.
- Das Spiel pausiert, solange der Startbildschirm offen ist (`PS.UI.paused()`).

## 3. Familie gründen (Spur T2)

- Neues Spiel mit **leerem Haus**: `PS.Sim.newState({ familie: 'leer' })` legt Haus, Garten und Platzierungen an, aber keine Startfamilie und kein Tier. Alles, was eine Figur voraussetzt (Kern, Packs), muss eine leere Familie für die Dauer des Gründens aushalten (Smoke/Fuzz prüft das).
- Ablauf (Vollbild-Ebene im Stil der Bildtafel, ohne Lesen):
  1. **Figuren bauen:** Der Baukasten des Familienbuchs öffnet sich im Modus „gründen“. Jede fertige Figur stellt sich vor dem Haus in eine Reihe (winkt, Herzchen). Ein großes **Plus** baut die nächste, Antippen einer Figur in der Reihe stylt sie um, Ziehen nach unten aus der Reihe entfernt sie (mit Wackeln vorher, umkehrbar bis zum Einzug). Bis 6 Figuren. Würfel = zufällige Figur.
  2. **Mindestens ein Erwachsener** (Regel „kein Kind allein zu Hause“): Ohne Erwachsenen bleibt der Weiter-Haken grau und eine Erwachsenen-Silhouette wackelt.
  3. **Haustier:** Katze, Hund, Hase oder keins (große Bilder; Arten aus Kern-Pack `katze` und Pack `haustiere`, nur aktive Packs). Fellfarbe per Würfel oder Antippen.
  4. **Hausfarbe:** 6 Farben für Dach und Fassade (über `PS.Theme`/Themenfarben bzw. einen Wert im Spielstand, den das Grundhaus beim Zeichnen nutzt). Die Vorschau zeigt das Haus sofort in der Farbe. Damit unterscheiden sich Spiele auch am Haus (offener Punkt aus hd-3).
  5. **Einzug:** Haken → alle laufen mit Koffern durch die Tür, Konfetti, Begrüßung, das Spiel beginnt.
- **Namen (für Eltern):** Im Baukasten ein kleiner Knopf „Aa“; **lange halten** (1 s) öffnet ein Textfeld für den Namen der Figur. Optional ein **Familienname** (Feld auf dem Einzugsschritt, ebenfalls hinter „Aa“) → Spielname „Familie <Name>“ (`PS.Spiele.rename`). Auch im laufenden Spiel im Familienbuch nutzbar.
- **Wo es beginnt:** „Neue Familie“ auf dem Startbildschirm, das „+“ in der Spielauswahl und „Neues Spiel“ im Elternmenü führen alle in diesen Ablauf. Abbrechen (Pfeil zurück) vor dem Einzug verwirft das neue Spiel spurlos und führt zurück, woher man kam.
- `PS.Spiele.playNew({ gruenden: true })` bzw. eine Schnittstelle des Familienbuchs `api.gruenden({ onDone, onCancel })`; das Spiel wird erst beim Einzug angelegt und gespeichert.

## 4. Besitz und Ablauf

| Spur | Zweig | Dateien |
|---|---|---|
| T1 Startbildschirm | `start/titel` | neu `src/core/64-titel.js`, `src/boot/main.js`, `src/core/63-spielauswahl.js` (Zurück zum Titel, „+“ → Gründen), `src/core/60-ui.js`, `src/core/61-eltern.js` (Zugang vom Titel, „Neues Spiel“ → Gründen), `src/core-art/` (Frames `ui.titel.*`), `test/core/titel.test.js` |
| T2 Familie gründen | `start/gruenden` | `src/packs/51-familien-editor.js` (+ Art), `src/core/20-sim.js` (nur `familie: 'leer'`), `src/core/51-spiele.js` (nur `playNew({ gruenden })` / Anlegen beim Einzug), Hausfarbe in `src/packs/00-grundhaus/` bzw. `PS.Theme`, Haustierwahl über die APIs von `katze`/`haustiere` (dort nur kleine API-Ergänzungen), `test/packs/familien-editor.test.js`, `test/core/gruenden.test.js` |

- Beide Zweige starten bei `start/basis` (= hd-3 + dieser Plan). T1 ruft für „Neue Familie“ `PS.Spiele.playNew({ gruenden: true })` bzw. die Familienbuch-Schnittstelle auf und testet mit einer Attrappe; T2 testet ohne Startbildschirm.
- **Kern-Budget:** auf **760 KB** (Startbildschirm). Der Ausbau der alten Zeichenfunktionen (plan/04 §10) muss es später wieder deutlich senken.
- Parallel entstehen die Packs `musik-ruhig` und `natur` und ein Dauertest (Zweige `klang/musik`, `klang/natur`, `test/dauer`). Der Integrator führt am Ende den dann aktuellen `main` mit hinein.

## 5. Nachbesserung nach der QA (`hd-4`, 19.12.2026)

Die QA von `start-1` (Kind und Robustheit, `tools/smoke/out/start/qa-*`) fand sechs größere Schwächen im Gründen und
einige kleinere. Behoben, die Schnittstellen bleiben gültig und wachsen nur additiv:

- **Vollbild-Ebene (§3):** Ein UI-Modus mit `vollbild: true` (neu in `PS.UI`, `PS.UI.vollbild()`) lässt von der
  Spielleiste nur Ton und Zahnrad stehen: keine Ortsleiste, kein Tag/Nacht, kein „Häuser“, keine Kiste, keine Anzeigen
  oben Mitte, kein Kasten der Figur, kein Zurück-Pfeil des Kerns. Das Gründen ist so ein Modus. Damit führt kein Weg
  mehr über die Spielauswahl in ein zweites Gründen oder in einen Startbildschirm über dem Entwurf.
- **Spielzeit steht beim Gründen:** Tempo 0 (die Bilder laufen weiter), kein Zufallsbesuch, keine Post, kein neuer
  Tag; der Einzug stellt das Tempo zurück, Abbrechen ebenso.
- **Tippschutz:** Nach jedem Schrittwechsel zählt der Haken 0,4 s nicht (wie §2).
- **Hase:** Findet `haustiere.einziehen` keinen Platz für den Stall (mit allen Packs ist der Garten voll, die Haustür
  bleibt frei), kommt der Hase trotzdem, und der Stall (mit Hase) liegt in der Möbelkiste.
- **Baukasten im Gründen:** großer Zurück-Pfeil an der Stelle des Gründen-Pfeils, ohne neue Figur zurück zur Reihe.
- **`PS.Spiele` (additiv):** `istEntwurf(S)`, `gruendet()`. Ein laufendes Gründen hält einen Platz frei (`canCreate`),
  es gibt nur eins zugleich (ein zweites liefert `null`), übernimmt `adopt` ein anderes Spiel, ist es still vorbei.
  `create({ farbe })` nimmt die Wunschfarbe, wenn sie frei ist; beim Einzug ist das die Bandfarbe zur Hausfarbe
  (`PS.Spielauswahl.farbeZu(hex)`, nächster Farbton). Die Auswahl nimmt kein Vorschaubild von einem Entwurf.
- **Startbildschirm:** Weiterspielen schwenkt die Kamera zur (größten Gruppe der) Familie zu Hause. Ein Gründen, das mit
  `null` endet, öffnet ihn nur, wenn PS.Spiele nicht schon zurückgeführt hat und kein anderes Spiel läuft.
  `state().musik` meldet nur dann `true`, wenn `musik-ruhig` wirklich `titel(on)` hat und annimmt (nicht, wenn die
  Eltern die ruhige Musik aus haben).
- **Titelmusik (`klang/titel`):** `musik-ruhig` hat `titel(on)`: eigenes Spieluhr-Stück „Puppenstube“ (3/4), beginnt mit
  dem ersten Tipp (2,5 s einblenden) und läuft in Schleife. Weil das Spiel (und damit `tick`) ruht und Packs keine
  Zeitgeber haben, gibt `PS.Titel.update(dt)` die echte Zeit an `titelTakt(dt)` weiter. `titel(false)` blendet in 1 s
  aus, das erste Stück im Spiel kommt danach wie nach dem Start (20–40 s). Still bei Ton aus oder Radio, kein Loop-Platz.
- **Elternmenü:** Ist `PS.state` ein Entwurf (Starthaus ohne Spiel, Gründen), fehlen „Möbel zurück“ und die Einträge der
  Packs. Im Gründen heißt das vorige Spiel „Zuletzt gespielt“, „Spielen“ bricht das Gründen ab und führt hinein,
  „Neues Spiel“ ist aus, der erste Eintrag heißt „Zurück zur neuen Familie“.
- **Offen:** Titelmusik einmal anhören (bisher nur stumm geprüft), Hausfarbe nur fürs Dach (die Fassade teilt ihre Töne mit
  Möbeln), Familienfoto nachts nicht abgedunkelt, „Weiterspielen“ immer ins Zuhause, Test auf einem echten Tablet.
