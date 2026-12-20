# hd-int: Integration der 56 HD-Einbau-Zweige (H2 Teil 2) und Kern-Wünsche

Stand 19.12.2026, Zweig `hd/int` ab `hd-kern`, Tag `hd-1`. Gemergt (`--no-ff`) in der Reihenfolge des Auftrags:
grundhaus katze kochen haushalt musik verkleiden basteln wasserspass · sternenhimmel baumhaus fahrzeuge kegeln haustiere
wetter garten ausflug · zauber wald spielzeug sport krabbeltiere wachsen kleinkind freunde · grosseltern berufe gefuehle
miteinander charakter spielplatz ausbau nachbarn · stadt kita strand bauernhof zoo jahrmarkt buecherei einrichten ·
familien-editor besuch album uhr geld wohnstile post party · feste buehne schwimmbad baustelle bahnhof schloss traeume eiswagen.
Nach jedem 8. Merge: Vertragstest + Tests der gemergten Packs.

## Konflikte (alle zwischen spielbar-3-Fixes in Pack-Dateien und dem HD-Einbau, der auf hd/vorab vor spielbar-3 lag)

- baumhaus, strand, stadt, party: Album-Sticker. spielbar-3 malt Sticker 12×12 mittig im 16er-Feld mit weißem Rand und grauer
  Form; behalten. baumhaus zeichnet bunt den Frame `sticker.baumhaus:*` bei (x + 2, y + 2), grau weiter Code. Strand/Stadt/Party
  bleiben Code (die Symbole 7×7 sind fürs 16er-Feld zu klein).
- kegeln, jahrmarkt, buehne: spielbar-3 hat die Nachtlichter von Render-Haken auf `type.glow` verlegt. Haken der HD-Fassung
  entfallen; `glow` zeichnet jetzt die Leuchtbilder (`<typ>.licht`, `glowSprite`) und den Schein weiter als Code.
- kegeln (Haube/Zugschnur), uhr (Band 1 px tiefer, Funkeln), buecherei (fx noObj), einrichten (Dubletten), ausflug/
  schwimmbad (type.hit), wald (Igel über moveObject), post: beide Seiten zusammengeführt.
- Kern-Dateien: kein Konflikt; die Einbau-Zweige änderten nur ihre Pack-Dateien.

## Kern-Wünsche, umgesetzt

- **`extraFrames`** als Pack-Feld (02-packs.js), Liste von Namen/Präfixen; `'…*'` = beliebiger Präfix. Für 23 Packs eingetragen.
- **Ortssymbole als Bild** (62-ui-zeichnen.js, 60-ui.js): Ortsknopf und Kartenkachel nehmen `ui.ort.<locId>`, sonst `icon.<locId>`,
  sonst `icon.<name>` des registrierten Symbols, das `L.icon` ist (gleiches Objekt oder gleiche Zeilen). Alle 22 Orte zeigen HD.
- **Kopfteil-Anker** festgelegt: Pivot Kopfmitte oben (wie die Kern-Köpfe), Hüte/Zubehör/Bart bei dir < 0 gespiegelt; Pack-Bilder
  von schloss, stadt, zoo, grosseltern (Brille, Dutt) und verkleiden (Frisuren) per Generator umgestellt (nur Pivots, PNG gleich).
  `partAt` kennt zusätzlich hals, koerper, beine, hinten, schulter. Kontaktbogen aller 102 Kopfteile angesehen.
- **Typ-Bilder mit Lage**: `sprite` → `{ name, flip, dx, dy, pal }` oder `type.spriteOpts(o, S, night)`; Spiegeln im eigenen
  Rechteck (mit Anker bei x + w), Versatz samt overlay; `sprite` → `false` = bewusst nichts.
- **Themenfarben** (42-render.js): umgefärbt werden jetzt die Rampen aus tools/pixel (RAMPS.grass/green/leaf/soil/roof) in allen
  fünf Tönen, dazu KEY und rampFrom; Grundfarben bleiben wie gemalt. `type.spriteTheme: true` und `PS.Render.themePal(name)`.
