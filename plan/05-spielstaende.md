# 05 – Mehrere Spiele und sichere Spielstände

Stand 19.12.2026, verbindlich für die Spuren S1–S3 und den Integrator. Ergänzt 02 §4.14 (Spielstand v2) und §4.16 (Elternmenü).

## 0. Ausgangslage (hd-2)

- Es gibt genau **einen** Spielstand im `localStorage` (`puppenstube.spielstand.v1`), alle 5 s und beim Verlassen überschrieben.
- „Neues Spiel“ im Elternmenü überschreibt das laufende Spiel ohne Rückweg. „Laden“ aus Datei ebenso (nur eine Sicherung unter `.vor-import`).
- Ist der Stand unbrauchbar, startet still ein neues Spiel, das den Stand 5 s später überschreibt (der Rohstand liegt nur noch unter `.kaputt`).
- Kein `navigator.storage.persist()`: Der Browser darf den Speicher räumen (Safari/iPad bei nicht installierten Seiten nach 7 Tagen).

## 1. Ziel

Wie bei Sims: **mehrere Spiele nebeneinander** (andere Familie, anderes Haus), wählbar über Bilder. **Nichts geht verloren**: kein Überschreiben ohne Rückweg, ältere Stände wiederherstellbar, Gelöschtes 30 Tage im Papierkorb, kaputte Stände fallen automatisch auf den letzten guten zurück.

## 2. Was das Kind sieht (ohne Lesen, 03 §5)

- **Start:** Gibt es nur ein Spiel, geht es direkt hinein (wie heute). Ab **zwei** Spielen erscheint nach dem Ladebild die **Spielauswahl**.
- **Spielauswahl** (Vollbild-Ebene im Canvas, wie die Bildtafel): große Bildkarten, je Spiel eine. Auf der Karte das **Vorschaubild des Hauses** und davor die **Köpfe der Familie** (live mit den Figuren-Sprites gezeichnet, freundliche Gesichter). Der Name steht klein darunter (für Eltern, das Kind braucht ihn nicht). Die zuletzt gespielte Karte ist leicht hervorgehoben. Antippen → dieses Spiel.
- **Neues Spiel für das Kind:** letzte Karte „+“ (leeres Häuschen mit großem Plus). Erstes Tippen: Das Häuschen hüpft und daneben erscheint ein großer grüner Haken; Haken tippen → neues Spiel (mit Familien-Editor, wenn das Pack `familien-editor` aktiv ist und eine Öffnen-Schnittstelle hat, sonst die Startfamilie). Woanders tippen → zurück. Bei **6 Spielen** (`PS.LIMITS.spiele`) gibt es keine „+“-Karte.
- **Wechseln im Spiel:** HUD-Knopf „Häuser“ (Symbol: zwei kleine Häuser) unten links neben Möbelkiste und Familienbuch. Er öffnet die Spielauswahl, das Spiel pausiert dahinter. Ein Schließen-Knopf (großes X oder Pfeil zurück) führt ins laufende Spiel zurück.
- **Kein Löschen für das Kind.** Keine Texte, keine Zahlen, nichts Erschreckendes. Tippziele ≥ 48 CSS-px.

## 3. Was die Eltern sehen (Elternmenü, Abschnitt „Spiele“)

- Liste aller Spiele: Vorschaubild, Name, Spieltag, zuletzt gespielt (Datum/Uhrzeit), Figurenzahl. Das laufende Spiel ist markiert.
- Je Spiel: **Spielen**, **Umbenennen**, **Kopie anlegen**, **Löschen** (Bestätigung; landet 30 Tage im Papierkorb), **Ältere Stände** (Liste mit Zeit, Spieltag und Bild → „Wiederherstellen“; der aktuelle Stand wird davor selbst zu einer Generation, also umkehrbar).
- **Neues Spiel** legt ein **neues** Spiel an (überschreibt nichts). Bei 6 Spielen ist der Knopf aus und erklärt, warum.
- **Papierkorb:** gelöschte Spiele mit Löschdatum, „Zurückholen“ und „Endgültig löschen“ (Bestätigung). Nach 30 Tagen räumt `ready()` sie weg.
- **Alle Spiele als Datei sichern** (eine Datei, alle Spiele samt Metadaten). **Aus Datei laden**: einzelner Stand (alte Dateien) oder Sammlung → werden als **neue** Spiele angelegt, nie überschrieben (bei vollem Platz: Hinweis, welche nicht passten).
- **Speicherstatus:** „Dauerhaft gespeichert: ja / nein“ (mit Hinweis „Für sicheres Speichern die Puppenstube zum Home-Bildschirm hinzufügen“), belegter Speicher, „Letzte Sicherung als Datei: vor N Tagen / noch nie“.
- Die bisherigen Einträge „Neues Spiel“, „Sichern“ und „Laden“ gehen in diesem Abschnitt auf.

