# Kern-Wunsch Spur A (A2): Figuren über `c.stage` und Posen-Flags statt `c.kind` und Posennamen

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A2 · An: Spur C (Abschnitt 1), Spur E (Abschnitt 2),
Integrator/R-Ende (Abschnitt 3). Dringlichkeit: **später** (alles läuft; Abschnitt 1a ist eine kleine sichtbare
Abweichung, siehe dort).

Seit A2 gilt (Kopf von `src/core/41-figuren.js`, 02 §4.5/§4.10):

- Figuren tragen `c.stage` (`'erwachsen'`, `'kind'`, …). `c.kind` (`'adult'`/`'kid'`) gibt es nicht mehr.
- Maße: `PS.Sim.metricsOf(c)` → `{ h, hw, hh, bw, bh, lh, speed, pantsH, … }`. Das ist `PS.Life.metrics(c)`, nur nie
  `null` (unbekannte Phase → `erwachsen`).
- Posen: `PS.Sim.poseName(c)` (heute `c.mode === 'use' && c.use ? c.use.pose : c.mode`) und `PS.Sim.poseDef(name)`
  (Definition aus `PS.R.poses`; unbekannt oder Pack in Quarantäne → `{}`). Flags: `hidden`, `behind`, `sleep`, …
- `PS.Sim.isSleeping(c)`: Schlafpose (`pose.sleep`, heute das Bett `lie`).
- `PS.Art.charBox(c)` liefert für unsichtbare Posen eine leere Fläche (`x1 < x0`), die nichts trifft.
- `PS.Art.drawSelect` zeichnet für unsichtbare Posen kein Herz. `drawActors`/`drawObjects`/`drawBubble`/`drawSelect`
  zeichnen nur, was `PS.Loc.visibleIn(e, view.loc, S)` erlaubt (Feature-Abfrage, Spur D).

## 1. Spur C (`60-ui.js`, `42-render.js`, `70-debug.js`)

**a) Bildchen der ausgewählten Figur** (`60-ui.js`, Zeile mit `A.drawHead(sel, 7, 8, sel.kind === 'kid' ? 9 : 10, …)`).

Problem: `sel.kind` gibt es nicht mehr. Das Kind bekommt im Bildchen oben links deshalb den Erwachsenenkopf (10×9 statt
9×8). Nur die UI-Schicht ist betroffen (nicht im Zeichen-Hash), alles andere ist gleich.

```js
const m = PS.Sim.metricsOf(sel);
A.drawHead(sel, 7, 8, m.hw, m.hh, A.faceFor(sel, sel.mode, st), sel.look);
```

**b) Posennamen** (alle drei Stellen verhalten sich heute gleich, sind aber an das Grundhaus gebunden):

| Stelle | heute | gewünscht |
|---|---|---|
| `60-ui.js` `hitWorld` | `if (c.mode === 'use' && c.use && c.use.pose === 'hidden') continue;` | Zeile streichen (`charBox` ist leer) oder `if (PS.Sim.poseDef(PS.Sim.poseName(c)).hidden) continue;` |
| `42-render.js` `frame` | `if (sel && !(sel.mode === 'use' && sel.use && sel.use.pose === 'hidden')) A.drawSelect(S, sel);` | `if (sel) A.drawSelect(S, sel);` |
| `70-debug.js` Invariante „hängt fest“ | `c.use.pose === 'lie' \|\| c.use.dur === 0` | `PS.Sim.isSleeping(c) \|\| c.use.dur === 0` |

**Testfall.** Kind auswählen: Kopf im Bildchen 9×8 (wie v0.1). Eine Pack-Pose mit `hidden: true` ist nicht antippbar und
hat kein Herz. Eine Pack-Schlafpose gilt im Fuzz nicht als „hängt fest“.

## 2. Spur E (`22-leben.js`)

- `PS.Life.stage(c)`: Der Rückfall `LEGACY[c.kind]` wird nach dem Merge nicht mehr gebraucht (kann bleiben).
- `PS.Life.spawn` und `PS.Life.blank` (Kern-Wunsch von Spur B): Die Figuren-Pipeline liest von einer Figur
  `stage`, `look` (`skin`, `hair`, `hairStyle`, `outfit` = Index in `PS.Sim.outfits()`, optional `beard`,
  `accessories`, `cheek`, `faceInk`, `mouthOpen`), `dir`, `anim`, `bounce`, `emote`, `talkT`, `mode`, `use`, `needs`
  (für die Stimmung) und `item`. Bitte alle Felder anlegen, die `PS.Sim.newState` je Figur anlegt (`makeChar` in
  `20-sim.js`).
- Getragene Figuren (`carried`): Die Grundpose `carried` ist im Kern leer (steht normal da). Wer anders aussehen soll
  (Baby auf dem Arm, 03 §2.1), bekommt eine eigene Pose oder ein `charLayer` im Pack `wachsen`.

## 3. Integrator / R-Ende

- **Vertragstest 6, Posen** (`packs.contract.test.js`, todo „Spur A (A2: Posen)“): Die Prüfung steht fertig in
  `test/core/figuren.test.js` („Jede Pose zeichnet in jeder erlaubten Phase …“): je Pose und erlaubter Phase
  (`pose.stages`, Standard alle) drei Varianten zeichnen; keine Ausnahme, kein NaN, kein Zufall, ≤ `LIMITS.rectsPerChar`.
  Für den Vertragstest nur die Posen des Packs nehmen (`PS.Packs.owner('poses', n) === p.id`).
- `test/fixtures/golden-A.json` (A2) beschreibt nur die Umbenennung `c.kind` → `c.stage`. A3 ersetzt die Datei.
- 03 §2.5 / 02 §4.10: `PS.R.looks` hat seit A2 `outfits` (Kernliste vorn, `alltag: false` = nicht im Kleiderschrank),
  `hairStyle` (short, long, pigtails) und `accessory` (leer). Listen für den Figurenmacher (`skin`, `hair`, `eyes`) fehlen
  noch; ihre Form (nur Farbe oder `{ skin, cheek, faceInk, mouthOpen }` nach 03 §2.3) legt am besten das Pack
  `familien-editor` in Welle 1 fest. Die Pipeline liest die Gesichtsfarben schon aus `look.cheek`/`faceInk`/`mouthOpen`.
