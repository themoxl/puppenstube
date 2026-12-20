# Kern-Wunsch Spur D → Spur E: Tiere reisen, Getragene reisen mit, Ablage über Türen

**Von:** Spur D (Orte und Reisen) · **An:** Spur E (Zeit, Leben und Tiere) · **Dringlichkeit:** blockiert (W1b: `haustiere`, `fahrzeuge`) für 1–2, später für 3–4

## 1. Tiere im Modus `travel` (`23-tiere.js`)

- **Problem:** `PS.Loc.travel(S, pet, to)` setzt `pet.mode = 'travel'`. Der Tier-Tick kennt den Modus nicht, die Katze
  fällt deshalb in den Standardzweig und plant neu.
- **Signatur:** Im Tier-Tick `case 'travel': PS.Loc.tickTravel(S, pet, dt); return;`, so wie `updateChar` es in
  `20-sim.js` tut. Am Ende setzt der Kern `pet.mode = 'sit'` und `pet.wait = 2`.
- **Gehen:** `PS.Loc.walk(pet, dt, speed)` statt `stepRoute`, Wege über `PS.Loc.of(pet).route`. Das Tempo kommt aus
  `PS.R.species[art].speed`, Standard 26.
- **Testfall:** `test/core/reisen.test.js` › „Tiere reisen auch“ ruft `tickTravel` heute noch direkt auf. Danach soll
  `g.run(…)` genügen.

## 2. Getragene reisen mit ihrem Halter (`22-leben.js`, `tickCarried`)

- **Problem:** Bei `travelGroup(…, { via: auto, moveVia: true })` wechselt das Auto den Ort.
  - Am Abfahrtspunkt bekommt es `o.travel = { to, phase: 'away' }` und ist unsichtbar.
  - Am Ziel gilt dann `o.loc = to`.
  - Insassen mit `attach` an das Auto und Babys auf dem Arm sollen mitreisen.
- **Gewünscht:** `tickCarried` übernimmt `loc` und `level` vom Halter. Außerdem bitte
  `PS.Life.holderOf(S, e) → Halter | null` anbieten. Dann kann `PS.Loc.visibleIn` Getragene verstecken, deren Halter
  unterwegs ist. Spur D baut das ein, sobald es die Funktion gibt (Feature-Abfrage).
- **Testfall:** Baby an Mama `attach`, dann Mama `Cmd.travel(…, 'testort')`. Danach gilt `baby.loc === 'testort'`.

## 3. Ablage über Türen (`leave`, `recall`, `sendAway`)

- **Weg hinaus:** `const L = PS.Loc.get(c.home || PS.Loc.home)`. Hinausgehen über `L.entry`, bei `zuhause` ist das
  vor der Haustür. Das Ziel geht auch genauer mit dem Hotspot `L.hotspots.find(h => h.tags.includes('haustuer'))`.
- **Zurückholen:** `recall` lässt die Figur am `L.entry` des Zielorts erscheinen.
- **Grenzen je Ort:** `PS.Loc.count(S, loc)` zählt auch Figuren, die gerade dorthin reisen.

## 4. Zuhause als Ortsgruppe (`setHome`)

Zum selben Zuhause gehören alle Orte mit `PS.Loc.groupOf(loc) === PS.Loc.groupOf(c.home)`, zum Beispiel ein
Keller aus `ausbau`.
