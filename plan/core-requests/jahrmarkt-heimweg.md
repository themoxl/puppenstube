# Kern-Wunsch jahrmarkt: kern:heimweg plant für die Startfamilie nie

**Stand: erledigt (spielbar-3).** `kern:heimweg` nimmt `PS.Life.homeOf(c)` (Integration `f55d446`) und bringt die Familie gemeinsam heim, kein Kind bleibt allein (Integration 4/5, `7d666d6`). Der Behelf im Pack ist in der Fix-Runde entfallen.

**Problem.** `src/core/21-autonomie.js`, Aktion `kern:heimweg`, erste Zeile von `plan`:

```js
if (!('home' in c)) return null;                       // vor Spur E: alle wohnen, wo sie sind
```

Die Startfamilie (`grundhaus`, `40-familie.js`) hat kein Feld `home`. Sie gilt über `PS.Life.homeOf(c)` als in
`zuhause` wohnend, aber `kern:heimweg` plant für sie nie. Wer von selbst einen Ausflug macht, kommt deshalb nie mehr
heim, auch nachts nicht. Gemessen auf `core-v2` mit `grundhaus`, `katze` und `jahrmarkt`, Startwert 2: Die Familie geht
in Sekunde 2 auf den Jahrmarkt und bleibt dort eine ganze Spielstunde. Papa wählt in 45 % seiner Entscheidungen
`kern:schlendern`. Vertragstest 8 (Aktivitätsmix) scheitert. Das trifft jedes Orts-Pack mit Ausflügen.

**Gewünscht.** In `kern:heimweg` `PS.Life.homeOf(c)` statt `'home' in c` verwenden:

```js
const home = PS.Life.homeOf(c);
if (home != null && groupOf(ctx.loc) === groupOf(home)) return null;
```

Gäste (`home === null`) gehen wie bisher über `PS.Life.leave`.

**Dringlichkeit:** später. Der Behelf steht im Pack: `jahrmarkt:heimgehen` bringt die ganze Familie abends oder bei
Sauberkeit unter 25 gemeinsam vom Jahrmarkt heim. Nach dem Kern-Fix kann der Behelf bleiben, weil niemand Kleines
allein zurückbleibt, oder er wird gestrichen.

**Testfall.** `H.game({ packs: [], extra: [<Probe-Pack mit einem Ort>], seed: 1 })`: `S.clock = 0.85`, Papa an den
Probe-Ort setzen. Dann enthält `g.rank(papa)` den Eintrag `kern:heimweg`.
