# Mein Zuhause & Landleben (HD-9)

## Architektur zuerst

Das Bauen erweitert die vorhandene seitliche Puppenhauswelt. Es ist kein neuer 3D-Editor und keine zweite Simulations-Engine. `grundstueck:landhaus` ist ein registrierter, begehbarer Ort mit sechs Modulflächen (drei je Etage) und festen sicheren Wegen; unbebaute Flächen werden als Terrasse/Garten dargestellt. Der tatsächliche Bauplan je Spielstand hält Vorlage, Räume, Ausstattung, Fassade, Dach, Garten und Baufortschritt fest. Die bereits vorhandenen Wohnhäuser und Anbauten werden nicht umgebaut oder überschrieben. Das zweite neue Gebiet `landschaft:dorf` nutzt den letzten freien Pack-Ortsplatz (32 registrierte Pack-Orte plus das Grundhaus als Kernort). Deshalb steht `PS.LIMITS.locs` seit `hd-10` bei 40 statt 32, damit Erweiterungen wieder Platz haben.

- `PS.Packs.api('grundstueck').wohnorte(S)` meldet den bezugsfertigen Ort; `istEigen(S,loc)` und `gartenFlaechen(S,loc)` sind die gemeinsamen Schnittstellen für Wohnraum, Garten und Stall. `daten(S,loc)` liefert einen lesbaren Plan für die Außenansicht. `platzErlaubt(S,loc,level,x,w,place)` prüft das Modulraster für neue Gegenstände.
- `PS.Haushalt.istEigen(S,loc)`, `eigeneBewohner(S)`, `wohnorte(S)` verbinden alte und neue Wohnorte. `umziehen(S,quelle,ziel)` startet die reale Gruppenreise aller versammelten Bewohner samt Haustieren, bevor Wohnadressen geändert werden; keine allein zurückgelassenen Kinder oder versteckten Figuren. Einzelumzug bleibt möglich. Regie, Familienbuch, Karriere, Lebensbuch und Wohnraum verwenden dieselbe Eigentümer-/Haushaltsschnittstelle.
- `api.kartenReiter(S)` ist eine optionale, generische Schnittstelle für weitere Landkartenreiter. Der bestehende Schick-Modus bleibt unverändert. Kein sechster dauerhafter Knopf. Außenansichten sind eine tippbare Ansicht der echten Häuser, nicht Kopien der Bewohner oder neue Welten; Haustür führt zur vorhandenen Innenansicht.
- Landwirtschaft verwendet bestehende Garten-API und Ernteobjekte, keine parallele Geld-Erzeugung. Eigene gepflegte Pferde, Vereine und Dorfveranstaltungen verwenden bestehende Handlungen, Reisen, Beziehungs- und Lebensereignisse. Alle optionalen Pack-Aufrufe bleiben fehlertolerant, Kindermodus und alte Spielstände erhalten.

## Besitz und Abnahme

| Pack | Zuständigkeit |
|---|---|
| 79-grundstueck | Grundstück, Bauvorlagen, Räume, Fassade, Gartenplanung |
| 80-aussenansicht | Außensicht, Häuserstraße, echte Reise/Innenansicht |
| 81-landwirtschaft | Anbau, Obst, Gewächshaus, Lager, Verkauf |
| 82-pferdehaltung | Eigene Pferde, Pflege, Reiten, Stall/Koppel |
| 83-vereine | Dauerhafte Vereine, Teilnahme, regelmäßige freiwillige Treffen |
| 84-landschaft | Dorf, Wiesen, Wandern, Picknick, Badesee, Markt, Feste |

Prüfen: tatsächliche Raumkollisionen und nutzbare Möbel, Moduswechsel, bezugsfertiges Grundstück und Umzug mit unveränderten Identitäten, Möbelablage, Familienbuch, Außenansicht, Landwirtschaft und Pferdehandlungen, gemeinsame Unternehmungen, Save-Roundtrip, Pack aus/an, Orte-Grenze (`PS.LIMITS.locs`, 40)/5-Knöpfe-Vertrag, Bild-/Dateigrößenbudget und Regressionen aus HD-8. Nicht anderweitige offene Änderungen im Projekt zurücksetzen.

