# hd-kern: Integration H0 + H1 (plan/04 §10)

Stand 19.12.2026, Zweig `hd/kern` ab `spielbar-3`, Tag `hd-kern`. Pack-Agenten bauen ihren Einbau (H2 Teil 2) darauf.

## Gemergt (`--no-ff`, ohne Konflikte)

`hd/basis` (H0) → `hd/bau` (H1-A) → `hd/laufzeit` (H1-B) → `hd/pruefstand` (H1-D) → `hd/figuren` (H1-C).

## Nähte und offene Punkte der Pakete, erledigt

- **Frame-Namen mit `:`**: `tools/pixel/sheet.mjs` NAME_RE erlaubt jetzt `:` und `+` wie `pruefe.mjs` und `art.py`
  (`sh.add('kochen:topf', …)` geht).
- **`KEY` und `rampFrom` in `tools/pixel/lib.mjs`**: `import { KEY, rampFrom, SHADE, LIGHT } from '…/tools/pixel/lib.mjs'`.
  - `KEY` enthält genau die Werte, die die Laufzeit umfärbt: skin, hair, cloth1, cloth2, cheek, eye, mouth (= `PS.Art.FIG_KEY`),
    fur, fur2 (= `PS.Pets.FUR_KEY`) sowie gras, laub, boden, dach, himmel (= `PS.Sprites.ramp(PS.C.…)` für die Themenflächen der Ortsbilder).
  - `figuren.mjs` reicht `KEY` aus lib.mjs nur noch durch. `figuren.png` ist dabei unverändert geblieben.
  - `rampFrom(base)` rechnet nach §3.1 (0,45 / 0,22 zu `#5a3f78`, 0,30 / 0,62 zu `#fff4e0`) und gibt es auch als `PS.Sprites.rampFrom`.
  - **Wichtig für Pack-Agenten:** Einige Packs haben ihre Schlüsselrampen lokal mit `rampFrom` gebaut statt mit `makeRamp`/`RAMPS`.
    Die Laufzeit färbt deshalb **beide** Fassungen um: `figMap` in 41-figuren.js, `petPal` in 23-tiere.js und `themePal` in 42-render.js.
    Neue Blätter sollen trotzdem `KEY` aus lib.mjs importieren.
- **Besitzprüfung**:
  - `tools/check_ownership.py` kennt jetzt `hd/basis|bau|laufzeit|figuren|pruefstand|kern`, `hd/pack-|einbau-|obj-|ort-<id>`
    (auch mit Suffix, z. B. `hd/obj-grundhaus-moebel`) und `--branch`.
  - Neue Spur **H „HD-Grafik“**: `44-sprites.js`, `src/core-art/**`, `tools/art.py`, `aseprite.py`, `png.py`, `test_art.py`,
    `tools/pixel/*`, `test/fixtures/art/**`, `art-sync.cmd`, Tests `sprites`/`art-bau`.
  - `src/packs/NN-id/art/` und `art-src/` gehören dem Pack, auch bei 00-grundhaus.
  - `besitz.test.js` hat dafür einen eigenen Test.
- **`PS.ArtData.fromAseprite`** löst Slices jetzt genau wie `art.py` auf: Ein Slice mit Frame- oder Tag-Namen gilt gezielt und geht vor,
  ein Pivot an `item.*` ist zugleich der Griff. Der Vergleichstest in `art-bau.test.js` läuft und ist grün.
- **Zähl-Kontext**: `PS.Sprites.draw/part/nine` melden vor jedem `drawImage` den Namen über `g.spriteNote`, bei einer 9-Teilung als `name#0…8`.
  Der doppelte Zähler `other.drawImage` ist weg; Tests nutzen `counts.drawImage`.
- **Stub gelöscht**: `test/helpers/sprites-stub.js` und die Option `sprites: 'stub'` gibt es nicht mehr. Der Ersatz in
  `figuren.test.js` (`withSprites`) bleibt als Test-Double.
