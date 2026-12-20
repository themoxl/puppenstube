// Puppenstube – Abstimmung (Integrator, lädt als letztes Pack). Gehört dem Integrator (Entscheidung 13).
// Tut: stellt Zahlen anderer Packs (PS.Packs.tune) und Gewichte autonomer Aktionen (PS.Tuning.actions) so ein,
//      dass alle Packs zusammen ein ruhiges Spiel ergeben. Die Pack-Dateien bleiben dabei unangetastet.
// Wann: beim Ereignis 'activated' (nach dem Aktivieren aller Packs, vor dem ersten Zustand). Nur Packs, die
//      geladen sind, werden abgestimmt; fehlt eins (Elternmenü, Tests mit wenigen Packs), passiert nichts.
// Startwerte: vorpruefung.md „Abstimmung“, gemessen mit allen Packs der Wellen 1–3 (60 min, Seeds 1–3):
//      Laufen 25–29 %, Leerlauf 23 %, keine Aktion über 21 %, nachts 0–1 % der Familie unterwegs.
//      Münzen vorher ≈ 15 je Spieltag (Ziel ≈ 7: ein Ding für 4–6 Münzen etwa alle 10 Minuten, erster Anbau
//      nach etwa einer Stunde), Ausflüge in Baumhaus und Anbau 3–5 je Spieltag.
// Teil 2 (alle 54 Packs, 60 min, Seeds 1–3, gemessen 18.12.2026): Laufen 26–27 %, Leerlauf 23–24 %, keine Aktion
//      über 30 %; tagsüber 12–20 % der Familie außer Haus (meist Kita), nachts 0–2,5 % noch auf dem Heimweg;
//      Münzen 8–10 je Spieltag (vorher 13–15), sanfte Ausgaben 1–5 % der Einnahmen (vorher bis 26 % durch den
//      Eiswagen); Eiswagen 0,8–1,2 Besuche und Gäste 0,7–1,2 je Spieltag; Rad Mama → Kind 12 Einträge.
// Kein Inhalt für das Kind, keine Typen, kein Zustand.
(function (PS) {
  'use strict';

  // Aktionsgewichte (Standard 1): autonome Wege aus dem Haupthaus etwas seltener, damit tagsüber Figuren im
  // Haus bleiben, solange das Kind dort zuschaut (Ziel: mindestens 2 im Haus).
  const AKTIONEN = {
    'spielplatz:hingehen': 0.7,
    'strand:hingehen': 0.7,
    'bauernhof:ausflug': 0.7,
    'grosseltern:hinfahren': 0.7,
    'grosseltern:besuchen': 0.7,
    'nachbarn:besuchen': 0.7,
    'stadt:einkaufen': 0.7,
    'ausbau:hinauf': 0.6,
    'baumhaus:hinaufklettern': 0.6,
    // Teil 2 (Wellen 4 und 5): die neuen Ausflugsziele seltener als die alten, der Kern-Takt (kern.ausflugAbstand)
    // lässt ohnehin nur einen autonomen Ausflug je Familie gleichzeitig zu.
    'ausflug:hingehen': 0.5,
    'wald:ausflug': 0.5,
    'zoo:ausflug': 0.5,
    'buecherei:hingehen': 0.5,
    'schwimmbad:ausflug': 0.5,
    'baustelle:hingehen': 0.5,
    'schloss:ausflug': 0.5,
    'jahrmarkt:hingehen': 0.5,
    'bahnhof:hinfahren': 0.5,
    'bahnhof:mitfahren': 0.3,                          // Score 34, Abklingzeit 300 s: sonst fährt dauernd jemand mit
  };

  // Pack-Zahlen (nur vorhandene Zahlen in def.tune)
  const PACKS = {
    freunde: { kommenWochenende: 18 },                 // Besuch: höchstens etwa 2 Besuchsereignisse je Spieltag
    // eine Wunschblase zur Zeit; Wünsche waren mit 1–3 Münzen über die Hälfte der Einnahmen (Teil 2: 1 Münze)
    charakter: { wunschPauseMin: 240, wunschPauseMax: 420, wunschMuenzen: 1, maxWuensche: 1 },
    berufe: { lohn: 2 },                               // Münzen: Lohn 3 → 2 (+1 je Stern bleibt)
    ausbau: { preis1: 30, preis2: 45 },                // erster Anbau nach etwa einer Stunde Spielen
    // Teil 2
    kern: { ausflugAbstand: 90 },                      // K13: Abstand zwischen zwei autonomen Ausflügen (Spielsekunden)
    eiswagen: { zweiterBesuch: 0.1, eisPreis: 0, ballonPreis: 0 },   // zählt zum Besuch (höchstens etwa 2 je Tag);
    // Eis und Ballon für alle waren über ein Viertel der Einnahmen (Ziel ≤ 25 %), deshalb gratis
    post: { paketManchmal: 0.2 },                      // Päckchen nur ab und zu, Katalog-Neuheiten bringt besuch
    bahnhof: { fahrt: 8 },                             // Zugfahrt 8 s; der Zurück-Pfeil beendet sie jederzeit
  };

  function anwenden() {
    for (const id of Object.keys(AKTIONEN)) if (PS.R.actions[id]) PS.Tuning.actions[id] = AKTIONEN[id];
    for (const id of Object.keys(PACKS)) {
      const d = PS.Packs.def(id);
      if (!d || !PS.Packs.has(id) || !d.tune) continue;
      const werte = {};
      for (const k of Object.keys(PACKS[id])) if (typeof d.tune[k] === 'number') werte[k] = PACKS[id][k];
      PS.Packs.tune(id, werte);
    }
  }

  PS.Packs.register({
    id: 'abstimmung', version: 1, coreApi: 2, title: 'Abstimmung',
    optional: Object.keys(PACKS).filter((id) => id !== 'kern').concat(['spielplatz', 'strand', 'bauernhof', 'grosseltern',
      'nachbarn', 'stadt', 'baumhaus', 'ausflug', 'wald', 'zoo', 'buecherei', 'schwimmbad', 'baustelle', 'schloss', 'jahrmarkt']),
    on: {
      activated() { anwenden(); },
    },
    api: { AKTIONEN, PACKS },
  });
})(globalThis.PS = globalThis.PS || {});