## Bedienung und Grenzen

- Landkarte → Grundstück → Baubrett: Vorlage, Räume, Gestaltung, Gartenstil und Ein-/Umzug. Gartenstil ist Hintergrundgestaltung; produktive Beete, Gartenhäuser und Ställe werden über Gartenplan bzw. Stallbuch gebaut.
- Landkarte → Außenansichtsreiter oder Wegweiser: Straße, Fassaden, Innenansicht und echte Reisen. Keine duplizierten Bewohner oder zusätzlichen Ortszustände.
- Gartenplan: feste, automatisch kollisionsfrei platzierte Gartenobjekte, keine frei zeichnenden Grundstücke. Gartenhauslager bis 36 Einheiten; Ernte und Verkauf verbrauchen reale Produkte.
- Stallbuch: je ein Pferd/Pony pro eigenem Grundstück, insgesamt höchstens zwei. Pflege und Turniere bleiben freiwillig.
- Familienbuch → Vereine: acht Typen, bis zu zwölf Vereine mit jeweils sechs Mitgliedern, sichere Namensvorschläge, freiwillige Wochentermine und echte Teilnahme von mindestens zwei Mitgliedern.
- Dorf: sieben interaktive Stationen, animierte seichte Badestelle, Verkauf am Markt (kein zusätzlicher Einkaufsmarkt). Kein eigener Universitätscampus und kein Berühmtheits-System in dieser Erweiterung.

## Abnahme (20.12.2026)

- Regressionen: 136/136 bestanden (`dist/hd9-basis-final.log`); neue Packs, Möbel- und Kistenbedienung: 112/112 (`hd9-zusammen.log`); abschließende Registry-/Manifest-/Integrationstests: 32/32 (`hd9-abschluss.log`, inklusive aller drei übergreifenden Szenarien). Die sechs isolierten Pack-Verträge bestanden jeweils 7/7. Die Testgruppen überschneiden sich teilweise.
- Der vollständige Build enthält 74 Packs und passt in alle Größen-/Bildspeicherbudgets: Kern 905,8/910 KB, HTML 5976,3/8192 KB, Bildspeicher 91,9/96 MB insgesamt und 38,3/40 MB beim Start. `dist/puppenstube-hd-9.html` und `dist/puppenstube.html` sind identisch; HD-8 bleibt separat erhalten.
- Offene Leistung: nach weniger Allokationen in den Pack-Aufrufen weiterhin zwei nicht bestandene Zeitmessungen auf diesem Rechner (15,14 s statt 11,10 s mit allen Packs; 6,03 s statt 6 s im Kern-Stresstest). Grenzwerte nicht verändert. Kein vollständiger erneuter Gesamttest aller historischen Tests und kein echter Tablet-Browser-Test in dieser Abnahme.

## Optimierung und Web-Ausgabe (20.12.2026)

- Kalender vermeidet redundanten Abgleich, Bedarfsberechnung nutzt bereits gelesene Definition, Pack-Dispatch speichert aktivierte Empfänger, die Koch-Sekundensuche verwendet einen Zutatenindex. 141/141 gezielte Regressionstests bestanden (`dist/hd9-online-regression.log`).
- Letzte Zeitmessung: 13,59 s / 11,10 s (alle Packs) und 6,27 s / 6 s (Kern-Stresstest; vorletzter Lauf bestanden). Die Zeitgrenzen sind unverändert, beide Messungen im letzten Lauf noch nicht bestanden.
- Einzeldateien `dist/puppenstube.html` und `dist/puppenstube-hd-9-optimiert.html`, Webfassung `dist/web/` (Cache-Version `7541ff8738f7`), Veröffentlichungspaket `dist/puppenstube-hd9-web.zip` mit 106 Dateien. Alle 99 referenzierten Grafikseiten vorhanden und im Offline-Cache aufgeführt. Größenbudgets bestanden (Kern 906,2/910 KB). Ursprüngliche HD-9-Datei separat erhalten.
- GitHub-Pages-Veröffentlichung noch ausstehend: lokal kein Remote konfiguriert, GitHub-CLI meldet ungültige Anmeldung, GitHub-Verbindung nicht erreichbar. Kein Upload erfolgt.