## 4. Speicher (Spur S1)

### 4.1 Schichten

- `PS.Speicher` (in `src/core/51-spiele.js` oder eigener Datei `src/core/49-speicher.js`): kleine **asynchrone** Schlüssel-Wert-Schnittstelle `get(store, key)`, `put(store, key, value)`, `del(store, key)`, `keys(store)`, `tx(ops)` (mehrere Schreibvorgänge atomar). Drei Umsetzungen:
  1. **IndexedDB** (Standard): Datenbank `puppenstube`, Stores `spiele` (Metadaten je Spiel), `staende` (Schlüssel `<spielId>/<gen>`), `info` (Index, aktives Spiel, letzte Datei-Sicherung).
  2. **localStorage** (Rückfall, wenn IndexedDB fehlt oder sich nicht öffnen lässt, z. B. privates Fenster): gleiche Schlüssel mit Präfix `puppenstube.s.`.
  3. **Arbeitsspeicher** (Tests, `#smoke`).
- `PS.Spiele` (`src/core/51-spiele.js`): Spiele, Generationen, Papierkorb, Migration, Notfallkopie, Ex-/Import. Baut auf `PS.Save.serialize/apply` (Format v2 bleibt unverändert, das Spielstand-Format selbst ändert sich **nicht**).

### 4.2 Generationen je Spiel

- `jetzt`: wird bei jedem Autosave überschrieben (alle 5 s wie bisher, aber nur, wenn sich etwas geändert hat oder ≥ 30 s vergangen sind).
- `ring.0..2`: die letzten drei Stände im Abstand von mindestens **10 Minuten** Echtzeit.
- `tag.<JJJJ-MM-TT>`: je ein Stand für die letzten **5** Kalendertage mit Spielzeit (der letzte Stand des Tages).
- Wiederherstellen schreibt den aktuellen `jetzt` vorher als zusätzliche Generation `vor-wiederherstellen`.

### 4.3 Schreiben und Laden

- **Schreiben:** serialisieren → `JSON.stringify` → Prüfung (`JSON.parse` + `usable`) → in **einer** Transaktion Stand + Metadaten. Schreibvorgänge werden hintereinander ausgeführt (Warteschlange, kein Überholen); ein laufender Schreibvorgang wird nicht doppelt gestartet.
- **Notfallkopie (synchron):** `localStorage['puppenstube.notfall.v1'] = { spielId, t, stand }` bei jedem Autosave und bei `pagehide` / `visibilitychange: hidden` (IndexedDB schafft es beim Schließen nicht sicher). `ready()` übernimmt sie, wenn sie neuer ist als `jetzt` des Spiels. Passt sie nicht in den Speicher (Quota), wird das still übergangen.
- **Laden:** neueste brauchbare Generation (`jetzt`, dann Ring, dann Tage). Scheitert eine (JSON, `usable`, `apply` wirft), wird der Rohstand unter `kaputt.<t>` aufbewahrt (höchstens 3) und die nächstältere genommen. **Nie** wird aus einem kaputten Stand still ein neues Spiel, solange es irgendeine brauchbare Generation gibt; gibt es keine, legt `load` ein neues Spiel als **zusätzliches** Spiel an und lässt das kaputte stehen.
- **Dauerhaft:** `navigator.storage.persist()` beim Start und nach der ersten Berührung noch einmal (manche Browser binden es an eine Geste); `persisted()` / `estimate()` für den Status.
- **Mehrere Tabs:** Wenn `navigator.locks` da ist, hält der Tab eine Sperre `puppenstube-spiel-<id>`; ein zweiter Tab mit demselben Spiel speichert nicht (letzte Schreibung gewinnt sonst). Darf einfach bleiben.
- **Smoke/Debug:** Wenn `canSave()` falsch ist (heute `#smoke`), wird nichts gelesen oder geschrieben (Arbeitsspeicher-Umsetzung).

### 4.4 Migration

- Liegt `puppenstube.spielstand.v1` (v1 oder v2) im localStorage und gibt es noch keine Spiele, wird daraus **Spiel 1** (Name aus dem Familiennamen, sonst „Unser Zuhause“). Der alte Schlüssel und die `BACKUP`-Schlüssel bleiben **liegen** (nicht löschen), ein Merker `puppenstube.migriert.v1` verhindert doppeltes Übernehmen.
- Ältere Fassungen der Seite (hd-2 und früher) lesen weiter den alten Schlüssel. Das ist gewollt: Wer zurückgeht, findet den Stand von vor der Umstellung.

