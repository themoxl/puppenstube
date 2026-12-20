# Kern-Wunsch Spur E: was Leben und Tiere von PS.Loc brauchen

**An:** Spur D (falls sie noch läuft), sonst Integrator in R-Ende.
**Dringlichkeit:** später.

Spur E benutzt von einem Ortsobjekt `L` (02 §4.12) nur: `id`, `group`, `width`, `entry`, `levels[l].walk`,
`floorY(level)`, `clampX(level, x)`, `landing(x, y)`, `objRect(o)`. Bitte diese Felder für jeden Ort stabil halten.

- `PS.Life.leave` geht zum `entry`, `recall` kommt am `entry` herein (24 px Richtung Ortsmitte). Bekommt `zuhause`
  den Hotspot `haustuer`, wäre `entry` = vor der Haustür ideal; sonst bitte `PS.Loc.door(locId)` → `{ level, x }`
  anbieten, dann nutzt Spur E das.
- Wege laufen heute über `PS.Sim._internal.setRoute/stepRoute` (Spur A, nur `zuhause`). Für Tiere und Figuren in
  anderen Orten müssen diese Helfer `L.route` des eigenen Ortes nehmen.
- Ortsgruppen: `PS.Life.atHome` und `family` vergleichen `L.group || L.id`.
- Reisen: getragene Entitäten (Modus `carried`) folgen dem Halter auch im Ort (`PS.Life.tickCarried` setzt
  `e.loc = halter.loc`). `travelGroup` mit `moveVia` braucht dafür nichts weiter; Insassen über `seats`
  (`PS.Sim.attach(S, c, auto)`) fahren mit.

**Testfall:** Testort `test/fixtures/testort.js`: `PS.Life.spawn(S, spec, { loc: 'testort' })` steht am `entry`
des Testorts; `PS.Pets.spawn(S, 'katze', { loc: 'testort' })` läuft dort umher, ohne den Weg zu verlassen.
