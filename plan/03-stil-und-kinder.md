# 03 – Stil und Kinder: Leitfaden für alle Feature-Packs

Stand 18.12.2026 (zweite Fassung). Grundlage sind Puppenstube 0.1 (`src/*.js`), die Bildschirmfotos vom selben Tag, die Kern-API aus `02-architektur.md` und die Elternentscheidungen aus `01-inhalte.md` Kap. 5. Dieser Leitfaden gilt für jedes Pack. Ist etwas hier nicht geregelt, richte dich nach dem, was das Spiel schon macht, und trage die neue Regel hier nach.

Begriffe: **px** ist immer ein logischer Rasterpixel, kein Bildschirmpixel. Auf Tablets entspricht 1 px etwa 2,7 bis 3,6 CSS-Pixeln (1024×768 ergibt ein Raster von 352×264 px, Faktor 2,9; 1280×800 ergibt 352×220 px, Faktor 3,6). **Kind** heißt die Spielerin (5 Jahre), **Kind-Figur** die Figur im Spiel. Code-Beispiele nutzen die Kern-API v2 aus 02 (`PS.Sim.sfx`, `PS.Sim.puff(S, loc, …)`, `charLayers` …).

## Die zehn wichtigsten Regeln

1. **Zeichnen:** nur mit `R`/`P`/`box`/`map`/`icon`/`sprite` auf ganzen px. Kein `arc`, kein Text im Bild, keine Bilddateien, kein reines Schwarz.
2. **Bildaufbau:** Die Kulisse ist hell und leise, Spielbares mittelhell, kräftig und mit `C.ink`-Umriss. Jede Fläche hat Grundton, Licht und Schatten, das Licht kommt von oben links.
3. **Maßstab:** Erwachsene sind 24 px groß, die Kind-Figur 18 px, eine Tür 32 px, das Auto 40×20. Antippbares ist mindestens 10 px groß und hat mindestens 12 px Trefferfläche.
4. **Rückmeldung:** Jede Berührung bekommt im selben Frame Bild und Ton. Es gibt kein „Nein“ und keinen Fehlerton. Fehlt etwas (Münzen, Platz), gibt es einen freundlichen Ausweg (Wunschzettel, Wackeln).
5. **Bedienung:** nur Antippen und Ziehen, Bilder statt Text, keine Ziffern. Einzige Ausnahme ist eine kleine Münzzahl für die Eltern, die sich abschalten lässt. Es gibt höchstens eine Ebene (Rad mit bis zu 6 Knöpfen oder Bildtafel), und jedes Element hat seinen festen Bildschirmbereich (§5.9).
6. **Nichts geht verloren:** Dinge kommen in die Kiste, Figuren ziehen winkend in die Ablage aus, Gekauftes bleibt, Sterne und Herzen sinken nie. Endgültiges gibt es nur im Elternmenü.
7. **Lichtschutz:** Große Flächen blenden über mindestens 0,5 s über, kleine Lichter blinken höchstens mit 2 Hz. Es gibt keine Blitze, und die Kamera springt nie.
8. **Ton:** erzeugt, kurz, weich, Spitze ≤ 0,35. Musik kommt nur aus Dingen im Spiel. Die Sirene ist ein leises, kurzes Tatütata (≤ 0,25, ≤ 1,5 s).
9. **Inhalte sanft, aber lebensnah:**
   - Geld wird nie negativ, der Grundbedarf ist gratis.
   - Arbeit bringt Münzregen und Abzeichen, aber keinen Druck.
   - Gefühle dürfen auch grummelig oder verlegen sein, aber nur kurz.
   - Schnupfen dauert höchstens einen Spieltag (Tee und Bett).
   - Feuer gibt es nur klein als Lagerfeuer oder Grill, und die Feuerwehr löscht es.
   - Kein Tod, keine Angst, Zuneigung nur als Umarmen.
10. **Originalität:** keine Namen, Wörter, Symbole oder Bilder aus Die Sims oder anderen Marken.

---

## 0. Was am jetzigen Bild funktioniert

Das behalten wir (Fotos: Tag, Nacht, Garten, Auswahl):

- **Puppenhaus im Schnitt.** Zwei Stockwerke mit je vier Zimmern stehen wie Bühnenkästen nebeneinander. Jedes Zimmer hat eine eigene, sehr helle Pastelltapete mit leisem Muster im selben Farbton (Streifen, Punkte, Sterne, Rauten, Fliesen). Man erkennt das Zimmer an der Farbe, ohne Text.
- **Klare Tiefe.** Die Tapete ist hell und flau. Möbel und Figuren sind kräftiger und haben einen dunkelbraunen Umriss, deshalb stehen sie „vorne“, ganz ohne Schatten oder Perspektive.
- **Ordnung.** Es gibt eine durchgehende Bodenlinie (3 px Holz oder Fliese). Fenster und Bilder hängen auf festen Höhen, die Deckenlampen mittig.
- **Chibi-Figuren.** Großer Kopf, rosa Wangen, Punktaugen, Umriss. Man erkennt sie auf Armlänge, unterscheiden lassen sie sich vor allem an Haaren und Outfit-Farbe.
- **Kein Schwarz.** Umrisse sind `#3b2a2a`, die Nacht ist dunkelblau. Unbeleuchtete Zimmer werden nur gedämpft, beleuchtete warm.
- **Sparsame Oberfläche.** Cremefarbene Quadratknöpfe mit Umriss und Schattenkante, nur Symbole. Die Anzeige oben links erscheint erst, wenn eine Figur ausgewählt ist.
- **Leben im Hintergrund.** Rauch, Wolken, funkelnde Sterne, der Baum wiegt sich.

Das machen wir nicht nach:

- **Tag/Nacht-Knopf.** Er springt heute in einem Bild von hell auf dunkel. Neue Übergänge blenden über (§3.4).
- **Wandbilder.** Ihr Motiv kommt aus `o.id.length % 3`, dadurch wiederholen sich Motive zufällig. Varianten kommen künftig aus `o.variant` (persist).
- **Briefkasten.** Mit 8 px Breite ist er nur dank Trefferzugabe antippbar. Neues ist mindestens 10 px breit.
- **Selbstleuchtendes ohne Zimmerlicht** (Fernseher) wird nachts mit abgedunkelt (§1.8).

---

## 1. Bildstil

### 1.1 Raster

| Größe | Wert | Wo |
|---|---|---|
| Rasterhöhe | 216 px, auf 4:3 bis 264 px (mehr Himmel oben, `V.extra`) | Kern |
| Sichtbreite / Weltbreite Zuhause | 288–400 px / 504 px (andere Orte: `L.width`) | Kern, Ort |
| Bodenlinie EG / OG Zuhause | y = 190 / 120 | `L.floorY(level)` |
| Zimmer innen | 64 px hoch, 88 / 56 / 100 / 72 px breit | Ort `zuhause` |
| Innenwand / Türöffnung | 4 px / 32 px hoch | |

- Es gibt nur ganze px. Den Anker einmal runden (`const x = Math.round(c.x)`), danach nur ganzzahlige Versätze. `R()` rundet jede Kante einzeln, halbe Werte erzeugen deshalb wackelnde Lücken.
- Gezeichnet wird mit `R`, `P`, `box`, `map`, `icon` und `sprite` (Zwischenspeicher für große, ruhige Bilder). Verboten sind `arc`, `stroke`, `fillText`, Verläufe, `filter`, `shadowBlur`, `rotate` und `scale`. Rundes entsteht aus gestapelten Rechtecken oder als `map()`.
- Gespiegelt wird über Koordinaten (`fx()` wie bei der Katze). Drehen gibt es nicht: Liegendes ist Kopf plus Decke. Zeiger, Räder und Radknöpfe kommen aus Tabellen fester Pixelpositionen.
- Skalieren ist nur an einer Stelle erlaubt: die Vorschau im Figurenmacher, genau 2× (ganzzahlig, `sprite()` plus `drawImage`). Krumme Faktoren gibt es nie.
- `globalAlpha` ist erlaubt für Nachtschleier, Lichtkegel, Rauch, Dampf, Wolken, Ortsüberblendung und das Ausblenden von Partikeln. Möbel, Figuren, Tiere und Fahrzeuge sind immer deckend.
- Keine Bilddateien, keine Schriften, keine Emojis.
- Die Oberfläche rechnet mit `V.viewW`/`V.H`, nie mit 216. Was in der Welt oberhalb von y = 0 liegt, ist nur auf 4:3 zu sehen und darf nichts Wichtiges sein.

### 1.2 Umrisse

| Mit Umriss (1 px `C.ink`, meist `box()`) | Ohne Umriss |
|---|---|
| Massives zum Anfassen ab 3 px Dicke: Möbel, Geräte, Spielzeug, Fahrzeugkarosserie | Dünnes bis 2 px: Beine, Stangen, Seile, Geländer, Lenker (in `woodDark`/`greyDark`) |
| Kopf und Rumpf der Figuren (Beine ohne Umriss, mit 1 px `ink`-Fuß) | Natur: Baum, Busch, Blumen, Gras (Dunkel, Mittel, Hell gestapelt) |
| Körper und Kopf der Tiere, Räder | Licht, Flammen, Wasser, Dampf, Rauch, Wolken, Himmel |
| Gedankenblase, Knöpfe, Bildtafel, Rad, Uhr, Münzen | Partikel und 7×7-Symbole |
| Bilderrahmen: Umriss in `C.woodDark` | ferne Kulisse (Hügel, Meer, Nachbarhäuser) |

Nie reines Schwarz und nie ein bunter Umriss (außer Holzrahmen). Wandkanten im Haus sind `C.inkSoft`.

### 1.3 Farben

| Ebene | Helligkeit | Sättigung | Beispiele |
|---|---|---|---|
| Kulisse: Tapete, Himmel, Fernes | sehr hell (L 85–95 %) | gering | Wohnzimmer `#c4e8cd`, Muster `#aedbb9` |
| Spielbares: Möbel, Kleidung, Tiere, Fahrzeuge | mittel (L 55–75 %) | mittel bis kräftig | `C.red #e5534b`, `C.blue #5b9bd5`, Sofa `#e98a7a` |
| Linie | dunkel, warm | – | `C.ink #3b2a2a`, `C.inkSoft #6b4a3a` |
| Licht, Glanz | sehr hell, warm | – | `C.white #fffaf2`, `C.lightWarm #ffe9a8`, `#fff3b0` |

