# Landkarte und Reisen: einfacher und sicherer bedienen

**Stand: umgesetzt, 20.12.2026.** Dieser Plan beschreibt den implementierten Ablauf; die Prüfung erfolgt
gemeinsam mit dem Spielstand. Eine Online-Veröffentlichung wird hier nicht bestätigt.

## Für kleine Kinder und ältere Spieler

- Figur durch Tippen auswählen, Landkarten-Knopf unten links öffnen, einfach auf das gewünschte Ortsbild tippen.
- Bei ausgewählter Figur nicht stillschweigend entweder reisen oder nur die Kamera umstellen. Stattdessen eine
  eindeutige Bildauswahl mit **HIERHIN**, **GEMEINSAM**, **ANSCHAUEN** und **ABWÄHLEN** anbieten. Anschauliche
  Figuren- und Ortsbilder machen den Unterschied auch ohne Lesen verständlich. Ortsnamen sind eine Lesehilfe,
  kein zusätzlicher Pflichtschritt.
- Ohne ausgewählte Figur wie bisher nur hinschauen. Der bekannte Weg durch Ziehen einer Figur oder eines Tiers auf
  die Landkarte bleibt bestehen; dort ist die Reiseabsicht bereits ausdrücklich erkennbar.
- Bei **GEMEINSAM** Mitreisende auswählen (Porträts antippen oder abwählen) und bewusst mit **LOS** bestätigen. Anfangs ist
  nur die ausdrücklich ausgewählte Figur aktiv; Begleiter müssen bewusst hinzugewählt werden. Kinder in
  der Gruppe folgen denselben vorhandenen Aufsichts- und Reisegrenzen wie bei bisherigen Gruppenreisen.
  Der ältere separate Kartenreiter Zusammen reisen bleibt verfügbar; in ihm sind Figuren am angezeigten Ort
  zunächst vorausgewählt und können vor der gemeinsamen Reise einzeln abgewählt werden.
- Nach einer erfolgreich begonnenen Reise endet die Auswahl. Eine andere Person kann danach neu gewählt werden,
  ohne dass die vorige noch einmal losgeschickt wird. Auch **ANSCHAUEN** löst die Auswahl. Ein erneuter Tipp auf
  die ausgewählte Figur, das Kreuz neben dem Porträt (bei mehreren Orten) oder **ABWÄHLEN** löst sie manuell.
- Abwählen ist keine Reisestornierung und deaktiviert die Figur nicht: Sie lebt und spielt weiter, ein bereits
  gestarteter Weg läuft bis zur Ankunft. Die Kamera kann eine geschickt reisende Figur zum Ziel begleiten.
- Ein Hinweis zeigt die gerade verfolgte reisende Figur mit ihrem Ziel und ihre Ankunft (ohne Wörter: Kopf → Ortsbild,
  bei der Ankunft Kopf, Ortsbild und Haken). Koffersymbole an den
  Porträts im Familien-Reiter zeigen weitere Reisende. Das Antippen eines Porträts wählt diese Figur aus und
  schaut zu ihr. Die eigenen Familienmitglieder können per letzter Kachel
  **HEIMHOLEN** nach Hause geholt werden. Der Heimruf benutzt echte Reisen zum jeweiligen persönlichen Zuhause,
  nicht Teleportation; wirklich abwesende Figuren werden nicht zwangsweise zurückgeholt. Die Ankunft-Ansicht wird
  nicht erzwungen, wenn man inzwischen bewusst woanders weiterspielt.
- Falls nicht gereist werden kann, bleibt der Aufenthaltsort erhalten und das Spiel zeigt verständliches Feedback.
  Aufsicht, Ortssperren, Platzgrenzen, nicht erreichbare Orte und bereits Reisende werden nicht heimlich umgangen.

## Wörter nur für Erwachsene (Nacharbeit hd-10)

Verbindliche Kinderregel (plan/03 §5): Das Kind muss nie lesen. Kachelnamen (HIERHIN, GEMEINSAM, ANSCHAUEN, ABWÄHLEN,
LOS, HEIMHOLEN), Ortsnamen auf den Karten-Kacheln, die Titel („<Name>: Wohin?“, Zielort) und die Hinweissätze zeichnet
`PS.Art.reiseText` (62-ui-zeichnen.js) nur mit der Eltern-Einstellung `kern.beschriftung` „Beschriftungen für
Erwachsene“ (Standard aus). Ohne sie trägt jede Kachel nur ihr Symbol (mittig), Titel und Hinweis sind Bildzeilen
(`PS.Art.bildZeile`: Köpfe, Ortsbilder, Symbole). Der Prüfstand nimmt 62-ui-zeichnen.js nur für `fillText` aus;
`test/core/reise-bedienung.test.js` prüft mit einem Spion am Zeichenkontext, dass ohne die Einstellung kein `fillText`
fällt.

## Bestehendes Tutorial

Die kurze Bild-Einführung in `src/core/60-ui.js` läuft in drei frei überspringbaren visuellen Schritten. Sie zeigt
das Auswählen durch Tippen, das Öffnen der Landkarte und das Antippen des Zielhauses mit Reiseentscheidung.
Das Tutorial löst weiterhin keine echten Spielaktionen aus und ist nicht Voraussetzung zum Reisen. Die alte
Ziehgeste bleibt zusätzlich in der Anleitung erklärt.

## Abnahme vor Auslieferung

Auf beiden Spielweisen und mit älteren Spielständen prüfen: ausgewählte sichtbare Figur, Zielwahl, Einzel- und
Gruppenreise, Hinschauen ohne Bewegung, sichtbarer Reiseablauf, Ankunft/Kamera, gezielte Abwahl und keine
versehentliche Folgereise, Heimholen, verhinderte Reisen ohne Zustandsverlust, alte Ziehgeste, kleine und große
Bildschirme, Ressourcenbudgets. Keine Aussage über einen erfolgreichen Online-Upload, solange die Veröffentlichung
nicht tatsächlich erfolgt ist.
