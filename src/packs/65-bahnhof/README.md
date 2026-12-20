# Bahnhof und Zugfahrt

Am Bahnhof wechseln sich Einfahrt, Halt und Abfahrt ab. Ein Zug kommt etwa alle 45 Spielsekunden und hält etwa 22 Sekunden. Signal und Schaffner rufen ihn auch früher. Während der Zielwahl wartet er.

## Am Bahnsteig

| Gegenstand | Antippen | Mit einer Figur |
|---|---|---|
| Zug | Hupen, winken oder den Zug rufen | Ziel wählen und einsteigen |
| Automat | Eine Fahrkarte springt heraus | Fahrkarte holen |
| Schaffner | Pfeifen und Kelle heben | Plaudern und Kelle bekommen |
| Anzeiger | Zieltafel öffnen oder Ziel wechseln | Reiseziel festlegen |
| Gepäckwagen | Koffer hüpfen | Mitfahren |
| Bank | Wackeln | Ausruhen |
| Uhr, Laterne, Signal | Gong, Licht oder Zugruf | |
| Ausgang | Tür bewegt sich | Heimgehen |

Die Fahrkarte kostet standardmäßig eine Münze. Fehlt das Geld, wird sie verschenkt. Der Schaffner knipst sie beim Einsteigen. Auch ohne Karte darf die Familie kostenlos mitfahren. Wer die Kelle hält, trägt die Schaffnermütze und kann den Zug abpfeifen.

Die Zieltafel zeigt die Hauptorte aus `PS.Loc.list` außer dem Bahnhof. Zu Hause steht an erster Stelle. Das gewählte Ziel gilt für den ganzen Zug bei Abfahrt. Bis dahin warten Personen und Tiere am Bahnsteig. Nach einer selbst gewählten Fahrt ist die Rückfahrt nach Hause voreingestellt. Für selbstständige Ausflüge gelten die Aufsicht und `PS.Loc.excursionOk`.

## Unterwegs

Die Reiseuhr beginnt mit der Abfahrt. In der Außenansicht reagieren Zug, Kuh, Fluss und Tunnel auf Berührung. Tippe auf einen der beiden Wagen oder die Lupe. Jeder Wagen hat acht Sitzplätze. Tippe erst auf einen Fahrgast und dann auf einen freien Sitz. Die Figur geht durch den Gang dorthin. Der große Pfeil am Fenster führt den ausgewählten Gast in den anderen Wagen. Über die Lupe kannst du wieder nach draußen schauen, den ersten Wagen antippen und weitere Fahrgäste nachholen.

Die Sitzordnung gilt für die aktuelle Fahrt. Die Ansicht arbeitet mit Kopien der Figuren. Die eigentliche Reise läuft über `Cmd.travel` oder `travelGroup`. Der Modus `bahnhof:reise` verwendet echte Sekunden und läuft auch bei pausierter Spielzeit. Mit dem Zurück-Pfeil lässt er sich beenden. Am Ziel folgt die Kamera der ersten angekommenen Figur.

## Aufbau

- `00-pack.js` verwaltet Fahrplan, Einsteigen, Aktionen, Töne, Symbole und Spielstand.
- `10-ort.js` zeichnet den 520 Pixel breiten Bahnsteig mit Gebäude, Oberleitung und Nachtbeleuchtung.
- `20-dinge.js` definiert Gegenstände, Hand-Dinge, Posen, Mütze und Aufstellung.
- `30-reise.js` zeichnet die Fahrt, verwaltet Sitzwechsel und setzt die Kamera am Ziel. Die Landschaft besteht aus Kacheln und Teilen aus `art/bahnhof.*`. Für breite Ebenen verwendet `band()` Ausschnitte über `PS.Sprites.part`. Die nahe Ebene bewegt sich mit maximal 55 Pixeln pro Sekunde. Im Tunnel wandert die Schattenkante über die Szene.
- `40-tafel.js` öffnet die Zieltafel und zeigt beim Tragen das Ablageziel an.

## Schnittstellen

Das Pack sendet `bahnhof:einfahrt {S, o}`, `bahnhof:abfahrt {S, o, ziel, ids, tiere}` und `bahnhof:angekommen {S, c, ziel}`. Es hört auf `locationEnter` mit `via`, `itemUsed`, `petDropped`, `dayStart` und `nightStart`.

Die API bietet `ORT`, `T`, `TAFEL`, `ziele`, `ziel`, `zielJetzt`, `zielSetzen`, `zielWeiter`, `zug`, `zugRufen`, `einsteigen(S, c, {vomKind, zug})`, `tierEinsteigen(S, pet, {zug})`, `abfahren`, `fahrkartePreis`, `karteGeben`, `reiseZeigen(S, {ziel, ids})`, `zielTafel(S, {zug, fahrer, tier, beiWahl})`, `zeichneZug`, `ortsBild` und `daten`.

Die Aktionen `bahnhof:hinfahren`, `bahnhof:mitfahren`, `bahnhof:winken` und `bahnhof:tschutschu` stehen je nach Alter und Begleitung zur Verfügung. Kinder können zu zweit am selben Ort Eisenbahn spielen.