- Nimm zuerst die Farben aus `PS.C`. Ein Pack trägt in `PS.C` nichts ein. Eigene Farben stehen als Konstanten im Pack und sind möglichst aus `PS.C` gemischt (02 §4.17): `const SAND = '#f5dc9b', SAND_D = U.mix(SAND, C.ink, 0.25);`.
- Ableiten: Schatten = `U.mix(base, C.ink, 0.3)`, Licht = `U.mix(base, C.white, 0.35)`. Was jedes Bild gebraucht wird, rechnest du einmal vor oder legst es zwischen (`mix` zerlegt Zeichenketten).
- Gras, Laub, Boden, Himmel und Dach holst du nur über `A.theme(key, fallback)`. Setzen darf sie allein das Wetter-Pack. Die Jahreszeit wechselt standardmäßig alle **8 Spieltage**, immer morgens und mit einer Überblendung von mindestens 2 s, nie mitten am Tag als harter Wechsel.
- Warm statt kalt: Grau ist leicht violett (`C.grey`), Weiß cremig. Reines `#ffffff` gibt es nur für Porzellan, Schaum und Glanzpunkte.
- Verboten sind Neonfarben, reines Schwarz, Matschgrau als Hauptfarbe und Rot neben Grün bei gleicher Helligkeit als einziges Merkmal.
- Prüfe: Ist das Ding kräftiger als die Tapete? Ist es nachts unter 38 % `#141838` noch erkennbar? Stehen zwei gleichfarbige Dinge nebeneinander?
- Farben werden nicht nach Geschlecht verteilt.

### 1.4 Schattierung

- Höchstens drei Töne je Fläche. Das Licht kommt **von oben links**: 1 px Lichtkante oben, Glanzpunkt oben links, Schatten unten und rechts, Füße und Fugen dunkel.
- Kein Dithering, keine Verläufe auf Dingen. Einzige Ausnahme ist der Himmel mit seinen 14 Bändern.
- Muster (Tapete, Stoff, Flechtwerk) haben einen zweiten Ton derselben Farbe.

So ist es richtig (Wäschekorb 14×10, Bodenobjekt; Signatur `draw(x, y, w, h, s, S, o, night)`):

```js
draw(x, y, w, h, s) {
  box(x, y + 2, w, h - 2, C.wood);                                       // Körper mit Umriss
  R(x + 1, y + 3, w - 2, 1, C.woodLight);                                // Lichtkante
  for (let i = x + 3; i < x + w - 2; i += 3) R(i, y + 5, 1, h - 7, C.woodDark); // Flechtmuster
  R(x + 2, y + h, 2, 1, C.ink); R(x + w - 4, y + h, 2, 1, C.ink);        // Füßchen
  if (s.open > 0) { R(x + 2, y, 4, 3, C.blue); R(x + 7, y - 1, 4, 4, C.pink); } // Wäsche schaut heraus
},
```

So nicht:

```js
g.beginPath(); g.arc(x + 7, y + 5, 5.5, 0, 7); g.fill(); // Kreis mit Kantenglättung
g.fillText('Wäsche', x, y);                              // Text im Bild
R(x + 0.5, y, w, h, '#000000');                          // halbe Pixel, reines Schwarz
g.globalAlpha = 0.6; box(x, y, w, h, C.blue);            // durchsichtiges Möbel
g.rotate(0.3);                                           // gedrehtes Bild
```

### 1.5 Größen

Maßstab sind die Figuren: Erwachsene 24 px, Kind-Figur 18 px (§2.1).

| Ding | B×H px | Bezug |
|---|---|---|
| Türöffnung | – × 32 | Erwachsene + 8 |
| Kühlschrank / Kleiderschrank / Regal | 16×30 / 22×36 / 22×34 | die höchsten Möbel |
| Tisch / Sofa | 40×12 / 36×17 (Sitz 7) | Tischplatte in Hüfthöhe |
| Doppelbett / Kinderbett / Wiege | 44×16 / 30×15 / 22×16 | Liegehöhe 9 / 8 |
| Herd / Waschbecken / Toilette / Wanne | 18×17 / 14×20 / 11×16 / 34×14 | |
| Spielkiste / Puppenhaus | 16×11 / 14×14 | Kniehöhe der Kind-Figur |
| Schaukel / Baum | 30×42 / 40×76 | draußen |
| Fahrzeuge | §2.8 | |

- Im Haus sind bewegliche Dinge höchstens 44×40 px groß. Draußen und an anderen Orten sind größere Dinge möglich (Garage, Feuerwehrauto bis 44, Bus 64).
- Typische Höhen über dem Boden: Sitz 7–9, Tisch 12, Arbeitsplatte oder Herd 14–17, Waschbeckenrand 13–18.
- Antippbares ist **mindestens 10×10 px sichtbar** und hat **mindestens 12 px Trefferfläche, besser 16**. Bei unter 14 px Breite gibt der Kern je Seite 4 px dazu. Kleineres ist Deko oder steckt in einem Behälter (Fisch im Aquarium).
- Es gibt keine Perspektive und keine Verkleinerung in der Ferne. Ferne Kulisse ist hell, ohne Umriss und nicht antippbar.

### 1.6 Wand, Boden, Decke

- `wall: n` legt die Unterkante n px über den Boden. Fenster und Spiegel hängen auf 24, Bilder auf 30, Regalbrett, Wanduhr und Jobtafel auf 36 bzw. 30. Die Oberkante liegt höchstens 52 px über dem Boden.
- `ceiling: true` hängt ein Ding an die Decke (Deckenlampe 10×7, mittig).
- Wandsachen (`PS.LAYER.WALL`) liegen hinter allem. Hohe Möbel dürfen sie verdecken, Fenster nie ganz. Verschiebt man sie, wandern sie nur waagerecht auf ihrer Höhe im Haus.
- Bodensachen stehen auf `L.floorY(level)`. Losgelassen fallen sie und wackeln beim Aufkommen (`wiggle = 0.6`).
- Die Ebenen heißen `PS.LAYER`: `TALL` (Schrank, Regal), `FURN` (Sitz- und Liegemöbel, Geräte), `SMALL` (Vorgabe, Kleines davor).

### 1.7 Zustände zeigen

| Zustand | So zeigen | Vorbild |
|---|---|---|
| an / aus | Fläche ab 4×4 wechselt die Farbe, dazu Bewegung oder Partikel | Lampenschirm `#f2c6a0` → `#fff3b0` plus Lichtkegel (25 %); Herd grau → `#ff9a5a` plus Dampf |
| offen | Inneres sichtbar, Tür klappt mit `ink`-Kante zur Seite, Inhalt schaut heraus | Kühlschrank, Schrank, Spielkiste, Garagentor |
| in Benutzung | Figur in Pose plus Effekt | Wanne: Wasserlinie und Schaum |
| Wasser läuft | 1 px Strahl `#7fc8f0`, Blasen | Waschbecken, Feuerwehrschlauch |
| leer / halb / voll | drei Stufen, sichtbar am Inhalt | Sparschwein, Wunschzettel, Aquarium |

- Eine 1-px-Leuchte allein ist nie das einzige Zeichen.
- `open` schließt sich nach 1,4–1,6 s von selbst. `on` bleibt, bis das Kind wieder tippt.
- Was nicht dauerhaft laufen soll (Herd, Wanne, Dusche, Waschmaschine, Grill), geht aus, wenn niemand es nutzt, und ist nach dem Laden aus (`resetOnLoad`).
- Varianten kommen aus `o.variant` (persist), nicht aus Zufall pro Bild.

### 1.8 Nacht

- Die Nacht ist gemütlich und nie schwarz. Draußen dunkelt `#141838` höchstens 45 % ab, Zimmer ohne Licht 38 %. Zimmer mit Licht bekommen 16 % `C.lightWarm` dazu.
- Lampen haben `light: 'room'`. Neue Orte brauchen mindestens eine antippbare Laterne oder Lichterkette.
- Glas ist nachts dunkelblau mit Sternpunkten (`night`-Argument). Das gilt auch für Autofenster und Aquarien.
- Selbstleuchtendes ohne Zimmerlicht (Bildschirm, Lichterkette, Nachtlicht, Scheinwerfer, Glut, Blaulicht) bleibt nachts hell: Es wird als Render-Hook mit `z` zwischen `PS.Z.NIGHT` (70) und `PS.Z.HELD` (80) nachgezeichnet.
- Jede Figur bleibt im dunklen Zimmer erkennbar.
- Es gibt keine bedrohlichen Schatten, keine leuchtenden Augen und keine Gestalten im Dunkeln.

### 1.9 Effekte (Partikel)

| Art | Bedeutung | Bewegung | Ton |
|---|---|---|---|
| `heart` | Zuneigung: umarmen, streicheln, Gespräch | steigt auf, 1–3 Stück | `purr`, Plappern |
| `note` | Musik | steigt auf, 1 je Schlag | Musik |
| `star` | Spaß beim Spielen, neuer Können-Stern | steigt auf | `toys`, `skill_star` |
| `flower` | Natur, Freundlichkeit | steigt auf | `pop` |
| `sparkle` | Neues, Verwandlung, Kauf, Baby kommt, Ziel, Tippen ins Leere | kurz, 3–10 Stück | `sparkle` |
| `zzz` | schläft (nur dafür) | schräg nach oben, alle 3 s | `snore` |
| `bubble` | Wasser, Seife, Spülung, Löschwasser | steigt auf | `bubbles` |
| `steam` | Wärme: Kochen, Tee, Dusche, gelöschte Glut | steigt auf, halb durchsichtig | `stove` |
| Münze (`geld:muenze`) | Geld kommt oder geht | Bogen zum Stapel oder zum Ding | `coin_clink` |
| `sand` `paint` `leaf` `apple` `toy` `letter` | Material fällt heraus | Schwerkraft `g`, prallt ab (`floor`) | passend |

- Gefühle steigen auf, Material fällt.
- Höchstens 12 je `puff` und 200 im ganzen Spiel. Ein Partikel zeichnet höchstens 3 Rechtecke und lebt 0,7–2,6 s.
- Zuerst Vorhandenes nehmen. Neues wird über `particles:` registriert, die Symbole als 7×7 über `icons:` (höchstens 3 Farben, ohne Umriss, lesbar auf Creme und Nachtblau).
- Wetter besteht nicht aus Partikeln. Es hat einen eigenen Puffer von höchstens 150 Tropfen in einem Render-Hook.
- Kein Totenkopf, kein Blitzsymbol, keine Wutwolke, kein ✗, kein Ausrufezeichen. Für „grummelig“ gibt es das Igel-Symbol (§5.12).

