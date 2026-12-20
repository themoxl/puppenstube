# Puppenstube – Inhaltsplan: Kernsysteme und Erweiterungs-Packs

Stand 18.12.2026. Grundlage ist Puppenstube 0.1. Dieses Dokument legt fest, **was** gebaut wird: Themen, Spielmomente, Objekte, Reihenfolge.

> **Vorrang:** Die Elternentscheidungen in `00-gesamtplan.md` gehen diesem Dokument vor. Wo hier noch Älteres steht, gilt:
> - Arbeit und Kita an **5 von 7** Spieltagen (Wochenende zu Hause)
> - Jahreszeiten alle **8** Spieltage
> - Älterwerden standardmäßig **aus**. Ein Neugeborenes wird trotzdem zum Kleinkind.
> - **Etwas realistischer:** leichte Erkältung (Tee + Bett, Praxis darf versorgen). Ein kleines Lagerfeuer oder ein Grill ist erlaubt, die Feuerwehr löscht es mit leisem Martinshorn (03 §1.10, §4.6).
> - Die Wellen 2 und 3 laufen **zusammen in einem Durchgang**. Welle-3-Packs dürfen fest nur von Welle-1-Packs abhängen, von Welle-2-Packs nur optional.

- **Wie** es gebaut wird, steht in `02-architektur.md` (Pack-API, Kern-Umbau, Tests).
- **Wie es aussieht und klingt**, steht in `03-stil-und-kinder.md`.

Ein Pack-Agent liest seinen Block hier und dazu beide Dokumente. Bei Widerspruch gelten 02 und 03. Ausnahmen, die die Eltern ausdrücklich wünschen, stehen in Kapitel 5.

**Auftrag der Eltern:** „Alles, was die Sims haben, und mehr“, kindgerecht für eine Fünfjährige. Kapitel 6 zeigt in einer Abdeckungstabelle für jedes Sims-Thema, wo es bei uns landet oder warum es fehlt.

**Begriffe**

- *Pack:* eine Erweiterung in `src/packs/NN-<id>.js`, große Packs als Ordner.
- *Kern:* Welle 0 aus 02.
- *Ort:* eine eigene Spielszene (02 §4.12).
- *Hand-Ding:* etwas, das eine Figur in der Hand trägt (`c.item`).
- *Ding:* ein kleines bewegliches Objekt mit Tag `ding`, das man einer Figur geben kann.

**Namen**

- Pack-ids sind klein, ASCII und deutsch.
- In den Tabellen stehen Kurznamen. Registriert wird alles als `<packId>:<kurzname>` (02 §4.1):
  - Typen deutsch, z. B. `wachsen:wiege`
  - Töne englisch mit Themenpräfix, z. B. `wachsen:baby_coo` (03 §4.3)
- Die Grundhaus-Typen (`fridge`, `tub` …) behalten ihre Namen. Andere Packs sprechen sie über Tags an (`herd`, `tisch`, `bett`).

**Recherche.** Als reine Themenliste dienten das Sims-4-Grundspiel sowie 21 Erweiterungs-, 12 Gameplay- und 20 Accessoire-Packs und gut 40 Sets. Genre-Vorbilder für Kinder waren:

- „digitale Spielzeuge“ ohne Punkte und ohne Game-over (Toca, Sago)
- dichte Interaktivität mit versteckten Überraschungen
- frei zusammengesetzte Familien
- Dinge zwischen Orten mitnehmen
- Läden als zweiter Ort (My PlayHome)

Übernommen werden Themen und Grundmechaniken, aber keine Namen, Gegenstände oder Grafiken (03 §6.2). Sims-Namen stehen nur in diesem Plan, nie im Spiel.

---

## 1. Leitlinien

### Was Fünfjährigen Freude macht

- **Ursache und Wirkung:** tippen, und sofort passiert etwas Lustiges.
- **Fürsorge:** füttern, baden, ins Bett bringen, trösten, Tiere streicheln.
- **Rollenspiel:** eigene Familie, eigene Geschichten. Die Autonomie darf nie bremsen.
- **Verkleiden, Verwandeln, Einrichten.**
- **Neue Leute:** jemand zieht ein, Besuch klingelt, ein Baby kommt.
- **Überraschungen und Sammeln:** Pakete, versteckte Eier, Muscheln, Sticker.
- **Rituale:** Zähneputzen, Gute-Nacht-Geschichte, Essen am Tisch, zur Arbeit oder in die Kita gehen und wiederkommen, Geburtstag.
- **Wachsen sehen:** Der Münzstapel wächst, Können-Sterne füllen sich, die Herzen werden mehr.
- **Gefühle verstehen:** Warum ist die Figur grummelig? Eine Umarmung hilft.
- **Selbstwirksamkeit und Zeigen:** „Ich hab das Wetter gemacht!“, „Mama, guck mal!“

### Was daraus für jedes Pack folgt

1. **Jedes neue Objekt** hat eine `tap`-Reaktion ohne Figur und meist ein `use` (03 §5.1).
2. **Wahl** entsteht durch Zusammenbringen, Miteinander-Rad, Durchwechseln oder Bildtafel (Kap. 2.3). Es gibt nie eine zweite Menüebene.
3. **Kein Scheitern:** Jede Kombination ergibt etwas. Nichts verbrennt, verwelkt oder geht verloren. Reichen die Münzen nicht, kommt das Ding auf den Wunschzettel.
4. **Inhalte nach 03 §6.1:** kein Tod, keine Krankheit außer „schniefig“, kein Feuer, keine Messer, Zuneigung nur als Umarmen und Herzen, keine Rollen nach Geschlecht. **Geld gibt es nur sanft** (Pack `geld`, Kap. 5 E11).
5. **Wer ausgewählt ist, tut, was das Kind will.** Danach lebt die Welt allein weiter:
   - `use.ads` an den Möbeln reicht.
   - Eigene Aktionen gibt es nur für Handlungen ohne Möbel (02 §4.7).
   - Eigenschaften und Gefühle gewichten nur über Filter.
6. **Jedes Pack nutzt die Systeme, wenn sie da sind:**
   - Gefühls-Anlässe: `gefuehle`
   - Übung: Tag `skill:<fähigkeit>`
   - Wert und Preis: `geld`
   - Ring-Einträge: `miteinander`
   - Wünsche: `charakter`

   Ohne diese Packs muss jedes Pack trotzdem funktionieren (Feature-Abfrage über `PS.Packs.api`).
7. **Budgets** (02 §4.19 und §8):
   - Objekte höchstens 120 Rechtecke, empfohlen 60
   - Partikel höchstens 200
   - Wetter ohne Partikel
   - Pack höchstens 60 KB, Ort höchstens 90 KB

### Wünsche der Eltern mit Vorrang

| Wunsch | Pack(s) | Welle |
|---|---|---|
| Sichtbare Uhr, Wochentag als Bild, Tempo (Pause/normal/schnell) | `uhr` | 1a |
| Sanftes Geld: verdienen, sparen, kaufen, nie negativ | `geld`, `einrichten`, `stadt` | 1a / 2 |
| Gefühle wie im Vorbild, mit sichtbarem Anlass | `gefuehle` | 1a |
| Miteinander-Rad (umarmen, Witz, kitzeln …) und Herzen | `miteinander` | 1a |
| Neue Leute ziehen ein, Figurenmacher ohne Text, Gäste können bleiben | `familien-editor`, `besuch` | 1a |
| Schwangerschaft sanft zeigen | `wachsen` | 1b |
| Das eigene Haus vergrößern (Dachboden, Keller, Anbau) | `ausbau` | 1b |
| Eigenschaften, Können-Sterne, Wünsche mit Belohnung | `charakter` | 2 |
| Garage, Familienauto mit Fahrt, Fahrrad, Roller, Bobbycar, Bus | `fahrzeuge` | 2 |
| Nachbarhaus mit eigener Familie, zweites Haus selbst einrichten | `nachbarn` | 2 |
| Zur Arbeit gehen, Kita und Schule, Arbeitsplätze besuchen | `berufe`, `stadt`, `kita` | 2 |
| Nichts aus dem Vorbild vergessen | Abdeckungstabelle Kap. 6 | – |

---

## 2. Kernsysteme

### 2.1 Wer was liefert

Was alle brauchen, baut der Kern in Welle 0 (02 §5). Was darüber hinausgeht, liefern System- und Werkzeug-Packs der Welle 1a oder Kern-Wünsche (Kap. 2.2).

| System | was es kann | geliefert von | gebraucht von |
|---|---|---|---|
| Pack-Gerüst, Ereignisse, Filter, Spielstand v2 | Registrierung, `PS.on/emit`, `S.ext`, Waisen | Kern (02 §4.1, §4.9, §4.14) | alle |
| Lebensstufen | `baby` … `senior` mit Maßen (Kern), Sonderzeichnungen, Älterwerden | Kern + `wachsen` | wachsen, kleinkind, grosseltern, kita |
| Familie | `PS.Life.spawn/remove/setStage/rel`, Tragen (`attach`) | Kern | alle mit Figuren |
| Figurenmacher | Figuren aus Bildern bauen, einziehen, ausziehen | `familien-editor` | besuch, nachbarn, grosseltern |
| Orte und Reisen | `PS.Loc`, `Cmd.travel`, Ortsleiste, Kamera je Ort | Kern + KW3/KW4 | ausbau, spielplatz, nachbarn, stadt … |
| Uhr und Tempo | analoge Pixeluhr, Wochentag, Pause/normal/schnell | `uhr` + KW8 | alle (Anzeige) |
| Kalender, Jahreszeit, Wetter | `S.day`, `PS.Cal`, `PS.Env` (lesen) | Kern (02 §4.13) | alle |
| Wetter schreiben, Wandkalender | Wetterwechsel, Jahreszeitenbilder, Kalenderbildchen | `wetter` | feste, party, berufe, kita, garten |
| Geld | Münzen, Sparschwein, Verkaufsstand, Wunschzettel, Preise | `geld` + KW10 | einrichten, stadt, berufe, garten, basteln, kochen, fahrzeuge |
| Kaufen und Einrichten | Möbelkiste (Bildtafel), Preise, Wegräumen, Malerrolle | `einrichten` | alle mit `catalog` |
| Gefühle | 11 Gefühle mit Gesicht, Symbol und Anlass | Kern (`moods`) + `gefuehle` | alle (optional) |
| Miteinander | Rad mit Bildknöpfen, Herzen 0–5, Necken und Versöhnen | `miteinander` + KW2, KW9 | familien-editor, besuch, freunde, kochen, wachsen |
| Eigenschaften, Können, Wünsche | 10 Eigenschaften, 7 Fähigkeiten mit 5 Sternen, Wunschblasen | `charakter` + KW10 | viele (optional) |
| Hand-Dinge, Mitnehmen | `c.item`, `items` (Kern), Ding an Figur geben | Kern + KW1 | kochen, wachsen, spielplatz, stadt, garten |
| Besuch und Pakete | Gäste klingeln, bleiben, ziehen ein; Paketdienst | `besuch` + KW5/KW7 | nachbarn, grosseltern, party, freunde, kita |
| Kleidung | Outfits, Zubehör, `charLayers`, Wetter-Outfits | Kern (`looks`) + `wetter`, `verkleiden`, `berufe` | viele |
| Fotos, Sammelsachen | Kamera, Erinnerungsbuch, Stickerseiten | `album` + KW6 | viele |
| Fahrzeuge | Auto als Reisemittel, Kinderfahrzeuge, Bus | `fahrzeuge` | stadt, kita, grosseltern, strand |

### 2.2 Kern-Wünsche aus diesem Plan

Wünsche gehen nach 02 §6 nach `plan/core-requests/`. Am besten setzt der Kern-Agent KW1–KW5 und KW7–KW11 noch in Welle 0 um. Bis dahin bauen Packs einen Behelf mit Feature-Abfrage.

| # | Wunsch | Signatur (Vorschlag) | nötig für | Dringlichkeit |
|---|---|---|---|---|
| KW1 | **Ding an Figur geben.** Ein Objekt mit Tag `ding` landet auf einer Figur und wird zu `c.item`, das Objekt verschwindet funkelnd. Eine Figur mit Ding auf einer anderen gibt es als Geschenk weiter. Benutzt die Figur ihr Hand-Ding, füllt sich ein Bedürfnis. | `PS.Sim.give(S, c, item)`, `take(S, c)`; `items[n].use = { ads, dur, pose }`; Ereignis `itemGiven` | kochen, wachsen, spielplatz, stadt, garten | blockiert (W1b) |
| KW2 | **Figur auf Figur oder Tier fallen lassen.** Ohne `miteinander` umarmen sich beide (Herzen). Ein Baby oder Kleinkind auf einer erwachsenen Figur wird getragen. | `charDropped` mit `onChar` / `onPet`; abschaltbare Grundreaktion | miteinander, wachsen, haustiere | blockiert (W1a) |
| KW3 | **Grenzen je Ort.** | `PS.LIMITS.locs`, `charsPerLoc`, `chars`; Ort-Feld `group` | ausbau, nachbarn, stadt, kita, baumhaus | blockiert (W1b) |
| | – Orte 6 → 16 | | | |
| | – Figuren 8 je Ort, 24 gesamt; unsichtbare Orte grob simuliert | | | |
| | – Die Ortsleiste fasst Unterräume unter „Zuhause“ zusammen | | | |
| KW4 | **Portale.** Die Reise beginnt an einem Objekt (Leiter, Tür, Auto) statt am `entry` und endet am Gegenstück. | `Cmd.travel(S, e, to, { via, arriveAt })`; Typ-Kurzform `use.travel` + `portal` | ausbau, baumhaus, nachbarn, fahrzeuge | blockiert (W1b) |
| KW5 | **Zuhause je Figur.** `kern:heimweh` und `kern:schlafen` führen dorthin. Gäste ohne Zuhause gehen winkend in die Ablage (KW7). | Kernfeld `c.home`; `PS.Life.setHome` | besuch, nachbarn, grosseltern, kita | blockiert (W1a) |
| KW6 | **Bildspeicher** für Fotos unter eigenem Schlüssel, mit Budget. Packs dürfen `localStorage` nicht selbst benutzen (02 §8). | `PS.Store.put/get/list/remove(packId, key)`, 1 MB | album | später (W2) |
| KW7 | **Figurenablage.** Wer auszieht oder heimgeht, bleibt als Datensatz erhalten (Aussehen, Herzen, Eigenschaften) und kann zurückkommen. | `S.away[]` (max. 24); `PS.Life.remove(.., 'auszug')`, `PS.Life.recall` | familien-editor, besuch, nachbarn | blockiert (W1a) |
| KW8 | **Zeittempo.** Faktor für Uhr, Bedürfnisse und Autonomie. Animationen, Antippen und Töne laufen weiter, auch in der Pause. Speichern und Laden bleiben gleich. | `S.speed` ∈ {0, 1, 3}; `PS.Time.set(S, v)`; Ereignis `speedChanged` | uhr | blockiert (W1a) |
| KW9 | **Ring-Einträge an Aktionen.** Packs hängen Einträge an das Miteinander-Rad, ohne `miteinander` vorauszusetzen. | Aktionsfeld `ring: { icon, on: 'char'\|'pet'\|'baby', minHerzen, when(S, a, b) }` | miteinander, kochen, wachsen, haustiere, sternenhimmel | blockiert (W1a) |
| KW10 | **Zusatzfelder** übernimmt der Kern unverändert. | `type.catalog.price` (Münzen), `type.skill`, `items[n].wert` | geld, einrichten, charakter | blockiert (W1a) |
| KW11 | **Anzeigebereich oben Mitte** für Uhr und Münzen. Oben links bleibt der ausgewählten Figur vorbehalten (03 §5.4). | Knopfbereich `mitte` mit Breite ≤ 60 px | uhr, geld | blockiert (W1a) |

### 2.3 Bedienmuster für alle Packs

Es gibt nur Antippen und Ziehen (03 §5.1). Daraus entstehen fünf Muster:

- **Zusammenbringen (KW2).** Eine Figur auf eine Figur, ein Tier oder ein Möbel fallen lassen.
  - Bei Möbeln gilt wie heute: benutzen.
  - Bei Figuren und Tieren öffnet `miteinander` das Rad, ohne `miteinander` umarmen sie sich.