### 4.5 Schnittstelle `PS.Spiele` (verbindlich, additiv; Promise = asynchron)

```
ready(): Promise<void>            öffnet den Speicher, migriert, übernimmt Notfallkopie, räumt Papierkorb > 30 Tage, persist()
list(): Meta[]                    synchron nach ready(), ohne Papierkorb, sortiert nach gespielt (neueste zuerst)
  Meta = { id, name, bild: dataURL|null, erstellt, gespielt (ms), tag (Spieltag), figuren: [{ id, look }] (max 6),
           anzahl (Figuren), groesse (Bytes des Stands) }
activeId(): string|null
canCreate(): boolean              weniger als PS.LIMITS.spiele Spiele
load(id): Promise<S|null>         lädt (mit Rückfall auf ältere Generationen), setzt aktiv
create({ name?, S? }): Promise<{ id, S }>   neues Spiel (S fehlt → PS.Sim.newState()), speichert sofort
play(id): Promise<S>              aktuelles Spiel speichern, id laden, adopt(S)
playNew(opts?): Promise<S>        create + adopt
adopt(S): void                    PS.state = S, Jahreszeit, Render.invalidate, UI.reset, Ton (bisher lokal in 61-eltern)
store(S, { bild?, sofort? }): Promise<boolean>   aktives Spiel speichern (Generationen, Meta, Notfallkopie)
storeSync(S): boolean             nur Notfallkopie (pagehide)
rename(id, name), duplicate(id): Promise<id>, remove(id): Promise (→ Papierkorb)
trash(): Promise<Meta[]> (mit geloescht), restoreTrash(id), purge(id)
generations(id): Promise<[{ gen, t, tag, bild? }]>, restore(id, gen): Promise<S>
exportAll(): Promise<string>      JSON { spiel: 'puppenstube-sammlung', v: 1, gespeichert, spiele: [{ meta, stand }] }
importText(text): Promise<{ neu: id[], abgelehnt: n }>   einzelner Stand (spiel: 'puppenstube') oder Sammlung
markExported(): void, lastExport(): number|null
persisted(): Promise<boolean|null>, estimate(): Promise<{ usage, quota }|null>
backend(): 'idb'|'ls'|'mem'
Ereignis: PS.emit('spieleChanged', { list })
```

`PS.Save.store(S)` bleibt als Name erhalten und leitet an `PS.Spiele.store(S)` weiter (Aufrufer im Kern: `main.js`, `61-eltern.js`). `PS.Save.load()` bleibt für die Migration und für Tests.

## 5. Vorschaubild (Spur S2)

- `PS.Spielauswahl.snapshot(S)` → dataURL (WebP, sonst PNG), etwa **240×150**, vom Ort `zuhause` des Spiels **bei Tag**, ohne HUD, aus dem aktuellen Zustand gerendert (Offscreen-Canvas über `PS.Render.frame`). Kosten < 15 ms.
- `main.js` ruft es alle **120 s** Echtzeit und beim Wechsel/Verlassen und gibt es an `PS.Spiele.store(S, { bild })`. Ohne Bild bleibt das alte.
- Köpfe auf der Karte: aus `Meta.figuren[].look` live mit den Figuren-Sprites (Kopf + Haare, freundlich), keine Kopie im Speicher nötig.

## 6. Besitz und Ablauf

| Spur | Zweig | Dateien |
|---|---|---|
| S1 Speicher | `spiele/speicher` | `src/core/50-save.js` (nur Speicher-Teil + Weiterleitung), neu `src/core/51-spiele.js` (ggf. `49-speicher.js`), `src/boot/main.js`, `PS.LIMITS.spiele` in `00-basis.js`, `test/core/spiele.test.js`, `test/helpers/*` (Speicher-Attrappen) |
| S2 Auswahl | `spiele/auswahl` | neu `src/core/63-spielauswahl.js`, `src/core/60-ui.js` (HUD-Knopf „Häuser“, Eingabe an die Ebene), `src/core/62-ui-zeichnen.js` falls nötig, `src/core-art/` (Frames `ui.spiele.*`: Karte, Plus-Häuschen, Haken, Häuser-Symbol, Zurück, per Generator), `test/core/spielauswahl.test.js` |
| S3 Eltern | `spiele/eltern` | `src/core/61-eltern.js`, `test/core/eltern*.test.js` |

