# Kern-Wunsch Spur A: Typnamen aus fremden Kerndateien entfernen (Tags statt Typnamen)

Von: Spur A (Inhalt und Simulation), Zweig `core/A`, Teilschritt A1 · An: Integrator. Bitte an die Spuren B, C
und E weitergeben, solange sie laufen, sonst in R-Ende erledigen.

## Problem

Abnahme A1/A2 (02 §5.2): `grep "type === '" src/core` soll 0 Treffer liefern. In den Dateien von Spur A ist das
seit A1 so. Die übrigen Treffer liegen in Dateien anderer Spuren bzw. im Fundament:

| Datei (Besitzer) | Stelle | Ersatz seit A1 |
|---|---|---|
| `src/core/50-save.js` (B) | `apply`: `o.type === 'stove' \|\| o.type === 'tub'` → `on = false` | `type.resetOnLoad` (02 §4.2). Herd und Wanne haben `resetOnLoad: { on: false }`. |
| `src/core/60-ui.js` (C) | `applySound`: `o.type === 'radio' && o.state.on` | Tag `'radio'`: `PS.World.hasTag(o, 'radio') && o.state.on`. Später eine Ton-Schleife über `PS.Sim.loop`. |
| `src/core/70-debug.js` (C) | Fuzzer: `kind === 'cat' ? o.type === 'catbed' : …` | Tag `'tierbett'`: `PS.World.hasTag(o, 'tierbett')` |
| `src/core/70-debug.js` (C) | `c.goal.type === 'use'` (zweimal, Invarianten) | Das ist der Zieltyp, kein Objekttyp. **Stand A3: bleibt richtig.** `goal.type` ist ein Kernfeld geblieben (`'use'` = Platz reserviert, dazu `goto`, `chat`, `pet`, `action`); die Aktion steht zusätzlich in `goal.action`. Nur der grep trifft die Zeile noch. |
| `src/core/23-tiere.js` (E) | `updateCat`: `S.objects.find((o) => o.type === 'catbed' && !o.held)` | Tag `'tierbett'` |
| `src/core/02-packs.js` (Fundament) | `typeof pl.type === 'string'` (Platzierungen prüfen) | Falscher Treffer des grep. Vorschlag: `isStr(pl.type)` mit `const isStr = (s) => typeof s === 'string'`. |

## Gewünschte Signatur (gibt es seit A1)

```js
/** Hat ein Objekt (oder ein Typname) dieses Tag? type.skill zählt als Tag 'skill:<f>'. */
PS.World.hasTag(o | typeName, tag) → boolean
```

## Beispielaufrufe

```js
// 50-save.js (B), nach dem Laden:
for (const o of S.objects) { const t = PS.R.types[o.type]; if (t && t.resetOnLoad) Object.assign(o.state, t.resetOnLoad); }
// 60-ui.js (C):
PS.audio.radio(!settings.muted && st.objects.some((o) => o.state.on && PS.World.hasTag(o, 'radio')));
// 23-tiere.js (E) und 70-debug.js (C):
const bed = S.objects.find((o) => !o.held && PS.World.hasTag(o, 'tierbett'));
```

## Hinweis Katzenkörbchen (an E und Integrator)

Der Typ `catbed` ist seit R2 in `src/packs/00-grundhaus/10-moebel.js` (Spur A) und seit A1 vom Pack `grundhaus`
registriert, mit den Tags `tierbett` und `katzenkorb`. 02 §3 sieht das Körbchen später im Pack `katze` (E).
Registriert Spur E `catbed` zusätzlich im Pack `katze`, ist der Name nach dem Merge doppelt, und `katze` wird
abgelehnt (strikter Modus: Fehler). Vorschlag: Das Körbchen bleibt bis R-Ende im Grundhaus. Der Integrator
verschiebt es dort, falls gewünscht (Eintrag aus `10-moebel.js` löschen, im Pack `katze` registrieren). Die Katze
findet es dann weiter über das Tag `tierbett`.

## Testfall

`grep -rn "type === '" src/core` liefert nach R-Ende 0 Treffer. Dazu:

- Herd an → speichern → laden → aus.
- Radio an → Ton aus/an → Radio-Musik läuft wieder.
- Katze im Fuzz-Lauf zum Körbchen.
- Ein Pack-Typ mit Tag `tierbett` wird zum Schlafplatz der Katze.

## Dringlichkeit

später (R-Ende). Das Spiel verhält sich mit den alten Stellen gleich, weil das Grundhaus seine Typnamen behält.
