# Kern-Wünsche der Packs (Stufe 1, Wellen 1–5) – Stand nach der Kernpflege

Zweig `core/pflege` (Basis `core-v2`), 18.12.2026; Nachtrag Zweig `core/rest` (Kern-Rest, Basis `core/pflege`). Grundlage: Entscheidungen 1–19 des Integrators, Vorprüfung K1–K19 und die
gesammelten Wünsche aus 54 Packs (gegen Stubs gebaut, viele doppelt). Zusammengefasst nach Thema; die Zahl nennt die Packs,
die den Wunsch geäußert haben. Status: **erledigt** (in `core/pflege`), **erledigt (Kern-Rest)** (in `core/rest`),
**war schon da** (`core-v2`), **abgelehnt** (Grund), **später** (nicht in dieser Runde).

## Kern-Punkte der Vorprüfung

| Wunsch | Packs | Status |
|---|---|---|
| K1/K14 Kerntests grün, auch wenn Packs im Baum liegen (`fresh()`/`spiel()` mit `packs: []`, Test-Pack-Namen ohne Kollision) | 41 (fast alle) | erledigt: `test/helpers/kern.js` lädt ohne Angabe nur die Kernpacks, alle Kerntests nutzen ihn; Golden immer mit Kernpacks; Grenz-Tests lesen `PS.LIMITS`. Mit allen 54 Packs (Probe-Stand) scheitern nur noch Vertragstests, die echte Pack-Fehler zeigen (Stubs), sowie der Besitz-Test außerhalb von Git |
| K2/K15 Größenbudget, Entschlacken in `dist/` | 3 | erledigt: Pack 90 KB, Ort 130 KB (Quelltext), gesamt 4,5 MB; `build.py` entfernt Kommentarzeilen, Blockkommentare, Leerzeilen und Einrückung (`--roh` ohne). Mit 54 Packs: 3835 KB roh → 2898 KB. Kern bleibt bei 600 KB (R-Ende), nicht 320 KB wie in Entscheidung 1: der Kern hat schon 503 KB Quelltext |
| `build.py` erkennt Orts-Packs mit `addTo(…, { locations })` | ausbau | erledigt (`locations: NAME`, `{ locations }`) |
| K12 `PS.LIMITS.locs` 16 → 24, `objectsPerLoc` 80 → 120 | Vorprüfung | erledigt |
| K3 Nr. 1 `ifFree` für Wandsachen nur gegen Wandsachen gleicher Höhe | 5 (geld, uhr, wetter, sternenhimmel, kleinkind) | erledigt: `PS.World.isFree(…, type)` |
| K3 Nr. 2 Reihenfolge Portale → Orts-Besitzer → fremde `ifFree` | Vorprüfung | erledigt |
| K3 Nr. 3 Zimmergrenzen in `zuhause` | Vorprüfung | erledigt (`L.placeX` für fremde Platzierungen) |
| K3 Nr. 4 Hotspots `haustuer`/`gartentuer` frei | Vorprüfung | erledigt (auch `hotspot.keepFree`) |
| K3 Nr. 5 entfallene Platzierungen sammeln, Vertragstest „Portal ohne catalog fehlt“ | Vorprüfung | erledigt: `PS.World.dropped()`, Vertragstest 3 |
| K3 Nr. 6 / Entscheidung 4: Grundstück 554 px, Streifen für die Garage | fahrzeuge, ausbau | erledigt: `PS.WORLD_W` 554, Weg bis 548, Golden neu |
| K4/K13 Schalter „Figuren machen allein Ausflüge“ zentral, kein Kind allein zu Hause, Ausflugs-Takt | Vorprüfung, stadt, 18 Orts-Packs | erledigt: Regel in `PS.Loc.travel/travelGroup`, `PS.Loc.excursionOk`, `tune kern.ausflugAbstand` 90; Dublette in `61-eltern.js` entfernt |
| K5 `actionScore` deckeln (×3, ≤ 100) | Vorprüfung | erledigt |
| K7/K16 `PS.World.moveObject` | fahrzeuge, post, 7 Packs mit `o.x` in `tick` | erledigt; `o.x` per `tick` im selben Ort bleibt erlaubt (dokumentiert in 02 §13) |
| K6/Entscheidung 3 Ortsleiste ≤ 7 Knöpfe + Landkarte | Vorprüfung | erledigt (Kern-Rest): bis 8 Gruppen alle (8 eng), sonst Zuhause, zuletzt besuchte, Landkarte; Figur auf die Landkarte ziehen schickt sie (02 §4.12) |
| K17 Nr. 12/Entscheidung 16 Bildtafel mit zwei Reihen, Reiter „Stile“ | Vorprüfung, wohnstile | erledigt (Kern-Rest): zwei Reihen automatisch oder `spec.rows`; „Stile“ und `catalog.hidden` baut `einrichten` (Pack-Zweig), der Kern prüft nichts dagegen; Vertragstest 3 zählt `catalog.hidden` wie ohne |
| K8/Entscheidung 9 Typ-Feld `glow` mit einem Kern-Durchgang | 17 Packs (Render-Hooks) | erledigt (Kern-Rest): `glow(x, y, w, h, s, S, o)`, `PS.Render.glow`, `PS.Z.GLOW` 75; Umstellen der Packs in der Politur |
| K10/Entscheidung 11 Elternmenü nach Pack gruppiert | Vorprüfung | erledigt (Kern-Rest): Abschnitte mit Pack-Titel, gefährliche zuletzt, `confirm` = zwei Tipps |
| K18 `PS.Wallet.sanft` | 6 (zoo, jahrmarkt, schwimmbad, schloss, eiswagen, bahnhof) | erledigt (Kern-Rest): `'gratis'`/`'bezahlt'`/`'geschenkt'` wie der Helfer `bezahlen()` der Packs |

