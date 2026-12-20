# Kern-Wunsch Spur D → R-Ende: zuhause und die Grenze von 16 Orten

**Von:** Spur D (Orte und Reisen) · **An:** Integrator (R-Ende) · **Dringlichkeit:** später (vor `core-v2` entscheiden)

## Problem

02 §4.12 sagt: Das Haus wird der Ort `zuhause` im Pack `grundhaus`. Der naheliegende Weg wäre
`PS.Packs.addTo('grundhaus', { locations: [ZUHAUSE] })`. Dann zählt `zuhause` aber in `02-packs.js` zur Grenze
`PS.LIMITS.locs = 16`. Der eingefrorene Fundament-Test `test/core/packs.test.js` („Grenzen: 6 Bedürfnisse,
16 Orte …“) registriert jedoch 17 Packs mit je einem Ort und erwartet, dass `ort16` aktiv ist. Mit `zuhause` in der
Registry wird schon `ort16` abgelehnt, und der Test schlägt fehl.

## Behelf in Spur D

- `zuhause` ist ein **Kern-Ort**: `src/packs/00-grundhaus/30-haus.js` ruft `PS.Loc.define(ZUHAUSE, 'grundhaus')`.
- `PS.Loc.get/list/of/path` kennen Kern-Orte und Pack-Orte (`PS.R.locations`) gemeinsam, `PS.Loc.owner('zuhause')`
  liefert `'grundhaus'`.
- In `PS.R.locations` steht `zuhause` **nicht**. Wer Orte braucht, nimmt `PS.Loc.list()`.
- Folge: Es gehen 16 Pack-Orte **plus** `zuhause`, zusammen 17. Der 17. Pack-Ort wird abgelehnt.
  `test/core/orte.test.js` prüft genau das.

## Gewünschte Entscheidung

Eine der beiden Möglichkeiten:

1. **So lassen.** In 02 §4.19 steht dann „16 Orte aus Packs, dazu `zuhause`“.
2. **`zuhause` mitzählen.**
   - `packs.test.js` „Grenzen“ auf 15 Pack-Orte ändern: `ort15` geht, `ort16` wird abgelehnt.
   - In `30-haus.js` die Zeile `const L = PS.Loc.define(ZUHAUSE, 'grundhaus');` ersetzen durch
     `PS.Packs.addTo('grundhaus', { locations: [ZUHAUSE] }); const L = PS.Loc.build(ZUHAUSE);`.
     `build` legt je Definition genau ein Ortsobjekt an. `PS.Loc.get('zuhause')` liefert dann über `PS.R.locations`
     dasselbe Objekt, und `PS.W.route === L.route` bleibt.
   - In `test/core/orte.test.js` den Test „Grenzen: 16 Orte …“ auf 15 + `zuhause` = 16 ändern.

## Testfall

`test/core/orte.test.js` › „Grenzen: 16 Orte aus Packs gehen (dazu zuhause), der 17. wird abgelehnt“. Bei
Möglichkeit 2: 15 Pack-Orte gehen, der 16. wird abgelehnt, `PS.Loc.list().length === 16`.
