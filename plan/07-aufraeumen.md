# 07 – Aufräumen: Spielzeugkiste, Postkarten ins Album, Ballons fliegen davon

Stand 19.12.2026. Anlass: Dauertest (tools/smoke/dauertest.mjs). Nach ~10 Spielstunden steht das Zuhause bei
120 Objekten (PS.LIMITS.objectsPerLoc), danach scheitert jedes addObject still: Kaufen im Katalog, Päckchen,
Basteln, Besuch-Geschenke. Nach 30 h lagen zuhause: 12 Postkarten, 9 Sträuße, 6 Luftballons, 5 Bastelrahmen,
2 Schlafsäcke, 2 Bälle, dazu Laternen, Teddys, Zauberstab. Unterwegs (Zoo 13, Nachbarn 11, Spielplatz 9 …) vor
allem Postkarten. Die Eltern haben zugestimmt (19.12.): „Nachts räumt jemand auf, in eine Spielzeugkiste, die das
Kind wieder ausräumen kann. Ballons fliegen nach einem Tag davon. Postkarten kommen ins Album.“ Der Waldkauz in
der Sommernacht (70-natur.js) bleibt.

Grundsatz: Für das Kind geht nichts verloren, was es liebt. Alles bleibt auffindbar (Kiste, Album). Nichts
Trauriges. Kein Text für das Kind. Der Spielstand bleibt begrenzt.

## 1 Spielzeugkiste (Kern, Spur K)

### 1.1 Daten
- `S.kiste = [{ type, data?, state?, n, tag }]` (neues Kernfeld, Spielstand v2 bleibt, Feld optional; fehlt es
  beim Laden: `[]`). `data` = o.state.itemData, `state` = die persist-Schlüssel des Typs (wie 50-save.js),
  `n` = Anzahl gleicher Einträge (gleicher type, data und state werden zusammengelegt), `tag` = Spieltag des
  letzten Hineinlegens.
- Höchstens `PS.LIMITS.kiste = 60` **verschiedene Einträge** (nicht die Summe der n; Entscheidung des Planers nach der
  QA aufr-1). Je Eintrag n höchstens `PS.LIMITS.kisteN = 9`: ein zehnter gleicher Ball geht still (den vermisst
  niemand). Über 60 Einträgen fällt der älteste Eintrag weg, der **nicht gekauft** ist (gekauft = Katalogpreis > 0
  oder im Katalog von einrichten gekauft, `PS.Kiste.gekauft`); sind alle gekauft, dürfen es bis
  `PS.LIMITS.kisteHart = 100` werden, darüber fällt der älteste weg. Nur im Protokoll (PS.Kiste.log()), keine
  Meldung für das Kind. Das Laden kürzt n auf 1–9 und die Liste auf 100 Einträge (die ältesten fallen weg).
- Einträge, deren Typ fehlt (Pack aus oder in Quarantäne), bleiben unverändert liegen, werden nicht gezeigt und
  kommen zurück, wenn das Pack wieder an ist. Hin und zurück (Speichern → Laden → Speichern) muss gleich sein.
- Die Kiste gehört zum Spiel (jeder Spielstand hat seine eigene).

### 1.2 Was in die Kiste darf („Kram“)
Ein Objekt ist Kram, wenn alles gilt:
- Typ hat Tag `ding` oder `type.kiste === true` (Opt-in für Packs, z. B. Bastelrahmen);
- nicht `type.kiste === false`; kein Tag `geschenk`, `paket`, `koffer` (sind zum Auspacken da);
- nicht gehalten (o.held), von niemandem benutzt (Jobtafel/occ), nicht auf dem Weg (fallY), keine feste
  Platzierung eines Packs (id steht in PS.R.placements);
- neuer Filter `aufraeumen` (in 01-ereignisse.js FILTERS ergänzen): `PS.filter('aufraeumen', 'kiste', { S, o, why })`
  → `'kiste'` (Standard), `'weg'` (still entfernen) oder `false` (nicht anfassen, das Pack kümmert sich selbst).
