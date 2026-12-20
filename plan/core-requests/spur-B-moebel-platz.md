# Kern-Wunsch Spur B → Spur D: Möbel-Platz je Ort (`L.placeX`)

Von: Spur B (Spielstand, `src/core/50-save.js`). An: Spur D (`10-orte.js`).
Dringlichkeit: **später** (Behelf in `50-save.js`: `PS.W.placeX` für `zuhause`, sonst `L.dropRange` bzw. `[0, L.width − w]`).

**Problem.** Beim Laden stellt der Spielstand bewegliche Möbel wieder hin (wie v0.1: ganz in ein Zimmer oder in den
Garten, nie in eine Wand). Das macht heute `PS.W.placeX`, das es nur für das Haus gibt.

**Signatur.** `L.placeX(level, x, w)` → x, sodass `[x, x + w)` ganz in einem Zimmer bzw. im Freien dieses Ortes liegt.
Für `zuhause` = heutiges `PS.W.placeX`.

**Beispiel.** `o.x = L.placeX(o.level, Math.round(x), PS.R.types[o.type].w)`.

**Testfall.** Für jedes Grundhaus-Objekt gilt `L.placeX(level, x, w) === x` an seinem Startplatz; `x = 1e9` landet in
`[0, L.width − w]`.

**Was der Spielstand sonst von `L` liest:** `PS.Loc.get(id)` (`null` für unbekannte Orte), `PS.Loc.of(e)`, `PS.Loc.home`,
`L.id`, `L.width`, `L.levels` (Anzahl der Ebenen), `L.entry` (Figuren in unbekannten Orten stehen dort),
`L.clampX`, `L.floorY`, `L.landing` (Figuren in der Hand werden dort gespeichert, wo sie landen würden), `L.dropRange`.
