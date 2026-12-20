# Kern-Befunde aus dem Rebase von `schwimmbad` auf `core-v2`

**Stand: erledigt (spielbar-3).** 1: `drawObject` rechnet mit `PS.Loc.of(o).objRect(o)`. 2: `kern:heimweg` wie oben (Familie gemeinsam). 3: `hitWorld` fragt `type.hit`; schwimmbad nutzt es statt der Hotspots (Fix-Runde).

Von: Pack `schwimmbad` (Welle 5) an Kernpflege/Integrator. Dringlichkeit: **später** (alle drei haben im Pack
einen Behelf). Gefunden beim Smoke und beim Aktivitätsmix mit dem echten Kern.

## 1. Wand- und Deckendinge fremder Orte werden mit der Geometrie von `zuhause` gezeichnet

- Problem: `src/core/40-art.js` `drawObject` rechnet `const r = W.objRect(o)` mit `W = PS.W`, also immer mit dem
  Ortsobjekt von `zuhause`. Der Treffertest (`60-ui.js` `hitWorld`) nimmt richtig `PS.Loc.of(o).objRect(o)`.
  Folge: Ein Typ mit `ceiling: true` in einem Ort mit eigenem `ceilY` hängt an der Decke des Erdgeschosses von
  `zuhause` (y ≈ 126 statt 64), Bild und Trefferfläche liegen auseinander. Bodendinge stimmen nur, weil
  `floorY` 190 überall gleich ist; ein Ort mit anderem `floorY` wäre ganz verschoben.
- Gewünscht: `const r = PS.Loc.of(o).objRect(o);` in `drawObject`.
- Behelf im Pack: Deckenlampe als `wall: 118` statt `ceiling: true` (bleibt nach der Korrektur richtig).
- Testfall: Ort mit `levels: [{ floorY: 190, ceilY: 64 }]`, Typ `ceiling: true, h: 8`; `PS.Render.frame` mit
  Zähl-Kontext zeichnet das Objekt bei y = 64.

## 2. Die Startfamilie kommt von Ausflügen nie von selbst heim

- Problem: `grundhaus` `startFamily` (`40-familie.js`) legt Figuren ohne `home`, `loc` und `ext` an.
  `kern:heimweg` (`21-autonomie.js`) beginnt mit `if (!('home' in c)) return null;` (Übergang „vor Spur E“).
  Mama, Papa und Kind gehen deshalb auch nachts nicht aus einem Pack-Ort nach Hause. `PS.Life.homeOf` behandelt
  ein fehlendes Feld dagegen schon als `PS.Loc.home`.
- Gemessen (Aktivitätsmix, 60 min, nur `schwimmbad`): ohne eigenen Heimweg blieb Mama 59 von 60 Minuten im Bad,
  `kern:schlendern` 35 % (Vertragstest 8 rot).
- Gewünscht: `kern:heimweg` nutzt `homeOf(c)` (fehlt → `PS.Loc.home`), oder `startFamily` setzt `home`, `ext: {}`.
- Behelf im Pack: Aktion `schwimmbad:heimgehen` (nach `bleibSek` nehmen Große die Kinder mit heim) und
  `c.ext || (c.ext = {})`.
- Testfall: Mama reist in einen Pack-Ort, Uhr auf 22:00 → `rank(mama)` enthält `kern:heimweg`.

## 3. `type.hit` wird nicht ausgewertet

- Problem: 02 §4.2 nennt `hit(o, x, y, r)` als optionalen Treffertest, `hitWorld` prüft aber nur das Rechteck.
  Die Becken liegen unter der Bodenlinie (Wasser 8–16 px tief); das sichtbare Wasser war nicht antippbar.
- Gewünscht: In `hitWorld` vor dem Rechteck `t.hit` fragen, wenn vorhanden (auch für `Cmd.drop`, siehe ausflug).
- Behelf im Pack: je Becken ein Hotspot unter der Bodenlinie, `hotspotTapped` tippt das Becken an bzw. schickt die
  ausgewählte Figur hinein; `tapTarget` liefert dort `null`.
