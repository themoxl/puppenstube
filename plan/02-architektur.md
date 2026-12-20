# Puppenstube – Architektur für Erweiterungs-Packs

Stand 18.12.2026, 2. Fassung. Gilt für: den Kern-Agenten (Umbau, Welle 0), die Pack-Agenten (Wellen 1a ff.), den Integrator und den QA-Agenten.
Die inhaltliche Pack-Liste steht in `plan/01-inhalte.md` (36 Packs). Wie es aussieht und klingt, steht in `plan/03-stil-und-kinder.md`. Hier steht nur, was die Architektur dafür braucht. Die Abschnittsnummern bleiben stabil, weil 00, 01 und 03 auf sie verweisen. Bei Widersprüchen gilt die Rangfolge aus `plan/00-gesamtplan.md`: 00 > Elternentscheidungen > 02 > 01 > 03.

> **Änderungen der 2. Fassung** (Abgleich mit 01 und mit den Elternentscheidungen vom 18.12.). Geänderte Abschnitte tragen im Titel „· *geändert (2. Fassung)*“, neue „· *neu (2. Fassung)*“.
> - **Welle 0 neu gegliedert** (§5): ein kleines Fundament R0–R3 nacheinander, danach 5 parallele Spuren A–E mit getrennten Dateien, zum Schluss R-Ende (Merge A → E → D → C → B, Tag `core-v2`). Die Kern-Wünsche KW1–KW5 und KW7–KW11 aus 01 §2.2 sind auf die Spuren verteilt. KW6 folgt in der Kernpflege vor der Runde 2+3. Für 01 §4 gilt: „Kern R0–R14“ heißt jetzt „Fundament, Spuren, R-Ende“.
> - Neu sind die Dienste `PS.Wallet`, `PS.Feelings` und `PS.Skills` mit neutralen Standardwerten (§4.22). Dazu kommen Zustände für Figuren (§4.21), Hand-Dinge und Zusammenbringen (§4.20), Zeittempo und Wochentage (§4.13) sowie Grenzen für 16 Orte und 24 Figuren (§4.19).
> - Bildschirm-Aufteilung und Knopf-Budget folgen 01 §2.3 bzw. E7 (§4.16). Die Bildtafel wird nur angetippt (03 §5.5).
> - Wellen und Nummern folgen 01 §3 und §4 (§7). 1a und 1b laufen gleichzeitig. **Wellen 2 und 3 sind eine gemeinsame Runde** (22 Packs, höchstens 16 gleichzeitig); Welle-3-Packs setzen nur Runde-1-Packs voraus. Neu ist der Ablauf mit dem Workflow-Werkzeug samt Pflichtbefehlen (§7.1).
> - Elternentscheidungen: Älterwerden ist standardmäßig aus, Jahreszeiten wechseln alle 8 Spieltage, Arbeit und Kita gibt es an 5 von 7 Tagen. Ein milder Zustand „schniefig“ und ein kleines löschbares Lagerfeuer sind erlaubt (§2, §4.13, §4.21, §11).

## 0. Kurzfassung · *geändert (2. Fassung)*

- Der Kern kennt **keine einzelnen Möbel, Posen, Orte oder Tierarten** mehr. Alles Inhaltliche hängt an `PS.Packs.register({...})`. Auch das heutige Haus wird ein Pack (`00-grundhaus`), die Katze ebenfalls (`01-katze`).
- **Systeme sind Packs**: Uhr, Geld, Gefühle, Miteinander, Charakter, Fahrzeuge und Berufe veröffentlichen ihre Funktionen über `PS.Packs.api(id)`. Der Kern stellt nur Haken bereit: Dienste mit neutralen Standardwerten, Ereignisse, Filter und Datenfelder. Jedes Pack funktioniert auch ohne die Systeme.
- Ein Pack ist **eine Datei** `src/packs/NN-<id>.js` (große Packs: Ordner `src/packs/NN-<id>/`) plus `test/packs/<id>.test.js`. Build und Tests finden Packs selbst. Kein Pack-Agent ändert eine gemeinsame Datei. Merges sind dadurch rein additiv.
- Packs reden nur über Registry, Ereignisse (`PS.on/emit`), Filter (`PS.filter`) und veröffentlichte Pack-APIs (`PS.Packs.api(id)`) miteinander.
- Der ganze Spielzustand liegt JSON-rein in `S`. Pack-Daten liegen in `S.ext[id]`, `c.ext[id]`, `o.ext[id]` oder in `o.state` mit `persist`. Der Spielstand v2 bewahrt Daten unbekannter Packs auf und verwirft nichts.
- Der Umbau besteht aus drei Teilen:
  - ein kleines **Fundament** R0–R3, nacheinander: Prüfstand, Schnitt der Dateien entlang der Spuren, Registry, Stubs für alle Einstiegspunkte
  - **5 parallele Spuren** A–E mit getrennten Dateien (Inhalt/Simulation, Spielstand, Darstellung/Bedienung, Orte/Reisen, Zeit/Leben/Tiere)
  - **R-Ende**: Merge, Vertragstests, Vorlage, Tag `core-v2`

  Das sind rund 6.500 Zeilen. Der kritische Pfad ist etwa 11 Sitzungen lang. Reine Verschiebe-Schritte müssen **Zustands-Hash und Zeichen-Hash unverändert** lassen.
- Qualitäts-Tore: Node-Tests mit Invarianten und Fuzzing, automatische Vertragstests für jedes Pack, ein Smoke-Test im Browser mit `agent-browser`, sowie Budgets für Zeichenaufrufe, Partikel, Simulationszeit und Dateigröße.

## 1. Befund: wo heute alles zusammenklebt · *geändert (2. Fassung)*

Der Code ändert sich bis R0 noch (Fehlerbehebungen auf `master`). Deshalb nennt die Tabelle Bezeichner statt Zeilennummern.

| Stelle | Ort | Problem für Packs |
|---|---|---|
| Möbelkatalog `T` | `world.js` `const T` | ein Objekt-Literal; jedes neue Möbel ist eine Änderung dieser Datei |
| Startaufstellung | `world.js` `W.defaultObjects` | feste Liste, das Haus ist voll (rechter Garten 376–504 lückenlos belegt) |
| Zeichnen `DRAW` | `art.js` `const DRAW` | Tabelle in einer Datei |
| Zeichenebenen `LAYER` | `ui.js` `const LAYER` | Tabelle in der UI-Datei |
| Antipp-Reaktionen | `sim.js` `Cmd.tapObj` | `switch (t.tap)` mit `o.type === …`-Sonderfällen |
| Benutzen-Effekte | `sim.js` `updateChar`, `case 'use'` | `switch` über Posen |
| Sonderregeln | `sim.js` `beginUse`, `finishUse`, `case 'use'` | Radio, Kühlschrank, Herd/Wanne aus, Sofa+TV-Bonus |
| Autonomie `decide` | `sim.js` `decide` | feste Wahrscheinlichkeiten, Katze fest verdrahtet |
| Bedürfnisse | `sim.js` `NEEDS`/`DECAY`/`mood`, `save.js` `serialize` | vier feste Namen, Stimmung rechnet fest durch 4 |
| Figurenarten | `c.kind === 'kid'` in `art.js`, `ui.js` `charBox`, `sim.js` | nur zwei Größen, verstreut |
| Figur zeichnen | `art.js` `drawChar` | Posen-Sonderfälle im Code (Apfel, Pinsel, Buch, Wanne) |
| Katze | `S.cat` in sim, ui, art, save, main | genau ein Tier |
| Geometrie `PS.W` | `world.js` | ein Haus, zwei Ebenen, eine Treppe, global |
| Rendern | `main.js` `render` | feste Reihenfolge, keine Einhängepunkte |
| Spielstand v1 | `save.js` | ordnet über feste IDs zu; neue Objekte, Figuren und Pack-Daten gehen verloren |
| Ton | `audio.js` `V` | private Tabelle, Synth-Helfer `T/N/VO` nicht erreichbar |
| Knöpfe, Elternmenü | `ui.js` `buttons`, `index.html` | feste Listen bzw. festes HTML |

Weitere Befunde, die der Umbau mit erledigt:

1. Gearbeitet wird auf `master`. `dist/` und `index.html` sind eingecheckt, und während der Planung committen schon mehrere Beteiligte. R0 friert diesen Stand ein und nimmt die generierten Dateien aus Git, bevor jemand einen Worktree anlegt.
2. `node --test test/` (so steht es in der README und in 03 §7) **scheitert unter Windows mit Node 22**. Mit `node --test "test/**/*.test.js"` laufen alle Tests. Ab R0 gilt `npm test`.
3. Die Simulation ist nicht deterministisch: `Math.random` steht in `core.js` (U.*) und an sechs Stellen in `sim.js`. Golden-Master-Tests gehen erst mit einem seedbaren Zufallsgenerator.
4. Zeichnen schreibt in den Zustand: `DRAW.swing` setzt `s.seatX/seatY`, `drawChar` liest es.
5. `tapObj` nutzt `setTimeout` (Baum schütteln). Logik darf aber nicht von Wanduhr-Zeit abhängen.
6. In jedem Frame entstehen neue Objekte: `PS.drawOrder` macht map+sort+map, `updateParticles` filtert, `hitWorld` kopiert mit slice.
7. Gemessener Stand vom 18.12. auf `c14a0b4` (Node, ein Zähl-Kontext statt Canvas): Ein Frame über die ganze Welt (504 px) braucht **≈ 2.200 fillRect**. Davon entfallen 1.518 auf Himmel, Boden und Haus, also überwiegend Statisches. Die 46 Möbel brauchen 535, die drei Figuren 84. Das teuerste Möbel ist die Schaukel mit 126. **60 Minuten Simulation dauern 0,28 s** (0,008 ms pro Tick). Bei der Rechenzeit ist also viel Luft. Eng wird es beim Zeichnen.

## 2. Grundregeln (Kern und Packs) · *geändert (2. Fassung): Regel 7, Regel 9*

1. **Klassische Skripte, ein Namensraum.** Jede Datei ist ein IIFE `(function (PS) { 'use strict'; … })(globalThis.PS = globalThis.PS || {});`. Es gibt keine ES-Module, kein `import()`, keine globalen Variablen außer `PS`.
2. **Sprachstand ES2018**: kein `?.`, kein `??`, keine Klassenfelder. Die Hand-me-down-iPads der Kinder sollen das Spiel weiter öffnen können.
3. **Jede Datei lädt unter Node**: Beim Laden gibt es keinen Zugriff auf `document`, `window`, `localStorage` oder Canvas. DOM nur in UI-Callbacks, Zeichnen nur in Zeichenfunktionen.
4. **Zustand nur in `S` und JSON-rein.** Keine Funktionen, Zyklen oder `Map`s in `S`. Felder, die mit `_` beginnen, gelten als Laufzeitfelder, werden nie gespeichert und dürfen nach dem Laden fehlen.
5. **Deterministisch**: Zufall nur über `PS.U.rand/randi/pick/chance` (seedbar). Zeit nur über `S.time`/`dt`, kein `Date.now`, `performance.now` oder `setTimeout` in der Logik. **Zeichenfunktionen rufen nie den Zufall auf.** Sonst hängt die Simulation von der Bildrate ab. Für Abwechslung beim Zeichnen gibt es `p.seed`, die `o.id` und `S.time`.
6. **Nur additiv erweitern.** Ein Pack fügt hinzu. Es ändert keine fremden Registry-Einträge und keine Kernfunktionen. Was es an fremdem Verhalten beeinflussen darf, geht ausschließlich über Ereignisse und Filter.
7. **Kindgerecht**: Kinder sehen keinen Text (kein `fillText`), niemand stirbt, es gibt nichts Unheimliches, keine Werbung und kein Netz. Lebensphasen enden bei `senior`. Werte fallen nie unter das Minimum.
   - Elternentscheid „etwas realistischer“ vom 18.12.: Erlaubt sind der milde Zustand „schniefig“ (§4.21, heilt mit Tee und Bett) und ein kleines Lagerfeuer, das die Feuerwehr löscht. Beides liefern Packs, der Kern braucht dafür nichts Besonderes.
   - Weiter gilt: keine anderen Krankheiten, kein Hausbrand, kein Flackern über 2 Hz (03 §3.4).
   - Geld (E11), Uhr (E12) und Arbeit (E15) gibt es nach den Elternentscheidungen in 01 §5.
8. **Fehler bleiben im Pack.** Der Kern ruft jeden Pack-Hook über `PS.Packs.call` in `try/catch` auf. Nach 3 Fehlern kommt das Pack in Quarantäne: Hooks, Aktionen und Ticks sind aus, seine Möbel werden als graue Kiste gezeichnet. Im strikten Modus (Tests, `#smoke`) wird jeder Fehler sofort geworfen.
9. **Systeme sind optional.** Ein Pack nutzt Geld, Gefühle oder Können über die Dienste aus §4.22. Diese funktionieren immer, ohne Anbieter mit neutralen Standardwerten. Andere Pack-APIs fragt ein Pack nur über `PS.Packs.api(id)` mit Rückfall ab. Innerhalb einer Welle gibt es zwischen Packs nur `optional`, nie `requires` (01 §4).

## 3. Dateilayout, Laden, Bauen · *geändert (2. Fassung): neue Kerndateien, Grundhaus als Ordner, Spur-Besitz*

Die Spalte „Spur“ nennt den Besitzer während Welle 0 (§5.2). F steht für das Fundament: Diese Dateien sind nach R3 eingefroren.

```
src/
  core/                    Kern, geladen in Namensreihenfolge                                         Spur
    00-basis.js            PS.U (+seedbarer Zufall), PS.C, PS.LAYER, PS.LIMITS                          F
    01-ereignisse.js       PS.on/off/emit/filter, übernehmbare Ereignisse (e.handled)                   F
    02-packs.js            PS.Packs, PS.R (Registries), Validierung, Quarantäne                         F
    03-kern-inhalt.js      internes Pack 'kern': Grundbedürfnisse, Phasen, Grundposen, Tipps, Aktionen  A
    04-dienste.js          PS.Wallet, PS.Feelings, PS.Skills mit neutralen Standardwerten (§4.22)       F
    10-orte.js             PS.Loc: Geometrie je Ort, Wege, Landen, Reisen, Portale, Ortsgraph           D
    11-kalender.js         PS.Cal (Uhrzeit, Wochentag, Jahreszeit), PS.Time (Tempo), PS.Env            E
    20-sim.js              Zustand, Tick (Spiel-/Echtzeit, grobe Simulation), Benutzen, busy/walkTo, Cmd A
    21-autonomie.js        Nutzwert-Auswahl, Ring-Einträge, runAction                                  A
    22-leben.js            PS.Life: erzeugen/entfernen, Phasen, Beziehungen, Zuhause, Ablage, attach   E
    23-tiere.js            PS.Pets: Tierlogik generisch                                                 E
    24-welt.js             PS.World: Objekte hinzufügen/entfernen, Platzierung                         A
    25-dinge.js            Hand-Dinge (give/take/useItem), Zusammenbringen (dropAt)                     A
    26-partikel.js         Partikel: puff, Update ohne Allokation, Zeichnen, Registry                  C
    27-zustaende.js        Zustände (PS.Life.addCondition …, §4.21)                                    A
    30-audio.js            (heutiges audio.js) + define/loop/ambient                                    C
    40-art.js              Primitive, Icons, drawObject, Blasen, Themenfarben, sprite()                A
    41-figuren.js          Figuren-Pipeline, Haare, Gesichter, charBox                                  A
    42-render.js           PS.Render.frame(g, S, view): Schichten PS.Z, Pack-Hooks, Hintergrund-Cache  C
    43-himmel.js           Himmel, Nacht je Ort, PS.Theme                                               D
    50-save.js             Spielstand v2, PS.Settings                                                   B
    60-ui.js               Eingabe, Modus-Stapel, Knopfplätze, HUD, Bildtafel, Ortsleiste, Kamera       C
    61-eltern.js           Elternmenü aus Registry erzeugt                                              C
    62-ui-zeichnen.js      Knöpfe, Anzeigen, UI-Icons                                                   C
    70-debug.js            PS.Debug (inaktiv, bis #smoke/#fps oder Test)                                C
  packs/
    00-grundhaus/          Kernpack als Ordner (Integrator; in Welle 0 geteilt nach Dateien)
      10-moebel.js         Typen, Zeichnen, Antippen, Platzierungen, Tags                              A
      20-posen.js          Posen und Effekte des Hauses                                                A
      30-haus.js           Ort 'zuhause': Geometrie, Zimmer, Tapeten, Treppe, Türen, Hotspots          D
      40-familie.js        Startfamilie Mama, Papa, Kind                                                A
    01-katze.js            Tierart Katze + Körbchen (Kernpack)                                          E
    10-kochen.js …         Pack-Agenten (Nummern nach 01 §3)
    43-stadt/              großes Pack als Ordner: 00-pack.js, 10-zeichnen.js, 20-logik.js
    _vorlage-planschbecken.js   Vorlage (Unterstrich = wird nicht gebaut)
  boot/
    main.js                Start, Spielschleife, Bildschirmanpassung (einzige Datei, die beim Laden ins DOM greift)  C
  shell.html               HTML-Hülle (statt index.html), Elternmenü nur als leerer Container          C
test/
  helpers/harness.js       vm-Lader, Spiel-Fassade, dump, Invarianten, Fuzz, Zähl-Kontext             F
  core/*.test.js           Kerntests (je Spur eigene Dateien), Golden Master, Vertragstests
  packs/<id>.test.js       je Pack
  fixtures/                save-v1.json, save-welle1.json …, golden.json (+ golden-<spur>.json bis R-Ende)
tools/
  build.py                 baut dist/, erzeugt index.html für die Entwicklung                          F
  smoke/smoke.py           Browser-Smoke mit agent-browser (immer ?stumm; --headed für den QA-Lauf)  C
  check_ownership.py       prüft, ob ein Zweig nur eigene Dateien ändert (Packs und Spuren)            F
plan/core-requests/        Kern-Wünsche der Pack- und Spur-Agenten
```

**Erkennungsregel (eine für alle):** Geladen wird in dieser Reihenfolge, jeweils nach ASCII-Namen sortiert:

1. `src/core/*.js`
2. `src/packs/[0-9][0-9]-*.js` und `src/packs/[0-9][0-9]-*/**/*.js`. Ordnerinhalt rekursiv sortiert. Namen, die mit `_` beginnen, werden übersprungen.
3. `src/boot/*.js`

`build.py` und `test/helpers/harness.js` setzen diese Regel je für sich um (rund 15 Zeilen). Ein Kerntest vergleicht beide mit `python tools/build.py --print-manifest`, falls Python verfügbar ist.

**Build** (`tools/build.py`):

- Liest `src/shell.html` und ersetzt `<!--SCRIPTS-->` durch die eingebetteten Skripte.
- Schreibt `dist/puppenstube.html` und `dist/web/` wie bisher.
- Schreibt zusätzlich `index.html` mit `<script src>`-Tags für die Entwicklung. Das funktioniert auch per `file://`.
- Optionen:
  - `--only a,b` / `--exclude x` (für Smoke einzelner Packs, `grundhaus` und `katze` kommen immer dazu)
  - `--out <datei>`
  - `--print-manifest`
  - `--budget` (Größentabelle ausgeben, bei Überschreitung abbrechen)
- Die Prüfung „genau 8 Skripte“ fällt weg.

`dist/` und `index.html` sind in `.gitignore`. Nur der Integrator baut Ausgaben für die Tablets. So erzeugt kein Zweig Konflikte in generierten Dateien.

**Aktivierung statt Laden:** Beim Laden ruft eine Pack-Datei nur `PS.Packs.register(def)` auf und tut sonst nichts. Erst `PS.Packs.activate(opts)` (aufgerufen von `boot/main.js` oder dem Test-Harness):

1. prüft `requires`,
2. sortiert topologisch, bei Gleichstand nach Ladereihenfolge,
3. validiert jedes Pack vollständig,
4. übernimmt seinen Inhalt in `PS.R`.

Ein Pack mit Fehlern wird ganz abgelehnt, nie zur Hälfte übernommen. Packs, die von ihm abhängen, werden mit abgeschaltet. Fehler sammelt `PS.Packs.errors()`.

## 4. Pack-API

> **Stand `core-v2` (R-Ende, 18.12.2026):** Alles in diesem Kapitel ist umgesetzt, Kern-API `PS.API = 2`. Was die Spuren dabei ergänzt oder genauer festgelegt haben, steht gesammelt in **§12**. Bei Widerspruch gilt §12.

### 4.1 Registrierung und Lebenszyklus · *geändert (2. Fassung): `conditions`, `provides`, `ui.hud`/`ui.selHud`*