- Alle drei Zweige starten bei `spiele/basis` (= hd-2 + dieser Plan) und programmieren gegen §4.5. S2 und S3 testen gegen eine kleine Attrappe von `PS.Spiele` in ihren Tests, bis S1 da ist.
- **Kern-Budget:** Der Kern-Quelltext liegt bei 627 KB von 640 KB. Für diese Arbeit steigt die Grenze in `tools/build.py` auf **700 KB** (S1 ändert die Zeile).
- `boot`: `await PS.Spiele.ready()` → aktives Spiel laden (oder Migration / neues Spiel) → Sprites laden → bei ≥ 2 Spielen die Spielauswahl zeigen, sonst direkt spielen. Das Ladebild bleibt so lange stehen.
- Integrator (`spiele/int`): S1, S2, S3 zusammenführen, Schnittstellen angleichen, volle Tests, Build, Smoke, Ablauftest im Browser (stumm, `?stumm`), README-Abschnitt „Spielstände“, Tag `spiele-1`.

## 7. Nachbesserung nach der QA (`hd-3`, 19.12.2026)

Die QA von `spiele-1` (Kind und Robustheit, `tools/smoke/out/qa-spiele/`) fand drei Schwachstellen in der Auswahl und vier
im Speicher. Behoben, die Schnittstelle aus §4.5 bleibt gültig und wächst nur additiv:

- **Spiele unterscheidbar (§1, §2):** `Meta.farbe` (0–5, jede höchstens einmal, ältere Spiele behalten ihre): Farbband
  unter dem Bild jeder Karte, im Elternmenü als Bildrand. Ein neues Spiel (`create` ohne `S`) beginnt mit
  `PS.Sim.newState({ familie: farbe })`: Farbe 0 ist die bekannte Startfamilie, 1–5 sind andere Familien
  (`grundhaus` `api.VARIANTEN`: Haut, Haare, Frisur, Kleider). Nach einem Wechsel blendet das Spiel aus der Auswahl auf.
- **Doppeltipp (§2):** 0,4 s nach dem Öffnen der Auswahl und nach dem ersten Tipp auf „+“ zählt kein Tipp. Bei scharfem
  „+“ wirken Zurück und Spielkarten sofort. Zurück und Haken sind mindestens 48 CSS-px groß (`48 / view.scale`).
- **Zweiter Tab (§4.3):** Ist die Sperre belegt, wartet eine zweite Anfrage; sobald der andere Tab zu ist, speichert
  dieser sofort, der Stand des anderen bleibt als Generation `vor-ersetzen`.
- **localStorage-Rückfall (§4.1):** Eine Notfallkopie eines unbekannten Spiels wird unter seiner id gerettet, auch über
  die Grenze von 6 („… (gerettet)“), und aktiv, wenn sie neuer ist. Der nächste Start mit IndexedDB holt die Spiele
  aus `puppenstube.s.*` herüber (ein schon bekanntes Spiel nur mit seinem neueren Stand, der alte als `vor-notfall`)
  und löscht sie dort.
- **Notfallkopie:** Gleicher Inhalt erzeugt kein `vor-notfall` mehr; ist `jetzt` unbrauchbar, gilt auch eine gleich alte
  Notfallkopie. Bei vollem localStorage wird die alte Kopie zuerst entfernt (nur bei IndexedDB).
- **Speicher voll:** Vor dem Aufgeben opfert `commit` die Ring- und Tagesstände des Spiels. `health()` →
  `{ ok, seit, blockiert }`; das Elternmenü zeigt rot, wenn Speichern scheitert oder ein anderes Fenster das Spiel hält.
  `estimate()` rechnet beim localStorage dessen eigene Grenze (etwa 5 Mio. Zeichen).
- **Kleinigkeiten:** Standardnamen mit der kleinsten freien Nummer; Ersatzspiel eines ganz kaputten heißt „… (neu)“;
  beim ganz kaputten Spiel nur „Ältere Stände“ und „Löschen“ mit Erklärung; `importText` liefert zusätzlich
  `doppelt` (Stand schon vorhanden, wird übersprungen) und `voll` (Namen, die nicht passten); Ring friert nach einer
  vorgestellten Uhr nicht ein; Löschen beim laufenden Spiel ist aus; Rückfrage ohne doppelten Text, mit Hinweis auf den
  Papierkorb; Name höchstens 40 Zeichen im Feld; Dateiname mit dem Datum des Geräts.
- **Kern-Budget:** 705,6 KB; die Grenze steht für diese Nachbesserung auf 720 KB (Entscheidung offen).
