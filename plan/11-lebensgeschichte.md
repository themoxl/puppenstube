# Meine Lebensgeschichte – gemeinsame Architektur

## Ziel

Eine Puppenstube mit zwei Spielweisen in derselben Spielwelt, nicht zwei getrennte Spiele. Alte Spielstände bleiben Puppenstube. Der Familienalltag, die Regie und das freie Spielen funktionieren weiterhin; die Lebensgeschichte ergänzt freiwillige, persistente Entscheidungen. Keine neue Engine, keine Netzwerkverbindung und keine Strafen für nicht erledigte Lebensziele.

## Gemeinsame Schnittstellen

- `PS.Haushalt.modus(S)` / `setModus(S, modus)` sind die einzige Quelle für die Spielweise. `S.ext.kern` speichert sie je Spielstand, nicht als globale Einstellung. `spielweiseChanged` informiert die Packs.
- `PS.Haushalt.person`, `alle` und `bewohner` beziehen auch zeitweise abwesende Figuren ein. Wohnort, Aufsichtsgemeinschaft (`PS.Life.family`) und Abstammung sind getrennt. IDs bleiben beim Umzug erhalten.
- `eltern`, `vorfahren`, `verwandt`, `elternSetzen` schützen eindeutige Familienbande; Änderungen melden `familienbandeChanged`. `verschieben` nutzt die vorhandene Reise- und Wohnortverwaltung und schützt minderjährige Haushaltsmitglieder.
- `lebensabschnitt` ist das gemeinsame Ereignis für erinnerungswürdige Entscheidungen mit `{ S, c, art, other }`. Neue Packs registrieren nur ihre eigenen Daten und verwenden fremde APIs über `PS.Packs.api` optional. Keine gegenseitigen direkten Importe.
- `PS.Packs.run` nutzt vorab zusammengestellte Hook-Listen; Reihenfolge und Fehlerisolierung bleiben bestehen. Keine zusätzliche permanente Simulation für ausgeschaltete Lebensgeschichte-Funktionen.
- `wohnraum.bett(S,c)` und `wohnraum.reserviert(S,c,o)` sind optionale Schlafplatz-Hooks der Autonomie. Eingelagerte Objekt-IDs bleiben reserviert, auch wenn das Pack deaktiviert ist.

## Verantwortungsbereiche und Integration

| Bereich | Datei / Pack | Aufgabe |
|---|---|---|
| Modus und Start | Kern, familien-editor | Bildkarten je Spielstand, Rollen explizit festlegen, Elternwechsel |
| Kontakte | beziehungen | Bekannte, Freundschaft, erwachsene Beziehungen, Dates und Haushalte |
| Wohnen | ausbau, wohnraum | Zimmer, Bettzuweisung und Möbel-Lager |
| Bildung | bildung | Lernen an vorhandenen Orten, Abschlüsse und Qualifikationen |
| Beruf | berufsleben | Berufserfahrung und kleine selbständige Tätigkeiten |
| Nachbarschaft | nachbarsleben | Stabile Kontakte, Familie, Lebensereignisse und Erinnerung |
| Hobbys | hobbygeschichte | Meilensteine aus abgeschlossenen Freizeitaktivitäten an bestehenden Orten |

## Abnahme

1. Neues und bestehendes Spiel in beiden Spielweisen starten, speichern, wechseln und erneut laden. Keine ungewollte automatische Partnerzuweisung in der Lebensgeschichte.
2. Beziehungsentscheidungen nur für Erwachsene und ohne Verwandtschaft; keine ungewollte Partnerschaft. Umzug mit erhaltenen IDs, Beziehungen, Gegenständen und Aufsicht.
3. Echte Interaktionen in bestehenden Orten und optionale Pack-Aufrufe; fehlende oder abgeschaltete Packs dürfen weder Spielstände noch die Grundsimulation beschädigen.
4. Lebensereignisse, Wohnraum, Qualifikationen und Berufe über Speichern/Laden prüfen; Registry-, Größen- und Regressionstests ausführen.
5. Ein offline lauffähiger Build aus denselben Quellen. Bekannte Grenzen und noch nicht getestete Geräte oder Funktionen offen dokumentieren.

## Grenzen der ersten Fassung

- Die Lebensgeschichte baut bestehende Orte und Interaktionen aus; kein eigener Uni-Campus, keine zweite Stadtkarte und kein frei zeichnendes Bauprogramm. Die zwei vorhandenen Anbauplätze erhalten wählbare Zimmerfunktionen. Der kleine Betrieb verwendet echte Arbeitsplätze, Produkte, Kunden und Guthaben, nicht einen separaten Wirtschaftssimulator.
- Romantik nur zwischen erwachsenen Figuren, freiwillige Entscheidungen, kein Online-Konto. Die bisherigen Sicherheitsvorgaben (Aufsicht, keine negativen Schulnoten, keine Verschuldung) bleiben bestehen. Die Speicherung und Aktivierung der Erweiterungen sind unabhängig vom Spielmodus.
- Für den neuen Haushaltsspeichervertrag und die notwendigen Kernmenüs wurde das Quelltextbudget von 900 auf 910 KiB und das des Familieneditors von 92 auf 100 KiB angehoben. Die Grenzen für die Gesamtdatei, Grafik, Bildspeicher und Figurenanzahl bleiben unverändert. Kein unnötiges Entfernen der weiterhin benötigten Fallback-Zeichenfunktionen.

## Prüfergebnisse der lokalen Fassung

- 101/101 fokussierte Funktions- und Modustests; nach der letzten Nachbarschaftsänderung 22/22 Kontakt-, Wohnraum- und Integrationsprüfungen. 135/135 gezielte Kernregressionen und 3/3 Manifest-/Registry-/Budgetprüfungen; die Testmengen überschneiden sich.
- Freier Advanced-Lauf mit 68 aktiven Packs, 900 s Simulation, Zustandsprüfung und Save-Roundtrip ohne Packfehler. Zwei packübergreifende Tests verbinden Bildung, Arbeit, Erinnerungen, Quartierkontakte, Möbelablage und Spielstand.
- Beim Test entdecktes Rückholproblem für Möbel in gemischten Orten (Haus/Garten) behoben; Innen-/Außenpositionen und ursprüngliche Objekt-ID werden nachgetestet.
- Lokale Einzeldateien `dist/puppenstube-hd-8.html` und `dist/puppenstube.html`: rund 5,7 MiB, Kern 902,8 KiB, Familieneditor 96,4 KiB, Bildspeicher Phase 1 38,3 MiB bei unverändertem 40-MiB-Limit, alle Bildseiten 91,9 MiB bei 96-MiB-Limit. `build.py --budget` erfolgreich.
- Die vollständige Gesamtsuite wurde gestartet, war bei Fertigstellung der gezielten Prüfungen aber noch nicht abgeschlossen. Ein neuer tatsächlicher Tablet-/Browser-Gerätetest ist nicht erfolgt. Keine Veröffentlichung oder Änderung an bestehenden Spielständen auf dem Gerät.