- **Miteinander-Rad (Elternwunsch).** Bis zu 6 runde Bildknöpfe (16×16) um das Ziel, nur eine Ebene. Tippen auf einen Knopf startet, Tippen daneben schließt. Andere Packs hängen Einträge über KW9 an.
- **Durchwechseln.** Jedes erneute Benutzen oder Antippen zeigt die nächste Variante, z. B. Samentüte, Eissorte, Keksform, Kunststück.
- **Bildtafel** (Kern-Widget, 02 §4.16). Für Auswahl mit mehr als 6 Möglichkeiten: Möbelkiste, Figurenmacher, Kostüme, Frisuren, Fotos, Fahrziele. Tippen wählt. Aus der Tafel herausziehen geht nicht (03 §5.5).
- **Hand-Dinge (KW1) und Portale (KW4).** Ein Ding auf eine Figur ziehen heißt halten und benutzen. Hand-Dinge reisen mit an andere Orte. Leitern, Türen und Auto verhalten sich wie Möbel, die woandershin bringen.

**Bildschirm-Aufteilung** (Kap. 5, E7):

| Bereich | Inhalt |
|---|---|
| oben links | ausgewählte Figur mit Gefühlssymbol |
| oben Mitte | Uhr und Münzstapel (nur Anzeige, Antippen wechselt Tempo bzw. lässt das Sparschwein grunzen) |
| oben rechts | Tag/Nacht, Ton, Kamera |
| unten links | Kiste, Familienbuch (Reiter: Familie, Können, Fotos, Sticker) |
| unten rechts | Zahnrad |
| links | Ortsleiste (Kern) |

Der Vollbild-Knopf wandert ins Elternmenü.

---

## 3. Pack-Katalog

### Übersicht

| # | id | Datei | Name | Welle | Aufwand | Spaß | neuer Ort |
|---|---|---|---|---|---|---|---|
| 1 | `uhr` | 54 | Uhr & Zeittempo | 1a | S | 3 (Eltern 5) | – |
| 2 | `geld` | 55 | Münzen & Sparschwein | 1a | M | 4 | – |
| 3 | `gefuehle` | 35 | Gefühle | 1a | M | 4 | – |
| 4 | `miteinander` | 36 | Miteinander-Rad & Herzen | 1a | M | 5 | – |
| 5 | `einrichten` | 50 | Möbelkiste & Malerrolle | 1a | M–L | 5 | – |
| 6 | `familien-editor` | 51 | Familienbuch | 1a | M | 5 | – |
| 7 | `besuch` | 52 | Es klingelt! | 1a | M | 5 | – |
| 8 | `wachsen` | 30 | Kugelbauch & Wiege | 1b | L | 5 | – |
| 9 | `haustiere` | 20 | Pfoten & Flossen | 1b | M–L | 5 | – |
| 10 | `spielplatz` | 40 | Spielplatz im Park | 1b | M | 5 | Spielplatz |
| 11 | `wetter` | 21 | Sonne, Regen, Schnee | 1b | L | 5 | – |
| 12 | `haushalt` | 11 | Blitzeblank | 1b | M–L | 4 | – |
| 13 | `kochen` | 10 | Kochmütze | 1b | M | 5 | – |
| 14 | `ausbau` | 41 | Dachboden, Keller & Anbau | 1b | L | 5 | 3 Unterräume |
| 15 | `charakter` | 37 | Eigenschaften, Können & Wünsche | 2 | M–L | 4 | – |
| 16 | `fahrzeuge` | 18 | Garage, Auto & Fahrräder | 2 | M | 5 | – |
| 17 | `album` | 53 | Fotos & Sticker | 2 | M | 4 | – |
| 18 | `nachbarn` | 42 | Das Haus nebenan | 2 | L | 5 | Nachbarhaus |
| 19 | `stadt` | 43 | Laden, Bäckerei, Praxis & Feuerwache | 2 | L | 5 | Stadt |
| 20 | `berufe` | 34 | Arbeitstag | 2 | M | 4 | – |
| 21 | `kita` | 44 | Kita & Schule | 2 | L | 4 | Kita |
| 22 | `kleinkind` | 31 | Krabbeln & Bauklötze | 2 | M | 4 | – |
| 23 | `musik` | 12 | Musik & Tanz | 2 | S–M | 5 | – |
| 24 | `verkleiden` | 13 | Verkleidekiste & Frisiersalon | 2 | M | 5 | – |
| 25 | `party` | 60 | Geburtstagsfest | 2 | M | 5 | – |
| 26 | `freunde` | 32 | Freunde & Übernachtung | 2 | M | 5 | – |
| 27 | `garten` | 22 | Gemüsebeet | 2 | M | 4 | – |
| 28 | `grosseltern` | 33 | Oma-Opa-Haus | 3 | L | 4 | Großelternhaus |
| 29 | `feste` | 61 | Festkalender | 3 | M–L | 5 | – |
| 30 | `sternenhimmel` | 16 | Gute Nacht & Sterne | 3 | S–M | 4 | – |
| 31 | `basteln` | 14 | Malen & Basteln | 3 | M | 5 | – |
| 32 | `baumhaus` | 17 | Baumhaus | 3 | M | 5 | Baumhaus (Unterraum) |
| 33 | `strand` | 45 | Ferien am Meer | 3 | L | 5 | Strand |
| 34 | `bauernhof` | 46 | Ponyhof & Hühnerstall | 3 | L | 5 | Hof |
| 35 | `zauber` | 24 | Feengarten | 3 | M–L | 5 | – |
| 36 | `wasserspass` | 15 | Planschen & Schaumbad | 3 | S–M | 5 | – |

36 Packs, also mehr als die anfangs geplanten 20–30. Die Eltern wollen „alles und mehr“.

**Lesehilfe**

- **Aufwand:** S = 200–500 Zeilen, M = 500–1500, L = über 1500 (Ordner-Pack).
- **Spaß:** 1–5 für eine Fünfjährige.
- **Spalten der Objekt-Tabellen:**
  - *Tippen*: ohne ausgewählte Figur
  - *Mit Figur*: `use` oder Zusammenbringen
  - *Bed.*: H Hunger, E Energie, S Spaß, R Sauberkeit, K Kuscheln (nur Baby und Kleinkind)
- **Maße** in px (B×H). Erwachsene sind 24 px groß, ein Zimmer 64 px hoch.
- **Zeile „Systeme“:** Anschluss an Gefühle (`gef`), Können (`skill`), Geld (`geld`) und Rad (`ring`). Ohne das jeweilige Pack entfällt der Teil still.
- Alle Packs haben `requires: ['grundhaus']`, sofern nichts anderes steht.

---

### Welle 1a – Systeme und Werkzeuge

#### 1. `uhr` – Uhr & Zeittempo

*Eine Pixeluhr zeigt, wie spät es ist. Antippen macht die Zeit schneller oder hält sie an.*

- **Anzeige oben Mitte (KW11):**
  - Analoge Uhr 15×15: cremefarbenes Zifferblatt mit 12 Strichen statt Zahlen, Stunden- und Minutenzeiger aus Pixeln.
  - Daneben Sonne oder Mond.
  - Darunter eine Kette aus 7 Perlen in Wochentagsfarben, die heutige hüpft.
  - Kalenderbildchen (Torte, Fest) stehen über ihrer Perle, wenn `wetter` sie setzt.
- **Uhrzeit aus `S.clock`:**

  | `S.clock` | Uhrzeit |
  |---|---|
  | 0–0,70 | 7–19 Uhr |
  | 0,70–0,75 | 19–20 Uhr |
  | 0,75–0,95 | 20–6 Uhr |
  | 0,95–1 | 6–7 Uhr |

  API `uhrzeit(S)` liefert `{h, m}`.
- **Tempo (KW8):** Die Uhr antippen wechselt normal ▶ → schnell ▶▶ (×3) → angehalten ‖ → normal. Das Symbol steht klein an der Uhr.
  - Angehalten heißt: Uhr, Bedürfnisse und eigener Wille stehen still.
  - Antippen, Tragen und Animationen laufen weiter (03 §5.2).
- **Elternmenü:** Tag und Wochentag als Text; Schalter „Tempo für das Kind“ und „Schnell = ×2/×3“.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| Uhr (Anzeige) | Zifferblatt, Zeiger, Sonne/Mond, Perlenkette | Tempo wechseln, `clock_tick` | – | – |
| `wanduhr` 10×12, Wand 36 | Holzuhr mit Pendel (gleiche Zeit) | Pendel schwingt, `clock_chime` | – | – |

**Töne:** `clock_tick`, `clock_chime`, `clock_fast` (aufsteigend), `clock_pause` (absteigend).
**Braucht:** KW8, KW11. **Aufwand:** S. **Spaß:** 3, für die Eltern 5.
**Risiko:** 03 §5.8 verbietet eine Uhr zum Ablesen. Die Eltern wünschen sie (E12).

#### 2. `geld` – Münzen & Sparschwein

*Sanftes Geld: Münzen verdienen, den Stapel wachsen sehen und gegen Möbel, Spielzeug, Kleider, Leckereien und das Auto tauschen. Nie negativ, keine Schulden, das Nötige bleibt gratis.*

- **Anzeige oben Mitte** neben der Uhr: Der Münzstapel wächst sichtbar, von 1 bis 10 Münzen, darüber Säckchen und dann eine Truhe (logarithmisch). Daneben eine kleine Zahl für die Eltern (Schalter „Zahl zeigen“, Standard an). Antippen lässt das Sparschwein grunzen und Münzen hüpfen.
- **Verdienen:**
  - Lohn beim Heimkommen von der Arbeit (`berufe`) als Münzregen.
  - **Verkaufsstand:** ein Ding mit Wert ablegen (Kuchen, Gemüse, Bild, Eier). Passanten kaufen es, die Münzen fliegen in den Stapel.
  - **Münzen finden:** Sie glitzern unter dem Sofa, im Garten, in der Gerümpelkiste oder beim Staubsaugen, höchstens 5 pro Tag.
  - Geschenke von den Großeltern, erfüllte Wünsche (`charakter`).
- **Ausgeben:**
  - Preise stehen als kleine Münzstapel auf den Kacheln der Möbelkiste (`catalog.price`, KW10) und an Regalen in der `stadt`.
  - Gekauftes gehört für immer der Familie. Wegräumen und Wiederaufstellen kostet nichts.
- **Reicht es nicht:**
  - Die Kachel zeigt die fehlenden Münzen blass.
  - Antippen heftet ein Bildchen an den **Wunschzettel** am Kühlschrank.
  - Sobald genug da ist, funkelt der Zettel, und ein Tippen kauft es. Nie ein „Nein“.
- **Gratis bleiben:** Grundhaus-Möbel, Kühlschrankvorrat, Kleiderschrank, Babysachen und alles, was Bedürfnisse erfüllt. Es gibt keine Rechnungen, nichts wird weggenommen.
- **Elternmenü:** Geld „aus“ (alles gratis) oder „sanft“ (Standard), „Münzen schenken“, Startguthaben.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `sparschwein` 12×10 | rosa Schwein mit Schlitz, wird mit dem Stand voller | grunzt, Münzen hüpfen | Münze einwerfen (Funkeln) | S |
| `verkaufsstand` 24×22 (draußen) | Holzstand mit gestreifter Markise, Glocke | Glocke bimmelt, ein Passant kommt | Ding ablegen: wird angeboten | S |
| `wunschzettel` 10×12, Wand 24 (am Kühlschrank) | Zettel mit Bildchen und Magnet | die Bildchen hüpfen | – | – |
| Ding `muenze` 10×10 (Fundstück) | goldene Münze mit Glanzpunkt | `coin_clink`, fliegt in den Stapel | – | – |

**API:** `stand(S)`, `verdienen(S, n, at)`, `kannZahlen(S, n)`, `bezahlen(S, n)` (liefert `true` oder `false`; bei `false` nutzt der Aufrufer den Wunschzettel), `wert(S, item, c?)` (Können erhöht den Wert).
**Töne:** `coin_clink`, `coin_rain`, `piggy_oink`, `stand_bell`. **Effekte:** Münzpartikel (3×3, gelb), Funkeln.
**Braucht:** KW10, KW11. **Aufwand:** M. **Spaß:** 4.
**Risiko:** Weicht ab von 03 §6.1 (E11). Für das Kind gibt es keine Preis-Ziffern, nur Stapel. Passanten sind kurze Gäste und zählen zur Grenze (KW3).

#### 3. `gefuehle` – Gefühle

*Figuren zeigen, wie es ihnen geht: im Gesicht, mit einem kleinen Bild über dem Kopf und in der Anzeige. Und es gibt immer einen Grund, den man sehen kann.*

| Gefühl | Gesicht (03 §2.6, neu kursiv) | Symbol 7×7 | typische Anlässe | Wirkung auf den eigenen Willen |
|---|---|---|---|---|
| glücklich | `happy` | Sonne | Umarmung, Lieblingsessen, Geschenk, Herz dazu | alles etwas lieber |
| zufrieden | `neutral` mit Lächeln | Tasse | satt, ausgeschlafen, sauber, gemütlich gesessen | – |
| verspielt | `happy` | Ball | Spielzeug, Toben, Kitzeln, Pfütze | Spielzeug ×1,5 |
| stolz | *`proud`* (Hände in die Hüften) | Glanzstern | Turm gebaut, Bild fertig, Zimmer sauber, neuer Können-Stern | zeigt es anderen (Plaudern) |
| inspiriert | *`inspired`* (große Augen) | Glühbirne | Bild angeschaut, Musik gehört, Sterne gesehen | Malen, Musik, Basteln ×1,5 |
| aufgeregt | `wow` | Konfetti | Besuch, Paket, Geburtstag, Ausflug, hochgehoben | läuft schneller |
| müde | `sleep` mit halben Augen | Mond | wenig Energie, nach dem Toben | Bett, Sofa |
| gelangweilt | *`bored`* (Augen zur Seite) | umgekippter Kreisel | lange nichts Neues | lange nicht genutzte Dinge ×1,5 |
| traurig (kurz) | `sad` | geknicktes Blümchen | Bedürfnis sehr niedrig, Besuch geht | sucht Umarmung |
| grummelig (kurz) | *`pout`* (Schmollmund, keine Brauen) | kleiner Igel | geneckt, Turm umgefallen, aufgeweckt | Umarmung, Kuchen ×2 |
| verlegen | *`shy`* (rote Bäckchen, Blick nach unten) | rote Bäckchen | gekitzelt, gestolpert, vor allen gelobt | Hände vors Gesicht, Kichern |

- **Anzeige:**
  - Das Gesicht zeigt das Gefühl.
  - Das Symbol erscheint beim Wechsel für 2,6 s über dem Kopf. Bei ausgewählter Figur bleibt es stehen.
  - In der Anzeige oben links steht es neben dem Kopf.
- **Anlässe:** gespeichert als `c.ext.gefuehle` mit `{art, staerke 1–3, bis}`, höchstens 5 je Figur.
  - Es gewinnt der stärkste Anlass, sonst die Grundstimmung des Kerns.
  - Traurig, grummelig und gelangweilt halten höchstens 60 s. Sie weichen sofort jedem positiven Anlass ab Stärke 2.
- **Quellen:**
  - Kern-Ereignisse: `objectUseEnd` → zufrieden, `chatEnd` → glücklich, `charPickedUp` → aufgeregt, Aufwecken → kurz grummelig.
  - Andere Packs über die API (optional).
- **Wirkung:** Filter `actionScore` mit Faktoren pro Gefühl wie in der Tabelle.

**API:** `anlass(S, c, art, { staerke, dauer })`, `aktuell(S, c)`, `symbol(art)`.
**Töne:** `mood_up`, `mood_pout` (ein Silben-`hmpf`), `mood_shy` (leises Kichern).
**Aufwand:** M. **Spaß:** 4.
**Risiko:** 03 §2.6 und §1.9 bleiben erfüllt: keine bösen Brauen, keine Wutwolke, keine Tränen. Negative Gefühle sind selten und kurz. Im Spiel heißen sie nur „Gefühle“, nicht wie im Vorbild.

#### 4. `miteinander` – Miteinander-Rad & Herzen

*Zwei Figuren zusammenbringen und aussuchen, was sie gemeinsam tun. Dabei sieht man die Freundschaft wachsen.*

- **Das Rad:** Eine Figur auf eine andere ziehen (KW2). Um das Ziel erscheint ein Rad mit bis zu 6 Bildknöpfen.
  - Ein Tier als Ziel: streicheln, spielen, füttern.
  - Ein Baby als Ziel: kuscheln, tragen, Guckguck, Fläschchen (Einträge von `wachsen`).