- Einfaches Essen (Tag `essen`, ohne `catalog`, keine Riesen-Ernte `*:riesen*`) kommt nicht in die Kiste, sondern
  „zurück in den Kühlschrank“: Standard-Ergebnis `'weg'`. Katalogdinge mit Tag `essen` (Brotdose, Babyflasche, Kakao,
  Zutaten) und Ernte-Trophäen (Riesenkürbis, Riesenmöhre) kommen in die Kiste.
- Packs am Filter: post (Karte → false), eiswagen (Ballon → false), basteln (Rahmen morgens/Eltern → false), besuch
  (Schlafsäcke der Gäste → false), feste (solange ein Fest läuft: versteckte Eier, Eier und Deko des Festes → false;
  ein verstecktes Ei immer), geld (Fundmünze → 'weg', sie fliegt in den Stapel, +1, nie in die Kiste).

### 1.3 Wann aufgeräumt wird
1. **Morgens** (`dayStart`): In der Ortsgruppe des Zuhauses (PS.Loc.home samt Ausbau-Zimmern, nicht das Omahaus)
   kommt zuerst Kram, der vor oder auf einer Spielkiste liegt, in die Kiste (die Kiste muss sich immer antippen
   lassen); danach bleiben die 8 neuesten Kram-Dinge liegen (Reihenfolge in S.objects = Alter), der Rest geht in die
   Kiste. An
   allen anderen Orten kommen **fremde** Kram-Dinge (Pack des Typs ≠ Pack des Ortes, Kerntypen zählen als
   fremd) nach Hause in die Kiste; eigene Dinge eines Ortes sind Sache seines Packs.
2. **Wenn ein Ort voll ist**: `PS.World.addObject` macht im Zuhause erst Platz, bevor es `null` liefert: Es legt
   das älteste Kram-Ding dieses Ortes in die Kiste (mit Funkeln, wenn der Ort zu sehen ist) und stellt dann auf.
   Nur wenn nichts Kram ist, bleibt es bei `null` (why 'voll'). Andere Orte: wie bisher.
3. **Das Kind selbst**: Ein Kram-Ding auf die Spielkiste ziehen (Tag `spielkiste`, receive) legt es hinein
   („plopp“, Funkeln, Kiste wackelt). Eine Figur mit Kram in der Hand auf die Kiste ziehen: legt ihr Hand-Ding
   hinein. Ein Ding, das kein Kistenkram ist, auf die Kiste gezogen: übernehmbares Ereignis
   `kisteDrauf { S, o, box, handled }` (post: Karte fliegt funkelnd ins Album; geld: Münze in den Stapel), dann
   „plopp“; übernimmt keiner, hüpft ein kleines Ding (Tag `ding`) neben die Kiste, statt davor liegen zu bleiben.
4. **Eltern-Menü**: Eintrag „Kram in die Spielzeugkiste“ (neben „Möbel zurück an ihren Platz“): räumt sofort alles
   Kram ein (auch die 8 neuesten) und legt alle losen Postkarten ins Album (post.aufraeumen mit `alle`). Antwort
   z. B. „27 Dinge in die Spielzeugkiste geräumt, 2 Postkarten ins Album gelegt.“ bzw. „Es liegt nichts herum.“; sie
   steht unter den Kern-Einträgen und wird ins Bild gescrollt (Telefon quer 844×390).

Ereignisse: `kisteRein { S, eintrag, von: 'morgen'|'platz'|'kind'|'eltern' }`, `kisteRaus { S, o }`,
`kisteDrauf { S, o, box, handled }` (übernehmbar wie charDropped; alle in EVENTS).

### 1.4 Ausräumen (Kind)
- Spielkiste antippen (toybox aus 00-grundhaus und jedes Objekt mit Tag `spielkiste`): Deckel auf wie bisher und,
  wenn etwas drin ist, die Bildtafel (PS.UI.panel, id 'kern:kiste') mit je einer Kachel pro Eintrag (Bild des
  Dings über A.icon/Sprite des Typs, bei n > 1 ein kleines Zahlenbild als badge). Neueste zuerst. Wischen blättert.
- Die Kiste gewinnt: Ein Tipp in ihr Rechteck (samt Häufchen, toybox.hit) gilt der Kiste, auch wenn ein kleines Ding
  davor oder darauf liegt (60-ui.js boxWins; Ziehen fasst weiter das Ding). Kachel-Tipps zählen erst 0,4 s, nachdem
  ein Fingertipp die Bildtafel geöffnet hat (Doppeltipp auf die Kiste holt nichts heraus; gilt für alle Tafeln).
