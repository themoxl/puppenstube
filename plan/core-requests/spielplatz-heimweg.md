# Kern-Wunsch spielplatz: `kern:heimweg` für die Startfamilie

**Stand: erledigt (spielbar-3).** `kern:heimweg` nimmt `PS.Life.homeOf(c)` (Integration `f55d446`) und bringt die Familie gemeinsam heim, kein Kind bleibt allein (Integration 4/5, `7d666d6`). Der Behelf im Pack ist in der Fix-Runde entfallen. `spielplatz:heimgehen` ist nur noch der Heimweg nach der Parkzeit.

**Problem.** `kern:heimweg` (`src/core/21-autonomie.js`, Z. 385) bricht mit `if (!('home' in c)) return null;` ab
(„vor Spur E: alle wohnen, wo sie sind“). Die Startfamilie aus `grundhaus` (`40-familie.js`, `startFamily`) hat
aber kein Feld `home`, erst nach Laden eines Spielstands. Folge in einem neuen Spiel: Wer autonom in einen anderen
Ort geht (Park, Strand, Bauernhof …), kommt nie mehr heim, auch nachts nicht. Gemessen mit `packs: ['spielplatz']`,
Seed 1, 60 min: Mama, Papa und Kind sind ab Sekunde 16 bzw. 545 bis zum Ende im Park; Vertragstest 8 scheitert
(`kind: kern:schlendern 38 %`).

**Gewünscht.** In `kern:heimweg` dasselbe wie `PS.Life.homeOf(c)` (Feld fehlt → `PS.Loc.home`), also die Zeile
streichen oder `const home = PS.Life.homeOf(c);`. Alternativ setzt `startFamily` `home: PS.Loc.home`.

**Dringlichkeit:** später (das Pack hat einen Behelf, siehe unten). Betrifft aber alle Orts-Packs.

**Testfall.** Neues Spiel nur mit Grundhaus und einem Test-Ort; Mama per `PS.Sim.Cmd.travel` hinschicken, Uhr auf
Nacht (`S.clock = 0.85`): `g.rank(mama)[0].id === 'kern:heimweg'`.

**Behelf im Pack.** `spielplatz:heimgehen` (Band routine): Die Familie geht nach `TUNE.parkDauer` Spielsekunden
(solange das Kind den Park ansieht, dreimal so lange) oder abends gemeinsam heim; Kleine bleiben nie ohne
Erwachsenen im Park zurück. Die Aktion bleibt auch danach sinnvoll, weil `kern:heimweg` tagsüber nur bei einem
fehlenden Bedürfnis heimgeht und der Park Spaß, Hunger (Eiswagen) und Energie (Bank) auffüllt.
