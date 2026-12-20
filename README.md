# Puppenstube

Ein eigenes Puppenhaus-Spiel im Pixel-Art-Stil für Kinder ab etwa 5 Jahren, gemacht fürs Tablet mit dem Finger. Eine kleine Familie (Mama, Papa, Kind) und die Katze leben selbstständig in einem aufgeschnittenen Haus mit zwei Stockwerken und Garten. Die Figuren bekommen Hunger, werden müde, wollen spielen und baden. Sie kümmern sich selbst darum, aber das Kind kann jederzeit eingreifen.

Das Spiel ist **eine einzige Datei** (`dist/puppenstube.html`). Es läuft ohne Server, ohne Konto und ohne Internet in jedem aktuellen Browser: iPad, Android, PC. Es gibt keine Werbung und keine Lesepflicht für das Kind, und niemand stirbt.

## Spielen

- **Im Browser:** <https://themoxl.github.io/puppenstube/>
- **Auf dem Tablet als App:** Die Adresse oben in Safari (iPad) oder Chrome (Android) öffnen, dann
  „Zum Home-Bildschirm“ bzw. „App installieren“. Danach läuft das Spiel offline wie eine App.
- **Als eine Datei:** <https://themoxl.github.io/puppenstube/puppenstube.html> speichern und im Browser öffnen
  (am besten am PC oder unter Android). Diese Einzeldatei lässt sich nicht als App installieren, dafür die Adresse
  ohne `puppenstube.html` nehmen.

Spielstände bleiben nur auf dem jeweiligen Gerät. Es gibt kein Konto, keine Werbung, keine Käufe, kein Tracking und
keine Verbindung zu einem Server.

### Lebendige Spielwelten

Die Testfassung hat eigene Spielstände und Einstellungen. Mit **Gleich losspielen** beginnt
die erste Familie mit zwei Erwachsenen, zwei Kindern und einem zusätzlichen Kinderzimmer.
Zum Bauen der eigenständigen Testdatei dient `python tools/build.py --testspiel --out dist/spielwelten/spielwelten.html`.

1. Zu Hause eine Person wählen, die Karte öffnen und auf den Flughafen tippen. Mit dem Koffer
   eine Farbe wählen und Bär, Ball oder Buch einpacken. Der Haken führt zur Reiseauswahl zurück.
2. **Gemeinsam** wählen, die anderen Familienmitglieder antippen und die Gruppe bestätigen.
   Am Flughafen gibt es einen Gepäckschalter, die Kontrolle und einen Wartebereich.
   Auf der Flugtafel ist das Hotel oben rechts. Eine Figur auswählen und auf das Flugzeug tippen.
   Die Familie am Gate steigt zusammen ein.
3. Im Flieger eine Person und dann die Fußspuren am Gang oder einen freien Sitz antippen.
   Am Ziel liegt der Koffer auf dem Gepäckband beim Eingang. Antippen zum Auspacken.
   Über den Koffer auf der Karte lassen sich die Spielsachen wieder einpacken.
4. An der Hotelrezeption erhält die Figur einen Schlüssel und öffnet das Zimmer.
   Der Wegweiser über dem Pool bringt die Familie mit der ausgewählten Person an den Strand.
   Dort schwimmt sie zwischen den Bojen. Über die Karte geht es jederzeit zurück.

Die Lupe wechselt zwischen Übersicht und zwei Nahansichten. Im Zoo führt die Treppe zur
oberen Terrasse, in der Kita zu den Spielzimmern. Im Zug wechselt die ausgewählte Figur
mit dem Fensterpfeil den Wagen. Besucher und Personal in der Kulisse belegen keine Familienplätze.

### Personenleiste

Wunsch der Eltern (hd-11): Unten in der Mitte, zwischen dem Knopf Landkarte links und dem Zahnrad rechts, steht eine
Reihe großer runder Köpfe. Das sind alle, die gerade da sind: die ganze Familie (wer bei der Arbeit oder ohne Figur
unterwegs ist, blass) und wer zu Besuch im Zuhause ist (Gäste, Großeltern, Freunde). Oma, Opa und Freunde an einem
anderen Ort erscheinen auch, sobald jemand aus der Familie bei ihnen ist. Fremde anderswo stehen nicht drin.

- **Was sie tun:** Unten rechts am Kopf ein kleines Kästchen: Mond = schläft, Apfel = isst, Tropfen = badet oder wäscht
  sich, Stern = spielt, Aktentasche = arbeitet, Koffer = unterwegs. Wer nichts Besonderes tut, hat kein Kästchen.
- **Wo sie sind:** Ist jemand an einem anderen Ort als dem gezeigten, steht unten links ein kleines Ortsbild (Haus,
  Spielplatz, Zoo …), unterwegs das Ziel.
- **Antippen:** Der Kopf bekommt einen gelben Ring, die Person ist ausgewählt (wie beim Antippen der Figur im Haus).
  Noch einmal antippen: Die Ansicht springt zu ihr, auch an einen anderen Ort.
- **Befehl:** Mit einer ausgewählten Person ein Ding im gezeigten Ort antippen (Badewanne, Bett, Sofa, Kühlschrank,
  Spielzeug …): Sie geht hin und benutzt es. Ist sie gerade woanders, reist sie zuerst her und benutzt es bei der
  Ankunft. Es gelten die Regeln der Landkarte: Babys reisen nicht allein (sie werden getragen), wer auf dem Arm ist,
  muss erst abgesetzt werden. Ist das Ding bei der Ankunft weg, wackelt nur ihr Kopf.
- **Ziehen:** Einen Kopf auf ein Ding ziehen ist derselbe Befehl. Einen Kopf auf den Knopf Landkarte ziehen öffnet
  die Karte im Schick-Modus (Ort antippen = sie reist dorthin).
- **Viele Leute:** Passen nicht alle Köpfe hin, steht rechts ein Pfeil; er blättert reihum. Wer im Haus ausgewählt
  wird, rückt in der Leiste ins Bild.
- Die Leiste fehlt auf dem Startbildschirm, beim Gründen, bei offener Bildtafel (Landkarte, Kiste …) und in
  Spiel-Modi. Jeder Kopf ist mindestens 48 CSS-Pixel groß, auch am Handy quer. Es gibt keine Wörter.
- **Elternmenü:** „Personenleiste unten“ (Standard an). Aus: keine Leiste, und ein Ding antippen wirkt nur, wenn die
  ausgewählte Person am gezeigten Ort ist (wie früher).

## Zwei Spielweisen – Meine Lebensgeschichte

Neue Spielstände können als **Meine Puppenstube** (bisheriger freier Familienalltag) oder als **Meine Lebensgeschichte**
gegründet werden. Auch eine einzelne erwachsene Figur oder eine Wohngemeinschaft ist möglich. Im Gründungsdialog der
Lebensgeschichte werden Eltern und Partnerschaften ausdrücklich festgelegt. Eine vorhandene Familie lässt sich über
das Elternmenü zwischen den Spielweisen umschalten; Figuren, Häuser und Fortschritte bleiben erhalten.

Im erweiterten Modus kommen das Kontaktbuch (oben rechts), Begegnungen, Freundschaft, Dates und freiwillige
Partnerschaften ausschließlich zwischen erwachsenen Figuren, Zusammenziehen und Adoption dazu. Das Familienbuch
enthält Quartierkontakte, Stammbaum, Lebensereignisse und frei wählbare Kapitel. Über die Kurspläne in Schule und
Bücherei können Figuren lernen; die Bürotafeln verbinden echte Arbeitstage mit Karriere und kleinen Betrieben.
Der Wohnraum-Dialog ergänzt bestehende Anbauten durch Zimmerwahl, Schlafplatzzuordnung und ein Möbellager.
Reiten, Rodeln im Winter, Kunst und Musik/Auftritte entwickeln sich durch tatsächliche Aktivitäten zu Hobbys mit Meilensteinen.
Alle neuen Packs nutzen dieselbe Spielwelt und dieselben lokalen Spielstände. Die getrennten Systeme und ihre
Schnittstellen sind in [plan/11-lebensgeschichte.md](plan/11-lebensgeschichte.md) beschrieben.

Die Erweiterung verwendet vorhandene Orte statt einer unabhängigen zweiten Welt; Beziehungen, Lernen und
Geschäfte sind bewusst kindgerecht vereinfacht. Der ursprüngliche Puppenstuben-Modus hat keine romantischen Aktionen.

## Mein Zuhause & Landleben (HD-9)

In **Meine Lebensgeschichte** lässt sich auf der Landkarte das neue Grundstück besuchen und am Baubrett
ein Haus planen. Sechs Vorlagen mit je sechs konfigurierbaren Raumflächen, echten Möbeln, vier bis sieben
Schlafplätzen, Fassaden, Dächern und Gartenvarianten sind verfügbar. Die ganze versammelte Familie kann
mit Haustieren gemeinsam einziehen; einzelne Erwachsene können ebenfalls umziehen. Das vorhandene Haus
mit Anbauten bleibt erhalten. Der neue Landkarten-Reiter und die Wegweiser öffnen die Außenansicht der
Häuser und eine tippbare Straßenübersicht, von der aus sich echte Innenansichten und Reisen öffnen lassen.

Im Gartenplan lassen sich Gemüseflächen, Gewächshaus, Obstgarten und Gartenhaus anlegen. Ernte kann direkt
verwendet, gelagert, in der Küche verarbeitet, als Pferdefutter eingesetzt oder am Dorfmarkt verkauft werden.
Ein Stall pro Grundstück ermöglicht ein eigenes Pferd oder Pony mit Pflege, Reitunterricht, Ausritten und
Turnieren. Das Dorf bietet Wanderwege, See, Picknick, Obstwiese, Markt und jahreszeitliche Feste. Im Familienbuch
lassen sich Vereine gründen, Mitglieder und Treffpunkte festlegen sowie freiwillige Treffen durchführen.

Beim Wechsel zu **Meine Puppenstube** bleiben fertige Häuser, Figuren und Fortschritte erhalten. Bau und
Vereinsverwaltung sind dort ausgeblendet. Die Gebäude verwenden ein sicheres Raumraster statt eines freien
Wandeditors, und die Straße ist eine interaktive Übersicht, kein separater begehbarer Ort. Mit Grundstück und Dorf
belegen alle Pakete zusammen 32 Ortsplätze; die Ortsgrenze `PS.LIMITS.locs` steht deshalb seit `hd-10` bei 40
(vorher 32). Technische Details: [plan/12-zuhause-und-landleben.md](plan/12-zuhause-und-landleben.md).

## Reisen und Figuren abwählen

Die Landkarte funktioniert in **beiden** Spielweisen gleich:

1. Tippe die gewünschte Figur an und öffne unten links die Landkarte. Oben steht, wen du ausgewählt hast.
2. Tippe auf das gewünschte Ortsbild, zum Beispiel das Schwimmbad.
3. Wähle die Bildkachel **HIERHIN** (die ausgewählte Figur reist), **GEMEINSAM** (weitere Figuren bewusst
   auswählen und **LOS** antippen), **ANSCHAUEN** (nur die Kamera wechselt) oder **ABWÄHLEN** (zurück zur Karte).
4. Bei einer gestarteten Reise wird die Figur automatisch abgewählt. Ein Hinweis zeigt den Weg der verfolgten
   Figur und danach die Ankunft; die Kamera folgt ihr, solange du nicht bewusst woanders weiterspielst.

**Abwählen:** Noch einmal die ausgewählte Figur, das Kreuz neben dem Figurenporträt (bei mehreren Orten) oder die Kachel **ABWÄHLEN**
antippen. Auch nach **ANSCHAUEN** ist keine Figur mehr ausgewählt. Die abgewählte Figur lebt und spielt weiter;
eine begonnene Reise wird nicht beendet. Ohne ausgewählte Figur führt ein Tipp auf ein Ortsbild nur zum Anschauen.
Die bekannte Ziehgeste bleibt möglich: Figur oder Tier auf den Karten-Knopf ziehen, loslassen und Ziel antippen.

Im Reiter **Familie** zeigt ein Koffer am Figurenporträt, wer unterwegs ist. Ein Tipp auf ein Porträt wählt die Figur
aus und schaut zu ihr. Die letzte Kachel **HEIMHOLEN** schickt
die verfügbaren Familienmitglieder zu ihrem jeweiligen Zuhause; wirklich abwesende Figuren (z. B. auf der Arbeit)
werden nicht zwangsweise zurückgeholt. Kann eine Figur nicht reisen, erscheint ein kurzer Hinweis, z. B. dass
kein Platz mehr ist, sie schon am Ziel ist oder der Ort gesperrt ist. Bilder und Symbole sind so angelegt, dass
Kinder nicht lesen müssen (HIERHIN und LOS: Koffer, GEMEINSAM: Familie, ANSCHAUEN: Auge, ABWÄHLEN: Kreuz,
HEIMHOLEN: Haus). **Wörter nur für Erwachsene:** Kachelnamen, Ortsnamen, Titel und Hinweissätze erscheinen nur mit
der Eltern-Einstellung „Beschriftungen für Erwachsene“ (Elternmenü, Ton, Grafik & Komfort; Standard aus). Ohne sie
zeigen Titel und Hinweis Bilder: Kopf → Ortsbild unterwegs, Kopf, Ortsbild und Haken bei der Ankunft, ein Symbol
für den Grund, wenn eine Reise nicht geht. Die Bild-Einführung erklärt die neue Folge von Tipps. Technische Details
stehen in [plan/13-reisen-bedienung.md](plan/13-reisen-bedienung.md).

## Lizenz

[PolyForm Noncommercial 1.0.0](LICENSE): Spielen, Weitergeben und Verändern sind für nicht-kommerzielle Zwecke
erlaubt (privat, Familie, Schule, gemeinnützig). Verkaufen oder sonst kommerziell nutzen ist nicht erlaubt.

Unterstützen (freiwillig): <https://ko-fi.com/maximiliankaiser>

## Stand: `hd-7` (20.12.2026)

`hd-7` führt zwei Linien zusammen, die beide auf `hd-5` aufbauen. Alles aus beiden bleibt erhalten:

- **`hd-6`** (Welle A und B, `final-1`): Mädchen oder Junge mit Wimpern, Würfel mit der Alterstabelle `ALTER`, fünf
  Bärte, Knopf **Landkarte** statt der Ortsleiste links, **Möbel-Schloss** und Herausziehen aus Auto und Möbeln,
  **Musik-Knopf** (Note oben rechts), Zieltafel am Zug, Übernachten, Regeln für Babys, Aufsicht und Betten, Dinge und
  Geld, Paket `schnupfen` (milde Erkältung). Einzelheiten unter „Spielen“ (`seit orte-1`, `seit final-1`).
- **Lebendige Puppenstube** (`plan/10-lebendige-puppenstube.md`, Arbeit einer zweiten Sitzung, gesichert als Zweig
  `lebendig/stand`): sicherere Spielstände, Familien-Reiter zum Figuren-Finden, Nahansicht, ein Schritt zurück beim
  Möbelrücken, Bild-Einführung beim ersten Start, geordnetes Elternmenü mit Suche und Spielweisen, getrennte
  Lautstärken, **Regiemodus**, Familienwünsche und Spielideen (Picknickausflug, Pfannkuchenessen), wiederkehrende
  Freunde, persönliche Post, Traum- und Zugszenen zum Antippen, Album-Erinnerungen, Tastatur- und Lesehilfe und acht
  neue Orte im Paket `freizeitorte`. Einzelheiten unter „Spielen“ (`seit hd-7`).

**Was doppelt war, gibt es jetzt einmal.**

| Thema | So ist es in `hd-7` |
|---|---|
| Möbel-Schutz | Das **Möbel-Schloss** ist der eine Schutz. Der Eintrag „Möbel-Schloss zu“ im Elternmenü (Spielweise & Zeit) zeigt und setzt denselben Zustand je Spiel wie der Knopf (`S.ext.kern.moebelFrei`); die Geräte-Einstellung „Möbel festhalten“ (`einrichten.moebelSperre`) gibt es nicht mehr. **Ein Schritt zurück** gilt nur für, was das Schloss gerade ziehen ließe: Ist es zu, verschwindet der Pfeil für ein verschobenes Möbel; ist es wieder offen, ist er wieder da. |
| Lautstärke | Eine Musik-Lautstärke: **„Musik“** im Elternmenü (Ton, Grafik & Komfort: Aus, Sehr leise, Leise, Mittel, Laut; Vorgabe Leise) ist dieselbe Einstellung wie die 1–3 Balken des Musik-Knopfs (Leise = 50 %, Mittel = 75 %, Laut = 100 %). Der Kern regelt damit seinen Musik-Weg (ruhige Musik, Titelmusik, Radio); die ruhige Musik spielt darauf fest mit ihrer Stufe „laut“, nichts wird doppelt leiser. Die frühere „Lautstärke der ruhigen Musik“ ist weg, ein Mittel oder Laut von dort wird einmal übernommen. Umgebung und Spielgeräusche bleiben eigene Regler (Vorgabe 100 %). Das Radio hat auf dem Musik-Weg einen Ausgleich (×2, seit `hd-8`): Mit der Vorgabe Leise klingt es genau so laut wie bis `hd-6` (in `hd-7` war es 6 dB leiser), Mittel und Laut machen es wie die ruhige Musik lauter. |
| Wer ist wo | Der Knopf **Landkarte** unten links bleibt die eine Stelle für Orte und Leute. Der Familien-Kompass ist kein eigener Knopf mehr, sondern Reiter in der Landkarte: Orte (wie bisher), Familie (Porträt antippen = zu ihr schauen), Zusammen reisen (Porträts wählen, Koffer-Kachel, Ort antippen), dazu die freiwilligen Ideen und Geschichten. Links kommt nichts zurück. |
| Neue Orte | Die acht Freizeit-Orte sind Kacheln der Landkarte (Köpfe, gelber Rahmen, Haus-Abzeichen am Knopf, Schick-Modus durch Ziehen) und Ziele des Zuges. |
| Nummern | Das Paket heißt `72-freizeitorte` (71 bleibt `schnupfen`), der Plan `plan/10-lebendige-puppenstube.md` (08 bleibt Mädchen/Junge). |
| Regie und Aufsicht | In der Regie (Uhr steht, die Familie wartet) schickt auch die Aufsicht niemanden aus der Familie los: kein Abholen, kein Heimrufen, keine Haustür, kein Absetzen vom Arm. Was das Kind befiehlt, gilt weiter (ein Baby allein losgeschickt: eine Große trägt es). Gäste gehören nicht dazu und gehen wie gewohnt. Nach der Regie beginnen die Uhren der Aufsicht neu, nichts bleibt hängen. |
| Bedienung | Bildtafeln mit Blätterpfeilen und Reiterfenster (lebendig) auch für Landkarte und Musik-Knopf; Finger außerhalb der Ansicht zählen nicht (Rand eingeschlossen, damit der Knopf Landkarte bis an den Rand trifft). Neben dem Zahnrad sitzen Regieklappe und Lupe (mit Familienbuch, nicht auf dem Startbildschirm). |

