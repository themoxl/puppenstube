# Kern-Wunsch strand: kern:heimweg auch für Figuren ohne `c.home`

**Stand: erledigt (spielbar-3).** `kern:heimweg` nimmt `PS.Life.homeOf(c)` (Integration `f55d446`) und bringt die Familie gemeinsam heim, kein Kind bleibt allein (Integration 4/5, `7d666d6`). Der Behelf im Pack ist in der Fix-Runde entfallen. `strand:heimfahren` fährt nur noch die Familie im Auto heim, wenn eins am Strand steht.

**Problem:** `src/core/21-autonomie.js`, Aktion `kern:heimweg`, `plan`: `if (!('home' in c)) return null;`.
Die Startfamilie (mama, papa, kind) hat in core-v2 kein Feld `home`. Wer autonom an einen anderen Ort fährt
(z. B. `strand:hingehen`), kommt deshalb nie mehr von selbst heim, auch nachts nicht. Gemessen mit nur grundhaus,
katze und strand (Startwert 1, 60 min): Die ganze Familie blieb 7 Spieltage am Strand, und im Vertragstest 8 lag
`kern:schlendern` bei 33 %.

**Wunsch:** `kern:heimweg` nimmt `PS.Life.homeOf(c)`. Fehlt das Feld, gilt `PS.Loc.home`, wie `homeOf` es schon
festlegt. Nur `home === null` (Gast) geht über `PS.Life.leave`.

```js
const home = PS.Life.homeOf(c);
if (home != null && groupOf(ctx.loc) === groupOf(home)) return null;
```

**Dringlichkeit:** später. strand hat einen Behelf, die Aktion `strand:heimfahren`: abends oder nach `tune.bleiben`
(100 s) am Strand, Große nehmen die Kleinen ihres Zuhauses mit. Das gehört eigentlich zur zentralen Ausflugsregel
(Entscheidung 15). Setzt der Kern sie mit Rückweg um, kann strand den Behelf streichen.

**Testfall:** `H.game({ packs: [] })`, mama per `c.loc = '<zweiter Ort>'` versetzen, `S.clock = 0.9`:
`g.rank(mama)` enthält `kern:heimweg` mit `target: 'zuhause'`.
