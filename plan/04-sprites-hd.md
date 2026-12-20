# 04 – HD-Sprites: vom fillRect-Zeichnen zu echten Bilddateien

Stand 19.12.2026, 1. Fassung. **Verbindlich** wie `plan/02-architektur.md`. Gilt für den Basis-Agenten (`hd/basis`), die Kern-Agenten H1-A bis H1-D, die 54 Pack-Grafik-Agenten (H2), den Integrator und die QA (H3).
Rangfolge bei Widersprüchen: Elternentscheid „HD-Sprites“ > dieser Plan > 02 > 03. Was hier nicht geregelt ist, regelt 02 weiter. Regeln aus 03 §1.1, die Bilddateien, Skalieren oder Halbpixel verbieten, gelten für Sprites **nicht mehr** (siehe §1).

## 0. Festgelegte Konventionen (vom Orchestrator, unveränderlich, wörtlich)

1. Toolkit: tools/pixel/lib.mjs (port of CatchEmCold's lib.mjs/refine.mjs with a Puppenstube palette PAL + RAMPS derived from plan/03 and SCR/schaerfe/hd/hd.py), tools/pixel/sheet.mjs (packs named frames into a sheet PNG + writes Aseprite JSON). Being built right now on branch hd/basis by another agent.
2. Scale: sprites are exactly 2x the logical size (type w×h → 2w×2h px). Anchor = bottom-left of the logical rect, i.e. sprite pixel (0, 2h) sits at logical (x, y+h); larger sprites (overhang, shadows) declare an Aseprite slice "anchor" with pivot.
3. Files per pack: src/packs/NN-id/art/<sheet>.png + <sheet>.json (Aseprite "hash" export format: frames{name:{frame,sourceSize,duration}}, meta{image,size,frameTags,slices}); optional <sheet>.aseprite next to it wins in the build. Generators: src/packs/NN-id/art-src/*.mjs (run with node, write into ../art/), excluded from the game build. Core packs the same (src/packs/00-grundhaus/art...), core sprites (figures, UI, sky) in src/core-art/ (art + art-src).
4. Frame names: '<typeId>' for a single image, '<typeId>.<state>' for states (state names = the values the type's draw function distinguishes, e.g. kuehlschrank.offen), '<typeId>.<state>.<n>' or frameTags for animations; location backdrops 'ort.<locId>' (+ '.nacht' variants if needed), icons 'icon.<name>', particles 'p.<name>'.
5. Runtime: type.sprite = string or function(o, S) -> frame name; if a type has sprite it is drawn via PS.Sprites.draw(g, name, x, y, opts) on a 2x canvas, otherwise its existing draw function runs (scaled 2x) – mixed operation during migration.

Alles Weitere in diesem Plan füllt diese fünf Punkte aus und widerspricht ihnen nicht.

---

## 1. Kurzfassung

- **Bildraster verdoppelt, Welt nicht.** Die Zeichenfläche `low` wird `2·viewW × 2·H` groß. `PS.Render.frame` setzt die Welt-Transformation `setTransform(2, 0, 0, 2, −2·camX, 2·extra)`. Alle Logik (Koordinaten, `objRect`, Slots, Trefferflächen, `charBox`, Kamera, UI-Plätze) bleibt in **logischen px**. Alte `draw`-Funktionen mit `R/P/box/map` laufen unverändert weiter und erscheinen 2×2-gepixelt (Mischbetrieb).
- **Sprites** sind PNG + Aseprite-JSON je Pack (`art/`), optional `.aseprite`, das im Bau gewinnt. Erste Fassungen erzeugen Generator-Skripte (`art-src/*.mjs`) mit `tools/pixel`. Eltern können jede Datei in Aseprite öffnen, ändern und neu exportieren.
- **Bau**: `tools/art.py` sammelt je Pack alle Blätter, liest `.aseprite` mit eigenem Leser (`tools/aseprite.py`, ohne Abhängigkeiten), packt **einen Atlas je Pack** (plus je Ort ein eigenes Hintergrundbild), schreibt indizierte PNGs und bettet sie als `data:`-URIs in `dist/puppenstube.html` ein. Die Webfassung legt sie als Dateien ab, der Service Worker speichert sie.
- **Laufzeit**: neue Kerndatei `src/core/44-sprites.js` mit `PS.Sprites` (Index, Laden in zwei Phasen, `draw`, Spiegeln, Umfärben mit Cache, Rampen). Ladebildschirm ohne Text (Häuschen + Punkte).
- **Figuren** werden aus Teilsprites zusammengesetzt, gesteuert vom unveränderten Rahmen `F` (Arme 0–3, Beine, Wippen, Sitzen). Haut, Haare und Kleidung werden beim Laden umgefärbt (Schlüsselrampen → Zielrampen) und zwischengespeichert. 404 Posen brauchen deshalb **keine** 404 Ganzkörperbilder. Nur Posen mit `draw` (liegen, baden …) und Overlays bekommen eigene Frames.
- **Code bleibt** für Bewegtes und Berechnetes: Himmelsverlauf, Sterne, Nacht-Schleier, Glanz, Wetterpuffer, Wasserwellen, Partikel-Bewegung, UI-Animation. Diese zeichnen künftig auf **Halbpixel** genau (`R2/P2`, Raster 0,5 logische px = 1 Sprite-Pixel).
- **Tests**: Der Node-Prüfstand bekommt Schein-Bilder mit Größen aus den JSON-Dateien. Der Zähl-Kontext protokolliert `drawImage` mit Frame-Namen. Der Vertragstest prüft, dass jeder Typ, Zustand, jede Pose, jedes Icon und jedes Partikel ein Frame mit richtiger Größe und gültigem Anker hat.
- **Budgets**: `dist/puppenstube.html` ≤ 8 MB (Warnung ab 7 MB). Bilddaten je Pack ≤ 120 KB PNG, Orts-Packs ≤ 320 KB, Kern-Grafik ≤ 350 KB. Dekodiert ≤ 96 MB, erster Frame ≤ 2,0 s auf dem Mittelklasse-Tablet, `drawImage` ≤ 700 je Frame.
- **Ablauf**: H0 Werkzeugkiste (läuft, `hd/basis`) → **H1** vier parallele Kern-Pakete → **H2** 54 Pack-Agenten (Grafik läuft sofort parallel los, Einbau in den Code nach H1) → **H3** Integration und sichtbare, stumme QA.

---

## 2. Dateiformate und Ordner

### 2.1 Ordner

```
src/core-art/                       Kern-Grafik (kein Pack, wird nicht als Skript geladen)
  art/      figuren.png/.json, ui.png/.json, himmel.png/.json, symbole.png/.json, partikel.png/.json
  art-src/  figuren.mjs, ui.mjs, himmel.mjs, symbole.mjs, partikel.mjs, _gemeinsam.mjs
src/packs/00-grundhaus/art/         moebel.png/.json, ort-zuhause.png/.json (+ .aseprite optional)
src/packs/00-grundhaus/art-src/     moebel.mjs, ort-zuhause.mjs
src/packs/10-kochen.js              Ein-Datei-Pack: Code bleibt hier …
src/packs/10-kochen/art/            … die Grafik liegt im gleichnamigen Ordner daneben
src/packs/10-kochen/art-src/
tools/pixel/                        lib.mjs, refine.mjs, sheet.mjs (hd/basis), pruefe.mjs, kontakt.mjs (H1-A)
tools/art.py, tools/aseprite.py, tools/png.py   Bau-Pipeline (H1-A)
```

- Ein Ein-Datei-Pack `NN-id.js` bekommt einen Ordner `NN-id/`, der **nur** `art/` und `art-src/` enthält. Die Erkennungsregel (02 §3) bleibt gültig: Sie lädt nur `*.js`, und `.mjs`, `.png`, `.json` und `.aseprite` sind keine `.js`. H1-A prüft das in `test/core/manifest.test.js`: Kein `.js` unter `art/` oder `art-src/`.
- `art-src/` wird nie gebaut oder eingebettet. Generatoren sind Node-ESM (`.mjs`), importieren nur `tools/pixel/*` und `node:*` und schreiben nur nach `../art/`.
- Dateien mit `_` am Anfang (z. B. `_gemeinsam.mjs`, `_entwurf.png`) übergeht der Bau.

### 2.2 Blätter (Sheets)

- Je Pack gibt es höchstens **ein Objektblatt** (Name frei, empfohlen `<packId>.png` bzw. `moebel.png`) und je Ort des Packs **ein Hintergrundblatt** `ort-<locId ohne Präfix>.png`. Mehr Blätter sind erlaubt (z. B. eines je `.aseprite`-Datei), der Bau fasst sie zu einem Atlas zusammen.
- JSON-Format = Aseprite „Hash“-Export:
  ```json
  { "frames": { "kuehlschrank": { "frame": {"x":0,"y":0,"w":32,"h":60}, "rotated": false, "trimmed": false,
                  "spriteSourceSize": {"x":0,"y":0,"w":32,"h":60}, "sourceSize": {"w":32,"h":60}, "duration": 100 } },
    "meta": { "app": "puppenstube tools/pixel", "version": "1", "image": "moebel.png", "format": "RGBA8888",
              "size": {"w":256,"h":128}, "scale": "1",
              "frameTags": [ {"name":"herd.an","from":4,"to":6,"direction":"forward"} ],
              "slices": [ {"name":"anchor","color":"#0000ffff","keys":[{"frame":7,"bounds":{"x":0,"y":0,"w":40,"h":64},"pivot":{"x":4,"y":62}}]} ] } }
  ```
- `rotated` ist immer `false`. `trimmed`/`spriteSourceSize` dürfen gesetzt sein (der Bau trimmt selbst). Maßgeblich ist `sourceSize`.
- Die Reihenfolge der Frames im JSON ist die Frame-Nummer für `frameTags` und `slices` (wie bei Aseprite). `sheet.mjs` schreibt sie in Einfügereihenfolge.

### 2.3 Frame-Namen (global eindeutig)

| Was | Name | Größe (Sprite-px) |
|---|---|---|
| Typ, ein Bild | `<typeId>` | `2w × 2h` |
| Typ, Zustand | `<typeId>.<zustand>` (z. B. `kuehlschrank.offen`, `herd.an`, `lampe.aus`) | `2w × 2h` |
| Typ, Animation | `<typeId>.<zustand>.<n>` (n ab 0) **und** frameTag `<typeId>.<zustand>` über diese Frames | alle gleich |
| Variante (`o.variant`) | `<typeId>.v<n>` bzw. `<typeId>.v<n>.<zustand>` | `2w × 2h` |
| Nacht-Glas, Nacht-Variante | `<typeId>.<zustand>.nacht` | `2w × 2h` |
| Ort | `ort.<locId>` (+ `ort.<locId>.nacht`, nur wenn nötig) | `2·L.width × 2·PS.MAX_H` (528) |
| Ort, Teil (Tapete, Kulisse) | `ort.<locId>.<teil>` | frei, mit Anker-Slice |
| Symbol | `icon.<name>` | 14 × 14 (7×7 logisch) |
| Partikel | `p.<name>` (+ `.<n>`) | ≤ 8 × 8 |
| Hand-Ding | `item.<name>` | frei, Slice `griff` (Pivot = Handpunkt) |
| Tierart | `tier.<species>.<zustand>[.<n>]` | `2w × 2h` der Art |
| Pose (Ganzkörper oder Zusatz) | `pose.<poseName>[.<stufe>][.<n>]`, Overlay `pose.<poseName>.over[.<n>]` | frei, Slice `anchor` |
| Figurenteile | `fig.<teil>.<klasse>.<variante>[.<seite>]` (§6) | §6 |
| Oberfläche | `ui.<name>` (z. B. `ui.knopf`, `ui.knopf.aktiv`, `ui.sound`) | §8 |
| Himmel | `sky.sonne`, `sky.mond`, `sky.wolke.<n>`, `sky.stern.<n>` | frei |

- `<typeId>` ist der registrierte Name **samt Präfix**, also genau der Schlüssel in `PS.R.types` (z. B. `kochen:topf`). Doppelpunkte im Frame-Namen sind erlaubt.
- Zustandsnamen sind deutsch, klein, ohne Umlaute: `aus`, `an`, `offen`, `zu`, `leer`, `halb`, `voll`, `nacht`, `benutzt`. Die Zustände eines Typs folgen dem, was seine bisherige `draw` unterscheidet (Konvention 4). Fließende Werte (z. B. `s.open` 0–1,6, Füllstand 0–1) werden auf **höchstens 4 Stufen** gerundet.
- Doppelte Frame-Namen über Packs hinweg sind ein Baufehler. Ausnahme: `icon.<name>` eines Packs, das ein Kern-Icon überschreiben darf (nur `99-abstimmung`).

### 2.4 Anker und Slices

- **Standard (Konvention 2):** Ohne Slice liegt das Sprite-Pixel (0, 2h) an der logischen Stelle (x, y+h). Das Bild deckt also genau `objRect` ab.
- **Slice `anchor` mit `pivot`:** Ragt ein Sprite über das logische Rechteck hinaus (Schatten, Dampfhaube, Fahnenstange, Überhang), bestimmt der Pivot das Sprite-Pixel, das auf **(x, y+h)** (Typ) bzw. auf den Fußpunkt (Figur, Tier, Pose) fällt. Der Slice gilt für die Frames, für die ein `key` existiert, und danach weiter (wie bei Aseprite).
- **Slice `griff`** (Hand-Ding): Pivot = Pixel, das auf `F.handR` (bzw. bei Spiegelung `handL`) fällt.
- **Slice mit `center`** (9-Teilung, Aseprite „9-Slices“): für dehnbare UI-Flächen (`ui.panel`, `ui.kachel`, `ui.blase`).
- **Slice `hit`**: nur zur Information in der Kontaktbogen-Ansicht. Trefferflächen kommen weiterhin aus dem Code.
- Pivot-Koordinaten sind Sprite-Pixel relativ zur linken oberen Ecke des Frames (`sourceSize`, nicht des getrimmten Teils).

### 2.5 Farben in Dateien

- Nur Farben aus `tools/pixel` `PAL`/`RAMPS` (§3), voll deckend oder voll durchsichtig. Halbtransparenz gibt es nur in Code-Effekten. Ein Prüfschritt (`pruefe.mjs`) meldet fremde Farben als Warnung und Alpha-Werte außer 0 und 255 als Fehler.
- **Schlüsselrampen** (§3.3) stehen nur in Blättern, die umgefärbt werden: Figurenteile, Tiere, Theme-Flächen der Orte, Kleidungs-Overlays.

---

## 3. Pixel-Werkzeugkiste `tools/pixel` (H0, Zweig `hd/basis`)

### 3.1 API (Pflichtumfang; der Basis-Agent liefert, H1-A ergänzt `pruefe.mjs` und `kontakt.mjs`)

```js
import { PAL, RAMPS, KEY, rampFrom, Sprite, writePNG, contactSheet } from '../../../tools/pixel/lib.mjs';
import { Sheet } from '../../../tools/pixel/sheet.mjs';

const s = new Sprite(2 * 16, 2 * 30);            // Kühlschrank 16×30 logisch
s.rect(x, y, w, h, 'cream2');                    // Palettenname oder '#rrggbb'
s.ellipse/circle/line/thickLine/poly/fill(...)
s.shadeShape(base, RAMPS.cream, { depth: 2, highlight: 1 });   // Volumen, Licht oben links
s.shadeEllipse(cx, cy, rx, ry, RAMPS.red);
s.outline('ink' | Farbe, { diagonal: false });   // 1-px-Umriss, farbig erlaubt (§3.2)
s.rimShade(from, to, { dx: 1, dy: 1 });          // kühle Schattenkante unten rechts
s.ditherRect / ditherEllipse(..., phase)         // sparsam: nur Übergänge ≤ 2 px breit
s.sparkle(x, y, 'white', 1|2);                   // Glanz, höchstens 2 je Objekt
s.part(fn, outlineColour)                        // Teil auf eigener Ebene, umranden, aufkleben
s.ascii(rows, legend, ox, oy)                    // Pixelkarte wie A.map
s.floorShadow(cx, cy, rx, ry, amt)               // weicher Bodenschatten (Mischung mit SHADE)
s.flipX() / clone() / blit(other, ox, oy) / replace(from, to)

const sh = new Sheet('kochen');                  // ein Blatt
sh.add('kochen:topf', s);                        // Frame, Name nach §2.3
sh.add('kochen:topf.an.0', s0, { tag: 'kochen:topf.an', duration: 120 });
sh.anchor('kochen:dunstabzug', { x: 4, y: 62 }); // Slice anchor (Pivot) für diesen Frame
sh.slice('ui.panel', { bounds, center });        // 9-Slice
sh.write(new URL('../art/', import.meta.url));   // schreibt kochen.png + kochen.json (Hash-Format)
```

- `rampFrom(base)` → 5 Töne `[schatten2, schatten1, base, licht1, licht2]`. Schatten mischen zu `SHADE '#5a3f78'` hin (kühl, violett), Lichter zu `'#fff4e0'` (warm). Faktoren: 0,45 / 0,22 / 0 / 0,30 / 0,62. **Dieselbe Funktion** steht als `PS.Sprites.ramp(base)` in der Laufzeit (§5.6). Ein Test vergleicht beide Ergebnisse für 20 Farben.
- `pruefe.mjs <packOrdner>` (H1-A): liest `art/*.json`+`*.png` (PNG-Kopf), prüft Format, Frame-Grenzen innerhalb `meta.size`, Namen nach §2.3, Alpha 0/255, fremde Farben (Warnung), Tags lückenlos, Slices gültig. Exit 1 bei Fehler. Läuft **ohne** Spiel-Laufzeit, damit H2 sofort prüfen kann.
- `kontakt.mjs <packOrdner> [--scale 3]`: Kontaktbogen `art-src/_kontakt.png` (alle Frames mit Namen als Pixelschrift, Anker als roter Punkt, auf Creme und auf Nachtblau `#141838` bei 38 %). Wird nicht eingecheckt (`.gitignore`: `**/art-src/_kontakt*.png`).

### 3.2 Stil (HD-Regeln, ersetzen 03 §1.1–1.4 für Sprites)

- **Material-Rampen mit 3–5 Tönen**, Schatten kühler, Lichter wärmer, Licht von **oben links**. Kanten: 1 Sprite-px Lichtkante oben/links, 1–2 px Schatten unten/rechts (`rimShade`).
- **Farbige 1-px-Umrisse**: Außenkontur in `ink` `#3b2a2a`. Innenkonturen und Umrisse heller Flächen im dunkelsten Ton der eigenen Rampe (z. B. Holz `wood0`, Creme `cream0`), wie in `hd.py` `part(..., oc=…)`. Kulisse (Tapete, Himmel, Ferne) bleibt ohne Umriss.
- **Augen** mit 1-px-Glanzpunkt (weiß, oben in Blickrichtung) ab Kopfklasse k9. Babys (k8) haben Punktaugen 2×2 ohne Glanz.
- **Dither** nur an Übergängen (höchstens 2 px breit), nie als Flächenfüllung. Keine Verläufe auf Dingen.
- **Funkeln**: höchstens 2 `sparkle` je Objekt, nur auf Glas, Metall, Porzellan, Wasser.
- **Bodenschatten**: `floorShadow` mit 13–18 % `SHADE` unter freistehenden Möbeln und Figuren, im Anker-Slice enthalten (überragt das logische Rechteck um höchstens 2 Sprite-px seitlich).
- **Maßstab** unverändert: Erwachsene 48 Sprite-px hoch (24 logisch), Kind 36, Tür 64. Jedes Detail ≥ 2 Sprite-px, außer Glanz, Augenlicht und Umriss.
- Kulisse hell und leise (L 85–95 %), Spielbares mittelhell und kräftig. Alles bleibt pastellig und freundlich (03 §1.3). Kein reines Schwarz. Reines Weiß nur für Glanz, Porzellan und Schaum.

### 3.3 Palette und Rampen für Puppenstube (PAL/RAMPS, aus 03 und `hd.py`)

Rampen von dunkel nach hell (Index 0–4). Die Mitte (2) ist die bisherige `PS.C`-Farbe, damit alte und neue Bilder im Mischbetrieb zusammenpassen.

| Rampe | 0 | 1 | 2 (= PS.C) | 3 | 4 |
|---|---|---|---|---|---|
| `wood` | `#5e3a3c` | `#8a5640` | `#c98b55` | `#e8b47a` | `#f6d49c` |
| `woodLight` | `#7a5048` | `#b89070` | `#d9bb92` | `#ead2ac` | `#f7e6c6` |
| `red` | `#8a2c45` | `#bf414c` | `#e5534b` | `#f57f66` | `#ffb38e` |
| `pink` | `#9e4373` | `#cf6c9c` | `#f49ac1` | `#ffbfd8` | `#ffe2ee` |
| `orange` | `#94452f` | `#d06a3a` | `#f29b4a` | `#ffc27a` | `#ffe3b4` |
| `yellow` | `#a86e2a` | `#dea23a` | `#f7d354` | `#ffe98e` | `#fff8cf` |
| `green` | `#2c6648` | `#459458` | `#6cc46a` | `#9ee08a` | `#d6f6b4` |
| `teal` | `#25645f` | `#36958c` | `#4fc0b5` | `#86dccf` | `#c8f4ec` |
| `blue` | `#2f3a68` | `#3d5a90` | `#5b9bd5` | `#8cc2ee` | `#c4e2fa` |
| `navy` (Hose) | `#2f3a68` | `#3d5a90` | `#4a6fa5` | `#6d93c6` | `#a5c4e8` |
| `purple` | `#4f3a78` | `#6f55a8` | `#a27ad8` | `#c6a9ee` | `#e8dcfb` |
| `lav` (Tapete) | `#6a5a90` | `#a596cc` | `#cdbfe8` | `#e8d6f0` | `#fbf4ff` |
| `cream` | `#9a8478` | `#e2d2c0` | `#f6ead8` | `#fffaf2` | `#ffffff` |
| `steel` (grau, violettstichig) | `#454760` | `#6f6f7c` | `#a3a3ad` | `#d6d6de` | `#ffffff` |
| `sky` | `#5a8cc0` | `#8cc2ee` | `#b4e3ff` | `#d6f1ff` | `#ffffff` |
| `aqua` (Glas, Wasser) | `#4f8f92` | `#89b5b6` | `#a3e3e4` | `#bff0f0` | `#e2fbfb` |
| `grass` | `#2c6648` | `#5aa845` | `#7cc95a` | `#9fdc7a` | `#d6f6b4` |
| `soil` | `#4a2f24` | `#6e4630` | `#8b5a3c` | `#b07a52` | `#d4a77a` |
| `roof` | `#7a2a30` | `#b23e3a` | `#d9544d` | `#ea7a6c` | `#f7b0a0` |
| `wallOut` | `#9a7a5a` | `#d9bb92` | `#f1d9b5` | `#f8e8cc` | `#fff6e6` |
| `skin1…skin6` | `rampFrom` der sechs Hauttöne aus 03 §2.3 | | | | |
| `hair*` | `rampFrom` der Haarfarben aus 03 §2.4 (11 Stück) | | | | |

Einzelfarben: `ink #3b2a2a`, `inkSoft #6b4a3a`, `SHADE #5a3f78`, `cheek #f7a3a3`, `mouth #a3443f`, `lightWarm #ffe9a8`, `glassNight #2b3566`, `white #fffaf2`, `pure #ffffff`.

**Schlüsselrampen** (`KEY`, nur in umzufärbenden Blättern, je 5 Töne, sonst nirgends verwendet; der Prüfschritt verbietet sie in anderen Blättern):

| Schlüssel | Bedeutung | Vorlagenfarbe (Mitte) | Rampe |
|---|---|---|---|
| `KEY.skin` | Haut | `#f6d0b1` (Hautton 2) | `rampFrom('#f6d0b1')` |
| `KEY.cheek` / `KEY.eye` / `KEY.mouth` | Wange, Augen/Mund, offener Mund | `#f7a3a3` / `#3b2a2b` / `#a3443e` | Einzelfarben (je 1 Bit vom Normalwert verschoben, damit sie eindeutig sind) |
| `KEY.hair` | Haare, Bart | `#8a4b2a` (Braun) | `rampFrom('#8a4b2a')` |
| `KEY.cloth1` | Hemd/Kleid/Jacke (`out.shirt`) | `#c040b8` (Magenta-Marker) | `rampFrom('#c040b8')` |
| `KEY.cloth2` | Hose/Rock-Akzent/Streifen (`out.pants`) | `#40b8c0` (Cyan-Marker) | `rampFrom('#40b8c0')` |
| `KEY.fur` / `KEY.fur2` | Tierfell, Abzeichen (`pet.look.color`) | `#c8a040` / `#a8c840` | `rampFrom(...)` |
| `KEY.gras/laub/boden/himmel/dach` | Themenfarben (02 §4.13) in Ortsbildern | die `PS.C`-Werte | `rampFrom(C.grass)` usw. |

Die Marker für Kleidung sind absichtlich grell. So sehen Eltern in Aseprite sofort, welche Fläche die Kleiderfarbe bekommt.

---

## 4. Bau (`tools/build.py` + `tools/art.py`)

### 4.1 Ablauf

`build.py` ruft nach der Skriptauswahl `art.collect(root, chosen_packs)` auf (gleiche Pack-Auswahl wie `--only/--exclude`):

1. **Sammeln**: `src/core-art/art/` und `src/packs/NN-<id>/art/` der gewählten Packs. Je Basisname gilt `<name>.aseprite` vor `<name>.png+.json`. `art-src/` und `_*` werden übersprungen.
2. **Lesen**: PNG über `tools/png.py` (Dekoder für Farbtyp 2/3/6, 8 Bit, alle fünf Filter, ohne Interlace; nur `zlib`/`struct`). `.aseprite` über `tools/aseprite.py` (§4.2).
3. **Prüfen**: wie `pruefe.mjs` (gleiche Regeln, eigene Python-Umsetzung), dazu: Namen global eindeutig, Typ-Frames haben `2w×2h` oder einen Anker-Slice (geprüft wird erst im Node-Vertragstest gegen die Registry, §9).
4. **Trimmen und Packen**: Jeder Frame wird auf seinen deckenden Inhalt getrimmt (`spriteSourceSize`). Alle Nicht-Ort-Frames eines Packs kommen in **einen Atlas** (Regal-Packer: nach Höhe absteigend, 1 px Abstand, Breite 1024, höchstens 2048×2048; reicht das nicht, Seite 2 = Baufehler mit Hinweis „Pack zu groß“). Gleiche Frames (gleicher Pixel-Hash) werden nur einmal abgelegt (Alias). `ort.*` bekommt je Ort eine eigene Seite.
5. **Kodieren**: Seiten mit ≤ 256 Farben als indiziertes PNG (Farbtyp 3 + `tRNS`), sonst RGBA. `zlib` Stufe 9, Filter je Zeile mit kleinster Summe. Ergebnis im Bau-Zwischenspeicher `dist/.art-cache/<sha1>.png` (Schlüssel: Inhalt aller Quelldateien + Version von `art.py`), damit wiederholte Bauten schnell bleiben.
6. **Index**: kompaktes JS je Pack, eingefügt **vor** `src/boot/*.js`:
   ```js
   PS.ArtData.add('kochen', {
     pages: ['data:image/png;base64,…'],          // Webfassung: ['art/kochen-0.png']
     lazy: [0, 0],                                 // 1 = Ortsseite, wird erst bei Bedarf dekodiert
     f: { 'kochen:topf': [0, 12, 40, 24, 18, 4, 2, 32, 22, 0, 22, 100], … },
     //    Name: [seite, ax, ay, w, h, offX, offY, srcW, srcH, pivotX, pivotY, dauer]
     tags: { 'kochen:topf.an': ['kochen:topf.an.0', 'kochen:topf.an.1', 'kochen:topf.an.2'] },
     nine: { 'ui.panel': [x, y, w, h] },           // center der 9-Slices
     grip: { 'item.kochen:loeffel': [px, py] },
   });
   ```
   `PS.ArtData` ist ein winziger Sammler in `src/core/44-sprites.js` (nur Ablage, kein DOM).
7. **Einbetten**: `dist/puppenstube.html` und `--out`: `data:`-URIs. **Entwicklung (`index.html`)**: `dist/art-dev.js` mit `data:`-URIs (nicht Dateipfade). Unter `file://` würden Bilddateien die Zeichenfläche „verunreinigen“ und das Umfärben verhindern (§11). **Webfassung** `dist/web/`: Seiten als Dateien `art/<pack>-<n>.png`, `sw.js` nimmt sie in `FILES` auf. Der Cache-Name ändert sich wie heute mit dem Hash.

### 4.2 Leser für `.aseprite` (`tools/aseprite.py`, ohne Abhängigkeiten)

Nach der offiziellen Formatbeschreibung (`aseprite/docs/ase-file-specs.md`), Little Endian:

- **Kopf** 128 Byte: Magic `0xA5E0`, Frames, Breite, Höhe, Farbtiefe (32 RGBA, 16 Graustufe, 8 indiziert), Flags, transparenter Index, Anzahl Farben. Frame-Kopf 16 Byte: Magic `0xF1FA`, alte/neue Chunk-Anzahl, Dauer in ms.
- **Chunks**, die gelesen werden: `0x2004` Ebene (Flags sichtbar, Typ normal/Gruppe/Tilemap, Kindebene, Mischmodus, Deckkraft, Name), `0x2005` Cel (Typ 0 roh, 1 verknüpft, 2 zlib-komprimiert; 3 Tilemap → Baufehler „Tilemaps nicht unterstützt“), `0x2019` Palette und `0x0004`/`0x0011` alte Palette (für 8-Bit), `0x2018` Tags (von, bis, Richtung, Name), `0x2022` Slices (Flags 9-Slice/Pivot, Keys je Frame). Andere Chunks (`0x2007` Farbprofil, `0x2020` Benutzerdaten, `0x2023` Tileset, `0x2006` Cel-Extra) werden übersprungen.
- **Zusammenfügen je Frame**: sichtbare normale Ebenen von unten nach oben. Eine Ebene ist sichtbar, wenn sie selbst und alle Elterngruppen sichtbar sind. Ebenen, deren Name mit `_` beginnt (Hilfslinien, Skizzen), werden übergangen. Deckkraft = Ebene × Cel / 255. Mischmodus „normal“ (source-over, ganzzahlig gerundet). Andere Mischmodi → Warnung, gerechnet wie „normal“. Ergebnis-Alpha < 128 → 0, sonst 255 (Pixel-Art bleibt hart).
- **Frame-Namen aus Tags**: Ein Tag mit einem Frame ergibt genau einen Namen (Tag-Name). Ein Tag über n Frames ergibt `<tag>.<i>` und den frameTag `<tag>`. Frames ohne Tag → Baufehler (Name fehlt). Überlappende Tags → Baufehler.
- **Slices**: `anchor`, `griff`, `hit` und 9-Slices wie im JSON. Der Pivot wird je Frame aus dem letzten Key ≤ Frame genommen.
- Leistung: Dekompression mit `zlib`, Zusammenfügen in `bytearray` je Zeile. Ziel ≤ 0,5 s für eine 1120×528-Datei mit 10 Ebenen.
- `python tools/art.py --sync <packOrdner>` schreibt aus jeder `.aseprite` die passende `PNG+JSON` neu. Die Node-Tests lesen **nur** PNG+JSON (§9). `python tools/art.py --pruefen` scheitert, wenn eine `.aseprite` neuer ist als ihr PNG+JSON (Inhalts-Hash in `meta.quelle`). Eltern-Ablauf: in Aseprite speichern → `art-sync.cmd` (Doppelklick, ruft `--sync` für alle Packs) → bauen.

### 4.3 Budgets (`build.py --budget`, neue Zeilen)

Schätzung (gemessen an der Registry mit allen Packs: 582 Typen mit zusammen 271.891 logischen px², 22 Orte mit zusammen 3,08 Mio. logischen px² bei Höhe 264, 404 Posen, 18 Gesichter, 16 Frisuren):

| Teil | Sprite-px (2×) | PNG (indiziert, geschätzt) | base64 |
|---|---|---|---|
| Ortsbilder (22, Himmel durchsichtig) | 12,3 Mio. | 1,2–1,6 MB | 1,6–2,1 MB |
| Objekte (≈ 2,5 Zustände/Frames je Typ, Packverlust 25 %) | 4,5 Mio. | 0,7–0,9 MB | 0,9–1,2 MB |
| Figurenteile, Posen-Frames, Hand-Dinge, Tiere | 1,2 Mio. | 0,20–0,30 MB | 0,3–0,4 MB |
| UI, Symbole, Partikel, Himmel | 0,3 Mio. | 0,05–0,08 MB | 0,1 MB |
| **Bilder gesamt** | **≈ 18 Mio.** | **2,2–2,9 MB** | **2,9–3,8 MB** |
| JS (heute 2,9 MB entschlackt; Zeichencode fällt teilweise weg) | | | 2,3–2,9 MB |
| **dist/puppenstube.html** | | | **≈ 5,5–6,7 MB** |

| Grenze (`--budget`) | Wert |
|---|---|
| `dist/puppenstube.html` | ≤ **8 MB** (Warnung ab 7 MB) |
| Bilder eines Packs ohne Ort (PNG-Bytes nach Kodierung) | ≤ 120 KB |
| Bilder eines Orts-Packs (alle Seiten) | ≤ 320 KB, ein Ortsbild ≤ 140 KB |
| Kern-Grafik `src/core-art` | ≤ 350 KB |
| Grundhaus (Haus + 30 Typen) | ≤ 350 KB |
| Atlas-Seite | ≤ 2048×2048, Ortsbild ≤ 2·780 × 528 |
| Dekodierter Speicher (alle Seiten RGBA, ohne Umfärbe-Cache) | ≤ 96 MB; Phase 1 ≤ 40 MB |

Die alten Grenzen für Quelltext (Kern 600 KB, Pack 90/130 KB) bleiben. `art-src/` zählt nicht dazu.

---

## 5. Laufzeit

### 5.1 Neue Kerndatei `src/core/44-sprites.js` (`PS.Sprites`, `PS.ArtData`)

```js
PS.ArtData.add(packId, data)                 // vom Bau erzeugt (§4.1), auch im Harness (§9)
PS.Sprites.load(opts) → Promise              // Phase 1 (blockierend, Ladebild), dann Phase 2 im Leerlauf
PS.Sprites.ready(phase = 1) → boolean
PS.Sprites.has(name) → boolean
PS.Sprites.frame(name) → { page, ax, ay, w, h, ox, oy, sw, sh, px, py, dur } | null
PS.Sprites.size(name) → { w, h }             // sourceSize in Sprite-px
PS.Sprites.anim(tag, t) → name               // Frame eines frameTags zur Zeit t (Sekunden, Summe der Dauern, Schleife)
PS.Sprites.draw(g, name, x, y, opts)         // x, y logisch (Halbpixel erlaubt); opts siehe unten
PS.Sprites.nine(g, name, x, y, w, h)         // 9-Slice-Fläche, logisch
PS.Sprites.recolor(name, map) → key          // Umfärbe-Variante anlegen (Cache), liefert Namen für draw
PS.Sprites.ramp(base) → [5 Farben]           // gleich tools/pixel rampFrom
PS.Sprites.stats() → { pages, decoded, bytes, recolor, draws }
PS.Sprites.invalidate(prefix)                // Umfärbe-Cache verwerfen (Theme, Jahreszeit)
```

`draw`-Optionen (ein wiederverwendetes Objekt, keine Allokation im heißen Pfad): `flip` (spiegeln), `anchor: 'unten' | 'fuss' | 'pivot'` (Standard: Pivot-Slice, sonst unten links nach Konvention 2), `pal` (Umfärbe-Schlüssel aus `recolor`), `alpha` (nur für Code-Effekte und Überblendung; Möbel und Figuren immer 1).

**Zeichnen**: Unter der Welt-Transformation (Maßstab 2) ruft `draw` genau einmal `g.drawImage(seite, ax, ay, w, h, dx, dy, w/2, h/2)` auf. `dx = rx − px/2 + ox/2` mit `rx = Math.round(x·2)/2` (Halbpixel-Raster), entsprechend `dy`. Fehlt der Frame, zeichnet `draw` nichts, zählt `stats().missing[name]` hoch und meldet im strikten Modus `[PS] Sprite fehlt: <name>`. Ein fehlendes Bild lässt das Spiel nie abstürzen.

**Spiegeln**: Kein `scale(−1)` im Frame. Beim ersten `flip` einer Seite wird eine gespiegelte Kopie der ganzen Seite angelegt (Offscreen-Canvas, einmalig). Die Frame-Koordinaten werden gespiegelt umgerechnet. Pivot: `px' = sw − px`.

### 5.2 Laden, Ladebild, erster Frame

- `src/shell.html` bekommt vor allen Skripten ein Ladebild **ohne Text**: das 16×16-Häuschen des App-Symbols, 8× vergrößert mittig auf `#2a2440`, darunter 5 Punkte, die sich nacheinander creme färben (Fortschritt), dazu ein sanftes Wippen (CSS-Animation, 1 Hz, kein Blinken, 03 §3.4). Reines CSS + `<canvas>`-loses `div`-Raster, ≤ 2 KB. `main.js` setzt Fortschritt über `PS.Sprites.load({ onProgress })` und blendet das Ladebild in 0,5 s aus.
- **Phase 1** (vor dem ersten Frame): Kern-Grafik, Atlanten aller aktiven Packs (Objekte, Figuren, UI; ≈ 6 Mio. px, ≈ 24 MB RGBA) und das Ortsbild des gespeicherten Ortes. Dekodieren über `img.decode()` (parallel, alle Promises), wo vorhanden `createImageBitmap`.
- **Phase 2** (im Leerlauf, `requestIdleCallback` bzw. ein Bild je Frame): übrige Ortsbilder. Höchstens **4 Ortsbilder** bleiben dekodiert (LRU: aktueller Ort, Nachbarn im Ortsgraphen, zuhause). Eine Reise beginnt sofort. Ist das Zielbild noch nicht fertig, zeichnet der Ort für ≤ 1 Frame-Folge seinen Himmel und eine Bodenfläche in `L.bg`, und das Bild blendet in 0,3 s ein. Die Reise-Überblendung (heute schon vorhanden) deckt das meist ab.
- Ziel: **erster Frame ≤ 2,0 s** auf dem Mittelklasse-Tablet (02 §8 sagt 1,5 s ohne Bilder; Base64-Parsen von ≈ 2 MB Phase-1-Daten kostet ≈ 0,3 s). Gemessen wird mit `PS.Debug.bench` und `performance.mark('ps-erster-frame')`.

### 5.3 2×-Zeichenfläche (`main.js`, `42-render.js`)

- `low.width = 2·V.viewW`, `low.height = 2·V.H`. Das Hochskalieren in `render()` bleibt ganzzahlig-frei wie heute (Quelle `low`, Ziel Bildschirm, `imageSmoothingEnabled = false`). Die Schärfe steigt, weil die Quelle doppelt so fein ist.
- `PS.Render.frame(g, S, view)` setzt `g.setTransform(2, 0, 0, 2, −2·camX, 2·extra)` statt `(1, 0, 0, 1, −camX, extra)`. Für die UI gilt `setTransform(2, 0, 0, 2, 0, 0)`. `clearRect` deckt `2·viewW × 2·H` ab.
- `PS.RES = 2` (neue Konstante in `44-sprites.js`, nicht in der eingefrorenen `00-basis.js`). Alle Offscreen-Caches (`PS.Render.cached`) werden `RES`-fach angelegt. Die Zeichenfunktion bekommt einen Kontext mit `setTransform(RES, 0, 0, RES, …)`. `PS.Render.sprite(key, w, h, drawFn)` bleibt für Legacy-Code erhalten (logische Größe, intern 2×).
- **Halbpixel-Primitive** in `40-art.js`: `R2(x, y, w, h, col)` und `P2(x, y, col)` runden auf 0,5 (`Math.round(v·2)/2`). Damit zeichnen neue Code-Effekte Sprite-genau. `R/P` bleiben wie sie sind (ganze logische px), so bleiben alte `draw`-Funktionen und ihre Hashes im Mischbetrieb gleich bis auf die Transformation.
- Unter Node gibt es keine Offscreen-Fläche (wie heute). Die Transformation landet im Zähl-Kontext-Protokoll.

### 5.4 Objekte (`40-art.js` `drawObject`)

```js
types: { 'kochen:topf': {
  w: 12, h: 9, …,
  sprite: 'kochen:topf'                               // fest
  // oder: sprite(o, S, night) { return o.state.on ? PS.Sprites.anim('kochen:topf.an', S.time) : 'kochen:topf.aus'; }
  overlay(x, y, w, h, s, S, o, night) { /* optional: Code-Effekt danach, R2/P2, z. B. Füllstand, Zeiger */ },
  draw(…) { … }                                       // darf während der Umstellung bleiben; wird ignoriert, sobald sprite da ist
} }
```

- Reihenfolge in `drawObject`: Gibt es `t.sprite`, dann `name = typeof t.sprite === 'function' ? t.sprite(o, S, night) : t.sprite` (geschützt aufgerufen, Fehler → Quarantäne wie heute), dann `PS.Sprites.draw(g, name, x, y + h, OPTS_TYPE)` mit Anker „unten links“ bzw. Pivot. Danach `t.overlay`, falls vorhanden. Ohne `sprite` läuft `t.draw` wie bisher (2× skaliert).
- Graue Kiste bleibt der Rückfall bei Quarantäne. **Neu**: Fehlt der Frame (`!PS.Sprites.has(name)`) und hat der Typ noch `draw`, wird `draw` genommen. Sonst gibt es eine graue Kiste und eine Warnung im strikten Modus.
- Wackeln (`wiggle`), Fallen (`fallY`) und Getragen-Werden (`heldY`) bleiben im Kern und versetzen nur `x/y` (jetzt auf Halbpixel).
- **Lage und Spiegeln (hd-int):** `sprite` darf statt des Namens `{ name, flip, dx, dy, pal }` liefern, oder der Typ hat
  `spriteOpts(o, S, night) → { flip, dx, dy, pal } | null`. `flip` spiegelt im eigenen Rechteck (mit Anker-Slice wird bei
  `x + w` angesetzt, das Bild bleibt über dem Rechteck), `dx/dy` (logisch, Halbpixel) versetzen Bild **und** `overlay`,
  `pal` ist ein Umfärbe-Schlüssel. `sprite` → `false` heißt „jetzt bewusst nichts zeichnen“ (kein `draw`, keine graue Kiste);
  `null` bleibt „Bild fehlt, `draw` zeichnet“. `spriteTheme: true` färbt das Typ-Bild wie die Ortsbilder nach den Themenfarben.
- `glow(x, y, w, h, s, S, o)` bleibt Code. Neu ist `glowSprite: name | function(o, S)`: ein Leucht-Frame (z. B. Fensterschein), den der Kern im Glanz-Durchgang mit `alpha` 1 zeichnet.
- Validierung in `02-packs.js`: Ein Typ braucht `draw` **oder** `sprite` (heute nur `draw`). Dasselbe gilt für `items` (`sprite` statt `draw`), `species` (`sprite(pet, S)` statt `draw`), `charLayers` (`sprite(c, S, F)` statt `draw`) und `particles` (Frame-Name statt Funktion, §5.7).

### 5.5 Render-Pipeline (`42-render.js`), Änderungen

| Schicht | Heute | Neu |
|---|---|---|
| SKY 10 | 14 Bänder `R`, Sterne `P`, Sonne/Mond/Wolken aus Rechtecken | Bänder bleiben Code (28 Halbpixel-Bänder, 1 Dither-Zeile je Übergang vorberechnet als `sky.dither`-Sprite), Sterne `P2`, **Sonne, Mond, Wolken = Sprites** `sky.*`, Bewegung weiter im Code |
| BACKDROP 20 | `L.backdrop` → Offscreen-Cache | `L.backdropSprite = 'ort.<id>'` → direkt `drawImage` (das dekodierte Bild ist der Cache). Themenfarben: umgefärbte Variante (§5.6), neu bei `Theme.version()`/`seasonChange`. Ohne `backdropSprite` wie heute (2×-Cache) |
| BACKDROP_DYN 25 | Code | bleibt Code, darf Sprites zeichnen (`A.spr`) |
| WALL_OBJ, OBJECTS, HELD | `drawObject` | §5.4 |
| ACTORS | `drawChar`, `Pets.draw` | §6, Tiere über `species.sprite` |
| WEATHER 60, NIGHT 70, GLOW 75 | Code | bleibt Code (Puffer, `globalAlpha`), Tropfen/Flocken als `R2` |
| PARTICLES 85 | `switch` + Pack-Funktionen | §5.7 |
| BUBBLES, SELECT | `R/P/icon` | `ui.blase` (9-Slice) + `icon.<name>`; Herz `icon.heart` |
| UI 100 | `62-ui-zeichnen.js` | §8 |

`PS.Art` bekommt den Kurzweg `A.spr(name, x, y, flip, anchor, pal)` (= `PS.Sprites.draw(A.g(), …)`) für Render-Hooks, Overlays und `backdropDyn`.

### 5.6 Umfärben mit Cache

- `PS.Sprites.recolor(group, map)`: `group` ist ein Frame-Präfix (z. B. `fig.kopf.k10`, `tier.hund`, `ort.wald`) oder eine Seite. `map` = `{ '#vorlage': '#ziel', … }`, meist aus Rampen gebildet: `rampMap(KEY.skin, PS.Sprites.ramp(look.skin))`.
- Umsetzung: Die betroffenen Frames werden **einmal** per `getImageData` aus der Seite gelesen, Pixel mit exakt passender Farbe ersetzt und in eine eigene Offscreen-Seite (Regal-Packer, 512×512, wächst bis 2048) geschrieben. Ergebnis-Schlüssel = `group|hash(map)`. `getImageData` gibt es nur hier, nie im Frame-Pfad.
- Wann: beim Start für alle vorhandenen Figuren und Tiere (Phase 1), danach bei `lifeAdd`, Aussehens-Änderung (Figurenmacher, Kleiderschrank, Verkleiden) und `seasonChange` für Ortsbilder. Nie im Frame: Ist die Variante noch nicht da, wird sie sofort synchron erzeugt (≤ 2 ms für eine Figur) und gemerkt.
- Grenzen: höchstens 160 Varianten bzw. 24 MB. Danach verdrängt LRU (eine verdrängte Variante wird bei Bedarf neu erzeugt).
- Ohne Zeichenfläche (Node) liefert `recolor` nur den Schlüssel. `draw` protokolliert `name@schlüssel`, damit Hashes die Farbwahl abbilden.

### 5.7 Partikel und Symbole

- Kernpartikel: `heart/note/star/flower/zzz` → `icon.<name>`, `sparkle` → `p.sparkle.0–2` (Größe nach Lebenszeit), `apple/toy/letter/leaf` → `p.<name>` (`toy`, `paint`: 4 Farbvarianten `p.toy.0–3`). `bubble`, `steam`, `sand` bleiben Code (`R2`, ≤ 3 Aufrufe).
- Pack-Partikel: `particles: { 'x:tropfen': 'p.x:tropfen' }` (Frame-Name oder frameTag), **oder** wie heute eine Funktion `(A, p, x, y)`, die `A.spr` oder `R2` benutzt. Budget je Partikel: ≤ 3 Zeichenaufrufe (fillRect + drawImage).
- `A.icon(name, x, y)`: Gibt es `icon.<name>` als Frame, wird es gezeichnet, sonst die alte 7×7-Karte (2× skaliert). `PS.R.icons` bleibt als Rückfall gültig.

---

## 6. Figuren-Ebenen

### 6.1 Klassen

| Stufe (`PS.R.stages`) | Kopf (log.) | Kopfklasse | Rumpf (log.) | Rumpfklasse | Beine lh |
|---|---|---|---|---|---|
| `baby` | 8×7 | `k8` | 6×3 | `b6x3` | 2 |
| `kleinkind` | 8×7 | `k8` | 6×4 | `b6x4` | 3 |
| `kind` | 9×8 | `k9` | 7×5 | `b7x5` | 4 |
| `teen` | 9×8 | `k9` | 8×7 | `b8x7` | 5 |
| `erwachsen` | 10×9 | `k10` | 8×8 | `b8x8` | 6 |
| `senior` | 10×9 | `k10` | 8×8 | `b8x8` | 5 |

(Die Eltern nennen sie „Baby, Kleinkind, Kind, Erwachsen, Alt“; im Code heißen sie wie in der Tabelle, `teen` kommt dazu.) Die Klassen werden aus `PS.Life.metrics(c)` berechnet (`'k' + hw`, `'b' + bw + 'x' + bh`), nicht aus dem Stufennamen. Stufen, die ein Pack neu einführt, bekommen so automatisch die passenden Teile, sofern die Klasse existiert. Fehlt sie, nimmt der Kern die nächstkleinere und meldet eine Warnung.

### 6.2 Ebenen und Frames (Kern, `src/core-art/art/figuren.*`)

Zeichenreihenfolge (vorher und nachher gleich, Pack-Haken in eckigen Klammern wie heute):

| # | Ebene | Frame-Name | Varianten | Umfärben |
|---|---|---|---|---|
| 0 | Bodenschatten | `fig.schatten.<bwKlasse>` | 1 je Rumpfklasse | – |
| | [unter] | | | |
| 1 | Bein links/rechts | `fig.bein.<len>.<stoff>` | len = lh+Versatz 1–8, stoff `hose`/`haut`/`stiefel` | cloth2 / skin |
| 2 | Fuß | im Bein-Frame enthalten (unterste 2 Sprite-Zeilen ink) | | |
| | [beine] | | | |
| 3 | Rumpf | `fig.rumpf.<b>.<stil>` | stil: `shirt, overall, dress, stripes, pyjama, swim, rain, winter` (+ Packs) | cloth1/cloth2/skin |
| 3a | Rumpf sitzend | `fig.rumpf.<b>.<stil>.sitz` (nur wenn abweichend, sonst Rumpf + `fig.bein.sitz.<b>`) | | |
| | [koerper] | | | |
| 4 | Arm links/rechts | `fig.arm.<b>.<0|1|2|3>.<l|r>` und `fig.arm.<b>.2.<l|r>.vorn` (Tragen, nur Unterarm+Hand) | 4 Stellungen × 2 Seiten + 2 | cloth1 + skin |
| | [arme] | | | |
| 5 | Haare hinten | `fig.haar.<k>.<stil>.hinten` (nur `long`, `pigtails`, `zopf` … mit Teil hinter dem Kopf) | | hair |
| 6 | Kopf | `fig.kopf.<k>` (Haut, Umriss, Ohren) | 3 | skin |
| 7 | Gesicht | `fig.gesicht.<k>.<ausdruck>` | alle Ausdrücke aus `PS.R.faces` (§6.3) | eye/cheek/mouth |
| 8 | Bart | `fig.bart.<k>` | | hair |
| 9 | Haare vorn | `fig.haar.<k>.<stil>.vorn` | alle Frisuren (`short, long, pigtails` + Packs) | hair |
| 10 | Zubehör | `fig.zub.<k>.<name>` (Brille, Sommersprossen …) | je `looks.accessory` | eigene Farben |
| | [kopf] | | | |
| 11 | Pose-Overlay | `pose.<pose>.over[.<n>]` (Apfel, Buch, Schaum …) | je Pose | – |
| 12 | Hand-Ding | `item.<name>` an `F.handR` (Slice `griff`) | je `items` | – |
| | [ueber] | | | |

- **Blickrichtung**: Alle Frames sind nach rechts schauend gezeichnet (`c.dir > 0`). Für `dir < 0` wird gespiegelt (§5.1). Gesichter haben die Augen schon in Blickrichtung versetzt (heute `+d`). Gespiegelt passt das automatisch.
- **Positionen** kommen unverändert aus `F` (`bx, bodyTop, headTop, handL/R, legTop`): Rumpf an `(F.bx, F.bodyTop)`, Kopf an `(F.x − hw/2, F.headTop)`, Arme an die Punkte aus `hand()`, das ist dieselbe Geometrie wie heute. Die Frames haben einen `anchor`-Slice, dessen Pivot der jeweilige Bezugspunkt ist (Rumpf: linke obere Ecke ohne Umriss; Arm: Schulterpunkt; Bein: Hüftpunkt; Kopf: linke obere Ecke ohne Umriss). So bleibt die Pipeline in `41-figuren.js` fast gleich, nur `R(...)` wird zu `spr(...)`.
- **Festlegung Kopfteile (hd-int, ersetzt „Kopf: linke obere Ecke“):** Alle Kopf-Frames, die der Kern setzt (`fig.kopf.*`
  aus charLayers, `fig.haar.<k>.<stil>.vorn/.hinten` aus `looks.hairStyle`, `fig.zub.*`, `fig.bart.*`, `fig.gesicht.*`), haben
  den Pivot auf der **Kopfmitte oben** `(hx + hw/2, headTop)`, genau wie die Kern-Köpfe. Hüte, Mützen, Helme, Kronen (`kopf`),
  Gesicht, Bart und Zubehör werden bei `dir < 0` um die Kopfmitte gespiegelt, Haare und Schminke nicht. Wer ein Kopfteil
  selbst zeichnet (`draw` + `A.spr`), darf einen eigenen Pivot benutzen. Weitere Bezugspunkte in `partAt` (41-figuren.js):
  `rumpf/arm/bauch/koerper` → `(F.bx, F.bodyTop)`, `bein/beine` → `(F.bx, F.legTop)`, `hals` → `(F.x, F.bodyTop)`,
  `hinten/schulter` → `(F.bx, F.bodyTop)`, bei `dir < 0` gespiegelt an `(F.bx + F.bw, F.bodyTop)`; sonst der Fußpunkt.
  Kontaktbogen aller Kopfteile auf dem Kern-Kopf (rechts/links) wurde dafür geprüft.
- **Wippen, Quetschen, Laufen**: über Versätze aus `F` (`bob`, `squash`, `legA/legB`), keine eigenen Frames. Blinzeln (03 §2.6 `blink`) ist der Ausdruck `sleep` für 0,12 s.
- **Umfärbe-Satz je Figur**: `skin` (Hautton + Wange + Augen/Mund nach 03 §2.3), `hair` (Haarfarbe), `cloth1/cloth2` (Outfit). Schlüssel `fig|<k>|<b>|<skin>|<hair>|<shirt>|<pants>`. Ein Satz umfasst nur die Frames der eigenen Klassen (≈ 70 Frames, ≈ 40 KB RGBA). Bei 24 Figuren sind das ≈ 1 MB.
- **Ganzkörper-Posen** (Posen mit `draw`, heute 14: liegen, baden, Kinderwagen …): `poses[n].sprite(c, S, F) → name` mit Frames `pose.<n>.<k>` je Kopfklasse (Decke, Wanne, Wasser) **plus** Kopf und Gesicht aus den Kern-Ebenen 5–10 an `F`-Punkten, die die Pose über `head(c, F) → {x, y}` angibt. Liegende werden nie gedreht (03 §2.1): Kopf + Decke.
- **Babybauch** (`wachsen:bauch`) und andere `charLayers` liefern `sprite(c, S, F) → name` (z. B. `fig.bauch.b8x8.<1-3>`, umgefärbt mit cloth1) **oder** behalten `draw` mit `R2`.

### 6.3 Ausdrücke (Gesichter)

Kern: `neutral, happy, sad, sleep, wow, open`. Packs (heute): `gefuehle:laecheln, gefuehle:proud, gefuehle:inspired, gefuehle:bored, gefuehle:pout, gefuehle:shy, gefuehle:muede, miteinander:kichern, miteinander:lachen, miteinander:zunge, miteinander:schmollen, party:pusten`. Dazu `sniffly` (03 §2.6, über `zustaende` bzw. das Pack, das ihn registriert). Je Ausdruck 3 Frames (`k8, k9, k10`). Für `faces` gilt: `faces: { 'gefuehle:shy': 'fig.gesicht.{k}.gefuehle:shy' }` (Name mit Platzhalter `{k}`) **oder** wie heute eine Funktion (Mischbetrieb, 2×).

### 6.4 Was Packs beisteuern (eigene Frames im Pack-Atlas, Namen nach §2.3/§6.2)

| Registry | Pack liefert | Beispiel |
|---|---|---|
| `looks.hairStyle` | `fig.haar.<k8|k9|k10>.<stil>.vorn` (+ `.hinten`) | `fig.haar.k10.verkleiden:locken.vorn` |
| `looks.accessory` | `fig.zub.<k>.<name>` | `fig.zub.k10.grosseltern:brille` |
| `looks.outfits` (neuer `style`) | `fig.rumpf.<b>.<stil>` für alle 5 Rumpfklassen, `fig.arm.<b>.*` nur wenn die Ärmel abweichen | `fig.rumpf.b8x8.berufe:kittel` |
| `charLayers` (Helme, Kronen, Badesachen, Schürzen) | `fig.<ebene>.<k|b>.<name>[.<n>]` mit `anchor`-Slice | `fig.kopf.k10.schloss:krone`, `fig.rumpf.b7x5.schwimmbad:badeanzug` |
| `faces` | `fig.gesicht.<k>.<name>` | `fig.gesicht.k9.party:pusten` |
| `poses` mit `draw`/`overlay` | `pose.<name>.<k>[.<n>]`, `pose.<name>.over[.<n>]` | `pose.wachsen:wiege.k8` |
| `items` | `item.<name>` mit `griff` | `item.kochen:loeffel` |
| `species` | `tier.<species>.<zustand>[.<n>]`, Fell mit `KEY.fur` | `tier.haustiere:hund.lauf.0–3` |

Ein Pack, das eine neue Lebensstufe mit neuer Kopf- oder Rumpfklasse einführt, liefert alle Kern-Teile dieser Klasse selbst (`fig.kopf.<k>`, `fig.rumpf.<b>.<alle Kernstile>` …). Heute macht das kein Pack.

---

## 7. Orte und Hintergründe

- Je Ort **ein** Bild `ort.<locId>` (2·`L.width` × 528, Himmel durchsichtig, wenn `L.sky !== false`). Inhalt = alles, was heute `L.backdrop` statisch zeichnet: Hauskörper, Zimmer, Tapeten, Böden, Treppe, ferne Kulisse. Der Bereich oberhalb von y = 0 (`TOP` = 48 logische px) gehört dazu und ist nur auf 4:3 sichtbar.
- Themenflächen (Gras, Laub, Boden, Himmel-Ferne, Dach) mit `KEY.gras/laub/boden/dach`. Der Kern färbt das Ortsbild beim Laden und bei `seasonChange`/`Theme.version()` mit `PS.Theme.get`-Rampen um (§5.6). Kosten ≤ 15 ms je Ort, einmal je Jahreszeit.
  **Festlegung (hd-int):** Schlüssel sind außer `KEY` und `rampFrom` der Kernfarbe auch die Werkzeug-Rampen `RAMPS.grass`
  (→ gras/grasDunkel/grasHell), `RAMPS.green` und `RAMPS.leaf` (→ laub/laubDunkel/laubHell), `RAMPS.soil` (→ boden) und
  `RAMPS.roof` (→ dach). Alle fünf Töne folgen der Jahreszeit; in den Grundfarben bleibt das Bild wie gemalt. Töne, die
  `RAMPS.leaf` und `RAMPS.grass` teilen, folgen dem Gras. `PS.Render.themePal(name)` liefert den Schlüssel auch für Typen
  (`spriteTheme`) und Pack-Überlagerungen.
- Ganzseitige Varianten eines Ortsbilds (`ort.<id>.<variante>` in voller Höhe, z. B. Jahreszeiten) bekommt im Bau eine eigene
  Seite, die erst beim Zeichnen dekodiert wird (hd-int, `tools/art.py`).
- Was sich bewegt (Rauch, Baum wiegt sich, Wasser, Fahnen, Riesenrad), bleibt in `L.backdropDyn`: entweder Code (`R2`) oder Sprite-Animation (`A.spr(PS.Sprites.anim('ort.jahrmarkt.rad', S.time), x, y)`).
- Zimmerweise änderbare Teile (Tapete aus `einrichten`/`wohnstile`): als kachelbare Frames `ort.zuhause.tapete.<stil>` (z. B. 16×16 Sprite-px). Der Kern zeichnet sie **in den Hintergrund-Cache** (2×-Offscreen, Signatur = Tapetenwahl), dann wie heute einmal `drawImage` je Frame.
- Nacht: Code wie heute (`drawNight`, `L.night`). Eine Variante `ort.<id>.nacht` nur, wo das Nachtbild etwas anderes **zeigt** (beleuchtete Fenster einer Stadtkulisse). Abdunkeln selbst ist nie ein eigenes Bild.
- `L.backdropSprite` (Name) ergänzt `L.backdrop` (Funktion). Hat ein Ort beides, gewinnt das Sprite, sobald es dekodiert ist. Bis dahin (und wenn der Frame fehlt) läuft die Funktion. Das ist der Mischbetrieb.
- Portale, Türen und Hotspots bleiben Code bzw. Typen. Türflügel (`drawDoors`) werden Typ-ähnliche Frames `ort.zuhause.tuer.<zu|offen>`.
  Umgesetzt (hd-int): Das Ortsbild zeigt die Türen zu; geht oder reist jemand hindurch, legt `backdropDyn` `….offen` darüber.

---

## 8. Oberfläche und Symbole (`src/core-art/art/ui.*`, `symbole.*`)

| Element | Heute | Frame | Größe (Sprite-px) |
|---|---|---|---|
| Knopf | `uiButton` 16×17 | `ui.knopf`, `ui.knopf.aktiv`, `ui.knopf.gedrueckt` | 32×34 |
| Knopfsymbole | `UI_ICONS` 7×7 einfarbig | `ui.<name>` (`sound, mute, sun, moon, full, gear, house, back, down`) | 14×14 |
| Bedürfnis-Anzeige | `needMeter` | `ui.meter.rahmen` (9-Slice) + Füllung Code `R2` in Bedürfnisfarbe | – |
| Panel, Kachel, Blase | `panelBox`, `tileBox`, Blase in 40-art | `ui.panel`, `ui.kachel`, `ui.blase` (9-Slice) + `ui.blase.zipfel` | – |
| Reiter, Seitenpunkte | `tabButton`, `pageDots` | `ui.reiter(.aktiv)`, `ui.punkt(.aktiv)` | 4×4 |
| Ortsknopf, Kartenkachel | `locButton`, `mapTile` | `ui.ort.<locId>`, sonst `icon.<locId>`, sonst `icon.<name>` des registrierten Symbols, das `L.icon` ist (gleiches Objekt oder gleiche Zeilen), sonst die 7×7-Karte bzw. `ui.ort.haus` (hd-int) | 14×14 / 32×28 |
| Preisschild, Münze | `priceBadge` | `ui.preis`, `icon.geld:muenze` | – |
| große Symbole | `bigIcon(ic, x, y, s)` (s-fach) | `icon.<name>` 2× bzw. `icon.<name>.gross` (28×28), falls vorhanden | – |
| Bildtafel/Katalog-Vorschau | Typ-`draw` verkleinert/vergrößert | Typ-Frame mit `drawImage` auf Kachelgröße (ganzzahlig 1× oder 0,5×, nie krumm) | – |

- Alle Kinder-Knöpfe behalten Plätze, Trefferflächen und Maße in logischen px (§4.16 in 02). Nur das Aussehen kommt aus Sprites.
- Pack-Icons `icons: { name: { rows, pal } }` bleiben gültig (Rückfall). Neu gezeichnet werden sie als `icon.<name>` im Pack-Atlas (14×14, ≤ 5 Farben, mit farbigem Umriss, lesbar auf Creme und Nachtblau).
- UI-Animationen (Wippen, Einblenden, Rad) bleiben Code (Versätze, `globalAlpha`).
- Das Elternmenü (DOM) bleibt unverändert.

---

## 9. Tests und Vertragstests

### 9.1 Harness (`test/helpers/harness.js`)

- `load()` liest nach den Skripten für jedes gewählte Pack und `src/core-art` die Dateien `art/*.json` (nicht die PNGs; deren Größe steht in `meta.size`), baut daraus dieselbe kompakte Struktur wie der Bau (gleiche Umrechnung in einer gemeinsamen Funktion `PS.ArtData.fromAseprite(json)` in `44-sprites.js`, damit Bau und Test nicht auseinanderlaufen) und ruft `PS.ArtData.add`.
- Schein-Bilder: `{ width, height, name: '<pack>-<seite>', fake: true }`. `PS.Sprites.load()` ist unter Node sofort fertig (Phase 1 und 2).
- `.aseprite`-Dateien liest der Harness nicht. Darum müssen PNG+JSON aktuell sein (`art.py --pruefen`, §4.2).
- Der Zähl-Kontext (`70-debug.js`) zählt `drawImage` als eigenen Zähler `counts.drawImage` und protokolliert `I <frame> <dx> <dy> <dw> <dh> <alpha> <pal>`. Den Frame-Namen bekommt er über eine schwache Zuordnung (Seite + Quellrechteck → Name), die `PS.Sprites` beim Laden anlegt. Transformationen (`setTransform`) stehen schon im Protokoll.
- `g.draw(type)` liefert zusätzlich `drawImage`, `sprites: [Namen]`, `missing: [Namen]`.
- Neue Golden-Hashes einmal in H1-Ende (Integrator): `node test/helpers/harness.js golden --write test/fixtures/golden.json --grund "HD: 2×-Raster, Sprites"`.

### 9.2 Vertragstest (`test/core/packs.contract.test.js`, neue Punkte 11–14)

11. **Sprite-Abdeckung je Typ**: Für jeden Typ mit `sprite` wird `sprite(o, S, night)` mit einem festen Zustandsraster aufgerufen: `{}`, `{on:true}`, `{open:1}`, `{open:0.5}`, `type.state`-Startwerte, jede Variante `o.variant` 0–3, Tag und Nacht, `S.time` ∈ {0, 0.37, 1.1, 2.9}. Jeder gelieferte Name existiert. Kein Zufallsaufruf, keine Ausnahme, Rückgabe ist ein String. Jeder Frame hat `2w×2h` **oder** einen `anchor`-Slice. Frames einer Animation (frameTag) sind gleich groß. Zusätzlich darf ein Typ `spriteStates: ['aus', 'an', …]` angeben. Dann muss es jeden Frame `<typeId>.<zustand>` geben.
12. **Figuren**: Für jede Lebensstufe × jede Pose (in ihren erlaubten `stages`) × Arm-Stellungen 0–3 × Blickrichtung wird `drawChar` gezeichnet: `missing` leer. Jede registrierte Frisur, jedes Zubehör, Gesicht und Outfit-`style` hat Frames für alle Kopf-/Rumpfklassen der Stufen, in denen es vorkommen kann. Ausnahme: Ein Pack gibt dafür eine Funktion (Mischbetrieb) an.
13. **Symbole, Partikel, Hand-Dinge, Tiere, Orte**: `icon.<n>` 14×14, `p.<n>` ≤ 8×8, `item.<n>` hat `griff`, jede Tierart hat Frames für `steh`, `lauf` (Tag) und `schlaf` (bzw. ihre `draw` bleibt), jeder Ort mit `backdropSprite` hat einen Frame der Größe `2·L.width × 528`.
14. **Blätter** (Pack-Feld `extraFrames: [Name oder Präfix, …]` nimmt `02-packs.js` seit hd-int an): Jedes `art/*.json` ist gültig (Schema, Frames innerhalb `meta.size`, PNG-Kopf passt zu `meta.size`, Tags lückenlos und ohne Überlappung, Slices gültig). Keine Frame-Namen doppelt über Packs. Keine Schlüsselrampen außerhalb umzufärbender Gruppen. **Ungenutzte Frames** (von keinem Typ, keiner Pose usw. erreichbar und nicht in `extraFrames: [...]` des Packs) sind eine Warnung.
- Punkt 6 (Zeichnen in Node) gilt weiter: fillRect je Objekt ≤ 120. Neu: Zeichenaufrufe (fillRect + drawImage) je Objekt ≤ 12, wenn `sprite` gesetzt ist. Je Figur höchstens 24 drawImage + 20 fillRect.
- Statische Prüfung (Punkt 7): In Pack-Code sind `getImageData`, `putImageData`, `createImageBitmap`, `new Image` und `toDataURL` verboten (nur `44-sprites.js`). `art-src/*.mjs` sind von der statischen Prüfung ausgenommen. Sie dürfen nicht aus Spiel-Code importiert werden (Test: kein `art-src` in `*.js`).

### 9.3 Leistung (02 §8, ergänzt)

| Messgröße | Budget |
|---|---|
| `drawImage` je Frame (angezeigter Ort, alle Packs) | ≤ 700 |
| fillRect je Frame | ≤ 1.500 (Ziel nach H2: ≤ 600, nur Himmel, Nacht, Effekte) |
| Simulation + Zeichnen je Frame (Headless-Chrome, Entwicklungs-PC) | ≤ 4 ms / p95 ≤ 8 ms wie bisher |
| Umfärben einer Figur / eines Ortsbilds | ≤ 2 ms / ≤ 15 ms |
| Ladezeit bis erster Frame (Smoke, Entwicklungs-PC, Faktor 4 CPU-Drosselung) | ≤ 2,0 s |
| Dekodierter Bildspeicher (`PS.Sprites.stats().bytes`) | ≤ 96 MB, Phase 1 ≤ 40 MB |

### 9.4 Smoke (`tools/smoke/smoke.py`)

Bleibt wie 02 §8. Neu sind:
- `eval "JSON.stringify(PS.Sprites.stats())"`: `missing` leer, Speicher im Budget.
- Bildschirmfotos je Ort Tag und Nacht in 2 Viewports. `PS.Debug.katalog()` zeigt Typen **2×** (Sprite-Auflösung) und markiert Typen ohne `sprite` mit einem grauen Eck-Dreieck (Fortschritt der Umstellung sichtbar).
- Immer `?stumm`. Sitzung danach schließen.

---

## 10. Arbeitsplan

### H0 – Werkzeugkiste (läuft, Zweig `hd/basis`)

`tools/pixel/lib.mjs`, `refine.mjs`, `sheet.mjs` nach §3.1/§3.3. Abnahme: `node tools/pixel/selbsttest.mjs` erzeugt ein Beispielblatt, `rampFrom` deckt die Tabelle §3.3 ab, Schlüsselrampen sind eindeutig. Wird zuerst gemergt (Tag `hd-basis`). H1 und H2 zweigen davon ab.

### H1 – Kern (4 parallele Pakete, Arbeitskopien `.claude/worktrees/hd-<x>`, getrennte Dateien)

| Paket | Zweig | Besitzt (nur diese Dateien ändern oder anlegen) | Liefert |
|---|---|---|---|
| **H1-A Bau** | `hd/bau` | `tools/build.py`, `tools/art.py`, `tools/aseprite.py`, `tools/png.py`, `tools/test_art.py`, `tools/pixel/pruefe.mjs`, `tools/pixel/kontakt.mjs`, `art-sync.cmd`, `test/core/art-bau.test.js`, `test/fixtures/art/` (Mini-Blätter, eine kleine `.aseprite` mit 2 Ebenen, Gruppe, Tag, Slice, 9-Slice, verknüpftem Cel), `.gitignore` | §4 komplett, Budgets, Webfassung + SW, `PS.ArtData`-Ausgabeformat (Vertrag mit H1-B: §4.1 Punkt 6) |
| **H1-B Laufzeit** | `hd/laufzeit` | `src/core/44-sprites.js` (neu), `src/core/40-art.js`, `src/core/42-render.js`, `src/core/02-packs.js` (nur Validierung §5.4), `src/boot/main.js`, `src/shell.html`, `src/core/26-partikel.js`, `src/core/43-himmel.js`, `test/core/sprites.test.js`, `test/core/render.test.js` | §5 komplett: 2×-Fläche, Ladebild, Laden in Phasen, `draw/flip/nine/recolor/ramp/anim`, Objekt-Pfad, Ortsbild-Pfad, Halbpixel-Primitive, Partikel-Frames, Himmel-Sprites |
| **H1-C Figuren** | `hd/figuren` | `src/core/41-figuren.js`, `src/core/23-tiere.js` (nur `species.sprite`-Pfad), `src/core-art/art-src/figuren.mjs`, `src/core-art/art/figuren.*`, `test/core/figuren.test.js` | §6: Teil-Frames aller Klassen, Kern-Frisuren, Kern-Gesichter, 8 Kern-Rumpfstile, Arme, Beine, Bart, Schatten; Zusammensetzen aus `F`; Umfärbe-Sätze je Figur |
| **H1-D Prüfstand + Kern-Grafik** | `hd/pruefstand` | `test/helpers/harness.js`, `src/core/70-debug.js`, `test/core/packs.contract.test.js`, `src/core/62-ui-zeichnen.js`, `src/core-art/art-src/{ui,himmel,symbole,partikel}.mjs`, `src/core-art/art/{ui,himmel,symbole,partikel}.*`, `tools/smoke/smoke.py` | §8, §9: Schein-Bilder, `drawImage`-Protokoll, Vertragspunkte 11–14, Katalog 2×, Smoke-Erweiterung, UI- und Symbol-Sprites |

Nähte zwischen den Paketen (vorab festgelegt, damit niemand fremde Dateien braucht):
- `PS.ArtData.add/fromAseprite` und die Frame-Tupel (§4.1) gehören H1-B. H1-A schreibt genau dieses Format. H1-D ruft `fromAseprite` im Harness auf.
- `PS.Sprites.draw` setzt H1-B um. H1-C und H1-D rufen nur die API aus §5.1 auf. Bis H1-B gemergt ist, nutzen sie einen 30-Zeilen-Stub `test/helpers/sprites-stub.js` (H1-D), den H1-B am Ende löscht.
- `62-ui-zeichnen.js` (H1-D) und `43-himmel.js` (H1-B) zeichnen nur über `A.spr`/`PS.Sprites.nine`.
- Grundhaus und Katze sind **keine** H1-Arbeit. Sie gehören zu H2 (Pack-Agenten `grundhaus`, `katze`) und laufen als Erste, als Vorbild.

Merge-Reihenfolge H1-Ende (Integrator): H0 → A → B → D → C. Nach jedem Merge `npm test`. Danach neue Golden-Hashes (§9.1) und Tag `hd-kern`.

Pflichtbefehle je H1-Paket:
```
npm test
python tools/test_art.py                       (H1-A)
python tools/build.py --budget
python tools/check_ownership.py --branch hd/<x>
python tools/smoke/smoke.py --only grundhaus --seconds 120      (ab B; immer ?stumm)
```

### H2 – Packs (54 Agenten; Grafik startet sofort, Einbau nach `hd-kern`)

**Teil 1 (sofort, nur Grafik, ohne Laufzeit):** je Pack `art-src/*.mjs` + `art/*.png/.json`.

Checkliste je Pack-Agent:
1. **Bestand aufnehmen**: alle Typen (`w×h`, Zustände aus `draw`: welche `s.*`-Felder, `o.variant`, `night`, `S.time`-Animationen), Orte (`backdrop` statisch vs. `backdropDyn`), Posen mit `draw/overlay`, `charLayers`, `items`, `icons`, `particles`, `species`, `looks`, `faces`. Ergebnis als Kopfkommentar im Generator (Liste Frame-Name → Herkunft).
2. **Generator** `art-src/<blatt>.mjs`: zeichnet jeden Frame mit `tools/pixel` im Stil §3.2, nur Palette §3.3, Figurenteile mit Schlüsselrampen. Erste Fassung = HD-Nachbau des heutigen Bildes (gleiche Silhouette, gleiche Farbe in Rampenmitte, gleiche Proportionen), nicht neu erfinden.
3. `node art-src/<blatt>.mjs` → `art/`. `node tools/pixel/pruefe.mjs src/packs/NN-id` grün.
4. `node tools/pixel/kontakt.mjs src/packs/NN-id`: Kontaktbogen **selbst ansehen** (Read auf das PNG), mit dem heutigen Bild vergleichen (`PS.Debug.katalog`-Foto aus `tools/smoke/out`, falls vorhanden). Lesbar auf Creme und Nachtblau.
5. Budget: `python tools/art.py --budget --only <id>` (sobald H1-A da ist; vorher: PNG-Größe ≤ Grenze §4.3).
6. Commit auf `hd/pack-<id>`, nur Dateien unter `src/packs/NN-id/art*/`.

**Teil 2 (nach `hd-kern`, derselbe Agent oder ein zweiter Durchgang):** Einbau.
1. Je Typ `sprite` (String oder Funktion nach §5.4), Code-Reste nach `overlay`. `draw` bleibt bis H3 stehen (Rückfall), wird in H3 gelöscht.
2. Orte: `backdropSprite`. `backdrop` bleibt bis H3. `backdropDyn` auf `A.spr`/`R2` umstellen, soweit sinnvoll.
3. Posen, charLayers, items, faces, looks, species, particles, icons nach §5.7/§6.4.
4. `glow`-Bilder als `glowSprite`, wo es ein fester Schein ist.
5. Pack-Test ergänzen: `g.draw('<typ>').missing` leer für jeden Typ. Vorhandene Tests mit fillRect-Zahlen anpassen (drawImage-Zahl statt fillRect).

Gate je Pack (Teil 2):
```
node tools/pixel/pruefe.mjs src/packs/NN-id
npm test                                      (Vertrag 11–14 grün für das Pack)
python tools/build.py --budget --only <id>
python tools/smoke/smoke.py --only <id> --seconds 300      (?stumm; Fotos ansehen)
python tools/check_ownership.py --branch hd/pack-<id>
```
Besitz: Ein Pack-Agent ändert nur `src/packs/NN-id*` und `test/packs/<id>.test.js`. Was im Kern fehlt, geht als Kern-Wunsch nach `plan/core-requests/hd-<id>.md`.

Reihenfolge Teil 2: `grundhaus`, `katze` zuerst (Vorbild, prüft die Pipeline), dann Orts-Packs (größte Bilder, Budget-Risiko), dann der Rest in Runden zu höchstens 16.

### H3 – Integration und sichtbare, stumme QA

1. Merge aller `hd/pack-*` in Nummernreihenfolge, nach jedem 8. Merge `npm test` + `build.py --budget`.
2. Abstimmung (`99-abstimmung`): Farbangleich über den Katalog (alle Typen nebeneinander, 2×). Ausreißer zurück an den Pack-Agenten.
3. **Aufräumen**: Alle `draw`-Funktionen, für die `sprite` vollständig ist (Vertrag 11 ohne Rückfall), werden gelöscht. Ziel: fillRect je Frame ≤ 600, JS-Größe sinkt.
4. QA sichtbar (`--headed`, **immer `?stumm`**, Browser danach schließen): alle Orte Tag/Nacht/Jahreszeiten, Figurenmacher (jede Frisur × Hautton × Stufe), Verkleiden, Tragen, Baden, Schlafen, Reise zu jedem Ort (kein Aufblitzen ungeladener Ortsbilder), Ladebild, `#fps` am echten Tablet (Eltern) mit Messung erster Frame und Speicher.
5. Eltern-Probe Aseprite: eine `.aseprite` (z. B. Kühlschrank) öffnen, ändern, speichern, `art-sync.cmd`, bauen, im Spiel sehen. Der Ablauf kommt als kurze Anleitung in `README.md`.
6. Tag `hd-1.0`, Bau für die Tablets.

---

## 11. Risiken

| Risiko | Folge | Gegenmaßnahme |
|---|---|---|
| HTML zu groß / Laden zu langsam | Tablet startet zäh, Speicher knapp | indizierte PNGs, Trimmen, Alias-Frames, Ortsbilder lazy (Phase 2, LRU 4), Budgets §4.3 im Gate, Ladebild; Notfall: Ortsbilder als Kacheln mit Wiederholung statt Vollbild |
| Unter `file://` verunreinigte Zeichenfläche | `getImageData` wirft, kein Umfärben | ausschließlich `data:`-URIs in Einzeldatei und Entwicklungsfassung; Webfassung gleiche Herkunft |
| Uneinheitlicher Stil über 54 Agenten | Flickenteppich | eine Palette + Rampen, `pruefe.mjs` meldet fremde Farben, Kontaktbogen-Pflicht, Grundhaus als Vorbild zuerst, Abstimmungsrunde H3 |
| Figuren-Kombinatorik explodiert | fehlende Frames, riesiger Atlas | Teil-Frames statt Ganzkörper; Klassen statt Stufen; Spiegeln statt `.l`-Frames; Vertrag 12 findet Lücken |
| Umfärben trifft falsche Pixel | Möbel bekommen Hemdfarbe | Schlüsselrampen nur in Figuren-/Tier-/Ortsgruppen, Prüfschritt verbietet sie anderswo, Marker grell |
| Golden-Hashes brechen ständig | Tests rot ohne Grund | Golden einmal in H1-Ende neu, danach ändern nur H3-Merges (mit `--grund`); Pack-Tests prüfen Namen statt Hashes |
| `.aseprite` und PNG+JSON laufen auseinander | Node-Test sieht anderes als das Spiel | `meta.quelle`-Hash, `art.py --pruefen` im Gate, `art-sync.cmd` für die Eltern |
| Aseprite-Funktionen, die der Leser nicht kann (Tilemaps, Mischmodi) | Baufehler bei den Eltern | klare Fehlermeldung mit Ebenenname; Mischmodi als „normal“ mit Warnung; README-Hinweis „nur normale Ebenen“ |
| Mischbetrieb sieht uneinheitlich aus (2×2-Blöcke neben HD) | Übergangszeit wirkt unfertig | Reihenfolge Orte zuerst; Tablet-Bau erst nach H3; Katalog markiert Fehlendes |
| Halbpixel-Bewegung flimmert | unruhiges Bild | nur Effekte und Sprites auf 0,5 runden; Figuren-Teile zueinander ganzzahlig (gemeinsamer Fußpunkt einmal gerundet) |
| Leistung `drawImage` auf alten Tablets | Ruckeln | ein Atlas je Pack (wenige Texturwechsel), keine Transformation je Sprite, gespiegelte Seiten vorab, Budget 700, Sparmodus bleibt |
| Speicher durch Umfärbe-Varianten | Absturz auf 2-GB-Tablets | LRU 160 Varianten / 24 MB, Sätze nur für vorhandene Figuren |
| Parallele H1-Pakete passen nicht zusammen | H1-Ende dauert | Nähte §10 vorab festgelegt, Stub für `PS.Sprites`, feste Merge-Reihenfolge, Formatvertrag `ArtData` |