- **Grundaktionen:**

  | Knopf | was passiert | ab Herzen |
  |---|---|---|
  | umarmen | Herzen | 0 |
  | abklatschen | `clap` | 0 |
  | Witz erzählen | beide lachen, Lachkringel | 1 |
  | kitzeln | Kichern, Gegenüber `verlegen` | 2 |
  | spielen | kurzes Fangen | 2 |
  | tanzen | Noten | 3 |
  | vorlesen | Buch, Bilderblasen (Erwachsene oder Senioren zu Kindern) | 3 |
  | Huckepack | Figur trägt die andere ein Stück | 4 |
  | trösten | Hand auf die Schulter, Herz | nur wenn das Gegenüber traurig oder grummelig ist |
  | necken | Zunge raus, Gegenüber kurz grummelig, kostet kein Herz | nur mit Eigenschaft `frech` |
  | versöhnen | Händeschütteln, Herzregen | nach dem Necken |

  „Zusammen kochen“ hängt `kochen` als Ring-Eintrag an (KW9).
- **Herzen:** Freundschaft 0–5 Herzen aus `PS.Life.rel`, 20 Punkte je Herz.
  - Ist eine Figur ausgewählt, schweben 2 s lang die Herzreihen über den anderen.
  - Bei 5 Herzen funkeln die beiden als beste Freunde, und `album` macht ein Gemeinschaftsfoto.
  - Herzen sinken nie.
- **Autonomie:** Figuren wählen dieselben Aktionen selbst. Eigenschaften gewichten mit, etwa lieb → trösten, verspielt → kitzeln, musikalisch → tanzen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| Rad (Anzeige) | 6 runde Creme-Knöpfe mit 7×7-Symbolen, Radius 22 px, im Bild gehalten | Aktion starten | – | S |
| Herzreihe (Anzeige) | 1–5 Herzen über der Figur | – | – | – |

**Töne:** `social_hug`, `social_joke` (Lacher), `social_tickle`, `social_highfive`, `social_makeup`. **Effekte:** Herzen, Lachkringel, Noten.
**Braucht:** KW2, KW9. **Aufwand:** M. **Spaß:** 5.
**Risiko:** Das Rad ist eine Ebene. Bisher war es nicht vorgesehen, jetzt wünschen es die Eltern (E8). Necken bleibt mild und selten, und am Ende steht immer die Versöhnung.

#### 5. `einrichten` – Möbelkiste & Malerrolle

*Das Kind kauft und stellt alles aus allen Packs auf, räumt weg und tapeziert neu.*

- **Knopf Kiste** (offene Holzkiste) öffnet die Bildtafel.
  - Bild-Reiter: Schlafen, Essen, Bad, Spielen, Draußen, Deko, Malerrolle, Neu.
  - Kacheln 48×44 zeigen das echte Ding 1:1 (03 §5.5). Mit `geld` steht unten der Preis als Münzstapel.
- **Tippen** auf eine Kachel: kaufen (oder Wunschzettel) und aufstellen. Das Ding fällt mit `sparkle` in die Bildmitte, danach zieht das Kind es frei hin.
- **Wegräumen:** ein Ding beim Tragen auf den Kiste-Knopf ziehen. Es bleibt Eigentum.
- **Malerrolle:** Muster wählen, Zimmer antippen. Neue Muster: Herzen, Wolken, Wellen, Karo, Blätter, Regenbogen. Gilt in jedem Ort mit `rooms`.

| Ding | Aussehen | Tippen | Mit Figur / Ziehen | Bed. |
|---|---|---|---|---|
| Knopf | offene Holzkiste mit Spielzeug | Tafel auf/zu | Ablageziel: wegräumen | – |
| Malerrolle (Reiter) | Rolle mit Farbstreifen | Muster wählen | Zimmer antippen: neu | – |

**Verhalten:**

- Liest nur die Registry.
- In einem vollen Ort (80 Objekte) wackelt die Kachel.
- Was das Kind besitzt und welche Tapeten es gewählt hat, steht in `S.ext.einrichten`.

**Töne:** `deco_woosh`, `deco_roll`. **Systeme:** `geld` (Preise, Wunschzettel).
**optional:** alle. **Aufwand:** M–L. **Spaß:** 5.
**Risiko:** Ein Kind räumt alles weg. Dann hilft „Möbel zurück an ihren Platz“ im Elternmenü.

#### 6. `familien-editor` – Familienbuch

*Neue Leute ziehen ein. Figuren aus Bildern bauen, umstylen, ausziehen lassen und zurückholen, ganz ohne Text.*

- **Knopf Familienbuch** (Buch mit drei Köpfchen). Die Bildtafel hat vier Reiter:
  1. Familie: Gesichter aller Bewohner, großes Plus-Bild
  2. Können (mit `charakter`)
  3. Fotos (mit `album`)
  4. Sticker (mit `album`)
- **Plus öffnet den Baukasten.** Die Figur steht in doppelter Größe daneben, jede Wahl ist sofort sichtbar:
  - Lebensstufe (6 Silhouetten)
  - Haut (6 Töne, 03 §2.3)
  - Frisur und Haarfarbe
  - Outfit
  - Bart, Brille, Sommersprossen
  - Stimme: drei Münder, jeder spielt eine Probe
  - Eigenschaften: 2 von 10 Bildern, mit `charakter`
  - Würfel für Zufall
- **Häkchen:** Die neue Figur klingelt, kommt mit Koffer herein, umarmt alle und wohnt jetzt da (`charSpawned`, Grund `editor`). Mitbewohner gehören einfach dazu, ein Verwandtschaftsgrad ist nicht nötig.
- **Umstylen:** Figur auf den Spiegel ziehen. **Ausziehen:** Figur auf die Haustür ziehen. Sie winkt und landet in der Ablage (KW7), von dort holt das Kind sie zurück.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `familienwand` 22×14, Wand 30 | Holzbrett mit 4×4-Porträts | Porträts winken | Gast darauf: zieht ein | – |
| Hand-Ding `koffer` | roter Koffer | – | Ein- und Auszug | – |

**Töne:** `family_doorbell`, `family_suitcase`, `family_welcome`. **Systeme:** `gef` (Einzug macht aufgeregt), `ring` (Einzug: alle umarmen).
**optional:** `besuch`, `album`, `wachsen`, `charakter`. **Braucht:** KW7. **Aufwand:** M. **Spaß:** 5.
**Risiko:** Weicht ab von 03 §5.6 (E1). Elternschalter „Kind darf Figuren einziehen lassen“, Standard an. Gelöscht wird nie.

#### 7. `besuch` – Es klingelt!

*Freunde, Nachbarn und Bekannte kommen vorbei, bleiben über Nacht oder ziehen ganz ein. Der Paketdienst bringt Neues.*

- **Besuch:** Ab und zu kommt ein Gast, und jedes Mal, wenn das Kind die Klingel antippt (höchstens alle 30 s). Gäste sind gewürfelte Figuren oder kommen aus der Ablage. Das Kind steuert sie wie die Familie.
- **Bleiben lassen:** Abends einen Gast auf ein Bett, das Sofa oder den Schlafsack ziehen. Er übernachtet. Morgens steht sein Koffer da:
  - Koffer antippen: Er packt aus und wohnt jetzt hier (KW5).
  - Koffer stehen lassen: Er geht mittags winkend heim.
- **Paketdienst:** eine freundliche Figur mit Bollerwagen. Sie bringt morgens ein Paket mit Neuem aus aktiven Packs.
  - Paket antippen: Die Schnur reißt, der Inhalt fliegt in die Kiste (Reiter „Neu“).
  - Elternmenü: „Pakete täglich / selten / aus“ und „Alles sofort freischalten“.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `klingel` 10×10, Wand 24 | Messingknopf auf Holzplatte | ding-dong, ein Gast kommt | – | – |
| `paket` 12×10 | Karton, Schnur, Schleife | aufreißen | hereintragen | S |
| `schlafsack` 22×6 | gesteppt, Bonbonfarbe | raschelt | übernachten | E |

**Töne:** `visit_doorbell`, `visit_paper_rip`, `visit_bye`. **Systeme:** `gef` (Besuch und Paket machen aufgeregt), `ring`.
**optional:** `familien-editor`, `nachbarn`, `grosseltern`, `freunde`, `wachsen`. **Braucht:** KW5, KW7. **Aufwand:** M. **Spaß:** 5.
**Risiko:** Grenzen nach KW3. Fremde sind immer freundlich.

---

### Welle 1b – Inhalte

#### 8. `wachsen` – Kugelbauch & Wiege

*Ein Baby kommt: Der Bauch wächst ein paar Tage, alle freuen sich, eines Morgens liegt das Baby funkelnd in der Wiege. Dazu Babypflege und abschaltbares Älterwerden.*

- **Der Anstoß ist neutral** (03 §6.1): Die Wiege aufstellen und antippen, sie leuchtet. Dann eine erwachsene Figur an die Wiege ziehen. Sie bekommt den Kugelbauch. Das geht mit jeder erwachsenen Figur und für jede Familienform. Im Elternmenü gibt es „Ein Baby kommt“ und „Baby kommt ohne Bauch“.
- **Der Bauch** wächst in 3 Stufen über 3 Spieltage (einstellbar 1–5), immer morgens mit Funkeln (03 §2.2).
  - Die Figur hält den Bauch und setzt sich gern.
  - Andere streicheln ihn (Herz).
  - Die Kind-Figur legt das Ohr an und hört `heartbeat`. Der Bauch wackelt kurz.
- **Ankunft:** Überblendung ins Nachtblau mit Sternen und Spieluhr. Dann liegt das Baby in der Wiege, alle laufen hin, die Kamera fährt einmal sanft hin. Ereignis `wachsen:geburt`.
- **Pflege** über Zusammenbringen oder das Rad:
  - Baby in die Wiege: schläft.
  - Baby auf den Wickeltisch: Funkeln.
  - Baby auf eine erwachsene Figur: wird getragen.
  - Fläschchen geben, Kinderwagen schieben, Spieldecke.
- **Älterwerden** (Elternschalter, Standard aus): Baby → Kleinkind (→ Kind), morgens mit Funkeln. Das Pack zeichnet die Sonderstufen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `wiege` 22×16 | Holz auf Kufen, Stoffhimmel (`o.variant`) | schaukelt, Spieluhr | Baby schläft; Erwachsene dazuziehen ergibt den Bauch | E |
| `wickeltisch` 22×20 | Kommode mit Polster, Mobile | das Mobile dreht sich | wickeln: Puder, Funkeln | R |
| `kinderwagen` 20×18 | runder Korb, 4 Räder | wackelt | schieben | E, K |
| `spieldecke` 24×10 | Decke mit Spielbogen | Figürchen klimpern | strampeln | K |
| `hochstuhl` 12×22 | Holzstuhl mit Tablett | Löffel klappert | essen, „Flugzeug“-Löffel | H |
| Hand-Dinge `flasche`, `rassel`, `schnuller` | – | – | füttern, spielen | H, K |

**Figuren:**

- Stufe `baby` mit neuem Bedürfnis `kuscheln`, nur für Baby und Kleinkind. Der Integrator muss es freigeben (02 §4.6).
- Das Baby quengelt höchstens mit 2 Silben.
- Aktion `wachsen:versorgen`.
- API: `istSchwanger`, `babyKommt`.

**Töne:** `baby_heartbeat`, `baby_musicbox`, `baby_coo`, `baby_giggle`.
**Systeme:**

- `gef`: Bauch streicheln macht glücklich, die Ankunft macht alle aufgeregt.
- `ring`: kuscheln, tragen, Guckguck, Fläschchen.
- `geld`: Babysachen sind gratis.

**optional:** `album`, `besuch`, `einrichten`, `miteinander`. **Braucht:** KW1, KW2. **Aufwand:** L (Ordner). **Spaß:** 5.
**Risiko:** Nichts zeigt Zeugung oder Geburt. Bei 8 Figuren funkelt die Wiege nur.

#### 9. `haustiere` – Pfoten & Flossen

*Ein Hund zieht ein, die Katze bekommt Spielzeug, im Garten wohnt ein Hase, im Aquarium schwimmen Fische.*

- **Hund:** Den Hundekorb aufstellen, ein Welpe hüpft heraus.
  - In der ersten Spielstunde wechselt jedes Antippen Fell und Muster.
  - Danach zeigt jedes Antippen das nächste Kunststück: Sitz, Pfote, Rolle, Männchen.
- **Ball** antippen: Er hüpft weg, der Hund holt ihn und legt ihn der nächsten Figur vor die Füße.
- **Zusammenbringen:**
  - Hund auf den Napf: frisst.
  - Hund in die Wanne: Schaum, dann schüttelt er sich, und alle lachen.
  - Hund auf eine Figur: Leine, Gassi, auch an andere Orte.
- **Hase** im Gartenstall, **Aquarium** zum Füttern, für die **Katze** Kratzbaum und Wollknäuel.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `hundekorb` 18×10 | Kissen mit Knochenmuster | ein Quietschknochen hüpft | schlafen | – |
| `napf` 10×10 | rote Schale | klappert | fressen | – |
| `hundehuette` 22×20 | Holz, rotes Dach | der Hund schaut heraus | – | – |
| `kratzbaum` 14×36 | Sisalsäulen | die Kugel baumelt | die Katze klettert | – |
| `hasenstall` 26×16 | Holz und Gitter | der Hase stellt die Ohren | Möhre geben | – |
| `aquarium` 22×16 | Glas, Pflanzen, Fische | Futter, Blasen | füttern | S |
| `hundewanne` 20×10 | Zinkwanne mit Schaum | Schaumblasen | baden | – |
| Ding `ball` 10×10 | rot-weiß | hüpft weg | spielen | S |

**Tiere:** `hund` 14×11 und `hase` 10×9, seitlich gezeichnet (03 §2.7). Höchstens 4 Tiere insgesamt.

**Töne:** `dog_wuff` (leise), `dog_shake`, `pet_squeak_toy`, `bunny_munch`, `fish_bubble`.

**Systeme:**

- `gef`: Streicheln macht glücklich.
- `skill`: Sport beim Gassigehen.
- `ring`: Leckerli, Ball werfen.
- `geld`: Hundekorb und Stall kosten Münzen.

**requires:** `grundhaus`, `katze`. **optional:** `wetter`, `haushalt`, `spielplatz`. **Aufwand:** M–L. **Spaß:** 5.

**Risiko:** kein Knurren und kein Jagen. Es gibt kein Katzenklo.

#### 10. `spielplatz` – Spielplatz im Park (neuer Ort)

*Der erste Ausflug führt durchs Gartentor in den Park, mit Rutsche, Wippe, Karussell, Trampolin und Ententeich.*

**Ort `spielplatz`:** etwa 480 px breit, mit Spielfläche auf Sand, Teich, Bänken und Laternen. Erreichbar über die Ortsleiste oder das Gartentor.

**Erlebnis:**

- **Rutschen** (`whee`).
- **Wippe** zu zweit. Ist man allein, kommt ein Vogel dazu.
- **Karussell** dreht sich beim Antippen schneller.
- **Klettergerüst:** hochklettern und winken.
- **Trampolin:** Jedes Antippen bringt die Figur höher, ein Salto hat 4 Phasen.
- **Enten** füttern, die Küken laufen in einer Reihe hinterher.
- **Eiswagen:** Jedes Mal gibt es eine andere Sorte.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `rutsche` 30×30 | Leiter, rote Bahn | ein Ball rollt herunter | rutschen | S |
| `wippe` 40×10 | Balken auf rotem Bock | wippt | zu zweit | S |
| `karussell` 30×10 | bunte Scheibe | dreht schneller | mitfahren | S |
| `klettergeruest` 30×32 | Holzturm, Netz, Fahne | die Fahne flattert | klettern | S |
| `trampolin` 34×12 | blaues Tuch, Netz | federt | springen | S |
| `ententeich` 70×10 (fest) | Wasser, Schilf, Enten | Wellenringe, Futter | füttern | S |
| `eiswagen` 26×28 | Wagen mit Schirm | Glöckchen | Eis (Hand-Ding) | H |
| `parkbank` 26×10, `laterne` 10×30 | Bank, Laterne | wackelt / Licht | sitzen | E |

Die Spielgeräte haben `place: 'aussen'` und `catalog`. Man kann sie also auch im eigenen Garten aufstellen.

**Verhalten:** Figuren gehen von selbst in den Park (Elternschalter). Abends bringt `kern:heimweh` alle nach Hause.

