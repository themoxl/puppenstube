# Kern-Wunsch Spur E: Felder von Spur E im Spielstand v2

**An:** Spur B (falls sie noch läuft), sonst Integrator in R-Ende.
**Dringlichkeit:** später (R-Ende). Ohne v2 gehen auf `core/E` beim Laden verloren: neue Figuren, weitere Tiere,
Ablage, Freundschaften, Tag und Spielzeit.

## Problem

Spur E legt diese Zustandsfelder an (`PS.Time.ensure`, `PS.Life.ensure`, `PS.Pets.ensure`, beim ersten
`PS.Time.step`):

| Feld | Form | speichern |
|---|---|---|
| `S.day`, `S.weekOffset`, `S.seasonOffset` | ganze Zahlen ≥ 0 | ja (`zeit`) |
| `S.gameTime` | Spielzeit in s | ja (`zeit`) |
| `S.speed` | 0..3 | **nein** (nach dem Laden normal, 02 §4.13) |
| `S.env` | `{ weather, intensity, temp }` | ja |
| `S.pets` | `[{ id, species, home, loc, level, x, look: { color }, ext, …Laufzeit }]` | ja (ohne Laufzeit: `mode, wait, route, stairT, vy, goal, bounce, anim, dropBed`) |
| `S.rel` | `{ 'a|b': { f } }` (Ids sortiert) | ja |
| `S.away` | `[{ rec, reason, since, returnAt? }]`, `returnAt` = Zahl (Spielzeit) oder `{ day, clock }` | ja, unverändert |
| Figur | `stage, born, name, home, loc, fam, voice, look, item, itemData, cond, ext` | ja (02 §4.14) |
| Figur/Tier `carrier` | `{ id, kind, dx, dy, seat }` bei Modus `carried` | wahlweise; ohne fällt es nach dem Laden einfach herunter |

`S.cat` ist auf `core/E` ein **nicht aufzählbarer Verweis** auf `S.pets` (id `katze`), solange Spur A noch
`S.cat` liest. v2 darf `cat` nicht als eigenes Feld schreiben. Beim Laden von v1 wird `cat` zu `pets[0]`
(`{ id: 'katze', species: 'katze', … }`); das Pack `katze` übernimmt eine alte `S.cat` auch selbst
(`PS.Pets.ensure`).

## Gewünscht

- `serialize`/`apply` für die Tabelle oben; Unsinn begrenzen (Tag ganzzahlig ≥ 0, `rel.f` 0..100,
  höchstens 24 Ablage-Einträge, höchstens 12 Tiere, unbekannte Tierarten nach `orphans.pets`).
- Nach dem Laden `PS.Packs.run('loaded', S)` (das Pack `katze` ruft dort `PS.Pets.ensure`).
- `added(S)` für neue Packs (unverändert aus 02 §4.14).

## Testfall

`test/core/leben-stress.test.js`, erster Test: am Ende `g.roundtrip()` mit 8 Figuren, 4 Tieren, `S.day ≥ 10`
(dort als Kommentar vorbereitet). Außerdem: `PS.Life.remove(S, 'papa', 'auszug')`, speichern, laden,
`PS.Life.recall(S, 'papa')` → Papa ist zurück, mit Bart und Freundschaften.