```js
PS.Packs.register({
  id: 'planschbecken',        // /^[a-z][a-z0-9-]{1,30}$/, gleich dem Dateinamen ohne NN-
  version: 1,                 // ganze Zahl; erhöhen, wenn sich die Form gespeicherter Daten ändert
  coreApi: 2,                 // mindestens nötige Kern-API (PS.API = 2); höher → Pack wird abgeschaltet
  title: 'Planschbecken',     // deutsch, nur Elternmenü und Logs
  requires: ['grundhaus'],    // fehlt eins → Pack aus
  optional: ['wetter'],       // wird vorher aktiviert, falls vorhanden
  canDisable: true,           // Eltern dürfen es im Menü abschalten (wirkt nach Neustart)

  types: {}, placements: [], poses: {}, charLayers: [], faces: {}, needs: {}, moods: {},
  conditions: {},             // Zustände wie „schniefig“ (§4.21)
  actions: {}, taps: {}, particles: {}, icons: {}, items: {}, looks: {}, stages: {},
  species: {}, locations: [], render: [], sounds: {}, loops: {}, ambients: {}, theme: {},
  provides: {},               // Dienst-Anbieter: { wallet | feelings | skills: impl } (§4.22), je Dienst genau ein Pack
  ui: { buttons: [], hud: [], selHud: [], modes: {}, parentMenu: [], settings: {} },
  on: { dayStart(e) {} },     // Ereignis-Abos
  filters: { useRate(v, e) { return v; } },
  tick(S, dt, realDt) {},     // jeder Sim-Teilschritt; dt = Spielzeit (× Tempo, 0 in der Pause), realDt = echte Zeit
  tickSlow(S) {},             // 1× pro Spielsekunde (steht in der Pause)
  newGame(S) {},              // frischer Zustand, nach den Platzierungen
  added(S) {},                // Pack ist neu in einem bestehenden Spielstand
  loaded(S) {},               // nach dem Laden und nach newGame (Laufzeitfelder herstellen)
  save: { sanitize(data, fromVersion, S) { return {}; } },   // für S.ext[id], siehe 4.14
  api: {},                    // öffentliche Funktionen für andere Packs
  tune: {},                   // Zahlen, die der Integrator über 99-abstimmung überschreiben darf
});
PS.Packs.addTo('planschbecken', { types: {…} });   // weitere Dateien eines Ordner-Packs
```

Weitere Funktionen von `PS.Packs`:

- `activate({ only, exclude, strict })`
- `has(id)`
- `def(id)` liefert die zusammengeführte Definition (für Tests).
- `api(id)` liefert `def.api` oder `null`.
- `list()` liefert `[{id, version, active, error}]`.
- `tune(id, values)`
- `errors()`
- `call(id, fn, ...args)`

**IDs** (*geändert, 2. Fassung, nach 01 „Namen“*):

- Alle registrierten Namen sind **global eindeutig**: Typen, Posen, Aktionen, Klänge, Partikel, Icons, Orte, Tierarten, Zustände, Hand-Dinge und Ereignisse. Ein doppelter Name lehnt das zweite Pack ab.
- Packs registrieren **immer** als `<packId>:<kurzname>`.
  - Typen und Hand-Dinge deutsch: `wachsen:wiege`, `kochen:kuchen`.
  - Töne englisch als `<packId>:<thema>_<ding>`: `wachsen:baby_coo` (03 §4.3).
- Typen des Grundhauses behalten ihre heutigen Namen (`fridge`, `tub` …), weil Spielstände sie enthalten. Andere Packs sprechen sie über Tags an (`herd`, `tisch`, `bett`, `sofa`, `spiegel`, `wanne` …). Spur A (Teilschritt A1) vergibt diese Tags.

### 4.2 Objekttypen · *geändert (2. Fassung): KW10-Felder, `item`, `receive`, `portal`, `seats`*

```js
types: {
  planschbecken: {
    w: 30, h: 9,                 // Pixel
    wall: 0, ceiling: false,     // Wandgegenstand: Abstand der Unterkante über dem Boden / Deckengegenstand
    movable: true,
    layer: PS.LAYER.SMALL,       // WALL 0, BACK 1, TALL 2, FURN 3, SMALL 4 (Standard); getragen = 9
    place: 'aussen',             // 'innen' | 'aussen' | 'beides' (Baumodus, Platzierung)
    draw(x, y, w, h, s, S, o, night) {},   // Pflicht; Signatur wie heute in DRAW
    thumb(x, y, box) {},         // optional: Bild in der Bildtafel (sonst verkleinert draw)
    hit(o, x, y, r) { return true; },      // optional, sonst Rechteck r mit Rand 2/4 px
    tap: 'wiggle',               // Name aus der Tipp-Bibliothek ODER function (S, o, r)
    use: { … },                  // siehe 4.8
    tick(S, o, dt) {},           // optional, je Objekt dieses Typs und Tick (z. B. Schaukel ausschwingen)
    light: 'room',               // optional: macht das Zimmer hell, wenn state.on
    state: { wasser: 1 },        // Startwerte zusätzlicher state-Felder
    persist: ['on', 'v', 'wasser'],   // gespeicherte state-Felder (Standard ['on','v'])
    resetOnLoad: { on: false },  // nach dem Laden setzen (heute: Herd, Wanne)
    catalog: { group: 'garten', order: 30, price: 6 },   // Bildtafel; fehlt → nicht im Katalog. price: Münzen (KW10)
                                 // group = Reiter der Möbelkiste (einrichten); hidden: true = nicht in der Kiste
    glow(x, y, w, h, s, S, o) {},  // optional: Nachtleuchten, der Kern ruft es nachts einmal je Bild auf (§4.4, Kern-Rest)
    skill: 'sport',              // KW10: Benutzen übt diese Fähigkeit (string | string[]); gleichwertig Tag 'skill:sport'
    tags: ['wasser', 'spielzeug'],             // für Aktionen anderer Packs; 'ding' = kann einer Figur gegeben werden
    item: 'planschbecken:ente',  // nur bei Tag 'ding': dieses Hand-Ding entsteht beim Geben (Standard: gleiche id in items)
    receive(S, o, c) { return false; },   // optional: Figur wird auf dem Objekt losgelassen; true = erledigt (§4.20)
    portal: { to: 'ausbau:keller', arriveAt: 'ausbau:kellertreppe', dur: 0.8 },   // optional: bringt woandershin (§4.12)
    seats: [{ dx: 12, dy: -6 }, { dx: 26, dy: -6 }],   // optional: Plätze zum Mitfahren (attach an Objekte, §4.10)
  },
}
```

Ein Objekt im Zustand sieht so aus: `{ id, type, loc, level, x, state: {on, t, open, wiggle, v, …}, ext: {}, room?, base? }`. Der Kern garantiert `o.ext` und alle `state`-Startwerte. `base` merkt sich den ursprünglichen Typ, wenn ein Pack ein Möbel ersetzt hat (siehe 4.3).

**Zusatzfelder (KW10).** Der Kern prüft nur Felder, die er selbst benutzt. Alle anderen Felder an Typen, Hand-Dingen, Aktionen und Tierarten übernimmt er unverändert in `PS.R`. Für drei Felder ist die Form festgelegt, weil mehrere Packs sie lesen:

- `catalog.price`: ganze Zahl ≥ 0, in Münzen. Fehlt das Feld, ist das Ding gratis.
- `catalog.group` (Reiter der Möbelkiste, Pack `einrichten`: schlafen, essen, bad, spielen, draussen, deko, stile), `catalog.order`, `catalog.hidden` (Dublette, nicht in der Kiste; ein Portal mit `hidden` zählt im Vertragstest 3 wie eines ohne `catalog`). Typen mit dem Feld `wohnstil` (Pack `wohnstile`) zeigt `einrichten` im Reiter „Stile“. Die Kiste baut `einrichten`, die Bildtafel des Kerns zeigt nur die Kacheln.
- `skill` / Tag `skill:<f>`: aus `[a-z]+`.
- `items[n].wert`: ganze Zahl ≥ 0.

Grundhaus-Möbel haben kein `price`. Was Bedürfnisse erfüllt, bleibt gratis (01 `geld`).

### 4.3 Platzierungen · *geändert (2. Fassung): Garten ohne feste Startplätze*

Nach 01 §4 hat der Garten keine festen Startpositionen für Pack-Möbel: Alles kommt über die Kiste, und `ifFree` ist für `zuhause` Pflicht. Jeder Ort gehört genau einem Pack.

```js
placements: [
  { id: 'planschbecken:becken', type: 'planschbecken:becken', loc: 'zuhause', level: 0, x: 4, ifFree: true },
  { id: 'planschbecken:park', type: 'planschbecken:becken', loc: 'spielplatz', level: 0, x: 120 },
  { replace: 'herd', type: 'kochen:herd' },     // vorhandenes Objekt bekommt den neuen Typ (id und Ort bleiben)
]
```

- Platziert wird bei `newGame` und, wenn das Pack in einem alten Spielstand neu ist, vor `added`.
- `ifFree` prüft über `PS.World.isFree(loc, level, x, w, S, exceptId, type)`, ob Platz ist. Bodendinge prüfen gegen Bodendinge, Wand- und Deckendinge (`wall`, `ceiling`) nur gegen Wand- und Deckendinge, deren Rechteck sich in x **und** Höhe schneidet (Kernpflege). Bodendinge mit `use`, `receive` oder `portal` halten die Hotspots `haustuer` und `gartentuer` frei (und jeden Hotspot mit `keepFree: true`). Ist kein Platz, entfällt das Objekt. Es bleibt dann über den Katalog erreichbar; `PS.World.dropped()` listet die entfallenen.
- Reihenfolge (Kernpflege): erst alle Platzierungen ohne `ifFree` (Portale zuerst), dann je Ort die `ifFree`-Platzierungen des Orts-Besitzers, dann fremde `ifFree`-Platzierungen; innerhalb gleich in Aktivierungsreihenfolge.
- Fremde Platzierungen in einem Ort mit `L.placeX` (zuhause) werden ganz ins nächste Zimmer geschoben, nie in eine Wand.
- Platzierungen in einem Ort, den es nicht gibt, werden still übersprungen.
- `replace` setzt `o.base`. Fehlt das Pack später, fällt das Objekt auf `base` zurück und wird nicht verwaist.
- Ersetzen zwei Packs dasselbe Objekt, lehnt der Vertragstest das ab.
- „Möbel zurück an ihren Platz“ nutzt die Platzierungen aller aktiven Packs.
- Zur Laufzeit (Baumodus, Tests): `PS.World.addObject(S, { type, loc, level, x, id? })` liefert das Objekt und sendet `objectAdded`. `PS.World.removeObject(S, id)` gibt belegte Plätze frei und sendet `objectRemoved`. Ohne `id` vergibt der Kern `<type>~<n>`.

### 4.4 Zeichnen, Ebenen, Trefferflächen

- Zeichenfunktionen holen sich Primitive aus `PS.Art`: `R(x,y,w,h,col)`, `P(x,y,col)`, `box(x,y,w,h,fill,ink)`, `map(x,y,rows,pal)`, `icon(name,x,y)`, `theme(key, fallback)`, `sprite(key, w, h, drawFn)` (zwischengespeichert) und `g()` (aktueller Kontext, nur für `globalAlpha`).
- Pro Objekt höchstens **120 Rechtecke**, empfohlen 60. Ein Vertragstest misst das (Kap. 8).
- Größere, unbewegte Bilder gehen über `sprite()`: einmal in eine Offscreen-Canvas zeichnen, dann mit `drawImage` ausgeben.
- Reihenfolge: zuerst nach `layer`, bei Gleichstand nach Position in `S.objects`. Der Kern speichert die Reihenfolge zwischen und baut sie nur neu, wenn Objekte hinzukommen, wegfallen, getragen werden oder den Ort wechseln.
- Render-Schichten für eigene Zeichnungen:

```js
render: [{ id: 'wetter:regen', z: PS.Z.WEATHER, loc: null /* alle */, draw(A, S, view) {} }]
// PS.Z: SKY 10, BACKDROP 20 (gecacht), BACKDROP_DYN 25, WALL_OBJ 30, OBJECTS 40, ACTORS 50,
//       WEATHER 60, NIGHT 70, GLOW 75, HELD 80, PARTICLES 85, BUBBLES 90, SELECT 95, UI 100 (Bildschirmkoordinaten)
```

`view` = `{ loc, L /* Ortsobjekt */, camX, viewW, H, extra, night, dl }`. Render-Hooks laufen nur für den gerade angezeigten Ort, außer `loc: null`. Nach jedem Hook setzt der Kern `globalAlpha` auf 1 und `globalCompositeOperation` auf `'source-over'` zurück.

**Nachtleuchten (Entscheidung 9, Kern-Rest).** Ein Typ mit `glow(x, y, w, h, s, S, o)` (this = Typ) leuchtet nachts, ohne eigenen Render-Hook: Der Kern ruft alle `glow` in **einem** Durchgang auf `PS.Z.GLOW` (75, nach der Nacht-Abdunklung, vor Getragenem) auf, nur wenn `view.night` gilt, nur für Objekte im angezeigten Ort, die nicht getragen werden und ins Bild ragen. `x, y` ist die linke obere Ecke aus `PS.Loc.of(o).objRect(o)`. Fehler zählen für das Pack des Typs (Quarantäne). `PS.Render.glow(S, view)` ist dieser Durchgang (für Tests); ein Pack erkennt den Kern-Durchgang an `typeof PS.Render.glow === 'function'` und lässt dann seine eigene Leucht-Schleife weg. Render-Hooks mit `loc: null` bleiben erlaubt; die 17 Packs mit Nachtlicht-Hooks stellen in der Politur auf `glow` um.

### 4.5 Posen und Figurenzeichnung

`drawChar` wird zu einer Pipeline:

1. Maße der Lebensphase bestimmen.
2. Pose auswerten und den Rahmen `F` berechnen.
3. Schichten zeichnen: Beine, Körper, Arme, Kopf, Haare, Gesicht, Overlays.

Packs hängen sich an definierten Stellen ein.

```js
poses: {
  'planschbecken:planschen': {
    sitting: true,                    // kurze Beine wie beim Sitzen
    arms(t, c) { return [Math.floor(t * 4) % 2, 1]; },   // [links, rechts]: 0 unten, 1 hoch
    bob(t, c) { return 0; },
    face: 'happy',                    // oder function (c, S) → Gesicht|null
    behind: true,                     // Figur wird direkt VOR ihrem Objekt gezeichnet (heute: Wanne)
    hidden: false,                    // unsichtbar (heute: Kleiderschrank)
    anchor(S, c, o) { return null; }, // optional {x,y}: Position vom Objekt (heute: Schaukelsitz)
    draw(S, c, F) {},                 // optional: ersetzt den ganzen Körper (heute: lie, bath)
    overlay(S, c, F) {},              // optional: zusätzlich (heute: Apfel, Pinsel, Buch, Schaum)
    box(c, m) { return null; },       // optional: Trefferfläche {x0,x1,y0,y1}
    sleep: false,                     // Schlafpose: Antippen weckt, toggleDay beendet
    fx: { every: 1.1, run(S, c, o) {}, noObj: false },   // wiederkehrender Effekt beim Benutzen und im busy mit
                                      // data.obj; noObj: true = auch im busy ohne Objekt, dann o = null (Kern-Rest)
  },
},
charLayers: [{ id: 'wachsen:bauch', z: 'koerper', when(c) { return !!(c.ext.wachsen && c.ext.wachsen.bauch); },
               draw(S, c, F) {} }],   // z: 'unter' | 'beine' | 'koerper' | 'arme' | 'kopf' | 'ueber'
faces: { staunen(hx, hy, hw, hh, c) {} },   // neue Gesichter (Augen/Mund)
items: { 'wachsen:flasche': { draw(x, y, dir) {} } },   // Hand-Ding, gezeichnet an F.handR; Benutzen, Wert: §4.20
looks: { hairStyle: { locken(hx, hy, hw, col, hh) {} }, accessory: { brille(F, c) {} } },
```

Der Rahmen `F` = `{ x, y, m, pose, t, sitting, armL, armR, bob, bx, bw, bh, lh, hw, hh, legTop, bodyTop, headTop, handL:{x,y}, handR:{x,y}, out, look }` ist schreibgeschützt.

`c.item` (Name oder `null`) und `c.itemData` (JSON oder `null`, z. B. `{ q: 2 }` für ein glänzendes Gericht) sind Kernfelder. Damit tragen Figuren Flasche, Teddy oder Kochlöffel, ohne dass jemand `drawChar` ändern muss. Geben, Nehmen und Benutzen regelt §4.20.

### 4.6 Bedürfnisse und Stimmungen · *geändert (2. Fassung): Stimmungs-Symbole, Anlässe*

```js
needs: {
  blase: { icon: { rows: [/* 7 Zeilen à 7 */], pal: {} }, decay: 0.25, low: 35, min: 5,
           weight: 1.0, order: 50, stages: ['kind', 'teen', 'erwachsen', 'senior'],
           decayMod(S, c, dl) { return 1; } },
},
moods: { 'gefuehle:stolz': { priority: 30, face: 'gefuehle:proud', babble: 'excited',
                             icon: 'gefuehle:glanzstern', test(S, c) { return false; } } },
```

- **Symbol**: Hat die gewinnende Stimmung ein `icon`, zeigt der Kern es oben links neben dem Kopf der ausgewählten Figur. Bei jedem Wechsel erscheint es außerdem für 2,6 s über dem Kopf, wie die Gedankenblase. Bei ausgewählter Figur bleibt es stehen.
- **Anlässe** (z. B. „Turm gebaut → stolz“) melden Packs über den Dienst `PS.Feelings.cause(S, c, art, opts)` (§4.22). Ohne `gefuehle` tut der Aufruf nichts.
- Das Pack `gefuehle` hält die Anlässe in `c.ext.gefuehle` und liefert sie über die `test`-Funktionen seiner `moods` zurück. Der Kern kennt also keine einzelnen Gefühle, nur Priorität, Gesicht und Symbol.
- Wenn sich die gewinnende Stimmung ändert, sendet der Kern `moodChanged`.

- Der Kern registriert `hunger`, `energy`, `fun` und `hygiene` im internen Pack `kern`.
- Die Stimmung entsteht in zwei Stufen. Zuerst die Grundstimmung aus dem gewichteten Mittel und dem Minimum der Bedürfnisse (`happy`/`neutral`/`sad`, wie heute). Danach gewinnt die passende Pack-Stimmung mit der höchsten `priority`.
- Wenn ein Bedürfnis unter `low` fällt oder 100 erreicht, sendet der Kern `needLow` bzw. `needFull`.
- **Grenze: insgesamt höchstens 6 Bedürfnisse.** Mehr passt nicht in die Anzeige und überfordert Kinder. Neue Bedürfnisse genehmigt der Integrator. Bereits vorgesehen ist `wachsen:kuscheln`, nur für Baby und Kleinkind (01 `wachsen`).

### 4.7 Autonomie · *geändert (2. Fassung): `ring` (KW9), `skill`, `runAction`, Zuhause, Zustände, Hand-Dinge*

`decide` wird zur Nutzwert-Auswahl über **Aktionen**. Kein Pack ändert die Auswahl selbst.

```js
actions: {
  'planschbecken:auffuellen': {
    band: 'routine',             // 'notfall' | 'routine' | 'wunsch' (Standard)
    stages: ['teen', 'erwachsen', 'senior'],
    cooldown: 60,                // Sekunden je Figur
    plan(S, c, ctx) { return null; },       // null = geht nicht; sonst { score: 0..100, target?: beliebig }
    run(S, c, plan, ctx) { return true; },  // starten; false = nicht geklappt
    arrive(S, c, goal) {},       // optional, nach PS.Sim.walkTo
    done(S, c, data, interrupted) {},       // optional, nach PS.Sim.busy
    skill: null,                 // optional: busy-Zeit dieser Aktion zählt als Übung (§4.22)
    ring: { icon: 'kochen:loeffel', on: 'char', minHerzen: 1,       // KW9, optional: Eintrag im Miteinander-Rad
            when(S, a, b) { return true; } },                        // on: 'char' | 'pet' | 'baby'
  },
},
```

**Ring-Einträge (KW9).**

- `ring` ist reine Daten. Der Kern prüft nur die Form und ob es `icon` gibt.
- Das Pack `miteinander` liest alle Aktionen mit `ring` aus `PS.R.actions`. Für das Ziel zeigt es höchstens 6 passende Einträge, nach `minHerzen` und `when` gefiltert.
- Beim Antippen ruft es `PS.Sim.Autonomy.runAction(S, a, id, b.id, { fromUser: true })` auf. Das wird zu `run(S, a, { score: 0, target: b.id, fromUser: true }, ctx)`.
- Ohne `miteinander` bleibt `ring` ungenutzt. Die Aktion läuft trotzdem autonom über `plan`.

`ctx` enthält:

- `dl` (Tageslicht) und `phase` (`morgen`/`tag`/`abend`/`nacht`)
- `urgency(c, need)`: 0..100, gleich `((100 − v)/100)² · 100`
- `nearest(c, pred, { free = true })`: das nächste Objekt im eigenen Ort, für das `pred` gilt. Mit `free: true` nur Objekte mit freiem Platz, die die Phase benutzen darf.
- `objects`, `chars` und `pets` des Ortes

**Ablauf:**

1. Der Kern ruft alle `plan` auf, die für die Phase und die Abklingzeit der Figur infrage kommen.
2. Eine `score` über 100 wird auf 100 gekappt und mit `PS.Tuning.actions[id]` multipliziert (Standard 1).
3. Das höchste Band mit mindestens einem Plan gewinnt.
4. Im Band `notfall` gewinnt der beste Plan.
5. In den anderen Bändern wird gewichtet zufällig gewählt. Infrage kommen alle Pläne mit `score ≥ 0,6 · bester`, das Gewicht ist `score²`.
6. Der Filter `actionScore` kann Werte vor der Auswahl ändern.
7. Bei `run` sendet der Kern `actionChosen`.

