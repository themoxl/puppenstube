# Kern-Wunsch Spur D → Spur A: Simulation und Zeichnen je Ort

**Von:** Spur D (Orte und Reisen) · **An:** Spur A (Inhalt und Simulation) · **Dringlichkeit:** blockiert (W1b: `ausbau`, `spielplatz`, `stadt`) für 1–4, später für 5–7

Spur D hat `PS.Loc` fertig gebaut (02 §4.12, Beschreibung im Kopf von `src/core/10-orte.js`). Was jetzt noch fehlt,
liegt in Dateien von Spur A. Für `zuhause` rechnen alle Funktionen exakt wie bisher, die Hashes bleiben also gleich.

## 1. Zeichnen und Antippen nur im angezeigten Ort (`40-art.js`, `41-figuren.js`)

- **Problem:** `drawObjects` und `drawActors` zeichnen alle Objekte, Figuren und Tiere, auch solche aus anderen Orten
  und solche, die gerade unsichtbar unterwegs sind.
- **Signatur:** `PS.Loc.visibleIn(e, loc) → boolean`. Gilt für Figuren, Tiere und Objekte. Wer unterwegs ist
  (`e.travel.phase === 'away'`, auch ein Auto mit `moveVia`), ist nirgends sichtbar.
- **Beispiel:** `if (!PS.Loc.visibleIn(o, view.loc)) continue;` in `drawObjects`, `drawActors`, `drawBubble` und `drawSelect`.
- **Modus `travel`:** Solange `c.travel.phase === 'walk'`, geht die Figur sichtbar zur Tür, zum Portal oder zum Auto.
  Bitte dabei die Laufbeine zeigen, also wie `walk`. Bei `'wait'` steht sie.
- **Testfall:** Mama hat `loc: 'testort'`. `drawActors` mit `view.loc` `zuhause` zeichnet sie nicht, mit `'testort'` schon.

## 2. Geometrie je Entität statt `PS.W` (`20-sim.js`, `21-autonomie.js`)

- **Problem:** `W.FLOOR_Y`, `W.clampX`, `W.route`, `W.stairPos`, `W.objRect`, `W.landing`, `W.placeX`, `W.WALK` und
  `PS.WORLD_W` gelten nur für `zuhause`.
- **Signatur:**
  - `const L = PS.Loc.of(e);`
  - dann `L.floorY(level)`, `L.clampX(level, x)`, `L.route(l0, x0, l1, x1)`, `L.objRect(o)`, `L.landing(x, y)`,
    `L.placeX(level, x, w)`, `L.levels[level].walk`, `L.width`
  - Gehen entlang `e.route`: `PS.Loc.walk(e, dt, speed) → fertig?`. Das ist dieselbe Rechnung wie `stepRoute`, aber
    mit dem Treppen-Graphen. Ein Treppen-Schritt hat `stair`, wenn der Ort mehr als eine Treppe hat, und
    `L.stairFor(step)` liefert sie.
- **Beispiel:** `setRoute`: `e.route = PS.Loc.of(e).route(e.level, e.x, level, x)`. `stepRoute(e, dt, speed)` wird zu
  `PS.Loc.walk(e, dt, speed)`. `Cmd.hold`: `U.clamp(x, 8, PS.Loc.of(e).width - 8)`.
- **Testfall:** Eine Figur im Testort-Turm (3 Ebenen) geht mit `Cmd.goto` auf Ebene 2. Siehe `test/core/orte.test.js` › „Treppen-Graph“.

## 3. Portale und Hotspots beim Loslassen (`25-dinge.js`, `Cmd.dropAt`)

- **Problem:** Eine Figur, die auf ein Portal fallen gelassen wird, soll reisen (02 §4.12, KW4). Auf einem Hotspot soll
  `charDropped` mit `onHotspot` kommen.
- **Signatur:**
  - `PS.Loc.portalOf(o) → { to, arriveAt, dur, pick } | null` (Typfeld `portal` oder Kurzform `use.travel`)
  - `PS.Loc.usePortal(S, c, o, { fromUser: true }) → boolean`
  - `PS.Loc.hotspotAt(loc, x, y) → hotspot | null`
- **Beispiel:**
  - Objekt mit Portal: `if (PS.Loc.portalOf(o) && !PS.Loc.portalOf(o).pick && PS.Loc.usePortal(S, c, o, { fromUser: true })) return true;`
    Vorher kommt `receive`, danach `use`.
  - Hotspot: `const h = PS.Loc.hotspotAt(PS.Loc.locId(c), x, y); if (h) e.onHotspot = h;`
- **Testfall:** Das Kind wird auf die Testort-Leiter fallen gelassen und kommt im Turm an der Luke an. Wird es auf die
  Haustür gezogen, kommt `charDropped` mit `onHotspot.id === 'haustuer'`.

## 4. `walkTo` über Ortsgrenzen (`20-sim.js`)

- **Signatur:** `PS.Loc.travel(S, c, loc, { then: { level, x, goal } })`. Nach der Ankunft setzt der Kern `c.mode = 'walk'`,
  `c.route` zum Ziel und `c.goal = goal`. `arrive` von Spur A übernimmt dann wie gewohnt, z. B. für `goal.type === 'use'`.
  Den Platz im Ziel (`occ`) reserviert `walkTo` selbst.
- **Testfall:** `test/core/reisen.test.js` › „walkTo über Ortsgrenzen“.

## 5. Autonomie nur im eigenen Ort (`21-autonomie.js`)

- **Problem:** `bestObjectFor`, Gesprächspartner und Katze werden heute über alle Orte gesucht.
- **Beispiel:** `if (PS.Loc.locId(o) !== PS.Loc.locId(c)) continue;`. Distanzen über `PS.Loc.of(c).distance`.
  Schlendern über `PS.Loc.of(c).levels`, nicht `1 - c.level`.

## 6. Zimmerlicht je Ort (`20-sim.js` `roomLit`)

- **Beispiel:** Nur Objekte mit `PS.Loc.locId(o) === loc` des Zimmers zählen. Dazu `PS.Loc.of(o).roomAt(o.level, o.x + 4)`.
  `drawNight` (Spur D) ruft weiter `PS.Sim.roomLit(S, r.id)`. Zimmer-Ids sind je Ort eindeutig, bei Packs `<pack>:<zimmer>`.

## 7. Welt (`24-welt.js`)

- `PS.World.isFree(loc, level, x, w, S)` → `PS.Loc.get(loc).isFree(level, x, w, S)`. Das berücksichtigt nur
  Bodenobjekte dieses Ortes, ohne Getragenes. Der 6. Parameter `exceptId` nimmt ein Objekt aus.
- Platzierungen in einem unbekannten Ort überspringen: `if (!PS.Loc.get(pl.loc)) continue;`.