**Töne:** `park_seesaw`, `park_roundabout`, `park_boing`, `duck_quack`, `duck_peep`, `park_icecream_bell`.

**Systeme:**

- `gef`: verspielt.
- `skill`: Sport (Trampolin, Klettergerüst).
- `geld`: Ein Eis kostet 1 Münze. Fehlt die Münze, schenkt es der Eiswagen.
- `ring`: Fangen spielen.

**optional:** `besuch`, `haustiere`, `wetter`. **Braucht:** KW1. **Aufwand:** M (Ordner). **Spaß:** 5.

**Risiko:** Niemand fällt herunter, niemand verläuft sich. Der Park ist der erste Ort außerhalb des Hauses und damit der Prüfstein für das Reisen.

#### 11. `wetter` – Sonne, Regen, Schnee

*Das Jahr dreht sich, und das Wetter lässt sich selbst machen. Nur dieses Pack schreibt `PS.Env` (02 §4.13).*

**Wetter machen:**

- Eine Wolke antippen: Aus ihr regnet oder schneit es.
- Die Sonne antippen: Die Wolken ziehen ab.
- Das Wetterhäuschen antippen: Es kommt das nächste Wetter (`klar`, `wolkig`, `regen`, `schnee`, `wind`).
- Ein Gewitter gibt es nie.

**Jahreszeiten:**

- **Frühling:** Blüten, Küken im Nest, Schmetterlinge.
- **Sommer:** Äpfel am Baum, Sonnenhut.
- **Herbst:** Laubhaufen, Drachen steigen lassen.
- **Winter:** Schnee, Schneemann (dreimal antippen, dann Möhre und Mütze darauf), Schneeengel, Schlitten.

**Regen:** Pfützen zum Hineinspringen, danach ein Regenbogen.

**Kleidung:** Regen- und Winterkleidung wird draußen automatisch angezogen, mit Funkeln (03 §2.5).

**Tag/Nacht-Knopf:** Der Wechsel wird weich überblendet.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `wetterhaeuschen` 14×16, Wand 36 | Holzhäuschen mit zwei Figürchen | **nächstes Wetter** | – | – |
| `wandkalender` 16×14, Wand 30 | 7 Felder mit Wetterbildern; andere Packs setzen Bildchen (`api.markiere`) | blättert | – | – |
| `schneemann` 14×24 | drei Kugeln, Möhrennase | die Mütze hüpft | bauen, umarmen | S |
| `laubhaufen` 20×10 | rot, orange, gelb | Blätter wirbeln | hineinspringen | S |
| `schlitten` 16×10 | rotes Holz | rutscht | fahren | S |
| `vogelhaus` 10×14 | Häuschen auf Stange | Vögel kommen | – | – |
| Hand-Dinge `drachen`, `kakao`, `schirm` | – | – | steigen lassen, trinken | S, H |

**Töne:** `rain_soft` (Loop ≤ 0,15), `wind_soft` (Loop), `puddle_splash`, `snow_step`, `icicle_ting`, `rainbow_chime`.

**Effekte:** Regen und Schnee laufen als Render-Hook (`Float32Array`, höchstens 150 Teilchen), dazu Pfützen, Laub und eine Schneedecke.

**Systeme:**

- `gef`: Der Schneemann macht stolz, Pfützen machen verspielt, lange Regen drinnen macht leicht gelangweilt.
- `charakter`: Wunsch „Schneemann“.

**Aufwand:** L. **Spaß:** 5.

**Risiko:** die Leistung auf dem Tablet, höchstens 2 Loops gleichzeitig. „Schlechtes“ Wetter dauert höchstens einen halben Tag.

#### 12. `haushalt` – Blitzeblank

*Wäsche waschen, duschen, Zähne putzen, saugen und wischen. Hausarbeit wird zum Spielzeug, das glitzert und quietscht.*

**Wäsche:**

1. Beim Umziehen landen bunte Teile im Korb.
2. Den Korb auf die Maschine ziehen: Das Bullauge dreht sich bunt, beim Schleudern hüpft die Maschine.
3. Die Wäsche auf die Leine ziehen: Sie flattert und trocknet.
4. Zum Schluss fliegt sie funkelnd in den Schrank.

**Weiteres:**

- **Dusche** mit Dampf und Gesang.
- **Zähneputzen** mit Schaumbart. Löst das Ereignis `haushalt:zaehne` aus.
- **Flecken:** Krümel und Pfotenspuren, höchstens 6 pro Zimmer. Wegsaugen oder mit dem Schwamm darüberziehen: quietsch und Funkeln.
- **Geschirr** spülen.
- **Mülltonnen** schlucken jedes Ding fröhlich.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `waschmaschine` 16×18 | weiß, rundes Bullauge | Trommel dreht bunt | waschen. Figuren und Tiere landen daneben (03 §6.1). | – |
| `waeschekorb` 14×10 | Weidenkorb | eine Socke hüpft | – | – |
| `waescheleine` 40×26 | Pfosten, Klammern | die Wäsche flattert | aufhängen | S |
| `dusche` 16×40 | Glaswand, Brause | Wasser an, Dampf | duschen | R |
| `staubsauger` 10×12 | rund, freundliche Augen | brummt | ziehen: saugen | – |
| `spuele` 18×18 | Becken, Tellerstapel | Wasser läuft | spülen | – |
| `muelltonnen` 24×14 | drei bunte Tonnen | Deckel klappen | wegwerfen | – |
| Ding `schwamm` 10×10 | gelb | quietscht | wischen | – |

**Platzierungen:** Wenn `ausbau` da ist, stehen Maschine und Leine im `keller` bzw. auf dem `dachboden`. Sonst kommen sie über die Kiste.

**Verhalten:**

- Figuren putzen ab und zu von selbst, die Rollen sind zufällig verteilt.
- Flecken verschwinden nach einem Tag von selbst.
- Das Pack reagiert auf `objectUseEnd` an Objekten mit dem Tag `tisch` und auf `weatherChange`.

**Töne:** `wash_spin`, `wash_rumble`, `vacuum_hum`, `sponge_squeak`, `shower_on`, `brush_teeth`, `bin_lid`.

**Systeme:**

- `gef`: Putzen macht stolz, bei der Eigenschaft „ordentlich“ doppelt.
- `geld`: Der Staubsauger findet manchmal eine Münze.
- `skill`: keine.

**optional:** `ausbau`, `wetter`. **Aufwand:** M–L. **Spaß:** 4.

**Risiko:** Putzen wird nie zur Pflicht, nichts ist eklig.

#### 13. `kochen` – Kochmütze

*Aus Bildzutaten wird etwas Leckeres: rühren, backen, Pfannkuchen wenden. Dann läutet die Essensglocke.*

**Erlebnis:**

- **Kühlschrank** antippen: Der Vorrat erscheint als Zutaten-Dinge. Er füllt sich jeden Morgen gratis.
- **Rühren:** Bis zu 3 Zutaten in die Schüssel, antippen, und der Teig nimmt die Mischfarbe an.
- **Garen:**
  - Im Ofen geht der Kuchen auf (`ding`).
  - Im Topf blubbert Suppe.
  - Die Pfanne antippen, und der Pfannkuchen fliegt hoch.
- **Rezepttafel** mit 6–8 Bildrezepten. Alles andere wird ein Regenbogen-Überraschungskuchen.
- **Essensglocke:** Alle kommen an den Tisch.
- **Außerdem:** Toaster, Mixer, Kekse ausstechen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `arbeitsplatte` 20×17 | Holz, Rührschüssel, Schneebesen | der Schneebesen klappert | rühren, ausstechen | S |
| `backofen` 18×17 | Glasfenster | Licht, das Fenster glüht | backen (nur Erwachsene, kein Ablageziel) | H |
| `toaster` 10×8, `mixer` 10×12 | silbern / Glaskanne | Toast springt / Brummen | essen, trinken | H |
| `essensglocke` 10×10, Wand 36 | Messingglocke | **alle kommen essen** | – | H |
| `rezepttafel` 16×14, Wand 30 | Tafel mit Zutatenbildern | nächste Seite | – | – |
| Dinge `apfel`, `ei`, `milch`, `mehl`, `moehre`, `tomate`, `kaese`, `beeren` (je 10×10) | – | kullern | in die Schüssel oder an eine Figur | H |
| Gerichte `kuchen`, `pfannkuchen`, `suppe`, `pizza`, `kekse`, `smoothie`, `toast` | – | duften | essen, verkaufen | H |

**Verhalten:**

- Erwachsene kochen am Objekt mit dem Tag `herd`. Die Kind-Figur rührt am Tisch mit (03 §6.1).
- Bei Hunger läuten Erwachsene von selbst die Glocke.
- Das Pack löst das Ereignis `kochen:gegessen` aus.

**Töne:** `cook_whisk`, `cook_plop`, `cook_sizzle` (leise), `cook_flip`, `toaster_pop`, `dinner_bell`.

**Systeme:**

- `gef`: Essen macht zufrieden, ein gelungener Pfannkuchen macht stolz.
- `skill:kochen`: Bei 2 und bei 4 Sternen gibt es neue Rezepte, die Gerichte glänzen.
- `geld`: Gerichte haben einen Wert für den Verkaufsstand.
- `ring`: „zusammen kochen“.

Die Zutaten-Namen sind verbindlich für `garten`, `stadt` und `bauernhof`.

**Braucht:** KW1. **Aufwand:** M. **Spaß:** 5.

**Risiko:** kein Feuer und keine Messer, eine kleine Rezepttabelle.

#### 14. `ausbau` – Dachboden, Keller & Anbau (drei Unterräume)

*Das Haus wächst. Jeder neue Raum ist ein eigener Ort (02 §11.4), erreichbar über eine Leiter oder eine Tür (KW4).*

**Dachboden:** Eine Dachluke mit Klappleiter im Treppenhaus führt hinauf.

- langer Raum mit Balken, runden Giebelfenstern und Dielen
- eine Gerümpelkiste mit Überraschungen und Münzen
- Platz für Wäscheleine, Verkleide-Ecke und Teleskop

**Keller:** Die Tür unter der Treppe führt hinunter. Drei kleine Räume: Waschküche, Werkstatt (an der Werkbank entsteht ein Vogelhaus) und Vorrat. Glühbirnen geben warmes Licht, oben sind Fenster mit Gras davor.

**Anbau:** Im Garten steht ein Baustellenschild mit einem gelben Bagger.

- Antippen startet 5 s Bauarbeiten.
- Danach führt eine Glastür in den Wintergarten oder ein Spielzimmer.
- Ein zweites Schild ergibt ein zweites Kinderzimmer.
- Mit `geld` kostet der Anbau Münzen, er ist ein Sparziel. Dachboden und Keller sind gratis.

**Neue Möbel:** Hochbett, Etagenbett, Hängesessel, Sitzsack, Werkbank, Vorratsregal, Glühbirne.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `dachleiter` 12×20 (Decke im Treppenhaus) | Klappe mit Holzleiter | Klappe auf/zu | hinauf (Portal) | – |
| `kellertuer` 14×28 | Holztür mit Rundfenster | geht auf, warmes Licht | hinunter (Portal) | – |
| `baustelle` 24×20 (Garten) | Schild mit Helm, gelber Bagger | Bauarbeiten, dann eine Tür | – | – |
| `anbautuer` 14×32 | Glastür | geht auf | hinein (Portal) | – |
| `geruempelkiste` 18×12 | staubige Truhe | Überraschung oder Münze | – | S |
| `werkbank` 24×18 | Tisch, Werkzeugwand | der Hammer klopft | hämmern, Vogelhaus | S |
| `hochbett` 32×34, `etagenbett` 30×32 | Bett oben / zwei Betten | Leiter klappert | schlafen | E |
| `haengesessel` 14×26, `sitzsack` 14×10 | Korbei / Bonbonsack | schaukelt / plumpst | sitzen | S, E |
| `vorratsregal` 22×30, `gluehbirne` 6×10 (Decke) | Gläser / Birne | Gläser klimpern / Licht | – | – |

**Töne:** `build_hammer`, `build_digger`, `ladder_climb`, `hatch_open`, `cellar_jar_clink`.

**Systeme:**

- `gef`: Die Gerümpelkiste macht aufgeregt.
- `skill:basteln`: an der Werkbank.
- `geld`: Der Anbau kostet Münzen, die Gerümpelkiste bringt welche.

**Braucht:** KW3, KW4. **Aufwand:** L (Ordner, 3 Orte). **Spaß:** 5.

**Risiko:** Der Keller darf nicht gruselig sein. Ein breiteres Haus oder ein drittes Geschoss baut später nur der Integrator (02 §9).

---

### Welle 2

#### 15. `charakter` – Eigenschaften, Können & Wünsche

*Jede Figur ist anders. Mit Übung wird sie besser, die Sterne füllen sich, und sie hat Wünsche, die man ihr erfüllen kann.*

**Eigenschaften:** 2 pro Figur. Das Kind wählt sie im Familienbuch, sonst werden sie gewürfelt.

| Eigenschaft | Bild | Wirkung |
|---|---|---|
| lieb | Herz | umarmen und trösten ×2 |
| schlau | Buch | lernt schneller, Bücher ×1,5 |
| sportlich | Ball | Trampolin, Klettern ×1,5, läuft schneller |
| kreativ | Pinsel | Malen, Basteln ×1,5, öfter inspiriert |
| verspielt | Kreisel | Spielzeug, Kitzeln ×1,5 |
| ordentlich | Besen | putzt gern, Putzen macht stolz ×2 |
| frech | Zunge | neckt manchmal (Rad), lacht viel |
| verschmust | Teddy | kuschelt öfter, Umarmung macht glücklich ×2 |
| tierlieb | Pfote | Tiere ×2 |
| musikalisch | Note | Instrumente, Tanzen ×1,5 |

**Können:** 7 Fähigkeiten mit je 5 Sternen: kochen, malen, musik, sport, lernen, gärtnern, basteln.

- Geübt wird durch Benutzen von Objekten mit `skill:<name>` (KW10).
- Stufe n braucht n·3 Spielminuten Übung.
- Bei einem neuen Stern hüpft die Figur, ein Stern fliegt über ihren Kopf, die Stimmung wird `stolz`.
- Sterne sinken nie.

**Freischaltungen:**

| Fähigkeit | Sterne | was neu dazukommt |
|---|---|---|
| kochen | 2 / 4 | neue Rezepte, glänzende Gerichte, mehr Wert |
| malen | 3 | schönere Bilder, mehr Wert |
| musik | 2 / 4 | längere Motive, Band-Solo |
| sport | 3 | Salto, schnelleres Laufen |
| lernen | 3 | Sternbilder im Teleskop, Kinder lesen Kleinkindern vor |
| gärtnern | 3 | Riesengemüse |
| basteln | 3 | neue Pappkarton-Bauten |

**Wünsche:** Ab und zu zeigt eine Figur eine Wunschblase mit einem Bild, passend zu ihren Eigenschaften. Beispiele: Schneemann, Pfannkuchen, Hund streicheln, Bild malen, Freund treffen, Strand.

- Ist der Wunsch erfüllt, egal wie, regnet es Sterne. Die Figur ist glücklich, bekommt 1–3 Münzen und einen Wunschstern als Sticker.
- Unerfüllte Wünsche verschwinden still. Es gibt keinen Zähler.

**Anzeige:** Im Familienbuch hat jede Figur eine Seite: 2 Eigenschaftsbilder und 7 Können-Symbole mit gefüllten Sternen. Keine Zahlen.

**API:** `hat(S, c, eig)`, `stufe(S, c, f)` (0–5), `ueben(S, c, f, sek)`, `wunsch(S, c, { icon, doneOn })`.

**Töne:** `skill_star`, `wish_done`.

**optional:** `gefuehle`, `geld`, `familien-editor`, `album`, `miteinander`. **Braucht:** KW10. **Aufwand:** M–L. **Spaß:** 4.

**Risiko:** keine Zahlen, kein Druck. Es gibt nur liebe oder höchstens neckische Eigenschaften.

#### 16. `fahrzeuge` – Garage, Auto & Fahrräder

*Mit dem Familienauto zu Oma, an den Strand oder in die Stadt, vorher noch in die Waschanlage. Dazu Fahrrad, Roller, Bobbycar und Bus.*

**Garage und Auto:**

