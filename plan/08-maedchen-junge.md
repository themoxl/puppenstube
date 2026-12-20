# 08 – Mädchen oder Junge im Figuren-Baukasten

Stand 19.12.2026. Wunsch der Eltern: „Man kann nicht einstellen männlich/weiblich, wenn man Personen hinzufügen
will.“ Bisher gibt es kein Geschlecht; Mama/Papa ergibt sich nur aus Frisur, Bart, Outfit und Stimme. Jetzt kommt
eine Wahl dazu. Grundsatz aus plan/03 bleibt: **keine Rollen und keine Farben nach Geschlecht**, jede Figur macht
alles, jede Frisur, jedes Outfit, Bart, Brille für alle wählbar. Die Wahl ist eine Selbstbeschreibung („das bin ich,
ein Mädchen“), kein Regelwerk.

## 1 Daten (Spur G1)
- `c.look.geschlecht`: `'w'` | `'m'`; fehlt = nicht festgelegt (alte Figuren, fremde Gäste). 50-save.js übernimmt
  und prüft den Wert (andere Werte → weg), Hin und zurück gleich.
- Startfamilie (00-grundhaus): mama `'w'`, papa `'m'`, kind `'w'` (Zöpfe). grosseltern: Oma `'w'`, Opa `'m'`.
- Beim Laden alter Stände (ohne Feld): Figuren mit id `mama`/`papa` und Großeltern-Figuren mit Name Oma/Opa bekommen
  es; alle anderen bleiben offen (im Baukasten wählbar).
- Neugeborene (wachsen): zufällig `'w'`/`'m'` aus dem Spielzufall; Familie kann es im Baukasten ändern.
- Kern-Hilfe `PS.Life.geschlecht(c)` → `'w'|'m'|null` (nur lesen) für Packs, die Figuren anlegen (besuch, freunde,
  nachbarn, kita …): sie dürfen ein passendes Feld setzen, müssen aber nicht.

## 2 Aussehen (Spur G1)
- `'w'`: kleine Wimpern an den Augen (alle Augenformen: dot, happy, big; geschlossen: Wimpernbogen), HD-Stil,
  in Figuren-Kern 41-figuren.js und im Figuren-Bildgenerator (src/core-art/art-src/figuren.mjs) bzw. als Overlay.
  Auf allen Lebensstufen außer Baby (Babys bleiben ohne). Sichtbar bei Spielgröße und 2× (Baukasten, Titel-Familienfoto,
  Porträts der Familienwand, Köpfe in Spielauswahl/Titel).
- `'m'`: keine Wimpern (wie bisher).
- Nichts sonst ändert sich automatisch: keine Farbe, kein Körperbau, keine Rolle.

## 3 Baukasten (Spur G2, Pack familien-editor)
- Neuer Reiter direkt nach „Lebensstufe“: zwei große Bildkacheln mit dem Kopf der aktuellen Figur, einmal mit
  Wimpern und typischer Mädchen-Frisur, einmal ohne und mit kurzem Haar (Vorschau mit den echten Farben der Figur).
  Stufenabhängig gemeint als Mädchen/Junge, Frau/Mann, Oma/Opa; kein Text für das Kind (kleine Eltern-Beschriftung
  wie im Startbildschirm ist erlaubt, falls die Tafel sie schon kennt). Gewähltes ist hervorgehoben.
- Umschalten macht einmal Vorschläge, ohne zu zwingen: Frisur nur wechseln, wenn die aktuelle eine typische der
  anderen Seite ist (w: long, pigtails, zoepfe, zopf, dutt, pferdeschwanz, prinzessin, bob; m: short, igel, wuschel),
  bei `'w'` Bart aus, Stimme auf den Standard der Stufe (Kind/Teen hoch; Erwachsen w 235, m 150; Senior w 215,
  m 140). Alles bleibt danach frei änderbar.
- Würfel (Eltern-Regel, so gebaut in gs/baukasten und b/baerte): Was gewählt ist, bleibt. Jeder Entwurf merkt sich
  `bau.fest = { stufe, gs }`: gewählt heißt, die Stufen- oder Mädchen/Junge-Kachel wurde angetippt, die Figur wird
  umgestylt (Stufe immer, Mädchen/Junge nur, wenn gesetzt) oder kommt aus der Gründen-Reihe. Nur der Rest wird
  gewürfelt; ist Mädchen/Junge nicht gewählt, 50/50. Das Aussehen passt immer zum Alter, nach der einen Tabelle
  `ALTER` im Pack (gilt auch für Stufenwechsel, Kacheln, Nachbarn, Gäste und Passanten): graues Haar und Oma-Dutt nur
  Senioren, anderer Dutt ab Teen, Babys nur kurzes Haar (Mädchen-Vorschlag Löckchen), Bart nur ab erwachsen, Brille
  ab Kind, höchstens eine. Jede Frisur zählt einmal. Bart würfelt nur bei 'm' ab erwachsen (etwa 60 %, alle 5 Stile);
  von Hand darf jede erwachsene Figur jeden Bart wählen. Farben und Outfits aus allen, nie „rosa für Mädchen“.
- Gilt im normalen Baukasten (Familienbuch-Plus, Umstylen) und im Gründen (plan/06). Neue Figur ohne Wahl startet
  wie der Würfel. Umstylen einer alten Figur ohne Feld: keine Kachel hervorgehoben.
- Familienbuch/Gründen-Reihe zeigen die Figuren mit Wimpern, wie im Spiel.

## 4 Besitz
| Spur | Dateien |
|---|---|
| G1 Kern & Bild | src/core/41-figuren.js, 22-leben.js (Hilfe), 50-save.js, src/core-art/art-src/figuren.mjs (+ erzeugte art), src/packs/00-grundhaus/* (Startfamilie), src/packs/33-grosseltern/*, src/packs/30-wachsen/*, test/core/geschlecht*.test.js |
| G2 Baukasten | src/packs/51-familien-editor.js, src/packs/51-familien-editor/art-src/* (+ art), test/packs/familien-editor*.test.js |

G2 nutzt `look.geschlecht` direkt und zeichnet Wimpern über den Figuren-Kern (PS.Art.drawChar); bis G1 fertig ist,
Attrappe im Test.

## 5 Abnahme
Tests grün (Tempo-Tests dürfen unter Last schwanken), Budgets ok (Kern 780 KB, Pack 90 KB – familien-editor steht bei
~89,7 KB: Platz schaffen statt Grenze heben; Stand final-1: Kern-Grenze 830 KB, familien-editor 92 KB, siehe README), Smoke stumm ok, Spielstände aus hd-5 laden, sichtbare stumme QA:
Kind baut „mich als Mädchen“, Papa, Baby; Würfel; Umstylen; Gründen; Wimpern im Spiel, Titel, Familienwand gut sichtbar.