Von außen erreichbar ist das über `PS.Sim.Autonomy`:

- `rank(S, c)` liefert die bewerteten Pläne, sortiert.
- `decide(S, c)` wählt und startet einen Plan.
- `runAction(S, c, id, target, { fromUser })` startet eine bestimmte Aktion, für das Rad und Bildtafeln.

Eigenschaften und Gefühle gewichten nur über den Filter `actionScore`. Die Laufgeschwindigkeit ändern sie über den Filter `walkSpeed` (§4.9).

**Grundaktionen des Kerns** (ersetzen `decide`):

- `kern:objekt`: generisch für jedes Objekt mit `use`. Der Wert ist die Summe über `ads[n]/10 · urgency(n) · need.weight`, multipliziert mit `use.appeal(S,c,o)` und `1/(1 + Weg/200)`, plus Rauschen 0–8. Fällt ein Bedürfnis unter 20, landet die Aktion im Band `notfall`.
- `kern:schlafen` (Routine bei Nacht): sucht ein Bett in der Ortsgruppe von `c.home`, notfalls zuerst Heimreise.
- `kern:plaudern`
- `kern:streicheln` (alle Tiere)
- `kern:schlendern`
- `kern:heimweh`: Wer nicht in der Ortsgruppe von `c.home` ist, geht dorthin, sobald ein Bedürfnis unter 25 liegt und der Ort es nicht erfüllt, sowie immer nachts. Gäste ohne Zuhause (`c.home = null`) gehen winkend in die Ablage (§4.10).
- `kern:umarmen`: Grundreaktion beim Zusammenbringen (§4.20). Autonom selten.
- `kern:handding`: Die Figur benutzt ihr Hand-Ding, wenn dessen `use.ads` ein niedriges Bedürfnis erfüllt (§4.20).
- `kern:zustand`: Eine Figur mit Zustand sucht ein Heilmittel, Band `routine` (§4.21).

**Folge:** Ein Pack, dessen Möbel nur Bedürfnisse erfüllen, braucht **keine eigene Aktion**. `use.ads` und `use.appeal` reichen. Eigene Aktionen sind für Handlungen ohne passendes Möbel da: Reisen, Baby versorgen, Becken auffüllen, mehrstufiges Kochen, Ereignisse.

Kern-Helfer für eigene Aktionen:

- `PS.Sim.walkTo(S, c, at, goal)`: `at` ist ein Objekt oder `{loc, level, x}`, gegebenenfalls in einem anderen Ort. `goal` = `{ action, … }`, JSON-rein. Bei Ankunft wird `arrive` aufgerufen.
- `PS.Sim.busy(S, c, { dur, pose, action, data })`: Die Figur steht `dur` Sekunden in einer Pose, danach folgt `done`. `c.busy = { action, pose, dur, t, data }` ist lesbar. Das `fx` der Pose läuft mit `data.obj` am Objekt, ohne Objekt nur mit `fx.noObj: true` (dann `run(S, c, null)`, Kern-Rest).
- `PS.Sim.endBusy(S, c)` beendet ein `busy` regulär (`done` mit `interrupted = false`); `false`, wenn die Figur nicht `busy` ist.
- `PS.Sim.use(S, c, o, { action? })`: ein Objekt aus einer Aktion benutzen, wie die Autonomie: hingehen, Platz reservieren, benutzen. Anders als `PS.Sim.Cmd.use` ohne Folgen eines Kind-Befehls (kein `cmdT`, kein `fromUser`, niemand wird verdrängt). Nur im eigenen Ort; `false`, wenn kein Platz frei ist.
- `PS.Sim.isSleeping(c)`: Schläft die Figur (Pose mit `sleep: true`)? `PS.Sim.later(S, sek, sfx, opts)`: Klang nach `sek` Sekunden (Laufzeit, nie gespeichert).

### 4.8 Antippen und Benutzen · *geändert (2. Fassung): Tipp-Bibliothek nach 03 §5.1, `use.travel`, Übung*

Tipp-Bibliothek (`PS.R.taps`):

- Der Kern liefert `wiggle`, `open`, `toggle`, `light` und `sparkle`.
- `grundhaus` registriert die übrigen heutigen Arten aus 03 §5.1 unter ihren alten Namen: `paint`, `rock`, `lights`, `flush`, `water`, `push`, `dig`, `shake`, `bloom`, `letter`, `curtain`. So können alle Packs sie benutzen (*2. Fassung*).
- Ein Typ nennt eine davon oder bringt eine eigene Funktion `tap(S, o, r)` mit. `r` = Rechteck plus `cx`. Packs dürfen weitere Bibliothekseinträge registrieren (`taps: { 'garten:giessen'(S, o, r) {} }`).

```js
use: {
  ads: { fun: 13, hygiene: 3 },  // Erholung pro Sekunde je Bedürfnis (ersetzt need/rate; need/rate bleiben als Kurzform)
  dur: 7,                         // Sekunden; 0 = bis done() true liefert (Schlafen)
  pose: 'planschbecken:planschen', slots: [9, 21], sitY: 2,
  stages: ['kleinkind', 'kind', 'teen'],   // wer darf (Standard: alle Phasen mit walk:true)
  prefer: ['kind'],               // Vorrang (heute: owner beim Bett)
  sfx: 'planschbecken:pool_splash', endSfx: null, turnOn: false, open: 0,
  appeal(S, c, o) { return 1; },  // Faktor für kern:objekt
  rateMod(S, c, o) { return 1; }, // Faktor auf ads (heute: Sofa+TV ×2, Radio aus ×0,5)
  start(S, c, o) {}, tick(S, c, o, dt) {}, end(S, c, o, interrupted) {},
  done(S, c, o, dl) { return false; },   // eigenes Ende (heute: Bett „ausgeschlafen oder Morgen“)
  outfit: false,                  // heute: Kleiderschrank
  travel: null,                   // 2. Fassung: Kurzform von type.portal (KW4), z. B. { to, arriveAt }
}
```

`fx` hängt an der Pose (4.5). Ein Typ kann sie mit `use.fx` überschreiben. Ereignisse: `objectTapped`, `objectUseStart`, `objectUseEnd`. Seit der 2. Fassung enthält `objectUseEnd` auch `t`, die benutzte Spielzeit in Sekunden. Hat der Typ ein `skill`, ruft der Kern danach `PS.Skills.practice` auf (§4.22).

### 4.9 Ticks, Ereignisse, Filter · *geändert (2. Fassung): neue Ereignisse, übernehmbare Ereignisse, Filter `walkSpeed`*

**Reihenfolge eines Ticks** (bei Tempo 2 oder 3 mehrere Teilschritte zu höchstens 0,1 s Spielzeit, §4.13):

1. Zeit und Kalender (sendet Tages- und Jahreszeiten-Ereignisse)
2. Figuren
3. Tiere
4. `type.tick` je Objekt
5. `tick` der Packs (in Aktivierungsreihenfolge)
6. `tickSlow` (1 Hz)
7. Partikel

**Ereignisbus** in `01-ereignisse.js`:

- `PS.on(name, fn)`, `PS.off(name, fn)`, `PS.emit(name, e)`.
- Die Zustellung ist synchron in Abo-Reihenfolge. Jeder Handler läuft in `try/catch`.
- Senden innerhalb eines Handlers ist bis Tiefe 4 erlaubt. Tiefer wird verworfen und protokolliert.
- `e` ist immer ein Objekt mit `S`.
- Abos stehen im Pack unter `on`. Ein Pack-eigenes Ereignis heißt `<packId>:<name>`.

| Ereignis | Nutzdaten (`e`) |
|---|---|
| `activated` | `{}` (ohne S) |
| `stateNew`, `stateLoaded`, `beforeSave` | `{S}` |
| `packAdded` | `{S, id}` |
| `dayStart` (Morgen, clock läuft über 0) | `{S, day, weekday, workday}` |
| `nightStart` (Tageslicht < 0,5) | `{S, day}` |
| `seasonChange` | `{S, season, prev}` |
| `weatherChange` | `{S, weather, prev, intensity}` |
| `charSpawned`, `charRemoved` | `{S, c, reason}` (`start`, `geburt`, `editor`, `besuch`, `auszug`) |
| `charStageChanged` | `{S, c, from, to}` |
| `charSelected`, `charPickedUp` | `{S, c}` |
| `charDropped` (übernehmbar) | `{S, c, onChar?, onPet?, onObject?, onHotspot?, handled}` |
| `petDropped` (übernehmbar) | `{S, pet, onChar?, onObject?, handled}` |
| `itemGiven`, `itemTaken` | `{S, to/from, item, data, by?}` |
| `itemUsed` | `{S, c, item, t, consumed}` |
| `practice` | `{S, c, skill, seconds}` (Übung, §4.22) |
| `relChanged` | `{S, a, b, f, prev}` (Freundschaft 0..100; Herzen = ⌊f/20⌋) |
| `charAway`, `charReturned` | `{S, rec, reason}` (Ablage, §4.10) |
| `homeChanged` | `{S, c, from, to}` |
| `conditionStart`, `conditionEnd` | `{S, c, id, reason?}` (`geheilt` oder `vorbei`) |
| `speedChanged` | `{S, speed, prev}` |
| `hotspotTapped` | `{S, loc, hotspot}` |
| `needLow`, `needFull` | `{S, c, need}` |
| `moodChanged` | `{S, c, from, to}` |
| `chatStart`, `chatEnd` | `{S, a, b}` |
| `actionChosen` | `{S, c, action, score}` |
| `objectAdded`, `objectRemoved`, `objectMoved` | `{S, o, reason?}` |
| `objectTapped` | `{S, o}` |
| `objectUseStart`, `objectUseEnd` | `{S, c, o, slot, interrupted?}` |
| `petSpawned`, `petTapped`, `petPetted` | `{S, pet, c?}` |
| `travelStart`, `locationLeave`, `locationEnter` | `{S, e: Figur/Tier, from, to}` |
| `viewChanged` (nur UI) | `{S, loc}` |
| `uiModeEnter`, `uiModeLeave` | `{S, id}` |

**Filter** (`PS.filter(name, value, e)` → Wert; Pack-Seite `filters: { name(value, e) { return value; } }`):

- `needDecay` (`{S,c,need,dl}`)
- `useRate` (`{S,c,o,need}`)
- `actionScore` (`{S,c,action}`)
- `objectAvailable` (`{S,c,o}`, boolean)
- `moodScore`
- `travelAllowed` (`{S,e,to}`)
- `skyColors` (`{S,dl}`)
- `walkSpeed` (`{S,c}`): sportlich, aufgeregt (2. Fassung)
- `itemValue` (`{S,c,item}`): Können erhöht den Wert (2. Fassung)
- `ambient` (`{S,loc,mode}`, Wert = Name der Untermalung oder `null`): Orte ohne eigene Untermalung belegen (Pack `natur`, `plan/core-requests/natur-ambient-filter.md`)

Weitere Filter gibt es nur auf Kern-Wunsch. Ohne Abonnenten kostet ein Filter nur einen Vergleich.

**Übernehmbare Ereignisse** (2. Fassung):

- `charDropped` und `petDropped` tragen `e.handled = false`.
- Ein Handler, der die Situation übernimmt (z. B. `miteinander` öffnet das Rad), setzt `e.handled = true`. Spätere Handler sehen das und lassen die Finger davon.
- Nur wenn niemand übernommen hat, führt der Kern seine Grundreaktion aus (§4.20).
- So lässt sich die Grundreaktion „abschalten“, ohne dass ein Pack den Kern ändert.

### 4.10 Figuren, Lebensphasen, Familie · *geändert (2. Fassung): Zuhause (KW5), Ablage (KW7), `sendAway`, Grenzen, Älterwerden*

```js
// Kernfelder einer Figur (alles andere in c.ext[packId])
{ id, name: null, stage: 'erwachsen', born: -30 /* Spieltag */, look: { skin, hair, hairStyle, outfit, beard, eyes,
  accessories: [] }, voice: { pitch }, fam: { partner: null, parents: [] }, home: 'zuhause' /* KW5, null = Gast */,
  loc, level, x, y, dir, needs: {}, item: null, itemData: null, cond: {} /* §4.21 */, mode, …Laufzeit…, ext: {} }
```

**Lebensphasen.** Der Kern registriert alle sechs als Maße, damit jedes Pack sich darauf verlassen kann. Sonderzeichnungen liefert das Pack `wachsen`.

| stage | Höhe | Kopf | Körper | Beine | Tempo | walk | stairs | autonomy | Stimme |
|---|---|---|---|---|---|---|---|---|---|
| `baby` | 10 | 8×7 | 6×3 | 2 | 0 | nein | nein | nein | ×1,6 |
| `kleinkind` | 14 | 8×7 | 6×4 | 3 | 22 | ja | ja | ja | ×1,45 |
| `kind` | 18 | 9×8 | 7×5 | 4 | 34 | ja | ja | ja | heute `kid` |
| `teen` | 22 | 9×8 | 8×7 | 5 | 32 | ja | ja | ja | ×1,1 |
| `erwachsen` | 24 | 10×9 | 8×8 | 6 | 30 | ja | ja | ja | heute `adult` |
| `senior` | 23 | 10×9 | 8×8 | 5 | 24 | ja | ja | ja | ×0,95 |

`PS.Life`:

- `metrics(c)`
- `spawn(S, spec, at)`: `spec` = `{ stage, look, voice?, name?, fam?, home?, reason? }`, gibt eine Figur oder `null` zurück. Grund in `charSpawned`: `at.reason`, sonst `spec.reason`, sonst `editor`. `null` kommt bei 24 Figuren insgesamt oder 8 im Zielort (`PS.LIMITS`, KW3). Die Bildtafel-Kachel wackelt dann.
- `setStage(S, c, stage)`: sendet `charStageChanged` und gleicht Maße und Stimme an.
- `rel(S, a, b)`: Freundschaft 0..100 in `S.rel['a|b']`, IDs sortiert.
- `bump(S, a, b, d)` sendet `relChanged`. Freundschaft sinkt nie (01 `miteinander`).
- `hearts(S, a, b)` = ⌊rel/20⌋, also 0–5 Herzen.
- `family(S, c)`: alle mit gleichem `home` und alle aus `fam`.
- `setHome(S, c, loc)` (KW5): `loc` ist eine Orts-ID, `null` macht die Figur zum Gast. Sendet `homeChanged`. Zum selben Zuhause zählt die ganze Ortsgruppe (Unterräume, §4.12).
- **Ablage (KW7)**: `S.away = [{ rec, reason, since, returnAt? }]`, höchstens 24 Einträge. `rec` ist der vollständige Figur-Datensatz wie im Spielstand: Aussehen, Herzen in `S.rel` (bleiben stehen), `ext` (Eigenschaften) und `item`.
  - `leave(S, c, reason, opts)`: Die Figur geht zur Haustür bzw. zum `entry`, winkt und kommt dann in die Ablage.
  - `remove(S, id, reason)`: sofort, ohne Weg. Gründe: `auszug`, `heimweg`, `arbeit`, `kita`, `besuch-ende`, `ausflug`. Sendet `charRemoved` und `charAway`.
  - `recall(S, id, at)` holt eine Figur zurück: Sie kommt durch die Tür herein, sendet `charSpawned` (Grund `zurueck`), Grenzen gelten. Gibt die Figur oder `null` zurück.
  - `sendAway(S, c, { reason, until })`: `leave` plus automatische Rückkehr. `until` ist `{ day, h }` oder eine Spielzeit. Der Kern ruft `recall` dann selbst und sendet `charReturned`. Dafür gibt es das für `berufe` (Arbeit) und `kita` (ohne eigenen Ort).
  - **Gelöscht wird nie.** Ist die Ablage voll, entfällt zuerst der älteste Eintrag mit Grund `heimweg` oder `besuch-ende` einer Figur, die nie hier gewohnt hat. Bestehen alle 24 Einträge aus Auszügen, wird ein weiteres `leave` abgelehnt: Die Figur bleibt, und das Elternmenü zeigt das an.
  - `away(S)` liefert die Ablage, zum Beispiel für das Familienbuch.

**Älterwerden** gehört dem Pack `wachsen`. Der Kern liefert nur `S.day` und `c.born`. **Elternentscheid: standardmäßig aus.** Schalter im Elternmenü. Unabhängig davon wächst ein neugeborenes Baby immer zum Kleinkind (01 `wachsen`).

**Tragen.** `PS.Sim.attach(S, wer, an, {dx, dy, seat?})` und `detach(S, wer)` setzen den Modus `carried`.

- `an` ist eine Figur (Baby auf dem Arm, Huckepack), ein Tier oder **ein Objekt mit `seats`**: Insassen im Auto, Kind auf dem Fahrrad.
- Die getragene Entität folgt ihrem Halter, reist mit ihm (auch über `moveVia`, §4.12) und wird direkt nach ihm gezeichnet. Bei Objekten mit Pose `behind` wird sie vor ihm gezeichnet.

**Daten für den Figuren-Editor.** `PS.R.looks` enthält `skin[]`, `hair[]`, `hairStyle{}`, `eyes{}`, `accessory{}` und `outfits[]`. Packs ergänzen Einträge, der Editor liest nur die Registry. Die Startfamilie (Mama, Papa, Kind) legt `00-grundhaus` in `newGame` an. Ihre IDs bleiben `mama`, `papa`, `kind`.

### 4.11 Tiere · *geändert (2. Fassung): Grenze 12 gesamt / 6 je Ort*

`S.cat` wird zu `S.pets[]`: `{ id, species, loc, level, x, y, dir, mode, look: {color}, ext }`. Die Zustandsmaschine aus `updateCat` wird generisch und arbeitet mit diesen Modi: `sit`, `walk`, `sleep`, `hop`, `held`, `fall`, `follow`, `carried`.

```js
species: {
  hund: { w: 14, h: 10, holdH: 9, speed: 32, bed: 'haustiere:hundekorb', food: 'haustiere:napf',
          draw(S, pet) {}, box(pet) { return null; },
          decide(S, pet, ctx) { return null; },   // optional: eigenes Ziel {kind:'goto'|'sleep'|'follow', …}
          tap(S, pet) {}, sounds: { tap: 'haustiere:wuff', pickup: 'haustiere:wuff' } },
}
```

`PS.Pets.spawn(S, species, at)` (Grenzen `PS.LIMITS.pets = 12` gesamt und `petsPerLoc = 6`, damit `haustiere` und `bauernhof` Platz haben) und `remove`. Tiere haben wie Figuren ein Feld `home`. Die Katze ist danach eine Tierart im Pack `01-katze`. Ihre ID bleibt `katze`.

### 4.12 Orte, Reisen, Kamera · *geändert (2. Fassung): `group`, `hotspots`, Portale (KW4), Gruppenreise, grobe Simulation (KW3)*

Ein Ort beschreibt Geometrie und Hintergrund. Der Kern macht daraus ein Ortsobjekt `L` mit Methoden. Alles, was heute `PS.W` heißt, wird zu `L` des Ortes, in dem sich das Ding befindet: `PS.Loc.of(e)` bzw. `PS.Loc.get(id)`.

```js
locations: [{
  id: 'spielplatz', icon: { rows: [], pal: {} }, order: 20,
  group: null,                           // KW3: Unterräume tragen die Gruppe ihres Hauptorts, z. B. 'zuhause'
  hotspots: [],                          // feste Stellen ohne Objekt: [{ id, level, x0, x1, y0, y1, tags: ['haustuer'] }]
  width: 420, fitW: 320,                 // Weltbreite; so viel soll mindestens ins Bild
  levels: [{ floorY: 190, ceilY: null, walk: [6, 414] }],   // Ebene 0 = Boden; ceilY null = draußen
  stairs: [],                            // [{ id, a: {level, x}, b: {level, x}, len }]
  rooms: [],                             // wie heute W.ROOMS: {id, level, x0, x1, paper, paper2, pattern, floor}
  entry: { level: 0, x: 8 },             // hier kommt man an und geht weg
  outdoor: true, sky: true,              // Himmel zeichnen, Wetter sichtbar
  isOutdoor(x, y) { return true; },      // für Regen, Schnee, Licht
  landing(x, y) { return null; },        // optional: wohin fällt Losgelassenes ({level, x}), sonst Ebene 0
  tapTarget(x, y) { return null; },      // optional: Boden-Tipp → {level, x}
  dropRange(level, w) { return null; },  // optional: [minX, maxX] für Möbel
  ground(x) { return 190; }, roofLine: null,   // Geometrie für Effekte (Schnee aufs Dach)
  backdrop(A, S, view) {},               // statischer Hintergrund → wird pro Ort zwischengespeichert
  backdropDyn(A, S, view) {},            // bewegter Hintergrund (Wasser, Rauch)
  night(A, S, view, dark) {},            // optional; Standard: Zimmer ohne Licht dunkel, draußen abgedunkelt
  ambient: 'park',                       // Name aus ambients (Ton)
}],
```

- **Methoden von `L`:**
  - `route(l0,x0,l1,x1)`: allgemein über einen Treppen-Graphen (Breitensuche über die Ebenen)
  - `distance`, `clampX`, `floorY(level)`, `stairPos(stair, t)`
  - `objRect(o)`, `roomAt(level, x)`, `isFree(level, x, w)`
  - `landing`, `tapTarget`, `dropRange`, `isOutdoor`