- **Türen**: Grundhaus zeigt `ort.zuhause.tuer.offen` / `gartentuer.offen`, solange jemand durch die Tür geht oder reist.
- `species.furRamp` (Fell-Rampe im Blatt) im Kern-Tierpfad; `A.spr(…, pal)`.
- Bau: Skyline-Packer statt Regal (Phase-1-Speicher 46,6 → 37 MB), ganzseitige Ortsvarianten (Jahreszeiten) auf eigener Seite.
- Beispielblatt `beispiel.*` (Frame `sofa` doppelt) nach `test/fixtures/art/beispiel/`.

## Offen (Kern)

- Figuren: `charLayers.sprite` liefert nur einen Namen (Wünsche: Liste, eigener Anker, eigene Umfärbung; verkleiden, berufe,
  schwimmbad, wasserspass); `drawPoseSprite` ohne Spiegeln/Versatz (kleinkind krabbeln, sport turnen); Gesicht je Zustand
  (gefuehle:muede.gaehnen); `species.sprite` ohne Auflagen (haustiere-Muster); Haare werden nicht gespiegelt.
- Partikel: Bildname mit Auswahl nach seed/Farbe (kochen, kleinkind, geld); Rückfall-Funktion bei fehlendem Frame.
- `glowSprite`-Reihenfolge/Schwelle (charakter, jahrmarkt, bahnhof); `underlay` (wald, krabbeltiere, eiswagen).
- Bau und Prüfstand werten Anker unten links als „kein Anker“ (art.py schreibt keine pivot-Tabelle); beide gleich, aber
  ein ausdrücklicher Anker (0, h) wirkt nicht beim Spiegeln.

## Offen (Packs, können jetzt den Kern nutzen)

- `spriteOpts` statt `draw`-Umweg (Spiegeln/Versatz): haustiere (Ball, Wollknäuel), fahrzeuge (Kinderfahrzeuge nach links),
  krabbeltiere (Schnecke), zoo (Ziege, Kaninchen), schloss (Kutsche, Schlosskatze), zauber (Pony-Hüpfer, `.links`-Frames
  entbehrlich), bauernhof (Tiere, Traktor), wetter (Wolke, Schlitten), nachbarn (Umzugswagen), post (Botin), bahnhof (Zug),
  eiswagen (Fahrten), spielzeug (Puppenwagen, Rakete), wachsen (Wiege), sport (Ball).
- `sprite` → `false`: album (eingesammeltes Briefchen), traeume (Wolke über der Nacht).
- `spriteTheme`: grosseltern (Apfelbaum), stadt (Baum), zoo (Affenbaum), baumhaus (Hütte), zauber (Feenring), ausbau
  (Kellerfenster) – statt zweitem, umgefärbtem Bild im overlay.
- wald: `backdropSprite(S)` je Jahreszeit (Vertrag 13 löst Funktionen jetzt auf) statt Überlagerung in backdropDyn.
- Kopfteile mit eigenem Anker oben links (bahnhof, berufe, wasserspass, haushalt, verkleiden-Kostüme) zeichnen weiter selbst;
  bei Umstellung auf `charLayers.sprite` den Pivot auf die Kopfmitte setzen (+hw Sprite-px).
- Album-Sticker im 16er-Feld als Bild fehlen für strand, stadt, party (bleiben Code).
- Blätter: „sieht nach Animation aus“-Warnungen ohne frameTag (bahnhof reise.kuh, schloss streusel/kristall,
  eiswagen seifenblase/streusel, charakter wunschstern).
- ausbau/wetter: nachts fliegen Glühwürmchen im Keller über der Erdschicht (nicht HD-bedingt).
- einrichten: `lichterkette.schein.0–3` sind gleich, nachts blinkt die Kette nicht.

## Geprüft

- `npm test` (siehe Tag-Commit), `python tools/test_art.py`, `python tools/build.py --budget`: dist 4,9 MB, Phase 1 37,1 MB,
  dekodiert 72,5 MB.
- `python tools/smoke/smoke.py --all --viewports 1280x800,1024x768 --seconds 300` (headless, `?stumm`): ok, 0 fehlende Frames,
  140 Bilder; alle 22 Orte Tag/Nacht/nach Fuzz, Katalog, Landkarte, Möbelkiste angesehen.

---

# hd-2: QA-Fixes nach hd-1 (Stand 19.12.2026)