- Kachel antippen: das Ding hüpft aus der Kiste neben die Kiste (addObject am Ort der Kiste, freie Stelle in der
  Nähe, Funkeln, „pop“). n sinkt um 1. Wanddinge (type.wall) suchen eine freie Wandstelle im selben Zimmer, dann in
  den anderen Zimmern derselben Ebene, dann auf den anderen Ebenen des Ortes; gibt es keine, wackelt die Kachel.
- Leere Kiste: nur Deckel auf und Spielzeug-Funkeln wie bisher.
- Die Kiste zeigt, wenn etwas drin ist, ein Häufchen, das oben herausschaut (Overlay/Sprite-Zustand, HD-Stil).

### 1.5 API (Kern)
`PS.Kiste = { rein(S, o, von) → bool, raus(S, index, ziel?) → o|null, inhalt(S) → Einträge (Kopie, nur zeigbare),
anzahl(S), istKram(S, o), aufraeumen(S, von) → Anzahl, platz(S, loc, n) → frei gemacht }`.
Neue Kerndatei `src/core/52-kiste.js` (nach 51-spiele.js). 50-save.js serialisiert und prüft S.kiste.

## 2 Postkarten ins Album (Spur P: post, album)
- post meldet sich am Filter `aufraeumen` und gibt für `post:karte` `false` zurück (kein Kistenkram).
- post selbst, morgens (`dayStart`): lose Karten (nicht gehalten, nicht am Kühlschrank) kommen ins Album, außer
  den 2 neuesten im Zuhause (die Garten-Regel „höchstens 3“ bleibt). Unterwegs liegen gelassene Karten kommen alle
  ins Album.
- Album: `S.ext.post.sammlung = { <motiv>: Anzahl }` (13 Motive, Anzahl ≤ 999, also begrenzt). Ist das Pack album
  an, zeigt es eine Seite „Postkarten“ mit allen gesammelten Motiven (Bild der Karte, Zahlenbild bei > 1); Antippen
  einer Karte im Album: Karte hüpft heraus (nimmt eins aus der Sammlung). Ohne album: Sammlung trotzdem führen,
  die Karten sind „weggeräumt“. Vorhandene Album-Sticker je Motiv bleiben.
- Wenn der Ort zu sehen ist: Karte fliegt funkelnd nach oben weg (kein Schreck, kein Ton lauter als 'pop').

## 3 Luftballons fliegen davon (Spur P: eiswagen)
- eiswagen gibt am Filter `aufraeumen` für seine Ballon-Objekte `false` zurück.
- Ein abgestellter Ballon merkt sich seinen Tag (persist, z. B. state.tag). Ab dem nächsten Spieltag zur
  Tageszeit (8–18 Uhr), wenn er wirklich im Bild ist (Ort angezeigt **und** ganzer Ballon im Kameraausschnitt
  PS.view): Der Ballon löst sich, Figuren in der Nähe schauen hoch und winken (Gefühl neutral oder freudig, nie
  traurig). Draußen steigt er langsam (ca. 6 s, wippend) aus dem Bild. Drinnen steigt er nur bis unter die
  Zimmerdecke (ca. 3 s, sanft bremsend), schwebt kurz und löst sich dort in Funkeln auf (nie durch Decke oder Dach).
  Ist er nie im Bild, fliegt er am übernächsten Morgen still davon.
- 1–3 Spieltage später kommt eine Postkarte mit dem Ballon-Motiv (weich über `PS.Packs.api('post').karteSchicken(S,
  'ballon')`, falls post an ist). Höchstens eine solche Karte je Tag.
- Ballons in der Hand bleiben, bis die Figur sie abstellt.

## 4 Kleinigkeiten (Spur P)
- besuch: Schlafsäcke (`besuch:schlafsack`) gehen weg, wenn kein Übernachtungsgast mehr da ist (spätestens am
  nächsten Morgen); Sträuße und Spielsachen des Besuchs sind Kram (Kiste) wie alles andere.
