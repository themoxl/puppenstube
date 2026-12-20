# Kern-Wunsch garten: `use.tick` aufrufen, Tipp-Punkt in `tap`

**Stand: erledigt (Kernpflege).** `use.tick` wird aufgerufen, `tap` bekommt den Tipp-Punkt `r.px/r.py`.

Von: Pack `garten` (Stufe 2, auf `core-v2`). Dringlichkeit: **später** (beides hat einen Behelf im Pack).

## 1. `use.tick(S, c, o, dt)` wird nicht aufgerufen

- **Problem:** 02 §4.8 nennt `use.tick(S, c, o, dt)`. `src/core/20-sim.js` (`updateChar`, `case 'use'`) ruft aber nur
  `rateMod`, die Pose-`fx` und am Ende `use.end` auf. Das Beet möchte beim Benutzen Mulde für Mulde säen, gießen oder
  ernten (alle 1,3 s), damit das Kind den Fortschritt sofort sieht.
- **Gewünscht:** im Zweig `case 'use'` nach `c.use.t += dt`:
  `if (u.tick) hook(typeOwner(o.type), u, u.tick, 'use.tick', S, c, o, dt);`
- **Behelf heute:** `garten:beet` tut die ganze Arbeit in `use.end` (nicht unterbrochen). Läuft `use.tick`, zählt
  das Pack die erledigten Mulden und lässt `end` dann nichts doppelt tun.
- **Testfall:** Ein Typ mit `use.tick`, der einen Zähler erhöht. Nach `Cmd.use` und 3 s Benutzen ist der Zähler > 0.

## 2. Tipp-Punkt `r.tx`/`r.ty` in `tap(S, o, r)` (K9, auch musik)

- **Problem:** `Cmd.tapObj` übergibt nur das Rechteck mit `cx`. Das Beet weiß nicht, welche der drei Mulden das
  Kind angetippt hat.
- **Gewünscht:** `Cmd.tapObj(S, o, x, y)` setzt `r.tx = x`, `r.ty = y` (Weltkoordinaten), wenn die Bedienung den
  Punkt kennt.
- **Behelf heute:** Feature-Abfrage im Pack (`typeof r.tx === 'number'`). Ohne den Punkt nimmt das Beet die erste
  passende Mulde.
- **Testfall:** `test/packs/garten.test.js` „Beet antippen …“ (Teil „mit Tipp-Punkt“) läuft dann auch über
  `Cmd.tapObj` statt über den direkten Aufruf.

## Hinweis

`objectMoved` kommt heute nur bei Reisen (`10-orte.js`), nicht beim Abstellen mit dem Finger (`Cmd.dropObj`). Das Pack
erkennt das Abstellen der Gießkanne deshalb selbst in `type.tick` (`o.held` wechselt). Kein Wunsch, nur zur Kenntnis
für `PS.World.moveObject` (Entscheidung 8).