42 Fix-Zweige `hdfix/*` (je ein Commit auf `hd-1`) mit `--no-ff` gemergt, `hdfix/kern` zuerst. Konflikte:
- wetter / wetter-wald, ausflug / glow, schloss / glow / schloss-charakter: Tests beide behalten; `ausflug.png/.json` und
  `schloss.json` aus dem zusammengeführten Generator neu erzeugt (Frames beider Seiten), `extraFrames` des Schlosses nur
  noch `schloss:schein` (Kutsche und Katze gehen jetzt über `sprite`).
- wasserspass (berufe-wasserspass-haushalt / wasserspass-kochen): `kopfschmuckBild` und `drawKopfschmuck` fragen
  `turbanAn(e)` (abgelegter Turban beim Kochen) statt `e.mantel > 0`; Schaumfrisur bleibt sichtbar.
- ausflug-Test „Schneidersitz“: der Kern zeichnet am Boden jetzt `fig.bein.sitz.4` statt `fig.bein.4`.
- Golden-Hashes neu (`golden-hdfixkern.json` aufgelöst). Alle 86 Generatoren erzeugen genau die eingecheckten Blätter.
- Nach dem Smoke: Die Kamera darf seit hdfix/kern unter die Ortsleiste (camX < 0); die eigene Nacht der Stadt deckte nur
  0..WIDTH, links stand nachts ein heller Streifen. Behoben im Pack stadt (Test). Strand, Schwimmbad, Ausbau decken
  schon camX..camX+viewW ab.

Erledigt aus „Offen (Packs)“ oben: spriteOpts bei haustiere, fahrzeuge, krabbeltiere, zoo, schloss, zauber, bauernhof,
wetter, nachbarn, post, bahnhof, eiswagen, spielzeug, wachsen; `sprite → false` bei album, traeume; `spriteTheme` bei
grosseltern, stadt, zoo, baumhaus, zauber, ausbau; wald `backdropSprite(S)`; Kopfteile über `charLayers.sprite` bei
berufe, wasserspass, haushalt, verkleiden (Schminke); Animations-Warnungen bahnhof, schloss, eiswagen, charakter;
Glühwürmchen im Keller; Lichterkette blinkt nachts.

## Offen (Kern, neu)

- Ganzkörper-Posen mit eigenem Kopf (`pose.head`, z. B. wachsen:sitzen, Bett, Bad, Schneeengel): `F.headTop` und die
  Kopfmitte vor den Ebenen „ueber“ aus `pose.head` setzen, sonst sitzen Kopfteile anderer Packs 6 px zu tief (party
  umgeht es). Posen ohne `head` (sport:turnen, kleinkind:krabbeln, spielplatz:salto) haben keinen Kopfpunkt.
- Sitzbeine abwählbar je Pose (z. B. `def.sitLegs: false`): Beim Picknick (ausflug) schaut unter dem Schoß eine
  Sprite-Pixelreihe von `fig.bein.sitz.4` hervor.
- `sitY` bzw. Anker je Platz und feste Zeichenreihenfolge der Figuren auf einem Möbel (Doppelbett, Etagenbett).
- Nacht: Gesichter dunkler Haut mit Bart im Bett nachts sehr dunkel (Kontrast der Figuren unter der Nacht).
- Ränder neben dem Ort (camX < 0 oder schmaler Ort): Orte mit eigener `night` müssen sie selbst mit abdunkeln; ein
  Kern-Helfer (z. B. `view.x0/x1` der sichtbaren Weltspanne) würde das vereinheitlichen.

## Offen (Packs, neu)

- Nachtschein noch als Rechteck: zoo (Laterne, Kiosk), bauernhof (Laterne, Scheunenfenster), jahrmarkt (Karussell,
  Lampions); `PS.Art.glowSoft` oder Schein-Scheiben wie bei schloss/feste nutzen.
- Weitere Doppelbetten (grosseltern Bett [14, 30], wohnstile bett2 [14, 30], schloss Bett [13, 28]) können
  `use.lie = { blanket: [18, 10] }` wie das Grundhaus übernehmen.
- „Sieht nach Animation aus“-Warnungen ohne frameTag: Kern himmel (sky.wolke/stern), partikel (sparkle, toy, paint,
  leaf), haushalt (socke, waesche), musik (xylophon.ton, klavier.ton).
