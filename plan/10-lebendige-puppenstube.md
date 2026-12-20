# 10 – Lebendige Puppenstube (Ausbau nach hd-5)

Ziel: Das freie, druckfreie Puppenhaus bleibt erhalten. Der Ausbau verbindet vorhandene Möglichkeiten,
schützt Erlebnisse und erleichtert das selbstständige Spielen am Tablet. Die folgenden Erweiterungen
sind als Weiterentwicklung der Bedienrichtlinien in 03 gedacht (nicht als neue Pflichtmechanik).

## Sicherheit und Schutz persönlicher Spielstände

- Live-Zustand vor Kopie und Export sichern; auch bei vollem Gerätespeicher eine Rettungsdatei anbieten.
- Fehlgeschlagene Speicherung nicht als Erfolg quittieren. Spielwechsel nur nach einer erfolgreichen Sicherung.
- Unterstützte Speicherformate prüfen, parallele Anlage innerhalb einer Sitzung serialisieren.
- Originale Kinderzeichnungen, genutzte Rahmen und gewählte Fotofavoriten nie automatisch verdrängen.
- Bilderbuch, bewusste Archivpflege für Eltern und schonendes Aufräumen.

## Bedienung

- Familienporträts im Familien-Kompass, Figuren finden und gemeinsame Reisen auswählen.
- Optionale zweifache Nahansicht mit Schwenken in beiden Richtungen; HUD und Bildtafeln bleiben unskaliert. Ein-Schritt-Rückgängig nur für reine Objektpositionen, ohne Zeitrückspulung.
- Echte Seite-vor/zurück-Ziele neben der Wischgeste; Trefferflächen entsprechen der sichtbaren Darstellung.
- Fehlerfälle bei Ortswechsel, Hochformat, abgebrochenem Ziehen und überlappenden Figuren korrigieren.
- Einmalige, überspringbare Bild-Einführung. Kein Lesezwang.
- Strukturierte Eltern-Einstellungen, Spielweisen, einfacher Möbel-Schutz und Katalog-Hilfen.
- Getrennte Lautstärken für Musik, Umgebung und Aktionen. Sichtbare und semantische Bedienhilfe auf Wunsch;
  die native Tastatur- und Lesehilfe ersetzt nicht Bildeditor und Ziehgesten.

## Spieltiefe

- Regiemodus: Die Kalenderuhr bleibt stehen, die eigene Familie wird von autonomen Terminen und
  Bedürfnissen entlastet. Manuelle Handlungen und Animationen dauern normal. Der Modus ist optional.
- Sichtbare Familienwünsche und freiwillige Bild-Spielideen; keine Fristen, Ranglisten oder Pflichtaufträge.
  Zwei frei abbrechbare Abfolgen echter Spielaktionen (Picknickausflug und Pfannkuchenessen) werden im Spielstand gespeichert.
- Wiederkehrende Kita- und Besuchsfreunde, gezielte Einladungen und persönliche Post.
- Traum- und Zugreise-Szenen reagieren auf ihre Motive; direkte kleine Naturentdeckungen.
- Persönliche Erinnerungen im Album, klarere Figurenauswahl und bessere Nacht-Lesbarkeit.

## Neue Ausflugsziele (Pack freizeitorte)

Die Landkarte erhält acht weitere eigenständige Orte: Campingplatz, Tierheim, Ferienhotel, Atelier,
Wochenmarkt, Werkstatt, Kino und Flughafen. Jeder Ort ist direkt erreichbar, hat einen Heimweg,
mehrere reaktive Dinge und eigene Tätigkeiten. Der Flughafen führt zu wählbaren Ferienzielen,
das Tierheim bietet vor der Adoption Pflege und Auswahl, das Atelier nutzt die echte Maloberfläche
und zeigt persönliche Originale, sofern Basteln aktiv ist. Optionale Abhängigkeiten sind weich;
der Pack kann als Ganzes abgeschaltet werden.

## Technische Grenzen

- Ortsgrenze 32 statt 24 (acht weitere Orte; Figuren-, Tier- und Objektgrenzen bleiben).
- Kern-Quelltext 860 KB statt 780 KB: zusätzliche Save-, UI-, Zugänglichkeits- und Kamera-Funktionen.
  Gesamtdatei 8 MB (Warnung bei 7 MB), Bild- und Leistungsbudgets bleiben bestehen.
- Ein HTML-Bau sowie Web-App-Bau; keine Netzwerkabhängigkeit im Spiel.
- Tests für jede neue Funktion und Grenzfälle, Vertragsprüfungen, erneute Abnahme in Browser und
  auf dem tatsächlichen Android- oder iPad-Zielgerät. Testergebnisse werden im README dokumentiert.

## Zusammenführung mit hd-6 (hd-7, 20.12.2026)

Dieser Plan entstand parallel zu hd-6 (plan/08 Mädchen/Junge, plan/09 Landkarte) und hieß dort plan/08. In hd-7 gilt
(Entscheidungen des Integrators nach Vorgabe der Eltern, Einzelheiten im README „Stand“):

- **Möbel-Schutz:** Das Möbel-Schloss aus hd-6 ist der eine Schutz. Der Eltern-Eintrag „Möbel-Schloss zu“ (Kern)
  liest und setzt denselben Zustand je Spiel (`S.ext.kern.moebelFrei`); `einrichten.moebelSperre` entfällt. Ein
  Schritt zurück bietet nur an, was das Schloss gerade ziehen ließe.
- **Lautstärke:** `kern.tonMusik` ist die eine Musik-Lautstärke (Vorgabe 50 %, Leise/Mittel/Laut = 50/75/100 %), auch für
  die Balken des Musik-Knopfs; `musik-ruhig` spielt fest auf dem Musik-Weg (keine doppelte Abschwächung), seine
  frühere Einstellung `laut` wird einmal übernommen.
- **Familien-Kompass:** kein eigener Knopf, sondern Reiter der Landkarte (Familie, Zusammen reisen, Ideen,
  Geschichten); die Landkarte bleibt die eine Stelle für „wer ist wo“, links kommt nichts zurück.
- **Pack:** `72-freizeitorte` (71 bleibt `schnupfen`); die acht Orte sind Kacheln der Landkarte und Ziele des Zuges.
- **Regie und Aufsicht:** In der Regie ruht für Kleine der Familie die Aufsicht von wachsen (kein Abholen, keine
  Haustür, kein Absetzen); Befehle des Kindes gelten. Danach beginnen ihre Uhren neu.
- **Grenzen:** Kern 900 KB (statt 860), Orte 32, Bildspeicher Phase 1 wie bisher unter 40 MB.