```js
const L = PS.Loc.of(o), r = L.objRect(o), cx = r.x + r.w / 2;
PS.Sim.puff(S, o.loc, 'sparkle', cx, r.y, 4, { spread: 6 });                 // Gefühl / Neues
PS.Sim.puff(S, o.loc, 'sand', cx, r.y, 7, { vy: -40, g: 130, life: 1, floor: L.floorY(o.level), spread: 10 });
PS.Sim.sfx('sparkle');
```

### 1.10 Flammen (nur Lagerfeuer und Grill)

Die Eltern erlauben ein kleines Feuer, das die Feuerwehr löschen darf. Es gibt genau zwei Formen: **Lagerfeuer** (Steinkreis 14×6, Flammen höchstens 8×8) und **Grill** (Kugelgrill 12×16, Flammen höchstens 6×4, Rauchwölkchen).

- Flammen haben keinen Umriss und drei Töne: außen `C.red`, Mitte `C.orange`, Kern `C.yellow`. Drei Formen wechseln mit `Math.floor(t * 3) % 3`. Das ändert die Form, nicht die Helligkeit.
- Nachts gibt es einen warmen Schein (`C.lightWarm`, 15 %, 24×16) im Glanz-Durchgang (§1.8).
- Rauch ist weißgrau wie `steam`, langsam, höchstens 2 Wölkchen pro Sekunde, nie schwarz.
- Löschen: Ein Wasserbogen aus `bubble` lässt die Flammen in 1 s über drei Stufen schrumpfen. Dann folgen `steam`, `sparkle` und ein Regenbogen im Sprühnebel.
- Feuer breitet sich nie aus und brennt nie an Möbeln, Häusern, Bäumen, Figuren oder Tieren. Figuren halten mindestens 12 px Abstand, Kind-Figuren gehen nicht hin.

---

## 2. Figuren

### 2.1 Lebensstufen

Figuren sind frontal im Chibi-Stil gezeichnet, `(x, y)` ist die Mitte der Füße. Die Maße liefert der Kern (02 §4.10, `PS.Life.metrics(c)`). Packs rechnen nie selbst mit `stage === … ? … : …`. Die Höhe H bestimmt Trefferfläche, Blase, Auswahlherz und Tragehöhe.

| `stage` | H | Kopf | Rumpf | Beine | Tempo px/s | Stimme | Was sie kann |
|---|---|---|---|---|---|---|---|
| `baby` | 10 | 8×7 | 6×3 | 2 | – | ×1,6 | liegen, sitzen, getragen werden |
| `kleinkind` | 14 | 8×7 | 6×4 | 3 | 22, wippt | ×1,45 | laufen, spielen, essen, schlafen |
| `kind` | 18 | 9×8 | 7×5 | 4 | 34 | wie heute | (gibt es schon) |
| `teen` | 22 | 9×8 | 8×7 | 5 | 32 | ×1,1 | wie Erwachsene |
| `erwachsen` | 24 | 10×9 | 8×8 | 6 | 30 | wie heute | (gibt es schon) |
| `senior` | 23 | 10×9 | 8×8 | 5 | 24 | ×0,95 | grau oder weiß, oft mit Brille |

- `drawHead` setzt die Augen für Kopfbreite 9–10. Bei Breite 8 rücken sie nach außen: `ex1 = hx + 1`, `ex2 = hx + hw - 3`. Babys haben 1×1-Augen und höchstens 1 px Mund.
- Senioren wirken nicht gebrechlich. Ein Stock ist keine Pflicht, und sie freuen sich genauso. Die Brille kommt über `looks.accessory`:
  ```js
  const glasses = (ex) => { R(ex - 1, ey - 2, 4, 1, C.inkSoft); P(ex - 1, ey - 1, C.inkSoft); P(ex + 2, ey - 1, C.inkSoft); };
  ```
- **Älterwerden** ist standardmäßig aus (Schalter im Elternmenü). Von selbst wächst nur ein neugeborenes Baby zum Kleinkind heran, morgens mit Funkeln. Mit eingeschaltetem Schalter gilt, was `wachsen` festlegt, aber keine Figur wird von selbst älter als die Kind-Figur.
- Ein Baby auf dem Arm nutzt `attach`: Die tragende Figur hält beide Arme vor dem Bauch, der Babykopf liegt an ihrer Schulter, davor ein Bündel in Deckenfarbe. Ein liegendes Baby ist Kopf plus Decke und wird nie gedreht.
- Babys und Tiere fallen sanft. Losgelassen sinken sie mit höchstens 60 px/s und landen auf Funkeln, ohne `whee` und ohne lauten `land`-Ton.

### 2.2 Babybauch

Nur Erwachsene haben einen Babybauch, in drei Stufen (`c.ext.wachsen.bauch` = 1–3). Er wird frontal gezeichnet: eine runde Wölbung innerhalb der Arme, die über die Taille hängt, mit Glanzpunkt oben links. Die Stufe wechselt morgens mit `sparkle`. Gezeichnet wird er als `charLayer` auf Höhe `koerper`, also nach dem Rumpf und vor den Armen.

```js
// Stufe n hängt n px unter die Taille; letzte Zeile = untere Rundung. Breite = Rumpf (8).
const BELLY = [null,
  ['..hss...', '.kssssk.', '..kkkk..'],
  ['..hss...', '.hsssss.', 'kssssssk', 'kssssssk', '.kkkkkk.'],
  ['..hss...', '.hsssss.', 'ssssssss', 'kssssssk', 'kssssssk', 'kssssssk', '.kkkkkk.'],
];
const HELL = {}, hell = (col) => HELL[col] || (HELL[col] = U.mix(col, C.white, 0.35));
charLayers: [{ id: 'wachsen:bauch', z: 'koerper', when: (c) => !!(c.ext.wachsen && c.ext.wachsen.bauch),
  draw(S, c, F) {
    const n = c.ext.wachsen.bauch, rows = BELLY[n];
    map(F.bx, F.bodyTop + F.bh + n - (rows.length - 1), rows, { k: C.ink, s: F.out.shirt, h: hell(F.out.shirt) });
  } }],
```

Prüfe den Bauch mit allen Outfit-Stilen, im Sitzen und beim Gehen.

### 2.3 Hautfarben

Mindestens sechs Töne, jeweils mit passender Wange. Auf dunkler Haut bekommen Augen und Mund einen tieferen Ton. Der Umriss bleibt `C.ink`.

| # | Haut | Wange | Augen / Mund | Mund offen |
|---|---|---|---|---|
| 1 | `#fbe3cf` | `#f7a3a3` | `C.ink` | `#a3443f` |
| 2 | `#f6d0b1` (Mama, Kind) | `#f7a3a3` | `C.ink` | `#a3443f` |
| 3 | `#e2a982` (Papa) | `#ef8f84` | `C.ink` | `#a3443f` |
| 4 | `#c68a5c` | `#e07f6e` | `C.ink` | `#8a3434` |
| 5 | `#9c6440` | `#c96d5a` | `#22171a` | `#3a1c1c` |
| 6 | `#6e4430` | `#a8584a` | `#1c1315` | `#2a1416` |

Listen in `PS.R.looks` werden nur hinten erweitert und nie umsortiert.

### 2.4 Haare

- Farben: Schwarzbraun `#3b2a2a`, Schwarz `#2e2326`, Braun `#8a4b2a`, Kupfer `#c8642e`, Blond `#f2c14e`, Hellblond `#f7e3a1`, Grau `#b8b2bf`, Weiß `#eeeae4`. Im Figurenmacher gibt es dazu Spaßfarben: Rosa `#f49ac1`, Hellblau `#7fd0e8`, Lila `#a27ad8`.
- Frisuren mit der Signatur `(hx, hy, hw, col, hh)`. Es gibt `short`, `long` und `pigtails`. Neu kommen dazu:
  - `bob`
  - `zopf` (2×4 seitlich)
  - `locken` (1–2 px Volumen, 2–3 helle Pixel)
  - `dutt` (4×3 oben)
  - `kranz` (Haarkranz)
  - `tuch` (Kopftuch in Stofffarbe)
- Haare haben keinen Umriss. Sie überdecken die obere Kopflinie und ragen 1 px darüber hinaus. Ein Bart ist unabhängig von Frisur und Outfit.

### 2.5 Outfits

Outfits `{ shirt, pants, style }` stehen in `PS.R.looks.outfits`. Es wird **nur angehängt**, nie umsortiert.

| Stil | Aussehen | Wann |
|---|---|---|
| `shirt`, `overall`, `stripes` | wie heute | Alltag |
| `dress` | Rock je Seite 2 px breiter als der Rumpf, Saum dunkler, Beine in Hautfarbe | Alltag, für alle Figuren |
| `pyjama` | weiße Tupfen | Bett |
| `swim` | Rumpf ganz im Badestoff mit 1 px Träger, Arme und Beine in Hautfarbe; für alle Figuren gleich bedeckt | Strand, Becken |
| `rain` | Jacke `C.yellow`, Kapuze als 1 px Rand über dem Haar, Stiefel als unterste 2 Beinreihen | Regen |
| `winter` | Jacke mit Saum 1 px breiter, Schal in Kontrastfarbe, Mütze mit Bommel, Fäustlinge | Schnee |
| Arbeitskleidung | Schürze, Kittel, Helm, Latzhose, Gärtnerhut (`charLayers`), für alle Figuren gleich geschnitten | Beruf |
| Zubehör | Partyhut (Kegel 3×4), Sonnenhut, Brille, Sommersprossen, Abzeichenstern (§5.13) | – |

- Der Kleiderschrank wechselt nur Alltags-Outfits. Wetter- und Arbeitskleidung ziehen die Packs von selbst an, immer mit `sparkle`-Partikeln und Ton.
- Umgezogen wird verdeckt (im Schrank) oder als Funkel-Wechsel. Unterwäsche und Nacktheit kommen nie vor. Kein Outfit gehört zu einem Geschlecht.

### 2.6 Gesichter

