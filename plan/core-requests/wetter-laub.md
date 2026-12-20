# Kern-Wunsch wetter: Baum und Busch des Grundhauses über die Themenfarben zeichnen

- **Problem:** `src/packs/00-grundhaus/10-moebel.js` zeichnet `tree` (Z. 507 ff.) und `bush` mit festen Farben
  (`C.grassDark`, `C.green`, `C.grassLight`). Laut `plan/02-architektur.md` („Themenfarben“) sollen sie `A.theme('laub', …)`,
  `laubDunkel` und `laubHell` nehmen. wetter setzt diese Schlüssel je Jahreszeit (Herbst orange, Winter graugrün),
  das Gras wechselt schon, der Baum bleibt aber grün.
- **Gewünscht:** Krone über `PS.Theme.get('laubDunkel', C.grassDark)`, `get('laub', C.green)`,
  `get('laubHell', C.grassLight)`; Busch genauso. Ohne wetter bleibt alles wie heute (Rückfallfarben).
- **Behelf im Pack:** Render-Hook `wetter:schmuck` malt im Herbst bunte Blätter in jede Krone mit Tag `baum`.
  Er bleibt auch danach sinnvoll (gemischtes Herbstlaub).
- **Dringlichkeit:** später.
- **Testfall:** Neues Spiel mit wetter, `S.day = 16` (Herbst), 3 s Überblendung: Der Zähl-Kontext beim Zeichnen von
  `baum` enthält die Farbe `api.farben('herbst').laub` (`#e8a33c`).
