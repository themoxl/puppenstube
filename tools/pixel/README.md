# tools/pixel – HD-Pixelgrafik per Code

Puppenstube zieht von fest verdrahteten `fillRect`-Zeichnungen auf **HD-Sprites** um: PNG plus
Aseprite-JSON, Pixel für Pixel per Code gezeichnet (Stil wie CatchEmCold). Dieses Werkzeug hat keine
Abhängigkeiten, es braucht nur Node.

- `lib.mjs`: Palette `PAL`, Farbrampen `RAMPS`, Spielfarben `C`, Klasse `Sprite` (Formen, Schattierung,
  farbige Umrisse, Dithering, Glanz), PNG lesen und schreiben, Prüfbogen.
- `sheet.mjs`: `SheetBuilder` packt Sprites in ein Sheet und schreibt `<sheet>.png` und `<sheet>.json`
  (Aseprite „hash“). `readSheet` liest es zurück.
- Beispiel: `test/fixtures/art/beispiel/art-src/beispiel.mjs` (Ausgabe in `test/fixtures/art/beispiel/art/`, kein Pack-Blatt) (Sofa 36×17 und ein Funkel-Partikel).

## Feste Regeln

| Regel | Wert |
|---|---|
| Größe | genau **2× logisch**: Typ `w×h` → Sprite `2w × 2h` HD-px (`hd(w, h)`) |
| Anker | **unten links**. Unterkante des Sprites = Bodenlinie. Abweichungen als `pivot` |
| Ablage | `src/packs/NN-id/art/<sheet>.png` + `<sheet>.json` |
| Generator | `src/packs/NN-id/art-src/*.mjs`, schreibt nach `../art/` (`artDir(import.meta.url)`) |
| Frame-Namen | `<typeId>`, `<typeId>.<state>`, `<typeId>.<state>.<n>` (n ab 0), Kulissen `ort.<locId>`, Symbole `icon.<name>`, Partikel `p.<name>` (Animation `p.<name>.<n>`) |
| Animation | Frames eines Tags direkt nacheinander `add()`en, `{ tag: '<typeId>.<state>' }`, `duration` in ms |
| Sheet-Name | klein, `a-z 0-9 _ -`, z. B. `moebel`, `figuren`, `orte` |

Das JSON ist Aseprite-„hash“: `frames{name:{frame,rotated:false,trimmed:false,spriteSourceSize,sourceSize,duration}}`,
`meta{app,version,image,format:"RGBA8888",size,scale:"1",frameTags[{name,from,to,direction}],slices[{name,color,keys[{frame,bounds,pivot}]}]}`.
Ein Slice gibt es nur für Frames mit eigenem `pivot` (Name = Frame-Name). Ohne Slice gilt unten links `{x:0, y:h}`.

## Starten

```sh
node src/packs/NN-id/art-src/<datei>.mjs              # schreibt art/<sheet>.png + .json
node src/packs/NN-id/art-src/<datei>.mjs --vorschau   # zusätzlich Prüfbogen in %TEMP%/puppenstube-pixel/
```

Den Prüfbogen mit dem Read-Werkzeug ansehen. Er zeigt jedes Sprite 4× vergrößert auf Tapete mit Holzboden,
daneben die Nachtfassung (38 % `#141838`). Erst wenn beides gut aussieht, ist das Sprite fertig. Der
Prüfbogen gehört nie nach `art/`.

## Ein Generator

```js
// src/packs/12-kochen/art-src/moebel.mjs
import { Sprite, RAMPS, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const POT = RAMPS.steel;                       // [Umriss, Schatten, Grund, Licht, Glanz]

function topf(dampf) {
  const s = hd(10, 8);                         // Typ 10×8 -> 20×16 HD-px
  s.part((p) => {                              // jedes Teil auf eigener Ebene, farbig umrandet
    p.rrect(2, 5, 16, 10, POT[2], 2);          // Körper
    p.shadeShape(POT[2], POT);                 // Licht oben links, Schatten unten rechts
    p.rect(4, 6, 6, 1, POT[4]);                // Glanzkante
  }, POT);                                     // Umriss = POT[0]
  s.part((p) => p.rect(0, 7, 2, 2, 'walnut2').rect(18, 7, 2, 2, 'walnut2'), RAMPS.walnut); // Griffe
  if (dampf) s.ditherEllipse(10, 2, 4, 2, 'cream3');                                      // sparsam!
  return s;
}

const sheet = new SheetBuilder('moebel');
sheet.add('kochtopf', topf(false), { logical: [10, 8] });
sheet.add('kochtopf.an.0', topf(true), { tag: 'kochtopf.an', duration: 150 });
sheet.add('kochtopf.an.1', topf(true).flipX(), { tag: 'kochtopf.an', duration: 150 });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
```