| Ausdruck | Pixel | Wann |
|---|---|---|
| `neutral` | Augen 1×2, Mund 2×1 | Normalfall, auch „zufrieden“ |
| `happy` | Augen als ^, Mund lächelnd | glücklich, verspielt |
| `sad` | normale Augen, Mund als 3-px-Bogen nach unten | traurig (kurz) |
| `sleep` | Augen als 2×1-Striche, Lächeln | schläft, müde mit halben Augen |
| `wow` | Augen 2×2, Mund offen 2×2 | aufgeregt, getragen, fällt |
| `open` | Mund offen | spricht, isst |
| `proud` | `happy`, dazu die Pose Hände in die Hüften (Arme seitlich angewinkelt) | stolz |
| `inspired` | Augen 2×2 mit 1 px `C.white`-Glanz, kleines o als Mund | inspiriert |
| `bored` | beide Augen 1 px zur Seite, Mund 2×1 schief | gelangweilt |
| `pout` | Schmollmund 2×1 vorn plus 1 px Backe je Seite in Wangenfarbe, **keine Brauen** | grummelig |
| `shy` | Augen 1 px tiefer und 1×1, Wangen 2×1 in `C.cheek`, kleines Lächeln | verlegen |
| `sniffly` | `neutral`, dazu 1 px Nase in `C.red`, manchmal `sleep`-Augen | leicht erkältet |
| `blink` | `sleep`-Augen für 0,12 s, alle 3–6 s | im Stehen |

Nicht erlaubt sind böse Brauen, Tränen, Angst, Ekel und ein fieses Grinsen.

### 2.7 Tiere

Tiere werden **von der Seite** gezeichnet, wie die Katze. Körper und Kopf haben einen `ink`-Umriss, die Beine sind 1 px im dunklen Ton, das Auge 1 px `C.ink`, Nase und Ohrinneres 1 px `C.cheek`.

| Tier | B×H px | Wo | Bewegung | Ton |
|---|---|---|---|---|
| Katze | 12×10 | überall | 26 px/s, hüpft, rollt sich ein | `meow`, `purr` |
| Hund | 14×11 | überall | 32 px/s, Schwanz `floor(t*8)%2` | `haustiere:dog_wuff` (leise) |
| Hase | 10×9, Ohren +3 | Garten, Stall | hoppelt 3 px alle 0,6 s | – |
| Meerschweinchen, Hamster | 7×5 | nur im Gehege oder Käfig (Tippziel) | wuselt | leises Quieken |
| Fisch | 5×3 | nur im Aquarium | Sinusbogen, Blasen | `fish_bubble` |
| Vogel | 5×5 | Käfig, Ast | hüpft | `bird` |
| Pony | 28×24, Rücken 14 | nur draußen | 24 px/s, Reiten (`ride`) | sanftes Wiehern |
| Hühner | 8×8 | Hof | picken | leises Gackern |

- Die Farben sind natürlich und pastellig. Ein schwarzes Tier ist `#4a3d3d`, ein weißes `C.white`.
- Tiere beißen, jagen und knurren nicht. Sie fangen keine Tiere, laufen nicht weg und hungern nie. Einen Wunsch zeigt eine Blase mit Napf.
- In der Tierpraxis gibt es nur Vorsorge (§6.1). Tiere werden nicht krank.

### 2.8 Fahrzeuge

Fahrzeuge werden von der Seite gezeichnet, rundlich und freundlich, mit Umriss. Sie haben **keine Gesichter**, sonst sähen sie wie fremde Marken aus. Räder sind 7×7-Karten (Ring `C.ink`, Reifen `C.greyDark`, Nabe `C.grey`, 1 px Glanz). Beim Fahren wechseln zwei Nabenbilder (`floor(t*8)%2`), gedreht wird nichts.

| Fahrzeug | B×H px | Bezug |
|---|---|---|
| Bobbycar / Dreirad | 12×10 | Sitz auf 6; Kleinkind und Kind-Figur |
| Roller | 10×14 | Lenker auf Brusthöhe der Kind-Figur |
| Fahrrad | 16×12 | Räder 7×7, Sattel auf 10 |
| Kinderwagen | 20×18 | Griff auf Hüfthöhe der Erwachsenen |
| Familienauto | 40×20 | Dach unter dem Kopf der Erwachsenen; Insassen sind nur als Köpfe in den Fenstern zu sehen (wie in der Wanne) |
| Feuerwehrauto | 44×30 | Leiter fährt bis 60 aus |
| Bus | 64×32 | nur als Ereignis an der Haltestelle, 4 Fenster mit Köpfen |
| Garage | 44×36 | Rolltor 40×24 |

- Kinderfahrzeuge fahren 40 px/s hin und her. Das Auto hüpft bei der Fahrt 1 px (`floor(t*6)%2`). Im Fahrt-Zwischenspiel (3 s) ziehen zwei Kulissenebenen mit höchstens 60 px/s vorbei.
- Es gibt keinen Verkehr, keine Straßenszenen mit fremden Autos, keine Unfälle und kein Rennen. Erwachsene sitzen am Steuer, Kind-Figuren hinten.
- Scheinwerfer sind `C.lightWarm` und leuchten nachts (Glanz-Durchgang). „Blinzeln“ heißt: einmal 0,2 s aus. Das Blaulicht der Feuerwehr misst höchstens 3×2 px und blinkt mit höchstens 2 Hz.

---

## 3. Bewegung und Gefühl

### 3.1 Takt

Animationen laufen über `S.time` bzw. `c.anim`, nie über `Date.now()`. Das Zeittempo (Pause, ×3) bremst nur die Spielzeit. Animationen, Antippen und Töne laufen immer weiter.

| Bewegung | Formel | Frequenz |
|---|---|---|
| Laufen | `Math.floor(t * 8) % 4` | 2 Schritte/s |
| Spielen, Graben | `Math.floor(t * 4) % 2` | 2 Hz |
| Malen, Kochen, Waschen | `Math.floor(t * 3) % 2` | 1,5 Hz |
| Flammen | `Math.floor(t * 3) % 3` | 1 Formzyklus/s |
| Reiten, Tanzen | `Math.sin(t * 6)` bzw. `t * 9`, ±1 px | ≈ 1–1,4 Hz |
| Auswahlherz | `Math.abs(Math.sin(t * 4)) * 3` | hüpft |
| Wackeln beim Antippen | `Math.sin(t * 30) * 1.5 * wiggle`, `wiggle` sinkt um 1,5/s | kurz |
| Wind | `Math.sin(t * 0.8) * 0.6` | langsam |

Posen laufen mit 1–4 Hz, nie über 8 Bilder pro Sekunde, Hintergrund unter 1 Hz. Ausschläge sind 1–3 px groß, Wackeln dauert höchstens 2 s. Wege sind an `dt` gebunden (höchstens 0,1 s).

### 3.2 Aufkommen, Erscheinen, Verschwinden

- **Landen:** `bounce = 1` staucht um 2 px und klingt in 0,33 s ab, dazu `land`. Möbel wackeln beim Aufkommen. Die Schwerkraft ist 520 px/s².
- **Antippen ohne Funktion:** wackeln und `tap`. **An der Grenze** (volle Kiste, 8 Figuren): Das Symbol wackelt, ohne Ton für Fehler.
- **Erscheinen:** Neues fällt von oben oder taucht mit `sparkle` auf. Rad-Knöpfe und Blasen springen mit `U.easeOutBack` in 0,15 s auf.
- **Verschwinden:** Nichts verschwindet einfach. Figuren gehen winkend hinaus, Dinge wandern in die Kiste, Gegessenes löst sich in `sparkle` auf, Münzen fliegen zum Stapel.
- Kleines klingt höher (Katze landet mit `pitch: 1.5`, Möbel mit `0.8`).

### 3.3 Wie lange etwas dauert

| Was | Dauer |
|---|---|
| Winken / Freude | 1,0 s / 0,8–1,2 s |
| Gedankenblase | 2,6 s, frühestens alle 6–9 s |
| Gefühlssymbol über dem Kopf | 2,6 s beim Wechsel; bleibt in der Anzeige oben links |
| traurig, grummelig, gelangweilt | höchstens 60 s, enden bei jedem positiven Anlass ab Stärke 2 |
| Schnupfen | höchstens bis zum nächsten Morgen; mit Tee und Bett sofort weg |
| Gespräch / Streicheln | 5,5 s (Wechsel 1,3 s) / 3 s |
| Münzflug | 0,4–0,6 s je Münze, gestaffelt um 60–90 ms |
| Fahrt-Zwischenspiel | 3 s |
| Nach einem Befehl des Kindes wartet die Figur | 8 s (`cmdT`) |

### 3.4 Lichtschutz (Fotosensibilität)

- Große Flächen (über 16×16 px oder mehr als 10 % des Bildes) ändern ihre Helligkeit nur als Überblendung von mindestens 0,5 s. Das gilt für Tag/Nacht, Zimmerlicht, Ortswechsel, Jahreszeit und die Ankunft des Babys.
- Kleine Lichter bis 4×4 px blinken höchstens mit 2 Hz: Blaulicht, funkelnder Wunschzettel, Ortsknopf. Bunte Flächen wie das Fernsehbild wechseln höchstens alle 0,5 s, nie zwischen ganz hell und ganz dunkel. Flammen ändern die Form, nicht die Helligkeit.
- Es gibt keine Blitze, kein Stroboskop, kein weißes Aufblitzen (auch beim Foto nicht) und kein Kamerawackeln.

### 3.5 Kamera

- Die Kamera bewegt sich nur auf drei Wegen: wenn das Kind wischt (mit Ausrollen), wenn es beim Tragen den Rand berührt (34 px Randzone), oder wenn die ausgewählte Figur aus dem Bild läuft und das letzte Wischen 2,5 s her ist.
- Es gibt keinen Zoom, keinen Schnitt und kein Ruckeln.
- Bei großen Momenten (Baby kommt, Geburtstag, Feuerwehreinsatz) darf sie einmal sanft hinfahren (etwa 1 s). Voraussetzung: Kein Finger liegt auf dem Bildschirm und das letzte Wischen ist mindestens 2,5 s her.
- Ein Ortswechsel (`PS.UI.showLocation`) blendet in etwa 0,5 s über, höchstens auf 60 % `#2a2440`, nie auf Schwarz oder Weiß. Reist eine Figur, die das Kind geschickt hat, schwenkt die Ansicht mit. Reist sie von selbst, wackelt nur ihr Ortsknopf.

---

## 4. Ton

### 4.1 Grundsätze

- Jeder Ton wird zur Laufzeit mit Web Audio erzeugt. Keine Tondateien, keine Aufnahmen, kein Netz.
- Töne sind meist unter 1 s lang, höchstens 2,5 s (am längsten sind heute `snore` und `ding` mit knapp 1,5 s). Sie setzen weich ein (Anstieg ≥ 2 ms, Rauschen ≥ 3 ms) und klingen exponentiell aus.
- Nichts ist lauter als die lautesten vorhandenen Töne (§4.2). Kein Ton erschreckt: kein Knall, kein Alarm, kein Fehler-Summer, keine quietschenden Bremsen. Die einzige Sirene ist das leise Tatütata (§4.6).
- Die Energie liegt zwischen 150 und 3000 Hz. Lang gehaltene Töne über 4 kHz gibt es nicht, Brummen unter 80 Hz auch nicht. Rechteckwellen sind höchstens `v: 0.08` laut.
- Wiederholte Töne (Schritte, Essen, Münzen, Umgebung) bekommen ±10 % `pitch`-Zufall, eine Lautstärke ≤ 0,6 und einen Mindestabstand.
- Ein Antippen löst höchstens drei Töne aus. Es spielen höchstens 24 Stimmen und 2 Loops gleichzeitig.
- Ton aus gilt für alles. Loops enden bei `setMuted(true)`.