**Grenzen.** Kern-Quelltext höchstens 900 KB (jetzt 887,2 KB; vorher 830 bzw. 860 KB in den beiden Linien; mehr nur,
wenn der Ausbau der alten Zeichenfunktionen Platz schafft), Orte 32 (mit allen Paketen 30). Pakete wie in `hd-6`: 90 KB,
`familien-editor` und `besuch` 92 KB (90,5 bzw. 91,5 KB); `wachsen` steht bei 89,8 KB (seit `hd-8` 90,4 von 92 KB), `bahnhof` bei 129,6 von 130 KB
(Orts-Paket), `freizeitorte` bei 35 KB. Bildspeicher Phase 1 39,5 MB (Grenze bleibt 40 MB), alle Seiten 76,2 MB (96 MB).
`dist/puppenstube.html` 5,3 MB (Budget 8 MB).

**Prüfung (20.12.2026).** `npm test`: 2176 von 2178 grün, 2 übersprungen, 0 rot (im ersten vollen Lauf waren die
beiden Zeittests „9 Tempo“ unter Last rot; allein 9,8 s für `hd-7` gegen 10,1 s für `hd-6` am selben Rechner, beim
zweiten Mal beide grün: keine Verschlechterung). Angepasst, nicht gelöscht: Tests, die Möbel ziehen, öffnen jetzt das
Schloss; der Kompass-Test geht über die Landkarten-Reiter; die Lautstärke-Tests des Musik-Knopfs prüfen
`kern.tonMusik`; Ziehtests bleiben in der Ansicht. Der rote Test der zweiten Sitzung „Gründen: schnelle Mehrfach-Tipps“
ist grün (er tippte außerhalb der Ansicht des Spiels). Neu: Regie und Aufsicht (`wachsen-aufsicht`), Eltern-Schloss
und Rückgängig mit Schloss (`moebelschloss`), Landkarten-Reiter und Freizeit-Orte als Kacheln (`landkarte`), Zugziele
(`freizeitorte`), Übernahme der alten Lautstärke (`musik-ruhig-knopf`). Prüfstand: `golden-hd7.json` (die Szenen tag
und posen zeigen Auswahlmarkierung und Wimpern zugleich; Spielzustand gleich wie `hd-6`). Grafik: alle geänderten
Generatoren neu ausgeführt, die Blätter sind unverändert; `tools/test_art.py` und `art.py --pruefen` ohne Fehler.
`build.py --budget` ok. Browser-Smoke mit allen Paketen, stumm, je 300 Spielsekunden in 1280×800, 1024×768 und 844×390:
keine Fehler, kein fehlendes Bild, 45,6 MB Bildspeicher, im Mittel 0,85 / 0,62 / 0,59 ms je Bild (p95 1,4 / 1,0 /
1,0 ms); die 282 Bilder sind angesehen (Landkarte mit fünf Reitern, Lupe und Regieklappe neben dem Zahnrad, Freizeit-Orte).
Die Smoke-Vergleichswerte (`tools/smoke/baseline.json`) bleiben die strengeren von R-Ende. Dauertest 10 Spielstunden
(Seed 2, Neustart alle 2 h, alle Pakete): 110 Spieltage, Invarianten immer eingehalten, 0 Fehler, Hin und zurück an
allen Tagen gleich, Spielstand 164 KB (gzip 29 KB), kein Kind länger als 2 Minuten allein. Er fand vorher an 5 Tagen
ein Bobbycar, das nach einer Fahrt 1 px über einer Zimmergrenze stand und beim Laden zurückrückte (auch in `hd-6` und
der lebendigen Puppenstube so); `fahrzeuge` stellt Kinderfahrzeuge jetzt nach der Fahrt wie beim Laden ab.

**Abschluss (20.12.2026, nach dem Zusammenführen).** `npm test` mit dem Endstand: 2176 von 2178 grün, 2 übersprungen,
0 rot (ohne Last daneben; ein Lauf neben zwei Dauertests und dem Browser hatte wieder nur die beiden Zeittests „9 Tempo“
rot). Grafik: `art.py --pruefen` 0 Fehler, `tools/test_art.py` 33 grün, `build.py --budget` ok (Kern 887,2 KB).
Dauertest je 10 Spielstunden mit allen Paketen:

| Lauf | Spieltage | Hin und zurück | Invarianten, Fehler | Kinder von selbst allein los | Kleinkind über 2 min allein | Spielstand | `home` (Ende / höchstens) |
|---|---:|---|---|---:|---|---:|---|
| Seed 2, Tablet bleibt an | 97 | alle 98 Tage gleich | immer eingehalten; 0 Pack-Fehler, keine Quarantäne | 0 (von 373 Reisen Kleiner) | 0× (längste 54 s) | 152 KB (gzip 27 KB) | 111 / 116, `homeMax` 113 / 120 |
| Seed 3, Neustart alle 2 h (4×, Paket `ausbau` einmal aus) | 93 | alle 94 Tage gleich | immer eingehalten; 0 Pack-Fehler, keine Quarantäne | 0 (von 760) | 6× (längste 386 s), siehe unten | 164 KB (gzip 29 KB) | 108 / 114, `homeMax` 109 / 120 |

Gefunden und behoben in dieser Runde:
- **Wollknäuel und Ball** blieben nach dem Rollen, Landen oder Apportieren manchmal über einer Zimmerwand liegen und
  rückten beim Laden zurecht (Seed 2 ohne Neustart: an 8 Tagen „Hin und zurück“ verschieden, Wollknäuel 293 → 286;
  auch schon in `hd-6`). `haustiere` legt sie jetzt wie beim Laden ab (`L.placeX`).
- **Kartenbilder der Freizeit-Orte** standen um ein halbes Bild nach unten verschoben (der Generator gab ihnen einen
  Anker oben links, die anderen Ortssymbole haben keinen): Auf der Landkarte sah man nur einen Zipfel, auch im
  Familien-Reiter und auf der Flughafen-Tafel. Generator `72-freizeitorte/art-src/freizeitorte.mjs` geändert und neu
  ausgeführt (nur die Anker-Angabe im JSON fällt weg, das Bild bleibt gleich).
- **Tastatur-Knopf der Lesehilfe** lag auf dem Startbildschirm über dem Namen des Spiels auf „Weiterspielen“ und am
  Handy (844×390) mitten im Bild. Er erscheint jetzt wie ein Sprunglink nur mit der Tastatur (Tab); zum Vorlesen ist er
  immer da.
- Der Dauertest zählt Zeit mit eingeschalteter Regie getrennt (die Familie wartet dann absichtlich) und schreibt zu
  jedem Fall „über 2 min allein“ ein Beispiel mit Familie, Ort und Belegung des Hauses in den Bericht.

Die 6 Fälle „über 2 min allein“ in Seed 3 (Tag 83–92, Regie war aus) haben eine Ursache: Der Dauertest legt über das
Elternmenü immer neue Kinder an, die Familie hatte am Ende 2 Große, 1 Kind und 9 Kleinkinder, das Haus war mit 8
Figuren voll. Ein Kleinkind fern von daheim (Freizeit-Orte, Stadt, Ausflug) kommt dann weder durch die Haustür heim
(daheim kein Platz) noch holt es eine Große ab (keine darf weg, ohne andere Kleine allein zu lassen). Das ist die Regel
aus `hd-6`, unverändert; siehe „Offen“.

Browser (stumm, eigene Sitzung): erst `hd-6` (`dist/puppenstube-hd.html`) mit „Gleich losspielen“ gespielt (Spielplatz
über die Karte, zurück), dann `hd-7` in derselben Sitzung: Der Startbildschirm zeigt das alte Spiel, „Weiterspielen“
lädt es (gleiche Figuren, die acht Freizeit-Orte kommen eingerichtet dazu), keine Seitenfehler. Landkarte mit allen
25 Kacheln auf drei Seiten und fünf Reitern; Mama per Ziehen auf den Kartenknopf zum Flughafen, ins Tierheim, ins
Atelier und heim geschickt; Möbel-Schloss auf, Spielzeugkiste verschoben, Rückgängig, Schloss zu; Musik-Knopf mit
Stück und Lautstärke (Leise → Mittel → Laut → Leise schreibt `kern.tonMusik` 50/75/100/50); Regieklappe an (Uhr steht)
und aus; Familienbuch: Papa Mädchen, wieder Junge, Würfel (bleibt Junge und erwachsen), Schnurrbart, Haken;
Nahansicht mit Verschieben und Rückgängig; Elternmenü; alles auch in 844×390. Bilder in `tools/smoke/out/hd7/`.

**Offen nach `hd-7`.**
- Echte Tablets (iPad, Android) und eine sichtbare Prüfung mit Kind stehen für beide Linien aus: Landkarten-Reiter,
  Lupe und Regieklappe, Bild-Einführung, Freizeit-Orte, Musik-Balken als „Musik“-Lautstärke.
- Tastatur-Knopf der Lesehilfe: jetzt nur mit der Tastatur sichtbar. Wollen die Eltern ihn auch auf dem Tablet sehen
  (etwa über eine Eltern-Einstellung), wäre das ein kleiner Zusatz.
- ~~Mit der Vorgabe „Musik: Leise“ ist das Radio etwa 6 dB leiser als bis `hd-6`.~~ Erledigt in `hd-8` (Ausgleich ×2,
  gemessen gleich laut wie `hd-6`); bei „Laut“ ist das Radio jetzt gut 5 dB lauter als in `hd-6`, bitte einmal anhören.
- Die Freizeit-Orte zeichnen Kulisse und Dinge noch ohne HD-Bilder (Rückfall-Rechtecke); nur ihre Kartenbilder gibt es
  als Bild (aus der 7×7-Vorlage).
- ~~Volles Haus: ein Kleinkind fern von daheim minutenlang allein (Dauertest Seed 3, längste gut 6 Spielminuten).~~
  Erledigt in `hd-8`: Bewohner kommen immer heim (die Grenze von 8 Figuren je Ort gilt daheim nur für Gäste), und hält
  die Aufsicht alle Großen fest, bringt jemand vom Ort das Kleine nach dem zweiten Ruf durch die Haustür heim. Offen:
  Eine Familie kann so daheim mehr als 8 sein (bis zur Grenze von 24 Figuren); ob neue Kinder je Familie begrenzt
  werden sollen, entscheiden die Eltern.
- Kern 888 von 900 KB, `wachsen` 90,4 von 92 KB, `bahnhof` 129,6 von 130 KB: Der nächste Ausbau braucht dort Platz.
- Die Smoke-Vergleichswerte (`tools/smoke/baseline.json`, Stand R-Ende) messen keine 844×390-Ansicht; ob sie für HD
  erneuert werden sollen, ist offen.

Alles Folgende beschreibt die beiden Linien und die Stände davor.

**Neu in der lebendigen Puppenstube (plan/10).** Das freie, druckfreie Puppenhaus bleibt, ohne Pflichtaufgaben,
Punkte oder Belohnungsdruck.

- **Nahansicht** (Lupe) und **Regiemodus** (Regieklappe), beide neben dem Zahnrad: In der Nahansicht ist die Welt 2×
  größer, die Knöpfe bleiben gleich groß. Die Regie hält die Kalenderuhr an, lässt selbst gewählte Aktionen laufen und
  schützt die eigene Familie vor Weggehen und sinkenden Bedürfnissen. Beides ist freiwillig.
- **Familien-Reiter** (in `hd-7` in der Landkarte): Porträt antippen findet eine Figur, mehrere wählen und zusammen
  verreisen. Freiwillige Bild-Ideen und antippbare Wunschblasen zeigen, was man tun könnte. Zwei Bildgeschichten
  (Picknickausflug, Pfannkuchenessen) lassen sich beginnen, fortsetzen und abbrechen.
- **Bedienung:** Bildtafel mit Blätterpfeilen, Möbelkiste mit Herz-Favoriten, zuletzt Aufgestelltem und Dingen, die
  zum Zimmer passen. Ein Rückgängig-Pfeil stellt die letzte reine Verschiebung zurück. Die Bild-Einführung beim ersten
  Spielen ist überspringbar und im Elternmenü wieder einschaltbar.
- **Erinnerungen:** Originalzeichnungen bleiben geschützt und stehen im Bilderbuch, Fotos bekommen einen Stern als
  Favorit. Kiste und Album verdrängen nichts Persönliches. Ist der Speicher voll, bleibt der Entwurf erhalten.
- **Miteinander:** Freunde über eine Bildtafel gezielt einladen, Kita-Freunde wiedertreffen, persönliche
  Antwortpost, Träume und Zugfahrten reagieren auf Antippen, Krabbeltiere direkt antippen, Stadtkundschaft wird zu
  echten, wiederkehrenden Figuren.
- **Acht neue Orte** (Paket `freizeitorte`): Campingplatz, Tierheim (erst pflegen, dann adoptieren), Ferienhotel,
  Atelier (malen), Wochenmarkt, Werkstatt, Kino und Flughafen mit Ferienzielen.
- **Elternmenü:** Themengruppen, Suchfeld, drei Spielweisen, Rückmeldung bleibt sichtbar, getrennte Lautstärken.
- **Tastatur- und Lesehilfe:** Ein kleiner Knopf (Tastatur-Zeichen) unten in der Mitte öffnet eine Hilfe mit
  Auswahllisten für Orte, Figuren, Gegenstände, Tiere, Kamera, Regie und Nahansicht. Bildeditor und Ziehen bleiben
  Bildbedienung; keine Sprachausgabe. Seit dem Abschluss von `hd-7` erscheint der Knopf wie ein Sprunglink nur mit der
  Tastatur (Tab); zum Vorlesen ist er immer da, auf dem Tablet sieht das Kind ihn nicht.
- **Spielstände:** Export und Kopie nehmen den laufenden Stand, eine fehlgeschlagene Speicherung meldet sich nicht als
  „gespeichert“, fehlerhafte Dateien werden abgewiesen, gleichzeitig angelegte Spiele sauber begrenzt.

Geprüft hat die zweite Sitzung vor dem Zusammenführen: 2007 von 2010 Tests grün, 1 rot („Gründen: schnelle
Mehrfach-Tipps“, in `hd-7` behoben: der Test tippte außerhalb seiner Ansicht), 2 übersprungen. Ein Browser-Lauf war
dort nicht möglich.

**Stand `hd-5` (19.12.2026), auf dem beide Linien aufbauen.**

`hd-5` führt `aufr-1` (Aufräumen) und `hd-4` (Startbildschirm nach der Prüfung, Titelmusik) zusammen und bessert
das Aufräumen nach der Prüfung nach:

- Die Kiste lässt sich immer antippen: Kram vor oder auf ihr wird morgens zuerst eingeräumt, ein Tipp auf die Kiste
  geht vor kleinen Dingen davor. Doppeltipp holt nichts heraus (0,4 s Ruhe nach dem Öffnen).
- Kiste zählt verschiedene Einträge: höchstens 60, je Eintrag höchstens 9 gleiche Dinge. Darüber fällt der älteste
  nicht gekaufte Eintrag weg; Gekauftes bleibt (harte Grenze 100).
- Fundmünzen gehen in die Geldbörse, eine Postkarte auf der Kiste ins Album, Eier und Dinge eines laufenden Festes
  bleiben liegen, Katalog-Essen und Ernte-Trophäen kommen in die Kiste statt „weg“.
- Ballons fliegen nur los, wenn ihr Ort zu sehen ist; drinnen steigen sie bis unter die Decke und lösen sich dort in
  Funkeln auf.
- Elternmenü: Antwort auch am Telefon (844×390) sichtbar.

Prüfung: `npm test` 1942 von 1946 grün, 2 übersprungen; rot nur die beiden Zeittests „9 Tempo“ unter Last (allein
16,3 s gegen 16,2 s auf `main` am selben Rechner, also keine Verschlechterung). Dauertest 10 h (Seed 2, ohne
Neustart): Hin und zurück an allen 140 Tagen gleich, Invarianten immer eingehalten, 0 Fehler, Zuhause 97 → 108
(höchstens 115), Kiste 59 Dinge in 22 Einträgen, Album 59 Karten, Spielstand 143 KB (gzip 27 KB). Stummer
Browser-Ablauf: Startbildschirm mit Titelmusik, Gleich losspielen, Aufräumen, Herausholen, Kaufen bei vollem Haus,
keine Fehler.

Alles Folgende beschreibt die beiden Stände, die `hd-5` zusammenführt: `aufr-1` (Aufräumen) und `hd-4`
(Startbildschirm nach der Prüfung, Titelmusik).

**Neu in `aufr-1`: Aufräumen.** Nach etwa 10 Spielstunden war das Zuhause bisher voll (120 Dinge je Ort), danach
scheiterten Kaufen, Päckchen und Basteln still. Jetzt räumt jemand nachts auf, und nichts, was das Kind liebt, geht
verloren: Herumliegender Kram (Bälle, Teddys, Sträuße, Laternen, Zauberstäbe …) kommt in die **Spielzeugkiste** im
Wohnzimmer. Die 8 neuesten Dinge bleiben liegen. Liegt etwas in der Kiste, schaut ein Häufchen heraus; Antippen zeigt
alles auf einer Bildtafel, und ein Tipp lässt das Ding wieder neben die Kiste hüpfen. Das Kind kann selbst Dinge (oder
eine Figur mit einem Ding in der Hand) auf die Kiste ziehen. **Postkarten** fliegen morgens funkelnd ins
Familienbuch (Seite „Postkarten“, Karte antippen holt sie heraus). **Luftballons** steigen am nächsten Tag wippend
davon, die Figuren winken, und später kommt eine Ballon-Postkarte. Ist ein Zimmer trotzdem voll, macht das Haus beim
Kaufen erst Platz; geht es gar nicht, wackelt die Kachel mit leisem „nein“, und keine Münze geht weg. Im Elternmenü
gibt es „Kram in die Spielzeugkiste“. Der Waldkauz in der Sommernacht bleibt. Einzelheiten unter „Spielen“ →
„Aufräumen“, Plan in `plan/07-aufraeumen.md`.