- Die Garage (draußen) hat ein Rolltor, das sich beim Antippen öffnet. Darin steht das Familienauto.
- Figuren und Tiere ins Auto ziehen: Sie schauen aus den Fenstern.
- Das Auto antippen öffnet eine Bildtafel mit Ort-Bildern. Dann folgt eine 3 s lange Fahrt: Die Landschaft zieht vorbei, das Auto hüpft, es hupt leise.
- Am Ziel parkt das Auto (KW4: alle Insassen reisen, das Auto wechselt den Ort).
- Ohne gewähltes Ziel gibt es eine Spritztour ums Haus.

**Autowäsche:** Mit dem Schwamm einschäumen, mit dem Schlauch abspülen, dann glänzt es und hupt fröhlich. Ein Farbeimer-Ding gibt dem Auto eine neue Farbe.

**Kinderfahrzeuge:** Fahrrad, Dreirad, Roller und Bobbycar. Eine Figur daraufziehen, und sie fährt im Garten oder auf dem Spielplatz hin und her. Die Klingel lässt sich antippen.

**Bus:** An der Haltestelle am Gartenzaun antippen, ein freundlicher Bus kommt und fährt in die Stadt oder zur Kita.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `garage` 44×36 (draußen) | Holzgarage mit Rolltor | Tor hoch/runter | – | – |
| `auto` 40×20 | rundes Familienauto, große Scheinwerfer, Fenster nachts nachtblau | hupt, Scheinwerfer blinzeln | einsteigen, fahren, waschen | S |
| `fahrrad` 16×12, `dreirad` 12×10 | bunte Räder | Klingel | fahren (Pose `radeln`) | S |
| `roller` 10×14, `bobbycar` 12×10 | – | dreht sich / hupt | fahren | S |
| `bushaltestelle` 10×30 | Schild mit Busbild, Bank | der Bus kommt | einsteigen, Ziel wählen | – |
| `luftpumpe` 10×12 | rote Standpumpe | zischt | Reifen pumpen | – |

**Töne:** `car_engine` (kurz, sanft), `car_honk`, `garage_door`, `bike_bell`, `bus_chime`, `car_wash`.

**Systeme:**

- `geld`: Das Auto ist das große Sparziel, das Fahrrad ist gratis. Ohne `geld` ist alles gratis.
- `skill:sport`: beim Radfahren.
- `gef`: Eine Fahrt macht aufgeregt.

**optional:** `geld`, `stadt`, `kita`, `grosseltern`, `strand`. **Braucht:** KW4. **Aufwand:** M. **Spaß:** 5.

**Risiko:** keine Straße mit Verkehr, keine Unfälle. Die Fahrt ist nur ein Zwischenspiel.

#### 17. `album` – Fotos & Sticker

*Schöne Momente festhalten und Gefundenes einkleben.*

**Kamera-Knopf:** Der Bildrand zieht sich zusammen, `photo_click`, und ein Polaroid fliegt ins Familienbuch. **Kein weißer Blitz** (03 §3.4).

**Fotos:** Sie werden auf 144×108 verkleinert und im Bildspeicher (KW6) abgelegt, höchstens 60 eigene und 30 automatische.

**Automatische Fotos** mit Goldrahmen entstehen bei:

- `wachsen:geburt`
- `charStageChanged`
- einem Einzug
- `party:geburtstag`
- 5 Herzen
- dem ersten Schneemann
- Festen

**Reiter im Familienbuch:**

- **Fotos:** wischen, antippen zeigt das Foto groß.
- **Sticker:** Fehlende Sticker sind graue Umrisse, gefundene werden bunt. Keine Zahlen.

Andere Packs melden Sammelsachen über `registriere({ id, draw })` und `gefunden(S, id)`.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| Kamera-Knopf | Kamera-Symbol | Foto machen | – | – |
| `fotorahmen` 14×11, Wand 30 | Holzrahmen mit Mini-Foto | nächstes Foto | – | – |

**Töne:** `photo_click`, `photo_page`, `sticker_found`.

**Systeme:** `gef` (ein Foto ansehen macht glücklich).

**optional:** alle. **Braucht:** KW6. **Aufwand:** M. **Spaß:** 4, für die Eltern 5.

**Risiko:** das Speicherbudget. Bei vollem Speicher wackelt die Kamera.

#### 18. `nachbarn` – Das Haus nebenan (neuer Ort)

*Nebenan steht ein zweites Puppenhaus mit eigener Familie. Man kann hingehen, die Nachbarn kommen vorbei, und das Kind darf ein leeres Haus selbst einrichten.*

**Ort `nachbarhaus`:**

- Das Haus ist im Schnitt zu sehen: blaues Dach, Holzfassade, 2 Geschosse mit je 3 Zimmern.
- Ein Garten mit Zaun und Pforte. In der Kulisse sieht man das eigene Haus.

**Beim ersten Öffnen** wählt das Kind per Bild:

- **(a) Familie wohnt schon da:** 2–4 gewürfelte Figuren in einem möblierten Haus, mit Hamster.
- **(b) Leeres Haus:** Umzugskartons und weiße Tapeten. Das Kind richtet ein. Dann kommt ein Umzugswagen, und eine Familie zieht ein: gewürfelt, aus der Ablage oder selbst gemacht.

**Erlebnis:**

- Zu Besuch gehen über die Pforte.
- Nachbarskinder klingeln, die Kind-Figur übernachtet nebenan.
- Erwachsene plaudern am Zaun.
- Die Nachbarn leben von allein, mit `berufe` gehen sie auch zur Arbeit.
- Elterneinstellung „Häuser in der Straße: 1 oder 2“.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `umzugskarton` 14×12 | Karton mit Klebeband | ein Teddy schaut heraus | auspacken: ein Möbelstück erscheint | S |
| `gartenpforte` 12×20 | weiße Pforte | quietscht leise | hinüber (Portal) | – |
| `hamsterkaefig` 14×10 | Käfig mit Laufrad | der Hamster rennt | – | S |
| Möbel | Grundhaus-Typen mit eigenen Platzierungen | – | – | – |

**Figuren:** Die Nachbarsfamilie hat `home: 'nachbarhaus'`.

**Töne:** `neighbor_gate`, `neighbor_truck`, `neighbor_box`.

**Systeme:**

- `gef`: Neue Nachbarn machen aufgeregt.
- `ring`: Plaudern am Zaun.
- `geld`: Das leere Haus einrichten kostet nichts, es ist ein Geschenk der Straße.

**optional:** `einrichten`, `besuch`, `familien-editor`, `berufe`. **Braucht:** KW3, KW4, KW5. **Aufwand:** L (Ordner). **Spaß:** 5.

**Risiko:** die Grenzen. Die beiden Häuser müssen sich klar unterscheiden.

#### 19. `stadt` – Laden, Bäckerei, Praxis & Feuerwache (neuer Ort)

*Eine kleine Straße mit offenen Läden und Arbeitsplätzen zum Einkaufen, Verkaufen und Mitspielen.*

**Ort `stadt`:** etwa 700 px breit. Vier offene Häuser stehen wie Puppenstuben nebeneinander, dazu ein Bürgersteig und eine Bushaltestelle.

**Kaufladen:**

- Mit dem Wagen Waren aus dem Regal holen. An der Kasse piept es, Münzen klimpern (`geld`), danach `ding`.
- Leckereien, Spielzeug und Kleider kosten Münzen. Grundlebensmittel bleiben gratis.
- Eine Figur hinter die Theke ziehen: Sie trägt eine Schürze und verkauft an Kundschaft. Damit verdient sie Münzen.

**Bäckerei:**

- Teig kneten, Brezeln formen (jedes Tippen eine neue Form), großer Ofen.
- Am Cafétisch Kuchen essen.
- Hinter der Theke Gebäck verkaufen.

**Praxis für Kinder und Tiere (Vorsorge-Spiel):**

- Teddy, Figur oder Tier auf die Liege legen.
- Untersuchungen durchwechseln: abhören, messen, wiegen (ohne Zahl), Ohren und Mund anleuchten, ein Sternpflaster für den Teddy.
- Zum Schluss gibt es einen Sticker, Tiere bekommen Bürste und Leckerli.
- Keine Krankheit, kein Fieber, keine Medizin.

**Feuerwache:**

- Rutschstange, Feuerwehrauto mit Leiter (holt die Katze vom Baum).
- Der Schlauch gießt Blumen, im Sprühnebel entsteht ein Regenbogen.
- Ein kleines Blinklicht. Kein Feuer, keine Sirene.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `ladenregal` 22×30 | Obst, Brot, Spielzeug | eine Ware wackelt | Ware nehmen | – |
| `kasse` 12×10 | Kasse mit Schublade | piepen, `ding` | Verkaufsrolle | S |
| `einkaufswagen` 14×14 | Drahtwagen | rollt | schieben | S |
| `knettisch` 24×12, `backofen_gross` 30×30 | Teig / Steinofen | der Teig wabbelt / glüht | kneten, backen | S, H |
| `cafetisch` 14×12 | runder Tisch | Tasse klirrt | Kuchen essen | H |
| `liege` 30×14 | weiß mit Papierrolle | raschelt | Vorsorge (Durchwechseln) | E |
| `waage` 12×10 | Plattform mit Zeiger | der Zeiger wippt | wiegen | – |
| `feuerwehrauto` 44×30 | rot, Leiter | Leiter fährt aus, Blinklicht | Leiter, Schlauch | S |
| `rutschstange` 10×60 | Messingstange | Glanz läuft hinunter | rutschen | S |

**Verhalten:**

- Figuren gehen von selbst einkaufen (`stadt:einkaufen`).
- Die Kundschaft gibt es nur in diesem Ort.
- Die Tags `arbeitsplatz:laden`, `arbeitsplatz:baeckerei`, `arbeitsplatz:praxis` und `arbeitsplatz:feuerwache` sind für `berufe`.

**Töne:** `shop_beep`, `shop_bell`, `bake_knead`, `doc_stethoscope`, `fire_pole`, `fire_ladder`.

**Systeme:**

- `geld`: kaufen und verkaufen.
- `skill`: kochen in der Bäckerei, lernen in der Praxis.
- `gef`: Verkaufen macht stolz.

**optional:** `geld`, `kochen`, `haustiere`, `berufe`. **Braucht:** KW1, KW3. **Aufwand:** L (Ordner). **Spaß:** 5.

**Risiko:** Abweichungen E2 und E3. Das Größenbudget für Orte liegt bei 90 KB.

#### 20. `berufe` – Arbeitstag

*Erwachsene gehen morgens zur Arbeit, winken und kommen nachmittags mit Lohn und einer Kleinigkeit zurück. Man kann sie dort besuchen.*

**Job-Tafel im Flur:** Bilder für Bäckerei, Laden, Praxis, Feuerwehr, Gärtnerei und Werkstatt. Eine Figur auf ein Bild ziehen: Sie bekommt die passende Arbeitskleidung, die für alle gleich ist.

**Arbeitstage** (Standard 3 von 7):

- Nach dem Frühstück geht die Figur winkend los. Mit `stadt` arbeitet sie sichtbar dort.
- Am Nachmittag kommt sie heim: Umarmung, ein Mitbringsel und Lohn als Münzregen ins Sparschwein (`geld`).

**Arbeits-Abzeichen:** Mit jedem Arbeitstag füllt sich ein Stern auf der Kleidung, höchstens 5. Der Lohn steigt leicht. Es gibt keine Prüfung und keinen Rauswurf.

**Besuch:** Die Kind-Figur kann den Arbeitsplatz besuchen und dort mitspielen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `jobtafel` 24×16, Wand 30 | Korkbrett mit Berufsbildern | ein Bild wackelt | Beruf wählen | – |
| Kleidung (`charLayers`) | Schürze, Kittel, Helm, Latzhose, Gärtnerhut, Abzeichenstern | – | – | – |
| Hand-Dinge (Mitbringsel) | Brezel, Blumen, Autochen | – | verschenken | S |

**Verhalten:** Es ist immer jemand zu Hause. Höchstens ein Erwachsener ist gleichzeitig weg, solange ein Kind da ist.

**Töne:** `work_bye`, `work_home`.

**Systeme:**

- `geld`: Lohn.
- `gef`: Heimkommen macht glücklich, ein neuer Abzeichenstern macht stolz.
- `skill`: Je nach Beruf übt die Figur kochen, lernen oder gärtnern.

**optional:** `stadt`, `geld`, `wetter`, `kita`, `nachbarn`. **Braucht:** KW5. **Aufwand:** M. **Spaß:** 4.

**Risiko:** Abweichung E15 (Arbeit gegen Geld). Abwesende Eltern können das Kind stören, deshalb gibt es einen Elternschalter.

#### 21. `kita` – Kita & Schule (neuer Ort)

*Morgens die Brotdose packen, in Kita oder Schule gehen, spielen und abgeholt werden.*

**Ort `kita`:**

- **Gruppenraum:** Morgenkreis, Bauecke, Puppenecke, Maltisch.
- **Schulzimmer:** Bildertafel, Zählen mit Perlen statt Ziffern, Turnmatten.
- **Garderobe** mit Tierzeichen.
- **Außengelände:** Matschküche, Klettergerüst, Sandkasten.

**Erlebnis:**

- Zu Hause die Brotdose packen, dann bringt ein Erwachsener die Kind-Figur hin, am Fenster wird gewinkt.
- Morgenkreis mit Klatschlied, danach Spielecken.
- Mittagessen, danach Mittagsschlaf oder Hofpause.
- Ein selbst gemaltes Bild kommt mit nach Hause.
- Beim Abholen rennt die Kind-Figur in die Arme. Man kann sie jederzeit früher abholen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `morgenkreis` 40×4 | Teppich mit Kissen | Kissen hüpfen | sitzen, klatschen | S |
| `bauecke` 30×16, `puppenecke` 24×20 | Klötze / Puppenbett | kippt / winkt | spielen | S |
| `garderobe` 30×24 | Fächer mit Tierzeichen | ein Zeichen wackelt | Rucksack ablegen | – |
| `schlafmatten` 30×4 | bunte Matten | Kissen plustert sich | Mittagsschlaf | E |
| `matschkueche` 22×16 | Bretterküche | Matsch spritzt | Matschkuchen | S |
| `schultafel` 30×18, Wand 24 | Kreidebilder (Sonne, Katze, Haus) | nächstes Bild | malen | S |
| Hand-Ding `brotdose` | – | – | Mittagessen | H |

**Figuren:** Eine Fachkraft (nie streng) und 4 feste Kita-Kinder.

**Kita- und Schultage:** Standard 3 von 7, abschaltbar.

**Töne:** `kita_bell`, `kita_clap_song`, `kita_mud`, `kita_nap_music`.

**Systeme:**

- `skill`: lernen, basteln, sport.
- `gef`: Ein Bild mit nach Hause bringen macht stolz.
- `ring`: Die Kita-Kinder sammeln Herzen.

**optional:** `berufe`, `basteln`, `kochen`, `fahrzeuge` (Bus). **Braucht:** KW3, KW5. **Aufwand:** L. **Spaß:** 4.

**Risiko:** Die Trennung ist nie traurig. Keine Noten, kein Lesen, keine Ziffern.

#### 22. `kleinkind` – Krabbeln & Bauklötze

*Das Kleinkind krabbelt, wackelt, stapelt und kichert.*

**Erlebnis:**

- **Bewegung:** krabbeln, sich hochziehen, erste wackelige Schritte, lachend auf den Po plumpsen.
- **Bauklötze:** Bei jedem Tippen wird der Turm höher. Fällt er um, ist das Kleinkind kurz grummelig und lacht dann.
- **Töpfchen:** abstrakt, mit Fanfare.
- **Guckguck.**
- **Messlatte:** Bei jedem Wachsen kommt ein Strich mit Köpfchen dazu.
- Außerdem Bällebad, Laufgitter und Steckspiel.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `messlatte` 10×34, Wand 0 | Holzleiste mit Strichen und Köpfchen | Striche funkeln | messen | – |
| `bauklotzkiste` 16×10 | bunte Würfel | ein Klotz mehr | bauen | S |
| `laufgitter` 24×12 | Holzgitter mit Kuscheltier | das Kuscheltier hüpft | spielen | K |
| `toepfchen` 10×8 | Entengesicht | quietscht | Töpfchen | R |
| `baellebad` 28×10 | Becken voller Bälle | Bälle spritzen | hineinplumpsen | S |
| `steckspiel` 10×10, `kindertisch` 18×8 | Formwürfel / Tischchen | eine Form plumpst | spielen, essen | S, H |

