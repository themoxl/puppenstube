# Kern-Wunsch natur: Filter `ambient` für Orte ohne eigene Untermalung

- **Problem:** `src/boot/main.js` (`ambient(S)`) gibt `L.ambient` direkt an `PS.audio.ambient(mode, name)`. Orte ohne
  eigene Untermalung (`zuhause`, `ausbau:*`, `nachbarn`) bekommen damit fest den Kern-Standard aus
  `src/core/30-audio.js` (`DEFAULT_AMBIENT`: ein einzelner `bird` am Tag, `cricket` nachts). Ein Pack kann das nicht
  ersetzen, ohne fremde Ortsobjekte zu ändern (Grundregel 6). Die Eltern wünschen sich schönere Vogelstimmen
  (Morgenchor, Abendamsel, Jahreszeiten, Wetter, drinnen leiser).
- **Gewünscht (im Zweig `klang/natur` umgesetzt, 2 Zeilen):**
  - `src/core/01-ereignisse.js`: `'ambient'` in `FILTERS`.
  - `src/boot/main.js`: `const name = PS.filter('ambient', (L && L.ambient) || null, { S, loc: L ? L.id : null, mode });`
  - Ohne Abonnenten bleibt alles wie bisher (ein Vergleich je Bild).
- **Nutzung:** `natur` meldet `filters: { ambient(v, e) { … } }` nur an, wenn `PS.Events.isFilter('ambient')`. Es lässt
  jede vorhandene Untermalung (`v` gesetzt) unverändert und belegt nur leere: `natur:garten` (zuhause),
  `natur:draussen` (Orte mit `outdoor`), `natur:drinnen` (sonst). Elternschalter aus: `natur:still` (leere Listen).
- **Behelf ohne den Wunsch:** keiner nötig; ohne den Filter registriert `natur` keinen Filter, und es bleibt der
  Kern-Standard.
- **Dringlichkeit:** blockiert (ohne den Filter hört man natur nicht).
- **Testfall:** `test/packs/natur.test.js` „Nie doppelt“: mit allen Packs liefert
  `PS.filter('ambient', L.ambient, { S, loc, mode })` für jeden Ort mit eigener Untermalung genau diese, für
  `zuhause` `natur:garten`, für `nachbarn` `natur:draussen`, für `ausbau:dachboden` `natur:drinnen`.