Geprüft: Der volle Testlauf hatte 1923 Tests, 1918 grün, 2 übersprungen. Rot waren drei: die Besitzprüfung (die neue
Kerndatei `src/core/52-kiste.js` gehört jetzt Spur A), `besuch-aufraeumen` (füllte das Haus mit Schlafsäcken, die jetzt
Kram sind, und kam aus der Schleife nicht heraus; füllt jetzt mit Koffern) und „9 Tempo“ unter Last. Alle drei sind
allein grün. Neu ist `test/packs/aufraeumen-zusammen.test.js` mit der echten Kiste und den echten Paketen; die
Platzhalter für `PS.Kiste` in den Paket-Tests sind ersetzt. Ablauftest im echten Browser (stumm, 1280×800): Unordnung
im Erdgeschoss, Tag/Nacht-Knopf bis zum Morgen (16 Dinge in die Kiste, 3 Karten ins Album, Häufchen auf der Kiste),
Kiste antippen, Ball herausholen, Teddy auf die Kiste ziehen, Mama mit Ball in der Hand auf die Kiste ziehen,
Elternmenü (Zahnrad 2 Sekunden), bei 120 Dingen eine Kommode kaufen (4 Münzen, ein Strauß wandert in die Kiste),
Karten fliegen ins Album und eine wieder heraus, ein Ballon steigt davon. Die Bilder liegen unter
`tools/smoke/out/aufr/int-*.png`. Der Browser-Smoke mit allen Paketen lief in 1280×800 und 1024×768 je 300
Spielsekunden ohne Fehler und ohne fehlendes Bild, im Mittel 0,6 ms je Bild (p95 1 ms). Kern 764,7 KB (Grenze 780 KB).

Dauertest (je 30 Spielstunden mit allen Paketen, Seeds 2 und 3, Seed 3 mit Neustart alle 2 Stunden):
vorher (`aufr/basis`) stand das Zuhause nach 4 bis 5,5 Stunden bei 120 Dingen und blieb dort, insgesamt 547 bzw. 516
Objekte, Spielstand 166 bzw. 179 KB (gzip 29,7 bzw. 31,7 KB). Jetzt stehen morgens im Mittel 105 bzw. 99 Dinge im
Zuhause, am Ende 104 bzw. 105, insgesamt 457 bzw. 404 Objekte, Spielstand 160 bzw. 158 KB (gzip je 29,5 KB). Die
Spitzen über 110 (höchstens 120 bzw. 117, an 37 von 330 bzw. 13 von 311 Morgen) kommen an Festtagen von der Deko der
Pakete `feste` und `party`, die sie danach wieder abbauen. Die Kiste bleibt bei höchstens 60 Dingen (36 bis 41
Einträge), im Album liegen nach 30 Stunden 192 bzw. 196 Karten. Invarianten immer eingehalten, keine Paket-Fehler,
keine Quarantäne. Hin und zurück war vorher an 84 bzw. 14 Tagen verschieden, jetzt an 3 bzw. 5 (Rest siehe offene
Punkte). Der Dauertest gibt dem Spielwechsel-Kontext jetzt die Pack-Einstellungen des Geräts mit; vorher markierte
`feste` beim Laden ein abgeschaltetes Fest, das war ein Fehler des Tests.

**Offene Punkte aus `aufr-1`.**
- An Festtagen steht das Zuhause morgens kurz über 110 Dingen (Deko von `feste`/`party`). Die Grundlast sind 73 feste
  Möbel und etwa 30 Dinge, die Pakete im Lauf der Zeit aufstellen (Auto, Baumhaus, Wiege, Feentür …); sie sind kein
  Kram und bleiben.
- Die Kiste hält 60 Dinge (Summe der Anzahl). Im Dauertest ist sie nach 7 bis 10 Stunden voll; dann gibt zuerst das
  älteste doppelte Ding eins ab. Die Eltern sollten entscheiden, ob 60 genug sind.
- Hin und zurück noch an einzelnen Tagen verschieden, unabhängig vom Aufräumen (vorher genauso): eine Figur, die beim
  Laden aus der Ablage zurückkommt, `berufe` (heim), Lage des Regenbogenponys und der Küken, ein Paket von `besuch`.
- Kern-Budget jetzt 780 KB (Kern 764,7 KB). Auf einem echten Tablet ist das Aufräumen noch nicht ausprobiert.

**Neu in `hd-4`: Startbildschirm und „Familie gründen“ nach der Prüfung.** Kind- und Robustheits-Tester haben `start-1`
ausprobiert. Was dabei hakte, ist behoben. Beim Gründen gibt es jetzt nur noch die Gründen-Tafel mit Ton und Zahnrad:
Ortsknöpfe, Mond, Kiste und Häuser-Knopf sind weg, man kann also nicht mehr aus Versehen wegreisen, einen Tag
überspringen oder in ein zweites Gründen geraten. Die Spielzeit steht dabei, deshalb kommt kein fremder Besuch ins leere
Haus. Schnelles Mehrfachtippen auf den Haken überspringt weder Haustier noch Hausfarbe. Wer den Hasen aussucht, bekommt
ihn immer; ist der Garten voll, wartet der Stall in der Möbelkiste. Im Baukasten führt ein großer Pfeil ohne neue Figur
zurück. Das Farbband der Karte passt zur Dachfarbe, und „Weiterspielen“ schwenkt die Kamera zur Familie. Im Elternmenü
fehlen ohne Spiel und beim Gründen die Spielhilfen, die nur auf das leere Haus gewirkt hätten. Beim Gründen heißt das
vorige Spiel dort „Zuletzt gespielt“, und „Spielen“ führt hinein. Ein Platz bleibt für den Einzug frei. Einzelheiten in
`plan/06-startbildschirm.md` §5.

Geprüft: 1891 von 1894 Logiktests grün (2 übersprungen). Rot war nur „9 Tempo“ auf der ausgelasteten Maschine (im
vollen Lauf 12,2 s, allein 9,7–11,0 s; der unveränderte `main` allein ebenso 9,7 s, Grenze 9 s). Die Befunde der
Prüfung stehen als Tests in `test/packs/familien-editor.test.js`, `test/core/gruenden.test.js` und
`test/core/titel.test.js` (je „QA start-1“). Der Browser-Smoke mit allen Paketen lief in 1280×800 und 1024×768 je 300
Spielsekunden ohne Fehler und ohne fehlendes Bild, im Mittel 0,75–0,8 ms je Bild. Dazu kam ein Ablauftest im echten
Browser (stumm, 1280×800 und Handy quer 844×390). Geprüft wurde: erster Start, Familie gründen ohne Spielleiste,
Baukasten mit Zurück-Pfeil, drei schnelle Tipps auf den Haken (nur ein Schritt), Hase und blaues Haus, Einzug. Der
Hase hoppelte im Garten, sein Stall lag in der Kiste. Die Karte hatte ein blaues Band. Danach Neuladen und
Weiterspielen: Die Kamera stand bei der Familie. Im Elternmenü mitten im Gründen führte „Spielen“ ins vorige Spiel,
ohne Startbildschirm und ohne übriges Spiel. Abbrechen mit zwei Tipps hinterließ nichts. Der Kern-Quelltext hat
742,7 KB (Grenze 760 KB), das Familienbuch 89,7 KB (Grenze 90 KB).

Alles Folgende beschreibt den Stand `start-1`, auf dem `aufr-1` und `hd-4` aufbauen.

**Neu in `start-1`: Startbildschirm und „Familie gründen“.** Wie bei großen Spielen beginnt jeder Start mit einem
Startbildschirm. Zu sehen ist das eigene Haus in seiner Farbe, mit Tageszeit, Jahreszeit und Wetter wie im Spiel.
Wolken und Rauch ziehen, Vögel fliegen vorbei. Darüber steht das bunte Logo „Puppenstube“, davor winkt die Familie wie
auf einem Familienfoto. Darunter liegen große Bildknöpfe: **Weiterspielen** (grüner Abspiel-Knopf mit Bild und Köpfen
des letzten Spiels), **Spiel wählen** (ab zwei Spielen) und **Neue Familie**. Das Zahnrad (1,5 Sekunden halten) öffnet
das Elternmenü, auch ohne laufendes Spiel. Beim allerersten Start gibt es **Neue Familie** und **Gleich losspielen**
(die bekannte Familie). „Neue Familie“ heißt **Familie gründen**: Das Haus ist leer, das Kind baut mit den Eltern eine
Figur nach der anderen („das bin ich, das ist Mama, das ist Papa“). Danach sucht es ein Haustier aus (Katze, Hund, Hase
oder keins) und eine von 6 Dachfarben. Zum Schluss ziehen alle mit Koffern ein. Die Eltern können Namen vergeben
(„Aa“ halten), ein Familienname wird zum Spielnamen „Familie …“. Abbrechen lässt nichts zurück. Einzelheiten unter
„Spielen“, Plan in `plan/06-startbildschirm.md`. Seit `start-1` sind auch die Pakete `musik-ruhig` (ruhige Musik) und
`natur` (Vogelstimmen) dabei.

Geprüft: 1882 von 1885 Logiktests grün (2 übersprungen). Rot war nur „9 Tempo“ auf der ausgelasteten Maschine, mit
dem unveränderten `main` genauso (12,8 s gegenüber 12,9 s, Grenze 9 s); im ersten vollen Lauf war er grün (7,6 s). Neu ist
`test/core/start-ablauf.test.js`: echter Speicher mit Neuladen, Startbildschirm, Spielauswahl, Elternmenü und das
echte Familienbuch. Diese Tests fanden zwei Fehler, die nur im Zusammenspiel auftraten. Erstens wurde das Starthaus
des Startbildschirms still zu einem eigenen Spiel: „Gleich losspielen“ ergab zwei Spiele, „Neue Familie“ mit Abbruch
ein ungewolltes. Zweitens stürzte der Abbruch mit dem Finger ab. Beides ist behoben. Der Browser-Smoke mit allen
Paketen lief in 1280×800 und 1024×768 je 300 Spielsekunden ohne Fehler und ohne fehlendes Bild, im Mittel 0,6–0,7 ms
je Bild. Dazu kam ein Ablauftest im echten Browser (stumm, 1280×800 und Handy quer 844×390). Er prüfte: erster Start,
eine Familie gründen (zwei Erwachsene und ein Kind mit Namen über „Aa“, Hund, blaues Haus, Familienname), Einzug,
Neuladen und Weiterspielen. Danach eine zweite Familie (Katze in anderer Fellfarbe, gelbes Haus), Spiel wählen,
wechseln und zurück. Abbrechen mittendrin hinterließ nichts, weder vom Startbildschirm noch aus der Auswahl noch aus
dem Elternmenü. Das Elternmenü ging auch ohne Spiel auf. Bei 6 Spielen war „Neue Familie“ aus, und die Spiele aus
`hd-3` waren nach der Umstellung alle da. Der Kern-Quelltext hat 735,5 KB (Grenze 760 KB). Auf einem echten Tablet
ist der Startbildschirm noch nicht ausprobiert.

Alles Folgende beschreibt den Stand `hd-3`, auf dem `start-1` aufbaut.

**Neu in `hd-3`: mehrere Spiele und sichere Spielstände.** Bis zu 6 Spiele nebeneinander, wie bei Sims. Ab zwei
Spielen wählt das Kind nach dem Start auf großen Bildkarten (Haus und Köpfe der Familie), im Spiel über den neuen Knopf
mit den zwei Häuschen. **Jedes Spiel sieht anders aus:** Es hat ein eigenes Farbband auf der Karte, und ein neues Spiel
beginnt mit einer anderen Familie (Haut, Haare, Frisuren, Kleider). So findet ein Kind, das noch nicht liest, sein Spiel
wieder. Ein Doppeltipp wechselt nicht aus Versehen das Spiel und legt auch keins an. Die Eltern verwalten die Spiele im
Elternmenü (Abschnitt „Spiele“): Umbenennen, Kopieren, Löschen mit 30 Tagen Papierkorb, ältere Stände wiederherstellen,
alle Spiele als eine Datei sichern und laden (zweimal laden ergibt keine Doppel). Die Spiele liegen in der
Browser-Datenbank (IndexedDB) mit älteren Ständen und einer Notfallkopie; der alte Einzelspielstand wird beim ersten
Start zu Spiel 1. Seit `hd-3` speichert auch ein zweites Fenster, sobald das erste zu ist, eine Sitzung ohne
Browser-Datenbank wird beim nächsten Start zurückgeholt, und ein voller Speicher steht rot im Elternmenü. Einzelheiten
unter „Spielstände“, Plan und Nachbesserung in `plan/05-spielstaende.md` (§7).

Geprüft: 1811 von 1814 Logiktests grün (2 übersprungen; „9 Tempo“ reißt auf der heute ausgelasteten Maschine die
Grenze, mit `hd-2` genauso: 14,1 s gegenüber 14,3 s). Die Befunde der Prüfung durch Kind- und Robustheits-Tester
stehen als Tests in `test/core/spiele-qa.test.js` und `test/core/spielauswahl.test.js`, sie scheiterten vorher. Der
Browser-Smoke mit allen Paketen lief in 1280×800 und 1024×768 je 300 Spielsekunden ohne Fehler und ohne fehlendes Bild,
im Mittel 0,8–1,0 ms je Bild. Dazu kam ein Ablauftest im Browser (stumm): neues Gerät mit einem Spiel, Doppeltipp auf
Plus und Haken legt nichts an, neue Spiele mit eigener Farbe und Familie, Neuladen mit Auswahl, Doppeltipp auf den
Häuser-Knopf wechselt nicht, Pfeil am Handy 49 CSS-Pixel, Übernahme des `hd-2`-Stands, Wechseln und sofort Neuladen
ohne Verlust. Der Kern-Quelltext hat 705,6 KB; die Grenze steht dafür jetzt auf 720 KB. Auf einem echten Tablet
(Safari, installierte Web-App) ist das noch nicht ausprobiert.

Alles Folgende beschreibt den Stand `hd-2`, auf dem `hd-3` aufbaut.

**Was das Kind sieht.** Das ganze Spiel ist jetzt in feiner Pixelgrafik (HD-Sprites, doppelt so fein wie vorher):
Haus, Möbel, Figuren, Tiere, alle 22 Orte, Himmel, Knöpfe, Landkarte, Möbelkiste und Familienbuch. Figuren haben
runde Köpfe mit freundlichen Gesichtern, Haut, Haare und Kleider werden je Figur umgefärbt. Wer sitzt, zeigt Knie und
hängende Beine; im Doppelbett liegen beide Köpfe nebeneinander am Kopfende. Nachts leuchten Laternen, Lampen und der
Mond mit weichem, rundem Schein, Fenster zeigen den Nachthimmel mit Sternen, aus dem Schornstein steigen runde
Wölkchen. Die Kamera folgt einer Figur, die das Kind an einen anderen Ort geschickt hat, und was der Finger trägt, liegt
über den Knöpfen. Inhalt wie bei `spielbar-3`: Kern und 54 Pakete (dazu die Abstimmung), das aufgeschnittene Haus mit
Familie und Katze, 21 Orte neben dem Zuhause (16 auf der Landkarte: Park, Strand, Ponyhof, Oma und Opa, Nachbarhaus,
Stadt, Kita, Zoo, Jahrmarkt, Bücherei, Hügel und Teich, Wald, Schwimmbad, Baustelle, Bahnhof, Schloss; dazu Baumhaus,
Dachboden, Keller, Wintergarten und zweites Kinderzimmer), Möbelkiste mit Stilen, Familienbuch mit Fotos und 108
Stickern, Münzen (im Elternmenü abschaltbar), Uhr mit Tempo, Wetter und Jahreszeiten, Feste, Besuch, Post, Träume.
Alles Weitere steht in der Tabelle unten.

**So spielt das Kind.** Figur antippen, dann ein Möbelstück: Sie geht hin und benutzt es. Figuren, Tiere und Möbel mit
dem Finger tragen und abstellen. Links die Ortsleiste: Ort antippen heißt hinschauen; eine Figur auf einen Ort oder auf
die Landkarte ziehen schickt sie hin. Unten links Möbelkiste, Familienbuch und die zwei Häuschen (Spielauswahl), oben
Uhr, Münzen, Kamera, Tag/Nacht und Ton. Eltern halten das Zahnrad unten rechts 1,5 Sekunden.

**Wie stabil.** 1762 Logiktests grün (2 übersprungen: Kernpacks lassen sich nicht abschalten; die Zeittests
„9 Tempo“ brauchen eine ruhige Maschine, siehe unten), dazu die Grafik-Tests (`python tools/test_art.py`). Der Vertragstest prüft für jedes Paket, dass jeder Typ, Zustand, jede Pose,
jedes Symbol und jedes Partikel ein Bild mit passender Größe und gültigem Anker hat. Der Browser-Smoke mit allen
Paketen in 1280×800 und 1024×768 läuft je 600 Spielsekunden mit Fuzz ohne Fehler, ohne Invariantenbruch und ohne
fehlendes Bild, im Mittel 0,5–0,7 ms je Bild (p95 bis 1 ms), etwa 150 `drawImage` und 39 Rechtecke je Bild,
45 MB Bildspeicher im Browser; alle 140 Bilder (Orte bei Tag, Nacht und nach dem Fuzz, Landkarte, Möbelkiste, Kontaktbogen, Bildtafel) sind
angesehen. Kein Paket geht in Quarantäne. `dist/puppenstube.html` hat 5,1 MB mit 7208 eingebetteten Bildern
(Budget 8 MB), Bildspeicher beim Start 38,7 MB (Grenze 40 MB). Die alten Zeichenfunktionen bleiben als Rückfall, falls
ein Bild fehlt; sie werden später entfernt.

**Bekannte offene Punkte.**
- Nachtschein noch als blasse Kästen statt rund: Laternen und Kiosk im Zoo, Laterne und Scheunenfenster auf dem
  Ponyhof, Karussell und Lampions auf dem Jahrmarkt (der Kern hat dafür `PS.Art.glowSoft`).
- Picknick (ausflug): Unter den gekreuzten Füßen schaut eine Pixelreihe der neuen Sitzbeine hervor.
- Kopfteile anderer Pakete (Hüte, Brillen) sitzen bei Ganzkörper-Posen mit eigenem Kopf (sitzendes Baby, Bett, Bad)
  noch an der Stelle des stehenden Kopfes; der Partyhut ist schon angepasst.
- Geht ein Orts-Paket in Quarantäne, holt der Kern die Figuren dort nicht sofort heim. Sie kommen über den normalen
  Heimweg zurück (Probe Baumhaus: nach etwa 6 Spielminuten).
- Ist ein Ort voll (8 Figuren, Gäste zählen mit), warten auch Bewohner, bis wieder Platz ist.
- fahrzeuge: Wer noch zum Auto läuft, während andere damit losfahren, bleibt stehen, statt mitzufahren.
- sternenhimmel: Die Sticker sind im Album auch vor dem Finden bunt (nur Aussehen).
- Nur mit der Eltern-Einstellung „Ortsleiste links zeigen“: Bei 1024×768 liegt der linke Rand mancher Orte zuerst unter
  der Ortsleiste (Baustelle: Bauarbeiter am Rand); die Ansicht lässt sich so weit schieben, dass er frei liegt.