**Töne:** `toddler_blocks`, `toddler_fanfare`, `toddler_peekaboo`, `toddler_balls`.

**Systeme:**

- `gef`: Der umgefallene Turm macht kurz grummelig, dann folgt Lachen.
- `skill:lernen`: am Steckspiel.
- `ring`: Guckguck.

**requires:** `grundhaus`, `wachsen`. **Aufwand:** M. **Spaß:** 4.

**Risiko:** keine Ausscheidungen.

#### 23. `musik` – Musik & Tanz

*Echte Instrumente zum Klimpern, eine Familienband, Discokugel und Tanzfläche.*

**Erlebnis:**

- **Ohne Figur** ist jedes Instrument direkt spielbar: Es hat 8 Zonen in C-Dur-Pentatonik (03 §4.5).
- **Mit Figur** spielt sie ein Motiv. Ab zwei Spielenden setzt das Radio als Begleitung ein, und das Publikum klatscht.
- **Discokugel:** langsam wandernde Lichtpunkte. Auf dem Tanzteppich tanzen alle mit.
- **Stopptanz:** Das Radio antippen, und alle erstarren.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `xylophon` 18×10 | 8 Regenbogenstäbe | Ton je Stab | spielen | S |
| `klavier` 30×24 | Holzklavier | Ton je Zone | spielen | S |
| `trommel` 12×10 | rote Trommel | bumm / tack | trommeln | S |
| `gitarre` 10×20 | auf Ständer | Saitenklang | spielen | S |
| `mikrofon` 10×22 | Ständer mit Kugelmikro | Echo-Plappern | singen | S |
| `discokugel` 10×10 (Decke) | Spiegelkugel | Lichter an/aus | – | – |
| `tanzteppich` 30×4 | leuchtende Felder | ein Feld leuchtet (≤ 2 Hz) | tanzen | S |

**Töne:** `music_xylo`, `music_piano`, `music_drum`, `music_guitar`, `music_clap`.

**Systeme:**

- `skill:musik`: Bei 2 und 4 Sternen werden die Motive länger.
- `gef`: inspiriert, verspielt.
- `ring`: tanzen.

**Aufwand:** S–M. **Spaß:** 5.

**Risiko:** höchstens 8 Töne gleichzeitig.

#### 24. `verkleiden` – Verkleidekiste & Frisiersalon

*Kostüme, Kronen, Flügel, Frisuren, bunte Haare und Kinderschminken, für alle Figuren.*

**Verkleidekiste:** Eine Figur auf die Kiste ziehen öffnet eine Bildtafel mit Kostümen. Antippen: Wirbel, Drehung, Fanfare. Zur Auswahl:

- Krone mit Umhang
- Ritterhelm mit Schild und Fahne
- Raumanzug
- Feenflügel
- Piratenhut
- Katze, Hase, Bär, Dino
- Heldenumhang
- Meeresflosse

**Frisierstuhl:** Frisuren nach 03 §2.4, Haarfarben, Föhn-Wuschel, Schleife.

**Schminktisch:** Schnurrhaare, Tigerstreifen, Schmetterling, Sternchen. Am Waschbecken wäscht man alles wieder ab.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `kostuemkiste` 18×12 | bemalte Truhe | Deckel auf, Teile purzeln | Kostüm (Tafel) | S |
| `frisierstuhl` 14×20 + `salonspiegel` 14×18, Wand 24 | rosa Stuhl, Spiegel mit Lichtern | dreht sich / Lichter | frisieren (Tafel) | S |
| `schminktisch` 18×22 | Tischchen mit Farbtöpfchen | Töpfchen klimpern | schminken (Tafel) | S |
| `kostuemstaender` 20×28 | Stange mit Kostümen | Kostüme schwingen | – | – |

**Verhalten:** Verkleidete Figuren spielen ihre Rolle. Wer im Raumanzug steckt, hüpft in Zeitlupe. Die Fee schwebt. Der Dino stampft.

**Töne:** `dress_poof`, `dress_fanfare`, `hair_snip`, `hair_dryer`, `dino_roar_cute`.

**Systeme:**

- `gef`: Ein Kostüm macht verspielt, eine neue Frisur stolz oder verlegen.
- `geld`: Weitere Kostüme kosten im Kleiderladen der `stadt` Münzen.

**optional:** `ausbau`. **Aufwand:** M. **Spaß:** 5.

**Risiko:** Die Köpfe sind winzig, deshalb grobe Motive. Keine Waffen.

#### 25. `party` – Geburtstagsfest

*Geburtstag! Girlanden, Luftballons, Kerzen auspusten, Geschenke und Gäste.*

**Erlebnis:**

- **Geburtstage** stehen als Tortenbild im Kalender. Mit der Partykiste kann man auch spontan feiern.
- **Gäste** klingeln mit Geschenken.
- **Torte:** Jede Kerze einzeln antippen. Sind alle aus, gibt es Konfetti und ein eigenes Geburtstagsmotiv (03 §4.5).
- **Geschenke:** Dreimal tippen, dann kommt eine Überraschung heraus.
- **Luftballons** schweben davon und knallen nie.
- **Spiele:** Topfschlagen, Stopptanz.
- **Gruppenfoto.** Ist eine Figur alt genug, wächst sie am Geburtstag.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `torte` 14×10 | Stockwerke mit Pixelkerzen | eine Kerze geht aus | essen | H |
| `girlande` (Wand) | Regenbogenwimpel | flattert | – | – |
| `luftballons` 10×30 | 5 Ballons | einer schwebt davon | festhalten | S |
| `geschenke` 16×10 | Papier mit Schleifen | die Schleife wackelt | auspacken | S |
| `seifenblasenmaschine` 10×10 | Kästchen mit Rad | Blasenschwall | fangen | S |
| `partykiste` (nur Katalog) | Kiste mit Ballon | alles auf- bzw. abbauen | – | – |

**Töne:** `party_blowout`, `party_paper_rip`, `party_balloon`, `party_song`, `party_bong`.

**Systeme:**

- `gef`: aufgeregt, glücklich.
- `geld`: Die Großeltern legen eine Münze ins Geschenk.
- `charakter`: Wunsch „Geburtstag feiern“.

**optional:** `besuch`, `album`, `wachsen`, `musik`, `wetter`. **Aufwand:** M. **Spaß:** 5.

**Risiko:** Den echten Geburtstag des Kindes setzen die Eltern im Elternmenü.

#### 26. `freunde` – Freunde & Übernachtung

*Feste Freundeskinder, Kissenburg, Filmabend und ein Zelt im Garten.*

**Erlebnis:**

- **Drei feste Freundeskinder** kommen über `besuch` oder eine eigene Aktion.
- **Kissenburg:** Sofakissen heranziehen, und die Burg baut sich samt Fahne auf.
- **Kissenschlacht** mit Federn.
- **Popcornmaschine** und **Filmabend.** Die bunten Bilder wechseln höchstens alle 0,5 s.
- **Taschenlampe** mit Schattentieren an der Wand.
- **Zelt im Garten:** schlafen unter den Sternen, mit Laterne statt Feuer.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `kissenburg` 36×20 | Kissen, Deckendach, Fahne | Kichern | hineinkriechen | S, E |
| `popcornmaschine` 10×16 | roter Wagen, Glaskasten | Popcorn springt | Schüssel | H |
| `zelt` 30×18 | grünes Dreieckszelt | Reißverschluss | schlafen | E |
| Hand-Dinge `taschenlampe`, `kissen` | – | – | Lichtkegel, Kissenschlacht | S |

**Töne:** `friends_popcorn`, `friends_pillow`, `friends_zip`, `friends_whisper`.

**Systeme:**

- `ring`: Kissenschlacht, Geheimnis flüstern.
- `gef`: verspielt, glücklich.
- `charakter`: Wunsch „Freund treffen“.

**optional:** `besuch`, `kochen`, `miteinander`. **Braucht:** KW2. **Aufwand:** M. **Spaß:** 5.

**Risiko:** Der Abschied endet ohne Tränen.

#### 27. `garten` – Gemüsebeet

*Säen, gießen, wachsen sehen, riesige Möhren ernten und am Stand verkaufen.*

**Erlebnis:**

- **Samenkiste** antippen wechselt die Tüte. Mit Figur wird gesät.
- **Gießkanne** über das Beet ziehen: Die Pflanze macht sofort einen Ruck. Regen gießt mit.
- **Reife Pflanze** antippen: *plopp*, die Ernte liegt da.
- **Besondere Pflanzen:** Die Sonnenblume wird größer als die Figuren. Der Kürbis wird riesig.
- **Tiere:** Schmetterlinge und Marienkäfer, aber keine Wespen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `beet` 30×10 | Erde, 3 Mulden | ernten | säen, gießen | S |
| `hochbeet` 30×14 | Holzkasten | eine Pflanze wackelt | wie Beet | S |
| `samenkiste` 10×10 | Tütenbilder | nächste Tüte | – | – |
| `vogelscheuche` 16×32 | Strohhut, freundlich | winkt | – | – |
| Dinge `giesskanne`, Ernte | – | – | gießen, essen, verkaufen | H |

**Töne:** `garden_seed`, `garden_pour`, `garden_grow`, `garden_pluck`.

**Systeme:**

- `skill:gaertnern`: Ab 3 Sternen wächst Riesengemüse.
- `geld`: Ernte am Verkaufsstand verkaufen.
- `gef`: Ernten macht stolz.

**optional:** `wetter`, `kochen`, `geld`. **Braucht:** KW1. **Aufwand:** M. **Spaß:** 4.

**Risiko:** Das Wachstum muss sofort sichtbar sein. Pflanzen verwelken nie.

---

### Welle 3

#### 28. `grosseltern` – Oma-Opa-Haus (neuer Ort)

*Ein gemütliches Häuschen und Großeltern, die mit Kuchen zu Besuch kommen.*

**Ort `omahaus`:** ein Geschoss, Garten mit Apfelbaum, Hängematte und Gartenzwerg.

**Großeltern:** Stufe `senior`, Zuhause im `omahaus`. Sie kommen über `besuch`, oder die Familie fährt hin (`fahrzeuge`).

**Erlebnis:**

- Kachelofen (geschlossen, ohne Flamme) mit Bratäpfeln.
- Strickkorb: Der fertige Schal ist ein Geschenk.
- Keksdose.
- Vogeluhr.
- Memory spielen.
- Vorlesen.
- Die Großeltern stecken eine Münze zu.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `schaukelstuhl` 16×20 | Holz mit Kissen | wippt | sitzen, Katze auf dem Schoß | E |
| `strickkorb` 10×10 | Korb mit Wolle | ein Knäuel rollt | stricken, Schal | S |
| `keksdose` 10×10 | Glas mit Keksen | ein Keks fliegt | essen | H |
| `vogeluhr` 10×14, Wand 36 | Häuschen mit Pendel | das Vögelchen ruft | – | – |
| `kachelofen` 20×34 | grüne Kacheln, Bank | Kacheln glimmen | wärmen, Bratapfel | E, H |
| `haengematte` 36×14 | gestreift | schaukelt | dösen | E |
| `memorytisch` 20×12 | Tisch mit Karten | eine Karte dreht sich | Memory | S |
| `gartenzwerg` 10×12 | rote Mütze | zwinkert | – | – |

**Töne:** `grand_clock_bird`, `grand_rocking`, `grand_knit`, `grand_card`.

**Systeme:**

- `skill`: lernen beim Memory, basteln beim Stricken.
- `geld`: Münze zustecken.
- `ring`: vorlesen.

**optional:** `besuch`, `familien-editor`, `album`, `fahrzeuge`. **Braucht:** KW3, KW5. **Aufwand:** L. **Spaß:** 4.

**Risiko:** nie gebrechlich, krank oder traurig.

#### 29. `feste` – Festkalender

*Vier Jahreszeitenfeste, weltlich und mit eigenen Namen. Jedes einzeln lieferbar und abschaltbar.*

- **Lichterfest:** Den Lichterbaum schmücken, Plätzchen backen, morgens liegen Geschenke mit einer Funkelspur. Nicht „Winterfest“ nennen.
- **Eierfest:** 10 versteckte Eier suchen. Die Bildleiste zeigt sie ohne Zahl. Eier bemalen.
- **Drachen- und Laternenfest:** Drachen steigen lassen, Laternen leuchten elektrisch.
- **Sommerfest:** Lampions, Sackhüpfen, Medaillen für alle.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `lichterbaum` 20×40 | Tanne mit Lichterkette | Farbwechsel (≤ 2 Hz) | schmücken | S |
| `lampions` (Garten) | bunte Papierkugeln | leuchten | – | – |
| Dinge `ei`, `koerbchen`, `laterne`, `kugel`, `medaille` | – | – | suchen, tragen | S |

**Töne:** `fest_jingle`, `fest_egg_found`, `fest_lantern_song`.

**Systeme:**

- `gef`: aufgeregt.
- `geld`: Im Eierfest steckt hier und da eine Münze.
- `album`: Sticker.

**optional:** `wetter`, `kochen`, `album`, `besuch`. **Aufwand:** M–L. **Spaß:** 5.

**Risiko:** keine religiösen Zeichen und keine Geschenkebringer-Figur. Kein Halloween, keine offenen Flammen.

#### 30. `sternenhimmel` – Gute Nacht & Sterne

*Abendritual, Sternenprojektor, Sternschnuppen und Träume.*

**Erlebnis:**

- **Abendritual:** Zähneputzen, Schlafanzug, Vorlesen mit Bilderblasen, Umarmung, Licht aus. Dann dreht sich der Sternenprojektor.
- **Traumblasen** über den Schlafenden.
- **Sternschnuppe:** Morgens liegt eine Überraschung bereit.
- **Teleskop:** Mond, Ringplanet, Sternbild-Sticker.
- **Draußen:** Glühwürmchen und eine Eule, deren Augen nie leuchten (03 §1.8).

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `sternenprojektor` 10×10 | Kugel mit Sternlöchern | Sterne an/aus | – | – |
| `nachttisch` 10×10 | Tischchen mit Buch | das Buch blättert | vorlesen | E |
| `spieluhr` 10×10 | Kästchen mit Figürchen | Schlafmotiv | – | E |
| `teleskop` 14×20 | Messingrohr auf Dreibein | Himmelsausschnitt | schauen | S |
| `nachtlicht` 10×10 | Mond an der Wand | leuchtet weich | – | – |

**Töne:** `night_lullaby`, `night_shooting_star`, `night_owl_hoo`, `night_page`.

**Systeme:**

- `gef`: inspiriert, zufrieden.
- `skill:lernen`: am Teleskop.
- `ring`: vorlesen.

**optional:** `haushalt`, `ausbau`, `album`. **Aufwand:** S–M. **Spaß:** 4.

**Risiko:** nichts Unheimliches.

#### 31. `basteln` – Malen & Basteln

*Mit dem Finger ein echtes Bild malen, es aufhängen oder verkaufen. Dazu Knete, Perlen und Pappkarton.*

**Malmodus:** Antippen öffnet ein UI mit `blocksWorld`.

- Fläche 32×24, 8 Farbtöpfe, eine Radier-Wolke, ein Häkchen-Bild zum Fertigmelden.
- Jeder Farbtupfer klingt in seinem eigenen Ton.

**Das fertige Bild** kommt in einen Rahmen. Man hängt es an die Wand oder legt es auf den Verkaufsstand. Bilder liegen in `S.ext`, höchstens 30, je etwa 400 Byte.

**Außerdem:**

- Knete: Jedes Tippen formt eine neue Figur.
- Perlenkette als Zubehör.
- Pappkarton wird zu Rakete, Burg oder Auto.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `bildrahmen` 14×11, Wand 30 | Rahmen mit eigenem Bild | das Bild funkelt | – | – |
| `knetetisch` 18×12 | Kneteklumpen | nächste Figur | kneten | S |
| `perlenkasten` 10×10 | Fächer mit Perlen | Perlen klicken | Kette fädeln | S |
| `pappkarton` 20×18 | Karton | Rakete, Burg, Auto | hineinsitzen | S |

**Töne:** `craft_dab`, `craft_squish`, `craft_bead`.

**Systeme:**

- `skill:malen` bzw. `skill:basteln`: Ab 3 Sternen werden die Bilder der Figuren schöner und mehr wert.
- `geld`: Bilder verkaufen.
- `gef`: inspiriert, stolz.

**Aufwand:** M. **Spaß:** 5.

**Risiko:** Den Malmodus verlässt man nur über ein Bild, nicht über Text. Das Speicherbudget ist knapp.

