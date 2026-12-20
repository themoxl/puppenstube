# Kern-Wunsch Spur D → Spur B: Orte im Spielstand

**Von:** Spur D (Orte und Reisen) · **An:** Spur B (Spielstand) · **Dringlichkeit:** später (vor W1b `ausbau`, `spielplatz`)

## Problem

`50-save.js` begrenzt Positionen heute mit `W.clampX`, `W.FLOOR_Y` und `PS.WORLD_W`. Diese Werte gelten nur für
`zuhause`.

## Gewünscht

- **Speichern und Laden von `loc`:**
  - betrifft Figuren, Tiere und Objekte.
  - Ein unbekannter Ort bleibt im Datensatz (`PS.Loc.locId(e)` liefert dann `zuhause`, 02 §4.14).
- **Begrenzen je Ort:**
  - Mit `const L = PS.Loc.of(e)` gelten `L.levels[level]` (gültige Ebene), `L.clampX(level, x)` und `L.floorY(level)`.
  - Für Objekte zusätzlich `L.placeX(level, x, w)` und `x ∈ [0, L.width − w]`.
- **Reisezustand nie speichern:**
  - `e.travel` (Figuren und Tiere) und `o.travel` (Auto mit `moveVia` unterwegs) sind Laufzeit des Reisens.
  - Wer beim Speichern unterwegs war, steht nach dem Laden in seinem alten Ort (`loc` ändert sich erst bei der Ankunft).
  - Ein Objekt mit `o.travel` steht wieder an seinem alten Platz. Bleibt `o.travel` im Stand, ist das Objekt
    unsichtbar. Deshalb beim Laden verwerfen.
- **`view.loc`:** im Format v2 (`"view": { "loc": … }`). Beim Laden ist ein unbekannter Ort `zuhause`.

## Beispiel

```js
const L = PS.Loc.of(sc);                      // sc = gespeicherte Figur
c.level = L.levels[sc.level] ? sc.level : L.entry.level;
c.x = L.clampX(c.level, num(sc.x, 0, L.width, L.entry.x));
c.y = L.floorY(c.level);
```

## Testfall

- Mama mit `loc: 'testort'` und `x: 400` speichern und wieder laden: Sie steht im Testort bei 400.
- Ohne das Pack `testort` laden: `loc` bleibt `'testort'`, gezeichnet wird sie in `zuhause`.
- Ein Auto mit `o.travel` laden: Das Feld ist weg, das Auto steht sichtbar am alten Platz.