## Wünsche aus den Pack-Köpfen

| Wunsch | Packs | Status |
|---|---|---|
| `use.tick(S, c, o, dt)` wirklich aufrufen | schwimmbad, ausflug | erledigt (war dokumentiert, wurde nicht aufgerufen) |
| Tipp-Punkt in `tap(S, o, r)` | musik, garten, kegeln, zoo | erledigt: `r.px`/`r.py` (auch `r.tx`/`r.ty`) |
| Ziel des Plans im Filter `actionScore` (`e.target`) | gefuehle, charakter | erledigt |
| `fx` der Pose auch bei `busy` und ohne Objekt | 8 (haushalt, musik, sternenhimmel, kleinkind, party, sport, spielzeug, buehne) | erledigt (Kern-Rest) mit `fx.noObj: true` an der Pose (o = null); ohne das Feld wie bisher, damit Behelfe nicht doppelt klingen |
| Grund `spec.reason` in `charSpawned` | familien-editor, besuch | erledigt (Kern-Rest): `at.reason`, sonst `spec.reason`, sonst `editor` |
| Lage eines getragenen Objekts für `type.tick` | haushalt, garten | später |
| `PS.Sim.use(S, c, o)` ohne `cmdT`-Nebenwirkung | wasserspass, freunde, ausbau | erledigt (Kern-Rest): `PS.Sim.use(S, c, o, { action })` |
| `PS.Sim.later` offiziell | jahrmarkt, kegeln | erledigt (Kern-Rest): dokumentiert (02 §4.7) |
| `busy` lesbar (`c.busy.t`/`dur`), `PS.Sim.endBusy` | sport, buehne, freunde | erledigt (Kern-Rest) |
| `PS.Sim.isSleeping(c)` dokumentieren | traeume, sport, sternenhimmel | erledigt (Kern-Rest, gab es schon) |
| `itemData` für Hand-Dinge in `items[n].draw` | jahrmarkt, post, party | später |
| Hintergrund neu bei `seasonChange`/`PS.Theme.set`, `PS.Render.invalidate(loc)` | ausflug, wald, nachbarn | war schon da: `PS.Render.invalidate('backdrop:<ort>')` (02 §4.4); automatisches Neuzeichnen bei `seasonChange` später |
| Pack-Partikel zeichnen (`drawParticles`) | baustelle, post, haustiere | war schon da (`core-v2`) |
| Treffertest für Render-Hooks (`render[].hit`) | traeume, krabbeltiere | später |
| Pose-Funktionen mit `S` und Objekt (`use.pose` als Funktion) | buehne, ausflug, baustelle, schwimmbad | später |
| `objectMoved`/`charDropped` mit `onObject` für alle Objekte | kochen, haushalt, familien-editor, haustiere, post | später |
| `coreApi 2` erlaubt, Hinweis statt stiller Abschaltung | haushalt, uhr, besuch | war schon da (`PS.API` 2 seit R-Ende) |
| `PS.World.hasTag` dokumentieren | kochen | war schon da (02 §4.3) |
| `o.state`-Felder als Strings/null in `persist` | geld | war schon da (Spielstand v2, Spur B) |
| Einzelwünsche (panTo, center, sitY, attach für Tiere, Bildtafel-Reiter vorgewählt, `wiggle`, `travelPhase`, `holdUntil`, `showPicture`, `modes.down(p, S)` …) | je 1 | später: nur klein und additiv (Entscheidung 10), in dieser Runde nicht erreicht |

## Was die Packs jetzt tun können

- Wandsachen mit `ifFree` über Möbel hängen (Uhr über dem Herd, Bilder, Wolken).
- Garage von `fahrzeuge` fest bei x 504–550 platzieren (`ifFree`).
- Eigene Ausflugsschalter streichen: Der Kern setzt den Elternschalter, die Kind-allein-Regel und den Takt durch. Abfrage, solange `core/pflege` noch nicht gemerged ist: `PS.Loc.excursionOk ? PS.Loc.excursionOk(S, [c], ziel) : true`.
- `PS.World.moveObject` statt `o.loc` direkt zu setzen; `use.tick` und `r.px/r.py` benutzen.
- Kern-Rest: Nachtlichter auf das Typ-Feld `glow` umstellen (eigene Hooks mit `loc: null` weg); Posen-`fx` mit `noObj: true`
  statt Behelfen über `tickSlow`/`PS.Sim.later`/Schein-`data.obj`; `PS.Sim.use` statt `Cmd.use` in Aktionen;
  `PS.Wallet.sanft` statt eigener `bezahlen()`-Helfer; Präfixe wie „Uhr: …“ aus `parentMenu`-Labels streichen
  (der Pack-Titel steht darüber), gefährliche Einträge mit `danger` und `confirm`.
