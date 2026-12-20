# baustelle: Startfamilie ohne `home` und `ext`, `kern:heimweg` greift nie

**Stand: erledigt.** Integration `f55d446`: `startFamily` legt `home` und `ext: {}` an, `kern:heimweg` nimmt
`PS.Life.homeOf(c)`. Integration 4/5 (`7d666d6`): `kern:heimweg` nimmt die Kleinen des Zuhauses mit (kein Kind
allein). Der Behelf `baustelle:heimgehen` plante danach nie mehr (gemessen: 6 Läufe mit allen Packs über mehrere
Spieltage, 0 Pläne gegen 38 Heimwege des Kerns) und ist in `fix/baustelle` entfernt. Der Pack-Test „Heimweg“
prüft jetzt, dass `kern:heimweg` die Familie zusammen von der Baustelle heimbringt.

**Problem.** `grundhaus` legt die Startfamilie in `src/packs/00-grundhaus/40-familie.js` (`startFamily`) ohne die
Kernfelder `home`, `fam` und `ext` an (02 §4.10 nennt `home: 'zuhause'` und `ext: {}`). `PS.Sim.initChar` ergänzt
sie nicht. Folgen in core-v2:

- `kern:heimweg` (`src/core/21-autonomie.js`, `plan`) bricht mit `if (!('home' in c)) return null` ab. Mama, Papa
  und Kind kommen von einem Ausflug **nie** von selbst zurück, auch nicht nachts oder mit Energie 5. Gemessen mit
  `H.game({ packs: 'all' })` und nur `baustelle`: nach dem ersten Ausflug blieb die Familie 60 Minuten auf der
  Baustelle, Vertragstest 8 fiel mit „Laufen 48 %“. Das betrifft jedes Orts-Pack.
- `c.ext[id]` ist für die Startfamilie `undefined`; Packs müssen `c.ext || (c.ext = {})` schreiben.

**Wunsch.** `PS.Sim.initChar` setzt fehlende `home` (`PS.Loc.home`), `fam` und `ext` (`{}`), oder `startFamily`
trägt sie ein. Zusätzlich in `kern:heimweg` `PS.Life.homeOf(c)` statt `'home' in c` benutzen
(`homeOf` liefert für ein fehlendes Feld schon `PS.Loc.home`).

**Dringlichkeit:** später (baustelle hat einen Behelf: Aktion `baustelle:heimgehen` plant nur, solange
`kern:heimweg` die Figur nicht selbst heimbringt; `figur(c)` legt `c.ext` notfalls an).

**Testfall.** `H.game({ packs: [], extra: [<Testort>] })`, Familie per `travelGroup` an den Testort, Energie 15:
nach 60 s sind alle wieder in `zuhause`. Und `g.S.chars.every((c) => c.home === 'zuhause' && c.ext)`.