- **Das heutige Haus** zieht samt Geometrie aus `world.js` und den Zeichnern `drawGround`, `drawHouse`, `drawDoors` und `drawStairs` als Ort `zuhause` nach `00-grundhaus`. `PS.Loc.home = 'zuhause'`. Die heutige Logik von `landing`, `insideHouse` und Boden-Tipp wird zu dessen `landing`, `isOutdoor` und `tapTarget`. `PS.W` bleibt nur übergangsweise als Alias auf `zuhause`. Ein Vertragstest verbietet `PS.W` in allen Packs außer `grundhaus`.
- **Entitäten** bekommen `loc`. Das gilt auch für Partikel: `PS.Sim.puff(S, loc, kind, x, y, n, opts)`. Simuliert werden alle Orte, gezeichnet wird nur `view.loc`.
- **Reisen**:
  - `PS.Sim.Cmd.travel(S, e, to)` läuft so ab: zum `entry` gehen, Modus `travel` (unsichtbar, `travelTime` Standard 3 s, Filter `travelAllowed`), am `entry` des Ziels erscheinen.
  - Dabei sendet der Kern `travelStart`, `locationLeave` und `locationEnter`.
  - `walkTo` über Ortsgrenzen hinweg setzt eine Reise davor.
  - Autonome Ausflüge sind Aktionen der Orts-Packs, z. B. `spielplatz:hingehen`. Nach Hause bringt alle `kern:heimweh`.
  - Elterneinstellung im Kern: „Figuren machen allein Ausflüge“, an/aus.
- **Kamera**:
  - Die Ansicht merkt sich `view.loc` und je Ort ein eigenes `camX`.
  - Die Begrenzung ergibt sich aus `L.width`, die Rastergröße aus `L.fitW` (heute `PS.FIT_W`).
  - `PS.UI.showLocation(loc)` blendet kurz ab und sendet `viewChanged`.
  - Reist eine Figur, die das Kind selbst geschickt hat, schwenkt die Ansicht mit. Bei autonomen Reisen blinkt nur der Ortsknopf.
- **Ortsleiste**: Sie erscheint, sobald mindestens 2 Orte registriert sind, als senkrechte Knopfreihe links mit Ortssymbolen. Sie beginnt unterhalb der Figurenanzeige oben links. Unter jedem Knopf zeigen kleine Punkte, wie viele Figuren dort sind.
  - Antippen: dorthin schauen.
  - Figur oder Tier auf den Knopf ziehen: dorthin schicken.
  - Mit nur einem Ort bleibt das Bild exakt wie heute.
  - **Ohne Blättern (Entscheidung 3, Kern-Rest):** Bis 7 Ortsgruppen stehen alle mit Abstand 20 da, 8 eng mit Abstand 18 (die Punkte stehen dann rechts neben dem Knopf). Ab 9 Gruppen höchstens 7 Knöpfe: Zuhause zuerst, dann die zuletzt besuchten Gruppen auf festen Plätzen (eine neu besuchte nimmt den Platz der am längsten nicht besuchten, die anderen Knöpfe rücken nicht), als letzter Knopf die **Landkarte**. Sie wackelt, wenn jemand von selbst in eine Gruppe reist, die nicht in der Leiste steht.
  - **Landkarte:** Bildtafel (zwei Reihen) mit allen Ortsgruppen als große Bilder (Ortssymbol 4-fach auf Himmel oder festem Grund, Punkte für die Figuren dort, der angezeigte Ort gelb umrandet). Antippen zeigt den Ort wie die Leiste. Eine Figur oder ein Tier auf die Landkarte ziehen öffnet sie zum Schicken: Antippen schickt dorthin. `PS.UI.openMap({ send? })` öffnet sie (Tests, Debug).
  - **Gruppen (KW3)**: Orte mit gleichem `group` teilen sich einen Knopf (Unterräume von „Zuhause“). Antippen führt zum Hauptort. Erneutes Antippen wechselt durch die Unterräume (Muster „Durchwechseln“).
- **Hotspots**: Feste Stellen eines Ortes, die kein Objekt sind. `zuhause` hat `haustuer` und `gartentuer`. Antippen sendet `hotspotTapped`. Eine Figur, die dort losgelassen wird, löst `charDropped` mit `onHotspot` aus. So funktioniert „Figur auf die Haustür ziehen = ausziehen“ (01 `familien-editor`), ohne das Grundhaus zu ändern.
- **Portale (KW4)**:
  - `Cmd.travel(S, e, to, { via, arriveAt, dur })`:
    - `via`: Objekt-ID im aktuellen Ort, also Leiter, Tür oder Auto. Die Figur geht zu dessen Platz statt zum `entry`.
    - `arriveAt`: Objekt-ID im Zielort. Dort taucht sie auf, sonst am `entry`.
  - Ein Typ mit `portal: { to, arriveAt, dur }` (Kurzform `use.travel`) wird zum Portal. Hat das Kind eine Figur ausgewählt, löst Antippen die Reise aus. Ebenso, wenn das Kind eine Figur auf das Portal fallen lässt.
  - `portal.pick: true` heißt, das Ziel wählt das Pack zur Laufzeit, z. B. das Auto über eine Bildtafel mit Ort-Bildern.
  - `PS.Sim.travelGroup(S, ids, to, { via, arriveAt, moveVia, dur })`: Alle reisen gemeinsam. Mit `moveVia: true` wechselt auch das `via`-Objekt den Ort, an `arriveAt` oder `entry` (Auto mit Insassen über `seats`). Während der Reise sendet der Kern `travelStart` mit `via`. Damit zeigt `fahrzeuge` sein Fahrt-Zwischenspiel als UI-Modus.
  - **Ortsgraph**: Kanten sind Portale und die „Straße“ zwischen den `entry`-Punkten der Hauptorte. `walkTo` in einen anderen Ort sucht den Weg mit Breitensuche (bei 16 Orten billig).
- **Grenzen und grobe Simulation (KW3)**:
  - Höchstens 40 Orte aus Packs (hd-10; plan/10: 32, Kernpflege: 24, vorher 16), 24 Figuren insgesamt und 8 je Ort.
  - Eine Reise in einen vollen Ort wird über `travelAllowed` freundlich abgelehnt: Die Figur winkt und bleibt. Kein Fehlerton.
  - Orte, die nicht angezeigt werden (`S._viewLoc` ist ein Laufzeitfeld, die UI setzt es), rechnet der Kern nur alle 0,5 s mit gesammeltem `dt`. Dort gibt es keine Partikel, keine Töne, keine `fx` und keine Plapper-Stimmen.
  - `PS.Sim.isVisible(S, loc)` sagt Packs, ob sie Effekte erzeugen sollen.
  - In Tests ist `_viewLoc` fest. So bleibt die Simulation deterministisch.

### 4.13 Kalender, Jahreszeit, Wetter · *geändert (2. Fassung): Zeittempo (KW8), Uhrzeit, Wochentag, 8 Tage je Jahreszeit*

- `S.day` (ganze Zahl, Start 0) und `S.clock` (0..1, Länge `PS.Cal.DAY_SECONDS = 480`). Der Kern zählt `day` hoch, wenn `clock` über 0 läuft, auch durch `toggleDay` von Nacht auf Morgen.
- `PS.Cal`:
  - `daylight(S)`: das heutige `Sim.daylight`, bleibt als Alias erhalten
  - `phase(S)`
  - `time(S)` → `{ h, m }` nach der Tabelle in 01 `uhr` (0–0,70 ≙ 7–19 Uhr usw.). Der Kern rechnet das, damit `berufe`, `kita` und `uhr` dieselbe Uhrzeit benutzen. `at(S, h, m)` → das passende `clock`.
  - `weekday(S)` → 0..6 (0 = Montag) = `(day + S.weekOffset) % 7`. Ein neues Spiel beginnt am Montag.
  - `isWorkday(S)` → Montag bis Freitag. Samstag und Sonntag sind Wochenende. Elternentscheid: Arbeit und Kita an **5 von 7 Spieltagen**, abschaltbar in den Einstellungen von `berufe` und `kita`.
  - `season(S)`: `fruehling`/`sommer`/`herbst`/`winter`. **Elternentscheid: Standard alle 8 Spieltage** (eine Jahreszeit ≈ 1 Stunde, ein Jahr ≈ 4 Stunden Spielzeit). Die Kern-Einstellung „Jahreszeiten“ kennt `8 Tage` und `wie draußen`. Bei „wie draußen“ setzt die UI beim neuen Spiel und nach jedem Laden `S.seasonOffset` aus dem Gerätedatum, nicht die Logik.
- **Zeittempo (KW8)**: `S.speed` ∈ {0, 1, 2, 3}. `uhr` wechselt 1 → 3 → 0. Eltern können „schnell = ×2“ wählen. `PS.Time.set(S, v)` sendet `speedChanged`.
  - **Spielzeit** (`dt × speed`, ausgeführt in Teilschritten ≤ 0,1 s) treibt `clock`/`day`, Verfall und Erholung der Bedürfnisse, den Fortschritt beim Benutzen, `busy`, die Reisedauer, Abklingzeiten, die autonome Entscheidung und das Herumstreunen der Tiere, Zustände, `S.gameTime` sowie `tick(S, dt)` und `tickSlow` der Packs.
  - **Echte Zeit** treibt `S.time` (Animationen, Zeichnen), Partikel, Fallen und Hüpfen, Tragen, Antippen und Töne. Außerdem das Laufen auf einem Weg, den das Kind befohlen hat (`goal.fromUser`, mit `max(1, speed)`). So geht eine Figur auch in der Pause dorthin, wo das Kind sie hinschickt.
  - Gespeichert wird in der Pause wie sonst. `S.speed` selbst wird nicht gespeichert: Nach dem Laden läuft das Spiel normal, damit ein Kind kein „eingefrorenes“ Spiel vorfindet.
- `S.env = { weather: 'klar', intensity: 0, temp: 18 }`. Lesen: `PS.Env.weather(S)` und `temp(S)`. **Schreiben darf nur das Wetter-Pack**, über `PS.Env.setWeather(S, kind, intensity)`. Das sendet `weatherChange`.
- Wetterarten: `klar`, `wolkig`, `regen`, `schnee`, `wind`. Keine Gewitter, damit sich niemand fürchtet. Ohne Wetter-Pack bleibt es immer `klar`. Packs lesen das Wetter also ohne Abhängigkeit. Den Wandkalender mit Bildchen (Torte, Fest) über den Wochentag-Perlen hält `wetter`. Andere lesen ihn über `PS.Packs.api('wetter')`.
- **Themenfarben**: `00-grundhaus` und der Himmel zeichnen Gras, Laub, Boden und Himmel über `A.theme('laub', C.green)`. Das Jahreszeiten-Pack setzt `PS.Theme.set('wetter', { laub: '#e8a33c', gras: … })`. Bei mehreren Setzern gewinnt die Aktivierungsreihenfolge. Festgelegte Schlüssel: `gras`, `grasDunkel`, `grasHell`, `laub`, `laubDunkel`, `laubHell`, `boden`, `himmelOben`, `himmelUnten`, `dach`.

### 4.14 Spielstand · *geändert (2. Fassung): `home`, `cond`, `itemData`, `away`, `weekOffset`, `gameTime`*

- **Wo Pack-Daten liegen**, in dieser Reihenfolge der Wahl:
  1. Daten pro Objekt in `o.state` mit `persist`
  2. pro Figur in `c.ext[id]`, pro Tier in `pet.ext[id]`
  3. packweit in `S.ext[id]`

  Alles JSON-rein, je Pack höchstens **20 KB** serialisiert. Der Kern speichert `ext` vollständig mit. Das Pack schreibt keinen eigenen Serialisierer.
- **Format v2** (Schlüssel `puppenstube.spielstand.v1` bleibt; das Format steht in `v`):

```json
{ "spiel": "puppenstube", "v": 2, "gespeichert": "…", "api": 2,
  "packs": { "grundhaus": 1, "katze": 1, "planschbecken": 1 },
  "zeit": { "clock": 0.42, "day": 17, "time": 8123.4, "gameTime": 8000.1, "seasonOffset": 0, "weekOffset": 0 },
  "env": { "weather": "klar", "intensity": 0, "temp": 18 }, "view": { "loc": "zuhause" },
  "chars": [{ "id": "mama", "stage": "erwachsen", "born": -30, "look": {}, "voice": {}, "fam": {}, "home": "zuhause",
              "loc": "zuhause", "level": 0, "x": 90, "needs": {}, "item": null, "itemData": null,
              "cond": { "schnupfen:schniefig": { "bis": 8300, "punkte": 1 } }, "ext": {} }],
  "away": [{ "rec": { "id": "c7", "stage": "kind", "home": null, "…": "…" }, "reason": "heimweg", "since": 7900 }],
  "pets": [{ "id": "katze", "species": "katze", "home": "zuhause", "loc": "zuhause", "level": 0, "x": 176, "look": {}, "ext": {} }],
  "objects": [{ "id": "herd", "type": "stove", "loc": "zuhause", "level": 0, "x": 64, "state": { "on": false }, "ext": {} }],
  "rel": { "mama|papa": { "f": 80, "kind": "paar" } },
  "ext": { "planschbecken": { "platscher": 12 } },
  "orphans": { "objects": [], "pets": [], "needs": {} } }
```

- **Laden** (`PS.Save.apply`):
  1. Ein v1-Stand wird von `migrate1to2` umgebaut: Figuren über `mama/papa/kind` auf die Startfamilie, Objekte über ihre IDs auf die Platzierungen von `grundhaus`, `cat` zu `pets[0]`. Vorher wird der Rohstand einmal unter `…v1.vor-v2` gesichert.
  2. Alle Werte werden wie heute mit `num()` begrenzt, Orte und Ebenen über `L` geprüft.
  3. Objekte mit unbekanntem Typ wandern nach `orphans.objects`, es sei denn, sie haben `base`. Unbekannte Tierarten wandern nach `orphans.pets`. Werte unbekannter Bedürfnisse gehen nach `orphans.needs[charId]`. Verwaiste Einträge werden unverändert zurückgeschrieben und wiederbelebt, sobald ihr Pack wieder da ist. Für unbekannte Zustände in `cond`, unbekannte Hand-Dinge in `item` und unbekannte Orte in `home` oder `loc` gilt dasselbe: Sie bleiben im Datensatz, wirken aber nicht. Figuren in unbekannten Orten stehen am `entry` von `zuhause`, ihr gespeichertes `loc` bleibt erhalten.
  4. `S.ext[id]`: Für aktive Packs gilt `save.sanitize(raw, gespeicherteVersion, S)`. Wirft das, wird mit `sanitize(undefined, 0, S)` neu begonnen. Daten unbekannter Packs bleiben unangetastet. Bei Neustart ruft der Kern ebenfalls `sanitize(undefined, 0, S)` auf. Damit ist `sanitize` auch der Initialisierer.
  5. Packs, die neu sind, bekommen ihre Platzierungen und dann `added(S)`. Danach rufen alle `loaded(S)` auf, und der Kern sendet `stateLoaded`.
- **Versionsregel**: `version` wird nur erhöht, wenn sich die Form der Daten ändert, und `sanitize` kann jede ältere Version lesen. Herunterstufen wird nicht unterstützt (bestmöglich gesäubert).
- Die Regel in 03 §7 („`v: 1` bleibt“) gilt nur für den Monolithen vor `core-v2`. Ab `core-v2` gilt v2 mit Migration. Pack-Agenten fassen `v` nie an.
- **Testpflicht** (Kap. 8): Jede Welle legt einen Fixture-Spielstand ab. Alle späteren Fassungen müssen alle Fixtures laden.
- **Einstellungen**: `PS.Settings.get(packId, key)` und `set(…)`, gespeichert in `puppenstube.einstellungen.v1` unter `packs[packId]`. Ist nichts gespeichert, liefert `get` den `default` aus `ui.settings`. Das gilt auch unter Node.

### 4.15 Ton · *geändert (2. Fassung): Namensschema nach 03 §4.3*

`audio.js` bekommt einen Registrierungsweg, damit Packs die Datei nicht ändern müssen:

```js
sounds: { 'planschbecken:pool_splash'(A, c, d, t, p, v) { return A.N(c, d, t, { … }); } },   // Rückgabe: Endzeit
loops:  { 'wetter:regen': { start(A, c, d) { return function stop() {}; } } },
ambients: { park: { day: [['spielplatz:spatz', 1], ['bird', 2]], night: [['cricket', 1]], gap: [4, 12] } },
```

- `A` = `PS.audio.synth` = `{ T, N, VO, filt, noiseBuf, curve, env, rnd }`. Das sind die heute privaten Helfer von `audio.js`, unverändert offengelegt.
- Die Registry leitet weiter an `PS.audio.define(name, fn)`, `defineLoop` und `defineAmbient`.
- `PS.audio.has(name)`: Ein Vertragstest prüft, dass jedes `sfx`/`endSfx` existiert.
- **Aus der Logik** spielt man Klänge über `PS.Sim.sfx(name, opts)`, `PS.Sim.loop(name, on)` und `PS.Sim.say(c, mood, n)`. `PS.Sim.sfx` ist der in 03 §4.3 genannte Weg über `PS.hooks.sfx`, nur kürzer. Unter Node machen alle drei nichts. In Orten, die nicht angezeigt werden, schweigen sie (§4.12). Mit `opts.at` (Entität oder Ort) entscheidet der Kern das selbst.
- Die Ambient-Untermalung wählt der Kern nach dem angezeigten Ort und nach Tag oder Nacht. Orte ohne `L.ambient` belegt der Filter `ambient` (Pack `natur`: Vogelstimmen und Natur), sonst gilt der Kern-Standard.
- Das Radio wird ein Loop `radio` von `grundhaus`. `PS.hooks.radio` fällt weg.
- Grenze: höchstens 2 gleichzeitige Loops (`MAX_ACTIVE` bleibt bei 24).

### 4.16 Bedienung für Kinder, Elternmenü · *geändert (2. Fassung): Bildschirm-Aufteilung nach 01 §2.3/E7, HUD (KW11), Ablageziele, Bildtafel nur antippen*

Kinder sehen nur Bilder. Text gibt es ausschließlich im Elternmenü.

**Bildschirm-Aufteilung** (01 §2.3, Entscheidung E7; logische Pixel, alles hängt an `V.viewW`/`V.H`):

| Bereich | Inhalt | Besitzer |
|---|---|---|
| oben links (bis ≈ 100 px) | ausgewählte Figur: Kopf, Bedürfnisse, Gefühlssymbol (`moods.icon`), dazu Einträge `ui.selHud` | Kern; Einträge: `gefuehle`, `charakter` |
| oben Mitte (≤ 60 px, KW11) | Uhr und Münzstapel, nur Anzeigen mit `tap` | `uhr` (≈ 32 px), `geld` (≈ 28 px) über `ui.hud` |
| oben rechts | Knöpfe Tag/Nacht, Ton, Kamera, Musik (Note) | Kern, Kern, `album`, `musik-ruhig` (seit `musik/knopf`) |
| unten links | Knöpfe Kiste, Familienbuch | `einrichten`, `familien-editor` |
| unten rechts | Zahnrad (1,5 s halten) | Kern |
| links | Ortsleiste ab 2 Orten, unterhalb der Figurenanzeige | Kern |

**Knopf-Budget**:

- Kinder-Knöpfe: höchstens 5, also 3 oben rechts und 2 unten links. Das Zahnrad ist der Elternknopf, die Anzeigen oben Mitte sind keine Knöpfe (E7).
- Die Plätze sind **fest vergeben**: `album` (Kamera), `musik-ruhig` (Note, seit `musik/knopf`), `einrichten` (Kiste), `familien-editor` (Buch). Andere Packs bekommen keine Kinder-Knöpfe, ihre Bedienung liegt in Dingen der Welt. Ein Knopf an einem nicht vergebenen Platz lehnt der Vertragstest ab.
- Der Vollbild-Knopf wandert als Eintrag `kern:vollbild` ins Elternmenü.
- Knöpfe messen 16×17 px (`uiButton`), haben eine Trefferfläche von 20×21 px und stehen 20 px auseinander (03 §5.3).

```js
ui: {
  buttons: [{ id: 'einrichten:kiste', slot: 'unten-links', order: 10, icon: 'einrichten:kiste',
              visible(S, V) { return true; }, active(S, V) { return false; }, press(S, V) {},
              drop(S, V, carried) { return false; } }],   // Ablageziel: getragenes Ding/Figur losgelassen; true = erledigt
  hud: [{ id: 'uhr:anzeige', area: 'mitte', w: 32, order: 10, draw(A, S, V, x, y) {}, tap(S, V) {} }],   // Summe w ≤ 60
  selHud: [{ id: 'charakter:sterne', w: 12, order: 20, draw(A, S, c, x, y) {} }],   // neben den Bedürfnissen
  modes: { 'einrichten:modus': { enter(S) {}, exit(S) {}, down(p) { return false; }, move(p) {}, up(p) {},
                                 draw(g, S, V) {}, blocksWorld: false } },
  parentMenu: [{ id: 'wachsen:zuruecksetzen', label: 'Alle wieder jung machen', order: 50,
                 danger: true, confirm: 'Wirklich? Noch einmal tippen', run(S) { return 'Erledigt.'; } }],
  settings: { tempo: { label: 'Älterwerden', type: 'choice', choices: [['aus', 'Aus'], ['langsam', 'Langsam']],
                       default: 'aus' } },
}
```

