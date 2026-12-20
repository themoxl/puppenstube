# Kern-Wünsche

Hier sammeln Packs und Spuren, was ihnen im Kern fehlt. Verbindlich ist `plan/02-architektur.md` §6; diese Datei
fasst das Verfahren zusammen und zeigt den Stand.

## Verfahren

1. **Wunsch schreiben.** Wer im Kern etwas braucht, legt eine Datei an:
   - Pack-Agent: `plan/core-requests/<pack-id>-<thema>.md`
   - Spur-Agent (nur Welle 0): `plan/core-requests/spur-<spur>-<thema>.md`
2. **Inhalt** (Deutsch, kurz):
   - Problem: was fehlt oder stört, mit Datei und Stelle
   - gewünschte Signatur und ein Beispielaufruf
   - Dringlichkeit: `blockiert` (ohne den Wunsch geht das Pack nicht) oder `später`
   - ein Testfall, an dem man die Umsetzung erkennt
3. **Behelf bauen.** Im eigenen Pack mit Feature-Abfrage (`if (typeof PS.Sim.neueFunktion === 'function') … else …`)
   oder die Teilfunktion weglassen. Nie in fremde Dateien schreiben.
4. **Entscheidung.**
   - `blockiert`: Der Integrator entscheidet sofort und setzt den Wunsch in einem kleinen Kern-Commit auf `main` um.
     Das Pack übernimmt ihn mit `git merge main` bzw. rebased.
   - `später`: Die **Kernpflege** zwischen den Wellen sammelt alle Wünsche. Dort wird nur additiv geändert, und die
     Nebenversion der Kern-API steigt. Brechende Änderungen gibt es nur zwischen Wellen; die nötigen Anpassungen an
     allen Packs macht dann der Integrator.
5. **Erledigt.** Der Integrator trägt das Ergebnis unten in die Tabelle ein. Die Datei bleibt als Nachweis liegen.

Kern-API heute: `PS.API = 2` (Tag `core-v2`). Packs schreiben `coreApi: 2`; Packs mit `coreApi: 1` laufen weiter.

## Stand nach R-Ende (Welle 0, Tag `core-v2`)

Alle Wünsche der Spuren A–E sind ausgewertet. „umgesetzt“ heißt: im Kern auf `main`, mit Test.