- basteln: `basteln:bildrahmen` bekommt `kiste: true`; im Zuhause hängen höchstens 6 Rahmen. Ein 7. neuer Rahmen
  legt den ältesten in die Kiste (PS.Kiste.rein, von 'platz'); das Kind kann ihn wieder herausnehmen und aufhängen.
- einrichten (Katalog): Liefert addObject trotz Platzmachen `null`, wackelt das Bild im Katalog, „nein“-Ton,
  keine Münzen weg. Nie still scheitern.

## 5 Nebenbei (Spur K, aus dem Dauertest)
- 30-audio.js `unlock()`: höchstens ein stummes Entsperr-Sample gleichzeitig (heute 1 AudioBufferSourceNode je Tipp,
  solange der Kontext nicht läuft).
- 44-sprites.js: die Umfärbe-Schlüssel (`defs`) begrenzen (LRU wie die Bilder, z. B. 400).

## 6 Besitz
| Spur | Dateien |
|---|---|
| K Kern | src/core/52-kiste.js (neu), 00-basis.js (LIMITS.kiste), 01-ereignisse.js (Filter, Ereignisse), 24-welt.js (Platz machen), 50-save.js, 61-eltern.js (Eintrag), 30-audio.js, 44-sprites.js, src/packs/00-grundhaus/* (Kiste antippen/empfangen/Häufchen), tools/build.py (nur falls die Kernliste die Datei braucht), test/core/kiste*.test.js |
| P Packs | src/packs/57-post.js, 53-album.js, 68-eiswagen.js, 52-besuch.js, 14-basteln.js, src/packs/50-einrichten/*, ihre art-Blätter, test/packs/{post,album,eiswagen,besuch,basteln,einrichten}*.test.js |

P nutzt PS.Kiste weich (`PS.Kiste && PS.Kiste.rein(...)`) und den Filter, damit P vor K bauen kann.

## 7 Abnahme
- Alle Tests grün (Tempo-Test „9“ darf unter Last schwanken). Kernbudget 760 KB, Pack 90 KB.
- Dauertest `npm run dauertest -- --stunden 30 --seed 2 --sitzung 0`: zuhause bleibt unter 110 Objekten (an
  Festtagen bis 120: Deko von feste/party, die die Packs danach abbauen; nie still voll), Kiste ≤ 60 Einträge
  (kisteE; bis 100 nur, wenn alles gekauft ist) mit n ≤ 9, Hin und zurück gleich, Invarianten ok, keine Pack-Fehler.
- Sichtbare QA (stumm, ?stumm): Kind räumt einen Ball in die Kiste und holt ihn wieder heraus; Morgen räumt auf;
  Postkarte im Album und wieder heraus; Ballon fliegt davon; Kaufen bei vollem Haus klappt.

## 8 Nachbesserung nach der QA aufr-1 (19.12.2026)
Sichtbare QA (1280×800 und 844×390, etwa 35 Minuten): schön und für das Kind verständlich. Behoben (hd-5):
- Die Kiste ließ sich nicht antippen, wenn Kram davor lag (Laterne, Ball) oder eine Karte daraufgezogen war: Morgens
  kommt Kram vor oder auf der Kiste zuerst hinein, ein Tipp in ihr Rechteck samt Häufchen gewinnt, Karten auf der
  Kiste fliegen ins Album, anderes Kleines hüpft daneben (§1.3, §1.4).
- Das laufende Eierfest verlor versteckte Eier an die Kiste: feste meldet sich am Filter (§1.2).
- Ein Doppeltipp auf die Kiste holte ein Ding heraus: 0,4 s Ruhe nach dem Öffnen per Finger (§1.4).
- Ballons flogen außerhalb des Bildausschnitts los und drinnen durch Decke und Dach (§3).
- Fundmünzen lagen in der Kiste: Sie kommen jetzt in den Stapel. Die Essen-Regel traf Katalogdinge und die
  Riesen-Ernte (§1.2).
- Ein Bilderrahmen kam nicht heraus, wenn im Zimmer keine Wand frei war (§1.4).
- Elternmenü: Die Antwort war am Telefon nicht zu sehen, der Wortlaut las sich wie eine Gesamtzahl, Karten blieben
  liegen (§1.3 Nr. 4).
- Die volle Kiste löschte still auch Gekauftes und zählte Dinge statt Einträge (§1.1, Entscheidung des Planers).
