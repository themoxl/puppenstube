# Kern-Wunsch Spur E: Katzenkörbchen ins Pack katze

**An:** Integrator (R-Ende), Abstimmung mit Spur A (A1).
**Dringlichkeit:** später (R-Ende).

## Problem

Nach 02 §3 gehört zum Kernpack `01-katze` „Tierart Katze + Körbchen“. Der Typ `catbed` (Maße, Antippen,
Zeichnen) und die Platzierung `katzenkorb` stehen aber in `src/packs/00-grundhaus/10-moebel.js` (Spur A).
Würde Spur E `catbed` im Pack `katze` registrieren, während A1 alle Grundhaus-Typen in die Registry bringt,
gäbe es nach dem Merge einen doppelten Typnamen, und das zweite Pack würde abgelehnt.

Spur E registriert deshalb nur die Tierart; `species.katze.bed = 'catbed'` verweist auf den Typ des Grundhauses.

## Gewünscht (R-Ende)

- `catbed` (Eintrag in `T`, `DRAW.catbed`) und die Platzierung `{ id: 'katzenkorb', type: 'catbed', loc: 'zuhause',
  level: 0, x: 170 }` von `10-moebel.js` nach `01-katze.js` verschieben (`types`, `placements`).
- Typname und id bleiben (Spielstände).

## Testfall

Zeichen-Hashes unverändert; `PS.Packs.owner('types', 'catbed') === 'katze'`; Katze auf das Körbchen fallen
lassen → schläft (`test/core/tiere.test.js`).