#### 32. `baumhaus` – Baumhaus (Unterraum)

*Ein Baumhaus im Gartenbaum mit Strickleiter, Rutsche, Fernrohr und Geheimkiste.*

- **Aufbau:** Das Baumhaus an den Baum ziehen. Es baut sich in 3 s auf.
- **Hinauf:** Über die Strickleiter geht es in den kleinen Ort `baumhaus`.
- **Oben:** Fernrohr, Geheimkiste, Fahne.
- **Hinunter:** Rutsche oder Seilbahn.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `strickleiter` 10×40 | Seil mit Holzsprossen | schwingt | hinauf (Portal) | – |
| `baumrutsche` 30×40 | gelbe Röhre | ein Blatt rutscht | hinunter (Portal) | S |
| `fernrohr` 10×10 | Messingrohr | Fernsicht | schauen | S |
| `geheimkiste` 10×10 | Kiste mit Schloss | Funkeln | Dinge verstecken | – |

**Töne:** `tree_hammer`, `tree_climb`, `tree_zip`.

**Systeme:**

- `gef`: aufgeregt.
- `geld`: In der Geheimkiste liegt manchmal eine Münze.

**optional:** `album`. **Braucht:** KW3, KW4. **Aufwand:** M. **Spaß:** 5.

**Risiko:** Ein Geländer verhindert Stürze. Die Geometrie des Hauses bleibt unverändert.

#### 33. `strand` – Ferien am Meer (neuer Ort)

*Sandburgen, Muscheln, Wellen, Krebse, Leuchtturm und Schatzkarte.*

**Ort `strand`:** etwa 560 px breit, mit Düne, flachem Meer, Steg, Leuchtturm, Strandbude und einem Ferienzimmer.

**Erlebnis:**

- **Sandburg:** Mit jedem Tippen wächst ein Turm. Nur wenn das Kind die Welle antippt, macht sie die Burg flach.
- **Muscheln:** 6 Arten als Sticker.
- **Tiere:** ein Krebs, Delfine in der Ferne.
- **Baden:** Das Wasser reicht höchstens bis zur Brust, mit Schwimmring.
- **Flaschenpost:** Darin steckt eine Schatzkarte. Am X graben, dort liegt eine Truhe mit Münzen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `strandkorb` 20×22 | Korb mit blau-weißem Polster | Markise | dösen | E |
| `sandburg` 10–24 hoch | Türme mit Fahne | ein Turm mehr | bauen | S |
| `tretboot` 26×10 | Schwanenboot | schaukelt | fahren | S |
| `leuchtturm` 24×80 (fest) | rot-weiße Ringe | das Licht kreist | – | – |
| `strandbude` 30×30 | Bude mit Markise | Glöckchen | Eis, Pommes | H |
| `schatztruhe` 10×10 | Holz mit Gold | Glitzer | Schatz heben | S |

**Töne:** `beach_wave` (Loop), `beach_gull`, `beach_crab`, `beach_treasure`.

**Systeme:**

- `gef`: verspielt.
- `geld`: Schatz (Münzen), Eis kostet 1 Münze, fehlt sie, gibt es das Eis geschenkt.
- `charakter`: Wunsch „Strand“.

**optional:** `wetter`, `album`, `wasserspass`, `fahrzeuge`. **Braucht:** KW1, KW3. **Aufwand:** L. **Spaß:** 5.

**Risiko:** keine Haie, keine Quallen, kein tiefes Wasser.

#### 34. `bauernhof` – Ponyhof & Hühnerstall (neuer Ort)

*Pony bürsten und reiten, Eier sammeln, Kuh, Schaf und Schwein.*

**Ort `hof`:** Scheune mit Heuboden, Hühnerstall, Weide, Matschpfütze, Traktor und Hofladen.

**Die Tiere sind Tier-Objekte** und keine `pets`, damit die Grenze von 4 Haustieren hält.

**Erlebnis:**

- **Pony:** bürsten, Schleifen flechten, mit Möhren füttern, reiten.
- **Hühner:** Eier sammeln, ab und zu schlüpft ein Küken.
- **Kuh:** melken.
- **Schaf:** scheren.
- **Schwein:** suhlt sich in der Pfütze.
- **Heuboden:** ins Heu springen.
- **Hofladen:** Eier und Milch verkaufen.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `pony` 28×24 | seitlich, Mähne in `o.variant` | nickt, wiehert sanft | bürsten, flechten, reiten | S |
| `huehnerstall` 24×18 | Holzhaus mit Hühnern | Hühner gackern | Eier holen | – |
| `kuh` 30×20, `schaf` 18×14, `schwein` 16×10 | – | muh / mäh / grunz | melken / scheren / streicheln | S |
| `matschpfuetze` 30×6 | braune Pfütze | blubbert | hineinspringen | S |
| `traktor` 32×22 | rot, große Räder | tuckert | fahren | S |
| `hofladen` 24×22 | Holzstand mit Eierkörben | Glocke | verkaufen | – |

**Töne:** `farm_neigh`, `farm_cluck`, `farm_moo`, `farm_baa`, `farm_oink`, `farm_tractor`.

**Systeme:**

- `gef`: Tierliebe Figuren werden glücklich.
- `geld`: Hofladen.
- `skill:gaertnern`: auf dem Hof.

**optional:** `haushalt`, `kochen`, `grosseltern`, `geld`. **Braucht:** KW1, KW3. **Aufwand:** L (Ordner). **Spaß:** 5.

**Risiko:** keine Andeutung von Schlachtung, kein Fuchs, kein Sturz vom Pferd.

#### 35. `zauber` – Feengarten

*In der Dämmerung öffnet sich eine winzige Tür im Baum. Eine Fee kommt, Pilze leuchten, ein Zauberstab verwandelt für kurze Zeit.*

**Erlebnis:**

- **Feentür:** Darin wohnt eine Fee (Render-Hook, 6 px, mit Glitzerspur).
- **Zauberstab:** Er verwandelt für 10 s. Blumen werden riesig, die Katze wird regenbogenbunt, Figuren schweben.
- **Pilzkreis** zum Tanzen.
- **Wunschbrunnen.**
- **Zaubertrank-Kessel.**
- **Regenbogenpony** in Sommernächten.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `feentuer` 10×10 (am Baum) | runde Tür mit Lichtschein | geht auf, Glöckchen | – | – |
| `pilzkreis` 30×6 | rote Pilze | leuchten nacheinander | Kreistanz | S |
| `wunschbrunnen` 20×24 | Steinbrunnen mit Dach | Wasser leuchtet | Wunsch | S |
| `kessel` 14×12 | dunkler Kessel mit bunten Dämpfen | blubbert | Trank mischen | S |
| `mondblume` 10×10 | leuchtet nachts | öffnet sich | – | – |

**Töne:** `magic_chimes`, `magic_wand`, `magic_bubble`, `magic_song`.

**Systeme:**

- `gef`: inspiriert, aufgeregt.
- `geld`: Der Wunschbrunnen gibt manchmal eine Münze.

**optional:** `wetter`, `album`. **Braucht:** KW1. **Aufwand:** M–L. **Spaß:** 5.

**Risiko:** keine Hexen, keine Flüche. Niemand wird in ein Tier verwandelt.

#### 36. `wasserspass` – Planschen & Schaumbad

*Planschbecken, Rasensprenger, Wasserrutsche und Schaumberge in der Wanne.*

**Erlebnis:**

- **Planschbecken:** nach der Vorlage aus 02 §10, aber mit dem eigenen Typ `wasserspass:becken`.
- **Rasensprenger** und **Wasserrutsche.**
- **Liegestuhl.**
- **Badewanne** (`replace: 'badewanne'`): Schaumbad, Schaumfrisuren, Quietscheente, Badebomben. Danach Bademantel und Handtuchturban.

| Ding | Aussehen | Tippen | Mit Figur | Bed. |
|---|---|---|---|---|
| `becken` 34×10 | aufblasbar, mit Fischmuster | plätschert | planschen | S, R |
| `rasensprenger` 10×10 | gelber Kreisel | Wasserbögen | hindurchrennen | S |
| `wasserrutsche` 50×4 | Plane | Glitzer läuft entlang | rutschen | S |
| `liegestuhl` 22×12, `sonnenschirm` 20×28 | gestreift / gelb | klappt / dreht sich | dösen | E |
| `wanne` (ersetzt `badewanne`) | mit Schaumberg | Schaum wächst | baden, Schaumfrisur | R, S |
| Dinge `quietscheente`, `badebombe`, `schaumbad` | – | quietscht / blubbert | in die Wanne | S |

**Töne:** `water_sprinkler`, `water_slide`, `bath_duck`, `bath_fizz`.

**Systeme:** `gef` (verspielt, zufrieden).

**optional:** `wetter`. **Aufwand:** S–M. **Spaß:** 5.

**Risiko:** Nur flaches Wasser. Nur ein Pack darf die Badewanne ersetzen.

---

## 4. Wellen und Parallelisierung

Der Ablauf folgt 02 §7:

- ein Zweig `pack/<id>` je Pack
- Merges nur additiv
- nach jeder Welle ein Integrations-Gate und Kernpflege

Innerhalb einer Welle gibt es kein `requires` zwischen Packs, nur `optional`. Jedes Pack muss allein bestehen (Vertragstest 2). Die APIs der System-Packs sind in ihren Blöcken festgelegt. So können Packs aus Welle 1b dagegen programmieren, bevor 1a gemerged ist.

| Welle | Packs | parallel | wartet auf | Reihenfolge beim Merge |
|---|---|---|---|---|
| 0 | Kern R0–R14 (02 §5) und KW1–KW5, KW7–KW11 | 1 Kern-Agent | – | – |
| 1a | `uhr`, `geld`, `gefuehle`, `miteinander`, `einrichten`, `familien-editor`, `besuch` | 7 | `core-v2` | zuerst |
| 1b | `wachsen`, `haustiere`, `spielplatz`, `wetter`, `haushalt`, `kochen`, `ausbau` | 7 (gleichzeitig mit 1a möglich) | `core-v2`, APIs aus diesem Plan | nach 1a |
| 2 | `charakter` (mit KW6), `fahrzeuge`, `album`, `nachbarn`, `stadt`, `berufe`, `kita`, `kleinkind`, `musik`, `verkleiden`, `party`, `freunde`, `garten` | 13 | `welle-1` | `charakter` zuerst, dann beliebig |
| 3 | `grosseltern`, `feste`, `sternenhimmel`, `basteln`, `baumhaus`, `strand`, `bauernhof`, `zauber`, `wasserspass` | 9 | `welle-2` | beliebig |

```
Kern + KW ─┬─ 1a: uhr · geld · gefuehle · miteinander · einrichten · familien-editor · besuch
           ├─ 1b: wachsen · haustiere · spielplatz · wetter · haushalt · kochen · ausbau
           │      (weich: alle → gefuehle/geld/miteinander über api; haushalt → ausbau (Keller); wachsen ← besuch)
           ├─ 2:  kleinkind ──requires── wachsen
           │      charakter · fahrzeuge · album · nachbarn · stadt · berufe · kita · musik · verkleiden · party · freunde · garten
           │      (weich: berufe ↔ stadt über arbeitsplatz:*, fahrzeuge → stadt/kita/grosseltern/strand, party ← besuch/album)
           └─ 3:  grosseltern · feste · sternenhimmel · basteln · baumhaus · strand · bauernhof · zauber · wasserspass
```

**Kein Gedränge**

- Jeder Ort gehört genau einem Pack. Unterräume hängen nur über Portale am Haus.
- Im Garten gibt es keine festen Startpositionen. Alles kommt über die Kiste (`ifFree`).
- Die `badewanne` ersetzt nur `wasserspass`.
- Die Namen der Zutaten legt `kochen` fest.
- Der Verkaufsstand gehört nur `geld`. Andere Packs geben ihren Dingen nur einen `wert` (KW10).

**Abnahme je Welle** (02 §8)

- 60 Minuten mit allen Packs, Seeds 1–3, dazu der Stresslauf
- Smoke über alle Orte
- Fixture des Spielstands
- auf dem Tablet mindestens 50 fps
- Elterncheck: Jedes Pack lässt sich abschalten, und mit Geld „aus“ ist alles gratis

---

## 5. Abweichungen von 02/03 und offene Entscheidungen

| # | Punkt | Vorschlag dieses Plans | entscheidet |
|---|---|---|---|
| E1 | Das Kind lässt Figuren einziehen (Elternwunsch). 03 §5.6 erlaubt das nur im Elternmenü. | Erlaubt, mit Elternschalter. Es gibt nur Ausziehen in die Ablage, kein Löschen. 03 anpassen. | Eltern, Integrator |
| E2 | Praxis für Arzt und Tierarzt (Elternwunsch). 03 §6.1 verbietet einen Arzt mit Krankheit. | Nur Vorsorge und Teddy-Spiel: kein Fieber, keine Medizin, keine Spritzen. | Eltern |
| E3 | Feuerwehr (Elternwunsch). 03 verbietet Feuer und Sirene. | Ohne Feuer und Sirene: Sie rettet Katzen und gießt Blumen. | Eltern |
| E4 | Schule (Elternwunsch) | Ein Schulzimmer in `kita`, ohne Lesen, Ziffern und Noten | Eltern |
| E5 | Hauserweiterung | Zuerst eigene Orte (02 §11.4). Ein breiteres Haus erst später in der Kernpflege. | Integrator |
| E6 | Grenzen 6 Orte und 8 Figuren (02 §4.19) | KW3: 16 Orte, 8 Figuren je Ort, 24 insgesamt | Kern-Agent |
| E7 | Knopf-Budget (03 §5.4: höchstens 5) | Aufteilung wie in Kap. 2.3. Uhr und Münzen sind Anzeigen. Vollbild ins Elternmenü. | Integrator |
| E8 | Miteinander-Rad (Elternwunsch) | Eine Ebene, höchstens 6 Bildknöpfe. 03 §5.5 um „Rad“ ergänzen. | – (entschieden) |
| E9 | Arbeits- und Kitatage | Je 3 von 7, abschaltbar. Immer ist ein Erwachsener zu Hause. | Eltern |
| E10 | Tempo der Jahreszeiten | 4 Spieltage (02 §4.13), „wie draußen“ wählbar | Eltern |
| E11 | **Geld** (Elternwunsch). 03 §6.1 verbietet Münzen und Preise. | Sanft: nie negativ, keine Rechnungen, Grundbedarf gratis, Wunschzettel statt „zu teuer“. Für das Kind Preise als Münzstapel. Schalter „Geld aus“. | Eltern (entschieden) |
| E12 | **Uhr zum Ablesen und Tempo** (Elternwunsch). 03 §5.8 verbietet Uhren. | Analoge Pixeluhr ohne Ziffern, Tempo per Durchwechseln. Pause hält nur die Spielzeit an, alles bleibt antippbar. | Eltern (entschieden) |
| E13 | **Zahl am Münzstapel** (Elternwunsch). 03 §5.4: keine Ziffern. | Kleine Zahl für die Eltern, Schalter „Zahl zeigen“ (Standard an). | Eltern |
| E14 | Gefühle grummelig und verlegen | Erlaubt (03 §6.1: kurz grummelig). Keine bösen Brauen, keine Wutwolke, höchstens 60 s. | – |
| E15 | **Arbeit gegen Geld** (Elternwunsch). 03 §6.1 verbietet das. | Lohn als Münzregen ohne Leistungsdruck. Abzeichen-Sterne statt Beförderung. | Eltern (entschieden) |
| E16 | Umfang: 36 Packs statt 20–30 | Folgt aus „alles und mehr“. Welle 3 lässt sich bei Zeitmangel schieben. | Eltern |

---

## 6. Abdeckung: Sims-Themen → Puppenstube

Hier steht jedes Thema aus dem Vorbild: Grundspiel, alle Erweiterungs-, Gameplay- und Accessoire-Packs sowie die Sets. Die Sims-Namen dienen nur der Zuordnung. Ins Spiel kommen sie nie (03 §6.2).

### 6.1 Grundspiel