- **Knopfplätze** (`slot`): `oben-rechts` und `unten-links`, belegt wie in der Tabelle oben. Symbole sind 7×7-Icons. Ein Knopf mit `drop` ist beim Tragen ein großzügiges Ablageziel. Beispiel: ein Ding in die Kiste ziehen räumt es weg (03 §5.5). Gleiches gilt für die Ortsknöpfe (Figur schicken).
- **HUD oben Mitte (KW11)**: Der Kern ordnet die Einträge nach `order` und zentriert sie. Ist die Summe von `w` größer als 60, lehnt der Vertragstest das ab. `tap` ist eine Anzeige-Reaktion (Tempo wechseln, Sparschwein grunzt), kein Menü.
- **Modus-Stapel**:
  - `PS.UI.pushMode(id)` und `popMode()`.
  - Der oberste Modus bekommt Fingerereignisse zuerst. Gibt `down` `true` zurück, ist das Ereignis verbraucht.
  - Mit `blocksWorld: true` gibt es kein Tragen und kein Antippen der Welt.
  - Ein Zurück-Knopf (Pfeil) erscheint automatisch.
- **Bildtafel** (Kern-Widget, gemeinsam für Möbelkiste, Familienbuch, Kostüme, Fotos und Fahrziele):
  - Aufruf `PS.UI.panel.open({ id, tabs: [{ icon, items: [{ id, draw(A, x, y, w, h), tap(S), dim?, badge? }] }], tab?, rows?, stay? })`.
  - Kacheln 48×44 px, eine Reihe Bild-Reiter. **Zwei Kachelreihen** (Entscheidung 16), sobald ein Reiter mehr Kacheln hat als eine Reihe fasst (Möbelkiste, Landkarte); `rows: 1` oder `2` legt es fest. Eine Seite fasst Spalten × Reihen, Reihe für Reihe gefüllt. Die Höhe bleibt beim Reiterwechsel gleich. Mit zwei Reihen reicht die Tafel über die Bildmitte; unten bleiben die Knöpfe frei.
  - Wischen blättert, Tippen wählt. Zu geht sie über denselben Knopf oder ein Tippen außerhalb.
  - **Aus der Tafel herausziehen geht nicht** (03 §5.5). Ein gewähltes Ding fällt mit `sparkle` in die Mitte der Ansicht.
  - `dim` zeigt eine Kachel blass, etwa wenn die Münzen nicht reichen. `badge` zeichnet z. B. den Preis als Münzstapel.
  - Die Bildtafel und das Miteinander-Rad (`miteinander`, eine Ebene) sind die einzigen Auswahlformen für Kinder.
- **Elternmenü**:
  - Der Kern erzeugt es aus Registry-Einträgen (`61-eltern.js`). Die heutigen Einträge (Weiterspielen, Aufräumen, Sichern, Laden, Neues Spiel) werden Einträge von `kern`. Neu kommt `Vollbild` dazu.
  - **Nach Pack gruppiert (Entscheidung 11, Kern-Rest):** oben die Kern-Einträge, darunter „Allgemein“ (Kern-Einstellungen), dann je Pack ein Abschnitt mit dem Pack-Titel als Überschrift: seine Einträge (`ui.parentMenu`, gefährliche zuletzt) und Einstellungen. Präfixe wie „Uhr: …“ in `label` sind damit unnötig. `danger` oder `confirm`: zwei Tipps, dazwischen steht `confirm` (sonst „Wirklich? Noch einmal tippen“) im Knopf. Die Rückmeldung erscheint im Abschnitt, in dem getippt wurde. `PS.Eltern.model().sections` = `[{ pack, title, items, settings }]`.
  - Weitere Kern-Einstellungen: „Jahreszeiten: alle 8 Tage / wie draußen“, „Figuren machen allein Ausflüge“, „Sparmodus“.
  - Dazu kommen: ein Abschnitt „Einstellungen“ aus allen `settings`, ein Abschnitt „Inhalte“ zum Abschalten (`canDisable`) und eine Info-Zeile mit Packs, Versionen und Quarantäne-Fehlern.
  - `shell.html` enthält nur den leeren Container.

### 4.17 Partikel, Symbole, Themenfarben

- `particles: { 'planschbecken:tropfen'(A, p, x, y) {} }`. Kerntypen (heart, zzz, sparkle …) bleiben im `switch`. Unbekannte Arten werden in der Registry nachgeschlagen.
- Ein Partikel zeichnet höchstens 3 Rechtecke. Je `puff` höchstens 12 Partikel. **Insgesamt höchstens 200** (heute 220), und zwar über alle Orte.
- Dauereffekte wie Regen oder Schnee benutzen **keine Partikel**. Sie arbeiten mit einem eigenen, fest großen Puffer (`Float32Array`, höchstens 150 Tropfen) in einem Render-Hook.
- `icons: { name: { rows: [7 Strings à 7], pal: {} } }` dienen als Bedürfnis-, Orts- und Knopfsymbole.
- Themenfarben siehe 4.13. Eigene Farben definiert ein Pack lokal. Sie sollen aus `PS.C` gemischt sein (`U.mix`), damit der Stil zusammenpasst.

### 4.18 Zusammenspiel zwischen Packs

- **Lesen** fremder Daten nur über `PS.Packs.api(id)`, nie direkt in `S.ext[fremd]`. Beispiel: `const w = PS.Packs.api('wachsen'); if (w && w.istSchwanger(S, c)) …`.
- **Reagieren** über Ereignisse. Werte fremder Packs **beeinflussen** nur über die Filter des Kerns.
- **Abhängigkeit**: `requires` nur, wenn das Pack ohne das andere sinnlos ist. Sonst `optional` und den Fall prüfen.
- **Tags** statt Typnamen: Das Kochen-Pack sucht `o.type` mit Tag `herd`, nicht `stove`. So funktioniert es auch mit Ersatzmöbeln.

### 4.19 Grenzen (`PS.LIMITS`) · *geändert (2. Fassung, KW3/E6)*

| Grenze | Wert |
|---|---|
| Orte (`locs`) | 40 aus Packs, dazu der Kern-Ort `zuhause` (hd-10: mit allen Packs 32 belegt; plan/10: 32; Kernpflege, §13: 24; R-Ende: 16) |
| Figuren gesamt (`chars`) / je Ort (`charsPerLoc`) | 24 / 8 |
| Figuren in der Ablage (`away`) | 24 |
| Tiere gesamt / je Ort | 12 / 6 |
| Objekte je Ort | 120 (Kernpflege, §13; vorher 80) |
| Partikel (über alle Orte) | 200 |
| Bedürfnisse | 6 |
| Zustände je Figur | 2 |
| Loops | 2 |
| Kinder-Knöpfe | 5 auf festen Plätzen (§4.16) |
| HUD oben Mitte | 60 px |
| `ext` je Pack | 20 KB |

Überschreitungen liefern `null` bzw. lehnen ab. Ein Kind-Feedback gibt es ohne Text: Das Symbol wackelt.

### 4.20 Hand-Dinge und Zusammenbringen · *neu (2. Fassung, KW1/KW2)*

```js
items: {
  'kochen:kuchen': {
    draw(x, y, dir) {},                       // an F.handR, höchstens 12 Rechtecke
    use: { ads: { hunger: 20 }, dur: 3, pose: 'eat', consume: true },   // optional: Benutzen aus der Hand
    wert: 3,                                  // KW10: Münzen am Verkaufsstand (PS.Wallet.value)
    skill: null,                              // optional: Benutzen übt
    objType: 'kochen:kuchenteller',           // optional: so wird es als Objekt abgestellt
    stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
  },
},
```

- **Kern-Funktionen**:
  - `PS.Sim.give(S, c, itemId, { data, from })` → `true`/`false`. Hat die Figur schon etwas in der Hand, wird das alte Ding über `objType` vor ihr abgestellt. Gibt es kein `objType`, lehnt `give` ab, und es funkelt freundlich. Es geht nichts verloren.
  - `PS.Sim.take(S, c)` → `{ id, data }` oder `null`.
  - `PS.Sim.putDown(S, c)`: als Objekt abstellen, falls `objType` existiert.
  - `PS.Sim.useItem(S, c)`: `busy` mit `item.use`. Die `ads` wirken über die Dauer. Am Ende sendet der Kern `itemUsed`, ruft gegebenenfalls `PS.Skills.practice` auf und entfernt das Ding bei `consume`.
  - Hand-Dinge reisen mit an andere Orte.
- **Zusammenbringen** (`Cmd.drop` prüft am Loslasspunkt in dieser Reihenfolge, großzügig nach 03 §5.2):
  1. andere Figur
  2. Tier
  3. Objekt mit `use`, `receive` oder `portal`
  4. Hotspot
  5. Knopf mit `drop`
  6. Boden

  Was jeweils passiert:
  - **Baby oder Kleinkind auf eine Figur ab `teen`** wird immer getragen (`attach`). Das ist nicht übernehmbar.
  - **Ein Ding-Objekt** (Tag `ding`) auf eine Figur: Das Objekt verschwindet funkelnd, die Figur bekommt `give` mit `type.item`. Hat das Ding `use`, benutzt sie es sofort (01 §2.3).
  - **Figur mit Hand-Ding auf eine andere Figur** = Geschenk: `give(S, b, take(S, a).id)`, `itemGiven`, Umarmung, `PS.Life.bump(+3)`.
  - **Figur auf ein Objekt**: zuerst `type.receive(S, o, c)`, etwa Verkaufsstand oder Spiegel. Gibt das `false` zurück, folgt das Portal, danach `use` wie heute.
  - **Sonst** sendet der Kern `charDropped` bzw. `petDropped` (übernehmbar, §4.9). Bleibt das Ereignis unübernommen, greift die Grundreaktion:
    - Figur auf Figur: beide umarmen sich (`kern:umarmen`, Herzen, `bump +2`).
    - Figur auf Tier: Streicheln.
    - Tier auf Figur: Das Tier setzt sich daneben und wird gestreichelt.
    - Hotspot: Funkeln.

### 4.21 Zustände · *neu (2. Fassung, Elternentscheid „etwas realistischer“)*

Ein Zustand ist ein milder, zeitlich begrenzter Status einer Figur mit Symbol, Dauer und Heilmitteln. Er wird wie ein Bedürfnis registriert und vom Integrator genehmigt. Der Kern kennt keinen einzelnen Zustand. Ein Beispiel ist „schniefig“ aus einem Pack: es heilt mit Tee und Bett.

```js
conditions: {
  'schnupfen:schniefig': {
    icon: 'schnupfen:taschentuch',            // 7×7; oben links und über dem Kopf wie ein Gefühl
    mood: { priority: 25, face: 'sad', babble: 'sleepy' },   // optional: wirkt wie eine Stimmung
    dauerMax: 480,                            // Spielsekunden, höchstens 1 Spieltag; danach von selbst vorbei
    needMods: { energy: 1.4, fun: 1.2 },      // Faktor auf den Verfall (nie unter min)
    walkMul: 0.85,
    fx: { every: 5, run(S, c) {} },           // Schniefen: Partikel und leiser Ton, nur im sichtbaren Ort
    cures: [{ itemTag: 'tee', punkte: 1 }, { objTag: 'bett', minSek: 20, punkte: 1 }],
    heiltBei: 2,                              // Punkte bis zur Heilung (Funkeln, conditionEnd 'geheilt')
    seek: true,                               // kern:zustand sucht Heilmittel (Band routine)
    stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
    chancePerDay: 0.05,                       // optional: Kern würfelt morgens (Elternschalter des Packs)
  },
},
```

- **Daten**: `c.cond[id] = { bis, punkte }`, gerechnet in `S.gameTime`. Höchstens 2 Zustände je Figur.
- **Funktionen**:
  - `PS.Life.addCondition(S, c, id, { dauer })` und `cureCondition(S, c, id)`
  - `hasCondition(S, c, id)` und `conditions(S, c)`
- **Heilmittel**: Der Kern vergibt die Punkte selbst. Er prüft dazu `objectUseEnd` (Tag des Objekts, Mindestzeit), `itemUsed` (Tag des Hand-Dings) und das Ende von `busy`.
- **Sicherheit**: Kein Zustand senkt Bedürfnisse unter `min` und keiner ist ansteckend. `dauerMax` beträgt höchstens 480. Das Kind kann jeden Zustand sofort heilen, indem es die Figur ins Bett zieht oder ihr Tee gibt. Der Vertragstest prüft das. Jedes Pack mit Zuständen bringt einen Elternschalter „aus“ mit.
- **Feuer** (Elternentscheid): Ein Lagerfeuer ist ein gewöhnlicher Objekttyp mit `state.brennt`, Feuerwehr-Pack. Es braucht keine Kernhilfe. Regeln:
  - Es steht nur draußen, ist höchstens 16×16 px groß und flackert langsamer als 2 Hz.
  - Es kann nichts entzünden.
  - Löschen geht über `use` oder Hand-Ding Schlauch.
  - Die Feuerwehr darf ein **leises, kurzes Martinshorn** spielen: höchstens 1,5 s lang, Spitze wie alle Töne höchstens 0,35 (03 §4.2). Das ist ein Elternentscheid aus 00.

### 4.22 Dienste für System-Packs · *neu (2. Fassung)*

Die Systeme Geld, Gefühle und Können werden von vielen Packs optional benutzt. Damit nicht jedes Pack `if (PS.Packs.api('geld'))` schreiben muss, stellt der Kern **drei Dienste mit neutralen Standardwerten** bereit (`04-dienste.js`).

- Genau ein Pack darf einen Dienst übernehmen: `provides: { wallet: impl }`. Ein zweiter Anbieter macht die Validierung scheitern.
- Verbraucher rufen immer den Dienst auf und nie direkt das Pack.

| Dienst | Funktionen | ohne Anbieter | Anbieter |
|---|---|---|---|
| `PS.Wallet` | `enabled(S)`, `balance(S)`, `canPay(S, n)`, `pay(S, n, { why })` → bool, `earn(S, n, { at, why })`, `price(typeId)`, `value(S, itemId, c)`, `wish(S, { type \| item })`, `sanft(S, n, { why })` → `'gratis'`/`'bezahlt'`/`'geschenkt'` (zahlt, wenn es reicht, sonst geschenkt; Kern-Rest) | alles gratis: `enabled` false, `canPay`/`pay` true, `earn` und `wish` tun nichts. `price` liest `catalog.price`, `value` liest `items.wert` durch den Filter `itemValue`. | `geld` (55); „Geld aus“ im Elternmenü schaltet auf neutral |
| `PS.Feelings` | `cause(S, c, art, { staerke, dauer, quelle })`, `current(S, c)` → `{ art, icon }` oder `null` | `cause` tut nichts, `current` liefert die Kern-Stimmung | `gefuehle` (35) |
| `PS.Skills` | `level(S, c, skill)` → 0..5, `has(S, c, trait)` → bool, `practice(S, c, skill, sek)` | `level` 0, `has` false. `practice` sendet trotzdem das Ereignis `practice`. | `charakter` (37) |

**Was die sieben System-Packs vom Kern bekommen** (nur Haken, die Logik bleibt im Pack):

| Pack (Nr) | Kern liefert | Pack veröffentlicht (`PS.Packs.api`) |
|---|---|---|
| `uhr` (54) | `PS.Cal.time/at/weekday/isWorkday`, `PS.Time.set`, `speedChanged`, HUD-Mitte | `uhrzeit(S)` (= `PS.Cal.time`), Tempo per Antippen, Wanduhr |
| `geld` (55) | Dienst `PS.Wallet`, `catalog.price`, `items.wert`, `receive` (Verkaufsstand), HUD-Mitte, Bildtafel mit `dim`/`badge` | `stand`, `verdienen`, `kannZahlen`, `bezahlen`, `wert` und den Wunschzettel |
| `gefuehle` (35) | Dienst `PS.Feelings`, `moods` mit `icon`/`priority`, `faces`, Kern-Ereignisse als Anlässe, Filter `actionScore`/`walkSpeed`, Gefühlssymbol oben links | `anlass`, `aktuell`, `symbol` |
| `miteinander` (36) | übernehmbares `charDropped`, `ring` an Aktionen (KW9), `Autonomy.runAction`, `PS.Life.rel/bump/hearts`, `relChanged` | Rad als UI-Modus, Grundaktionen mit `ring`, Herzreihen |
| `charakter` (37) | Dienst `PS.Skills`, Ereignis `practice` (aus `type.skill`, Tag `skill:*`, `action.skill`, `items.skill`), Filter `actionScore`/`walkSpeed`/`itemValue`, `ui.selHud` | `hat`, `stufe`, `ueben`, `wunsch`. Wünsche erfüllt es über `PS.Wallet.earn`. |
| `fahrzeuge` (18) | Portale mit `pick`, `travelGroup` mit `moveVia`, `seats`/`attach` an Objekte, `travelStart` mit `via`, Bildtafel mit Ort-Bildern | Auto, Räder und Bus. Die Fahrt-Szene ist ein UI-Modus. |
| `berufe` (34) | `PS.Cal.weekday/isWorkday`, `PS.Life.sendAway` mit Rückkehr, `PS.Wallet.earn`, `charLayers`, `c.home` | Job-Tafel, Arbeitstage (Standard 5/7, abschaltbar), Abzeichen. Mit `stadt` arbeitet die Figur dort (`walkTo` statt `sendAway`). |

## 5. Kern-Umbau (Welle 0): Fundament, parallele Spuren, Abschluss · *neu gegliedert (2. Fassung)*

Ziel ist größtmögliche Parallelität, weil Zeit knapp ist. Welle 0 hat drei Teile:

1. **Fundament R0–R3**: nacheinander, ein Kern-Agent, so klein wie möglich. Danach gilt:
   - Jede Kerndatei hat genau einen Besitzer.
   - Jeder Einstiegspunkt aus §4 existiert als Stub mit neutralem Verhalten.
2. **Fünf Spuren A–E**: parallel. Je Spur ein Agent, ein eigener Worktree und ein Zweig `core/<spur>`. Jeder Agent ändert nur die Dateien seiner Spur.
3. **R-Ende**: nacheinander. Merge in fester Reihenfolge, Vertragstests, Vorlage, Tag `core-v2`.

Kritischer Pfad: R0–R3 (4 Sitzungen), dann Spur A (5 Sitzungen), dann R-Ende (1–2 Sitzungen). Das sind etwa 11 Sitzungen statt 18 nacheinander.

**Prüfstand** (gilt in allen drei Teilen):

- **Zustands-Hash**: `U.seed(42)`, 10 Minuten simulieren, SHA-1 über `H.dump(S)`. `H.dump` ist kanonisches JSON von `S` ohne `_`-Felder und ohne Partikel. Er hängt bewusst **nicht** am Spielstandformat, damit Spur B ihn nicht verändert.
- **Zeichen-Hash**: Protokoll aller Aufrufe `fillStyle`/`fillRect`/`globalAlpha` bei festem `clock`, `time`, `camX` und `viewW`. Szenen: zuhause am Tag, zuhause bei Nacht, ein Posen-Bild. Gezeichnet wird **ohne die UI-Schicht** (`PS.Z.UI`), damit Spur C die Knöpfe neu ordnen darf.
- **Vergleichswerte** stehen in `test/fixtures/golden.json`. Das Fundament schreibt die Datei, danach ist sie bis R-Ende schreibgeschützt.
  - Eine Spur, die Verhalten absichtlich ändert, legt im selben Commit `test/fixtures/golden-<spur>.json` mit einer Begründung an.
  - Der Test akzeptiert jeden vorhandenen Vergleichswert.
  - R-Ende löscht die Spur-Dateien und schreibt `golden.json` neu. So konkurrieren keine zwei Spuren um eine Datei.
- **„Reine Verschiebung“** heißt: Beide Hashes stimmen mit `golden.json` überein.
- Ein Commit je Schritt. Ein Schritt über rund 400 geänderte Zeilen wird geteilt.

### 5.1 Fundament (nacheinander, ein Kern-Agent)