- Politur: Baum und Busch des Grundhauses über die Themenfarben (`plan/core-requests/wetter-laub.md`),
  `PS.Life.blank`, Einzelwünsche in `plan/core-requests/packs-stufe1.md` („später“), offene HD-Wünsche in
  `plan/core-requests/hd-int.md`.
- Tempo unter Node: 60 Spielminuten mit allen Paketen brauchen 7,5–8 s (Grenze 8,7 s, wie bei `hd-1`). Laufen
  viele Testdateien gleichzeitig (`npm test`), reißt „9 Tempo“ manchmal die Grenze; allein läuft er grün.
  Der Fuzz im Browser-Smoke reist nicht; Reisen prüfen die Node-Tests.
- Auf einem echten Tablet ist die HD-Fassung noch nicht ausprobiert (erster Start, Bildspeicher).
- Spielstände (`hd-3`): Auf einem echten Tablet ist noch nicht geprüft, wie sich `persist()` verhält, wie lange die
  Browser-Datenbank beim ersten Öffnen braucht und ob die Notfallkopie beim Wegwischen ankommt. Den echten
  Datei-Download „Alle Spiele als Datei sichern“ bitte einmal von Hand prüfen. Nach einer vorgestellten Geräteuhr
  können Tagesstände „aus der Zukunft“ in „Ältere Stände“ oben stehen. (Seit `start-1` erledigt: Das Zahnrad ist auf
  dem Startbildschirm erreichbar, und ein gegründetes Spiel hat seine eigene Dachfarbe.)
- Startbildschirm (`start-1`, `hd-4`): Die Titelmusik von `musik-ruhig` (`titel(on)`, Spieluhr-Stück „Puppenstube“ in
  Schleife) ist nur stumm im Browser und unter Node geprüft, noch nicht angehört. „Weiterspielen“ führt immer ins
  Zuhause, auch wenn die Familie gerade woanders ist. Das Familienfoto ist nachts nicht abgedunkelt. Die Hausfarbe färbt nur das Dach, nicht
  die Fassade (plan/06 nennt beides; die Fassade teilt ihre Töne mit Möbeln). Ein Hase ohne Platz im Garten hoppelt
  ohne Stall, bis das Kind den Stall aus der Kiste aufstellt; nach dem Einzug ist er noch nicht im Bild. Auf einem
  echten Tablet (Safari, installierte Web-App, Bildschirmtastatur beim Namen) ist der Startbildschirm noch nicht
  ausprobiert. Das Kern-Budget steht für Startbildschirm und Gründen auf 760 KB; der Ausbau der alten
  Zeichenfunktionen soll es wieder senken.

## Spielen

**Startbildschirm.** Nach dem Ladebild kommt bei jedem Start der Startbildschirm: das Haus des letzten Spiels mit der
Familie davor und darüber das Logo. Der erste Tipp schaltet den Ton ein, dann spielt leise eine Spieluhr-Melodie in
Schleife (nicht, wenn die Eltern die ruhige Musik ausgeschaltet haben oder das Radio läuft). Beim Hineingehen klingt sie
in einer Sekunde aus; die Musik im Spiel kommt wie gewohnt nach einer Weile.

| Knopf | Was passiert |
|---|---|
| Weiterspielen (grüner Abspiel-Knopf mit Bild und Köpfen) | Die Kamera fährt ins Haus und schwenkt zur Familie, das letzte Spiel läuft weiter. |
| Spiel wählen (zwei Häuschen, ab zwei Spielen) | Bildkarten aller Spiele, siehe „Spielstände“. Der Pfeil oben links führt zurück. |
| Neue Familie (Häuschen mit Plus) | Familie gründen, siehe unten. Bei 6 Spielen ist der Knopf blass und wackelt nur. |
| Gleich losspielen (nur beim allerersten Start) | Das erste Spiel beginnt mit der bekannten Familie: Mama, Papa, Kind und Katze. |
| Zahnrad unten rechts, 1,5 Sekunden halten | Elternmenü, auch ohne laufendes Spiel. Der erste Eintrag heißt dort „Zurück zum Startbildschirm“, „Neues Spiel“ führt ins Gründen. Ohne Spiel fehlen die Spielhilfen der Pakete (sie wirkten nur auf das gezeigte Starthaus). |
| Lautsprecher oben rechts | Ton an/aus |

**Familie gründen.** Das neue Haus ist leer. Unten steht eine Bühne mit Rasen, darüber der Pfeil zurück und drei Reiter:
Figuren, Haustier, Hausfarbe. Von der Spielleiste bleiben nur Ton und Zahnrad (keine Orte, kein Mond, keine Häuser,
keine Kiste). Es ist Vormittag, und die Spielzeit steht, bis alle eingezogen sind: Es kommt kein Besuch ins leere Haus.
1. **Figuren:** Das große Plus öffnet den Baukasten des Familienbuchs (Alter, Haut, Frisur, Haarfarbe, Kleider,
   Extras, Stimme, Eigenschaften, Würfel). Der Haken stellt die Figur in die Reihe vor dem Haus, sie winkt; der große
   Pfeil links führt ohne neue Figur zurück zur Reihe. Der Würfel
   neben dem Plus bringt eine zufällige Figur. Figur antippen heißt umstylen. Figur nach unten ziehen legt sie in den
   Koffer links, ein Tipp auf den Koffer holt sie zurück. Höchstens 6 Figuren.
2. **Mindestens ein Erwachsener** (oder Oma/Opa): Ohne ihn ist der Haken grau und eine graue Erwachsenen-Figur wackelt.
   Sie antippen baut gleich einen Erwachsenen.
3. **Haustier:** Katze, Hund, Hase oder ein leeres Körbchen für keins. Dasselbe Tier noch einmal antippen wechselt die
   Fellfarbe. Der Hase kommt immer: Ist der Garten voll (mit allen Paketen), wartet sein Stall in der Möbelkiste.
4. **Hausfarbe:** 6 Häuschen mit rotem, blauem, grünem, lila, gelbem oder rosa Dach. Das Dach dahinter färbt sich gleich
   mit. Das Haus behält die Farbe, auch auf dem Startbildschirm und auf der Karte; das Farbband der Karte passt dazu,
   solange kein anderes Spiel diese Farbe hat. Die Fassade bleibt, wie sie ist.
5. **Einzug:** Der Haken mit dem Koffer. Alle kommen aus dem Garten mit Koffern durch die Tür, es gibt Konfetti, das
   Tier zieht mit Korb, Napf oder Stall ein. Die ersten zwei Erwachsenen sind ein Paar, die Kinder gehören zu ihnen.
   Erst jetzt entsteht das Spiel.

Nach jedem Schrittwechsel zählt der Haken 0,4 Sekunden lang nicht: Schnelles Mehrfachtippen überspringt weder
Haustier noch Hausfarbe. Solange gegründet wird, hält das Spiel einen der 6 Plätze frei (Kopieren, Laden und
Zurückholen im Elternmenü nehmen ihn nicht weg). Im Elternmenü heißt das vorige Spiel dann „Zuletzt gespielt“; „Spielen“
bricht das Gründen ab und führt hinein.

Der Pfeil zurück geht einen Schritt zurück. Im ersten Schritt bricht er ab, sind schon Figuren da, erst beim zweiten
Tipp. Dann ist alles wie vorher: kein neues Spiel, nichts im Papierkorb, zurück dorthin, woher man kam (Startbildschirm,
Spielauswahl oder Elternmenü).

**Namen (für die Eltern).** Im Baukasten und im Schritt Hausfarbe sitzt oben rechts ein kleiner Knopf „Aa“. Eine
Sekunde halten (grüner Balken) öffnet ein Textfeld, höchstens 24 Zeichen, die Eingabetaste übernimmt. Der Name der
Figur gilt auch beim Umstylen im laufenden Spiel (Familienbuch). Ein Familienname wird zum Spielnamen „Familie …“. Das
Kind braucht die Namen nicht.

**Im Spiel.**

| Was | Wie |
|---|---|
| Figur auswählen oder abwählen | antippen. Über dem Kopf hüpft ein Herz, oben links stehen Gesicht und Bedürfnisse. Dieselbe Figur noch einmal oder das Kreuz neben ihrem Porträt (bei mehreren Orten) antippen: abgewählt. Auch nach dem Abschicken auf Reisen wird automatisch abgewählt. |
| Figur etwas tun lassen | Figur antippen, dann ein Möbelstück antippen. Sie geht hin, auch über die Treppe. |
| Figur irgendwohin schicken | Figur antippen, dann auf den Boden tippen. |
| Figur tragen | mit dem Finger ziehen und loslassen. Auf dem Bett schläft sie, in der Wanne badet sie, auf dem Sofa sitzt sie. Wer im Auto, auf dem Sofa, im Bett oder in der Wanne ist, lässt sich auch dort herausziehen: Der Finger fasst dann die Figur, nicht das Möbel. |
| Katze | antippen (miau) oder tragen. Im Körbchen unter der Treppe schläft sie. |
| Möbel umstellen | Erst das **Schloss** unten links (neben der Möbelkiste) antippen, bis es offen ist, dann Möbel ziehen, auch in andere Zimmer oder in den Garten. Danach erscheint ein Rückwärtspfeil: Er stellt die letzte Verschiebung zurück. Einzelheiten unter „Möbel-Schloss“. |
| Spielzeug-Reaktionen | Möbel antippen, ohne dass eine Figur ausgewählt ist: Kühlschrank auf, Fernseher an, Radio mit Musik, Lampen, Vorhänge, Baum schütteln, Briefkasten … |
| Ansicht schieben | auf freiem Hintergrund wischen. |
| Knöpfe oben rechts | Ton an/aus, Tag/Nacht, Kamera (album), Note (Musik-Knopf, siehe unten) |
| Knöpfe unten rechts | Zahnrad (Eltern), daneben Regieklappe und Lupe (Nahansicht), siehe „Nahansicht, Regie, Einführung“. In einem Modus steht dort auch der Zurück-Pfeil. |
| Elternmenü | Zahnrad unten rechts **1,5 Sekunden gedrückt halten**. Dort gibt es auch Vollbild (wo der Browser es kann), Einstellungen und Inhalte an/aus. |
| Orte besuchen | Großer Knopf **Landkarte** ganz unten links (aufgefaltete Karte mit roter Stecknadel): Alle Ortsbilder mit Namen, Zuhause zuerst. Figur auswählen, Karte öffnen, Ort und **HIERHIN**, **GEMEINSAM**, **ANSCHAUEN** oder **ABWÄHLEN** antippen. Ohne gewählte Figur = Ort nur anschauen. Figur oder Tier auf den Knopf ziehen und Ziel antippen = wie bisher hinschicken. Reiter Familie (Porträts, **HEIMHOLEN**), Zusammen reisen, Ideen, Geschichten und weitere Orte/Ansichten. Einzelheiten unter „Landkarte“. |
| Uhr und Tempo (uhr) | Uhr oben in der Mitte antippen: normal, schnell, Pause. Wanduhr und Standuhr bimmeln, in der Standuhr kann man sich verstecken. |
| Münzen (geld) | Münzen oben in der Mitte. Fundmünzen antippen, Sparschwein füttern, am Verkaufsstand verkaufen. Im Elternmenü „Geld aus“: dann ist alles gratis. |
| Gefühle (gefuehle) | Figuren zeigen über dem Kopf, wie es ihnen geht. Traurige trösten, Fröhliche hüpfen. Kuschelkissen unter der Treppe. |
| Miteinander-Rad (miteinander) | Figur antippen, dann eine andere Figur antippen: im Rad umarmen, kitzeln, Huckepack, tanzen, Tiere streicheln … |
| Möbelkiste (einrichten) | Kiste unten links: neue Möbel aussuchen und hinstellen, Malerrolle für Tapeten. Möbel auf den Kistenknopf ziehen räumt sie weg. Das Herz oben rechts an einer Kachel merkt sie als Favorit; eigene Reiter zeigen Favoriten, zuletzt Aufgestelltes und was zum Zimmer der ausgewählten Figur passt. |
| Familienbuch (familien-editor) | Buch unten links: neue Figuren bauen (Würfel für Zufall), Familie ansehen, im Baukasten „Aa“ halten für den Namen. Wer mit Koffer durch die Haustür geht, zieht aus. |
| Besuch (besuch) | Es klingelt: Gäste kommen, spielen und übernachten. Oma schläft bei uns, die Kinder bei Oma (siehe „Übernachten“). Der Paketbote bringt Neues für die Kiste. Gast auf die Haustür ziehen = Tschüss. |
| Babys und Wachsen (wachsen, kleinkind) | Wiege und Babysachen aus der Kiste, Baby füttern und wiegen, Kleinkinder krabbeln, bauen Türme und spielen Guckguck. |
| Haustiere (haustiere) | Hundekorb, Hasenstall, Aquarium aus der Kiste. Ball werfen, Gassi gehen, Hund baden. |
| Draußen spielen (spielplatz, wasserspass, garten, zauber, baumhaus) | Park mit Rutsche und Eiswagen, Planschbecken und Rasensprenger, Gemüsebeet zum Säen und Gießen, Feentür am Baum, Baumhaus mit Strickleiter. |
| Wetter (wetter) | Regen, Schnee, Wind und Regenbogen je Jahreszeit. Wetterhäuschen und Kalender antippen. |
| Haushalt und Kochen (haushalt, kochen) | Wäsche waschen, Flecken wegputzen, Zähne putzen. In der Küche kochen und backen, auch mit Gemüse, Eiern und Äpfeln aus Garten, Hof und Stadt. |
| Anbauen (ausbau) | Dachboden, Keller, Wintergarten und zweites Kinderzimmer, Bau mit Münzen. Kellertür und Dachleiter führen hin. |
| Wünsche und Können (charakter) | Figuren haben Lieblingssachen und kleine Wünsche (Blase über dem Kopf). Wunsch erfüllen bringt Sterne und Münzen. Die Blase antippen zeigt, wo es geht. Ideen und zwei kleine Geschichten stehen als Reiter in der Landkarte, siehe „Spielideen und Geschichten“. |
| Auto und Bus (fahrzeuge) | Garage rechts neben dem Garten. Figuren ins Auto setzen und losfahren, Auto waschen und anmalen. |
| Fotos (album) | Kamera-Knopf oben rechts: das Foto fliegt ins Familienbuch. Sticker sammeln. Ein Stern in der Großansicht macht ein Foto zum Favoriten; automatische Fotos verdrängen nie eigene. |
| Nachbarn, Stadt, Kita, Oma und Opa (nachbarn, stadt, kita, grosseltern) | Nachbarhaus einrichten, in der Stadt einkaufen (Kundschaft antippen: sie wird eine echte Figur und kommt wieder), Kinder in die Kita bringen und abholen, Oma und Opa besuchen (Bratäpfel, Schaukelstuhl). |
| Berufe (berufe) | Job-Tafel im Flur: Beruf aussuchen, werktags zur Arbeit, abends mit Lohn und Mitbringsel zurück. |
| Musik und Verkleiden (musik, verkleiden) | Xylophon, Klavier, Trommel antippen, Discokugel an. Verkleidekiste, Frisiersalon und Schminktisch. |
| Feiern (party, feste) | Geburtstag mit Torte und Geschenken, Stopptanz. Eierfest, Sommerfest, Laternenfest und Lichterfest kommen von selbst. Eine Christbaumkugel in der Hand hängt die Figur nach einer Weile an den Baum oder legt sie zurück in die Kugelkiste (auch: Figur mit Kugel auf die Kiste ziehen); eine Medaille hängt sie sich um (seit `hd-8`). |
| Freunde (freunde) | Freundeskinder kommen zum Spielen und Übernachten: Kissenburg, Kino, Zelt mit Taschenlampe. Die Pinnwand antippen: drei Gesichter, eins antippen lädt genau diesen Freund ein. Kita-Freunde sind dieselben Kinder. |
| Abends (sternenhimmel) | Gute-Nacht-Ritual, Vorlesen, Sternenprojektor und Sternschnuppen. |
| Basteln (basteln) | Staffelei antippen und mit dem Finger malen, das Bild hängt dann im Rahmen. Knete, Perlen, Pappkarton-Rakete. Alle eigenen Bilder stehen im Bilderbuch, auch ohne Platz an der Wand; ein Original verschwindet nie von selbst. |
| Ausflüge (strand, bauernhof) | Am Strand Sandburgen bauen und Flaschenpost finden, auf dem Ponyhof das Pony bürsten, Hühner füttern, Eier sammeln. |
| Zoo (zoo) | Streichelgehege, Giraffe füttern, Elefantendusche, Robbenshow, Pinguine und Affen. Figur antippen und Tierpfleger spielen. |
| Jahrmarkt (jahrmarkt) | Karussell, Riesenrad und Autoscooter (fahren von selbst), Zuckerwatte, Luftballons, Entenangeln und Dosenwerfen. Abends leuchten die Lampions. |
| Bücherei und Museum (buecherei) | Bilderbücher aus dem Regal anschauen, Vorlesen auf dem Kissenberg, Puppenbühne. Im Museum ein freundlicher Dino, Kristalle und ein Globus. Ein Buch darf mit nach Hause. |
| Hügel und Teich (ausflug) | Je nach Jahreszeit rodeln, Schneemann bauen, im Laub toben oder Blumen pflücken. Picknick, Drachen steigen lassen, Enten und Frosch am Teich. |
| Wald (wald) | Igel, Eichhörnchen, Reh und Eule entdecken, Zapfen und Blätter sammeln und daraus basteln, über den Baumstamm balancieren. |
| Schwimmbad (schwimmbad) | Umziehen in der Kabine, Planschbecken mit Elefantenrutsche, große Rutsche, Wellenbecken und Ringe tauchen. |
| Baustelle (baustelle) | Bagger, Kran und Mischer antippen, Ziegel einmauern. Das Haus wächst jeden Tag ein Stück, bis es fertig ist. |
| Bahnhof (bahnhof) | Der Zug kommt und fährt ab. Figur in den Zug ziehen: die Zieltafel geht auf, Ort antippen und mitfahren. Während der Fahrt antippen: Zug winkt und hupt, die Kuh muht, der Fluss plätschert, der Tunnel funkelt. Der Pfeil zurück beendet die Fahrt. Siehe „Zug“. |
| Schloss (schloss) | Thron, Kronkissen, Kutsche mit Pony, Ball auf der Tanzfläche. Im Schloss tragen alle Krone und Gewand. |
| Kegeln (kegeln) | Kegelbahn im Keller oder aus der Kiste: Kugel rollen lassen, alle Neune geben Konfetti, zu zweit abwechselnd. |
| Spielzeug (spielzeug) | Eisenbahn mit Tunnel, Murmelbahn, Teeparty mit Teddy und Hase, Puppenwagen, Kreisel und Rakete aus der Kiste. |
| Turnen und Toben (sport) | Trampolin, Turnmatte, Hula-Hoop, Springseil, Kletterwand und Ballspiele aus der Kiste. Morgens turnt die Familie. |
| Puppentheater (buehne) | Bühne mit Vorhang, fünf Handpuppen und Zuschauerbank. Figuren spielen vor, alle klatschen. |
| Möbelstile (wohnstile) | In der Kiste unter „Stile“: Schloss, Wald, Meer, Weltraum, Bauernhaus und Bonbon. Drei Möbel eines Stils im Zimmer funkeln und bekommen Wimpel. |
| Träume (traeume) | Über Schlafenden schweben Traumwolken mit Bildern vom Tag. Wolke antippen und den Traum ansehen; Tippen in den Traum zaubert kleine Reaktionen, jede Traumwelt eine andere. Morgens wird er erzählt. |
| Krabbeltiere (krabbeltiere) | Marienkäfer, Bienen, Falter und Schnecken im Garten. Antippen zeigt sie ganz groß (auch direkt, ohne Figur), mit der Becherlupe entdecken. |
| Eiswagen (eiswagen) | An warmen Tagen klingelt der Eiswagen im Garten. Sorte antippen, alle bekommen eine Waffel. Manchmal kommt der Ballonmann oder der Seifenblasenmann. Ein abgestellter Luftballon fliegt am nächsten Tag davon, siehe „Aufräumen“. |
| Post (post) | Die Postbotin radelt zum Briefkasten und bringt Bilderkarten und Päckchen, manchmal eine persönliche Antwort. Figur mit einem gemalten Bild zum Briefkasten ziehen: es wird verschickt, eine Dankeskarte kommt zurück. Morgens fliegen liegen gebliebene Karten funkelnd ins Familienbuch (die zwei neuesten im Haus bleiben liegen), siehe „Aufräumen“. |
| Vogelstimmen und Natur (natur) | Zu Hause, im Anbau und bei den Nachbarn: morgens ein Vogelchor, mittags ruhig, abends die Amsel, im Sommer Bienen und nachts Grillen, im Winter fast still. Bei Regen tropft es, danach singt die Amsel. Im Haus leiser, wie durchs Fenster. Elternschalter „Vogelstimmen und Natur“. |
| Freizeit-Orte (freizeitorte) | Acht Orte auf der Landkarte: Campingplatz, Tierheim, Ferienhotel, Atelier, Wochenmarkt, Werkstatt, Kino und Flughafen, siehe „Freizeit-Orte“. |
| Schnupfen (schnupfen) | Selten (eher im Herbst und Winter, nie Babys) hat eine Figur eine rote Nase, schnieft kleine Wölkchen und niest weich ins Taschentuch. Es hilft eine Tasse Tee (Teekanne auf dem Herd antippen, Tasse auf die Figur ziehen), Bett oder Sofa mit Kuscheldecke, Kuscheln oder die Praxis in der Stadt. Große bringen Tee (läuft das Kind weg, gehen sie hinterher). Ein Kind mit Schnupfen bleibt an dem Tag daheim statt in der Kita (auch wenn es mittags wieder gesund ist) und wird dort umsorgt; Große mit Schnupfen gehen trotzdem arbeiten (seit `hd-8`). Nach höchstens einem Spieltag ist er von selbst vorbei. Kein Fieber, keine Medizin. Elternschalter „Schnupfen“: Selten oder Nie. |

