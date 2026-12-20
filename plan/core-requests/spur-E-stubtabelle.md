# Kern-Wunsch Spur E: Stub-Tabelle an die echten Funktionen anpassen

**An:** Integrator (R-Ende). `test/core/stubs.test.js` ist eine Fundament-Datei und während der Spuren eingefroren.

**Dringlichkeit:** blockiert (R-Ende). Ohne die Änderung bleibt in `npm test` ein Test rot:
„Jeder Stub ist aufrufbar und wirft nicht; neutrale Stubs ändern den Zustand nicht“.

## Problem

Die Tabelle prüft für Spur E die Rückgabewerte der Stubs aus R3, z. B. `PS.Time.set(S, 0) → false`,
`PS.Life.spawn(S, {stage:'kind'…}, {level:0, x:100}) → null`, `PS.Pets.remove(S, 'katze') → false`, und dass
diese Aufrufe den Zustand nicht ändern. Die echten Funktionen tun mit genau diesen Argumenten zu Recht etwas
(Tempo setzen, Figur erzeugen, Katze entfernen). Anders als bei den Zeilen von Spur D (Ort `park` gibt es
nicht) sind die Argumente hier keine „legitim neutralen“ Aufrufe.

## Vorschlag (geprüft)

12 Zeilen in `TABLE` ersetzen. Die neuen Argumente sind Aufrufe, die auch mit der echten Funktion nichts tun
(unbekannte Id, gleicher Wert, fehlende Pflichtangabe). `PS.Time.step` ändert den Zustand immer
(`S.gameTime`), deshalb `effect: true`. Mit diesen Zeilen läuft `stubs.test.js` auf `core/E` vollständig grün
(in einer Kopie außerhalb des Repos geprüft).

```js
// 'src/core/11-kalender.js'
['PS.Time.set', (k) => [k.S, 1], { returns: false }],                       // statt [k.S, 0]: unverändert normal
['PS.Time.step', (k) => [k.S, 0.1, fn], { effect: true }],                  // zählt S.gameTime
// 'src/core/22-leben.js'
['PS.Life.spawn', (k) => [k.S, { stage: 'kind', look: {} }, { loc: 'nirgends' }], { returns: null }],
['PS.Life.remove', (k) => [k.S, 'niemand', 'auszug'], { returns: false }],
['PS.Life.setStage', (k) => [k.S, k.c, 'erwachsen'], { returns: false }],  // Mama ist schon erwachsen
['PS.Life.bump', (k) => [k.S, k.c, k.kind, -3]],                            // Freundschaft sinkt nie
['PS.Life.setHome', (k) => [k.S, k.c, 'zuhause'], { returns: false }],     // unverändert
['PS.Life.leave', (k) => [k.S, { id: 'niemand' }, 'heimweg', {}], { returns: false }],
['PS.Life.sendAway', (k) => [k.S, k.c, { reason: 'arbeit' }], { returns: false }],   // until fehlt
['PS.Sim.attach', (k) => [k.S, k.kind, k.kind, { dx: 4, dy: -6 }], { returns: false }], // sich selbst
// 'src/core/23-tiere.js'
['PS.Pets.spawn', (k) => [k.S, 'gibtsnicht', {}], { returns: null }],
['PS.Pets.remove', (k) => [k.S, 'gibtsnicht'], { returns: false }],
```

Die übrigen Zeilen von Spur E (Kalender, `PS.Env.*`, `rel`, `hearts`, `family`, `recall`, `away`,
`tickCarried`, `detach`, `PS.Pets.list/find/box/draw`) bleiben unverändert grün. `PS.Env.setWeather(S, 'regen', 1)
→ false` stimmt weiter, weil ohne das Pack `wetter` niemand das Wetter schreiben darf.

## Testfall

`npm test` auf `core/E` (bzw. nach dem Merge A → E): `stubs.test.js` vollständig grün.