- **Tests, je Fall entschieden**:
  - Golden-Szenen und UI-Hashes sind für das 2×-Raster mit Sprites neu geschrieben (`--grund "HD: 2×-Raster, Sprites (hd-kern)"`).
  - Himmel: Die Sonne wird als `sky.sonne` geprüft, die 28 Bänder vom ersten bis zum letzten.
  - Partikel zählen Zeichenaufrufe (fillRect + drawImage).
  - Ortsleiste und Bildtafel: fillRect + drawImage.
  - Vertrag 6 Posen: „nichts gezeichnet“ zählt auch drawImage, dazu das Budget ≤ 24 drawImage je Figur.
  - Mit `art: false`, also bewusst auf dem alten Rückfall-Zeichenweg, laufen:
    - die alten Figuren-Tests aus spielbar-3 (Rechteck-Weg, bleibt Rückfall im Mischbetrieb),
    - Hintergrund-Cache und Budgets in render.test.js,
    - die Einzeltests von sprites.test.js mit eigenen Blättern.
  - `art-bau`: Verboten ist ein Import von `art-src` (require/import/fetch), eine Erwähnung im Kommentar nicht.
- **Kern-Quelltextbudget** befristet von 600 auf **640 KB** erhöht (tools/build.py). Derzeit 616,7 KB, weil alter und neuer
  Zeichenweg nebeneinander stehen. Nach dem Aufräumen in H3 wieder 600 KB.

## Geprüft

- `npm test`: 1500 Tests, 1497 grün, 2 übersprungen. Rot war nur Vertragspunkt 12: Er zeichnete Posen ohne ihr Gerät,
  `jahrmarkt:reiten` liest aber dessen Zustand. Der Test gibt das Objekt jetzt mit wie Punkt 6; einzeln geprüft ist er grün.
- Der Tempo-Test 9 war in diesem Lauf grün, in einem Einzellauf unter Last rot.
- `python tools/test_art.py` 31/31.
- `python tools/build.py --budget`: ok, dist 3026 KB, Kern-Grafik 9,9 KB.
- `python tools/check_ownership.py --branch hd/kern`: 0 Verstöße.
- `python tools/smoke/smoke.py --all --viewports 1280x800 --seconds 300`, headless, `?stumm`, eigene Sitzung:
  - Lauf ok, 0 fehlende Frames, 37 drawImage im Bild, 0,4 MB Bildspeicher.
  - Fotos zuhause Tag/Nacht angesehen: Figuren aus HD-Teilen mit freundlichen Gesichtern, nichts fehlt, Ebenen richtig;
    Knöpfe, HUD, Himmel und Partikel kommen aus der Kern-Grafik.
  - Bei zuhause stehen Sonne und Wolken morgens hinter dem Dach, wie schon vor HD.

## Offen

- **Smoke-Bench**: Der relative Vergleich mit der alten 1×-Baseline schlägt fehl (Mittel 1,79 ms gegen Grenze 1,26 ms, p95 3,2 gegen 2,4 ms).
  Gemessen wurde bei Volllast durch 56 parallele Agenten auf dem 2×-Raster. Die Planvorgabe (≤ 4 ms, p95 ≤ 8 ms) ist eingehalten.
  Auf einem ruhigen Rechner messen und dann die Baseline mit `--write-baseline` neu schreiben (H3).
- **Vertrag 9 „Tempo“** (60 min mit allen Packs) ist nur unter Rechnerlast rot; er misst `PS.Sim.update`, das H1 nicht ändert.
- **Papas Bart** (fig.bart.*) wirkt bei dunklem Haar sehr wuchtig. Bei der Abstimmung in H3 ansehen.
- **Kern-Grafik-Id**: `art.py` nennt die Kern-Grafik `core`, der Harness `kern`. Für die Laufzeit gelten beide als „immer aktiv“.
  Bei Gelegenheit vereinheitlichen.
- Aus den Paketberichten, nicht Teil von H1:
  - Tapeten-Kacheln im Hintergrund-Cache (§7), Türflügel `ort.zuhause.tuer.*`, Nacht-Varianten `ort.<id>.nacht`, Leuchtbild `sky.dither`.
  - Weitere Kern-Frisuren (bob, zopf, locken, dutt, kranz, tuch), Kapuze/Mütze für Regen und Winter, eigene Sitz-Rümpfe.
  - Umfärbe-Sätze beim Start vorwärmen (§5.6).
  - Vertragspunkt 12 je Frisur/Zubehör/Outfit über alle Klassen ausbauen.
- **Plan klarstellen**:
  - §2.3 Partikel „≤ 8×8“ ist als logisch gemeint (16×16 Sprite-px).
  - §3.1 `PS.Sprites.ramp` ist `makeRamp`; `rampFrom` gibt es zusätzlich. Für Schlüssel gilt `KEY`.