Die Bedürfnisse sind Hunger (Apfel), Müdigkeit (Mond), Spaß (Stern) und Sauberkeit (Tropfen). Wird eines knapp, erscheint eine Gedankenblase. Werte fallen nie unter 5, und nichts geht kaputt.

**Aufräumen (seit `aufr-1`).** Kleinkram, der herumliegt, verschwindet nicht, er wird weggeräumt. Das Kind findet alles
wieder.

| Was | Wie |
|---|---|
| Spielzeugkiste | Die blaue Spielkiste im Wohnzimmer (Grundhaus, Tag `spielkiste`). Liegt etwas darin, schaut ein Häufchen mit Teddy, Ball und Klotz heraus, der Deckel liegt obenauf. Antippen öffnet eine Bildtafel: je Ding eine Kachel, das Neueste zuerst. Liegen mehrere gleiche darin, zeigen bunte Perlen die Menge (keine Ziffern). Kachel antippen: Die Tafel geht zu, das Ding hüpft mit „pop“ neben die Kiste. Bilderrahmen und andere Wanddinge suchen eine freie Wandstelle im Zimmer; gibt es keine, wackelt die Kachel. |
| Selbst einräumen | Ein Ding (Ball, Teddy, Strauß, Laterne, Zauberstab, Rahmen …) auf die Kiste ziehen: „plopp“, es funkelt, die Kiste wackelt. Eine Figur mit so einem Ding in der Hand auf die Kiste ziehen legt ihr Hand-Ding hinein. |
| Morgens | Über Nacht räumt jemand auf: Im Zuhause (mit Anbau-Zimmern) bleiben die 8 neuesten Dinge liegen, der Rest kommt in die Kiste. Was die Familie anderswo liegen gelassen hat, kommt heim in die Kiste. Essen geht still „zurück in den Kühlschrank“. Möbel, Geschenke, Pakete und Koffer bleiben stehen, ebenso Bilder an der Wand. |
| Volles Haus | Ist ein Zimmer voll (120 Dinge je Ort), legt das Haus beim Kaufen, Auspacken oder Basteln erst das älteste herumliegende Ding in die Kiste. Klappt es trotzdem nicht, wackelt die Kachel mit einem leisen „nein“, und keine Münze geht weg. |
| Postkarten | Liegen gebliebene Karten fliegen morgens funkelnd ins Familienbuch, Seite „Postkarten“ hinter Fotos und Stickern (die zwei neuesten im Haus bleiben liegen, unterwegs vergessene kommen alle). Je Motiv eine Karte, ab zwei ein Stapel mit Perlen. Karte antippen: Sie hüpft wieder heraus. |
| Luftballons | Ein abgestellter Ballon bleibt einen Tag. Ab dem nächsten Tag (8 bis 18 Uhr) löst er sich, wenn man zuschaut, und steigt langsam wippend davon; Figuren in der Nähe winken. Ungesehen ist er am übernächsten Morgen still weg. Ein bis drei Tage später bringt die Post eine Karte mit dem Ballon. Ballons in der Hand bleiben. |
| Schlafsäcke und Rahmen | Die Schlafsäcke der Gäste gehen mit den Gästen weg. Geschenkte und gekaufte Schlafsäcke sind Kram wie ein Ball. Im Zuhause hängen höchstens 6 gemalte Bilder; ein siebtes legt das älteste in die Kiste, von dort lässt es sich wieder aufhängen. |
| Elternmenü | „Kram in die Spielzeugkiste“ räumt sofort alles ein, was herumliegt, und sagt, wie viel („12 Dinge liegen jetzt in der Spielzeugkiste.“ oder „Es liegt nichts herum.“). |

In der Kiste haben höchstens 60 Dinge Platz. Darüber gibt zuerst das älteste doppelte Ding eins ab, sonst fällt das
älteste weg (nur im Protokoll `PS.Kiste.log()`, nie als Meldung). Jedes Spiel hat seine eigene Kiste.

**Landkarte (seit `orte-1`).** Die Ortsleiste links mit den bunten Punkten hat ein Kind nicht verstanden. Sie ist
jetzt weg (die Ansicht ist dadurch etwas breiter), alles geht über einen großen Knopf in der Knopfreihe unten links.

| Was | Wie |
|---|---|
| Knopf Landkarte | Ganz links unten, größer als die anderen Knöpfe (Tippfläche am Handy quer etwa 50×56 CSS-Pixel, am Tablet über 80). Antippen öffnet die Landkarte, noch einmal antippen schließt sie. Solange sie offen ist, ist der Knopf gelb. Es gibt ihn ab zwei Orten, nicht auf dem Startbildschirm und nicht beim Familie gründen. |
| Landkarte | Eine Bildtafel mit zwei Reihen: je Ort ein großes Bild mit Namen, Zuhause immer als erstes (mit der Dachfarbe des Spiels), auch die Freizeit-Orte. Wischen oder die Pfeile unten blättern. Der Ort, der gerade zu sehen ist, hat einen gelben Rahmen. Oben steht die aktive Figur, falls eine ausgewählt ist. |
| Reiter (seit `hd-7`) | Oben über der Karte: Orte (Karte), Familie (Porträts antippen, um eine Figur auszuwählen und zu ihr zu schauen; Koffer bei Reisenden, letzte Kachel **HEIMHOLEN**), Zusammen reisen (Figuren am angezeigten Ort sind zunächst ausgewählt, Porträts an- und abwählen, **LOS** öffnet die Orte, Ort antippen: alle Gewählten reisen zusammen), Ideen (Wunschstern), Geschichten (Buch) und zusätzliche Reiter der Packs. Früher hieß das der Familien-Kompass und hatte einen eigenen Knopf. Im Schick-Modus gibt es nur die Orte. |
| Wer ist wo | Unten in jedem Bild stehen kleine Köpfe der Figuren, die dort sind (Familie, Oma und Opa, Nachbarn; keine Gäste und Kita-Kinder, niemand, der gerade unterwegs ist). Mehr als 4: oben rechts ein grünes Plus mit Perlen, eine Perle je weiterer Figur. Ein Pfötchen oben links heißt: Ein Tier ist dort. |
| Hinschauen | Ohne aktive Figur den Ort antippen, bei aktiver Figur zusätzlich **ANSCHAUEN** wählen. Nur die Kamera wechselt. Die Auswahl endet; jeder Ort merkt sich, wohin man zuletzt geschaut hat. Zuhause antippen, während man im Keller, auf dem Dachboden oder im Baumhaus ist, führt ins Haus; zu Hause führt es reihum in diese Räume. |
| Nach Hause | Ist ein anderer Ort als das Zuhause zu sehen, trägt der Kartenknopf unten links ein rundes Abzeichen mit dem eigenen Haus. Landkarte → Zuhause → gegebenenfalls **ANSCHAUEN** bringt die Ansicht zurück. **HEIMHOLEN** im Reiter Familie schickt die verfügbaren Familienmitglieder tatsächlich zu ihren eigenen Wohnorten; abwesende Figuren werden nicht zwangsweise zurückgeholt. Lang drücken gibt es nicht. |
| Hinschicken | Figur antippen, Landkarte öffnen, Ort wählen, **HIERHIN**. Oder **GEMEINSAM** wählen, weitere Mitreisende hinzufügen (erst einmal ist nur die ausdrücklich gewählte Figur ausgewählt), **LOS**. Alternativ wie früher eine Figur oder ein Tier auf den Kartenknopf ziehen und das Zielbild antippen. Bei erfolgreichem Auftrag endet die Auswahl. Die Kamera folgt der geschickten Figur bei der Ankunft, wenn du nicht inzwischen bewusst woanders weiterspielst. |
| Abwählen und Rückmeldung | Erneutes Antippen der Figur, Kreuz neben dem Porträt oder **ABWÄHLEN** in der Reiseauswahl. Wer unterwegs ist, hat im Familien-Reiter einen Koffer; die verfolgte Figur erhält zusätzlich Ziel- und Ankunftshinweise. Wenn eine Reise nicht möglich ist, bleibt die Figur an ihrem Ort, und die Oberfläche erklärt den Grund, statt sie heimlich zu verschieben. |
| Wackeln | Macht sich jemand allein auf den Weg (Ausflug, Arbeit, Kita), wackelt der Knopf kurz. |
| Eltern | Im Elternmenü unter „Spielweise & Zeit“: „Ortsleiste links zeigen“ (Standard aus). An: die alte Leiste links wie früher, mit kleinen Köpfen statt der Punkte; der Knopf Landkarte bleibt. |

**Möbel-Schloss (seit `orte-1`).** Die Eltern: „Möbel lassen sich zu schnell verschieben, wenn alles richtig hingestellt
ist. Das Kind wollte den Opa verschieben, der sitzt im Auto und geht nicht raus.“

| Was | Wie |
|---|---|
| Knopf | Vorhängeschloss in der Knopfreihe unten links, nach der Möbelkiste. Antippen schaltet zwischen zu und offen. Tippfläche am Handy quer etwa 49×51 CSS-Pixel. Nicht auf dem Startbildschirm und nicht beim Familie gründen. |
| Zu (Standard) | Möbel und alles Feste lassen sich nicht ziehen. Versucht es das Kind, wackelt das Möbel und über ihm funkelt kurz ein kleines Schloss; der Finger schiebt dann die Ansicht. Antippen geht wie immer. Figuren, Tiere und kleine Dinge (Spielzeug, Hand-Dinge, Kram der Spielzeugkiste) lassen sich immer ziehen. |
| Offen | Möbel ziehen wie früher, auch auf die Möbelkiste (wegräumen). |
| Möbelkiste | Was das Kind aus der Möbelkiste holt, fällt wie bisher in die Bildmitte und lässt sich auch bei geschlossenem Schloss hinstellen: eine Minute lang, jedes Absetzen verlängert die Minute. |
| Herausziehen | Immer, ob zu oder offen: Ziehen an einem Möbel, das jemand benutzt (Auto, Sofa, Bett, Wanne, Schaukel, Kleiderschrank …), fasst die Figur; was sie tat, endet sanft. Ursache beim Opa: Im Auto ist die Figur unsichtbar (das Auto malt die Köpfe), der Finger fand sie nie; in der Garage traf er die Garage (sie liegt über dem Auto) und zog sie weg, Opa blieb sitzen. |
| Spielstand | Je Spiel (`S.ext.kern.moebelFrei`, nur solange offen). Neue Spiele und alte Spielstände: zu. „Möbel zurück an ihren Platz“ im Elternmenü wirkt wie bisher. |
| Elternmenü (seit `hd-7`) | „Möbel-Schloss zu“ unter Spielweise & Zeit ist derselbe Schalter wie der Knopf, für das laufende Spiel (der „einfache Möbel-Schutz“ der lebendigen Puppenstube; eine zweite Sperre gibt es nicht). |
| Ein Schritt zurück (seit `hd-7`) | Nach einer Verschiebung steht unten links hinter den Knöpfen ein Rückwärtspfeil. Er stellt nur die letzte reine Verschiebung zurück, nichts Neues, Weggeräumtes oder Verschenktes. Ist das Schloss zu, gibt es ihn für Möbel nicht (für Spielzeug und Dinge schon); geht es wieder auf, ist er wieder da. |
| Garage | Steht das Auto bei offenem Tor in der Garage, gehört seine Fläche dem Auto: Antippen hupt (mit Figuren darin geht die Zieltafel auf), Ziehen fasst die Figur darin. Dach antippen schließt das Tor, geschlossenes Tor antippen öffnet es. Ein Auto, das gerade unterwegs ist, lässt sich am alten Platz nicht mehr greifen. |

**Musik-Knopf (seit `final-1`).** Oben rechts nach Ton, Tag/Nacht und Kamera sitzt eine Note. Antippen öffnet eine
Bildtafel ohne Text; sie bleibt offen, damit das Kind mehrere Kacheln ausprobieren kann.

| Kachel | Was passiert |
|---|---|
| Durchgestrichene Note | Ruhige Musik und Radio aus. Geräusche, Stimmen und Vögel bleiben. |
| Pfeil | Das nächste Stück, reihum. |
| Ein Bild je Stück | Sonnenaufgang, Haus in der Sonne, Blume, Regenwolke, Abendhimmel, Spieluhr, schlafender Teddy, Mond über dem Wald, Stern, Bett mit Nachtlicht. Das Stück beginnt sofort (0,3 s Übergang), spielt einmal, auch in der sonst stillen Nacht, danach gilt der normale Ablauf. Darf gerade keine Musik laufen (Ton aus, Eiswagen, Fest, lauter Ort), wartet die Wahl. |
| Radio | Radio im gezeigten Ort, sonst zu Hause, an oder aus. Gibt es keins, ist die Kachel blass und wackelt. |
| Vogel | Vogelstimmen (Pack natur) an oder aus. |
| Lautstärke | 1 bis 3 Balken: leise, mittel, laut. Das ist die Einstellung „Musik“ im Elternmenü (Leise 50 %, Mittel 75 %, Laut 100 %); sie gilt für ruhige Musik, Titelmusik und Radio. Steht sie dort auf Aus oder Sehr leise, macht der erste Tipp Leise. |

Gelb umrandet ist, was gerade gilt. Nie zwei Musiken zugleich: Ein Stück schaltet das Radio aus, das Radio blendet
die ruhige Musik aus. Eltern: „Musik-Knopf für das Kind“ (Standard an) im Elternmenü bei der ruhigen Musik; dieselben
Einstellungen wie dort, die Lautstärke ist „Musik“ unter Ton, Grafik & Komfort (seit `hd-7` nur noch eine).

**Mädchen oder Junge (seit `final-1`, plan/08).** Jede Figur kann Mädchen/Frau/Oma oder Junge/Mann/Opa sein, oder
offen bleiben (alte Figuren, fremde Gäste). Es ist eine Selbstbeschreibung, keine Rolle: Jede Figur macht alles, jede
Frisur, jedes Outfit, jeder Bart ist für alle wählbar, keine Farbe nach Geschlecht.

| Was | Wie |
|---|---|
| Aussehen | Mädchen und Frauen haben zwei kleine Wimpern je Auge in der Augenfarbe, auf allen Stufen außer Baby: im Spiel, im Baukasten, auf dem Titel-Familienfoto, an der Familienwand und auf den Köpfen der Spielauswahl. |
| Baukasten | Reiter gleich nach der Lebensstufe: zwei große Köpfe der eigenen Figur, einmal mit Wimpern und Mädchen-Frisur, einmal ohne und mit kurzem Haar. Umschalten schlägt einmal eine Frisur und die Stimme vor, alles bleibt frei änderbar. |
| Würfel | Behält, was gewählt ist (Lebensstufe, Mädchen/Junge), und würfelt den Rest passend zum Alter (Tabelle `ALTER` im Familienbuch): graues Haar und Oma-Dutt nur bei Senioren, Babys kurzes Haar, Bart ab erwachsen, höchstens eine Brille. Ist Mädchen/Junge nicht gewählt, 50/50. |
| Stufenwechsel | Was nicht zum Alter passt, wird sanft ersetzt und kommt beim Zurückwechseln wieder (Opa → Kind → Opa ergibt denselben Opa). |
| Spielstände | Startfamilie: Mama w, Papa m, Kind w; Oma w, Opa m. Alte Stände: mama/papa und Oma/Opa bekommen es beim Laden, alle anderen bleiben offen. Neugeborene werden zufällig (gleicher Seed, gleiches Ergebnis). |

