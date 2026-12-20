# Kern-Wunsch Spur B → Spur A: Laden ohne Neues-Spiel-Haken, stille Objekte, Platzierungen eines Packs

Von: Spur B (Spielstand, `src/core/50-save.js`). An: Spur A (`20-sim.js`, `24-welt.js`, `00-grundhaus/10-moebel.js`).
Dringlichkeit: **später** (Behelfe mit Feature-Abfrage sind in `50-save.js`).

## 1. `PS.Sim.newState({ load: true })`

**Problem.** `PS.Save.apply(data)` baut den Stand auf einem neuen Spiel auf (`PS.Sim.newState`). Sobald `newState` die
Neues-Spiel-Kette ausführt (Platzierungen, `newGame`, `loaded`, `stateNew`), liefe sie beim Laden mit: doppelte
Haken, falsche Ereignisse. `apply` führt seine eigene Kette aus (`sanitize`, Platzierungen neuer Packs, `added`,
`loaded`, `stateLoaded`).

**Signatur.** `PS.Sim.newState(opts)`; `opts.load === true` heißt: Grundzustand mit Startfamilie und Platzierungen aller
aktiven Packs, aber **ohne** `PS.Save.initExt`, `newGame`, `loaded` und `stateNew`. `apply` ruft schon heute
`PS.Sim.newState({ load: true })`.

**Neues Spiel** (ohne `opts.load`), Reihenfolge nach 02 §4.1/§4.14:
```js
// … Startfamilie, Platzierungen …
if (PS.Save && PS.Save.initExt) PS.Save.initExt(S);   // S.ext[id] = sanitize(undefined, 0, S)
PS.Packs.run('newGame', S);
PS.Packs.run('loaded', S);
PS.emit('stateNew', { S });
```

**Testfall.** Ein Pack zählt `newGame`/`loaded`: `H.game({ save })` ruft `newGame` 0× und `loaded` 1×; `H.game()` ruft
beide je 1×, `S.ext[id]` ist danach `sanitize(undefined, 0)`.

## 2. `PS.World.makeObject(S, spec)`

**Problem.** Objekte im Stand, die das neue Spiel nicht hat (aus der Kiste, von Packs, verwaist und wiederbelebt),
muss `apply` anlegen, ohne `objectAdded` zu senden. Behelf heute: eigene Form
`{ id, type, loc, level, x, state: { on, t, open, wiggle, v } + type.state, ext: {} }`.

**Signatur.** `PS.World.makeObject(S, { id, type, loc, level, x })` → Objekt in der Kern-Form (§4.2, `o.ext`, alle
`state`-Startwerte), **nicht** in `S.objects` eingetragen, ohne Ereignis. `null` bei unbekanntem Typ.

**Testfall.** `makeObject` liefert für jeden Grundhaus-Typ ein Objekt mit allen `type.state`-Feldern; `S.objects` bleibt
gleich; kein `objectAdded`.

## 3. `PS.World.placePack(S, packId)`

**Problem.** Ein Pack, das in einem alten Stand neu ist, bekommt beim Laden erst seine Platzierungen, dann `added(S)`
(02 §4.3/§4.14). Die Platzierungslogik (`ifFree`, `replace`/`base`, unbekannter Ort still übersprungen) gehört Spur A.
Behelf heute in `50-save.js` (`placePack`): `PS.World.isFree` + `PS.World.addObject`, `replace` setzt `base` selbst.

**Signatur.** `PS.World.placePack(S, packId)`: alle Platzierungen dieses Packs auf einen bestehenden Stand anwenden
(`ifFree` gegen `S`, vorhandene IDs überspringen), sendet `objectAdded`. Dieselbe Funktion kann `newState` je Pack nutzen.

**Testfall.** Stand ohne Pack `probe` → laden mit `probe`: dessen Platzierung erscheint einmal; ein zweites Laden
platziert nichts mehr; bei belegtem Platz (`ifFree`) entfällt das Objekt.

## 4. `resetOnLoad` an Herd und Wanne (A1)

**Problem.** Bis A1 schaltet `50-save.js` Herd und Wanne über eine Übergangstabelle `LEGACY_RESET = { stove, tub }` aus.

**Wunsch.** In `00-grundhaus/10-moebel.js`: `stove` und `tub` bekommen `resetOnLoad: { on: false }`. Danach löscht
R-Ende die Tabelle in `50-save.js` (sie greift nur, wenn der Typ kein `resetOnLoad` hat).

**Testfall.** `test/core/spielstand.test.js` „resetOnLoad …“ bleibt grün, auch ohne `LEGACY_RESET`.

## Was der Spielstand von Spur A liest

`c.stage` (A2; bis dahin `PS.Life.stage(c)`; ein geladenes `c.kind` wird über `PS.R.stages[stage].legacy` gesetzt, nur
wenn die Figur noch ein Feld `kind` hat), `c.needs` (alle registrierten Bedürfnisse, `PS.R.needs[n].min`), `c.item`/
`c.itemData`, `c.cond[id] = { bis, punkte }`, `c.ext`, `o.loc`, `o.base`, `o.room`, `o.ext`, `o.held`/`o.home`,
`type.persist`/`state`/`resetOnLoad`/`movable`. Kleider: `look.outfit` ist ein Index in `PS.OUTFITS` bzw.
`PS.R.looks.outfits`; die Liste darf nur wachsen (03 §7). Ein Index hinter dem Ende (Kleid eines fehlenden Packs)
bleibt im Datensatz und wirkt nicht.