| # | Schritt | Größe | Abnahme |
|---|---|---|---|
| R0 | Sichern | ~30 | Stand von `master` committen, Tag `v0.1-monolith`, Hauptzweig `main`. `dist/` und `index.html` aus Git nehmen und in `.gitignore`. `package.json` ohne Abhängigkeiten (`"test": "node --test \"test/**/*.test.js\""`). `test/fixtures/save-v1.json` (5 min simuliert, serialisiert) aus dem **unveränderten** Spiel. Alle Tests grün. |
| R1 | Prüfstand | +450 | Seedbarer Zufall (mulberry32) in `U`, alle `Math.random` in sim/core ersetzt. `setTimeout` in `tapObj` raus, stattdessen verzögerter Klang über `S._later`. `render()` aus `main.js` als DOM-freies `PS.Render.frame(g, S, view)`. Harness mit vm-Kontext, `game()`, `run`, `check`, `dump` und Zähl-Kontext. Invarianten, beide Hashes, `PS.Debug` (#smoke/#fps), `tools/smoke/smoke.py` (mit `?stumm`, `--headed`). Baseline-Screenshots und `tools/smoke/baseline.json`. Gefundene Invariantenverletzungen beheben, dann `golden.json` schreiben. |
| R2 | Schnitt entlang der Spuren | ~0 netto, build +100 | Layout aus §3, Erkennungsregel in build.py und Harness, Optionen `--only/--exclude/--print-manifest/--budget`, `shell.html`. Die heutigen Dateien werden **mechanisch** zerlegt, sodass jede Zieldatei genau einer Spur gehört (Zuordnung unter dieser Tabelle). Querverweise laufen danach über `PS.*`-Namen statt über Closure-Variablen. **Beide Hashes gleich**, Manifest-Test grün. |
| R3 | Gerüst | +800 | Diese Dateien werden **fertig**: `01-ereignisse.js`, `02-packs.js`, `04-dienste.js` und `PS.LIMITS`. Alle übrigen Einstiegspunkte aus §4 entstehen **als Stub in der Datei ihres künftigen Besitzers**, mit JSDoc-Signatur und neutralem Verhalten (mehr unter dieser Tabelle). Dazu kommen die Delegationsnähte (5.2), ein Rahmen für die Vertragstests und `tools/check_ownership.py` mit den Spur- und Pack-Regeln. Tests siehe unten. Hashes gleich, Tag `kern-fundament`. |

**R2: Zerlegung der heutigen Dateien**

| heute | wird zu |
|---|---|
| `world.js` | `10-orte.js` (Geometrie) + `00-grundhaus/10-moebel.js` (`T`, `defaultObjects`) |
| `art.js` | `40-art.js` (Primitive, `drawObject`, Blasen), `41-figuren.js` (`drawChar`, Köpfe, Haare, `charBox`), `43-himmel.js` (Himmel, Nacht), `62-ui-zeichnen.js` (Knöpfe, Anzeigen), `00-grundhaus/10-moebel.js` (`DRAW`), `00-grundhaus/30-haus.js` (Boden, Tapeten, Haus, Treppe, Türen), `01-katze.js` (`drawCat`) |
| `sim.js` | `20-sim.js`, `21-autonomie.js` (`decide`), `11-kalender.js` (`daylight`), `23-tiere.js` (`updateCat`, Katzen-Befehle), `26-partikel.js` (`puff`, `updateParticles` + `drawParticles`) |
| `main.js` | `42-render.js` + `boot/main.js` |
| `ui.js` | `60-ui.js` |
| `save.js` | `50-save.js` |
| `audio.js` | `30-audio.js` |

**R3: Stubs**

- Neutrales Verhalten heißt: `null`/`false`/`[]` liefern, nichts tun oder den heutigen Code aufrufen. Beispiel: `PS.Loc.get('zuhause')` umhüllt die heutige Geometrie.
- Gestubbt werden:
  - `PS.Loc.*`, `Cmd.travel`
  - `PS.Sim.walkTo/busy/give/take/useItem/putDown/attach/isVisible/dropAt`
  - `PS.Life.*` inklusive Zustände, `PS.Pets.*`, `PS.World.*`
  - `PS.Cal.time/at/weekday/isWorkday/season`, `PS.Time.set/step`, `PS.Env.*`, `PS.Theme`
  - `PS.Render` mit den Schichten `PS.Z`
  - `PS.UI.panel/pushMode/showLocation`, `PS.Settings`
  - `PS.audio.define/has/synth/loop`
- Tests:
  - doppelte ID, `requires`-Kaskade, Zyklus, Topo-Ordnung
  - Quarantäne, strikter Modus
  - übernehmbare Ereignisse, Filter neutral
  - zweiter Dienst-Anbieter wird abgelehnt, Dienste sind ohne Anbieter neutral
  - **jeder Stub ist aufrufbar und wirft nicht**

### 5.2 Spuren (parallel)

Jede Spur hat einen Agenten. Er arbeitet in einem Worktree auf `core/<spur>` vom Tag `kern-fundament` aus und ändert **nur** seine Dateien. Tests der Spur liegen unter `test/core/<thema>.test.js`.

**Delegationsnähte** (legt R3 an): Code, der heute in der Datei einer Spur liegt, inhaltlich aber zu einer anderen gehört, ruft eine Funktion der anderen Spur auf. So muss keine Spur fremde Dateien anfassen.

| Stelle (Besitzer) | ruft | Besitzer der Funktion |
|---|---|---|
| `PS.Sim.update` (A) | `PS.Time.step(S, dt, tickOnce)` | E |
| `updateChar`, Modus `travel` (A) | `PS.Loc.tickTravel(S, e, dt)` | D |
| `updateChar`, Modus `carried` (A) | `PS.Life.tickCarried(S, e)` | E |
| `Cmd.drop` (A) | `PS.Sim.dropAt` in `25-dinge.js` | A |
| `Cmd.travel` (A) | `PS.Loc.travel` | D |
| `PS.Render.frame` (C) | `L.backdrop`, `drawSky`, `drawNight` | D |
| `PS.Render.frame` (C) | `PS.Art.drawObjects`, `drawActors` | A |
| `PS.Render.frame` (C) | `drawParticles` | C |
| UI-Treffertest (C) | `PS.Art.charBox`, `PS.Pets.box` | A, E |

| Spur | Dateien (Besitz) | setzt um | Abnahme | Hashes | Größe |
|---|---|---|---|---|---|
| **A – Inhalt und Simulation** | `src/core/03-kern-inhalt.js`, `20-sim.js`, `21-autonomie.js`, `24-welt.js`, `25-dinge.js`, `27-zustaende.js`, `40-art.js`, `41-figuren.js`; `src/packs/00-grundhaus/10-moebel.js`, `20-posen.js`, `40-familie.js` | §4.2–4.8, §4.20 (KW1, KW2), §4.21, KW9 (`ring`, `runAction`), KW10 (Felder, Tags des Grundhauses), Trennung Spiel- und Echtzeit in `tickOnce` (§4.13), grobe Simulation unsichtbarer Orte (KW3, Sim-Teil). Teilschritte: **A1** Grundhaus in die Registry (Möbel, Zeichnen, Antippen, Effekte, Sonderregeln, `light`, `_seatX`), **A2** Figuren-Pipeline und Posen (`c.kind` → `c.stage`), **A3** Bedürfnisse, Stimmungen mit Symbol, Autonomie, `walkTo`/`busy`, **A4** Hand-Dinge und Zusammenbringen, **A5** Zustände, Spiel-/Echtzeit, grobe Simulation | A1/A2: `grep "type === '" src/core` = 0. A3: „Niemand bleibt hungrig“ (Seeds 1–5), Aktivitätsmix (Laufen ≤ 45 %, Leerlauf ≤ 30 %, ≥ 5 Objekte, Katze ≥ 1× gestreichelt). A4: Ding auf Figur → `c.item`; Geschenk geht weiter; Baby auf Erwachsenen → getragen; unübernommenes `charDropped` → Umarmung und Herzen, übernommenes → keine. A5: Zustand heilt mit Tee und Bett, endet nach `dauerMax`, nie unter `min`; `tickOnce(S, 0, dt)` lässt Bedürfnisse und `clock` stehen, `c.anim` läuft, ein Befehl des Kindes läuft weiter; ein Ort ohne Zuschauer erzeugt keine Partikel und keine Töne. | A1, A2: beide gleich. A3: neu (`golden-A.json`) | ≈ 1.700 (davon ≈ 900 verschoben) |
| **B – Spielstand** | `src/core/50-save.js` (mit `PS.Settings`), `test/fixtures/save-v2-*.json` | §4.14 vollständig, Speicher für Einstellungen (§4.16). Arbeitet gegen die Zustandsform aus §4.10, §4.11 und §4.14. Felder, die es im Zweig noch nicht gibt, bekommen Vorgabewerte. | `save-v1.json` lädt mit gleichen Positionen und Werten. Hin und zurück identisch, auch für einen künstlichen v2-Stand mit `home`, `cond`, `itemData`, `away`, `pets`, `weekOffset`, `gameTime`, `orphans`. Mit Pack speichern → ohne laden → mit laden: Daten wieder da. Unsinnswerte begrenzt. `added` für neue Packs. Sicherung vor der Migration. | unberührt | ≈ 450 |
| **C – Darstellung und Bedienung** | `src/core/26-partikel.js`, `30-audio.js`, `42-render.js`, `60-ui.js`, `61-eltern.js`, `62-ui-zeichnen.js`, `70-debug.js`; `src/boot/main.js`, `src/shell.html`, `tools/audio-test.html`, `tools/smoke/*` | §4.4 (Schichten `PS.Z`, Render-Hooks), §4.15, §4.16 (Bildschirm-Aufteilung, feste Knopfplätze, HUD-Mitte KW11, `selHud`, Bildtafel, Modus-Stapel, Ablageziele, Ortsleiste und Kamera je Ort über `PS.Loc`, Elternmenü und Einstellungen, Vollbild ins Menü), §4.17, Leistung (Zeichenreihenfolge zwischenspeichern, Partikel ohne Allokation, Treffertest ohne `slice`, Hintergrund-Cache `PS.Render.cached` für `L.backdrop`, `sprite()`), `PS.Debug.bench/katalog/show` | Welt-Szenen: Zeichen-Hash gleich. Zuhause ≤ 900 fillRect je Frame. Node-Tests: HUD-Summe > 60 abgelehnt, Knopf an fremdem Platz abgelehnt, Bildtafel blättert und wählt (kein Herausziehen), Ablageziel `drop`, Ortsleiste ab 2 Orten mit Gruppen. Ton: `define`/`has`, unter Node no-op. Smoke-Screenshots angesehen. | Welt: gleich. UI-Schicht: neu (`golden-C.json`, Vollbild-Knopf entfällt) | ≈ 1.100 |
| **D – Orte und Reisen** | `src/core/10-orte.js`, `43-himmel.js`; `src/packs/00-grundhaus/30-haus.js`; `test/fixtures/testort.js` | §4.12 vollständig: Ortsdefinition, `L`-Methoden, Treppen-Graph, `group`, `hotspots`, Portale (KW4) in `PS.Loc.travel/tickTravel`, `travelGroup` mit `moveVia`, Ortsgraph, `travelAllowed` mit Grenzen je Ort (KW3). Himmel und Nacht je Ort, `PS.Theme`. Das Haus wird Ort `zuhause` mit den Hotspots `haustuer`/`gartentuer`. | Wege und Landen wie bisher. Testort: Reise hin und zurück. Portal mit `arriveAt`. `travelGroup` mit `moveVia` nimmt Insassen mit. Ein voller Ort lehnt freundlich ab. 16 Orte gehen, der 17. wird abgelehnt. Eine Gruppe erscheint als ein Ort in der Liste. | beide gleich, solange nur `zuhause` existiert | ≈ 800 |
| **E – Zeit, Leben und Tiere** | `src/core/11-kalender.js`, `22-leben.js`, `23-tiere.js`; `src/packs/01-katze.js` | §4.13: `time/at/weekday/isWorkday`, `season` (8 Tage bzw. wie draußen), `PS.Time` mit Teilschritten (KW8), `PS.Env`, Ereignisse `dayStart`/`nightStart`/`seasonChange`. §4.10: `spawn/remove/leave/recall/sendAway/away/setHome` (KW5, KW7), `rel/bump/hearts`, `setStage`, `metrics`, `attach/detach` auch an Objekte mit `seats`, Grenzen 24/8. §4.11: `S.pets`, Tierarten, Katze als Pack. | 3 Tage → genau 3× `dayStart`; `toggleDay` zählt richtig. `weekday`/`isWorkday` über 14 Tage stimmen. `season` wechselt an Tag 8. Tempo 0: `clock` steht; Tempo 3: 3 Teilschritte. 25. Figur → `null`, 9. im Ort → `null`. `leave` → Ablage → `recall`. `sendAway` kehrt zur Zeit zurück. Volle Ablage verdrängt nur Gäste. Katze: antippen; aufs Körbchen fallen lassen → schläft. | neu (`golden-E.json`, `S.cat` → `S.pets`) | ≈ 850 |

Zur Zuordnung: 00 nennt „Leistung“ als eigene Spur. Hier gehört sie zu Spur C. Hintergrund-Cache, Zeichenreihenfolge und Partikel stecken in `42-render.js` und `26-partikel.js`; eine eigene Spur müsste sich diese Dateien mit C teilen. Aus „Orte/Zeit/Leben“ werden die Spuren D und E, damit es fünf etwa gleich große Spuren gibt. Zweige heißen wie in 00 `core/<spur>`.

**Erwartete Merge-Konflikte: keine.** Jede Datei hat genau einen Besitzer, und `check_ownership.py` prüft jeden Spur-Zweig vor dem Merge. Was trotzdem gemeinsam genutzt wird:

- **Gemeinsame Namensräume** (`PS.Sim` hat Funktionen in `20-sim.js`, `22-leben.js` und `25-dinge.js`): erlaubt, aber nur für Einträge, die R3 der jeweiligen Datei zugewiesen hat. Die Stub-Tabelle aus R3 ist maßgeblich.
- **Gemeinsames Grundhaus**: Es ist ab R2 ein Ordner-Pack. Spur A besitzt `10-moebel.js`, `20-posen.js` und `40-familie.js`, Spur D besitzt `30-haus.js`.
- **Fundament-Dateien** (`00-basis.js`, `01`, `02`, `04`, Harness, `package.json`, `.gitignore`, `golden.json`) sind während der Spuren eingefroren.
- **Braucht eine Spur etwas in einer fremden Datei**:
  1. Sie schreibt `plan/core-requests/spur-<x>-<thema>.md`.
  2. Sie baut einen Behelf mit Feature-Abfrage.
  3. Der Integrator gibt den Wunsch an die besitzende Spur weiter, solange die noch läuft. Sonst erledigt er ihn in R-Ende.
- **Inhaltliche Konflikte** (z. B. Spur A erwartet eine andere `PS.Time.step`-Semantik als Spur E) finden erst die vollständigen Tests in R-Ende.

### 5.3 R-Ende (nacheinander, Integrator oder Kern-Agent)

| # | Schritt | Größe | Abnahme |
|---|---|---|---|
| R-Ende | Zusammenführen und Abschluss | ~700 | Merge in fester Reihenfolge **A → E → D → C → B** (`git merge --no-ff core/<spur>`), nach jedem Merge `npm test`. Spur-Vergleichswerte löschen und `golden.json` neu schreiben. Vertragstests aus Kap. 8 vollständig, dazu die KW-Prüfungen: HUD ≤ 60, Knopfplätze, `dauerMax` von Zuständen, Form von `ring`, Feldformen nach KW10. Vorlage `_vorlage-planschbecken.js` mit Test (Kap. 10). README-Abschnitte „Aufbau“ und „Neues Möbelstück“ neu. `plan/core-requests/README.md`. `PS.API = 2`. Gesammelte Spur-Wünsche umsetzen. `smoke.py --all` plus sichtbarer QA-Lauf (§7.1). Budget messen. Tag **`core-v2`**. |

**Was zu Packs wird:**

- `00-grundhaus/` (Ordner-Pack): das ganze Haus mit Möbeln, Posen, Startfamilie und Ort `zuhause`, rund 1.200 Zeilen.
- `01-katze`: rund 200 Zeilen.

Im Kern bleibt nur Allgemeines: Himmel, Figuren-Pipeline, Grundposen (`idle`, `walk`, `held`, `fall`, `chat`, `pet`, `busy`, `carried`, `travel`), die Tipp-Bibliothek und die vier Grundbedürfnisse.

**Gesamtumfang:**

- Rund 6.500 geänderte oder neue Zeilen, davon etwa 2.000 nur verschoben.
- Aufteilung: Fundament ≈ 1.300, Spuren ≈ 4.900, R-Ende ≈ 700.
- Danach ungefähr 4.500 Zeilen Kern, 1.400 Zeilen Kernpacks und 2.000 Zeilen Tests und Werkzeuge.
- KW6 (`PS.Store`) folgt in der Kernpflege nach Welle 1, vor der Runde 2+3, weil `album` es braucht.

## 6. Besitz und Kern-Wünsche · *geändert (2. Fassung): Spur-Agenten*

| Wer | darf anlegen/ändern | darf nicht |
|---|---|---|
| Pack-Agent `<id>` | `src/packs/NN-<id>.js` oder `src/packs/NN-<id>/**`, `test/packs/<id>.test.js`, `test/fixtures/<id>-*.json`, `plan/core-requests/<id>-*.md` | alles andere: `src/core`, `src/boot`, andere Packs, `shell.html`, `tools/`, `test/helpers`, `test/core`, `package.json`, README, `.gitignore` |
| Spur-Agent `<spur>` (Welle 0) | die Dateien seiner Spur (§5.2), `test/core/<thema>.test.js` seiner Spur, `test/fixtures/golden-<spur>.json`, `plan/core-requests/spur-<spur>-*.md` | Dateien anderer Spuren, Fundament-Dateien, Pack-Ordner außer den zugewiesenen Grundhaus-Dateien |
| Integrator | alles; Kernpacks `00`/`01`, `99-abstimmung.js` | Pack-Dateien vor dem Merge (Rückmeldung an den Pack-Agenten) |
| Kern-Agent (Fundament, R-Ende, Kernpflege) | `src/core`, `src/boot`, Kernpacks, `tools`, `test/core`, `test/helpers` | Pack-Dateien |

`tools/check_ownership.py <zweig>` vergleicht die geänderten Dateien mit der Regel für `pack/<id>` bzw. `core/<spur>`. Der Integrator merged nur, wenn das Skript keinen Verstoß findet.

**Kern-Wunsch statt Kern-Änderung:**

1. Der Pack-Agent legt `plan/core-requests/<id>-<thema>.md` an. Darin stehen: Problem, gewünschte Signatur, Beispielaufruf, Dringlichkeit (`blockiert` oder `später`) und ein Testfall.
2. Er baut im Pack einen Behelf mit Feature-Abfrage (`if (PS.Sim.neueFunktion) … else …`) oder lässt die Teilfunktion weg.
3. Kommt ein `blockiert` vor, entscheidet der Integrator sofort. Er setzt den Wunsch dann in einem kleinen Kern-Commit auf `main` um, und das Pack rebased.
4. Alles andere sammelt die **Kernpflege** zwischen den Wellen. Dort wird nur additiv geändert und die Kern-API-Nebenversion erhöht. Brechende Änderungen gibt es nur zwischen Wellen. Die nötigen Anpassungen an allen Packs macht dann der Integrator selbst.

## 7. Paralleler Ablauf · *geändert (2. Fassung): Wellen und Nummern nach 01, Runde 2+3 gemeinsam*

**Zweige und Tags**:

- `main` (integriert)
- Tags `kern-fundament`, `core-v2`, `welle-1`, `welle-2` (nach der gemeinsamen Runde 2+3, wie in 00)
- je Spur ein Zweig `core/<spur>`, je Pack ein Zweig `pack/<id>`, jeweils in einem eigenen Worktree

```sh
git worktree add ../puppenstube-wt/<id> -b pack/<id> core-v2      # Runde 2+3: von welle-1
cd ../puppenstube-wt/<id>
cp src/packs/_vorlage-planschbecken.js src/packs/NN-<id>.js         # und test/packs/_vorlage-… → test/packs/<id>.test.js
git commit -m "Pack <id>: <was>"                                     # deutsch, kurz
```

**Ablauf** (nach 01 §4, gestrafft):

| Runde | Packs (Datei-Nr.) | parallel | Basis | Merge-Reihenfolge |
|---|---|---|---|---|
| 0 | Fundament R0–R3, dann Spuren A–E, dann R-Ende (§5) | 1, dann 5, dann 1 | – | A → E → D → C → B |
| 1 (1a + 1b gleichzeitig) | 1a: `uhr` 54, `geld` 55, `gefuehle` 35, `miteinander` 36, `einrichten` 50, `familien-editor` 51, `besuch` 52 · 1b: `wachsen` 30, `haustiere` 20, `spielplatz` 40, `wetter` 21, `haushalt` 11, `kochen` 10, `ausbau` 41 | 14 | `core-v2` | erst 1a (System-Packs), dann 1b |
| Integration 1 | Gate, Abstimmung, Fixture `save-welle1.json`, Kernpflege (KW6, gesammelte Wünsche), Tag `welle-1` | – | – | – |
| 2+3 (eine Runde) | Welle 2: `charakter` 37, `fahrzeuge` 18, `album` 53, `nachbarn` 42, `stadt` 43, `berufe` 34, `kita` 44, `kleinkind` 31, `musik` 12, `verkleiden` 13, `party` 60, `freunde` 32, `garten` 22 · Welle 3: `grosseltern` 33, `feste` 61, `sternenhimmel` 16, `basteln` 14, `baumhaus` 17, `strand` 45, `bauernhof` 46, `zauber` 24, `wasserspass` 15 | 22, höchstens 16 gleichzeitig | `welle-1` | `charakter` zuerst, dann übrige Welle-2-Packs, dann Welle 3 |
| Integration 2+3 | Gate, Abstimmung, Fixture `save-welle2.json`, Tag `welle-2` | – | – | – |

Kernpacks `grundhaus` (00), `katze` (01) und `abstimmung` (99, Integrator) bleiben unverändert.

**Abhängigkeitsregeln**:

- Innerhalb einer Runde gibt es kein `requires` zwischen Packs, nur `optional` (01 §4). Jedes Pack muss allein bestehen (Vertragstest 2).
- In der gemeinsamen Runde 2+3 dürfen Packs **nur** Packs aus Runde 1 (und Kernpacks) mit `requires` voraussetzen, z. B. `kleinkind` → `wachsen`. Packs aus Welle 2 dürfen sie nur weich nutzen: als `optional` mit Abfrage über `PS.Packs.api(id)` und Rückfall. Das gilt zum Beispiel für `strand` → `fahrzeuge` und `grosseltern` → `besuch`/`nachbarn`.
- Die System-APIs sind in 01 und §4.22 festgelegt. Packs der Runde 1b programmieren dagegen, bevor 1a gemerged ist. Geld, Gefühle und Können erreichen sie ohnehin über die Kern-Dienste.

**Reihenfolge beim Start der Runde 2+3** (höchstens 16 Agenten gleichzeitig):

1. Zuerst die großen Packs (L): `nachbarn`, `stadt`, `kita`, `grosseltern`, `strand`, `bauernhof`.
2. Dann `charakter`, `fahrzeuge`, `berufe` und die übrigen bis 16.
3. Jedes fertige Pack gibt seinen Platz an das nächste aus der Warteliste ab.

**Merge nach jeder Runde** (Integrator):

1. Zweige mit grünem Pack-Gate nehmen. `check_ownership.py` muss sauber sein.
2. In der Reihenfolge aus der Tabelle mergen (`git merge --no-ff pack/<id>`). Nach jedem Merge `npm test`.
3. **Erwartete Textkonflikte: null**, weil nur neue Dateien hinzukommen. Wenn es doch Konflikte gibt, wurde eine Besitzregel verletzt. Der Zweig geht dann zurück an den Pack-Agenten.
4. Inhaltliche Konflikte finden die Vertragstests mit allen Packs: doppelte IDs, zwei `replace` auf dasselbe Objekt, Platzierungen überlappen, eine Aktion dominiert, Budget überschritten, Knopfplätze, HUD-Breite.
5. Integrations-Gate (Kap. 8) mit **allen** Packs, Smoke über alle Orte, Kontaktbogen der Möbel prüfen.
6. Abstimmung in `99-abstimmung.js`: Aktionsgewichte über `PS.Tuning`, Pack-Zahlen über `PS.Packs.tune`. So bleiben die Pack-Dateien der Agenten unangetastet.
7. Fixture ablegen und taggen. `dist/` bauen und auf dem echten Tablet anspielen (FPS-Anzeige `#fps`, 10 Minuten, mindestens 50 fps). Elterncheck: Jedes Pack lässt sich abschalten, und mit Geld „aus“ ist alles gratis.
8. Kernpflege: gesammelte `core-requests` umsetzen. Danach startet die nächste Runde.

### 7.1 Ausführung mit dem Workflow-Werkzeug · *neu (2. Fassung)*

Ein Orchestrator steuert alles mit dem Workflow-Werkzeug. Jeder Agent bekommt diese Datei, 01 und 03 sowie seinen Block (Spur aus §5.2 bzw. Pack aus 01 §3).

1. **Kern-Agent, Fundament**: R0 → R1 → R2 → R3 nacheinander, ein Commit je Schritt, dann Tag `kern-fundament`.
2. **Fünf Spur-Agenten A–E, parallel**: Jeder arbeitet in einem eigenen Git-Worktree auf `core/<spur>` und committet je Teilschritt. Fertig meldet er mit den Befehlen unten (Spur-Variante).
3. **Integrator, R-Ende**: Merge A → E → D → C → B, Abschluss nach §5.3, Tag `core-v2`.
4. **QA-Agent** nach Welle 0 und nach jeder Runde. Er testet **sichtbar und immer mit `?stumm`**:
   - `python tools/smoke/smoke.py --all --headed`
   - danach frei erkunden mit `agent-browser --headed --session qa --allow-file-access open "file:///C:/Coding/puppenstube/dist/puppenstube.html?stumm"`: jeden Ort, Tag und Nacht, Tragen, Zusammenbringen, Bildtafel, Elternmenü.
   - Funde gehen als Liste an den Integrator, mit Screenshots unter `tools/smoke/out/qa/`.
5. **Pack-Agenten, je Runde parallel**: jeder in einem eigenen Worktree auf `pack/<id>`. Nach jeder Runde folgen Integrator und QA-Agent.

**Pflichtbefehle eines Pack-Agenten vor „fertig“** (im eigenen Worktree, alle müssen grün sein):

```sh
node --test test/packs/<id>.test.js            # eigene Tests
npm test                                       # alle Tests inkl. Vertragstests (alle Packs des Zweigs)
python tools/build.py --only <id> --budget     # baut dist/ mit Kernpacks + diesem Pack, prüft Größenbudget
python tools/smoke/smoke.py --only <id>        # Browser mit ?stumm: Fehler, Screenshots je Ort, Bench
python tools/smoke/smoke.py --all              # dasselbe mit allen Packs des Zweigs
python tools/check_ownership.py pack/<id>      # nur eigene Dateien geändert
git status --porcelain                         # muss leer sein (alles committet)
```

Danach öffnet der Agent die Screenshots unter `tools/smoke/out/` mit Read und sieht sie sich an. Seine Fertigmeldung enthält:

- die Ausgabe der Befehle (Kurzfassung)
- die angesehenen Screenshots
- die gemessenen Budgets (fillRect, KB)
- offene Kern-Wünsche
- die Ergänzung für die README-Tabelle „Spielen“

Die README trägt der Integrator ein.

**Spur-Agenten** führen dieselben Befehle aus, mit drei Unterschieden: `check_ownership.py core/<spur>` statt der Pack-Prüfung, kein `--only`, und zusätzlich der Hash-Bericht (`node --test test/core/golden.test.js`).

## 8. Tests und Qualitäts-Tore · *geändert (2. Fassung): Vertragstest 10, Definition of Done, --headed*

**Harness** (`test/helpers/harness.js`, Kern):

```js
const H = require('../helpers/harness');
const g = H.game({ packs: ['planschbecken'] /* + requires; [] = nur grundhaus+katze; 'all' */, exclude: [], seed: 1,
                   extra: [] /* zusätzliche Dateien, z. B. die Vorlage */ });
g.PS; g.S;                       // eigener vm-Kontext je Spiel: mehrere Spiele in einem Test möglich
g.run(seconds, dt = 0.1);        // simulieren
g.check();                       // alle Invarianten, wirft mit genauer Meldung
g.roundtrip();                   // serialize → JSON → apply → serialize, vergleicht
g.reload({ packs, exclude });    // Spielstand in einem neuen Spiel mit anderer Pack-Auswahl laden
g.fuzz(seconds, { taps: true, drags: true, travel: true, dayToggle: 30 });   // zufällige Kind-Eingaben, seedbar
g.draw(type | 'scene:zuhause', opts);   // Zähl-Kontext: { fillRect, alpha, rngCalls, nan }
g.rank(c);                       // Autonomie-Pläne einer Figur, sortiert (für Tests von Aktionen)
```

**Invarianten** (`g.check()`):

- Keine Zahl in `S` ist NaN oder unendlich (tiefe Suche).
- Bedürfnisse liegen in `[min, 100]`.
- Jede Entität hat einen gültigen `loc` und eine Ebene des Ortes. `x` liegt in `walk ± 1`, außer bei `held`, `fall`, `travel` und `carried`.
- Jedes Objekt hat einen registrierten Typ, sein `x` liegt in `[0, L.width − w]`.
- `occ` hat die Länge von `slots`, ohne doppelte Einträge. Jeder Eintrag gehört zu einer Figur, deren `goal` oder `use` auf dieses Objekt zeigt (keine Leichen).
- Partikel ≤ 200, Figuren ≤ 8, Tiere ≤ 4.
- `S` ist JSON-serialisierbar, `ext` je Pack ≤ 20 KB.
- **Niemand hängt fest**: Jede Figur ändert innerhalb von 120 Spielsekunden Modus, Ort, Position oder Objekt, außer in einer Schlafpose oder bei `dur: 0`.

**Vertragstests** (`test/core/packs.contract.test.js`) laufen automatisch für **jedes** gefundene Pack:

1. **Registrierung**: Das Pack aktiviert ohne Fehler. Jeder Typ hat `draw`, Slots liegen in `[−8, w+8]`, alle referenzierten Posen, Klänge, Partikel, Icons und Bedürfnisse existieren. Icons sind 7×7.
2. **Allein** (mit `requires`): 30 Minuten simulieren plus 5 Minuten Fuzzing, danach `check()` und `roundtrip()`.
3. **Mit allen Packs**: 60 Minuten mit den Seeds 1, 2 und 3. Dann ein Stresslauf über 2 Stunden mit 8 Figuren und 4 Tieren, Tag/Nacht-Wechsel alle 5 Minuten und Fuzzing.
4. **Ohne das Pack laden**: Spielstand mit allen Packs → laden ohne das Pack → speichern → laden mit allen. Die Daten des Packs, seine Objekte und verwaisten Einträge sind wieder da.
5. **Fixtures**: alle `test/fixtures/save-*.json` laden fehlerfrei.
6. **Zeichnen in Node**: Jeder Typ wird im Zustand aus, an und offen gezeichnet, jede Pose in jeder erlaubten Phase, jeder Render-Hook und jedes Partikel. Geprüft wird: keine Ausnahme, keine NaN-Koordinaten, **kein Zufallsaufruf**, fillRect je Objekt ≤ 120, je Figur ≤ 60, je Render-Hook ≤ 300, je Partikel ≤ 3.
7. **Statische Prüfung** des Pack-Quelltexts:
   - Verboten sind `Math.random`, `Date.now`, `performance.now`, `setTimeout`/`setInterval` (außer in `ui.*`), `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `eval`, `new Function`, `import(`, `fillText`, `?.`, `??`, `PS.W.` sowie direkter Zugriff auf `S.ext['<fremd>']`.
   - `document` und `window` sind nur innerhalb von `ui`-Funktionen erlaubt.
8. **Aktivitätsmix mit allen Packs**: Laufen ≤ 45 %, Leerlauf ≤ 30 %. Keine einzelne Aktion nimmt mehr als 30 % aller Entscheidungen einer Figur ein. Kein Typ mit `use` bleibt in 3 Stunden ungenutzt (nur Warnung).
9. **Tempo**: 60 Minuten mit allen Packs in Node ≤ 2,5 s (heute 0,28 s ohne Packs). Mit Tempo 3 und 24 Figuren auf 12 Orte verteilt ≤ 6 s.
10. **Prüfungen aus der 2. Fassung**:
    - Kinder-Knöpfe nur auf vergebenen Plätzen, HUD-Mitte zusammen ≤ 60 px.
    - `ring` hat die richtige Form, sein `icon` existiert.
    - Zustände: `dauerMax ≤ 480`, Heilung über Bett oder Tee in einem Test erreichbar.
    - KW10-Felder haben die festgelegte Form.
    - Höchstens ein Anbieter je Dienst.
    - Pause (`PS.Time.set(S, 0)`): 60 s simulieren, `clock` und Bedürfnisse bleiben gleich, ein Antippen reagiert.
    - Grenzen 16/24/8 werden eingehalten.

**Pack-eigene Tests** (`test/packs/<id>.test.js`) sind Pflicht für:

- jeden Typ mit `use`: Benutzen über `Cmd.use`
- jede `tap`-Reaktion
- jede eigene Aktion: `g.rank` unter passenden Bedingungen
- `sanitize` mit Unsinnsdaten
- die Ereignisse, auf die das Pack reagiert
- das Verhalten ohne `optional`-Packs

**Smoke im Browser** (`tools/smoke/smoke.py`, mit `agent-browser` 0.27):

```
python tools/smoke/smoke.py [--only id,…|--all] [--seconds 600] [--viewports 1024x768,1280x800,1366x1024] [--out tools/smoke/out] [--headed]
```

Das Skript führt der Reihe nach aus (Sitzung `ps-smoke`, Abbruch beim ersten Fehler):

1. `python tools/build.py --out dist/smoke.html [--only …]`
2. `agent-browser --session ps-smoke --allow-file-access open "file:///C:/Coding/puppenstube/dist/smoke.html?stumm#smoke&seed=1"`. `?stumm` gibt es schon: ohne Ton und ohne die gespeicherte Ton-Einstellung zu ändern. Der Parameter ist bei jedem automatischen Browserlauf Pflicht.
3. Je Viewport: `agent-browser set viewport 1024 768`, dann `wait 1500`.
4. `eval "JSON.stringify(PS.Debug.run({seconds: 600, fuzz: true, renderEvery: 10}))"`. Das spult die Simulation deterministisch vor und zeichnet dabei jeden 10. Tick. Ergebnis: Fehler, Invarianten und Zähler.
5. Je Ort aus `PS.Loc.list()`: `eval "PS.Debug.show('<ort>', {clock: 0.3})"`, dann `screenshot out/<ort>-tag-<vp>.png`, dasselbe mit `clock: 0.85` für die Nacht.
6. `eval "PS.Debug.katalog()"`, dann `screenshot out/katalog-<vp>.png`. Der Kontaktbogen zeigt alle registrierten Typen nebeneinander, neue neben alten.
7. `eval "JSON.stringify(PS.Debug.bench(300))"`: 300 Frames Simulation plus Zeichnen, gemessen werden Mittel, p95 und fillRect pro Frame.
8. `agent-browser errors` und `agent-browser console`: Jeder Fehler und jede Warnung mit `[PS]` lässt den Lauf scheitern.
9. `agent-browser close`. Danach `out/report.json` schreiben. Exit-Code 1 bei Verstoß.

`PS.Debug` sammelt `window.onerror`, `unhandledrejection` und `console.error`. Es schaltet `PS.Packs` in den strikten Modus. Mit `#fps` zeigt es eine FPS-Anzeige für den Test am echten Tablet. Der Pack-Agent **sieht sich seine Screenshots selbst an** (Read auf die PNGs), bevor er fertig meldet.

**Leistungsbudget** (Ziel: 60 fps auf einem Mittelklasse-Tablet, also 16,7 ms je Frame):

| Messgröße | Budget | Gemessen in |
|---|---|---|
| fillRect je Frame (angezeigter Ort, alle Packs) | ≤ 2.500 (nach Spur C ohne Packs ≈ 900 erwartet) | Node-Szene, Smoke-bench |
| Mittel/p95 Simulation + Zeichnen je Frame im Headless-Chrome des Entwicklungs-PCs | ≤ 4 ms / ≤ 8 ms, und ≤ 1,5 × `baseline.json` | Smoke-bench |
| je Objekt / Figur / Render-Hook / Partikel | 120 / 60 / 300 / 3 fillRect | Vertragstest 6 |
| Partikel gleichzeitig | 200 gesamt; Dauereffekte eigener Puffer ≤ 150 | Invariante |
| Simulation 60 min alle Packs (Node) | ≤ 2,5 s | Vertragstest 9 |
| `tick` eines Packs | ohne Allokation; Schleifen über alle Objekte nur in `tickSlow` | Durchsicht |

Regeln für heiße Pfade (`draw`, `tick`, `fx`, Render-Hooks):

- kein `map`, `filter`, `sort`, `slice`, `concat`, kein Spread, keine Closures, keine Template-Strings, kein `new`
- Farben als feste Strings vorberechnen, `U.mix` nicht in jedem Frame aufrufen (Cache)
- kein `save()`/`restore()` je Objekt, kein `shadowBlur`, `filter`, Gradient oder `getImageData`
- `globalAlpha` immer auf 1 zurücksetzen
- statische Bilder über `sprite()` oder den Hintergrund-Cache

**Größenbudget** (`build.py --budget`):

| Teil | Grenze |
|---|---|
| `dist/puppenstube.html` (entschlackt, siehe §13) | ≤ 4,5 MB (Kernpflege; vorher 1,0 MB. Mit 54 Packs: 3835 KB roh, 2898 KB entschlackt) |
| Kern | ≤ 600 KB (R-Ende; vorher 280 KB, mit dem Umfang aus §5 nicht erreichbar; `core-v2`: 503 KB) |
| ein Pack (Quelltext) | ≤ 90 KB, Orts-Packs ≤ 130 KB (Kernpflege; vorher 60/90 KB) |

Packs bleiben lesbar (keine Minifizierung). Auf einem Mittelklasse-Tablet soll der erste Frame nach ≤ 1,5 s stehen.

**Definition of Done eines Packs** · *geändert (2. Fassung)*:

1. Alle Pflichtbefehle aus §7.1 sind grün, mit allen Packs aus `main` plus diesem. Gemeint ist `npm test`; das `node --test test/` aus 03 §7 scheitert unter Windows.
2. Die eigenen Tests aus der Liste oben sind vorhanden.
3. Smoke `--only <id>` und `--all` laufen ohne Fehler, immer mit `?stumm`. Die Screenshots sind angesehen.
4. Die Budgets sind eingehalten.
5. `check_ownership.py` ist sauber.
6. Im Kopf-Kommentar der Pack-Datei stehen auf Deutsch: was das Pack tut, welche Ereignisse und APIs es anbietet und welche es nutzt, sowie die offenen Kern-Wünsche.
7. Die Fertig-Liste aus 03 §7 ist abgehakt. Ausnahme: Ton wird über den Registrierweg eingetragen statt in `V`.
8. Das Pack funktioniert ohne jedes `optional`-Pack und mit Geld „aus“. Die Dienste aus §4.22 sind dann neutral.

## 9. Risiken · *geändert (2. Fassung): neue Zeilen am Ende, Knopf-Zeile*

| Risiko | Folge | Gegenmaßnahme |
|---|---|---|
| Uneinheitliche Pixel-Art | Spiel wirkt zusammengewürfelt | Stilregeln im Kopf der Vorlage: nur Farben aus `PS.C`, `PS.Theme` oder daraus gemischt; Umriss `C.ink` über `box()`; Möbel 8–44 px breit, Erwachsene 24 px hoch; Licht von links oben (1 px hellere Kante); keine Verläufe außer Himmel; kein Text. Kontaktbogen `PS.Debug.katalog()` bei jedem Merge; der Integrator darf Farben über `99-abstimmung` angleichen. |
| Kaputte Spielstände | Kind verliert seine Familie | Waisen statt Löschen, `sanitize` mit Rückfall, Sicherung vor Migration, Fixture je Welle, Test 4 „ohne Pack laden“, nie den Speicherschlüssel wechseln. |
| Autonomie-Chaos (zu viele Aktionen, Hin-und-Her) | Figuren rennen ziellos | Bänder plus Deckel 100 plus `PS.Tuning`; Abklingzeiten; Aktivitätsmix-Test; eine Aktion ≤ 30 % der Entscheidungen; `ctx.nearest` nur im eigenen Ort; Abstimmungsrunde nach jeder Welle. |
| Haus zu voll | Möbel überlappen, Figuren finden keinen Platz | `ifFree`, Katalog statt Startaufstellung, neue Orte; Erweiterungen des Hauses (Keller, dritte Spalte, Dachboden) macht nur der Integrator in der Kernpflege, weil sie Platzierungen aller Packs berühren. |
| Leistung auf älteren Tablets | Ruckeln, Akku | Budgets und Messung in jedem Gate; Hintergrund-Cache; nur ein Ort wird gezeichnet; Dauereffekte mit festem Puffer; Elterneinstellung „Sparmodus“ (halbiert Wolken, Wetterteilchen und Partikel). |
| Ein Pack wirft Fehler | Spiel friert ein | `PS.Packs.call` plus Quarantäne; Graue-Kiste-Rückfall beim Zeichnen; strikter Modus in Tests. |
| API-Lücken mitten in der Welle | Agenten bauen am Kern vorbei | Kern-Wunsch-Verfahren, Feature-Abfrage, `blockiert` wird sofort entschieden; statischer Test verbietet Kernzugriffe (`PS.W`, fremdes `ext`). |
| Versteckte Kopplung über Typnamen | Pack bricht, wenn ein anderes Möbel ersetzt | Tags statt Typnamen, `replace` mit `base`, Vertragstest mit und ohne das andere Pack. |
| Zu viele Bedürfnisse oder Knöpfe | Kinder überfordert | Grenzen 6 Bedürfnisse, 5 Kinder-Knöpfe auf festen Plätzen (§4.16), Bildtafel und Rad als einzige Auswahl; neue Bedürfnisse und Zustände genehmigt der Integrator. |
| Älterwerden wirkt traurig | Kinder sind beunruhigt | Standard aus, endet bei `senior`, niemand stirbt (Regel 7, Vertragstest prüft `remove`-Gründe). |
| Nichtdeterminismus schleicht sich ein | Golden-Tests flackern | statische Prüfung und Zufallszähler beim Zeichnen; `S._later` statt `setTimeout`. |
| Parallele Kern-Spuren passen nicht zusammen | R-Ende dauert lange, Kern-Tag verzögert sich | Stubs mit festen Signaturen aus R3, Delegationsnähte statt fremder Dateien, Spur-Wünsche über `plan/core-requests/spur-*`, feste Merge-Reihenfolge, nach jedem Merge `npm test`; Spur A ist der kritische Pfad und bekommt den stärksten Agenten. |
| Runde 2+3 mit 22 Packs gleichzeitig | Wechselwirkungen erst beim Merge sichtbar | Nur `requires` auf Runde-1-Packs, Welle-2-Packs nur weich über `PS.Packs.api`, Dienste statt direkter Aufrufe, Vertragstest „mit allen Packs“ nach jedem Merge, Welle-3-Packs als Letzte mergen. |
| Geld, Arbeit, Uhr setzen Kinder unter Druck | Freude kippt in Pflicht | Dienste sind ohne Anbieter gratis und neutral, Geld nie negativ, Arbeit abschaltbar, Pause hält nur die Spielzeit an; Elternschalter je System-Pack (01 E11–E15). |
| Zustand „schniefig“ oder Lagerfeuer wirken bedrohlich | Kinder sind beunruhigt | `dauerMax` ≤ 1 Spieltag, sofort heilbar, nie ansteckend, Elternschalter; Feuer nur klein, draußen, langsam flackernd, nie übergreifend (§4.21). |

## 10. Vorlage: Pack „Planschbecken“ · *geändert (2. Fassung): Namen nach 01/03, Preis, Gefühls-Anlass; R-Ende: als Datei*

`src/packs/_vorlage-planschbecken.js`. Wegen des Unterstrichs wird die Datei nicht gebaut, aber ihr Test `test/packs/_vorlage-planschbecken.test.js` läuft immer mit. Damit bleibt die Vorlage gültig, wenn sich die API weiterentwickelt. Zum Benutzen kopieren, `ID`/`TYP` umbenennen, Datei nach `src/packs/NN-<id>.js`, Test nach `test/packs/<id>.test.js`.

**Maßgeblich sind die beiden Dateien** (seit R-Ende). Sie zeigen auf etwa 150 Zeilen jeden Teil der Pack-API, den ein Inhalts-Pack typischerweise braucht:

- Kopf-Kommentar nach der Definition of Done (§8): was das Pack tut, bietet und nutzt, offene Kern-Wünsche
- `types` mit KW10-Feldern (`catalog.price`, `tags`), `draw` mit Farben aus `PS.C`, eigenes `tap`, `use` mit `ads`, `stages`, `appeal`, `rateMod` und `end`
- `placements` mit `ifFree` und einem Ort, den es vielleicht nicht gibt
- `poses` mit `fx`, `particles`, `sounds` (Namensschema aus 03 §4.3), Töne mit `{ at }` (still in Orten ohne Zuschauer)
- eine Aktion mit `plan`, `run`, `arrive` und `done` über `PS.Sim.walkTo` und `PS.Sim.busy`
- `on.dayStart`, `ui.settings` (Elternschalter), `save.sanitize` (auch Initialisierer) und `api`
- Dienste ohne Anbieter (`PS.Feelings.cause`) und Wetter ohne Pack `wetter` (immer `klar`)

Der Test zeigt die Pflicht-Tests aus §8: Benutzen über `Cmd.use`, Antippen, eigene Aktion über `g.rank`, Spielstand hin und zurück, ohne das Pack laden und wieder mit, `sanitize` mit Unsinn, Ereignis `dayStart` mit Elternschalter. In einer Kopie als echtes Pack (`src/packs/50-planschbecken.js`) bestehen auch alle Vertragstests.

Abweichungen vom früheren Text dieses Abschnitts: `catalog.group` heißt `draussen` (Reiter der Bildtafel, 01 `einrichten`), das Pack ist `canDisable`, Töne und Partikel nennen ihren Ort.

## 11. Entscheidungen · *geändert (2. Fassung)*

Die Nummern bleiben stabil, weil 01 auf §11.4 verweist.

1. **Älterwerden**: *entschieden (Eltern, 18.12.)*. Standardmäßig aus, Schalter im Elternmenü. Ein neugeborenes Baby wächst trotzdem immer zum Kleinkind. Wie viele Spieltage eine Lebensphase dauert, entscheidet das Pack `wachsen`.
2. **Tempo der Jahreszeiten**: *entschieden (Eltern, 18.12.; ersetzt die 4 Tage aus 01 E10)*. Standard ist alle 8 Spieltage. Einstellbar sind „8 Tage“ und „wie draußen“.
3. **Autonome Ausflüge**: offen. Vorschlag: Ja, Figuren dürfen ohne das Kind auf den Spielplatz, mit einem Kern-Schalter „Figuren machen allein Ausflüge“ (Standard an). `berufe` und `kita` haben eigene Schalter.
4. **Hauserweiterung**: *entschieden (01 E5)*. Zuerst eigene Orte: Dachboden, Keller und Anbau aus `ausbau` als Unterräume der Gruppe `zuhause`, verbunden über Portale. Ein breiteres Haus kommt erst später in der Kernpflege.
5. **Ältere iPads**: offen. Ist ES2018 als Untergrenze richtig, oder gibt es Geräte mit iOS < 12?
6. **Arbeit und Kita**: *entschieden (Eltern, 18.12.)*. An jedem Wochentag, also 5 von 7 Spieltagen (`PS.Cal.isWorkday`), abschaltbar. Es ist immer ein Erwachsener zu Hause (01 E9).
7. **Realismus „etwas realistischer“**: *entschieden (Eltern, 18.12.)*. Erlaubt sind der milde Zustand „schniefig“ (heilt mit Tee und Bett) und ein kleines Lagerfeuer, das die Feuerwehr löscht. Beides liefern Packs über §4.21. Darüber hinaus bleibt 03 §6.1 bestehen.

## 12. Nachträge aus R-Ende (`core-v2`) · *neu*

Die Spuren A–E haben §4 umgesetzt und dabei einiges ergänzt oder genauer festgelegt. Das gilt seit `core-v2` für alle Packs. Einzelheiten stehen in den Kopf-Kommentaren der Kerndateien und in `plan/core-requests/`.

**Registry und Kern (§4.1, §4.2)**
- `PS.API = 2`. Packs schreiben `coreApi: 2`, Packs mit `coreApi: 1` laufen weiter. `PS.TYPES` ist derselbe Verweis wie `PS.R.types`.
- Typen: `resetOnLoad`, `light: 'room'`, `use.open`, `use.start`, `use.end(S, c, o, interrupted)`, `use.rateMod`, `use.appeal`, `use.prefer` (Lebensphasen, die das Möbel bevorzugen), `type.tick(S, o, dt, realDt)`.
- Andere Packs finden Möbel nur über Tags: `PS.World.hasTag(o | typName, tag)`; `skill` zählt als Tag `skill:<f>`.
- Kernpacks: `grundhaus` (Haus, Möbel, Posen, Startfamilie über `api.startFamily(S)`, Ort `zuhause`) und `katze` (Tierart, Körbchen `catbed` mit den Tags `tierbett` und `katzenkorb`).

**Platzierungen, neuer Zustand (§4.3, §4.10)**
- Platzierungen dürfen `room` und `state` tragen; `replace` beendet Benutzen und Hingehen am Objekt. Unbekannte Orte werden still übersprungen.
- `PS.Sim.newState(opts)`: Platzierungen aller aktiven Packs (Aktivierungsreihenfolge), dann die Startfamilie, beides auch beim Laden (`opts.load`). Nur ein neues Spiel ruft danach `PS.Save.initExt`, `charSpawned { reason: 'start' }`, `newGame`, `loaded` und `stateNew`. Tiere legen die Packs in `newGame` an (die Katze das Pack `katze`); beim Laden stellt der Spielstand sie über `PS.Pets.blank` her.
- `PS.World.makeObject`, `addObject`, `removeObject`, `placeAll`, `placePack` und `isFree(loc, level, x, w, S, exceptId)`.

**Figuren und Posen (§4.5, §4.10)**
- `c.stage` statt `c.kind`; Maße über `PS.Sim.metricsOf(c)` (nie `null`). Lebensphasen-Felder `carriable`, `canCarry`, `softFall`, `pantsH`.
- Posen-Flags statt Posennamen: `PS.Sim.poseDef(PS.Sim.poseName(c))` mit `sitting`, `behind`, `hidden`, `sleep`, `anchor`, `draw`, `overlay`, `box`, `fx`. Dazu `PS.Sim.isSleeping(c)`.
- Armstellungen in `arms(t, c)`: 0 unten, 1 hoch, 2 vor dem Bauch (tragen), 3 zur Seite (umarmen).
- Tragen auf dem Arm: `dx 6`, `dy −h/4` des Halters; `PS.Life.holderOf(S, e)`. Die Ablage nutzt `PS.Save.charRecord` und `restoreChar` (Unbekanntes eines fehlenden Packs bleibt im Datensatz).

**Bedürfnisse, Stimmungen, Autonomie (§4.6, §4.7)**
- Bedürfnisse: Zusatzfeld `start: [von, bis]` (Startwert neuer Figuren), `stages`. Im Schlaf sinken Hunger, Spaß und Sauberkeit halb so schnell (Kern).
- Stimmungen ohne `test` gewinnen nie von selbst, nur über einen Anbieter von `PS.Feelings`. Bei gleicher `priority` gewinnt die Pack-Stimmung.
- `plan` darf `band` zurückgeben und überschreibt damit das Band der Aktion für diesen Plan (`kern:objekt`: Notfall unter 20, Routine unter `low`).
- `run` gilt nur bei `false` oder einem Fehler als gescheitert; dann versucht der Kern den nächsten Plan (höchstens 3).
- `walkTo` und `busy` nehmen nur registrierte Aktionen; `goal.type` setzt der Kern (`'action'`). `fx` einer Pose läuft bei `busy` nur, wenn `data.obj` ein Objekt nennt.
- Grundaktionen: `kern:objekt`, `kern:schlafen`, `kern:plaudern`, `kern:streicheln`, `kern:schlendern`, `kern:heimweg`, `kern:umarmen`, `kern:handding`, `kern:zustand`. Abstimmen über `PS.Tuning.actions`.

**Hand-Dinge und Zusammenbringen (§4.20)**
- `PS.Sim.dropAt(S, e, x, y)` nimmt Figuren, Tiere **und Objekte** (Ding auf Figur). Ziele sind Figuren, die stehen, gehen, sitzen oder beschäftigt sind; nicht schlafende, unsichtbare, getragene, fallende oder reisende. Großzügig nach 03 §5.2 (4 px daneben, 12 px darüber).
- `charDropped` kommt auch ohne Ziel (Boden) und bei Objekten ohne `use` (`onObject`); nicht bei Tragen, Geschenk, `receive` = true, Portal und Möbeln mit `use`. Übernommen und noch `held`: Der Kern lässt neben dem Ziel landen, ohne Grundreaktion. Ein Möbel, das die Lebensphase nicht benutzen darf, ist kein Ziel.
- `Cmd.drop` und `Cmd.dropObj` mit `{ plain: true }`: nur landen (Ablageziel-Knöpfe).
- `items[n].use`: `dur` Standard 2, `pose` Standard `item`, dazu `sfx`; `consume` nur bei vollständigem Benutzen. Abgestellte Dinge tragen ihre Daten in `o.state.itemData` (der Typ nennt `'itemData'` in `persist`). Ein Hand-Ding zeichnet höchstens 12 Rechtecke (Vertragstest 6).
- `kern:umarmen`: `target` ist eine Figur-id oder `{ id, bump }` (Freundschaft, Standard +2).

**Zeit und Orte (§4.12, §4.13)**
- `tickOnce(S, dt, realDt)`: Spielzeit treibt Uhr, Bedürfnisse, Zustände, Benutzen, `busy`, Entscheiden, Abklingzeiten und Pack-`tick`/`tickSlow` (`tickSlow` einmal je Spielsekunde). Echte Zeit treibt Animation, Fallen, Partikel, Antippen (`open`, `wiggle`, `state.t`) und Wege bzw. Reisen, die das Kind befohlen hat. Spielzeit lesen: `PS.Sim.gameNow(S)`.
- Grobe Simulation: Mit `S._viewLoc` rechnet der Kern andere Orte je Entität nur alle 0,5 s echter Zeit, still, und holt die Zeit beim Wechsel nach. `PS.Sim.isVisible(S, null)` ist der Ort, den der Kern gerade rechnet. `PS.Sim.sfx(name, { at })` bleibt in Orten ohne Zuschauer still. Partikel immer mit Ort: `PS.Sim.puff(S, loc, kind, …)`.
- Orte: optional `bg` (Grundfarbe eines Ortes ohne Himmel und ohne `backdrop`) und `focusX` (dahin schaut die Kamera beim Start). `backdrop` muss unbewegt sein (Hintergrund-Cache); Bewegtes gehört in `backdropDyn`. `PS.Theme.version()` zählt Farbwechsel.
- Grenze der Orte: 16 aus Packs, dazu der Kern-Ort `zuhause` (`PS.Loc.define`, nicht in `PS.R.locations`). Wer alle Orte braucht, nimmt `PS.Loc.list()`.
- Tiere reisen wie Figuren (`PS.Loc.tickTravel` im Tier-Tick). `species.bed` ist ein Tag oder ein Typname.

**Zustände (§4.21)**
- Das Kind heilt sofort und ganz: Figur in ein Heilmittel-Objekt fallen lassen oder hinschicken (`objectUseStart.fromUser`) bzw. ihr ein Heilmittel-Ding geben, das sie sofort benutzt (`itemUsed.fromUser`). Von selbst gibt es `punkte` je Heilmittel bis `heiltBei` (Standard 1).
- Heilmittel: `{ objTag, minSek }`, `{ itemTag }` oder `{ action, minSek, punkte }` (Ende eines `busy` dieser Aktion). Hand-Dinge tragen Tags in `items[n].tags`.
- `when(S, c)` ist optional; `false` heißt: nicht würfeln (Elternschalter). Ein Zustand mit `mood` ist eine Stimmung mit dessen Id. Die Grenze 2 zählt nur bekannte Zustände.

**Spielstand und Einstellungen (§4.14, §4.16)**
- Format v2 mit `api`. Laufzeitfelder (`_…`, `mode`, `goal`, `busy`, `travel`, `dropAct` …) werden nie gespeichert; nach dem Laden ergänzt `PS.Sim.initChar` Fehlendes. Das Tempo wird nicht gespeichert.
- `PS.Settings.disabled`, `isEnabled` und `setEnabled` (abgeschaltete Packs, wirkt nach dem Neustart); `get` geht auch vor dem Aktivieren.

**Prüfungen (§8)**
- Vertragstests 1–10 laufen für jedes Pack (`test/core/packs.contract.test.js`). Statische Prüfung: `document.`, `window.` und `setTimeout` nur im Block `ui`.
- Tempo-Tests messen die Rechenzeit des JavaScript-Threads (der bessere von zwei Läufen). „60 min mit Tempo 3“ heißt 60 min echte Zeit (3 Spielstunden) mit grober Simulation.
- Prüfstand: `golden.json` (Zustand, Zeichen-Szenen ohne UI, dazu `ui` für die UI-Schicht). Smoke-Lauf-Hash `core-v2`: `c5d323a22dc994fc`.

## 13. Kernpflege nach `core-v2` (Zweig `core/pflege`) · *neu*

Umgesetzt nach den Entscheidungen des Integrators vom 18.12. (Vorprüfung K1–K19). Alles additiv; die APIs aus §4 bleiben.
Tabelle aller Pack-Wünsche mit Stand: `plan/core-requests/packs-stufe1.md`.

- **Kerntests ohne fremde Packs.** `test/helpers/kern.js` ist der Harness der Kerntests: ohne `packs` nur die Kernpacks (`packs: []`). Mit allen Packs prüfen nur die Vertragstests (`packs: 'all'`). `H.golden()` rechnet immer mit den Kernpacks.
- **Grenzen.** `PS.LIMITS.locs` 24, `objectsPerLoc` 120. Tests lesen die Grenzen aus `PS.LIMITS`.
- **Größe.** `build.py` entschlackt `dist/`: ganze Kommentarzeilen, alleinstehende Blockkommentare, Leerzeilen, Einrückung. Code wird nie umgeschrieben; Dateien mit mehrzeiligen Strings bleiben unverändert. `--roh` baut ohne Entschlacken. Orts-Packs erkennt `build.py` auch an `locations: NAME` und `{ locations }`.
- **Welt 554 px.** `PS.WORLD_W` 504 → 554, Weg im Erdgeschoss bis 548. Der Streifen x 504–550 rechts vom Busch gehört der Garage von `fahrzeuge` (feste Platzierung mit `ifFree`).
- **Platzierungen** (§4.3): Wand gegen Wand, Reihenfolge (Portale zuerst, auch mit `ifFree`), Zimmergrenzen, Hotspots frei, `PS.World.dropped()`. Vertragstest: Ein Portal ohne `catalog` muss nach `newGame` mit allen Packs stehen. `PS.World.addObject` stellt Bodendinge über `L.placeX` ganz in ein Zimmer, wie Abstellen und Laden (sonst kam der Spielstand mit anderem x zurück).
- **Laufzeitfelder des Kerns** heißen `_kern…` (`c._kernAusflug`, `S._kernAusflugT`, `S._kernWunsch`), damit sie nicht mit Pack-Feldern wie `c._ausflug` (Pack ausflug) zusammenstoßen.
- **`PS.World.moveObject(S, id, { loc?, level?, x?, reason? })`** wechselt Ort, Ebene oder x und sendet `objectMoved { S, o, reason, from }`. Reine x-Bewegungen im selben Ort darf `type.tick` weiter direkt in `o.x` schreiben (Kernpflege K16).
- **Ausflüge zentral** (`10-orte.js`, vor `travelAllowed`, nur ohne `fromUser`): Schalter `kern.ausfluege` („Figuren machen allein Ausflüge“, einziger Eintrag, im Pack `kern`) aus → keine Reise in eine andere Ortsgruppe als die des eigenen Zuhauses, heim geht immer. Kein Kind allein zu Hause: Große verlassen die Gruppe `zuhause` nicht, wenn dort Baby, Kleinkind oder Kind ohne große Figur blieben. Takt: höchstens ein autonomer Ausflug je Familie gleichzeitig, neue frühestens nach `tune` `kern.ausflugAbstand` (90 Spielsekunden). Reisen, die eine vom Kind gewünschte Aktion (`runAction` mit `fromUser`) beim Start auslöst, gelten als Befehl. Abfrage für Packs: `PS.Loc.excursionOk(S, ents, to, opts)`.
- **`actionScore`**: Die Filter zusammen höchstens ×3, das Ergebnis höchstens 100. Der Filter bekommt `e.target` (Ziel des Plans).
- **`use.tick(S, c, o, dt)`** läuft je Spielschritt, solange eine Figur das Möbel benutzt (war dokumentiert, wurde aber nicht aufgerufen).
- **Tipp-Punkt:** `type.tap(S, o, r)` bekommt `r.px`/`r.py` (auch `r.tx`/`r.ty`), die Weltkoordinaten des Fingers.

## 14. Kern-Rest nach der Kernpflege (Zweig `core/rest`) · *neu*

Umgesetzt nach den Entscheidungen 3, 9, 11 und 16 des Integrators und den Wünschen aus `plan/core-requests/packs-stufe1.md`. Alles additiv.

- **Ortsleiste ohne Blättern** (§4.12): bis 7 Gruppen alle, 8 eng (Abstand 18), ab 9 Gruppen 7 Knöpfe (Zuhause, zuletzt besuchte auf festen Plätzen, Landkarte). Wischen über die Leiste blättert nicht mehr. `PS.UI.layout().bar` liefert je Knopf zusätzlich `h` und `map`.
- **Landkarte** (§4.12): Bildtafel `kern:landkarte` mit allen Ortsgruppen als große Bilder; Antippen schaut hin, eine darauf gezogene Figur wird dorthin geschickt. `PS.UI.openMap({ send })`, `PS.Art.mapTile`, `PS.Art.bigIcon`, `PS.Art.MAP_ICON`.
- **Bildtafel mit zwei Reihen** (§4.16): automatisch, sobald ein Reiter mehr als eine Reihe füllt, oder `spec.rows`. `panel.state()` nennt `rows`. Die Möbelkiste (`einrichten`) bekommt zwei Reihen ohne eigenen Code; den Reiter „Stile“ (Typen mit `wohnstil`) und `catalog.hidden` wertet `einrichten` aus (§4.2).
- **Posen-`fx` im `busy` ohne Objekt** mit `fx.noObj: true` (o = null). Ohne das Feld bleibt alles wie bisher, damit Packs mit Behelf (z. B. `PS.Sim.later` in kleinkind) keine doppelten Töne bekommen.
- **`PS.Sim.use(S, c, o, { action })`**, **`PS.Sim.endBusy(S, c)`**, `PS.Sim.isSleeping(c)` und `PS.Sim.later` dokumentiert (§4.7); **`spec.reason`** in `PS.Life.spawn` (§4.10).
- **Nachtleuchten** (§4.4): Typ-Feld `glow(x, y, w, h, s, S, o)`, ein Kern-Durchgang `PS.Render.glow` auf `PS.Z.GLOW` (75) nur nachts, nur sichtbare Objekte. Nach jedem Render-Hook setzt der Kern auch `globalCompositeOperation` zurück.
- **Elternmenü nach Pack** (§4.16): Abschnitte mit Pack-Titel, gefährliche Einträge zuletzt, `confirm` heißt immer zwei Tipps.
- **`PS.Wallet.sanft(S, n, opts)`** (§4.22): `'gratis'` (Geld aus, Preis 0), `'bezahlt'` oder `'geschenkt'`; nie negativ.
- Vertragstest 3: Ein Portal mit `catalog.hidden` zählt wie eines ohne `catalog`.
