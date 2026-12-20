# 09 – Landkarte statt Ortsleiste

Stand 19.12.2026. Rückmeldung der Eltern (mit Bildausschnitt der Ortsleiste: blaues Haus, gelb, darunter vier
bunte Punkte): „Das hat das Kind gar nicht verstanden. Das ist schon gut, dass das da ist, aber nicht auf der
linken Seite, vielleicht unter was extra.“

Gemeint ist die Ortsleiste links (60-ui.js, 62-ui-zeichnen.js: locButton, dotsOf, mapTile; Entscheidung 3): ein
Knopf je Ortsgruppe, der aktuelle gelb, darunter bis zu 4 Hemdfarben-Punkte für die Figuren dort, als letzter Knopf
die Landkarte. Die Funktion bleibt, die Leiste verschwindet.

## 1 Neu
- **Keine Ortsleiste links** (Standard). Die Ansicht gewinnt die 26 px zurück (Kamera, fitW, Zimmergrenzen, Ankunft
  am linken Rand prüfen: nichts darf unter einem Knopf liegen).
- **Ein Knopf „Landkarte“** in der Knopfreihe unten links (neben Möbelkiste, Familienbuch, Häuser; Reihenfolge so,
  dass er gut zu finden ist), großes Bild: aufgefaltete Karte mit roter Stecknadel und einem kleinen Haus (HD-Stil,
  Generator src/core-art/art-src/ui.mjs oder symbole.mjs). Tippen öffnet die vorhandene Landkarten-Bildtafel (alle
  Ortsgruppen als große Bilder). Zuhause ist immer die erste Kachel (mit der Hausfarbe des Spiels).
- **Wer ist wo:** In den Kacheln der Landkarte statt Hemdfarben-Punkten kleine Köpfe der Familienfiguren, die dort
  sind (bis 4, bei mehr ein „+“-Bild mit Perlen wie in der Spielzeugkiste), Haustiere als kleines Pfötchen. Der Ort,
  der gerade zu sehen ist, ist gelb umrandet.
- **Unterwegs:** Ist ein anderer Ort als das Zuhause zu sehen, zeigt der Landkarten-Knopf zusätzlich ein kleines
  Haus-Abzeichen; **lang drücken entfällt** (kein verstecktes Verhalten). Nach Hause = Landkarte → Zuhause.
- **Figur hinschicken:** Eine Figur auf den Landkarten-Knopf ziehen öffnet die Landkarte im Schick-Modus
  (vorhandenes opts.send): Kachel antippen → die Figur geht dorthin. Gleiches für Haustiere, falls die Leiste das
  bisher konnte.
- **Eltern:** Einstellung „Ortsleiste links zeigen“ (Standard aus) im Abschnitt Einstellungen; an = altes Verhalten
  ohne die Punkte, mit kleinen Köpfen statt Punkten.
- Alles, was die Leiste bisher konnte (Reisen, Gruppen, zuletzt besuchte, Wackeln bei vollem Ort, Kamera je Ort),
  geht weiter über die Landkarte. Gründen (plan/06) und Startbildschirm zeigen den Knopf nicht.

## 2 Besitz
Eine Spur O: src/core/60-ui.js, 62-ui-zeichnen.js, src/core-art/art-src/* (+ art), 61-eltern.js (nur die
Einstellung), src/boot/main.js (nur falls resize die Leistenbreite rechnet), Tests test/core/ui*.test.js und alle
Tests, die die Ortsleiste voraussetzen (anpassen, nicht löschen: über die Landkarte prüfen), tools/smoke (falls der
Smoke-Lauf die Leiste antippt).

## 3 Abnahme
Tests grün (Tempo unter Last ausgenommen), Budgets ok, Smoke stumm, Dauertest 3 h (Reisen über die Landkarte),
sichtbare stumme QA mit Blick einer Fünfjährigen: findet sie die Landkarte, versteht sie „wer ist wo“, kommt sie
nach Hause, kann sie Mama in den Zoo schicken; 1280×800 und 844×390.
Zug (b/zug, zug-11): Mama am Bahnhof in den Zug setzen, auf der Zieltafel den Zoo antippen: sie kommt im Zoo an und ist
im Bild.
