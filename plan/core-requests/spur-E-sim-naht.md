# Kern-Wunsch Spur E: Nähte zu 20-sim.js, 21-autonomie.js, 25-dinge.js, 40-art.js, 41-figuren.js

**An:** Spur A (falls sie noch läuft), sonst Integrator in R-Ende.
**Dringlichkeit:** später (R-Ende). Auf `core/E` läuft alles über Übergänge; nichts davon blockiert.

Spur E hat `S.cat` durch `S.pets[]` ersetzt, das Tempo (Teilschritte) und den Kalender umgesetzt sowie Figuren
erzeugen, Ablage und Tragen gebaut. Damit das ohne fremde Dateien geht, gibt es Übergänge. Diese Punkte
sollte Spur A übernehmen, damit die Übergänge in R-Ende wegfallen können.

## 1. Tiere über `PS.Pets` statt `S.cat`

**Problem:** `S.cat` ist auf `core/E` nur noch ein nicht aufzählbarer Verweis auf das Tier `katze` (nicht im
Spielstand, nicht im Hash). Code mit `S.cat` funktioniert, kennt aber nur die Katze. Ein zweites Tier (Pack
`haustiere`) würde in `Cmd.pickUp/hold/drop` als Figur behandelt.

**Gewünscht:**
- `Cmd.pickUp/hold/drop`: `if (PS.Pets.isPet(S, e)) return PS.Pets.pickUp(S, e) / hold(S, e, x, y) / drop(S, e, x, y);`
  `PS.Pets.drop` erledigt Körbchen (Typ `species.bed`) und Landen. `petDropped` sendet weiter `PS.Sim.dropAt`.
- `decide` (Streicheln) und `arrive`/Modus `pet`: Tier aus `PS.Pets.list(S, loc)` wählen, im Ziel die Tier-id
  merken (`goal = { type: 'pet', petId }`), dann `PS.Pets.find(S, goal.petId)`.
- `tickOnce`: `PS.Pets.update(S, dt, realDt)` statt `Sim.updateCat(S, dt)`. Ohne `realDt` stehen Tiere in der
  Pause ganz still (Fallen und Hüpfen sollen in Echtzeit weiterlaufen, 02 §4.13).
- `newState`: `PS.Packs.run('newGame', S)` aufrufen. Das Kernpack `katze` legt die Katze dann selbst an
  (oder übernimmt eine alte `S.cat`); `newState` braucht kein `cat` mehr.
- `drawActors` (40-art.js): nur Tiere des angezeigten Ortes zeichnen (`PS.Pets.list(S, view.loc)`), Figuren
  ebenso.

**Testfall:** zweites Tier `PS.Pets.spawn(S, 'katze', { x: 60 })` aufheben, auf das Körbchen fallen lassen →
schläft; auf den Boden → sitzt. `grep "S\.cat" src` = 0 Treffer, danach kann R-Ende den Verweis in
`PS.Pets.ensure` streichen.

## 2. Zeit: Spielzeit und Echtzeit, `S.gameTime`, `toggleDay`

- `PS.Time.step` zählt `S.gameTime` hoch und ruft je Teilschritt `tickOnce(S, Spielzeit, Echtzeit)`.
  **`tickOnce` soll `S.gameTime` nicht selbst erhöhen** (sonst doppelt).
- `Cmd.toggleDay`: nach dem Setzen von `S.clock` `PS.Time.sync(S)` aufrufen. Dann kommen `dayStart`/`nightStart`
  sofort, nicht erst beim nächsten Bild.
- **Testfall:** `Cmd.toggleDay(S)` zweimal (Nacht → Morgen) ohne weiteren Schritt → `S.day` ist schon erhöht.

## 3. Neue Figuren: Laufzeitfelder

**Problem:** `PS.Life.spawn` und `recall` bauen den Datensatz (Kernfelder aus 02 §4.10) und setzen die
Laufzeitfelder wie `makeChar` heute (`mode, route, stairT, goal, use, idleT, autoWait, cmdT, vy, bubble, bubbleT,
emote, talkT, bounce, anim, stepT, partner`). Ändert Spur A die Figur, fehlen neuen Figuren diese Felder.

**Gewünscht:** `PS.Sim.initChar(S, c)` füllt Laufzeitfelder einer Figur (`makeChar` kann es selbst nutzen).
Spur E ruft es schon mit Feature-Abfrage auf (`if (typeof Sim.initChar === 'function')`).

**Testfall:** `PS.Life.spawn(S, { stage: 'teen', look: {} })`, 10 min simulieren, `check()` grün.

## 4. Weggehen (`leave`) und Ziele

`PS.Life.leave` schickt die Figur mit `Sim._internal.setRoute` zum `entry` und setzt `c.goal = { type: 'leave' }`.
Bitte `arrive` für unbekannte Zieltypen so harmlos lassen wie heute (Modus `idle`, `goal = null`), oder
`PS.Sim.walkTo` mit einem Rückruf anbieten, den Spur E statt der Abfrage in `PS.Life.tick` nutzen kann.
Außerdem nutzt Spur E `Sim._internal.cancel` (Plätze freigeben) – bitte erhalten oder als `PS.Sim.cancel` anbieten.

## 5. Tragen (02 §4.10, §4.20)

- `PS.Sim.dropAt`: Baby oder Kleinkind auf eine Figur ab `teen` → `PS.Sim.attach(S, baby, c)` (nicht übernehmbar).
- Zeichnen: Pose `carried` (03 §2.1: Arme vor dem Bauch, Babykopf an der Schulter); Getragenes direkt nach dem
  Halter zeichnen. Heute steht ein getragenes Kind als normale Figur am Halter.
- Grundpose `carried` im Pack `kern` registrieren.

## 6. `c.kind` → `c.stage` (A2)

`PS.Life.setStage` setzt `c.kind` (Übergang) nur, wenn die Figur das Feld hat; `spawn` setzt es für neue Figuren
aus den Maßen (`h ≤ 18` → `kid`). Nach A2 kann R-Ende beides streichen.