**Bärte (seit `final-1`).** Erwachsene und Senioren können fünf Bärte tragen: Vollbart, Stoppeln, Schnurrbart,
Kinnbart, Koteletten. Im Baukasten gibt es dafür den letzten Reiter „Bart“ (nur ab erwachsen) mit „kein Bart“ und den
fünf Stilen, jede Kachel als großes Gesicht der eigenen Figur. Der Bart hat die Haarfarbe, beim grauen Opa also grau,
und dreht sich mit dem Gesicht. Kinder bekommen nie einen Bart, auch nicht aus alten Spielständen oder beim
Stufenwechsel (er kommt beim Zurückwechseln wieder). Der Würfel gibt Männern ab erwachsen etwa zu 60 % einen Bart,
von Hand darf jede erwachsene Figur einen wählen. Alte Spielstände mit Bart laden als Vollbart; Fotos im Album
behalten den Stil. Dazu: Kinderstimmen passen zum Alter (Baby 420, Kleinkind 380, Kind 320, Teen 280 Hz).

**Kein Kind allein (seit `final-1`).** Kinder (Baby, Kleinkind, Kind) gehen nie von selbst allein irgendwohin, nur mit
einer Großen; tagsüber dürfen sie zu einer Großen ihrer Familie, die schon dort ist (zu Papa auf den Hügel). Was das
Kind selbst befiehlt, geht immer.

| Was | Wie |
|---|---|
| Nachts | Ab der Dämmerung und von 21 bis 6 Uhr startet niemand einen Ausflug, nur den Heimweg. Wer nachts wach ist, bummelt drinnen und schaltet nichts Lautes an. |
| Abholen | Ist ein Kleines woanders ohne Große, kommt eine Große aus seinem Zuhause dazu; abends bringt sie es heim. Ein Baby allein holt nach wenigen Sekunden die Familie ab (nach einer Minute kommt es funkelnd durch die Haustür). Sind Kleine daheim allein, kommt eine Große zurück. |
| Babys | Reisen immer auf dem Arm einer Großen; fehlt sie, winkt das Baby und bleibt. Auf dem Arm höchstens etwa 25 Spielsekunden, dann in Laufgitter, Spieldecke, Wagen oder nachts in die Wiege (fehlt eine, steht gratis eine da). Wer ein Baby trägt, kann es auch füttern, wickeln, wiegen. |
| Kita | Bringen und Abholen klappen, auch mit Ausflügen aus. Kinder gehen nie allein heim, die Fachkraft wartet und bringt sie ab 18 Uhr notfalls selbst. |
| Gäste | Zählen nicht als Aufsicht und gehen ab 18:30 heim (vor 20 Uhr), Gastkinder mit einer großen Gastfigur. Die letzte Große bei Kindern zieht im Familienbuch nicht aus. |
| Betten | Fehlt ab der 4. Person ein Bett, schläft sie auf dem Sofa oder einer Decke am Boden und ist morgens ausgeschlafen. Die Möbelkiste zeigt dann zuerst Kinderbett und Doppelbett. |
| Tiere, Türen | Weggeschickte Tiere laufen mit der Familie heim oder tapsen nachts allein heim. Große Möbel landen nie auf Haus- oder Gartentür. |
| Hand-Dinge | Ein Ding mit Wirkung (Spielzeug, Essen) wird nach einer Weile benutzt und dann einem Kind geschenkt oder funkelt weg; eine volle Hand tauscht das alte Ding gegen das neue. |
| Regie (seit `hd-7`) | Ist die Regie an, wartet die Familie: Niemand holt ab, ruft heim oder setzt ein Baby vom Arm ab, kein Kleines kommt durch die Haustür, die Uhr steht (Gäste gehen trotzdem wie gewohnt). Befehle des Kindes gelten weiter; ein allein losgeschicktes Baby trägt eine Große. Nach der Regie beginnen die Zeiten der Aufsicht von vorn. |

**Übernachten (seit `final-1`).** Schickt das Kind Oma zu uns, klingelt sie und wird begrüßt; ist es Abend, bleibt sie
über Nacht. Schickt es die Kinder zu Oma, bleiben sie abends dort, wenn Oma oder Opa da sind. Abends eine Figur auf
ein Bett, Sofa oder einen Schlafsack in einem fremden Zuhause ziehen heißt „schlaf hier“. Gäste schlafen in einem Bett,
das kein Bewohner braucht, sonst im eigenen Schlafsack; Mama, Papa, Kind, Oma und Opa behalten immer ihr Bett. Ein
kleines Schlafsack-Symbol schwebt über dem Kopf, solange der Gast bleibt. Morgens frühstückt der Gast mit und geht
gegen 11 Uhr heim, Kinder nur mit einer Großen (abgeholt oder von Oma gebracht). Koffer antippen heißt „noch eine
Nacht“ (höchstens 3). Elternschalter „Übernachten (Oma bei uns, Kinder bei Oma)“, Standard an.

**Zug (seit `final-1`).** Zieht das Kind eine Figur (oder ein Tier) auf den Zug oder aufs leere Gleis, geht die
Zieltafel auf: dieselben Ortsbilder wie auf der Landkarte, mit Köpfen, wer dort ist, Zuhause zuerst. Das aktuelle Ziel
ist gelb umrandet und trägt ein rotes Zugfenster mit dem Kopf der Figur. Kachel antippen setzt das Ziel; Zumachen
ohne Wahl fährt zum gelben Ziel. Der Zug wartet, solange die Tafel offen ist. Wer schon drin sitzt, fährt zum Ziel, das
bei der Abfahrt gilt; nach der Fahrt steht die Kamera bei den Angekommenen. Hängt eine Figur am Finger, kommt der Zug,
der Schaffner hebt die Kelle und die Türen leuchten. Nach einer Fahrt zeigt der Zug „nach Hause“, bis das Kind neu
wählt. Fahren bleibt gratis.

**Dinge (seit `final-1`).** Der Verkaufsstand bekommt Ware nur vom Kind (Figur mit dem Ding hinschicken oder
hinziehen); Antippen holt die Ware funkelnd zurück. Was über die Möbelkiste gekauft ist, fällt vom Wunschzettel und
kostet nie wieder etwas. Badeenten bleiben nach dem Bad neben der Wanne. Die Post holt nur, wer beim Briefkasten wohnt;
Postkarten von Gästen kommen ins Album. Gäste, Nachbarn und Passanten sehen passend zum Alter aus.

**Nahansicht, Regie, Einführung (seit `hd-7`, plan/10).** Neben dem Zahnrad unten rechts sitzen zwei kleine Knöpfe
(mit dem Familienbuch, nicht auf dem Startbildschirm und nicht beim Gründen).

| Was | Wie |
|---|---|
| Lupe (Nahansicht) | Antippen: die Welt 2× größer, um die ausgewählte Figur; Knöpfe und Bildtafeln bleiben gleich groß. Wischen schiebt in beide Richtungen, die Ansicht folgt der Figur. Noch einmal antippen: Übersicht. Ein anderer Ort, eine Bildtafel oder ein Modus beginnt immer in der Übersicht. |
| Regieklappe (Regiemodus) | Antippen schaltet die Regie an (gelb) oder aus. Die Kalenderuhr steht, die eigene Familie tut nichts von selbst und wird nicht hungrig oder müde; was das Kind befiehlt, dauert wie sonst. Wer unsichtbar bei der Arbeit war, kommt zurück. Gäste und Nachbarn spielen weiter. Auch die Aufsicht schickt niemanden los (siehe „Kein Kind allein“). Elternmenü: „Regiemodus“ (Standard aus). |
| Ein Schritt zurück | Nach dem Verschieben eines Möbels oder Dings erscheint unten links ein Rückwärtspfeil. Antippen stellt nur die letzte reine Verschiebung zurück (Zustände wie Licht oder Essen bleiben, die Zeit läuft nicht zurück). Ist das Möbel-Schloss zu, gibt es den Pfeil für Möbel nicht. |
| Bild-Einführung | Beim ersten Spielen drei Bildkarten (Figur antippen, ein Ziel antippen, Figur hinziehen) mit einer Hand, die es vormacht; die Welt wartet. Weiter-Pfeil, Haken, oben rechts überspringen. Elternmenü: „Erste Schritte beim Spielen anzeigen“. |
| Hochformat | Ein Bild zeigt, dass man das Tablet drehen soll; das Spiel wartet, Finger zählen nicht. |
| Tastatur-Hilfe | Der kleine Tastatur-Knopf unten in der Mitte erscheint nur mit der Tastatur (Tab, wie ein Sprunglink; zum Vorlesen immer da) und öffnet eine Hilfe für Eltern und Tastatur: Ort, Figur, Gegenstand und Tier aus Listen wählen, Ansicht schieben, Nahansicht, Regie, Tag/Nacht. Auf dem Tablet sieht das Kind ihn nicht. |

**Spielideen und Geschichten (seit `hd-7`, Paket charakter).** Freiwillig, ohne Fristen und ohne Belohnungsdruck.

| Was | Wie |
|---|---|
| Wunschblase | Antippen zeigt, wo der Wunsch erfüllbar ist: Die Ansicht schwenkt hin, es funkelt. |
| Ideen | Reiter mit dem Wunschstern in der Landkarte: Bildkarten, was die ausgewählte Figur gern täte. Antippen gibt ihr den Wunsch als Blase, sonst nichts. |
| Geschichten | Reiter mit dem Buch in der Landkarte: Picknickausflug (zum Hügel, Picknick, Foto) und Pfannkuchenessen (backen, Essensglocke, essen). Jedes Bild ist ein Schritt, der nächste ist gelb; Antippen zeigt, wo es weitergeht. Weiter geht es nur mit echten Spielhandlungen, der Pfeil bricht ab. |

**Freizeit-Orte (seit `hd-7`, Paket `freizeitorte`).** Acht weitere Orte auf der Landkarte, jeder mit Eingangstür
nach Hause und Dingen zum Antippen und Benutzen.

| Ort | Was es gibt |
|---|---|
| Campingplatz | Zusammen am Feuer sitzen, picknicken und im Zelt übernachten. |
| Tierheim | Freilaufende Tiere kennenlernen, füttern, bürsten und mit dem Paket haustiere adoptieren. |
| Ferienhotel | Gepäck abholen, einchecken, im Familienzimmer übernachten, frühstücken, im Pool spielen und zum Strand gehen. |
| Atelier | Malen, Bilder ausstellen, töpfern und die fertige Vase mitnehmen. |
| Wochenmarkt | An den Ständen Gemüse und Blumen in den Korb legen, Waren verkaufen und daheim auspacken. |
| Werkstatt | Fahrrad reparieren, Spielzeug bauen, Auto waschen. |
| Kino | Ein Filmplakat antippen und mit Popcorn im abgedunkelten Saal zusammen zuschauen. |
| Flughafen | Koffer, Check-in, Kontrolle, Wartende, Flugtreppe, Sitzwahl im Flugzeug, Landung und Gepäckausgabe an vier Zielen. |

**Elternmenü (seit `hd-7`).** Oben „Weiterspielen“ und ein Suchfeld, darunter die Spielweisen und aufklappbare
Gruppen: Spiele & Sicherung, Spielweise & Zeit, Ton, Grafik & Komfort, Familie, Gefühle & Besuch, Haus, Garten &
Einrichten, Spielen, Basteln & Feste, Reisen & Ausflugsziele, Weitere Inhalte, Technische Informationen. Die
Rückmeldung steht unten und bleibt sichtbar.

