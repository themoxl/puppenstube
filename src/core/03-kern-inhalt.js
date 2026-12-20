// Puppenstube – internes Pack 'kern': Grundbedürfnisse, Lebensphasen, Grundposen, Kleider und Tipp-Bibliothek
// (02 §4.5, §4.6, §4.8, §4.10). Spur A.
// Stand A2: Lebensphasen und Grundposen gelten. Figuren tragen c.stage (statt c.kind aus v0.1); ihre Maße kommen
// aus PS.R.stages über PS.Life.metrics(c). Die Figuren-Pipeline (41-figuren.js) liest die Posen aus PS.R.poses.
// Gesichter und Frisuren des Kerns registriert 41-figuren.js (PS.Packs.addTo('kern', …)), weil sie dort gezeichnet
// werden, die Grundaktionen (kern:objekt, kern:schlafen …) 21-autonomie.js, weil sie Sim-Bausteine brauchen.
// Stand A3: 20-sim.js liest die Bedürfnisse aus PS.R.needs (Verfall, decayMod, low/min, Gewicht, Reihenfolge).
// Die Tipp-Bibliothek gilt seit A1: PS.Sim.Cmd.tapObj schlägt type.tap in PS.R.taps nach.
// Stand A4: Lebensphasen tragen carriable/canCarry/softFall (Tragen, sanftes Fallen); Grundposen hug und item.
// Die Grundaktionen kern:umarmen und kern:handding registriert 21-autonomie.js, die Mechanik steht in 25-dinge.js.
// Kernpacks dürfen Namen ohne '<packId>:' registrieren.
(function (PS) {
  'use strict';

  // Bedürfnisse (02 §4.6): decay = Verfall pro Spielsekunde, low = darunter Gedankenblase und needLow, nie unter
  // min, weight = Gewicht in Stimmung und Autonomie, order = Reihenfolge in der Anzeige, icon = Symbolname (oder
  // { rows, pal }), stages = nur diese Lebensphasen (fehlt: alle), decayMod(S, c, dl) = Faktor auf den Verfall,
  // start = [von, bis] für neue Figuren (ganze Zahlen, Standard [70, 95]).
  // Müde wird man nachts schneller (Tageslicht < 0,35: ×1,8), wie in v0.1. Im Schlaf sinken Hunger, Spaß und
  // Sauberkeit nur halb so schnell (A3): Wer abends satt ins Bett geht, wacht nicht hungrig auf.
  const asleep = (S, c) => (PS.Sim.isSleeping(c) ? 0.5 : 1);
  const needs = {
    hunger: { icon: 'hunger', decay: 0.30, low: 35, min: 5, weight: 1, order: 10, start: [70, 95], decayMod: asleep },
    energy: { icon: 'energy', decay: 0.16, low: 35, min: 5, weight: 1, order: 20, start: [75, 95],
      decayMod(S, c, dl) { return dl < 0.35 ? 1.8 : 1; } },
    fun: { icon: 'fun', decay: 0.36, low: 35, min: 5, weight: 1, order: 30, start: [60, 90], decayMod: asleep },
    hygiene: { icon: 'hygiene', decay: 0.20, low: 35, min: 5, weight: 1, order: 40, start: [70, 95], decayMod: asleep },
  };

  // Kern-Einstellungen im Elternmenü (02 §4.16; einzige Stelle, seit Kernpflege ohne Dublette in 61-eltern.js,
  // Kern-Wunsch der Spur C). Lesen: PS.Settings.get('kern', key).
  const settings = {
    regie: { label: 'Regiemodus (Uhr bleibt stehen, Familie wartet auf Befehle)', type: 'toggle', default: false },
    einstieg: { label: 'Erste Schritte beim Spielen anzeigen (einmalig)', type: 'toggle', default: true },
    jahreszeiten: { label: 'Jahreszeiten', type: 'choice', choices: [['8tage', 'alle 8 Spieltage'], ['draussen', 'wie draußen']], default: '8tage' },
    ausfluege: { label: 'Figuren machen allein Ausflüge', type: 'toggle', default: true },
    sparmodus: { label: 'Sparmodus (weniger Funkeln und Wolken, für ältere Tablets)', type: 'toggle', default: false },
    // plan/09: Standard ist der Knopf Landkarte unten links; an = zusätzlich die alte Ortsleiste (mit kleinen Köpfen)
    ortsleiste: { label: 'Ortsleiste links zeigen', type: 'toggle', default: false },
    // hd-11 (Wunsch der Eltern): unten die Köpfe aller, die da sind (Familie, Besuch, Großeltern, Freunde) mit Tun und Ort;
    // antippen = auswählen, dann ein Ding antippen = hingehen und benutzen (auch von einem anderen Ort aus)
    personenleiste: { label: 'Personenleiste unten (Köpfe aller, die da sind: antippen, dann ein Ding antippen)', type: 'toggle', default: true },
    // hd-10 (plan/13, Kinderregel 03 §5: das Kind muss nie lesen): Wörter in Landkarte und Reise-Tafeln (HIERHIN …, Ortsnamen,
    // „Mama → Zoo“) nur für Erwachsene; aus = nur Bilder und Köpfe (62-ui-zeichnen.js reiseText, bildZeile)
    beschriftung: { label: 'Beschriftungen für Erwachsene (Ortsnamen und Wörter in Landkarte und Reise-Hinweisen)', type: 'toggle', default: false },
    // Möbel-Schloss (Wunsch der Eltern, plan/10 „einfacher Möbel-Schutz“): derselbe Zustand wie der Schloss-Knopf unten
    // links, je Spiel im Spielstand (S.ext.kern.moebelFrei); 61-eltern.js liest und setzt ihn über PS.UI.schloss
    moebelSchloss: { label: 'Möbel-Schloss zu (Möbel stehen fest; Spielzeug, Figuren und Tiere bleiben beweglich)', type: 'toggle', default: true },
  };

  // Lebensphasen (02 §4.10, 03 §2.1): Maße in Pixeln (h Höhe = Trefferfläche, Blase, Auswahlherz, Tragehöhe;
  // hw×hh Kopf, bw×bh Rumpf, lh Beine), speed px/s, walk/stairs/autonomy, voice = Faktor auf die Grundstimme.
  // pantsH: so viele Zeilen Hose unten am Rumpf beim Outfit-Stil 'shirt' (Kinder stecken ganz im Hemd).
  // legacy: Wert des alten Felds c.kind (v0.1); nur für Übergänge, z. B. alte Spielstände.
  const stage = (h, hw, hh, bw, bh, lh, speed, walk, voice, pantsH, legacy) =>
    ({ h, hw, hh, bw, bh, lh, speed, walk, stairs: walk, autonomy: walk, voice, pantsH, legacy: legacy || null });
  const stages = {
    baby: stage(10, 8, 7, 6, 3, 2, 0, false, 1.6, 0),
    kleinkind: stage(14, 8, 7, 6, 4, 3, 22, true, 1.45, 0),
    kind: stage(18, 9, 8, 7, 5, 4, 34, true, 1, 0, 'kid'),
    teen: stage(22, 9, 8, 8, 7, 5, 32, true, 1.1, 3),
    erwachsen: stage(24, 10, 9, 8, 8, 6, 30, true, 1, 3, 'adult'),
    senior: stage(23, 10, 9, 8, 8, 5, 24, true, 0.95, 3),
  };
  // Tragen (02 §4.20, A4): carriable = wird auf eine Figur fallen gelassen getragen (Baby, Kleinkind), canCarry =
  // kann tragen (ab teen). softFall: sinkt losgelassen sanft mit höchstens 60 px/s und landet auf Funkeln (03 §2.1).
  stages.baby.carriable = stages.kleinkind.carriable = true;
  stages.teen.canCarry = stages.erwachsen.canCarry = stages.senior.canCarry = true;
  stages.baby.softFall = true;

  // Kleider (03 §2.5): { shirt, pants, style }; style: shirt, overall, dress, stripes, pyjama.
  // look.outfit ist ein Index in diese Liste. Packs hängen nur hinten an (PS.R.looks.outfits), nie umsortieren.
  // alltag: false = nicht im Kleiderschrank (Wetter-, Arbeits-, Verkleidungs-Kleider ziehen Packs selbst an).
  const OUTFITS = [
    { shirt: '#e5534b', pants: '#4a6fa5', style: 'shirt' },
    { shirt: '#6cc46a', pants: '#8a5a3c', style: 'shirt' },
    { shirt: '#f7d354', pants: '#5b9bd5', style: 'overall' },
    { shirt: '#a27ad8', pants: '#a27ad8', style: 'dress' },
    { shirt: '#f49ac1', pants: '#f49ac1', style: 'dress' },
    { shirt: '#4fc0b5', pants: '#3b4a6b', style: 'shirt' },
    { shirt: '#fffaf2', pants: '#e5534b', style: 'stripes' },
    { shirt: '#f29b4a', pants: '#6b4a3a', style: 'shirt' },
    { shirt: '#5b9bd5', pants: '#f7d354', style: 'stripes' },
    { shirt: '#ffd6e0', pants: '#ffd6e0', style: 'pyjama' },
  ];
  PS.OUTFITS = OUTFITS;   // alter Name; nach dem Aktivieren gilt PS.Sim.outfits() (mit den Kleidern der Packs)

  // Grundposen (02 §4.5, §5.3): Modi des Kerns. Felder siehe Kopf von 41-figuren.js.
  // arms(t, c) → [links, rechts] (0 unten, 1 hoch, 2 vor dem Bauch, 3 zur Seite), legs(t, c) → [links, rechts]
  // (Versatz der Beinlänge), bob(t, c) → Wippen in px; face als Funktion geht vor Reden und Freuen. t = c.anim.
  // Seit A4: hug (Umarmen: der Arm zur anderen Figur geht zur Seite, c.dir schaut hin), item (Hand-Ding benutzen:
  // der rechte Arm führt das Ding zum Mund), carried sitzt (Beine kurz, wie auf dem Arm).
  const UP = [1, 1], DOWN = [0, 0];
  const HUG_ARMS = [[3, 0], [0, 3]];          // Blick nach links: linker Arm zur Seite; nach rechts: rechter
  const ITEM_ARMS = [[0, 0], [0, 1]];
  const step = (t) => Math.floor(t * 8) % 4;
  const walkLegs = [[0, 0], [-1, 0], [0, 0], [0, -1]];      // je Schrittphase
  // Unterwegs (Modus travel, Spur D): solange die Figur zur Tür oder zum Portal geht, laufen die Beine
  const walking = (c) => !!(c.travel && c.travel.phase === 'walk');
  const poses = {
    idle: {},
    walk: { legs: (t) => walkLegs[step(t)], bob: (t) => (step(t) % 2 ? -1 : 0) },
    // am Finger: Arme hoch, Beine strampeln, staunt; etwas größere Trefferfläche
    held: {
      arms: () => UP,
      legs(t) { const a = Math.round(Math.sin(t * 14)); return [a, -a]; },
      face: () => 'wow',
      box: (c, m) => ({ x0: c.x - 9, x1: c.x + 9, y0: c.y - m.h - 6, y1: c.y + 3 }),
    },
    fall: { arms: () => UP, face: () => 'wow' },
    chat: {},
    // Katze streicheln: Hände unten an der Katze, leicht gebückt; Winken und Freuen ändern daran nichts
    pet: { arms: () => DOWN, bob: () => 1, emote: false },
    busy: {},
    carried: { sitting: true },
    travel: { legs: (t, c) => (walking(c) ? walkLegs[step(t)] : null), bob: (t, c) => (walking(c) && step(t) % 2 ? -1 : 0) },
    // Umarmen (kern:umarmen): beide schauen sich an, der innere Arm liegt auf der anderen Figur
    hug: { arms: (t, c) => HUG_ARMS[c.dir > 0 ? 1 : 0], face: 'happy', emote: false },
    // Hand-Ding benutzen (kern:handding, Standardpose von items[n].use): Ding im Takt zum Mund
    item: { arms: (t) => ITEM_ARMS[Math.floor(t * 2.5) % 2] },
  };

  // Tipp-Bibliothek des Kerns (02 §4.8, 03 §5.1): Reaktion beim Antippen eines Dings ohne ausgewählte Figur.
  // Signatur (S, o, r); r = Rechteck { x, y, w, h } des Objekts plus Mitte cx. Ein Typ nennt einen Namen
  // (tap: 'open') oder bringt eine eigene Funktion mit. Das Grundhaus ergänzt die übrigen heutigen Arten
  // (paint, rock, lights, …), andere Packs eigene unter '<packId>:<name>'. Laufen zur Spielzeit, nie beim Laden.
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const taps = {
    /** wackeln (Standard für alles ohne eigene Reaktion) */
    wiggle(S, o) { o.state.wiggle = 1; sfx('tap'); },
    /** Tür auf; schließt sich nach 1,6 s von selbst */
    open(S, o) { o.state.open = 1.6; sfx('door'); },
    /** an/aus */
    toggle(S, o) { o.state.on = !o.state.on; sfx('lamp'); },
    /** Licht an/aus (mit type.light: 'room' wird das Zimmer hell) */
    light(S, o) { o.state.on = !o.state.on; sfx('lamp'); },
    /** funkeln */
    sparkle(S, o, r) { sfx('sparkle'); PS.Sim.puff(S, PS.Loc.locId(o), 'sparkle', r.cx, r.y + 4, 5, { spread: 5 }); },
  };

  PS.Packs.register({
    id: 'kern', version: 1, coreApi: 1, title: 'Kern', needs, stages, poses, taps,
    looks: { outfits: OUTFITS, accessory: {} },
    ui: { settings },
    // Möbel-Schloss (Wunsch der Eltern, Knopf unten links, 60-ui.js): je Spiel S.ext.kern = { moebelFrei: true }, solange
    // Möbel verschiebbar sind. Fehlt es (neue Spiele, alte Stände), stehen sie fest.
    save: { sanitize(d) {
      const out = {};
      if (d && d.moebelFrei === true) out.moebelFrei = true;
      if (d && (d.lebensmodus === 'puppenstube' || d.lebensmodus === 'lebensgeschichte')) out.lebensmodus = d.lebensmodus;
      if (d && d.lebensgeschichteInit === true) out.lebensgeschichteInit = true;
      return Object.keys(out).length ? out : undefined;
    } },
    // Kernpflege (Entscheidung 15): Abstand zwischen zwei autonomen Ausflügen (Spielsekunden), 99-abstimmung stimmt ab
    tune: { ausflugAbstand: 90 },
  });
})(globalThis.PS = globalThis.PS || {});
