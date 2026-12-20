# Kern-Wunsch: `kern:heimweg` auch für Figuren ohne Feld `home`

**Stand: erledigt (spielbar-3).** `kern:heimweg` nimmt `PS.Life.homeOf(c)` (Integration `f55d446`) und bringt die Familie gemeinsam heim, kein Kind bleibt allein (Integration 4/5, `7d666d6`). Der Behelf im Pack ist in der Fix-Runde entfallen.

**Von:** Pack `stadt` (Stufe 2, Rebase auf `core-v2`) · **Dringlichkeit:** später (Behelf im Pack)

## Problem

`src/core/21-autonomie.js`, Aktion `kern:heimweg`, `plan`:

```js
if (!('home' in c)) return null;   // vor Spur E: alle wohnen, wo sie sind
```

Die Startfamilie aus `grundhaus` (`40-familie.js`) hat kein Feld `home`. `PS.Life.homeOf(c)` behandelt das richtig
(fehlt das Feld, gilt `PS.Loc.home`), `kern:heimweg` aber nicht. Folge: Mama, Papa und Kind kommen aus keinem
anderen Ort je von selbst zurück, auch nachts nicht. Gemessen mit `stadt` allein (3 × 60 min, Startwerte 1–3):
zwei der drei Figuren bleiben nach dem ersten Einkauf für immer in der Stadt (66 % der Figurenzeit), Laufen steigt
auf 45,4 % (Vertragstest 8 scheitert).

## Wunsch

In `kern:heimweg` `PS.Life.homeOf(c)` statt `c.home` benutzen und die Zeile mit `'home' in c` streichen:

```js
const home = PS.Life.homeOf(c);
if (home != null && groupOf(ctx.loc) === groupOf(home)) return null;
```

## Testfall

`H.game({ packs: [], extra: [<Testort>] })`, Mama per `Cmd.travel` in den Testort, `S.clock = 0.9` (Nacht):
`g.rank(mama)` enthält `kern:heimweg`, nach `g.run(60)` ist Mama wieder in `zuhause`.

## Behelf im Pack

`stadt:bezahlen` schickt eine Figur, die allein zum Einkaufen gekommen ist, nach dem Bezahlen selbst heim
(`PS.Sim.walkTo` zum Eingang von `PS.Life.homeOf(c)`, Aktion `kern:heimweg`). Andere Orts-Packs haben das Problem
genauso.