| Sims-System | bei uns | Welle |
|---|---|---|
| Figuren erstellen (Aussehen, Kleidung, Stimme) | `familien-editor`, `verkleiden` | 1a / 2 |
| Eigenschaften | `charakter` | 2 |
| Lebensziele mit Belohnungen | `charakter` (Wünsche bringen Münzen und Wunschsterne) | 2 |
| Launen / kleine Wünsche | `charakter` (Wunschblasen) | 2 |
| Bedürfnisse Hunger, Energie, Spaß, Hygiene | Kern + `grundhaus` | 0 |
| Bedürfnis Blase | weggelassen: höchstens 6 Bedürfnisse, Toilette ist schon Sauberkeit (03 Bad-Regeln) | – |
| Bedürfnis Soziales | `miteinander` (Plaudern und Rad füllen Spaß und Herzen) | 1a |
| Emotionen und ihre Auslöser | `gefuehle` (11 Gefühle mit Anlass) | 1a |
| Fähigkeiten | `charakter` (7 Fähigkeiten, Sterne) | 2 |
| Karrieren, Beförderung | `berufe` (Abzeichen-Sterne, keine Beförderung) | 2 |
| Schule der Kinder | `kita` (Kita und Schulzimmer) | 2 |
| Hausaufgaben | weggelassen (Lesen, Druck) | – |
| Geld (Simoleons), Rechnungen | `geld` (sanft, keine Rechnungen) | 1a |
| Kaufmodus | `einrichten` + `geld` | 1a |
| Baumodus (Räume, Wände, Tapeten) | `ausbau` (fertige Räume), `einrichten` (Tapeten). Wände ziehen: weggelassen | 1a / 1b |
| Soziale Interaktionen (Menü) | `miteinander` (Rad) | 1a |
| Freundschaft | `miteinander` (Herzen 0–5) | 1a |
| Romantik, Liebe | weggelassen (03 §6.1) | – |
| Streit, Rivalität | nur mild: Necken, grummelig, Versöhnen (`miteinander`) | 1a |
| Lebensphasen | Kern + `wachsen` | 0 / 1b |
| Altern, Tod, Geister | Altern nur Baby → Kleinkind (→ Kind). Tod und Geister: weggelassen | 1b |
| Schwangerschaft, Baby, Adoption | `wachsen` (mit oder ohne Bauch) | 1b |
| Uhr, Spieltempo | `uhr` | 1a |
| Nachbarschaften, Grundstücke, Haushalte | Kern-Orte, `nachbarn` | 0 / 2 |
| Öffentlicher Park | `spielplatz` | 1b |
| Bibliothek | zurückgestellt (Welle 4); Vorlesen gibt es in `sternenhimmel` und `miteinander` | – |
| Museum | zurückgestellt (Welle 4) | – |
| Fitnessstudio | `spielplatz` (Trampolin, Klettern), `kita` (Turnmatten), `charakter` (Sport) | 1b / 2 |
| Bar, Lounge, Nachtclub | weggelassen (Alkohol, Alter) | – |
| Restaurant, Café | `stadt` (Bäckerei mit Cafétisch) | 2 |
| Reisen zwischen Orten | Kern (Ortsleiste), `fahrzeuge` (Auto, Bus) | 0 / 2 |
| Fotografieren | `album` | 2 |
| Malen | `basteln` | 3 |
| Instrumente | `musik` | 2 |
| Kochen, Backen | `kochen`, `stadt` (Bäckerei) | 1b / 2 |
| Gärtnern | `garten` | 2 |
| Angeln | zurückgestellt (nur fangen und freilassen) | – |
| Bücher schreiben, Programmieren, Videospiele, Computer, Handy | weggelassen (Text, Bildschirme) | – |
| Schach, Logik | `grosseltern` (Memory), `charakter` (Lernen) | 3 / 2 |
| Unfug, Streiche | Eigenschaft `frech` und Necken, mild | 2 / 1a |
| Reparieren, kaputte Geräte | weggelassen (nichts geht kaputt). Die Werkbank in `ausbau` ist zum Basteln da | – |
| Feuer, Einbrecher, Unfälle | weggelassen | – |
| Galerie, Online-Teilen | weggelassen | – |
| Tag und Nacht, Licht | `grundhaus` (gibt es schon) | – |
| Kleiderschrank, Outfits | Kern (`looks`), `verkleiden`, `wetter` | 0 / 2 / 1b |

### 6.2 Erweiterungs-Packs (21)

| Sims-Pack | Thema | bei uns | Welle |
|---|---|---|---|
| Get to Work | aktive Berufe, Laden führen, Außerirdische | `berufe`, `stadt` (verkaufen hinter der Theke). Außerirdische: weggelassen | 2 |
| Get Together | Clubs, DJ, Tanzen | `musik` (Tanzen, Mikrofon), `freunde`. Club-Regeln: weggelassen (Text) | 2 |
| City Living | Stadtwohnung, Feste, Straßenstände | `stadt`, `feste`, `geld` (Verkaufsstand) | 2 / 3 / 1a |
| Cats & Dogs | Hunde, Katzen, Tierarzt | `haustiere`, `stadt` (Tierpraxis) | 1b / 2 |
| Seasons | Wetter, Jahreszeiten, Feste, Kalender | `wetter`, `feste`, `uhr` | 1b / 3 / 1a |
| Get Famous | Ruhm, Schauspiel | weggelassen (Ruhm). Bühne und Puppentheater: zurückgestellt (Welle 4) | – |
| Island Living | Insel, Meer, Delfine, Meerjungfrauen | `strand`, Meeresflosse in `verkleiden` | 3 / 2 |
| Discover University | Studium | weggelassen (Alter) | – |
| Eco Lifestyle | Umwelt, Mülltrennung | `haushalt` (Tonnen), `garten` | 1b / 2 |
| Snowy Escape | Winterurlaub, Schnee | `wetter` (Schlitten, Schneemann). Rodelberg: zurückgestellt | 1b |
| Cottage Living | Landleben, Nutztiere, Dorffest | `bauernhof`, `garten`, `grosseltern`, `feste` | 3 / 2 |
| High School Years | Jugendalter | weggelassen (Alter). Stufe `teen` gibt es im Kern | – |
| Growing Together | Säuglinge, Meilensteine, Familie | `wachsen`, `kleinkind` (Messlatte), `album` (Auto-Fotos), `miteinander` | 1b / 2 |
| Horse Ranch | Pferde, Reiten | `bauernhof` (Pony) | 3 |
| For Rent | Mietwohnungen | weggelassen (Miete) | – |
| Lovestruck | Romantik, Dating | weggelassen | – |
| Life & Death | Tod, Jenseits | weggelassen | – |
| Businesses & Hobbies | eigener Laden, Hobbys | `stadt` (verkaufen), `geld` (Verkaufsstand), `basteln` | 2 / 1a / 3 |
| Enchanted by Nature | Feen, Natur | `zauber`, `garten` | 3 / 2 |
| Adventure Awaits | Ausflüge, Abenteuer | `spielplatz`, `strand` (Schatzkarte), `fahrzeuge` | 1b / 3 / 2 |
| Royalty & Legacy | Adel, Burgen | Krone in `verkleiden`. Adel und Prestige: weggelassen | 2 |

### 6.3 Gameplay-Packs (12)

| Sims-Pack | Thema | bei uns | Welle |
|---|---|---|---|
| Outdoor Retreat | Camping | `freunde` (Zelt im Garten). Zeltplatz mit Lagerfeuer: weggelassen (Feuer) | 2 |
| Spa Day | Wellness | `wasserspass` (Schaumbad, Gurkenmaske), `verkleiden` | 3 / 2 |
| Dine Out | Restaurant | `stadt` (Café), `kochen` | 2 / 1b |
| Vampires | Vampire | weggelassen | – |
| Parenthood | Erziehung, Charakter der Kinder | `miteinander` (trösten, vorlesen), `charakter`. Strafen: weggelassen | 1a / 2 |
| Jungle Adventure | Dschungel, Schätze | `strand` (Schatzkarte). Fallen, Flüche: weggelassen | 3 |
| StrangerVille | Mysterium | weggelassen (gruselig) | – |
| Realm of Magic | Magie | `zauber` (freundlich). Duelle, Flüche: weggelassen | 3 |
| Journey to Batuu | Lizenzwelt | weggelassen (Marke) | – |
| Dream Home Decorator | Einrichten | `einrichten`, `ausbau` | 1a / 1b |
| My Wedding Stories | Hochzeit | weggelassen (Romantik) | – |
| Werewolves | Werwölfe | weggelassen | – |

### 6.4 Accessoire-Packs (20)

| Sims-Pack | Thema | bei uns | Welle |
|---|---|---|---|
| Luxury Party | Partys | `party` | 2 |
| Perfect Patio | Terrasse, Whirlpool | `wasserspass` (Becken, Liegestuhl), `garten` | 3 / 2 |
| Cool Kitchen | Küche, Eis | `kochen`, `spielplatz` (Eiswagen) | 1b |
| Spooky | Halloween | weggelassen (03 §6.1) | – |
| Movie Hangout | Filmabend | `freunde` (Popcorn, Filmabend) | 2 |
| Romantic Garden | Gartenromantik | `garten` (Blumen). Romantik: weggelassen | 2 |
| Kids Room | Kinderzimmer, Kostüme | `kleinkind`, `verkleiden`, `ausbau` (Hochbett) | 2 / 1b |
| Backyard | Garten-Spielgeräte | `spielplatz` (Geräte auch im Garten), `wasserspass` | 1b / 3 |
| Vintage Glamour | Schminktisch, Stil | `verkleiden` (Schminktisch) | 2 |
| Bowling Night | Kegeln | zurückgestellt (Kegelbahn, Welle 4) | – |
| Fitness | Sport | `spielplatz`, `charakter` (sportlich, Sport) | 1b / 2 |
| Toddler | Kleinkinder | `kleinkind` | 2 |
| Laundry Day | Wäsche | `haushalt` | 1b |
| My First Pet | Kleintiere | `haustiere` (Hase, Fische), `nachbarn` (Hamster) | 1b / 2 |
| Moschino | Modemarke, Fotografie | Marke: weggelassen. Fotografie: `album` | 2 |
| Tiny Living | kleine Häuser | `ausbau` (Hochbett), `einrichten` | 1b / 1a |
| Nifty Knitting | Stricken | `grosseltern` (Strickkorb) | 3 |
| Paranormal | Spuk | weggelassen | – |
| Home Chef Hustle | Kochen, Verkaufen | `kochen`, `geld` (Verkaufsstand), `stadt` (Bäckerei) | 1b / 1a / 2 |
| Crystal Creations | Schmuck | `basteln` (Perlenkette) | 3 |

### 6.5 Sets (Kits) und Creator-Sets

| Sims-Sets | Thema | bei uns | Welle |
|---|---|---|---|
| Bust the Dust | Staub, Staubsauger, Staubwesen | `haushalt` (Flecken, Sauger, Münzfund). Staubwesen: weggelassen (zu nah am Vorbild) | 1b |
| Little Campers | Camping | `freunde` (Zelt) | 2 |
| Basement Treasures | Keller, Fundstücke | `ausbau` (Keller, Gerümpelkiste) | 1b |
| Book Nook | Lesen | `sternenhimmel`, `miteinander` (vorlesen) | 3 / 1a |
| Poolside Splash | Pool | `wasserspass` | 3 |
| Party Essentials | Partyzubehör | `party` | 2 |
| Greenhouse Haven | Gewächshaus | `garten` (Hochbeet, Gewächshaus-Ecke) | 2 |
| Incheon Arrivals | Reisen, Flughafen | `fahrzeuge` (Bus, Fahrt-Zwischenspiel) | 2 |
| First Fits | Babykleidung | `wachsen` (Babyoutfits) | 1b |
| Kleidungs-Sets: Throwback Fit, Fashion Street, Modern Menswear, Carnaval Streetwear, Moonlight Chic, Desert Luxe, Grunge Revival, Goth Galore, Urban Homage, Sweet Allure | Mode | Outfit-Register (`familien-editor`, `verkleiden`, Kleiderladen in `stadt`), eigene Farben und Schnitte | 1a / 2 |
| Simtimates Collection | Unterwäsche | weggelassen (03 §2.5) | – |
| Einrichtungs-Sets: Industrial Loft, Décor to the Max, Pastel Pop, Modern Luxe, Blooming Rooms, Country Kitchen, Cozy Kitsch, Sleek Bathroom, Everyday Clutter, Bathroom Clutter, Courtyard Oasis, Castle Estate, Riviera Retreat, Cozy Bistro, Artist Studio | Wohnstile, Deko | `einrichten` (Muster), Möbel der Packs. Eigene Stilpakete: Welle 4 | 1a / 4 |
| Lizenz-Kinderzimmer (SpongeBob) | Marke | weggelassen | – |
| Creator-Sets (11, von Künstlern aus der Community) | Mode und Einrichtung | wie Kleidungs- und Einrichtungs-Sets | 1a / 4 |
| neuere Sets (nach Feb. 2026) | unbekannt | bei Bedarf in Welle 4 nachtragen | – |

---

## 7. Bewusst weggelassen

| Idee (Herkunft) | Warum nicht |
|---|---|
| Tod, Geister, Jenseits, Spuk, Vampire, Werwölfe, Außerirdische, Mysterium | Angst (03 §6.1) |
| Romantik, Dating, „WooHoo“, Küsse, Eifersucht, Hochzeit | Zuneigung nur als Umarmen und Herzen |
| Krankheit, Krankenhaus, Geburtsszene, Medizin, Spritzen | Vorgabe. Praxis nur als Vorsorge-Spiel (E2) |
| Offenes Feuer (Lagerfeuer, Kamin, Grill, Wunderkerzen) | Nachahmungsgefahr. Darum kein Zeltplatz-Ort |
| Gewitter, Sturm, Frieren, Hitze, Wettermaschine | Angst, Scheitern |
| Rechnungen, Schulden, Miete, Pfändung, Diebstahl, Geld verlieren | Das Geld bleibt sanft und wird nie negativ (E11) |
| Beförderung, Kündigung, Leistungsbewertung, Ruhm, Prestige, Adel | Druck |
| Uni, Pubertät, Noten, Hausaufgaben | Alter, Lesen |
| Wände ziehen, Raster, Dächer bauen | feinmotorisch zu schwer. Stattdessen fertige Räume (`ausbau`) |
| Staubwesen, Kunstsprache, Raute über dem Kopf, Namen von Packs und Feiertagen | zu nah am Vorbild (03 §6.2) |
| Raubtiere, Haie, Quallen, Spinnen, Wespen, Schlachten | Angst, Tod |
| Waffen, Duelle, Flüche | Konflikt |
| Halloween, Gruselkostüme, Kürbisgesichter | 03 §6.1 |
| Computer, Handy, Videospiele, Bücher schreiben, Online-Teilen, Galerie | Text, Bildschirme, Außenwelt |
| Alkohol, Bars, Nachtclubs | Alter |
| Unterwäsche, Nacktheit | 03 §2.5 |
| Mikrofon, Kamera (echte Geräte) | Berechtigungen, Datenschutz |
| Lizenzwelten, Modemarken | Marken |
| Tägliche Belohnungen, „komm morgen wieder“, Käufe mit echtem Geld, Werbung | Druck, Außenwelt |
| Kinder werden von selbst erwachsen, Altern bis zum Tod | Die Identifikationsfigur „verschwindet“ |
| Zurückgestellt für Welle 4 | Bibliothek, Museum, Bühne/Puppentheater, Kegelbahn, Jahrmarkt, Zoo, Rodelberg, Angeln (fangen und freilassen), Wohnstil-Pakete. Lohnend, aber nicht vorrangig. |

---

## Quellen (Recherche, nur Themenüberblick)

- Sims-4-Erweiterungen: https://en.wikipedia.org/wiki/List_of_expansion_packs_for_The_Sims_4
- Game-Packs, Accessoire-Packs, Sets: https://www.ggrecon.com/guides/sims-4-expansion-pack-list/
- Jahreszeiten (Wetter, Kalender, Feste): https://gamingtrend.com/reviews/no-matter-the-weather-the-sims-4-seasons-review/
- Baby-Meilensteine: https://www.gamesradar.com/sims-4-growing-together-infant-milestones/
- Landleben: https://sims.fandom.com/wiki/The_Sims_4:_Cottage_Living
- Wäsche und Staub: https://sims.fandom.com/wiki/The_Sims_4:_Laundry_Day_Stuff, https://simscommunity.info/2021/03/03/the-sims-4-bust-the-dust-kit-complete-gameplay-guide/
- Genre-Vorbilder für Kinder: https://apps.apple.com/us/app/toca-boca-world-game-play/id1208138685, https://sagomini.com/article/sago-mini-letter-to-parents/, https://www.commonsensemedia.org/app-reviews/my-playhome
