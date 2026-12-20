# Kern-Wunsch Spur B → Spur C: Einstellungen im Elternmenü, abgeschaltete Packs beim Start, Ansicht nach dem Laden

Von: Spur B (Spielstand, `src/core/50-save.js`). An: Spur C (`boot/main.js`, `60-ui.js`, `61-eltern.js`, `70-debug.js`).
Dringlichkeit: **später**.

## 1. Abgeschaltete Packs beim Start ausschließen

**Problem.** „Inhalte abschalten“ (02 §4.16, `canDisable`) wirkt nach dem Neustart. Die Liste speichert `PS.Settings`
in `puppenstube.einstellungen.v1` unter `aus`.

**Signatur / Beispiel** (`boot/main.js`, vor dem Laden des Spielstands):
```js
PS.Packs.activate({ exclude: PS.Settings.disabled() });
```
Elternmenü: `PS.Settings.isEnabled(id)`, `PS.Settings.setEnabled(id, on)` → `false` für Kernpacks und Packs ohne
`canDisable`. Die Daten eines abgeschalteten Packs bleiben im Spielstand (Waisen) und kommen beim Einschalten zurück.

**Testfall.** `test/core/einstellungen.test.js` „Inhalte abschalten …“.

## 2. Einstellungen aus `ui.settings`

`PS.Settings.get(packId, key)`, `set(packId, key, wert)` → `false`, wenn der Wert nicht passt (`choice`: einer der
`choices`, `toggle`/`bool`: true/false, `number`: `min`/`max`, sonst Typ des `default`), `all(packId)` → alle Werte
mit Vorgaben. Gespeichert wird sofort. Ohne Gerätespeicher gilt der Wert nur in diesem Lauf.

## 3. Ton

`PS.Save.settings()` und `PS.Save.storeSettings({ muted })` gibt es weiter. `storeSettings` **ergänzt** jetzt (die
Pack-Einstellungen bleiben stehen); vorher hat es die ganze Datei ersetzt.

## 4. Ansicht nach dem Laden

`PS.Save.apply` setzt `S._viewLoc` auf den gespeicherten Ort (`view.loc`, sonst `PS.Loc.home`); `serialize` liest
`S._viewLoc`, sonst `PS.view.loc`. Wunsch: Die UI zeigt nach dem Laden diesen Ort (`PS.UI.showLocation(S._viewLoc)`) und
hält `S._viewLoc` aktuell.

## 5. Neues Spiel und Laden aus dem Menü

„Neues Spiel“ ruft `PS.Sim.newState()` (Spur A setzt dort `PS.Save.initExt`, siehe `spur-B-laden-und-neues-spiel.md`).
„Laden“ aus einer Datei: `PS.Save.importText` sichert den bisherigen Stand vorher unter
`puppenstube.spielstand.v1.vor-import`. `PS.Save.load()` liefert bei einem kaputten Stand `null` und sichert ihn unter
`….kaputt`, damit ihn das automatische Speichern nicht still überschreibt.
