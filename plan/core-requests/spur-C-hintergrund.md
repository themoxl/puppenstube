# Kern-Wunsch Spur C → Spur D: statischer Hintergrund, Kamera-Mitte, Theme-Stand

Dringlichkeit: **später** (Behelf in Spur C vorhanden, Abnahme „Zuhause ≤ 900 fillRect“ hängt daran)

## Problem

`PS.Render.frame` speichert `L.backdrop` je Ort in einer Offscreen-Fläche zwischen (02 §4.12: „statischer Hintergrund →
wird pro Ort zwischengespeichert“). Vorher misst der Kern, ob der Hintergrund wirklich statisch ist
(`PS.Render.backdropStatic(S, L)`: zwei Zeitpunkte, Protokolle vergleichen). Für `zuhause` ist er es nicht:
`drawHouse` (packs/00-grundhaus/30-haus.js) zeichnet den **Schornsteinrauch** mit `S.time`. Deshalb zeichnet der Kern
das Haus heute weiter direkt: ≈ 2.100 fillRect je Bild statt ≈ 730 (Messung mit erzwungenem Cache in
`test/core/render.test.js`, „Budget“).

## Gewünscht

1. Rauch aus `drawHouse` in `L.backdropDyn` von `zuhause` (z. B. `A.drawSmoke(S)`), Reihenfolge danach egal
   (überlappt nichts). Danach liefert `PS.Render.backdropStatic(S, PS.Loc.get('zuhause'))` true, und der Cache greift
   im Browser von selbst. Der Zeichen-Hash ändert sich nur in der Reihenfolge der drei Rauch-Rechtecke
   (`golden-D.json`).
2. `focusX` in der Ortsdefinition: x, auf das die Kamera beim Start, nach dem Drehen und beim ersten Besuch schaut.
   `zuhause`: `(HOUSE_L + HOUSE_R) / 2` = 208. Behelf in `60-ui.js`: für `PS.Loc.home` die Hausmitte aus `PS.W`,
   sonst `L.width / 2`.
3. `PS.Theme.version()`: Zähler, den `set`/`clear` erhöhen. Der Hintergrund-Cache zeichnet neu, wenn er sich ändert
   (Jahreszeit färbt Gras und Laub). Behelf: ohne `version` gilt 0; Packs können `PS.Render.invalidate('backdrop:')`
   rufen. Zusätzlich wäre `seasonChange` → `PS.Render.invalidate('backdrop:')` im Theme-Setzer sinnvoll.

## Beispiel

```js
// 10-orte.js / 30-haus.js
backdrop(A, S, view) { A.drawGround(S, view.camX, view.viewW); A.drawHouse(S); A.drawDoors(S); },  // ohne Rauch
backdropDyn(A, S, view) { A.drawSmoke(S); },
focusX: 208,
// 43-himmel.js
let version = 0;
PS.Theme = { set(id, c) { …; version++; return true; }, clear(id) { …; version++; }, version: () => version, … };
```

## Testfall

```js
const g = H.game();
assert.strictEqual(g.PS.Render.backdropStatic(g.S, g.PS.Loc.get('zuhause')), true);
// test/core/render.test.js „Budget“ dann ohne cache.mode = 'force'
```