Vorgehen: erst die Silhouette in Grundtönen (`rect`, `rrect`, `ellipse`, `poly`), dann Volumen
(`shadeShape`, `shadeEllipse`, `bevel`, `box`), dann Details (Nähte, Muster, Glanz), zuletzt der Umriss.
Teile, die sich überdecken (Kissen vor Lehne, Arm vor Rumpf), kommen als eigenes `part()` in der
Reihenfolge hinten → vorn. `part(fn, ramp, { shadow: [1, 1] })` wirft einen weichen Schatten auf das
schon Gezeichnete.

## Farben

- Jede Rampe hat **5 Töne, dunkel → hell**: `[0]` Umriss, `[1]` Schatten (kühler), `[2]` Grundton,
  `[3]` Licht (wärmer), `[4]` Glanz. Wo es eine Spielfarbe gibt, ist `[2]` genau diese (`RAMPS.red[2] === C.red`).
- Namen: jeder Ton ist auch als `<rampe><i>` in `PAL` (`'coral3'`, `'skinDark1'`, `'hairBlond2'`),
  dazu alle Spielfarben aus `C` (`'ink'`, `'white'`, `'wood'`, `'glass'` …) und `mouth`, `eye`, `eyeHi`,
  `cheek`, `cheekDeep`, `shade`. Statt Namen gehen auch `'#rrggbb'`.
- Rampen: Holz `wood`, `birch` (hell), `walnut` (dunkel) · Haut `skinPale`, `skin`, `skinTan`, `skinBrown`,
  `skinDeep`, `skinDark` (Reihenfolge wie im Familien-Editor) · Haare `hairBlond`, `hairPlatin`, `hairBrown`,
  `hairBlack`, `hairRed`, `hairGrey`, `hairWhite` · Stoffe `red`, `coral`, `orange`, `yellow`, `green`,
  `teal`, `blue`, `lilac`, `lavender`, `pink`, `cream` · Material `porcelain`, `steel`, `charcoal`, `gold`,
  `glass`, `water` · Natur/Bau `grass`, `leaf`, `soil`, `sand`, `stone`, `brick`, `roof` · `sky`, `lamp`,
  `fire`, `night`.
- Eigene Farbe? `makeRamp('#e8a0c8')` baut eine passende 5-Ton-Rampe (Schatten violett, Licht creme).
  `rampOf(farbe)` findet die Rampe zu einer Farbe, `mix(a, b, t)` mischt.

## Stilregeln

1. **Licht von oben links.** Lichtkante oben, Glanzpunkt oben links, Schatten unten und rechts, Fugen und Füße dunkel.
2. **Farbige Umrisse**, nie Schwarz: der dunkelste Ton der Rampe des Teils (`outline()` = `'auto'`,
   `part(fn, RAMPS.x)`). Dünnes bis 2 HD-px (Stangen, Seile), Natur, Licht, Wasser, Rauch und ferne
   Kulisse bleiben ohne Umriss.
3. **Kein reines Schwarz.** Reines `#ffffff` nur für Glanzpunkte, Porzellan und Schaum.
4. **Augen mit Glanz** (`s.eye(x, y)`: 2×3 Pupille, 1 px Weiß oben links). Gesichter immer freundlich:
   rosa Wangen (`cheek`, auf dunkler Haut `cheekDeep`), kleiner Mund.
5. **Dithering sparsam**: nur für Übergänge (Polster unten, Himmel, Dampf, Nebel), nie als Fläche.
6. **Kein Text**, keine Ziffern, keine Buchstaben, keine Marken im Bild.
7. Kulisse (`ort.*`) hell und flau, Spielbares kräftiger und mit Umriss. Möbel, Figuren, Tiere und
   Fahrzeuge sind **deckend** (Alpha nur für Rauch, Licht, Partikel).
8. Kontrolle im Prüfbogen: kräftiger als die Tapete? Nachts noch erkennbar? Steht es sauber auf dem Boden?

## API in Kürze

`lib.mjs`: `C`, `PAL`, `RAMPS`, `NIGHT`, `NIGHT_ALPHA`, `resolve(c)`, `mix(a,b,t)`, `lum(c)`,
`makeRamp(base)`, `rampOf(c)`, `darkOf(c)`, `hd(w,h)`, `writePNG(file,w,h,px)`, `readPNG(file)`,
`contactSheet(file, items, opts)` und `Sprite` mit `set/get/rect/rrect/box/ellipse/circle/line/thickLine/poly/fill/
outline/bevel/rimShade/shadeEllipse/shadeShape/dither/ditherEllipse/pattern/glow/sparkle/eye/replace/blit/part/ascii/
flipX/shift/crop/bounds/colours/night/scaled/refined/toPNG`, `Sprite.fromPNG(file)`.

`sheet.mjs`: `new SheetBuilder(name)`, `.add(name, sprite, {tag, pivot, duration, logical})`, `.pack()`,
`.build()`, `.write(dir)`, `.preview(file?, {scale, cols, night})`, `artDir(import.meta.url)`, `readSheet(path)`.
Genaue Signaturen stehen als Kommentar über jeder Funktion.
