# Kern-Wunsch Spur D → Spur C: Bedienung, Ortsleiste, Kamera, Zwischenspeicher, Invarianten

**Von:** Spur D (Orte und Reisen) · **An:** Spur C (Darstellung und Bedienung) · **Dringlichkeit:** blockiert (W1b: `ausbau`, `spielplatz`) für 1–4, später für 5–6

Die Orts-API ist fertig, Beschreibung im Kopf von `src/core/10-orte.js`. Mit nur `zuhause` bleibt alles wie heute.

## 1. Antippen und Treffertest (`60-ui.js`)

- **Hintergrund:** zuerst `PS.Loc.tapHotspot(S, V.loc, p.x, p.y)` aufrufen. Das sendet `hotspotTapped` und liefert den
  Hotspot oder `null`. Danach wie bisher `L.tapTarget`.
- **Objekt mit Portal und ausgewählte Figur:** `PS.Loc.usePortal(S, sel, o, { fromUser: true })` statt `Cmd.use`. Bei
  `portal.pick` öffnet das Pack eine Bildtafel und ruft dann `usePortal(S, sel, o, { to, fromUser: true })`.
- **`hitWorld`:** nur Entitäten mit `PS.Loc.visibleIn(e, V.loc)` treffen.
- **Testfall:** Antippen der Haustür sendet `hotspotTapped` mit `hotspot.id === 'haustuer'`. Mama im Testort ist von
  `zuhause` aus nicht zu treffen.

## 2. Ortsleiste (02 §4.12, §4.16)

- **Daten:** `PS.Loc.groups()` liefert `[{ id: Hauptort, members: [Hauptort, Unterorte …] }]`. Die Leiste erscheint
  ab 2 Einträgen.
  - Symbol: `PS.Loc.get(id).icon` (7×7, `rows` und `pal`).
  - Punkte darunter: `PS.Loc.present(S, id)`. Für eine Gruppe die Summe über `members`.
- **Antippen:** `PS.UI.showLocation(gruppe.id)`. Ist die Gruppe schon zu sehen, geht es zum nächsten Ort in `members`.
- **Ziehen:** Figur oder Tier auf einen Knopf ziehen ruft `PS.Sim.Cmd.travel(S, e, ort, { fromUser: true })`. Das geht
  auch aus `held` heraus, die Figur steht dann auf und geht los. Ist der Ort voll, kommt `false`, die Figur winkt, und
  es gibt keinen Fehlerton.

## 3. Kamera je Ort (`60-ui.js`, `boot/main.js`)

- `clampCam`: `PS.Loc.get(V.loc).width` statt `PS.WORLD_W`.
- `fitW` je Ort statt `PS.FIT_W`.
- Start und Ortswechsel: bei `zuhause` wie heute die Hausmitte, sonst `L.entry.x` bzw. `L.width / 2`.
- `showLocation(loc)` setzt `V.loc`, `S._viewLoc` und das `camX` je Ort, dann sendet es `viewChanged`.
- **Mitschwenken:** Bei `locationEnter` mit `e.e.travel && e.e.travel.fromUser` folgt die Ansicht der Figur. Die
  Nutzdaten tragen `from`, `to` und `via`. Bei autonomen Reisen blinkt nur der Ortsknopf.

## 4. Zeichnen (`42-render.js`)

- `view.loc` mitgeben, das ist heute schon so.
- `drawSky(S, camX, viewW, L)` und `drawNight(S, camX, viewW, L)` nehmen den Ort optional. Ohne L gilt `view.loc`.
  Orte mit `sky: false` haben keinen Himmel.
- `L.backdropDyn(A, S, view)` je Bild zeichnen (`Z.BACKDROP_DYN`).
- **Zwischenspeicher-Protokoll** für `PS.Render.cached`: Beim Zeichnen von `L.backdrop` in den Zwischenspeicher und beim
  anschließenden `L.backdropDyn` setzt C `view.cached = true`. Dann malt `zuhause` den Schornsteinrauch nicht in den
  Speicher, sondern in `backdropDyn`. Ohne `view.cached` malt `backdrop` alles wie bisher, deshalb bleibt der
  Zeichen-Hash gleich.
- **Testfall:** `test/core/haus.test.js` › „Hintergrund …“.

## 5. Invarianten und Prüfstand (`70-debug.js`)

- **Ebene und Weg:** über `PS.Loc.of(e).levels[e.level].walk` statt `W.WALK`. Der Testort-Turm hat 3 Ebenen.
- **Objekte:** `x` in `[0, PS.Loc.of(o).width − w]`.
- **Grenzen:**
  - Figuren: höchstens `PS.LIMITS.charsPerLoc` je Ort (`PS.Loc.count(S, loc)`) und `PS.LIMITS.chars` insgesamt.
  - Tiere: `petsPerLoc` und `pets`.
  - `FREE_X` enthält `travel` schon.
- **Fuzzer:** Option `travel` schickt Figuren mit `PS.Sim.Cmd.travel` in zufällige Orte aus `PS.Loc.list()`.
- **`PS.Debug.show(loc)`:** setzt `view.loc` und die Kamera über `PS.Loc.get(loc)`. Dann zeigt der Smoke-Test je Ort ein
  eigenes Bild.

## 6. Partikel (`26-partikel.js`)

Nur Partikel mit `p.loc == null || p.loc === view.loc` zeichnen.
