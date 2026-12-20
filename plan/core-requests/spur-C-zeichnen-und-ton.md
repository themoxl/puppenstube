# Kern-Wunsch Spur C → Spur A: sprite(), Orte beim Zeichnen, Radio als Loop, Kern-Einstellungen

Dringlichkeit: **später** (Spur C hat für alles einen Behelf; ohne die Umsetzung fehlt nur Leistung bzw. Ordnung)

## 1. `PS.Art.sprite` über `PS.Render.sprite` (40-art.js)

Problem: `sprite()` steht als Stub in 40-art.js (Spur A) und zeichnet jedes Mal direkt. Den Zwischenspeicher
(Offscreen-Fläche + drawImage) baut Spur C in `42-render.js`: `PS.Render.sprite(key, w, h, drawFn)` mit derselben
Rückgabe `{ key, w, h, draw(x, y) }`. Unter Node zeichnet er direkt (Zeichen-Hashes bleiben).

```js
function sprite(key, w, h, drawFn) {
  if (PS.Render && PS.Render.sprite) return PS.Render.sprite(key, w, h, drawFn);
  return sprites[key] || (sprites[key] = { key, w, h, draw(x, y) { drawFn(x, y); } });
}
```

Testfall: `test/core/render.test.js` „sprite()“ mit `PS.Art.sprite` statt `PS.Render.sprite`.

## 2. `drawObjects`/`drawActors` nur für den angezeigten Ort (40-art.js)

`PS.Render.frame` übergibt jetzt `view = { loc, L, camX, viewW, H, extra, night, dl }` (geteilt) an
`drawObjects(S, view, z)` und `drawActors(S, view, z)`. Bitte nur Objekte, Figuren und Tiere mit
`(e.loc || PS.Loc.home) === view.loc` zeichnen (Treffertest, Partikel und Ortsleiste tun das schon). Ohne zweiten Ort
ändert das nichts am Bild.

## 3. Radio als Loop, `PS.Sim.loop` (20-sim.js, packs/00-grundhaus)

`PS.audio.loop(name, on)` ist fertig (höchstens 2, 0,3 s Blende, bleibt über Ton aus/an erhalten), `radio` ist ein
eingebauter Loop. Gewünscht:

- `PS.Sim.loop(name, on)` → `PS.audio ? PS.audio.loop(name, on) : false` (Node: liefert true/false, klingt nicht).
- grundhaus schaltet das Radio über `PS.Sim.loop('radio', on)` und stellt es in `loaded(S)` aus dem Zustand her.
  Dann entfällt der Übergang in `60-ui.js` `applySound` (sucht heute `o.type === RADIO`; er schaltet sich ab, sobald
  `PS.Packs.def('grundhaus').loaded` existiert) und `PS.hooks.radio`.

## 4. Kern-Einstellungen in `03-kern-inhalt.js`

Das Elternmenü zeigt „Jahreszeiten (8tage | draussen)“, „Figuren machen allein Ausflüge (toggle, an)“ und
„Sparmodus (toggle, aus)“. Solange `kern` sie nicht in `ui.settings` registriert, liefert `PS.Settings.get('kern', …)`
`undefined`; nur `PS.Eltern.setting('kern', key)` kennt die Vorgaben (`PS.Eltern.CORE_SETTINGS`). Bitte dieselben
drei Einträge in `ui.settings` von `kern` eintragen (Labels und Vorgaben aus `61-eltern.js`), dann lesen Autonomie
(`ausfluege`) und Partikel (`sparmodus`) über `PS.Settings.get` die richtigen Vorgaben.

## 5. `PS.Sim.puff` in Orten

`puff(S, loc, kind, …)` prüft jetzt selbst `PS.Sim.isVisible(S, loc)`: in einem Ort ohne Zuschauer entstehen keine
Partikel (und es wird kein Zufall gezogen). Aufrufer mit der alten Form ohne Ort bitte auf `puff(S, e.loc, …)`
umstellen, sobald Figuren und Objekte `loc` tragen.