### 4.2 Lautstärkegrenzen (Offline-Prüfung)

`tools/audio-test.html` → `offlineCheck()` rechnet jeden Ton durch eine Verstärkung von 0,5. Der Test schlägt erst bei einer Spitze ≥ 0,9 oder einer Dauer über 2,5 s an. **Für Packs gelten diese strengeren Grenzen**, gemessen am 18.12.2026:

| Art | Spitze (peak) | Beispiele heute |
|---|---|---|
| Hintergrund, Umgebung, Loops, Uhr | ≤ 0,15 | `cricket` 0,04, `bird` 0,08, `step` 0,05, Radio 0,15 |
| Höhepunkt (Neues, Freude, Münzen): hell statt laut | ≤ 0,20 | `sparkle` 0,09, `wardrobe` 0,12, `letter` 0,13, `happy` 0,19 |
| Bedienklick, Schalter | ≤ 0,25 | `lamp` 0,16, `tap` 0,24, `pop` 0,25 |
| Aktion, Gerät, Tier, Hupe, Sirene | ≤ 0,30 (Sirene ≤ 0,25) | `meow` 0,22, `splash` 0,25, `eat` 0,28, `land` 0,29 |
| Absolute Obergrenze | ≤ 0,35 | Plappern `excited` 0,35, `giggle` 0,33, `flush` 0,33 |

Die Untergrenze liegt bei 0,01.

### 4.3 Namen und Eintragen

- Klänge werden im Pack über `sounds:` registriert, Loops über `loops:`, Umgebung über `ambients:` (02 §4.15). Sie heißen `<packId>:<name>`, wobei `name` englisch und klein mit `_` ist: `geld:coin_clink`, `wachsen:baby_coo`, `fahrzeuge:car_honk`. Die Grundtöne behalten ihre Namen.
- Abgespielt wird über `PS.Sim.sfx(name, { pitch, volume })`, `PS.Sim.loop(name, on)` und `PS.Sim.say(c, mood, n)`, nie direkt über `PS.audio`.
- Nimm zuerst Vorhandenes und variiere `pitch` und `volume`: `tap pop pickup drop land eat fridge stove flush splash bubbles wash snore yawn tv_on tv_off door ding meow purr swing dig paint toys rock wardrobe sparkle lamp step giggle happy letter leaves bird whee cricket`.

### 4.4 Plappern

Die Figuren sprechen eine eigene Silbensprache aus zufälligen Vokalen. Feste Wörter gibt es nicht.

| Stimmung | Wann |
|---|---|
| `happy` | Begrüßung, Benutzen, Gespräch, Heimkommen |
| `neutral` | Gespräch |
| `excited` | hochgehoben, Befehl bekommen, neues Outfit, Baby ist da, Einzug, Lohn |
| `sleepy` | aufgeweckt, Schnupfen |
| `sad` | nur zur Blase bei niedrigem Bedürfnis oder kurz traurig: 2 Silben, in der Hälfte der Fälle gar nicht |

- Es gibt kein Weinen, Schreien oder Schimpfen. Grummelig heißt höchstens ein `hmpf` (`gefuehle:mood_pout`), verlegen ein leises Kichern. Ein Baby quengelt höchstens mit 2 Silben.
- Neue Stimmungen (`coo` für Babys) bleiben weich. Jede Figur plappert immer nur einmal gleichzeitig.

### 4.5 Musik

- Musik kommt nur aus sichtbaren Dingen: Radio, Instrumente, Spieluhr, Ständchen, Klatschlied. Hintergrundmusik gibt es nicht, nur einzelne Vögel und Grillen.
- Instrumente spielen kurze Motive in **C-Dur-Pentatonik**, passend zum Radio (C-Dur, 100 BPM).
- Dauermusik blendet in 0,3 s ein und aus.
- Keine bekannten Melodien, auch kein „Zum Geburtstag viel Glück“. Wir schreiben eigene Motive.

### 4.6 Geld, Uhr, Fahrzeuge, Feuerwehr

| Klang | Wie | Spitze | Regeln |
|---|---|---|---|
| `geld:coin_clink` | 2 Teiltöne um 1,8–2,6 kHz, 0,15 s | ≤ 0,15 | ±8 % `pitch`; höchstens 5 je Ereignis, Abstand ≥ 60 ms, egal wie viele Münzen |
| `geld:coin_rain` | 5–6 Klinger in 0,6 s, leicht fallend | ≤ 0,20 | Lohn, Wunsch erfüllt, Verkauf |
| `geld:piggy_oink` | weicher Vokal-Grunzer um 180 Hz | ≤ 0,25 | niedlich, nie eklig |
| `geld:stand_bell` | Glöckchen wie `ding`, leiser | ≤ 0,15 | |
| Kasse `stadt:shop_beep` | Sinus 1 kHz, 0,08 s | ≤ 0,12 | 1 Piep je Ware; danach `ding` (0,6) |
| Kaufen | `pop` und `sparkle` | – | es gibt **keinen** Verlustklang |
| Münzen reichen nicht | `pop` und Papierrascheln (Wunschzettel) | – | kein Fehlerton |
| `uhr:clock_tick` | Holz-Tick, 0,05 s | ≤ 0,15 | nur beim Antippen, kein Dauerticken |
| `uhr:clock_fast` / `clock_pause` | 3 Töne steigend / fallend | ≤ 0,15 | Tempowechsel |
| `uhr:clock_chime` | 2 weiche Glockentöne | ≤ 0,15 | Wanduhr beim Antippen; von selbst höchstens morgens und abends, nur wenn sichtbar |
| `fahrzeuge:car_engine` | gefiltertes Brummen 100–160 Hz mit Tremolo | ≤ 0,15 | beim Anfahren ≤ 1,5 s; in der Fahrt als Loop ≤ 0,10 |
| `fahrzeuge:car_honk` | freundliches Tüt-tüt, 2× 0,12 s | ≤ 0,20 | höchstens 1 je 0,5 s, nie Dauerhupen |
| `fahrzeuge:bike_bell` / `bus_chime` / `garage_door` | Klingel / Gong / weiches Rollen | ≤ 0,15 | |
| Martinshorn `stadt:fire_siren` | leises Tatütata (Dreieck, etwa 440/587 Hz, Tiefpass), 2 Zyklen | ≤ 0,25, ≤ 1,5 s | nur beim Antippen des Feuerwehrautos oder zu Einsatzbeginn, höchstens alle 20 s, nie nachts von selbst, nie als Loop |
| Löschen | `splash` leise, dann `stove`-Zischen, dann `sparkle` | – | kein Knistern-Loop über 2 s |
| Schnupfen `sneeze` | weiches „hatschi“ als Vokal | ≤ 0,20 | höchstens alle 20 s |

---

## 5. Bedienung für eine Fünfjährige

### 5.1 Gesten

- Es gibt nur **Antippen** und **Ziehen**, und nur der erste Finger zählt. Doppeltipps, Zoomen und Wischgesten mit Bedeutung gibt es nicht. Langdrücken ist allein dem Zahnrad vorbehalten (1,5 s).
- Ein Tippen wird erst nach 10 Bildschirmpixeln Bewegung zum Ziehen. Gezogen werden Figuren, Tiere und Dinge mit `movable`. Alles andere schiebt beim Ziehen die Ansicht.

| Geste | Wirkung |
|---|---|
| Figur antippen | auswählen (Herz, Winken, Plappern) |
| Ding antippen, eine Figur ist ausgewählt | die Figur geht hin und benutzt es |
| Ding antippen, keine Figur ausgewählt | Spielzeug-Reaktion (`tap`) |
| Boden antippen | die ausgewählte Figur geht hin, sonst funkelt es |
| Figur auf ein Möbel ziehen | benutzen |
| Figur auf eine Figur oder ein Tier ziehen | **Rad** (§5.14); ohne das Pack `miteinander` umarmen sie sich |
| Ding auf eine Figur ziehen | Hand-Ding (halten, benutzen, verschenken) |
| Figur auf einen Ortsknopf ziehen | reist dorthin |
| Figur auf die Haustür ziehen | zieht winkend aus, in die Ablage |
| Ding beim Tragen auf die Kiste ziehen | wegräumen |
| Gleiches Ding noch einmal antippen | **Durchwechseln** zur nächsten Variante |

Neue Packs bauen nur auf diese Gesten. Ein neues Ding bekommt ein `tap` und meist ein `use`.

### 5.2 Rückmeldung

- **Jede** Berührung bekommt im selben Frame Bild und Ton, auch ein Tippen ins Leere (`sparkle`).
- Es gibt kein Scheitern und kein „Nein“. Ist ein Platz besetzt, macht die Figur dort Platz. Geht etwas für diese Figur nicht, macht sie etwas Freundliches anderes: Die Kind-Figur rührt am Tisch, statt am heißen Herd zu stehen. Reichen die Münzen nicht, kommt das Ding auf den Wunschzettel. An einer Grenze wackelt das Symbol.
- Ablageziele sind großzügig: 4 px daneben oder 12 px darüber zählt noch.

### 5.3 Größen

- Spielbare Ziele haben mindestens **12 px Trefferfläche** (etwa 35–45 CSS-Pixel), besser 16.
- Knöpfe sind 16×16 px (mit Schattenkante 16×17), mit 2 px Zugabe beim Treffen. Rad-Knöpfe sind rund und ebenfalls 16×16.
- Farbfelder und kleine Kacheln sind mindestens 14×14 px groß, mit 2 px Abstand.

### 5.4 Ohne Text

- Für das Kind gibt es **keinen Text und keine Ziffern**. Mengen werden gezeigt: Münzstapel, Sterne, Perlen, Kerzen.
- Einzige Ausnahme ist die kleine Münzzahl für die Eltern (§5.11), mit dem Schalter „Zahl zeigen“, standardmäßig an.
- Symbole messen 7×7 px. Sie sind einfarbig `C.ink` auf Creme (Knöpfe) oder bis zu dreifarbig (Gefühle, Orte, Eigenschaften). Jedes zeigt ein Ding, kein abstraktes Zeichen.
- Ein aktiver Zustand wird gelb hinterlegt (`#fff3b0`).
- Oben links bleibt der ausgewählten Figur vorbehalten.

