# Kern-Wunsch Spur C → Spur B: Einstellungen beim Start lesbar, Ton-Schalter nicht überschreiben

Dringlichkeit: **später** (ohne Spur B gilt alles nur bis zum Neuladen)

## Problem

1. Das Elternmenü schaltet Packs ab: Liste `PS.Settings.get('kern', 'packsAus')` (Ids). `boot/main.js` liest sie
   **vor** `PS.Packs.activate`, um sie mit `exclude` auszulassen. Zu diesem Zeitpunkt ist `PS.R.ui.settings` noch leer.
   `PS.Settings.get` muss den gespeicherten Wert also auch ohne Registry-Eintrag liefern.
2. Der Ton-Schalter speichert heute `PS.Save.storeSettings({ muted })` in denselben Schlüssel
   `puppenstube.einstellungen.v1`. Spur C liest vorher `PS.Save.settings()` und mischt `muted` hinein, damit
   `packs` erhalten bleibt. Bitte beim Umbau beides zusammenführen (z. B. `muted` als `PS.Settings` `kern.ton`, oder
   `storeSettings` mischt selbst).

## Gewünschte Signatur

```js
PS.Settings.get('kern', 'packsAus')      // → ['probe'] aus localStorage, auch vor activate
PS.Settings.set('kern', 'packsAus', ['probe'])   // speichert sofort
```

## Testfall

```js
const a = H.load(); a.Settings.set('kern', 'packsAus', ['probe']);      // mit Speicher-Attrappe
const b = H.load({ activate: false });                                   // gleicher Speicher
assert.deepStrictEqual(b.Settings.get('kern', 'packsAus'), ['probe']);
```
