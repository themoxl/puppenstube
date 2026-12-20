# Puppenstube – Gesamtplan

Stand 18.12.2026. Dieses Dokument ist verbindlich. Bei Widersprüchen gilt: **00 (dieses) > Elternentscheidungen > 02 Architektur > 01 Inhalte > 03 Stil**.

| Dokument | Inhalt |
|---|---|
| `01-inhalte.md` | 36 Packs mit Spielmomenten, Objekten, Verhalten, Tönen, Abhängigkeiten; Abgleich mit allen Sims-4-Themen (Kap. 6) |
| `02-architektur.md` | Kern + Pack-API, Kern-Umbau R0–Rn, Dateilayout, Besitzregeln, Tests und Tore |
| `03-stil-und-kinder.md` | Pixel-Stil, Figuren, Animation, Ton, Bedienung für Fünfjährige, Inhaltsregeln, Definition of Done |

## Ziel

Aus dem Puppenhaus (v0.1) wird ein Lebenssimulations-Spiel im Umfang „wie Sims und mehr“, gemacht für eine Fünfjährige am Tablet:

- Familie, Lebensphasen, Schwangerschaft und Baby
- Haustiere, Wetter, Jahreszeiten, Feste
- Uhr, Zeittempo, Geld und Einkaufen
- Gefühle, Eigenschaften, Fähigkeiten, Miteinander-Rad
- Einrichten und Hausausbau, Einziehen, Besuch, Nachbarhaus
- Stadt mit Laden, Bäckerei, Praxis und Feuerwache
- Arbeit, Kita und Schule, Auto und Garage
- weitere Orte wie Spielplatz, Strand und Ponyhof

Technisch bleibt es **eine HTML-Datei ohne Server**. Der Spielstand liegt auf dem Gerät.

## Elternentscheidungen (18.12.2026)

| Thema | Entscheidung |
|---|---|
| Umfang | alles und mehr: alle 36 Packs in Wellen |
| Aufbau | modular: Kern + ein Pack je Thema, austauschbar und erweiterbar |
| Geld | ja, sanft: nie negativ, keine Rechnungen oder Schulden, Grundbedarf gratis, Wunschzettel statt „zu teuer“, Schalter „Geld aus“ |
| Uhr | sichtbar, analoge Pixeluhr ohne Ziffern; Tempo Pause/normal/schnell |
| Gefühle, Eigenschaften, Fähigkeiten | ja, wie bei Sims; „sauer/grummelig“ mild und kurz |
| Älterwerden | **aus**, im Elternmenü einschaltbar. Ein neugeborenes Baby wächst trotzdem zum Kleinkind. |
| Arbeit und Kita | **an jedem Werktag (5 von 7 Spieltagen)**, Wochenende zu Hause, abschaltbar |
| Jahreszeiten | **alle 8 Spieltage**, umstellbar auf „wie draußen“ |
| Realismus | **etwas realistischer**: leichte Erkältung (Schniefnase, Tee + Bett, ohne Fieber und Spritzen); Feuerwehr löscht ein kleines Lagerfeuer, leises kurzes Martinshorn; Schule ohne Lesen und Noten |
| Weiterhin nie | Tod, Gruseliges, Romantik über Umarmung und Händchenhalten hinaus, Werbung, echte Käufe |
| Tests | automatische Browser-Tests immer mit `?stumm`. Test-Agenten laufen sichtbar, damit die Eltern zusehen können. |

## Ablauf

| Phase | Was | Agenten | Ergebnis |
|---|---|---|---|
| P (fertig) | Planung, Test der v0.1, Fehlerbehebung | 4 | 01–03, v0.1 mit 18 Tests |
| W0-Fundament | Kern-Umbau, kleiner Teil nacheinander (Sicherung, Prüfstand, Dateiaufteilung, Registry mit allen API-Einstiegen) nach 02 §5 | 1 | Grundlage für die Spuren |
| W0-Spuren | 3–5 parallele Spuren mit getrennten Dateien (Haus/Figuren/Autonomie, Spielstand, Ton/Bedienung, Orte/Zeit/Leben, Leistung) inklusive Kern-Wünschen KW1–KW11 | 3–5 gleichzeitig | Zweige `core/<spur>` |
| W0-Abschluss | Zusammenführen, Vertragstests, Vorlage-Pack, Besitzprüfung, sichtbarer Test | 1 Integrator + 1 Prüfer | Tag `core-v2`: Spiel sieht aus und verhält sich wie v0.1, aber Haus und Katze sind Packs |
| W1 | 1a (7 System-Packs) und 1b (7 Inhalts-Packs) gleichzeitig, je Pack ein Worktree | 14 gleichzeitig | 14 Zweige `pack/<id>` |
| W1-Integration | Merge in Abhängigkeitsreihenfolge, Abstimmung `99-abstimmung`, Kernpflege | 1 Integrator + 1 sichtbarer Test | Tag `welle-1`, spielbarer Bau |
| W2+3 | 22 Packs in **einem** Durchgang (Welle 2 und 3 zusammengelegt). Höchstens 16 gleichzeitig, der Rest rückt nach. Welle-3-Packs dürfen fest nur von Welle 1 abhängen, Welle-2-Packs nur optional über `PS.Packs.api`. | bis 16 gleichzeitig | Tag `welle-2` nach Integration + Test |
| Abschluss | Tablet-Bau, Aufs-Tablet-Bringen, README | 1–2 | fertige Fassung |

Insgesamt etwa 45 Agenten-Läufe, davon die meisten parallel (Obergrenze 16 gleichzeitig je Workflow). Nach jeder Welle gibt es einen **spielbaren Bau** (`dist/puppenstube.html`). Die Eltern können ihn am PC ausprobieren, während schon die nächste Welle läuft.

## Regeln für jeden Pack-Agenten (Kurzfassung)

1. Er fasst nur seine eigenen Dateien an (02 §6): `src/packs/NN-<id>.js` bzw. `src/packs/NN-<id>/**`, `test/packs/<id>.test.js`, `test/fixtures/<id>-*.json`, `plan/core-requests/<id>-*.md`.
2. Er benutzt nur die Pack-API (02 §4). Fehlt etwas, schreibt er einen Kern-Wunsch, baut einen Behelf mit Feature-Abfrage und arbeitet weiter.
3. Er hält sich an Stil und Inhalt aus 03 und an die Elternentscheidungen oben. Grundlage ist der Pack-Block in 01.
4. Bevor er „fertig“ meldet, müssen diese Tore grün sein (02 §8):
   - `npm test`
   - `python tools/build.py --only <id>`
   - `python tools/smoke/smoke.py --only <id>` (stumm)
   - `tools/check_ownership.py`
   - Definition of Done aus 03
5. Er committet auf seinem Zweig, mit deutscher Commit-Nachricht.

## Offene Punkte (entscheidet der Integrator, nicht die Eltern)

- Kern-Wünsche KW1–KW11: werden in W0 umgesetzt (02 §5).
- Knopf-Budget und Bildschirm-Aufteilung: nach 01 §2.3.
- Aufs Tablet: iPad oder Android ist noch offen. Erst zum Abschluss nötig.