### 5.5 Bildtafel und Kataloge

Die Bildtafel (`PS.UI.panel`) ist die einzige Liste für Kinder. Sie wird für Möbelkiste, Figurenmacher, Kostüme, Fahrziele, Familienbuch und Fotos verwendet.

- Sie belegt die untere Bildhälfte. Darüber steht eine Reiterleiste mit 16×16-Bildknöpfen; der aktive Reiter ist gelb und 2 px höher. Rechts sitzt der Schließen-Knopf (Pfeil). Darunter gibt es keine weitere Ebene.
- Die Tafel ist cremefarben mit 1 px `ink`-Umriss. Kacheln für Dinge messen 48×44, für Farbfelder 16×16, mit 2 px Abstand. Wischen blättert seitenweise. Seitenpunkte aus 2×2-Pixeln zeigen die Position, eine aktive Seite ist ein `ink`-Punkt.
- Ein Ding erscheint in der Kachel **im Maßstab 1:1** mit seinem `draw`. Ist es größer als die Kachel, bringt es ein eigenes `thumb` mit. Verkleinert wird nie.
- Ein **Preis** steht unten rechts als Münzstapel: 1–5 Münzen, ab 10 ein Säckchen, ab 100 eine Truhe (Formen wie §5.11), ohne Ziffer. Was schon gekauft ist, hat keinen Preis. Was nicht reicht, hat blasse Münzen, bleibt aber antippbar und kommt dann auf den Wunschzettel. Nichts ist ausgegraut. Der Reiter „Neu“ funkelt.
- Tippen holt das Ding: Es fällt mit `sparkle` in die Bildmitte, das Kind zieht es dann weiter. Aus der Tafel herausziehen geht nicht.
- Der Vorrat ist unbegrenzt. Gekauftes bleibt Eigentum, Wegräumen und Wiederaufstellen kosten nichts.

### 5.6 Alles umkehrbar

- Was das Kind tut, macht es mit denselben Gesten wieder rückgängig: zurückziehen, noch einmal tippen, anders anziehen.
- **Einziehen darf das Kind selbst:** im Familienbuch (Plus, Baukasten, Häkchen) oder indem es einen Gast über Nacht bleiben lässt. Es gibt einen Elternschalter „Kind darf Figuren einziehen lassen“, standardmäßig an. Wer neu kommt, klingelt, trägt einen Koffer herein und umarmt alle.
- **Ausziehen** heißt: Die Figur winkt, nimmt ihren Koffer und geht durch die Haustür in die Ablage. Von dort holt das Kind sie zurück, samt Aussehen, Herzen und Eigenschaften. **Gelöscht wird nie**, auch nicht über das Elternmenü. Nur „Neues Spiel“ setzt alles zurück.
- Nichts, was das Kind hingestellt hat, verschwindet von selbst. Essen wird verbraucht, aber es gibt immer neues.

### 5.7 Elternmenü

- Es öffnet sich, wenn man das Zahnrad 1,5 s hält, und ist die einzige Stelle mit Text.
- Hier liegen Einstellungen und alles Endgültige: Neues Spiel, Möbel zurück, Spielstand, Vollbild, Pakete abschalten, Geld „aus/sanft“ und „Zahl zeigen“, Tempo für das Kind, Älterwerden (Standard aus), Jahreszeit (Standard alle 8 Spieltage), Arbeit und Kita (Standard werktags), „Kind darf Figuren einziehen lassen“, „Ein Baby kommt“.
- Die Liste ist flach, jedes Pack bringt seinen Abschnitt mit. Gefährliches muss zweimal angetippt werden. Jede Änderung meldet sich mit einem kurzen Satz.

### 5.8 Kein Druck

- Die Uhr (§5.10) zeigt die Zeit, aber ohne Ziffern, Wecker, Countdown oder „zu spät“.
- Sterne gibt es nur als Wachstum: Können-Sterne und Arbeitsabzeichen sinken nie und werden nie zwischen Figuren verglichen. Es gibt keine Punkte, Bewertungen, Ranglisten, Prüfungen oder Sammelzähler („3 von 10“). Fehlende Sticker sind graue Umrisse.
- Es gibt keine täglichen Belohnungen, keine Serien und kein „Komm morgen wieder“. Die Spielzeit läuft nur, solange gespielt wird.
- Geld setzt nie unter Druck: keine Angebote mit Zeitlimit, keine Glücksspiele um Münzen (Lose, Überraschungskisten). Auch ohne Münzen ist alles Nötige da.
- Bedürfnisse fallen nie unter 5. Pflanzen lassen höchstens die Köpfe hängen, Essen verdirbt nicht.

### 5.9 Bildschirm-Aufteilung

| Bereich | Inhalt | Maße |
|---|---|---|
| oben links | ausgewählte Figur: Kopf, Bedürfnisse, Gefühlssymbol | Kasten ab (3, 3), höchstens 100×21 |
| oben Mitte | Uhr und Münzstapel (Anzeigen; Antippen: Tempo bzw. Sparschwein grunzt) | höchstens 60×22, mittig bei `V.viewW / 2` |
| oben rechts | Tag/Nacht, Ton, Kamera | 16×16, Abstand 20, höchstens 1 Knopf je Pack |
| unten links | Kiste, Familienbuch | 16×16, Abstand 20 |
| unten rechts | Zahnrad | |
| links | Ortsleiste (§5.15) | ab y = 28, endet 44 px über `V.H` |

- Vollbild wandert ins Elternmenü.
- Prüfe auf 288 px Breite: Zwischen Anzeige, Uhr und Knöpfen bleibt jeweils mindestens 4 px Luft.
- Die Oberfläche wird nachts nicht abgedunkelt.

### 5.10 Pixeluhr

- **Zifferblatt 15×15:** rund aus einer `map`, Umriss `C.ink`, Fläche `C.white`. 4 Hauptstriche (12/3/6/9) sind 2 px `C.ink`, 8 Nebenpunkte 1 px `C.inkSoft`. Ziffern gibt es nicht.
- **Zeiger:** Der Stundenzeiger ist 3 px `C.ink`, der Minutenzeiger 5 px `C.red`, die Mitte 1 px `C.red`. Beide kommen aus einer Tabelle mit 12 festen Pixel-Linien (Bresenham, ohne Kantenglättung). Der Minutenzeiger springt in 5-Minuten-Schritten, einen Sekundenzeiger gibt es nicht.
- Rechts neben der Uhr steht Sonne oder Mond (7×7, vorhandene Symbole).
- **Wochenperlen:** 7 Perlen à 3×3 mit 1 px Abstand unter der Uhr, in Regenbogenfarben (Mo `C.red` … So `C.pink`). Samstag und Sonntag sind Herzperlen 5×4 (zu Hause). Die heutige Perle hat einen `ink`-Ring und hüpft 1 px (`abs(sin(t*4))`). Ein Kalenderbildchen (Torte, Fest) ersetzt seine Perle als 5×5-Bild. Uhr samt Perlen ist höchstens 31×21 px groß.
- **Tempo:** Ein 5×5-Zeichen unten rechts an der Uhr: ▶ normal, ▶▶ schnell, ‖ Pause. In der Pause stehen die Zeiger still, nichts wird grau.
- Die **Wanduhr** (10×12, Wand 36) zeigt dieselbe Zeit mit 2-/3-px-Zeigern und hat ein Pendel, das ±2 px schwingt (`sin(t*3)`).

### 5.11 Münzen

Die Farben stehen lokal im Pack: Gold `C.yellow`, Glanz `#fff3b0`, Kante `#d9a93a`.

- **Münze im Stapel:** 7×3 (oben 7×2 Gold mit 1 px Glanz links, darunter 1 px Kante), mit `ink`-Umriss. Jede Münze sitzt 1 px über der vorigen, 10 Münzen sind also 12 px hoch.
- **Stufen:** 1–10 Münzen als Stapel. Ab 10 steht links daneben ein Säckchen 9×9 (`C.brown` mit Goldrand oben), ab 100 an seiner Stelle eine Truhe 13×10 mit Goldglanz. Die Stufen gehen sichtbar nur aufwärts. Wird ausgegeben, schrumpft der Stapel sanft über die Münzflüge. Die ganze Münzanzeige ist höchstens 21×18 px groß und steht 4 px rechts der Uhr.
- **Null Münzen:** ein leeres Schälchen 9×3, nie rot, nie traurig.
- **Zahl für Eltern:** eigene 3×5-Pixelziffern in `C.inkSoft`, 1 px unter Stapel und Säckchen, höchstens 4 Stellen, sonst „9999“. Sie ist ausgeblendet, wenn „Zahl zeigen“ aus ist. Sie wird nie größer und nie bunt, damit sie den Blick des Kindes nicht anzieht.
- **Verdienen:** Höchstens 8 Münzen (`geld:muenze`, 3×3 Gold mit Glanz) fliegen im Bogen von der Quelle zum Stapel, gestaffelt, mit höchstens 5 Klingern. Bei jeder Ankunft hüpft der Stapel 1 px. Lohn kommt als Münzregen über dem Sparschwein bzw. der heimkehrenden Figur.
- **Ausgeben:** Höchstens 5 Münzen hüpfen vom Stapel zum Ding, das Ding funkelt. Es gibt kein Minus, kein Rot und kein Wegfliegen ins Nichts.
- **Sparschwein 12×10:** rosa (`C.pink`, Schatten `#d97aa3`), Schlitz 3×1 `C.ink`. Leer: glatt. Halb: eine Münze schaut aus dem Schlitz. Voll: Münze im Schlitz, alle 4 s ein `sparkle`.
- **Wunschzettel 10×12, Wand 24, am Kühlschrank:** `C.white` mit Umriss, 1–3 Bildchen à 3×3, ein Magnet als 1 px `C.red`. Reicht das Geld, funkelt er (kleines Licht, ≤ 2 Hz).
- Kasse 12×10 mit Schublade (`open`), Verkaufsstand 24×22 mit Markise aus 2-px-Streifen `C.red`/`C.white`.

### 5.12 Gefühlssymbole

Elf Gefühle mit je einem 7×7-Symbol, ohne Umriss, höchstens 3 Farben, lesbar auf Creme und auf Nachtblau. Positive Gefühle sind warm und hell, die schwierigen gedämpft, aber niedlich.