| Datei | Von → an | Stand |
|---|---|---|
| `spur-a-fundament-tests.md` | A → Integrator | umgesetzt: Übergangstest A1, Stub-Tabelle (neutrale Argumente statt Markierung), Kernbudget 600 KB (02 §8), Smoke-Vergleichswerte neu |
| `spur-a-typnamen.md` | A → B, C, E | umgesetzt: `grep "type === '" src/core` = 0; `resetOnLoad` statt Tabelle, Radio über `PS.Sim.loop`, Körbchen über Tag `tierbett` |
| `spur-a-figuren.md` | A → C, E, Integrator | umgesetzt: Kopf im Bildchen über `PS.Sim.metricsOf`, Posen-Flags statt Namen, kein `c.kind` mehr, Vertragstest 6 (Posen). **Offen (Welle 1, `familien-editor`):** Listen `skin`/`hair`/`eyes` in `PS.R.looks` |
| `spur-a-autonomie.md` | A → B, C, D, E, Integrator | umgesetzt: alle Bedürfnisse im Spielstand, `PS.Sim.initChar` nach dem Laden, „hängt fest“ ohne lange `busy`, Vertragstest 8, Nachträge zu §4.7 (02 §12) |
| `spur-a-dinge.md` | A → B, C, D, E, Integrator | umgesetzt: Ablageziele landen mit `{ plain: true }`, Getragene vor dem Halter treffen, Tragehöhe dx 6 / dy −h/4, Vertragstest 6 (Hand-Dinge), Nachträge zu §4.20. **Offen (später):** Fuzzer zieht Dinge mit Tag `ding` gezielt auf Figuren |
| `spur-a-zustaende.md` | A → B, C, D, E, Integrator | umgesetzt: Testzeilen, `S._viewLoc`, „hängt fest“ in Spielzeit, Reise-Gehen vom Kind in echter Zeit, Radio-Übergang entfernt, Vertragstest 10, Nachträge zu §4.3/§4.10/§4.12/§4.13/§4.21. **Offen (Welle 1, `gefuehle`/`uhr`):** Zustands-Symbol oben links ohne `mood` |
| `spur-E-stubtabelle.md` | E → Integrator | umgesetzt (12 Zeilen) |
| `spur-E-sim-naht.md` | E → A | umgesetzt: Tiere nur über `PS.Pets`, `S.cat` entfällt, `PS.Pets.update(S, dt, realDt)`, `newGame` legt die Katze an, `initChar`, `cancel`, Tragen |
| `spur-E-spielstand.md` | E → B | umgesetzt (Spielstand v2; Stresslauf mit Spielstand hin und zurück) |
| `spur-E-koerbchen.md` | E → Integrator | umgesetzt: `catbed` und Platzierung `katzenkorb` im Pack `katze` (Bilder pixelgleich) |
| `spur-E-debug-ui.md` | E → C | umgesetzt: Grenzen je Ort aus `PS.Pets.list`, Getragene nicht „fest“, Fuzz mit allen Tieren, `Cmd.tapPet`, „Ablage voll“ im Elternmenü, „wie draußen“ über `PS.Cal.seasonOffsetFor`. Pause-Anzeige: Pack `uhr` (Welle 1) |
| `spur-E-orte.md` | E → D | umgesetzt: `entry` von zuhause vor der Haustür, Wege je Ort, Gruppen |
| `spur-d-orte-grenze.md` | D → Integrator | entschieden: so lassen. 16 Orte aus Packs, dazu der Kern-Ort `zuhause` (02 §4.19) |
| `spur-d-sim-und-zeichnen.md` | D → A | umgesetzt (A2–A5) |
| `spur-d-bedienung.md` | D → C | umgesetzt (Spur C); Rauch jetzt immer in `backdropDyn` |
| `spur-d-spielstand.md` | D → B | umgesetzt (Spur B): `loc`, Lage je Ort, `travel` nie gespeichert, `view.loc` |
| `spur-d-tiere-und-leben.md` | D → E | umgesetzt: Tier-Tick ruft `PS.Loc.tickTravel`, `PS.Life.holderOf`, Ablage über `entry`, Grenzen über `PS.Loc.count` |
| `spur-C-einstellungen.md` | C → B | umgesetzt: `PS.Settings` vor `activate` lesbar, Ton-Schalter ergänzt statt zu ersetzen; abgeschaltete Packs nur noch über `PS.Settings.disabled/setEnabled` |
| `spur-C-hintergrund.md` | C → D | umgesetzt: Rauch in `backdropDyn` (Hintergrund-Cache greift, ≈ 700 statt ≈ 2.100 fillRect je Bild), `focusX`, `PS.Theme.version()` |
| `spur-C-r-ende.md` | C → Integrator | umgesetzt: Kernbudget, Vertragstest 6 (Hooks, Partikel), `Cmd.tapPet` |
| `spur-C-zeichnen-und-ton.md` | C → A | umgesetzt: `sprite` über `PS.Render.sprite`, Zeichnen je Ort, `PS.Sim.loop`, Kern-Einstellungen in `kern`, Partikel mit Ort |
| `spur-B-einstellungen-und-start.md` | B → C | umgesetzt: Start ohne abgeschaltete Packs, Elternmenü über `PS.Settings`, gespeicherte Ansicht nach dem Laden |
| `spur-B-figuren-wiederherstellen.md` | B → E | umgesetzt: `PS.Pets.blank`, Ablage über `PS.Save.charRecord/restoreChar`. **Offen (später):** `PS.Life.blank` (der Behelf in `50-save.js` kopiert eine frische Figur und reicht heute) |
| `spur-B-laden-und-neues-spiel.md` | B → A | umgesetzt: `newState({ load })`, `makeObject`, `placePack`, `resetOnLoad`; `LEGACY_RESET` entfernt |
| `spur-B-moebel-platz.md` | B → D | umgesetzt: `L.placeX`; Behelf über `PS.W.placeX` entfernt |
| `spur-B-r-ende.md` | B → Integrator | umgesetzt: Vertragstest 4, Übergänge entfernt, `api` im Spielstand, Fixture `save-core-v2.json` |

Bewusst offen geblieben (Kernpflege): `PS.W` bleibt als Alias auf die Maße von `zuhause` (nur Kern und `grundhaus`,
Vertragstest 7 verbietet es in anderen Packs).

## Stand nach den Wellen 1–5 (Tag `spielbar-3`, 19.12.2026)

Die Wünsche der Packs aus Stufe 1 stehen gesammelt in `packs-stufe1.md` (Kernpflege `core/pflege`, Kern-Rest
`core/rest`). Einzeldateien der Packs:

| Datei | Stand |
|---|---|
| `strand-heimweg.md`, `spielplatz-heimweg.md`, `jahrmarkt-heimweg.md`, `stadt-heimweg.md`, `baustelle-heimweg.md` | erledigt: `kern:heimweg` mit `PS.Life.homeOf`, Familie geht gemeinsam heim; Behelfe der Packs in der Fix-Runde entfernt |
| `schwimmbad-kern-befunde.md` | erledigt (Geometrie fremder Orte beim Zeichnen, Heimweg, `type.hit`) |
| `baumhaus-kern-hinweise.md` | erledigt (`resize` ohne DOM, `Cmd.tapObj` mit Ortsgeometrie, `type.hit`) |
| `garten-use-tick-und-tippunkt.md` | erledigt (Kernpflege) |
| `wetter-laub.md` | **offen (später):** Baum und Busch des Grundhauses zeichnen noch mit festen Farben; wetter malt Herbstlaub über einen Render-Hook |
| `spur-B-figuren-wiederherstellen.md` (Rest) | **offen (später):** `PS.Life.blank`; der Behelf in `50-save.js` legt neue Figuren seit `spielbar-3` mit leerem `look` an |

Vom Integrator zu `spielbar-3` im Kern behoben (mit Tests): Getragene zählen für die Grenze je Ort dort, wo ihr Träger
zählt; wer zu einem Auto läuft oder darin sitzt, das ohne ihn losfährt (`moveVia`), verliert den Platz; Wand- und
Deckendinge werden beim Laden nicht ins Zimmer geschoben; neue Figuren übernehmen beim Laden kein Aussehen der Vorlage.