| Was | Wie |
|---|---|
| Spielweisen | „Ruhige Puppenstube“ (Regie, keine Termine, seltene Überraschungen, alles gratis), „Familienalltag“ (Zeit, Arbeit, Kita, sanftes Geld, ab und zu Besuch), „Viel entdecken“ (viele Besuche, Feste und Ausflüge, Möbel gratis). Sie ändern nur Einstellungen, nie Spiele oder Pakete. |
| Lautstärken | Musik (dieselbe wie die Balken des Musik-Knopfs, Vorgabe Leise), Umgebung und Natur, Spielgeräusche und Stimmen (je Aus bis 100 %). Der Ton-Knopf oben rechts schaltet weiter alles stumm. |
| Möbel-Schloss | „Möbel-Schloss zu“: derselbe Zustand wie der Knopf, je Spiel (nicht beim Gründen und ohne Spiel). |
| Über die Puppenstube | Kurzer Text (kostenlos, ohne Werbung und Käufe), Knopf „Unterstützen auf Ko-fi“ (https://ko-fi.com/maximiliankaiser, öffnet den Browser) und Link zu Quellcode und Lizenz. Nur hier im Elternmenü, nie im Kinderbereich, keine Hinweise oder Popups im Spiel. |

## Pakete

Jedes Paket lässt sich im Elternmenü abschalten (außer Grundhaus und Katze). Stand `hd-7`: Kern und 60 Pakete, dazu die Abstimmung. Die Grafik eines Pakets liegt in `src/packs/NN-<id>/art/` (bei Ein-Datei-Paketen im gleichnamigen Ordner neben der `.js`).

| Paket | Datei | Inhalt |
|---|---|---|
| grundhaus | `src/packs/00-grundhaus/` | Haus, Möbel, Posen, Startfamilie (Kernpaket) |
| katze | `src/packs/01-katze.js` | Katze mit Körbchen (Kernpaket) |
| kochen | `src/packs/10-kochen.js` | Küche: Herd, Ofen, Rührschüssel, Toaster, Mixer, Rezepte mit Zutaten anderer Pakete |
| haushalt | `src/packs/11-haushalt.js` | Waschmaschine, Wäscheleine, Dusche, Staubsauger, Flecken, Zähneputzen |
| musik | `src/packs/12-musik.js` | Instrumente, Mikrofon, Discokugel, Tanzen |
| verkleiden | `src/packs/13-verkleiden.js` | Verkleidekiste, Frisiersalon, Schminktisch |
| basteln | `src/packs/14-basteln.js` | Malen an der Staffelei, Bilderrahmen, Knete, Perlen, Pappkarton |
| wasserspass | `src/packs/15-wasserspass.js` | Planschbecken, Rasensprenger, Wasserrutsche, Schaumbad |
| sternenhimmel | `src/packs/16-sternenhimmel.js` | Abendritual, Vorlesen, Projektor, Sternschnuppe, Eule |
| baumhaus | `src/packs/17-baumhaus.js` | Baumhaus am Gartenbaum als eigener Ort (Gruppe Zuhause) |
| fahrzeuge | `src/packs/18-fahrzeuge.js` | Garage mit Familienauto, Fahrten zu anderen Orten, Bus, Kinderfahrzeuge |
| kegeln | `src/packs/19-kegeln.js` | Kegelbahn (im Keller von ausbau oder aus der Kiste), Kegeln zu zweit |
| haustiere | `src/packs/20-haustiere.js` | Hund, Hase, Fische; Ball, Gassi, Baden |
| wetter | `src/packs/21-wetter/` | Wetter und Jahreszeiten, Wetterhäuschen, Kalender, Schneemann |
| garten | `src/packs/22-garten.js` | Gemüsebeet: säen, gießen, ernten |
| ausflug | `src/packs/23-ausflug/` | Ort Hügel und Teich: Rodeln, Schneemann, Laub, Blumenwiese, Picknick, Drachen, Angeln |
| zauber | `src/packs/24-zauber.js` | Feentür, Mondblume, Zauberstab, Wunschbrunnen, Regenbogenpony |
| wald | `src/packs/25-wald/` | Ort Wald mit Waldtieren, Fundstücken, Basteleien und Bach |
| spielzeug | `src/packs/26-spielzeug.js` | Eisenbahn, Murmelbahn, Teeparty, Puppenwagen, Kreisel, Kuscheltier |
| sport | `src/packs/27-sport.js` | Trampolin, Turnmatte, Hula-Hoop, Springseil, Kletterwand, Ballspiele |
| krabbeltiere | `src/packs/28-krabbeltiere.js` | Insektenhotel, Käfer, Bienen, Falter, Schnecke, Becherlupe |
| wachsen | `src/packs/30-wachsen/` | Babys, Wiege, Älterwerden, Geburtstage |
| kleinkind | `src/packs/31-kleinkind.js` | Krabbeln, Bauklötze, Laufgitter, Guckguck (braucht wachsen) |
| freunde | `src/packs/32-freunde.js` | Freundeskinder zu Besuch und Übernachtung |
| grosseltern | `src/packs/33-grosseltern/` | Ort Omahaus, Oma und Opa kommen zu Besuch |
| berufe | `src/packs/34-berufe.js` | Job-Tafel, Arbeitstag, Lohn |
| gefuehle | `src/packs/35-gefuehle.js` | Gefühle je Figur (Dienst `PS.Feelings`) |
| miteinander | `src/packs/36-miteinander.js` | Miteinander-Rad und Herzen |
| charakter | `src/packs/37-charakter/` | Vorlieben, Können, Wünsche (Dienst `PS.Skills`) |
| spielplatz | `src/packs/40-spielplatz/` | Ort Park mit Spielgeräten und Eiswagen |
| ausbau | `src/packs/41-ausbau/` | Dachboden, Keller, Wintergarten, zweites Kinderzimmer |
| nachbarn | `src/packs/42-nachbarn/` | Ort Nachbarhaus |
| stadt | `src/packs/43-stadt/` | Ort Stadt mit Läden |
| kita | `src/packs/44-kita/` | Ort Kita und Schule |
| strand | `src/packs/45-strand/` | Ort Strand |
| bauernhof | `src/packs/46-bauernhof/` | Ort Ponyhof mit Tieren und Hofladen |
| zoo | `src/packs/47-zoo/` | Ort Zoo mit Gehegen, Robbenshow, Kiosk und Pflegerrolle |
| jahrmarkt | `src/packs/48-jahrmarkt/` | Ort Jahrmarkt: Karussell, Riesenrad, Autoscooter ohne Lenkrad, Buden |
| buecherei | `src/packs/49-buecherei/` | Ort Bücherei und Museum, Leihbuch, Vorlesen |
| einrichten | `src/packs/50-einrichten/` | Möbelkiste und Malerrolle |
| familien-editor | `src/packs/51-familien-editor.js` | Familienbuch, Figuren bauen, Ein- und Auszug |
| besuch | `src/packs/52-besuch.js` | Klingel, Gäste, Paketdienst |
| album | `src/packs/53-album.js` | Kamera, Fotos, Sticker |
| uhr | `src/packs/54-uhr.js` | Uhr oben, Tempo, Wanduhr, Standuhr |
| geld | `src/packs/55-geld.js` | Münzen (Dienst `PS.Wallet`), Sparschwein, Verkaufsstand; „Geld aus“ im Elternmenü |
| wohnstile | `src/packs/56-wohnstile/` | Sechs Möbelstile (Reiter „Stile“ in der Kiste), Rollenspiel am Stilmöbel |
| post | `src/packs/57-post.js` | Postbotin, Bilderkarten, Päckchen, Bilder verschicken |
| party | `src/packs/60-party.js` | Geburtstagsfeier, Spiele, Geschenke |
| feste | `src/packs/61-feste.js` | Festkalender mit Jahreszeitenfesten |
| buehne | `src/packs/62-buehne.js` | Puppentheater mit Handpuppen, Vorstellungen mit Publikum |
| schwimmbad | `src/packs/63-schwimmbad/` | Ort Hallenbad mit Rutschen, Wellenbecken, Ringe tauchen |
| baustelle | `src/packs/64-baustelle/` | Ort Baustelle: Haus wächst über die Spieltage, Maschinen, Ziegel |
| bahnhof | `src/packs/65-bahnhof/` | Ort Bahnhof mit Zug, Zielwahl und Zugfahrt |
| schloss | `src/packs/66-schloss/` | Ort Märchenschloss: Thron, Kutsche, Ball, Krone und Gewand nur im Schloss |
| traeume | `src/packs/67-traeume.js` | Traumwolken über Schlafenden, Traumszenen, Traum erzählen |
| eiswagen | `src/packs/68-eiswagen.js` | Eiswagen, Ballonmann und Seifenblasenmann besuchen den Garten |
| natur | `src/packs/70-natur.js` | Vogelstimmen und Naturklänge für Orte ohne eigene Untermalung (Filter `ambient`) |
| schnupfen | `src/packs/71-schnupfen.js` | Milde Erkältung (Zustand `schnupfen:schniefig`): Tee, Bett, Sofa, Kuscheln, Praxis; Teekanne auf dem Herd |
| freizeitorte | `src/packs/72-freizeitorte.js` | Acht Orte: Campingplatz, Tierheim (pflegen, adoptieren), Ferienhotel, Atelier, Wochenmarkt, Werkstatt, Kino, Flughafen mit Ferienzielen |
| abstimmung | `src/packs/99-abstimmung.js` | Abstimmung des Integrators: Ausflugsgewichte, Besuch, Wünsche, Münzen (lädt zuletzt) |

## Spielstände

Wie bei Sims gibt es **mehrere Spiele nebeneinander**, höchstens 6. Jedes hat seine eigene Familie und sein eigenes
Haus (Plan: `plan/05-spielstaende.md`).

**Für das Kind: die Spielauswahl.** Seit `start-1` beginnt jeder Start mit dem Startbildschirm (siehe „Spielen“).
„Weiterspielen“ führt ins letzte Spiel, „Spiel wählen“ (ab zwei Spielen) in die Auswahl mit großen Bildkarten: vorn die
Köpfe der Familie im Haus, dahinter ein Bild des Hauses. Darunter steht klein der Name, der ist für die Eltern. Die
Karte des zuletzt gespielten Spiels hat einen goldenen Rahmen. Antippen startet das Spiel, es blendet aus der Auswahl
ins Haus auf. Der Pfeil oben links führt zum Startbildschirm zurück.
- **Jedes Spiel sieht anders aus** (seit `hd-3`): Unter dem Bild trägt jede Karte ein Farbband in der Farbe ihres
  Spiels (rosa, grün, blau, orange, lila, türkis; jede Farbe nur einmal). Ein neues Spiel beginnt mit einer anderen
  Familie: andere Haut, Haare, Frisuren und Kleider. Das erste Spiel hat die bekannte Familie (Mama mit langen
  braunen Haaren, Papa mit Bart, Kind mit blonden Zöpfen). So findet das Kind sein Spiel, ohne lesen zu können.
- Im Spiel öffnet der Knopf mit den zwei Häuschen (unten links neben Möbelkiste und Familienbuch) die Auswahl. Das
  Spiel wartet so lange. Der Pfeil oben links führt zurück. In den ersten 0,4 Sekunden nach dem Öffnen nimmt die Auswahl
  keinen Tipp an. So wählt ein Doppeltipp auf den Knopf nicht aus Versehen ein anderes Spiel.
- Die letzte Karte mit dem Plus beginnt ein neues Spiel. Beim ersten Tippen hüpft das Häuschen und ein grüner Haken
  erscheint. Erst der Haken führt in „Familie gründen“ (seit `start-1`; Abbrechen führt zurück in die Auswahl). Er
  wirkt frühestens 0,4 Sekunden nach dem ersten Tippen, ein Doppeltipp legt also nichts an. Auf freie Fläche tippen bricht ab. Ein anderes Spiel oder der Pfeil
  wirken sofort. Bei 6 Spielen fehlt die Plus-Karte.
- Pfeil und Haken sind auch am Handy mindestens 48 CSS-Pixel groß.
- Löschen kann das Kind nichts.

**Für die Eltern: Elternmenü, Abschnitt „Spiele“.** Dort stehen alle Spiele mit Bild, Spieltag, Zahl der Figuren im
Haus und wann zuletzt gespielt; das laufende ist markiert. Der Bildrand hat die Farbe des Bandes auf der Karte des
Kindes. Je Spiel gibt es Spielen, Umbenennen, Kopieren, Ältere Stände und Löschen. Beim laufenden Spiel ist Löschen
aus. Ein ganz kaputtes Spiel zeigt nur Ältere Stände und Löschen; es belegt einen Platz, bis es gelöscht ist.
„Neues Spiel“ legt ein **zusätzliches** Spiel an und überschreibt nichts: Seit `start-1` schließt sich das Menü und
„Familie gründen“ beginnt, Abbrechen öffnet das Menü wieder. Bei 6 Spielen ist der Knopf aus und sagt, warum. Neue Spiele heißen „Zuhause 2“, „Zuhause 3“ … mit der kleinsten freien Nummer. Darunter folgen der Papierkorb,
„Alle Spiele als Datei sichern“, „Aus Datei laden“ und der Speicherstatus. Rot oben im Abschnitt steht, wenn Speichern
gerade nicht klappt (meist ist der Speicher voll) oder das Spiel noch in einem anderen Fenster offen ist.

**Wo die Daten liegen.** Nur auf diesem Gerät, im Speicher des Browsers, nie auf einem Server. Normalerweise ist das die
Browser-Datenbank (IndexedDB). Geht die nicht, etwa im privaten Fenster, nimmt die Puppenstube den einfachen
Browser-Speicher (localStorage, wenig Platz). Gespeichert wird alle 5 Sekunden, wenn sich etwas geändert hat, und beim
Schließen. Alle 2 Minuten, beim Wechseln und beim Schließen entsteht ein neues Bild für die Karte.

**Damit nichts verloren geht:**
- **Ältere Stände:** Neben dem aktuellen Stand hebt jedes Spiel die letzten drei Stände im Abstand von mindestens
  10 Minuten auf und von den letzten 5 Tagen, an denen gespielt wurde, je den letzten Stand. Im Elternmenü unter „Ältere
  Stände“ lässt sich jeder wiederherstellen. Der Stand davor wird dabei selbst zu einem älteren Stand, das
  Wiederherstellen ist also umkehrbar.
- **Papierkorb:** Gelöschte Spiele bleiben 30 Tage im Papierkorb und lassen sich zurückholen. Erst danach oder mit
  „Endgültig löschen“ (zweimal tippen) sind sie weg. Das laufende Spiel lässt sich nicht löschen.
- **Kaputter Stand:** Lässt sich ein Stand nicht lesen, nimmt die Puppenstube den nächstälteren und hebt den kaputten auf.
  Nur wenn von einem Spiel gar nichts mehr brauchbar ist, beginnt daneben ein neues Spiel. Das kaputte bleibt im
  Elternmenü stehen („Kein brauchbarer Stand mehr“) und fehlt in der Auswahl des Kindes.
- **Notfallkopie:** Beim Schließen schafft es die Browser-Datenbank nicht immer rechtzeitig. Deshalb liegt der letzte
  Stand zusätzlich sofort im einfachen Speicher (`puppenstube.notfall.v1`). Beim nächsten Start wird er übernommen, wenn er
  neuer ist oder der gespeicherte Stand kaputt ist. Ist der Inhalt gleich, entsteht kein zusätzlicher älterer Stand.
  Gehört die Kopie zu einem Spiel, das die Datenbank nicht kennt, wird sie als eigenes Spiel gerettet, auch über die
  Grenze von 6 hinaus.
- **Browser-Datenbank ging nicht:** Hängt die Datenbank beim Start länger als 4 Sekunden oder fehlt sie, spielt die
  Puppenstube im einfachen Speicher weiter, und zwar mit dem zuletzt gespielten Spiel aus der Notfallkopie. Beim nächsten
  normalen Start holt sie alles aus dieser Sitzung in die Datenbank zurück, auch dort angelegte Spiele, und räumt den
  einfachen Speicher wieder auf.
- **Zwei Fenster mit demselben Spiel:** Nur ein Fenster speichert. Ist das andere zu, speichert das übrige sofort. Der
  Stand des anderen Fensters bleibt als älterer Stand erhalten.
- **Speicher voll:** Reicht der Platz nicht, opfert die Puppenstube zuerst die älteren Stände dieses Spiels und speichert
  den aktuellen. Geht auch das nicht, steht es rot im Elternmenü. Beim einfachen Speicher zeigt der Speicherstatus dessen
  eigene Grenze von etwa 5 MB.
- **Datei-Sicherung:** „Alle Spiele als Datei sichern“ lädt `puppenstube-spiele-JJJJ-MM-TT.json` herunter (Datum nach
  der Uhr des Geräts), alle Spiele samt Name und Bild in einer Datei. Ob die Datei angekommen ist (Downloads, auf dem
  iPad in „Dateien“), bitte einmal nachsehen. „Aus Datei laden“ nimmt eine solche Datei oder eine alte Einzeldatei
  (`puppenstube-spielstand-….json`) und legt daraus **neue** Spiele an; vorhandene werden nie überschrieben. Ein Stand,
  der schon als Spiel da ist, wird übersprungen, zweimal laden ergibt also keine Doppel. Was nicht mehr hineinpasst,
  nennt das Menü mit Namen. Nach 14 Tagen ohne Sicherung erinnert es daran. Die Datei ist auch der Weg auf ein anderes
  Gerät.
- **Dauerhaft speichern:** Die Puppenstube bittet den Browser, ihren Speicher nicht aufzuräumen. Ob er zustimmt, steht im
  Speicherstatus („Dauerhaft gespeichert: ja/nein“). **Tipp:** Die Puppenstube zum Home-Bildschirm hinzufügen (siehe
  „Aufs Tablet bringen“). Dann behält der Browser die Daten. Safari auf dem iPad löscht den Speicher einer nicht
  installierten Seite sonst nach 7 Tagen ohne Besuch.
- **Ehrliche Meldungen (seit `hd-7`, plan/10):** Datei-Sicherung und Kopieren nehmen den laufenden Stand, nicht den
  letzten automatisch gespeicherten. Schlägt das Speichern fehl, meldet das Menü kein „gespeichert“, und ein Spielwechsel
  wartet auf eine geglückte Sicherung. Dateien ohne erkennbaren Spielstand werden abgewiesen, schnell nacheinander
  angelegte Spiele teilen sich nie den letzten freien Platz. Originalzeichnungen, Fotofavoriten und eigene Fotos werden
  nie automatisch verdrängt.

Wer die Websitedaten des Browsers löscht, löscht alle Spiele. Dagegen hilft nur die Datei-Sicherung.

**Umstellung von älteren Fassungen.** Beim ersten Start der neuen Fassung wird der alte Einzelspielstand
(`puppenstube.spielstand.v1`) einmal zu Spiel 1 „Unser Zuhause“. Der alte Schlüssel bleibt liegen. Eine ältere Fassung
(`hd-2` und früher) liest weiter diesen Schlüssel und zeigt also den Stand von vor der Umstellung. Was danach gespielt
wurde, sieht nur die neue Fassung.

„Möbel zurück an ihren Platz“ steht weiter oben im Elternmenü.

## Aufs Tablet bringen

Die Datei `dist/puppenstube.html` muss im Browser des Tablets geöffnet werden:

- **Android:** Datei aufs Tablet kopieren (USB, Google Drive, Mail) und mit Chrome öffnen. Über ⋮ → „Zum Startbildschirm hinzufügen“ bekommt sie ein eigenes Symbol.
- **iPad:** Safari führt lokale HTML-Dateien aus der Dateien-App nicht als Spiel aus. Die Seite muss deshalb von einer Webadresse kommen. Dafür den Ordner `dist/web/` auf einen beliebigen statischen Webspeicher mit https legen, z. B. GitHub Pages (kostenlos). In Safari öffnen und „Teilen → Zum Home-Bildschirm“ wählen. Dann startet das Spiel bildschirmfüllend wie eine App. Dank Service Worker läuft es nach dem ersten Öffnen auch ohne Internet. Der Spielstand bleibt auf dem iPad.
- Die Webfassung funktioniert genauso auf Android: Chrome bietet dort „App installieren“ an.

Ein neuer Bau ändert den Namen des Offline-Speichers. Das Tablet holt sich die neue Fassung dann beim nächsten Öffnen mit Internet.

## Grafik (HD-Sprites)

Alles, was man im Spiel sieht, sind Bilddateien (PNG) mit einer Beschreibung daneben (JSON im Aseprite-Format). Die
Bilder sind genau doppelt so fein wie die Spielwelt: Ein Möbel, das im Spiel 20×30 Punkte groß ist, ist im Bild 40×60
Pixel groß. Verbindlich beschrieben ist das in `plan/04-sprites-hd.md`.

**Wo die Bilder liegen.**

| Ordner | Inhalt |
|---|---|
| `src/core-art/art/` | Kern-Grafik: `figuren` (Köpfe, Gesichter, Haare, Rumpf, Arme, Beine), `ui` (Knöpfe, Kacheln, Tafeln), `symbole`, `himmel` (Sonne, Mond, Wolken, Sterne), `partikel` |
| `src/packs/00-grundhaus/art/` | Möbel des Hauses (`moebel`) und das Haus selbst (`ort-zuhause`) |
| `src/packs/NN-<id>/art/` | je Paket ein Blatt `<id>.png` (Möbel, Zustände, Hand-Dinge, Posen, Symbole, Partikel, Sticker) und je Ort ein Blatt `ort-<ort>.png` (Hintergrund). Bei Ein-Datei-Paketen (`src/packs/12-musik.js`) liegt der Ordner `12-musik/art/` daneben. |
| `…/art-src/*.mjs` | Generatoren: Node-Skripte, die die Blätter Pixel für Pixel erzeugen (nicht im Spiel) |

Jedes Bild in einem Blatt hat einen Namen (Frame), z. B. `kochen:herd` (aus), `kochen:herd.an.0` (Animation),
`ort.zuhause`, `icon.uhr:mond`, `p.sparkle.0`, `fig.kopf.k9`. Die JSON-Datei neben dem PNG sagt, wo im PNG welcher Frame liegt. Eine Übersicht aller
Frames eines Pakets mit Namen (Kontaktbogen) macht `node tools/pixel/kontakt.mjs src/packs/NN-<id>`; das Bild landet in
`art-src/_kontakt.png`.

**Ein Bild in Aseprite ändern (Eltern).**

1. In Aseprite `src/packs/NN-<id>/art/<blatt>.png` öffnen (oder `<blatt>.aseprite`, wenn es eine gibt).
2. Malen, aber nur **innerhalb** des Frames: Bildgröße und Lage der Frames im Blatt nicht ändern, sonst passt das JSON
   nicht mehr. Pixel sind ganz deckend oder ganz durchsichtig (keine halbdurchsichtigen Pinsel). Am besten nur Farben,
   die schon im Bild vorkommen. Figurenteile, Tiere und Gras/Laub/Dach der Orte sind in „Schlüsselfarben“ gemalt, die
   das Spiel umfärbt (Haut, Haare, Kleider, Jahreszeit); dort nur diese vorhandenen Farben benutzen.
3. Speichern (Strg+S) in dieselbe PNG-Datei. Wer lieber mit Ebenen arbeitet, speichert als `<blatt>.aseprite` in
   denselben Ordner: Dann gewinnt die `.aseprite`-Datei beim Bauen. Jeder Frame braucht darin einen Tag mit seinem
   Frame-Namen (ein Tag über mehrere Frames ergibt eine Animation `<tag>.0`, `<tag>.1` …), Ebenen mit `_` am Anfang
   zählen nicht.
4. `art-sync.cmd` doppelklicken: schreibt aus jeder `.aseprite` das PNG+JSON daneben neu und prüft alle Blätter
   (Farben, Durchsichtigkeit, Namen). Ohne `.aseprite` prüft es nur. Von Hand: `python tools/art.py --sync` und
   `python tools/art.py --pruefen`.
5. `python tools/build.py` und dann `dist/puppenstube.html` im Browser öffnen.

Fehlt ein Bild oder lädt es noch, zeichnet das Spiel das Ding wie früher aus Rechtecken. Ein kaputtes Blatt bringt
deshalb nie das Spiel zum Absturz, der Bau meldet es aber.

**Generatoren.** Die ersten Fassungen aller Blätter hat Code gemalt: `src/packs/NN-<id>/art-src/<blatt>.mjs` (Kern:
`src/core-art/art-src/`). Ein Generator benutzt die Pixel-Werkzeugkiste `tools/pixel/` (Palette `PAL`, Farbrampen
`RAMPS`, Formen, Schattierung, Umrisse, `SheetBuilder`) und schreibt `art/<blatt>.png` und `.json`:

```sh
node src/packs/23-ausflug/art-src/ausflug.mjs              # Blatt neu erzeugen
node src/packs/23-ausflug/art-src/ausflug.mjs --vorschau   # dazu ein Prüfbogen (4×, Tag und Nacht) in %TEMP%/puppenstube-pixel/
```

Ein Generator **überschreibt** sein Blatt. Wer ein PNG von Hand geändert hat, lässt dessen Generator danach nicht mehr
laufen (oder malt die Änderung auch im Generator nach). Stand `hd-2`: Alle 86 Generatoren erzeugen genau die
eingecheckten Blätter. Einzelheiten zur Werkzeugkiste stehen in `tools/pixel/README.md`.

**Im Code.** Ein Typ nennt sein Bild mit `sprite` (Name oder Funktion), Lage und Spiegeln mit `spriteOpts`, Themenfarben
mit `spriteTheme`; Orte mit `backdropSprite`, Leuchtbilder mit `glowSprite`; Figurenteile über `charLayers.sprite`;
Code-Effekte (Schein, Wasser, Partikelbewegung) zeichnen auf Halbpixel (`R2/P2`, `PS.Art.glowSoft`). Laufzeit:
`src/core/44-sprites.js` (`PS.Sprites`). Bau: `tools/art.py` packt je Paket einen Atlas (je Ort eine eigene Seite) und
bettet alles als `data:`-Bilder in die eine HTML-Datei ein.

## Entwicklung

Kein Build-Werkzeug nötig, nur Python und Node. Die HTML-Hülle steht in `src/shell.html`. `dist/` und `index.html` erzeugt `tools/build.py`, sie liegen nicht in Git.

```sh
python tools/build.py              # baut dist/puppenstube.html (eine Datei, ohne Kommentare und Einrückung; --roh: wie im Quelltext), dist/web/ und index.html
python tools/build.py --print-manifest   # welche Skripte in welcher Reihenfolge (auch --only id,… / --exclude id; --budget: Größentabelle)
npm test                           # alle Logiktests (node --test "test/**/*.test.js"), ohne Abhängigkeiten
python tools/test_art.py           # Tests der Grafik-Pipeline (PNG, Aseprite-Leser, Packer)
python tools/art.py --pruefen      # alle Blätter prüfen (art-sync.cmd: erst --sync, dann --pruefen)
python tools/smoke/smoke.py        # Browser-Smoke mit agent-browser (stumm): Fuzz, Bilder, Messung → tools/smoke/out/
npm run dauertest -- --stunden 200 --seed 1   # Dauertest unter Node (alle Packs, ~25–40 s Rechenzeit je Spielstunde) → dauer/
python tools/smoke/dauer.py --minuten 45      # Browser-Dauertest (stumm, Zeitraffer, Spielwechsel, Heap über CDP) → dauer/
node test/helpers/harness.js golden   # Prüfstand-Hashes; Vergleichswerte in test/fixtures/golden.json
python tools/check_ownership.py core/<spur>   # ändert ein Zweig nur eigene Dateien? (auch pack/<id>; --besitz: Besitzer aller Kerndateien)
python -m http.server 8000         # dann http://127.0.0.1:8000/index.html  (ungebündelt, zum Entwickeln)
```

Der Spielzufall ist seedbar (`PS.U.seed`). Adresszusätze für Tests: `#smoke` (Fehler sammeln; die Spiele liegen nur im Arbeitsspeicher, der Gerätespeicher bleibt unberührt), `#fps` (FPS-Anzeige am Tablet), `#seed=N`. Mit `#smoke` oder `#seed` startet das Spiel ohne Startbildschirm, `#titel` erzwingt ihn auch dann (`PS.Titel.state()` zeigt seinen Zustand, `PS.Packs.api('familien-editor').gruendenStand()` den des Gründens). `test/helpers/harness.js` lädt das Spiel unter Node in einen eigenen vm-Kontext und prüft die Invarianten aus `PS.Debug`.

Spielstände von Hand prüfen (Browser-Konsole, plan/05 §4.5): `PS.Spiele.list()` (alle Spiele mit Meta),
`PS.Spiele.activeId()`, `PS.Spiele.generations(id)` (ältere Stände), `PS.Spiele.trash()`, `PS.Spiele.backend()`
(`idb`, `ls` oder `mem`), `PS.Spiele.exportAll()` (Text der Datei-Sicherung), `PS.Spielauswahl.open()` öffnet die
Auswahl, `PS.Spielauswahl.open({ start: true })` wie nach dem Start (ohne Zurück), `PS.Spielauswahl.snapshot(PS.state)`
liefert das Kartenbild. Die Daten stehen in den Entwicklertools unter IndexedDB `puppenstube` (Stores `spiele`,
`staende` mit Schlüsseln `<id>/jetzt`, `<id>/ring.0` …, `info`) und im localStorage (`puppenstube.notfall.v1`,
`puppenstube.migriert.v1`, alter Einzelstand `puppenstube.spielstand.v1`).

Aufräumen von Hand prüfen (Browser-Konsole, plan/07): `PS.Kiste.inhalt(PS.state)` (Einträge, neueste zuerst),
`PS.Kiste.anzahl(PS.state)`, `PS.Kiste.aufraeumen(PS.state)` (wie morgens), `PS.Kiste.raus(PS.state, 0)` (neuestes Ding
heraus), `PS.Kiste.log()` (Protokoll: Grenze, Platz machen), `PS.Kiste.zeigen(PS.state, kiste)` (Bildtafel);
`PS.Packs.api('post').sammlung(PS.state)`, `PS.Packs.api('album').oeffne(PS.state, 'post:postkarten')`,
`PS.Packs.api('eiswagen').losfliegen(PS.state, ballon)`. Der Tag/Nacht-Knopf zweimal (Nacht, dann Morgen) beginnt einen
neuen Tag und räumt auf. Der Dauertest schreibt `home`, `homeMax`, `kiste`, `kisteE` und `album` je Spieltag.

`tools/audio-test.html` spielt alle Geräusche einzeln ab und enthält eine Offline-Prüfung (`offlineCheck()`).

**Automatische Browsertests immer mit `?stumm` öffnen** (z. B. `…/puppenstube.html?stumm`). Auch Headless-Browser spielen den Ton sonst über die Lautsprecher. Im Testmodus bleibt das Spiel stumm, und der Ton-Knopf ändert die gespeicherte Einstellung nicht.

### Aufbau

Seit `core-v2` (Tag, Kern-API `PS.API = 2`) besteht das Spiel aus einem **Kern** und **Packs**. Der Kern kann allgemein Orte, Figuren, Bedürfnisse, Autonomie, Tiere, Zeit, Spielstand, Zeichnen und Bedienung. Alles Inhaltliche bringen Packs über `PS.Packs.register({ … })` mit (Pack-API: `plan/02-architektur.md` §4, Nachträge in §12). Auch das Haus mit Möbeln, Posen und Startfamilie (`grundhaus`) und die Katze mit ihrem Körbchen (`katze`) sind Packs, sogenannte Kernpacks, die immer an sind.

Alle Dateien sind klassische Skripte am gemeinsamen Namensraum `globalThis.PS`. So läuft das gebündelte Spiel auch von `file://`, und die Logik ist unter Node testbar. Welche Dateien in welcher Reihenfolge laden, ergibt sich aus den Namen: erst `src/core/*.js`, dann die Packs `src/packs/NN-<id>.js` bzw. `src/packs/NN-<id>/**` (Namen mit `_` am Anfang zählen nicht), zuletzt `src/boot/*.js` (`plan/02-architektur.md` §3). Beim Start prüft und aktiviert `PS.Packs.activate` alle Packs in Abhängigkeitsreihenfolge; ein Pack mit Fehler kommt in Quarantäne, das Spiel läuft weiter.

| Datei | Inhalt |
|---|---|
| `src/core/00-basis.js` | Maße, Hilfsfunktionen, seedbarer Zufall (`PS.U`), Farbpalette `PS.C`, Zeichenebenen, Grenzen `PS.LIMITS`, Ton-Haken |
| `src/core/01-ereignisse.js` | Ereignisbus und Filter (`PS.on/off/emit/filter`), übernehmbare Ereignisse |
| `src/core/02-packs.js` | Pack-Registry (`PS.Packs`, `PS.R`): registrieren, prüfen, aktivieren, Quarantäne, strikter Modus, `PS.API` |
| `src/core/03-kern-inhalt.js` | internes Pack `kern`: vier Grundbedürfnisse, Lebensphasen, Grundposen, Tipp-Bibliothek, Grundaktionen, Kern-Einstellungen |
| `src/core/04-dienste.js` | Dienste `PS.Wallet`, `PS.Feelings`, `PS.Skills` (ohne Anbieter neutral) |
| `src/core/10-orte.js` | Orte (`PS.Loc`): Ortsobjekt `L` mit Wegen über Treppen, Ortsgraph, Reisen, Portale, Grenzen je Ort |
| `src/core/11-kalender.js` | Tageslicht, Uhrzeit, Tage, Wochentag, Jahreszeit (`PS.Cal`), Zeittempo mit Teilschritten (`PS.Time`), Wetter (`PS.Env`), Regiemodus (`PS.Regie`) |
| `src/core/20-sim.js` | Zustand (`newState`), Teilschritt `tickOnce` (Spiel- und Echtzeit, grobe Simulation), Figuren, Bedürfnisse, Stimmungen, Möbel benutzen, `walkTo`/`busy`, Befehle `PS.Sim.Cmd` |
| `src/core/21-autonomie.js` | Autonomie über Aktionen mit Nutzwert und Bändern (`PS.Sim.Autonomy`) |
| `src/core/22-leben.js` | Figuren erzeugen und entfernen, Lebensphasen, Freundschaft, Zuhause, Ablage, Tragen (`PS.Life`, `PS.Sim.attach`) |
| `src/core/23-tiere.js` | Tiere (`PS.Pets`, `S.pets`): Tierarten aus der Registry, Verhalten, Antippen, Tragen |
| `src/core/24-welt.js` | Objekte anlegen und entfernen, Platzierungen, `isFree`, Tags (`PS.World`) |
| `src/core/25-dinge.js` | Hand-Dinge und Zusammenbringen (`PS.Sim.give/take/useItem/dropAt`) |
| `src/core/26-partikel.js` | Partikel je Ort (Vorrat ohne Allokation, Pack-Partikel) |
| `src/core/27-zustaende.js` | Zustände von Figuren (`PS.Life.addCondition` …), Heilung über Bett oder Tee |
| `src/core/30-audio.js` | Ton zur Laufzeit erzeugt (Web Audio): Geräusche, Plapper-Stimmen, Pack-Klänge, Schleifen (Radio), Umgebung je Ort; drei Wege Musik, Umgebung, Aktionen mit den Lautstärken `kern.tonMusik`/`tonUmgebung`/`tonAktionen` (`PS.audio.applyVolumes`); ohne Tondateien |
| `src/core/40-art.js` | Pixel-Art-Primitive (`PS.Art`), Symbole, Möbel und Figuren je Ort zeichnen, Blasen, `sprite()` |
| `src/core/41-figuren.js` | Figuren-Pipeline: Maße der Lebensphase, Posen, Ebenen (`charLayers`), Gesichter, Frisuren, Hand-Ding |
| `src/core/42-render.js` | ein Bild ohne DOM (`PS.Render.frame`), Schichten `PS.Z`, Render-Hooks der Packs, Hintergrund-Cache |
| `src/core/43-himmel.js` | Himmel und Nacht je Ort, Themenfarben (`PS.Theme`) |
| `src/core/44-sprites.js` | HD-Sprites zur Laufzeit (`PS.Sprites`, `PS.ArtData`): Bilder laden, zeichnen, spiegeln, umfärben, Animationen |
| `src/core/49-speicher.js` | Gerätespeicher für die Spielstände (`PS.Speicher`): IndexedDB, sonst localStorage, sonst Arbeitsspeicher; atomare Schreibvorgänge |
| `src/core/50-save.js` | Spielstand-Format v2 (`serialize`/`apply`), Migration von v1, Waisen, Datei-Download, Einstellungen je Pack (`PS.Settings`) |
| `src/core/51-spiele.js` | Mehrere Spiele (`PS.Spiele`): Generationen, Papierkorb, Notfallkopie, Rückfall bei kaputten Ständen, Übernahme des alten Einzelstands, Sichern und Laden als Datei |
| `src/core/60-ui.js` | Fingerbedienung: Knopfplätze, HUD, Bildtafel (`PS.UI.panel`, Blätterpfeile, Reiterfenster), Modus-Stapel, Ablageziele, Knopf Landkarte mit Familien-Reitern (`PS.UI.openMap`, `PS.UI.openCompass`, `PS.UI.karte()`), Möbel-Schloss (`PS.UI.schloss`), ein Schritt zurück (`PS.UI.undoPlacement`), Nahansicht (`PS.UI.setZoom`), Regieklappe, Bild-Einführung (`PS.UI.startGuide`), Ortsleiste (nur mit Eltern-Einstellung), Kamera je Ort |
| `src/core/61-eltern.js` | Elternmenü aus Registry-Einträgen (`PS.Eltern`): Themengruppen, Suche, Spielweisen (`profile`, `preset`), Möbel-Schloss je Spiel |
| `src/core/62-ui-zeichnen.js` | Knöpfe, Anzeigen, Kacheln zeichnen |
| `src/core/63-spielauswahl.js` | Spielauswahl (`PS.Spielauswahl`): Bildkarten mit Familienköpfen, Plus-Häuschen, Vorschaubild des Hauses |
| `src/core/70-debug.js` | Prüfstand im Spiel (`PS.Debug`): Invarianten, Fuzz, Zähl-Kontext, Kontaktbogen, Smoke- und FPS-Modus |
| `src/packs/00-grundhaus/` | Kernpack `grundhaus`: `10-moebel.js` (Möbeltypen, Tipp-Reaktionen, Startaufstellung), `20-posen.js` (Posen beim Benutzen), `30-haus.js` (Ort `zuhause`: Geometrie, Hintergrund, Hotspots `haustuer`/`gartentuer`), `40-familie.js` (Startfamilie) |
| `src/packs/01-katze.js` | Kernpack `katze`: Tierart Katze und Körbchen |
| `src/core-art/` | Kern-Grafik (`art/`: Figuren, Oberfläche, Symbole, Himmel, Partikel; `art-src/`: Generatoren), siehe „Grafik (HD-Sprites)“ |
| `src/packs/_vorlage-planschbecken.js` | Vorlage für neue Packs (wird nicht gebaut, ihr Test läuft immer mit) |
| `src/boot/main.js` | Start, Spielschleife, Hochskalieren, Bildschirmanpassung |
| `src/boot/zugang.js` | Tastatur- und Lesehilfe (`PS.Zugang`: Modell und Aktionen ohne DOM, kleiner Knopf unten in der Mitte, nur mit Tab sichtbar) |
| `src/shell.html` | HTML-Hülle; `tools/build.py` setzt die Skripte bei `<!--SCRIPTS-->` ein |

Tests: `test/core/*.test.js` (Kern, darunter die Vertragstests `packs.contract.test.js` für jedes gefundene Pack), `test/packs/<id>.test.js` (Packs), `test/helpers/harness.js` (Spiel unter Node im eigenen vm-Kontext: `H.game({ packs, extra, seed })`, `run`, `check`, `fuzz`, `roundtrip`, `reload`, `draw`, `rank`). Kerntests laden `test/helpers/kern.js`: derselbe Harness, aber ohne Angabe nur mit den Kernpacks, damit fremde Packs sie nicht brechen; mit allen Packs prüfen die Vertragstests (`packs: 'all'`). Vergleichswerte des Prüfstands stehen in `test/fixtures/golden.json`, Spielstände für Ladetests in `test/fixtures/save-*.json`.

Wer was ändern darf, steht in `plan/02-architektur.md` §6; `python tools/check_ownership.py <zweig>` prüft es. Fehlt einem Pack etwas im Kern, schreibt es einen Kern-Wunsch nach `plan/core-requests/` (siehe die `README.md` dort).

Das Raster ist 216 Pixel hoch und wird ohne Glättung auf den Bildschirm skaliert. Auf 4:3-Tablets wächst es bis 264 Pixel, damit das ganze Haus ins Bild passt.

### Neues Möbelstück

Möbel sind Objekttypen eines Packs (`plan/02-architektur.md` §4.2). Neue Möbel gehören in ein Pack, nicht in den Kern:

1. **Pack wählen oder anlegen.** Ein neues Pack beginnt als Kopie der Vorlage: `src/packs/_vorlage-planschbecken.js` nach `src/packs/NN-<id>.js` kopieren, `ID` und `TYP` umbenennen, den Test `test/packs/_vorlage-planschbecken.test.js` nach `test/packs/<id>.test.js`.
2. **Typ eintragen** unter `types: { '<id>:<name>': { … } }`: Größe `w`/`h` (8–44 px breit), `place` (`innen`, `aussen` oder `beides`), `layer` (Werte aus `PS.LAYER`), `movable`, `tags` (andere Packs finden Möbel nur über Tags), `catalog` (Bildtafel, `price` in Münzen) und `draw(x, y, w, h, state, S, o, night)`. Beim Zeichnen nur Farben aus `PS.C` oder daraus gemischt, Umriss über `PS.Art.box`, kein Zufall, höchstens 120 Rechtecke. Dazu das Bild: Frame `<id>:<name>` (2w×2h Pixel, Zustände `<id>:<name>.<zustand>`) im Blatt des Pakets, am einfachsten im Generator `art-src/<id>.mjs`, und `sprite: '<id>:<name>'` (oder eine Funktion) im Typ; `draw` bleibt als Rückfall.
3. **Antippen und Benutzen.** `tap` ist ein Name aus der Tipp-Bibliothek (`wiggle`, `open`, `toggle`, `light`, `sparkle` und die des Grundhauses) oder eine Funktion `tap(S, o, r)`. `use: { ads: { fun: 12 }, dur, pose, slots, sitY, stages, sfx }` macht es benutzbar. Die Pose kommt aus dem Kern, dem Grundhaus oder dem eigenen Pack (`poses`).
4. **Aufstellen.** `placements: [{ id, type, loc: 'zuhause', level, x, ifFree: true }]` stellt es in neue und alte Spielstände. Ohne Platzierung gibt es das Möbel über die Bildtafel. Ids bleiben für immer gleich, weil Spielstände sie enthalten. `ifFree` prüft Wandsachen nur gegen Wandsachen gleicher Höhe und Bodensachen gegen Bodensachen; erst stehen alle festen Platzierungen (Portale zuerst), dann die des Orts-Besitzers, dann fremde `ifFree`. Was keinen Platz fand, zeigt `PS.World.dropped()`. Das Grundstück ist 554 px breit; der Streifen x 504–550 gehört der Garage von `fahrzeuge`.
5. **Prüfen.** `npm test` (die Vertragstests laufen automatisch für das Pack), `python tools/build.py --budget` (Pack ≤ 90 KB Quelltext, Orts-Pack ≤ 130 KB, alles zusammen ≤ 4,5 MB) und `python tools/smoke/smoke.py --only <id>` (immer stumm). Danach den Kontaktbogen `katalog-*.png` ansehen.

Möbel des Grundhauses selbst ändert nur der Kern-Agent (`src/packs/00-grundhaus/10-moebel.js`). Typnamen und ids bleiben dort gleich, wegen der Spielstände.