| Gefühl | Symbol | Farben | Gesicht |
|---|---|---|---|
| glücklich | Sonne mit Strahlen | `C.yellow`, `C.orange` | `happy` |
| zufrieden | Tasse mit Dampfkringel | `C.teal`, `C.white` | `neutral` mit Lächeln |
| verspielt | Ball mit Streifen | `C.red`, `C.white` | `happy` |
| stolz | Glanzstern (gelb, weißer Glanz, 2 Funkelpixel in den Ecken) | `C.yellow`, `C.white` | `proud` |
| inspiriert | Glühbirne mit Strahlpixeln | `C.lightWarm`, `C.grey` | `inspired` |
| aufgeregt | Konfetti (5 bunte Pixelpaare) | `C.pink`, `C.blue`, `C.yellow` | `wow` |
| müde | Mond (wie Bedürfnis Energie) | `C.yellow` | `sleep` |
| gelangweilt | umgekippter Kreisel | `C.purple`, `C.grey` | `bored` |
| traurig (kurz) | geknicktes Blümchen | `C.pink`, `C.grassDark` | `sad` |
| grummelig (kurz) | kleiner Igel von der Seite | `C.brown`, `C.inkSoft` | `pout` |
| verlegen | zwei rote Bäckchen | `C.cheek`, `C.red` | `shy` |

```js
igel: { rows: ['..b.b..', '.bbbbb.', 'bbbbbbs', 'bbbbsks', '.ssssss', '..s..s.', '.......'],
        pal: { b: C.brown, s: '#d9b08c', k: C.ink } },
```

- **Gefühl oder Wunsch:** Das Gefühlssymbol schwebt frei über dem Kopf, ohne Blase. Es springt beim Wechsel 2 px hoch, bleibt 2,6 s und blendet aus. Ein Wunsch oder Bedürfnis erscheint dagegen in der cremefarbenen Gedankenblase mit Schwänzchen. Beides zeigt sich nie gleichzeitig, der Wunsch geht vor.
- In der Anzeige oben links steht das Symbol 7×7 rechts neben dem Kopf.
- Es gibt keine Wutwolke, keinen Blitz, keine Tränen und keine bösen Brauen. Die schwierigen Gefühle sind kurz (§3.3).

### 5.13 Eigenschaften, Können, Abzeichen

- **Eigenschaften** (2 je Figur): Symbole 7×7 in einer runden Plakette 11×11 (Kreis-`map`, `C.white`, Umriss `C.ink`). Die zehn Bilder sind Herz, Buch, Ball, Pinsel, Kreisel, Besen, Zunge, Teddy, Pfote und Note.
- **Können** (7 Fähigkeiten): Symbole 7×7 in einer eckigen Kachel 11×11, damit man sie nicht mit Eigenschaften verwechselt. Die Bilder sind Topf (kochen), Palette (malen), Trommel (musik), Turnschuh (sport), Lupe (lernen), Gießkanne (gärtnern) und Papierflieger (basteln). Daneben stehen 5 Sterne à 5×5 mit 1 px Abstand: gefüllt `C.yellow` mit 1 px Glanz, leer als 1 px Umriss in `C.greyLight`.
- Es gibt nur ganze Sterne, keine Zwischenbalken und keine Zahlen.
- **Neuer Stern:** Die Figur hüpft, ein `star` steigt über den Kopf auf, dazu `charakter:skill_star` (3 Töne steigend, ≤ 0,20) und das Gefühl „stolz“.
- **Familienbuch-Seite:** Kopf in 2× (§1.1), darunter 2 Plaketten, darunter 7 Zeilen aus Kachel und Sternen, nichts weiter.
- **Arbeitsabzeichen:** Ab dem 1. Arbeitstag sitzt 1 px Gold auf der Brust der Arbeitskleidung, ab 5 Tagen ein 2×2-Stern mit Glanz. Die volle Reihe aus 5 Sternen steht im Familienbuch. Beförderungen gibt es nicht.

### 5.14 Miteinander-Rad

- Höchstens **6 runde Knöpfe 16×16** liegen im Kreis mit 22 px Radius um die Kopfmitte des Ziels. Der erste sitzt oben, die übrigen folgen im Uhrzeigersinn in gleichen Winkeln. Die Positionen werden mit `Math.round` berechnet, gedreht wird nichts. Bei 6 Knöpfen liegen die Mitten 22 px auseinander, die Trefferflächen überlappen also nicht.
- Der Knopf ist eine runde `map` (Umriss `C.ink`, Fläche `C.white`, 1 px Schattenkante unten), darin ein 7×7-Symbol: Umarmen (zwei Köpfchen mit Herz), Abklatschen (Hand), Witz (Lachmund), Kitzeln (Feder), Spielen (Ball), Tanzen (Note), Vorlesen (Buch), Huckepack, Trösten (Hand mit Herz), Necken (Zunge), Versöhnen (Händedruck).
- Das Rad bleibt ganz im Bild: Würde es hinausragen, rückt sein Mittelpunkt mit 2 px Rand nach innen. Es wird nie verkleinert.
- Die Knöpfe springen gestaffelt um 30 ms aus der Mitte (0,15 s, `easeOutBack`) mit einem leisen `pop` (0,4). Die Welt dahinter wird höchstens 15 % gedämpft.
- Tippen auf einen Knopf startet, Tippen daneben schließt. Kein Knopf öffnet ein weiteres Rad. Nicht verfügbare Einträge fehlen, statt ausgegraut zu sein. Die Reihenfolge ist fest: Umarmen steht immer oben.

### 5.15 Ortsleiste

- Sie ist eine senkrechte Reihe am linken Rand (x = 4, ab y = 28, Abstand 20) und erscheint erst ab 2 Orten.
- Die Knöpfe sehen aus wie normale Knöpfe 16×16, aber das Ortssymbol darf zwei- bis dreifarbig sein: Haus mit rotem Dach, Rutsche, Muschel, Markise, Kita-Bauklotz.
- Der aktuelle Ort ist gelb hinterlegt und 2 px nach rechts herausgerückt.
- Unter jedem Knopf zeigen bis zu 4 Punkte à 2×2, wer dort ist, in der Shirtfarbe der Figuren. Mehr als 4 werden nicht gezeigt.
- Tippen wechselt die Ansicht. Eine Figur oder ein Tier darauf ziehen schickt sie hin; beim Darüberhalten wird der Knopf gelb.
- Reist eine Figur von selbst, wackelt ihr Zielknopf zweimal um ±1 px. Er blinkt nicht.
- Höchstens 7 Knöpfe sind sichtbar. Unterräume (Dachboden, Keller, Baumhaus) hängen unter „Zuhause“, bei mehr Orten blättert man durch Wischen.

---

## 6. Inhalte (altersgerecht)

### 6.1 Was erlaubt ist und was nicht

| Thema | Erlaubt | Nicht erlaubt |
|---|---|---|
| Schwangerschaft | Der Bauch wächst in 3 Stufen über einige Spieltage. Eines Morgens liegt das Baby nach einer Überblendung ins Nachtblau mit Funkeln in der Wiege, alle freuen sich. Den Bauch streicheln oder das Ohr anlegen (`heartbeat`) ist erlaubt. Der Anstoß ist neutral: Wiege antippen und eine erwachsene Figur hinziehen, oder das Elternmenü. | Geburt, Wehen, Krankenhaus, Schmerzen, „woher Babys kommen“, ein Anstoß über Romantik oder das Schlafzimmer |
| Babys ohne Bauch | Ein Baby kommt mit derselben Szene für jede Familienform (zwei Papas, zwei Mamas, Alleinerziehende, Adoption) | Herkunft erklären oder werten |
| Krankheit | Ein leichter **Schnupfen**: rote Nase (`sniffly`), weiches Niesen, etwas müde. Tee (Dampf) und Bett heilen ihn innerhalb eines Spieltags, dazu Funkeln. In der Praxis gibt es Abhören, Ohren anleuchten, Tee, ein Sternpflaster und Teddy-Pflege. | Fieber, Ernstes, Medizin, Tabletten, Spritzen, Fieberthermometer mit Wert, Krankenhaus, Erbrechen, Blut, Angst vor dem Arzt; Tiere werden nicht krank |
| Praxis, Tierarzt | Vorsorge-Spiel: abhören, messen, wiegen ohne Zahl, Ohren und Mund anleuchten, Sticker, für Tiere Bürste und Leckerli | Operation, Behandlung mit Schmerzen, strenges Personal |
| Feuerwehr | Rutschstange, Leiter, Katze vom Baum holen, Blumen gießen, Regenbogen im Sprühnebel. Sie löscht **ein kleines Lagerfeuer oder einen qualmenden Grill** (§1.10). Leises, kurzes Tatütata (§4.6), Blaulicht klein. | brennende Häuser, Möbel oder Bäume, Menschen oder Tiere in Gefahr, Verletzte, Rauchpanik, schwarzer Rauch, Explosionen, lautes oder langes Heulen |
| Feuer sonst | Grill mit kleinen Flammen, nur Erwachsene benutzen ihn | Streichhölzer, Feuerzeug oder Anzünden im Bild, Kind-Figuren am Feuer, Kerzen außer auf dem Geburtstagskuchen (die bläst die Figur aus), Kamin, Wunderkerzen |
| Tod | – | niemals, auch nicht bei Tieren, Pflanzen oder Fischen; keine Geister, Friedhöfe, Särge |
| Zuneigung | Umarmen, Herzen, Händchenhalten, Huckepack, beste Freunde (5 Herzen) | Küssen (auch auf die Wange), Flirten, Eifersucht, Hochzeit, Bettszenen |
| Gefühle, Streit | **grummelig (sauer)** und **verlegen**, kurz (≤ 60 s) und mit sichtbarem Anlass. Mildes Necken nur mit der Eigenschaft `frech`, danach immer Versöhnen. Trösten durch Umarmen. | böse Brauen, Wutwolke, Schlagen, Schreien, Weinen, Strafen, Hausarrest, Türenknallen, Ausgrenzen |
| Angst | keine; die Nacht ist gemütlich | Monster, Gespenster, bedrohliche Dunkelheit, Spinnen, Schlangen, Wespen, Gewitter, Halloween |
| Geld | **sanft:** Münzen verdienen (Arbeit, Verkaufsstand, Fundmünzen, Geschenke, erfüllte Wünsche), Stapel wachsen sehen, Dinge kaufen. Der Grundbedarf ist gratis (Grundhaus, Essen, Kleiderschrank, Babysachen, alles für Bedürfnisse). Was nicht reicht, kommt auf den Wunschzettel. Gekauftes bleibt. Schalter „Geld aus“: alles gratis. | Minus, Schulden, Rechnungen, Miete, Wegnehmen, Diebstahl, Geld verlieren, Preis-Ziffern für das Kind, „zu teuer“, Zeitangebote, Glücksspiel, echtes Geld, Werbung |
| Arbeit | Erwachsene gehen **werktags (5 von 7)** zur Arbeit, am Wochenende sind alle zu Hause. Sie winken beim Gehen und kommen mit Umarmung, Mitbringsel und Münzregen heim. Abzeichensterne statt Beförderung. Die Kind-Figur darf zu Besuch kommen und mitspielen. Elternschalter. | Beförderung, Kündigung, Chef schimpft, Leistungsdruck, Überstunden, Nachtarbeit; eine Kind-Figur allein zu Hause |
| Kita und Schule | **werktags (5 von 7)**: Morgenkreis, Spielecken, Malen, Zählen mit Perlen, Bildertafel, Turnen, Mittagsschlaf. Fröhliches Bringen und Abholen, jederzeit früher abholen. Die Fachkraft ist nie streng. | Lesen und Buchstaben, Ziffern, Noten, Tests, Hausaufgaben, Trennungsschmerz, Strafen |
| Uhr | analoge Pixeluhr ohne Ziffern, Wochenperlen, Tempo | Digitalanzeige, Wecker-Alarm, Countdown, „zu spät“ |
| Einziehen, Ausziehen | Das Kind lässt Figuren einziehen, Gäste bleiben. Ausziehen ist ein freundlicher Abschied mit Koffer in die Ablage, zurückholbar. | Löschen, Verschwinden, Verblassen, Rauswurf |
| Fahrzeuge | Garage, Familienauto mit kurzer Fahrt, Waschanlage, Fahrrad, Roller, Bobbycar, Bus, Feuerwehrauto | Straßenverkehr, Unfälle, Rennen, Kind-Figur am Steuer, Tanken als Zwang |
| Gefahr und Nachahmung | Fallen endet mit einem Hopser, Wasser ist flach | Figuren oder Tiere in Waschmaschine, Trockner, Backofen, Kühlschrank oder Gefriertruhe (das ist kein Ablageziel); Messer, Steckdosen, Plastiktüten, Fensterbänke; die Kind-Figur allein am heißen Herd |
| Essen | Obst, Gemüse, Kuchen, Suppe, Eis, Pfannkuchen, Würstchen vom Grill | Alkohol, Rauchen, Diät, Reden über Gewicht und Körper |
| Bad und Toilette | Spülgeräusch, Gummiente, Schaum; in der Wanne nur Kopf und Schultern; Wickeln abstrakt mit Funkeln | Ausscheidungen sehen, Dauer-Pupswitze, Nacktheit, Tierhaufen |
| Rollen und Familien | Jede Figur macht alles. Familien jeder Form, alle Hauttöne, Locken, Kopftuch, Brille. Mitbewohner gehören einfach dazu. Ein Rollstuhl nur, wenn Wege und Treppe dazu passen. | Rollen oder Farben nach Geschlecht, Witze über Aussehen oder Herkunft |
| Feste | Winterfest (Lichterketten, Schneemann, Plätzchen, Geschenke), Eiersuche im Frühling, Geburtstag (Kuchen, Kerzen als Pixel, Partyhut, Ballons), Sommerfest, Drachen steigen lassen | religiöse Zeichen und Figuren, Weihnachtsmann, Halloween |
| Wetter und Orte | Regen mit Pfützen, Schnee, sanfter Wind, Sonne mit Sonnenhut; Jahreszeiten alle 8 Spieltage (einstellbar); Spielplatz, Strand, Stadt, Hof ohne Gefahren | Sturm, Blitz, Hochwasser, Sonnenbrand, tiefes Wasser, Haie, Quallen, Verlaufen |
| Außenwelt | – | Werbung, echte Käufe, Links, Netz, Konten, Datensammeln, Chat, echte Kamera oder Mikrofon |

### 6.2 Originalität

- Alles ist eigen. Ausgeschlossen sind Namen, Wörter, Symbole, Gegenstände und Grafik aus **Die Sims** und anderen Marken. Dazu gehören Sims, Simlish und seine Wörter („Sul Sul“, „Dag Dag“), Plumbob (die Raute über dem Kopf), Simoleons und das §-Zeichen, Moodlets, „WooHoo“, der Sensenmann, Cheat-Namen, Ortsnamen sowie Bau- und Kaufmodus als Begriffe. Ebenso ausgeschlossen sind Figuren und Look von Toca Boca, Sylvanian Families, Playmobil, LEGO, Barbie, Peppa Wutz, Disney (auch Autos mit Gesicht), Pokémon und Hello Kitty. Firmenlogos gibt es nicht.
- Was wir stattdessen haben: Die Auswahl zeigt ein **hüpfendes Herz**, nie eine Raute. Unser Geld sind namenlose Goldmünzen ohne Währungszeichen. Die Gefühle heißen im Spiel nur „Gefühle“ und haben eigene Symbole (§5.12).
- Benennung im Code: Kommentare sind deutsch, Grundhaus-Typen englisch (`bed_kid`), neue Typen deutsch mit Präfix (`wachsen:wiege`), Objekt-IDs deutsch in ASCII (`kuehlschrank`), Töne englisch mit Präfix (§4.3). Was die Eltern lesen, ist deutsch. Der Modulname `PS.Sim` (Simulation) ist nirgends sichtbar.

---

## 7. Fertig-Liste (Definition of Done) für jedes Pack

Ein Pack ist fertig, wenn alle Punkte erfüllt sind. Passt ein Punkt nicht, steht die Begründung im Pack-Plan.

**Bild**
- [ ] Gezeichnet wird nur mit `R`/`P`/`box`/`map`/`icon`/`sprite` auf ganzen px. Kein `arc`, `fillText`, `filter` oder `rotate`, kein `#000`, keine Bilddateien. In `PS.C` trägt das Pack nichts ein, Themenfarben holt es über `A.theme`.
- [ ] Umrisse folgen §1.2, jede Fläche hat höchstens drei Töne mit Licht von oben links. Die Größen passen zu den Figuren (§1.5, §2.1, §2.8). Auf einem Nebeneinander-Foto mit dem Haus wirkt nichts fremd.
- [ ] Zustände sind ohne 1-px-Leuchte erkennbar. Varianten stehen in `o.variant`.
- [ ] Neue Oberfläche sitzt im richtigen Bereich (§5.9) und sieht aus wie §5.10–5.15.

**Bedienung**
- [ ] Jedes neue antippbare Ding ist mindestens 10 px groß, hat mindestens 12 px Trefferfläche, ein `tap` und einen Ton.
- [ ] Kein Text und keine Ziffern für das Kind (außer der Münzzahl), keine neuen Gesten, höchstens eine Ebene, kein Langdrücken.
- [ ] Nichts wird gelöscht. Endgültiges steht nur im Elternmenü. Mit Geld „aus“ ist alles gratis, und es gibt keine Sackgasse.
- [ ] Nach einem Befehl des Kindes tut die Figur genau das. Wo es nicht geht, gibt es einen freundlichen Ausweg.

**Nacht, Bildschirme, Lichtschutz**
- [ ] Bei Nacht geprüft (`S.clock = 0.85`): erkennbar, Lampen mit `light: 'room'`, Glas nachtblau, Selbstleuchtendes im Glanz-Durchgang.
- [ ] Geprüft auf **4:3** (1024×768 → 352×264) und **16:10** (1280×800 → 352×220), kurz auch auf 400×216 und 288 px Breite. Im Hochformat erscheint der Drehen-Hinweis.
- [ ] Lichtschutz (§3.4) eingehalten: keine Blitze, Blinklichter ≤ 2 Hz und ≤ 4×4 px, Überblendungen ≥ 0,5 s, Kamera ohne Sprünge.

**Ton**
- [ ] Klänge sind über `sounds:` registriert, heißen `<packId>:<name>` und bestehen `offlineCheck()` mit den Grenzen aus §4.2 und §4.6. Sie wurden in `audio-test.html` angehört.
- [ ] Wiederholte Töne haben Zufall, Abstand und Lautstärke ≤ 0,6. Loops enden bei Ton aus. Die Sirene ist ≤ 0,25 laut und ≤ 1,5 s lang.

**Verhalten**
- [ ] Figuren nutzen das Neue sinnvoll von selbst. Es drängt sich nicht vor: In 60 Minuten Simulation mit allen Packs schlafen alle nachts, essen und spielen.
- [ ] Schwierige Gefühle halten höchstens 60 s, Schnupfen höchstens einen Spieltag. Werktags gehen Arbeit und Kita, am Wochenende sind alle zu Hause. Eine Kind-Figur ist nie allein daheim.
- [ ] Neue Lebewesen haben Trefferflächen, lassen sich tragen und landen sanft.

**Spielstand (02 §4.14)**
- [ ] Pack-Daten liegen in `o.state` mit `persist`, in `c.ext[id]` bzw. `pet.ext[id]` oder in `S.ext[id]`, sind JSON-rein und höchstens 20 KB groß. `sanitize` liest jede ältere Version und startet bei Unsinn neu.
- [ ] IDs, Typnamen und alle Listen (Outfits, Hauttöne, Frisuren) bleiben stabil, es wird nur angehängt. Alle Fixture-Spielstände laden.
- [ ] „Möbel zurück an ihren Platz“ und „Neues Spiel“ funktionieren. Was nicht dauerhaft laufen soll, hat `resetOnLoad`.

**Tests und Leistung**
- [ ] Die Tests sind grün, die Vertragstests aus 02 Kap. 8 bestanden. Das Pack bringt eigene Tests mit, mindestens eine Inhaltsregel (z. B. „Figur auf der Waschmaschine landet daneben“, „Münzstand wird nie negativ“, „Feuer greift nicht über“).
- [ ] Budgets eingehalten: Objekt ≤ 120 fillRect (empfohlen 60), Figur ≤ 60, Render-Hook ≤ 300, Partikel ≤ 3. Höchstens 200 Partikel, 12 je `puff`. Auf dem Tablet mindestens 50 fps.
- [ ] Der Build läuft per `file://` offline, ohne Konsolenfehler und ohne Netz. Automatische Browserläufe immer mit `?stumm`.
- [ ] Inhalte gegen §6 geprüft, keine fremden Namen oder Symbole (§6.2). Der Eltern-Abschnitt im README ist ergänzt.
