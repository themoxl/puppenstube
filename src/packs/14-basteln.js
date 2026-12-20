// Pack „Malen & Basteln“ (basteln, 01 §3 Block 31, Welle 3): mit dem Finger ein echtes Bild malen, es
// aufhängen oder verkaufen. Dazu Knete, Perlen und Pappkarton.
//
// Tut:
// - Malmodus (UI-Modus 'basteln:malen', blocksWorld): öffnet sich beim Antippen einer Staffelei (Tag
//   'staffelei', das Grundhaus-Möbel 'easel') oder eines leeren Bilderrahmens. Malfläche 32×24, 8 Farbtöpfe
//   (jeder Tupfer klingt in seinem eigenen Ton, C-Dur-Pentatonik), Radier-Wolke, Häkchen-Bild zum Fertigmelden.
//   Fertig → das Bild kommt in einen Rahmen an der Wand (Ziel-Rahmen oder neuer Rahmen in der Bildmitte).
//   Der Zurück-Pfeil des Kerns behält das halbe Bild als Entwurf (nichts geht verloren).
// - Bilderrahmen (Wand 30): zeigt sein Bild (2:1 verkleinert), Antippen lässt es funkeln. Ein leerer Rahmen
//   nimmt ein wartendes Bild auf oder öffnet den Malmodus. Figur mit Bild in der Hand auf einen leeren Rahmen
//   fallen lassen → das Bild hängt drin (receive).
// - Figuren malen von selbst an der Staffelei (objectUseEnd): danach halten sie ihr Bild in der Hand
//   (Hand-Ding 'basteln:bild', wert 3, ab 3 Sternen „malen“ +2 über den Filter itemValue und schönere Bilder
//   mit Goldrahmen). Sie hängen es selbst auf (Aktion basteln:aufhaengen) oder verkaufen es am Verkaufsstand
//   (Pack geld, über c.item). Bilder anschauen macht Spaß und inspiriert (basteln:anschauen).
// - Knetetisch: jedes Tippen formt eine neue Figur (8 Formen, 8 Farben); Figuren kneten (Spaß, Übung basteln).
// - Perlenkasten: Perlen klicken und hüpfen; Figuren fädeln eine Kette, die sie dann tragen (charLayer;
//   erneutes Fädeln wechselt das Muster, nach dem vierten legen sie sie wieder ab).
// - Pappkarton: Antippen verwandelt ihn in Rakete, Burg oder Auto (ab 3 Sternen „basteln“ in der Familie
//   auch Schiff und Flugzeug); Kinder setzen sich hinein.
// - Rad-Eintrag „zusammen kneten“ (miteinander, ring) und ein Elternschalter „Figuren malen eigene Bilder“.
//
// Daten: S.ext.basteln = { bilder: [{ id, px } | { id, m, f, q, von? }], naechste, entwurf, offen: [id], gemalt }.
//   px: Kinderbild 32×24 mit 9 Werten (0 Papier, 1–8 Farben), als Lauflänge ('r…') oder gepackt ('p…', 512
//   Zeichen), je höchstens 513 Zeichen. m/f/q: Bild einer Figur (Motiv, Variante, Qualität) – wird beim
//   Zeichnen erzeugt, braucht also kaum Platz. Höchstens 30 Bilder; nur unbenutzte automatisch gemalte Werke
//   dürfen bei Platznot weichen. Originale stehen im Bilderbuch, bei Platznot bleibt der neue Entwurf erhalten.
//   o.state.bild = Bild-Id im Rahmen (0 = leer),
//   o.state.form/farbe am Knetetisch, o.state.form am Pappkarton, c.ext.basteln.kette = Kettenmuster (0 = keine).
//
// Bietet: Ereignisse 'basteln:bildFertig' {S, bild, o?, c?}, 'basteln:geknetet' {S, o, c?},
//   'basteln:verwandelt' {S, o, form}, 'basteln:kette' {S, c, muster}.
//   API (PS.Packs.api('basteln')): bilder(S), bild(S, id), neuesBild(S, spec), oeffnen(S, rahmenId?), malen.*,
//   enc, dec, zellen(bild, out), istStaffelei(o), kette(S, c), FARBEN.
// Nutzt: objectTapped, objectUseEnd, objectAdded, beforeSave; PS.UI.pushMode/popMode, PS.World.addObject/hasTag,
//   PS.Sim.give/take/busy/walkTo/puff/sfx/say/isVisible, PS.Loc, PS.Life.stage, PS.Skills.level (charakter,
//   optional), PS.Feelings.cause (gefuehle, optional: inspiriert, stolz, verspielt), PS.Wallet über catalog.price
//   und items.wert (geld, optional; ohne geld alles gratis), PS.Settings.
// Platz im Zuhause (Belegungsplan): nur der Bilderrahmen hängt fest im Kinderzimmer (Wand x 232, zwischen Fenster
//   und Bild); Knetetisch, Perlenkasten und Pappkarton gibt es über die Kiste. Neue Rahmen suchen eine freie
//   Stelle an der Wand des Zimmers (nicht über Fenster und Bildern); ist keine frei, wartet das Bild in 'offen'.
// Aufräumen (plan/07 §4): basteln:bildrahmen hat kiste: true (Kram für PS.Kiste). Im Zuhause hängen höchstens 6
//   Rahmen; ein neuer 7. legt den ältesten (nicht den festen Startrahmen) über PS.Kiste.rein(S, o, 'platz') in die
//   Spielzeugkiste (weich: ohne PS.Kiste wie bisher). Bilder von Rahmen in S.kiste gelten als benutzt. Am Filter
//   'aufraeumen' liefert basteln für Rahmen morgens und im Elternmenü false (Bilder an der Wand bleiben hängen).
// Offene Kern-Wünsche: keine.
// Stil: Farben aus PS.C bzw. einmal beim Laden gemischt, Umriss über box()/ink, kein Text, keine Ziffern.
// HD (plan/04 §5, H2 Teil 2): Bilder in 14-basteln/art/basteln.* (Generator art-src/basteln.mjs). Jeder Typ hat
//   sprite (Rahmen leer/kind/figur/gold, Knete je Form, Perlen zu/offen.<hop>, Karton je Form, Rakete/Auto .drin)
//   und spriteStates. Code bleibt: das Bild im Rahmen (overlay, volle 32×24 Zellen als Halbpixel, zwischengespeichert
//   über PS.Render.cached; bei sehr unruhigen Bildern die 2:1-Vorschau), Malfläche, Basteltisch, Auswahlfläche.
//   Hand-Ding (item.basteln:bild, sprite), Kette (fig.koerper.<b>.basteln:kette.<m> über A.spr in draw: der
//   Bezugspunkt ist die Körpermitte, nicht der Fußpunkt), Partikel (p.basteln:<art>.<farbe>), Malmodus-Knöpfe
//   (ui.basteln:*) zeichnen Bilder, sobald sie geladen sind; sonst die alten draw-Wege (bleiben bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'basteln';
  const N = (k) => ID + ':' + k;

  // ---------------------------------------------------------------------------
  // Namen
  const T_RAHMEN = N('bildrahmen'), T_KNETE = N('knetetisch'), T_PERLEN = N('perlenkasten'), T_KARTON = N('pappkarton');
  const I_BILD = N('bild');
  const P_KNETEN = N('kneten'), P_FAEDELN = N('faedeln'), P_KARTON = N('imkarton'), P_STAUNEN = N('staunen'), P_HAENGEN = N('aufhaengen');
  const S_DAB = N('craft_dab'), S_SQUISH = N('craft_squish'), S_BEAD = N('craft_bead'), S_FOLD = N('craft_fold');
  const S_DONE = N('craft_done'), S_RUB = N('craft_rub');
  const PT_PERLE = N('perle'), PT_KNETE = N('knete'), PT_KLECKS = N('klecks');
  const A_ANSCHAUEN = N('anschauen'), A_HAENGEN = N('aufhaengen'), A_ZUSAMMEN = N('zusammen');
  const M_MALEN = N('malen'), L_KETTE = N('kette');
  const M_ARCHIV = N('bilderbuch');
  const IC_PINSEL = N('pinsel'), IC_KNETE = N('knete');
  const PL_RAHMEN = N('rahmen');

  // HD-Bilder (Frame-Namen nach plan/04 §2.3, art/basteln.json)
  const FORM_NAMEN = ['schnecke', 'katze', 'pilz', 'schneemann', 'herz', 'raupe', 'hase', 'blume'];
  const KARTON_NAMEN = ['karton', 'rakete', 'burg', 'auto', 'schiff', 'flugzeug'];
  const RAHMEN_ARTEN = ['leer', 'kind', 'figur', 'gold'];
  const SPR_RAHMEN = RAHMEN_ARTEN.map((a) => T_RAHMEN + '.' + a);
  const SPR_KNETE = FORM_NAMEN.map((f) => T_KNETE + '.' + f);
  const SPR_PERLEN_ZU = T_PERLEN + '.zu', SPR_PERLEN_AUF = [T_PERLEN + '.offen.0', T_PERLEN + '.offen.1'];
  const SPR_KARTON = KARTON_NAMEN.map((f) => T_KARTON + '.' + f);
  const SPR_KARTON_DRIN = KARTON_NAMEN.map((f, i) => (i === 1 || i === 3 ? T_KARTON + '.' + f + '.drin' : T_KARTON + '.' + f));
  const SPR_BILD = 'item.' + I_BILD;
  const ui = (n) => 'ui.' + ID + ':' + n;
  const SPR_TOPF = [null], SPR_TOPF_AKTIV = [null];
  for (let v = 1; v <= 8; v++) { SPR_TOPF.push(ui('topf.' + v)); SPR_TOPF_AKTIV.push(ui('topf.' + v + '.aktiv')); }
  const SPR_WOLKE = ui('wolke'), SPR_HAKEN = ui('haken'), SPR_KLEBE = ui('klebe');
  /** Bild da und dekodiert? (sonst zeichnet der alte Code; fehlt es ganz, zählt das nicht als „fehlt“) */
  const hd = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const mod = (v, n) => (((v | 0) % n) + n) % n;

  const GEHER = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind', 'teen'];
  const AB_KIND = ['kind', 'teen', 'erwachsen', 'senior'];

  const BW = 32, BH = 24, CELLS = BW * BH;      // Malfläche
  const TW = 16, TH = 12, MAX_LAEUFE = 100;     // Vorschau im Rahmen (2:1), höchstens so viele Rechtecke
  const MAX_BILDER = 30, MAX_FIGUR = 20, MAX_OFFEN = MAX_BILDER, MAX_BYTES = 19000, MAX_PX = 513;
  const KARTON_FORMEN = 6, KARTON_GRUND = 4;     // Karton, Rakete, Burg, Auto | Schiff, Flugzeug (ab 3 Sternen)
  const RAHMEN_JE_ORT = 8;                      // so viele Rahmen hängen Figuren höchstens selbst auf (Objektgrenze)
  const MAX_RAHMEN_ZUHAUSE = 6;                 // mehr hängen im Zuhause nicht, der älteste geht in die Kiste (plan/07)

  const TUNE = { anschauen: 12, haengen: 35, figurMinSek: 4 };

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt, nie im Bild)
  const mix = U.mix;
  const PAPIER = C.white, PAPIER_D = mix(C.white, C.ink, 0.14);
  // 0 = Papier, 1–8 = Farbtöpfe (kein reines Schwarz: der dunkle Topf ist C.ink)
  const FARBEN = [PAPIER, C.red, C.orange, C.yellow, C.green, C.blue, C.purple, C.pink, C.ink];
  const FARBEN_L = FARBEN.map((f) => mix(f, C.white, 0.45));
  const FARBEN_D = FARBEN.map((f) => mix(f, C.ink, 0.3));
  // Ton je Topf: C-Dur-Pentatonik (C D E G A C' D' E'), Faktor auf den Grundton des Tupfers
  const TON = [1, 1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight, HOLZ_HL = mix(C.woodLight, C.white, 0.4);
  const GOLD = '#e7b84a', GOLD_D = mix(GOLD, C.ink, 0.3), GOLD_L = mix(GOLD, C.white, 0.45);
  const PAPP = '#d9a96a', PAPP_D = mix(PAPP, C.ink, 0.28), PAPP_L = mix(PAPP, C.white, 0.35);
  const PLASTIK = '#cfe9f5', PLASTIK_D = mix(PLASTIK, C.ink, 0.3), PLASTIK_L = mix(PLASTIK, C.white, 0.5);
  const TISCH = mix(C.woodLight, C.white, 0.62), TISCH_D = mix(TISCH, C.ink, 0.08), TISCH_S = mix(TISCH, C.ink, 0.22);
  const KLEBE = '#f3e6b0', AKTIV = '#fff3b0';
  const TOPF_GLAS = mix(C.glass, C.white, 0.5);
  const KTISCH = mix(C.teal, C.white, 0.25), KTISCH_L = mix(C.teal, C.white, 0.55), KTISCH_D = mix(C.teal, C.ink, 0.3);
  const BRETT = mix(C.woodLight, C.white, 0.3);
  const PERLEN = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple];
  const KETTEN = [[C.red, C.yellow, C.blue], [C.pink, C.white, C.pink], [C.green, C.yellow, C.orange], [C.purple, C.teal, C.blue]];
  const KNETE_FARBEN = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple, C.pink, C.teal];
  const KPAL = KNETE_FARBEN.map((f, i) => ({ a: f, b: mix(f, C.white, 0.5), d: mix(f, C.ink, 0.3),
    c: KNETE_FARBEN[(i + 3) % 8], k: C.ink }));
  const SEGEL = C.white, WELLE = C.blue;
  // Partikel-Bilder je Farbe (die Farbe kommt aus p.color; unbekannte Farbe = der alte Standard)
  const SPR_PERLE = PERLEN.map((_, i) => 'p.' + ID + ':perle.' + i);
  const SPR_KNETE_PT = KNETE_FARBEN.map((_, i) => 'p.' + ID + ':knete.' + i);
  const SPR_KLECKS = FARBEN.slice(1).map((_, i) => 'p.' + ID + ':klecks.' + i);
  function ptBild(A, list, i, p) {
    const n = list[i];
    if (!hd(n)) return false;
    return A.spr(n, halb(p.x), halb(p.y));
  }

  // Knetfiguren 7×5 (a Grundton, b hell, d dunkel, c zweite Farbe, k Augen)
  const FORMEN = [
    ['...aa..', '..abda.', '..adaa.', 'k.aaa..', 'ccccccc'],   // Schnecke
    ['a.a....', 'aaa...a', 'kak..a.', 'aaaaaa.', 'a.aa.a.'],   // Katze
    ['.ccccc.', 'cbccbcc', 'ccccccc', '..bbb..', '..bbb..'],   // Pilz
    ['..bbb..', '..kbk..', '.bbabb.', '.bbbbb.', '.bbabb.'],   // Schneemann
    ['.aa.aa.', 'abaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..'],   // Herz
    ['.....aa', '.....ak', 'acacaaa', 'acacac.', '.k.k.k.'],   // Raupe
    ['.a.a...', '.a.a...', 'aaaa...', 'akaaaab', '.aaaaa.'],   // Hase
    ['.c.c.c.', '..cbc..', '.c.a.c.', '...a...', '..aaa..'],   // Blume
  ];
  // Wolke (Radierer): [Versatz, Breite] je Zeile, 14 breit
  const WOLKE = [[4, 5], [2, 9], [1, 12], [0, 14], [0, 14], [1, 12], [3, 8]];
  const ARME_HOCH = [1, 1], ARME_UNTEN = [0, 0], ARME_L = [1, 0], ARME_R = [0, 1];

  // ---------------------------------------------------------------------------
  // Kleine Helfer (Logik)
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const int = (v, lo, hi, d) => { const n = Number(v); return isFinite(n) ? U.clamp(Math.floor(n), lo, hi) : d; };
  const home = () => PS.Loc.home;
  const locOf = (e) => (e && e.loc) || home();
  const rectOf = (o) => PS.Loc.of(o).objRect(o);
  const findObj = (S, id) => PS.Sim.findObj(S, id) || null;
  const findChar = (S, id) => PS.Sim.findChar(S, id) || null;
  function puff(S, loc, kind, x, y, n, opts) { if (PS.Sim.isVisible(S, loc)) PS.Sim.puff(S, loc, kind, x, y, n, opts); }
  function funkeln(S, o, n) {
    const r = rectOf(o);
    puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y + 2, n, { spread: Math.max(4, r.w / 2), vy: -14, life: 1 });
  }
  /** Staffelei? (Tag 'staffelei', z. B. das Grundhaus-Möbel) */
  const istStaffelei = (o) => !!o && PS.World.hasTag(o, 'staffelei');

  // ---------------------------------------------------------------------------
  // Bildspeicher: kodieren (Lauflänge oder gepackt, je höchstens 513 Zeichen)
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const ABC_IDX = {};
  for (let i = 0; i < ABC.length; i++) ABC_IDX[ABC[i]] = i;

  /** Zellen (Uint8Array 768, Werte 0..8) → Text */
  function enc(cells) {
    let rle = 'r', i = 0;
    while (i < CELLS && rle.length <= MAX_PX) {
      const v = cells[i];
      let n = 1;
      while (i + n < CELLS && cells[i + n] === v && n < 64) n++;
      rle += ABC[v] + ABC[n - 1];
      i += n;
    }
    if (i >= CELLS && rle.length <= MAX_PX) return rle;
    let p = 'p';
    for (let j = 0; j < CELLS; j += 3) {
      const w = (cells[j] << 8) | (cells[j + 1] << 4) | cells[j + 2];
      p += ABC[w >> 6] + ABC[w & 63];
    }
    return p;
  }

  /** Text → Zellen; false bei Unsinn (dann ist out leer) */
  function dec(s, out) {
    out.fill(0);
    if (typeof s !== 'string' || s.length < 3 || s.length > MAX_PX) return false;
    if (s[0] === 'r') {
      let i = 0;
      for (let k = 1; k + 1 < s.length; k += 2) {
        const v = ABC_IDX[s[k]], n = ABC_IDX[s[k + 1]];
        if (v == null || n == null || v > 8 || i + n + 1 > CELLS) { out.fill(0); return false; }
        for (let j = 0; j <= n; j++) out[i++] = v;
      }
      if (i !== CELLS || s.length % 2 !== 1) { out.fill(0); return false; }
      return true;
    }
    if (s[0] === 'p' && s.length === 513) {
      for (let j = 0, k = 1; j < CELLS; j += 3, k += 2) {
        const a = ABC_IDX[s[k]], b = ABC_IDX[s[k + 1]];
        if (a == null || b == null) { out.fill(0); return false; }
        const w = (a << 6) | b, v0 = w >> 8, v1 = (w >> 4) & 15, v2 = w & 15;
        if (v0 > 8 || v1 > 8 || v2 > 8) { out.fill(0); return false; }
        out[j] = v0; out[j + 1] = v1; out[j + 2] = v2;
      }
      return true;
    }
    return false;
  }

  function hatInhalt(cells) {
    for (let i = 0; i < CELLS; i++) if (cells[i]) return true;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Bilder der Figuren: Motiv m (0..7), Variante f (0..7), Qualität q (0..2) → Zellen (ohne Zufall)
  function fl(o, x, y, w, h, v) {
    for (let j = y; j < y + h; j++) {
      if (j < 0 || j >= BH) continue;
      for (let i = x; i < x + w; i++) if (i >= 0 && i < BW) o[j * BW + i] = v;
    }
  }
  function pt(o, x, y, v) { if (x >= 0 && x < BW && y >= 0 && y < BH) o[y * BW + x] = v; }
  function disc(o, cx, cy, r, v) {
    for (let j = cy - r; j <= cy + r; j++) {
      for (let i = cx - r; i <= cx + r; i++) {
        const dx = i - cx, dy = j - cy;
        if (dx * dx + dy * dy <= r * r + r) pt(o, i, j, v);
      }
    }
  }
  function ring(o, cx, cy, r0, r1, v) {
    for (let j = cy - r1; j <= cy; j++) {
      for (let i = cx - r1; i <= cx + r1; i++) {
        const dx = i - cx, dy = j - cy, d2 = dx * dx + dy * dy;
        if (d2 >= r0 * r0 && d2 < r1 * r1) pt(o, i, j, v);
      }
    }
  }
  function sonne(o, x, y, mitStrahlen) {
    disc(o, x, y, 2, 3);
    if (mitStrahlen) { pt(o, x + 4, y, 3); pt(o, x, y + 4, 3); pt(o, x + 3, y + 3, 3); pt(o, x - 3, y + 3, 3); pt(o, x + 3, y - 3, 3); }
  }
  function vogel(o, x, y) { pt(o, x, y, 8); pt(o, x + 1, y + 1, 8); pt(o, x + 2, y, 8); pt(o, x + 3, y + 1, 8); pt(o, x + 4, y, 8); }

  function motiv(m, f, q, o) {
    o.fill(0);
    const akz = [1, 6, 5, 7, 2, 4, 1, 6][f & 7];
    switch (m & 7) {
      case 0:   // Sonne über der Wiese
        disc(o, 6, 5, 3, 3);
        fl(o, 0, 19, 32, 5, 4);
        for (let i = 3; i < 32; i += 6) { pt(o, i, 17, akz); pt(o, i, 18, 4); }
        if (q) { pt(o, 11, 5, 3); pt(o, 6, 10, 3); pt(o, 10, 1, 3); pt(o, 10, 9, 3); pt(o, 2, 9, 3); fl(o, 18, 4, 8, 2, 5); fl(o, 20, 3, 4, 1, 5); vogel(o, 22, 10); }
        break;
      case 1: { // Haus
        const wand = [2, 3, 7, 5][f & 3], dach = (f & 4) ? 6 : 1;
        fl(o, 0, 21, 32, 3, 4);
        fl(o, 9, 12, 14, 9, wand);
        for (let j = 0; j < 7; j++) fl(o, 14 - j, 5 + j, 4 + 2 * j, 1, dach);
        fl(o, 14, 16, 4, 5, 8);
        fl(o, 19, 14, 3, 3, 5);
        fl(o, 10, 14, 3, 3, 5);
        if (q) { fl(o, 20, 4, 2, 4, 8); pt(o, 22, 2, 5); pt(o, 23, 1, 5); sonne(o, 4, 4, true); pt(o, 3, 20, 7); pt(o, 27, 20, 1); pt(o, 29, 20, 3); }
        break;
      }
      case 2:   // Blume
        fl(o, 0, 21, 32, 3, 4);
        fl(o, 15, 10, 2, 11, 4);
        fl(o, 12, 15, 3, 2, 4);
        fl(o, 17, 13, 3, 2, 4);
        disc(o, 16, 8, 4, akz);
        disc(o, 16, 8, 1, 3);
        if (q) { fl(o, 6, 15, 1, 6, 4); disc(o, 6, 13, 2, 7); pt(o, 6, 13, 3); pt(o, 25, 5, 6); pt(o, 27, 5, 6); pt(o, 26, 6, 8); pt(o, 25, 7, 6); pt(o, 27, 7, 6); }
        break;
      case 3:   // Regenbogen
        ring(o, 16, 23, 14, 16, 1);
        ring(o, 16, 23, 12, 14, 2);
        ring(o, 16, 23, 10, 12, 3);
        ring(o, 16, 23, 8, 10, 4);
        ring(o, 16, 23, 6, 8, 5);
        if (q) { ring(o, 16, 23, 4, 6, 6); sonne(o, 27, 4, true); vogel(o, 3, 4); }
        break;
      case 4:   // Baum mit Äpfeln
        fl(o, 0, 21, 32, 3, 4);
        fl(o, 14, 13, 4, 8, 8);
        disc(o, 16, 9, 7, 4);
        pt(o, 13, 7, 1); pt(o, 19, 10, 1); pt(o, 15, 12, 1); pt(o, 20, 6, 1);
        if (q) { sonne(o, 4, 4, true); vogel(o, 25, 3); pt(o, 24, 20, 1); pt(o, 8, 20, akz); }
        break;
      case 5: { // Katze
        const fell = [2, 8, 3, 6][f & 3];
        fl(o, 0, 22, 32, 2, 4);
        disc(o, 14, 17, 4, fell);
        disc(o, 21, 12, 4, fell);
        pt(o, 18, 7, fell); pt(o, 18, 8, fell); pt(o, 24, 7, fell); pt(o, 24, 8, fell);
        pt(o, 20, 11, 4); pt(o, 23, 11, 4); pt(o, 21, 13, 7);
        fl(o, 7, 10, 2, 9, fell);
        if (q) { disc(o, 27, 19, 2, 7); pt(o, 4, 4, 1); pt(o, 5, 3, 1); pt(o, 6, 4, 1); pt(o, 5, 5, 1); }
        break;
      }
      case 6: { // Herz
        const rot = [1, 7, 6, 2][f & 3];
        disc(o, 12, 9, 5, rot);
        disc(o, 20, 9, 5, rot);
        for (let j = 0; j < 9; j++) fl(o, 8 + j, 12 + j, 17 - 2 * j, 1, rot);
        pt(o, 10, 7, 0); pt(o, 11, 6, 0);
        if (q) { pt(o, 3, 3, 7); pt(o, 4, 4, 7); pt(o, 28, 4, 1); pt(o, 27, 5, 1); pt(o, 4, 19, 6); pt(o, 28, 18, 3); }
        break;
      }
      default:  // Meer mit Fisch
        fl(o, 0, 15, 32, 9, 5);
        for (let i = 1; i < 32; i += 4) { pt(o, i, 14, 5); pt(o, i + 1, 14, 5); }
        disc(o, 14, 19, 3, 2);
        fl(o, 9, 17, 2, 5, 2);
        pt(o, 16, 18, 8);
        pt(o, 20, 16, 0); pt(o, 21, 14, 0);
        if (q) { fl(o, 20, 11, 8, 3, 1); fl(o, 24, 4, 1, 7, 8); fl(o, 25, 5, 3, 5, 3); sonne(o, 4, 4, true); }
    }
  }

  /** Zellen eines gespeicherten Bildes in out schreiben */
  function zellen(bild, out) {
    if (!bild) { out.fill(0); return out; }
    if (typeof bild.px === 'string') dec(bild.px, out);
    else motiv(bild.m | 0, bild.f | 0, bild.q | 0, out);
    return out;
  }

  // 2×2-Block → eine Zelle; jede Farbe schlägt Papier (dünne Striche bleiben sichtbar)
  const ZAEHL = new Uint8Array(9);
  function verkleinern(cells, out) {
    for (let by = 0; by < TH; by++) {
      for (let bx = 0; bx < TW; bx++) {
        ZAEHL.fill(0);
        const i = by * 2 * BW + bx * 2;
        ZAEHL[cells[i]]++; ZAEHL[cells[i + 1]]++; ZAEHL[cells[i + BW]]++; ZAEHL[cells[i + BW + 1]]++;
        let best = 0, bn = 0;
        for (let v = 1; v < 9; v++) if (ZAEHL[v] > bn) { bn = ZAEHL[v]; best = v; }
        out[by * TW + bx] = best;
      }
    }
  }

  // Vorschau je Bild: Läufe je Zeile über sprite() zwischengespeichert (nur bei neuem Bild gebaut)
  const VORSCHAU = {};
  let spriteNr = 0;
  const TMP = new Uint8Array(CELLS), KLEIN = new Uint8Array(TW * TH);
  function vorschau(bild) {
    const sig = typeof bild.px === 'string' ? bild.px : 1000 + (bild.m | 0) * 100 + (bild.f | 0) * 10 + (bild.q | 0);
    const e = VORSCHAU[bild.id];
    if (e && e.sig === sig) return e.spr;
    zellen(bild, TMP);
    verkleinern(TMP, KLEIN);
    // Läufe je Zeile; sehr unruhige Bilder mit halber Breite (höchstens 8 × 12 = 96 Läufe, Budget 120 je Objekt)
    let runs = null;
    for (let step = 1; step <= 2 && !runs; step++) {
      const out = [];
      for (let y = 0; y < TH; y++) {
        let x = 0;
        while (x < TW) {
          const v = KLEIN[y * TW + x] || (step === 2 ? KLEIN[y * TW + x + 1] : 0);
          let e2 = x + step;
          while (e2 < TW && (KLEIN[y * TW + e2] || (step === 2 ? KLEIN[y * TW + e2 + 1] : 0)) === v) e2 += step;
          if (v) out.push(x, y, e2 - x, v);
          x = e2;
        }
      }
      if (step === 2 || out.length <= 4 * MAX_LAEUFE) runs = out;
    }
    const R4 = new Int16Array(runs);
    const spr = PS.Art.sprite(ID + ':vorschau' + (++spriteNr), TW, TH, function (x, y) {
      const R = PS.Art.R;
      for (let j = 0; j < R4.length; j += 4) R(x + R4[j], y + R4[j + 1], R4[j + 2], 1, FARBEN[R4[j + 3]]);
    });
    VORSCHAU[bild.id] = { sig, spr };
    return spr;
  }

  // HD: das ganze Bild (32×24 Zellen, 1 Zelle = 1 Sprite-px = 0,5 logische px) auf das Papier im Rahmen-Bild.
  // Läufe je Zeile einmal je Bild gerechnet; gezeichnet über PS.Render.cached (2×-Offscreen, danach ein drawImage
  // auf Halbpixel, damit es beim Wackeln mit dem Rahmen-Bild mitgeht). Ohne Offscreen (Node) direkt mit R2; mehr
  // als MAX_LAEUFE Läufe (sehr unruhige Bilder) → die 2:1-Vorschau wie bisher (Budget 120 Rechtecke je Objekt).
  const BILD_HD = {};
  function bildHD(bild) {
    const sig = typeof bild.px === 'string' ? bild.px : 1000 + (bild.m | 0) * 100 + (bild.f | 0) * 10 + (bild.q | 0);
    const e = BILD_HD[bild.id];
    if (e && e.sig === sig) return e;
    zellen(bild, TMP);
    const out = [];
    for (let y = 0; y < BH && out.length <= 4 * MAX_LAEUFE; y++) {
      let x = 0;
      while (x < BW) {
        const v = TMP[y * BW + x];
        let e2 = x + 1;
        while (e2 < BW && TMP[y * BW + e2] === v) e2++;
        if (v) out.push(x, y, e2 - x, v);
        x = e2;
      }
    }
    const R4 = out.length <= 4 * MAX_LAEUFE ? new Int16Array(out) : null;
    const n = { sig, runs: R4, key: ID + ':bild:' + bild.id, paint: null };
    if (R4) n.paint = function () { malBildHD(R4, 0, 0); };
    BILD_HD[bild.id] = n;
    return n;
  }
  function malBildHD(R4, x, y) {
    const R2 = PS.Art.R2;
    for (let j = 0; j < R4.length; j += 4) R2(x + R4[j] / 2, y + R4[j + 1] / 2, R4[j + 2] / 2, 0.5, FARBEN[R4[j + 3]]);
  }
  const halb = (v) => Math.round(v * 2) / 2;
  /** Bild auf das Papier an (x, y) (logisch, Halbpixel erlaubt), TW×TH groß */
  function bildZeichnen(bild, x, y) {
    const e = bildHD(bild);
    if (!e.runs) { vorschau(bild).draw(x, y); return; }
    const Rd = PS.Render, c = Rd && Rd.cached ? Rd.cached(e.key, TW, TH, e.paint, { sig: e.sig }) : null;
    if (c) PS.Art.g().drawImage(c, 0, 0, c.width, c.height, halb(x), halb(y), TW, TH);
    else malBildHD(e.runs, halb(x), halb(y));
  }

  // ---------------------------------------------------------------------------
  // Daten S.ext.basteln
  function sanitize(d, S) {
    const out = { bilder: [], naechste: 1, entwurf: null, offen: [], gemalt: 0 };
    if (!isObj(d)) return out;
    const seen = {}, tmp = new Uint8Array(CELLS);
    const list = Array.isArray(d.bilder) ? d.bilder : [];
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!isObj(b)) continue;
      const id = Number(b.id);
      if (!Number.isInteger(id) || id < 1 || id > 1e9 || seen[id]) continue;
      let bild = null;
      if (typeof b.px === 'string') {
        if (dec(b.px, tmp)) bild = { id, px: b.px };
      } else if (b.m != null) {
        const m = int(b.m, 0, 7, -1);
        if (m >= 0) {
          bild = { id, m, f: int(b.f, 0, 7, 0), q: int(b.q, 0, 2, 0) };
          if (typeof b.von === 'string' && b.von.length <= 40) bild.von = b.von;
        }
      }
      if (!bild) continue;
      seen[id] = true;
      out.bilder.push(bild);
    }
    const used = S ? benutzt(S) : {};
    // Bei zu langen Alt-/Importdaten sind persönliche oder ausgestellte Werke zuletzt an der Reihe.
    function kuerzen() {
      let i = out.bilder.findIndex((b) => b.px == null && !used[b.id]);
      if (i < 0) i = out.bilder.findIndex((b) => !used[b.id]);
      if (i < 0) i = 0;
      return out.bilder.splice(i, 1)[0];
    }
    while (out.bilder.length > MAX_BILDER) kuerzen();
    let max = 0;
    for (const b of out.bilder) if (b.id > max) max = b.id;
    out.naechste = Math.max(max + 1, int(d.naechste, 1, 1e9, 1));
    if (typeof d.entwurf === 'string' && dec(d.entwurf, tmp) && hatInhalt(tmp)) out.entwurf = d.entwurf;
    if (Array.isArray(d.offen)) {
      for (const v of d.offen) {
        const id = Number(v);
        if (seen[id] && out.offen.indexOf(id) < 0 && out.offen.length < MAX_OFFEN && out.bilder.some((b) => b.id === id)) out.offen.push(id);
      }
    }
    out.gemalt = int(d.gemalt, 0, 1e6, 0);
    while (out.bilder.length && JSON.stringify(out).length > MAX_BYTES) {
      const weg = kuerzen();
      const k = out.offen.indexOf(weg.id);
      if (k >= 0) out.offen.splice(k, 1);
    }
    return out;
  }

  // Eigene Daten; der Kern legt sie über save.sanitize an
  const D = (S) => S.ext[ID];
  // Nur lesen (Zeichnen): legt nichts an
  function daten(S) { const d = S && S.ext && S.ext[ID]; return d && Array.isArray(d.bilder) ? d : null; }

  function findBild(d, id) {
    if (!d || !id) return null;
    const b = d.bilder;
    for (let i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
    return null;
  }
  function bildIdVon(c) { const x = c && c.itemData; return x && typeof x.bild === 'number' ? x.bild : 0; }
  const persoenlich = (S, id) => { const b = findBild(daten(S), id); return !!(b && typeof b.px === 'string'); };

  // Welche Bilder hängen in einem Rahmen oder werden gehalten? (nur beim Anlegen neuer Bilder)
  function benutzt(S) {
    const out = {};
    function rahmen(o) {
      if (!o || o.type !== T_RAHMEN) return;
      const st = o.state || {}, id = st.bild || (st.itemData && st.itemData.bild) || (o.data && o.data.bild);
      if (id) out[id] = true;
    }
    for (const o of S.objects || []) rahmen(o);
    for (const c of S.chars || []) if (c.item === I_BILD && bildIdVon(c)) out[bildIdVon(c)] = true;
    for (const a of S.away || []) if (a && a.rec && a.rec.item === I_BILD && bildIdVon(a.rec)) out[bildIdVon(a.rec)] = true;
    const orph = S.orphans && S.orphans.objects;
    if (Array.isArray(orph)) for (const o of orph) rahmen(o);
    // Rahmen in der Spielzeugkiste des Kerns (plan/07 §1.1: state = persist-Felder) behalten ihr Bild
    if (Array.isArray(S.kiste)) for (const e of S.kiste) rahmen(e);
    return out;
  }

  function bildWeg(d, id) {
    for (let i = 0; i < d.bilder.length; i++) if (d.bilder[i].id === id) { d.bilder.splice(i, 1); break; }
    const k = d.offen.indexOf(id);
    if (k >= 0) d.offen.splice(k, 1);
    if (PS.Render && PS.Render.invalidate) PS.Render.invalidate(ID + ':archiv:' + id);
  }

  /**
   * Neues Bild speichern. spec = { px } (Kinderbild) oder { m, f, q, von } (Bild einer Figur).
   * Ist der Speicher voll, darf nur ein unbenutztes automatisch gemaltes Bild weichen.
   * @returns {number|null} Bild-Id, oder null (kein entbehrliches Bild)
   */
  function neuesBild(S, spec) {
    const d = D(S);
    if (d.bilder.length >= MAX_BILDER) {
      const used = benutzt(S);
      const idx = d.bilder.findIndex((b) => b.px == null && !used[b.id] && d.offen.indexOf(b.id) < 0);
      if (idx < 0) return null;
      bildWeg(d, d.bilder[idx].id);
    }
    const b = typeof spec.px === 'string' ? { id: d.naechste++, px: spec.px }
      : { id: d.naechste++, m: int(spec.m, 0, 7, 0), f: int(spec.f, 0, 7, 0), q: int(spec.q, 0, 2, 0) };
    if (typeof spec.von === 'string' && b.px == null) b.von = spec.von.slice(0, 40);
    d.bilder.push(b);
    return b.id;
  }

  // Platz für ein weiteres Bild einer Figur? Sonst das älteste unbenutzte Figurenbild aufgeben.
  function platzFuerFigurBild(S) {
    const d = D(S);
    let n = 0;
    for (const b of d.bilder) if (b.m != null) n++;
    if (n < MAX_FIGUR && d.bilder.length < MAX_BILDER) return true;
    const used = benutzt(S);
    for (const b of d.bilder) if (b.m != null && !used[b.id] && d.offen.indexOf(b.id) < 0) { bildWeg(d, b.id); return true; }
    return false;
  }

  function offenDazu(d, id) {
    if (d.offen.indexOf(id) >= 0) return;
    d.offen.push(id);
    while (d.offen.length > MAX_OFFEN) d.offen.shift();
  }

  // ---------------------------------------------------------------------------
  // Rahmen
  /**
   * Freie Stelle für einen Rahmen an der Wand eines Zimmers, möglichst nah an x: keine Wandsache in gleicher
   * Höhe (Fenster, Bilder) und kein hohes Möbel davor (Schrank, Regal). @returns {number|null} linke Kante
   */
  function wandPlatz(S, loc, level, room, x, ohne) {
    const t = PS.R.types[T_RAHMEN], w = t.w, y0 = t.wall, y1 = t.wall + t.h + 2;   // Höhe über dem Boden, mit Aufhänger
    const lo = room.x0 + 1, hi = room.x1 - w - 1;
    if (hi < lo) return null;
    const frei = (px) => {
      for (const o of S.objects) {
        if (o === ohne || o.held || o.level !== level || locOf(o) !== loc) continue;
        const u = PS.R.types[o.type];
        if (!u || u.ceiling || o.x >= px + w + 2 || o.x + u.w + 2 <= px) continue;   // 2 px Luft
        if (u.wall ? u.wall < y1 && u.wall + u.h > y0 : u.h > y0) return false;
      }
      return true;
    };
    const x0 = U.clamp(Math.round(x), lo, hi);
    for (let d = 0; d <= hi - lo; d += 2) {
      if (x0 - d >= lo && frei(x0 - d)) return x0 - d;
      if (x0 + d <= hi && frei(x0 + d)) return x0 + d;
    }
    return null;
  }
  // Zimmer an dieser Stelle (nur in Orten mit Zimmern)
  function zimmer(loc, level, x) {
    const L = PS.Loc.get(loc);
    return L && typeof L.roomAt === 'function' ? L.roomAt(level, x) : null;
  }

  // Neuer Rahmen mit Bild an einer freien Wandstelle nahe at (Mitte der Ansicht); null: kein Platz
  function rahmenNeu(S, id, at) {
    const level = at.level | 0, room = zimmer(at.loc, level, at.x);
    const x = room ? wandPlatz(S, at.loc, level, room, at.x - 10) : null;
    const o = x == null ? null : PS.World.addObject(S, { type: T_RAHMEN, loc: at.loc, level, x });
    if (o) { o.state.bild = id; o.state.wiggle = 0.8; }
    return o;
  }

  function rahmenTipp(S, o) {
    const d = D(S);
    if (!findBild(d, o.state.bild)) {
      o.state.bild = 0;
      o.state.wiggle = 1;
      const id = d.offen.length ? d.offen.pop() : 0;
      if (id && findBild(d, id)) {
        o.state.bild = id;
        funkeln(S, o, 10);
        PS.Sim.sfx('sparkle');
        return;
      }
      PS.Sim.sfx(S_FOLD, { volume: 0.7 });
      oeffnen(S, o.id);
      return;
    }
    o.state.wiggle = 0.8;
    funkeln(S, o, 7);
    PS.Sim.sfx('sparkle');
  }

  // Figur mit Bild in der Hand auf einen leeren Rahmen
  function rahmenNimmt(S, o, c) {
    if (!c || c.item !== I_BILD || findBild(D(S), o.state.bild)) return false;
    const id = bildIdVon(c);
    const t = PS.Sim.take(S, c);
    if (!t) return false;
    o.state.bild = findBild(D(S), id) ? id : 0;
    o.state.wiggle = 1;
    funkeln(S, o, 8);
    PS.Sim.sfx(S_DONE, { volume: 0.6 });
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Malmodus (Zustand nur zur Laufzeit; der Entwurf liegt beim Verlassen in S.ext.basteln.entwurf)
  const MAL = {
    auf: false, ziel: null, farbe: 1, cells: new Uint8Array(CELLS), dirty: true, inhalt: false,
    runs: new Int16Array(CELLS * 3), runC: new Uint8Array(CELLS), nRuns: 0,
    zieht: false, lx: -1, ly: -1, schritte: 0, frames: 0, t0: 0, wackel: -1, wackelT: -9, vollT: -99,
    lay: { W: 320, H: 216, k: 6, cx: 30, cy: 30, px: 0, py: 0, ex: 0, ey: 0, hx: 0, hy: 0 },
  };

  function layout(V) {
    const L = MAL.lay;
    const W = (V && V.viewW) || 320, H = (V && V.H) || PS.H || 216;
    let k = Math.floor(Math.min((W - 72) / BW, (H - 60) / BH));
    k = k < 3 ? 3 : k > 8 ? 8 : k;
    const total = BW * k + 8 + 30;
    L.W = W; L.H = H; L.k = k;
    L.cx = Math.max(30, Math.floor((W - total) / 2));
    L.cy = Math.max(30, Math.floor((H - BH * k) / 2) - 4);
    L.px = L.cx + BW * k + 8; L.py = L.cy;
    L.ex = L.px + 8; L.ey = L.py + 4 * 16 + 4;
    L.hx = L.px + 7; L.hy = L.ey + 20;
    return L;
  }

  function malStart(S, ziel) {
    const d = D(S);
    MAL.auf = true;
    if (ziel !== undefined) MAL.ziel = ziel || null;
    MAL.frames = 0;
    MAL.vollT = -99;
    MAL.t0 = S.time || 0;
    MAL.zieht = false;
    MAL.lx = -1;
    if (!dec(d.entwurf, MAL.cells)) MAL.cells.fill(0);
    MAL.dirty = true;
  }
  function malEnde(S) {
    if (!MAL.auf) return;
    const d = D(S);
    d.entwurf = hatInhalt(MAL.cells) ? enc(MAL.cells) : null;
    MAL.auf = false;
    MAL.ziel = null;
    MAL.zieht = false;
  }

  /** Malmodus öffnen (UI). zielId: leerer Rahmen, in den das Bild soll. @returns {boolean} */
  function oeffnen(S, zielId) {
    const UI = PS.UI;
    if (UI.mode() === M_MALEN) return false;
    MAL.ziel = zielId || null;
    const ok = UI.pushMode(M_MALEN) === true;
    if (!ok) MAL.ziel = null;
    return ok;
  }

  // Ein Tupfer (Plus-Form; Radierer 3×3)
  function tupf(x, y, v) {
    const c = MAL.cells;
    let changed = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (v && dx !== 0 && dy !== 0) continue;
        const i = x + dx, j = y + dy;
        if (i < 0 || i >= BW || j < 0 || j >= BH) continue;
        if (c[j * BW + i] !== v) { c[j * BW + i] = v; changed = true; }
      }
    }
    if (changed) MAL.dirty = true;
    return changed;
  }

  /** Malen in Zellkoordinaten (Linie vom letzten Punkt). Für den Modus und für Tests. */
  function tupfen(S, x, y, farbe) {
    if (farbe != null) MAL.farbe = U.clamp(farbe | 0, 0, 8);
    x = U.clamp(Math.floor(x), 0, BW - 1);
    y = U.clamp(Math.floor(y), 0, BH - 1);
    const v = MAL.farbe;
    if (MAL.lx < 0) tupf(x, y, v);
    else {
      // Bresenham vom letzten Punkt
      let x0 = MAL.lx, y0 = MAL.ly;
      const dx = Math.abs(x - x0), dy = -Math.abs(y - y0), sx = x0 < x ? 1 : -1, sy = y0 < y ? 1 : -1;
      let err = dx + dy;
      for (let n = 0; n < 80; n++) {
        tupf(x0, y0, v);
        if (x0 === x && y0 === y) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    const neu = x !== MAL.lx || y !== MAL.ly;
    MAL.lx = x; MAL.ly = y;
    if (neu && MAL.schritte++ % 4 === 0) {
      if (v) PS.Sim.sfx(S_DAB, { pitch: TON[v], volume: 0.55 });
      else PS.Sim.sfx(S_RUB, { volume: 0.6 });
    }
  }
  function absetzen() { MAL.zieht = false; MAL.lx = -1; MAL.ly = -1; }

  function waehle(S, v) {
    MAL.farbe = v;
    MAL.wackel = v;
    MAL.wackelT = S.time || 0;
    if (v) PS.Sim.sfx(S_DAB, { pitch: TON[v], volume: 0.7 });
    else PS.Sim.sfx(S_RUB, { volume: 0.7 });
  }

  // Mitte der Ansicht: dort (im Zimmer, an einer freien Wandstelle) erscheint ein neuer Rahmen
  function mitte() {
    if (PS.UI && typeof PS.UI.center === 'function') return PS.UI.center();
    const V = PS.view, L = PS.Loc.get(V.loc) || PS.Loc.get(home());
    const lp = L.landing(V.camX + V.viewW / 2, (V.H || PS.H) / 2 - (V.extra || 0));
    return { loc: L.id, level: lp.level, x: lp.x };
  }

  /**
   * Bild fertig melden: speichern, in den Ziel-Rahmen oder einen neuen Rahmen hängen (sonst Warteliste).
   * @param {{ziel?: string, at?: {loc, level, x}}} [opts]
   * @returns {number|null} Bild-Id (null: leeres Blatt)
   */
  function fertig(S, opts) {
    opts = opts || {};
    const d = D(S);
    if (!hatInhalt(MAL.cells)) return null;
    const id = neuesBild(S, { px: enc(MAL.cells) });
    if (id == null) {
      // Voll bedeutet nicht, dass die Zeichnung verschwindet: Entwurf erhalten, fertig melden bleibt möglich.
      d.entwurf = enc(MAL.cells);
      MAL.vollT = S.time || 0;
      PS.Sim.sfx(S_FOLD, { volume: 0.6 });
      return null;
    }
    MAL.cells.fill(0);
    MAL.dirty = true;
    d.entwurf = null;
    d.gemalt++;
    let o = opts.ziel ? findObj(S, opts.ziel) : null;
    if (o && (o.type !== T_RAHMEN || findBild(d, o.state.bild))) o = null;
    if (o) { o.state.bild = id; o.state.wiggle = 1; } else if (opts.at) o = rahmenNeu(S, id, opts.at);
    if (!o) offenDazu(d, id);
    if (o) funkeln(S, o, 10);
    PS.Sim.sfx(S_DONE);
    const sel = S.selectedId ? findChar(S, S.selectedId) : null;
    if (sel) { PS.Feelings.cause(S, sel, 'stolz', { staerke: 2, quelle: ID }); PS.Sim.say(sel, 'excited', 3); }
    PS.emit(N('bildFertig'), { S, bild: id, o: o || null });
    return id;
  }

  function malDown(p) {
    const S = PS.state, L = layout(PS.view), sx = p.sx, sy = p.sy;   // Layout auch ohne vorheriges Zeichnen
    if (!S) return true;
    for (let i = 0; i < 8; i++) {
      const x = L.px + (i % 2) * 16, y = L.py + ((i / 2) | 0) * 16;
      if (sx >= x - 1 && sx <= x + 15 && sy >= y - 1 && sy <= y + 15) { waehle(S, i + 1); return true; }
    }
    if (sx >= L.ex - 2 && sx <= L.ex + 16 && sy >= L.ey - 2 && sy <= L.ey + 14) { waehle(S, 0); return true; }
    if (sx >= L.hx - 2 && sx <= L.hx + 18 && sy >= L.hy - 2 && sy <= L.hy + 18) {
      if (!hatInhalt(MAL.cells) || fertig(S, { ziel: MAL.ziel, at: mitte() }) != null) PS.UI.popMode();
      return true;
    }
    const pw = BW * L.k, ph = BH * L.k;
    if (sx >= L.cx - 6 && sx <= L.cx + pw + 6 && sy >= L.cy - 6 && sy <= L.cy + ph + 6) {
      MAL.zieht = true;
      MAL.lx = -1;
      MAL.schritte = 0;
      tupfen(S, (sx - L.cx) / L.k, (sy - L.cy) / L.k);
    }
    return true;   // der Modus nimmt jeden Finger an (blocksWorld)
  }
  function malMove(p) {
    if (!MAL.zieht || !PS.state) return;
    const L = MAL.lay;
    tupfen(PS.state, (p.sx - L.cx) / L.k, (p.sy - L.cy) / L.k);
  }

  // Läufe je Zeile der Malfläche (nur nach einer Änderung neu)
  function laeufe() {
    let n = 0, inhalt = false;
    const c = MAL.cells;
    for (let y = 0; y < BH; y++) {
      let x = 0;
      while (x < BW) {
        const v = c[y * BW + x];
        let e = x + 1;
        while (e < BW && c[y * BW + e] === v) e++;
        if (v) { const j = n * 3; MAL.runs[j] = x; MAL.runs[j + 1] = y; MAL.runs[j + 2] = e - x; MAL.runC[n] = v; n++; inhalt = true; }
        x = e;
      }
    }
    MAL.nRuns = n;
    MAL.inhalt = inhalt;
    MAL.dirty = false;
  }

  function topf(R, x, y, v, aktiv, hops) {
    if (aktiv) { R(x - 2, y - 4, 18, 18, AKTIV); y -= 2; }
    y -= hops;
    const n = aktiv ? SPR_TOPF_AKTIV[v] : SPR_TOPF[v];   // Pivot: (x, y) = oben links des Glases
    if (n && hd(n)) { PS.Art.spr(n, x, y); return; }
    R(x + 1, y + 2, 12, 12, C.ink);
    R(x + 2, y + 3, 10, 10, TOPF_GLAS);
    R(x + 2, y + 6, 10, 7, FARBEN[v]);
    R(x + 2, y + 6, 10, 1, FARBEN_L[v]);
    R(x + 10, y + 7, 2, 6, FARBEN_D[v]);
    R(x, y + 1, 14, 2, C.ink);
    R(x + 1, y + 1, 12, 1, C.greyLight);
    if (aktiv) { R(x + 9, y - 5, 2, 7, HOLZ_D); R(x + 9, y + 2, 2, 2, FARBEN[v]); }
  }
  function wolke(R, x, y, aktiv) {
    if (aktiv) R(x - 2, y - 3, 18, 13, AKTIV);
    if (hd(SPR_WOLKE)) { PS.Art.spr(SPR_WOLKE, x, y); return; }
    for (let j = 0; j < WOLKE.length; j++) {
      const o = WOLKE[j][0], w = WOLKE[j][1];
      R(x + o - 1, y + j, w + 2, 1, C.ink);
      R(x + o, y + j, w, 1, j < 2 ? '#ffffff' : C.white);
    }
    R(x + 4, y - 1, 5, 1, C.ink);
    R(x + 3, y + WOLKE.length, 8, 1, C.ink);
    R(x + 3, y + 4, 2, 1, C.blue);   // Radier-Spur
  }
  function haken(R, P, x, y, hops) {
    y -= hops;
    if (hd(SPR_HAKEN)) { PS.Art.spr(SPR_HAKEN, x, y); return; }
    R(x + 2, y, 12, 16, C.ink); R(x, y + 2, 16, 12, C.ink); R(x + 1, y + 1, 14, 14, C.ink);
    R(x + 2, y + 1, 12, 14, C.green); R(x + 1, y + 2, 14, 12, C.green);
    R(x + 2, y + 2, 4, 1, FARBEN_L[4]);
    R(x + 3, y + 8, 2, 2, C.white); R(x + 5, y + 9, 2, 2, C.white); R(x + 7, y + 8, 2, 2, C.white);
    R(x + 8, y + 6, 2, 2, C.white); R(x + 10, y + 4, 2, 2, C.white); P(x + 12, y + 4, C.white);
  }

  function malDraw(g, S, V) {
    const A = PS.Art, R = A.R, P = A.P;
    const L = layout(V);
    MAL.frames++;
    const tt = (S && S.time) || 0;
    const a = Math.min(1, Math.max(MAL.frames / 30, (tt - MAL.t0) / 0.5));   // Überblendung ≥ 0,5 s
    if (g) g.globalAlpha = a > 0 ? a : 0;
    // Basteltisch
    R(0, 0, L.W, L.H, TISCH);
    for (let y = 26; y < L.H; y += 22) R(0, y, L.W, 1, TISCH_D);
    // Papier mit Schatten und Klebestreifen
    const pw = BW * L.k, ph = BH * L.k;
    R(L.cx + 1, L.cy + 2, pw + 3, ph + 2, TISCH_S);
    R(L.cx - 2, L.cy - 2, pw + 4, ph + 4, C.ink);
    R(L.cx - 1, L.cy - 1, pw + 2, ph + 2, PAPIER);
    if (hd(SPR_KLEBE)) { A.spr(SPR_KLEBE, L.cx - 5, L.cy - 4); A.spr(SPR_KLEBE, L.cx + pw - 4, L.cy - 4); }
    else { R(L.cx - 5, L.cy - 4, 9, 3, KLEBE); R(L.cx + pw - 4, L.cy - 4, 9, 3, KLEBE); }
    if (MAL.dirty) laeufe();
    const k = L.k, runs = MAL.runs;
    for (let i = 0; i < MAL.nRuns; i++) {
      const j = i * 3;
      R(L.cx + runs[j] * k, L.cy + runs[j + 1] * k, runs[j + 2] * k, k, FARBEN[MAL.runC[i]]);
    }
    // Farbtöpfe, Radier-Wolke, Häkchen
    const wack = tt - MAL.wackelT < 0.35 ? 1 : 0;
    for (let i = 0; i < 8; i++) {
      topf(R, L.px + (i % 2) * 16, L.py + ((i / 2) | 0) * 16, i + 1, MAL.farbe === i + 1, MAL.wackel === i + 1 ? wack : 0);
    }
    wolke(R, L.ex, L.ey + (MAL.wackel === 0 ? wack : 0), MAL.farbe === 0);
    const voll = tt - MAL.vollT < 2;
    haken(R, P, L.hx + (voll ? Math.round(Math.sin(tt * 12) * 2) : 0), L.hy,
      !voll && MAL.inhalt ? Math.floor(Math.abs(Math.sin(tt * 4)) * 2) : 0);
    // Papier im Buch: freundlicher Hinweis, dass das Bilderbuch voll ist (Entwurf bleibt erhalten).
    if (voll) {
      A.panelBox(L.hx - 4, L.hy - 24, 24, 22);
      for (let i = 0; i < 3; i++) A.box(L.hx + 1 + i * 2, L.hy - 21 + i * 3, 12, 9, PAPIER);
      A.icon('heart', L.hx + 6, L.hy - 13);
    }
    if (g) g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Knete, Perlen, Pappkarton
  function neueForm(S, o, c) {
    const s = o.state;
    s.form = ((s.form | 0) + 1) % FORMEN.length;
    s.farbe = ((s.farbe | 0) + 3) % KNETE_FARBEN.length;
    s.wiggle = 1;
    const r = rectOf(o);
    puff(S, locOf(o), PT_KNETE, r.x + 6, r.y + 2, 4, { spread: 5, vy: -36, g: 160, life: 0.9, floor: r.y + 6, color: KNETE_FARBEN[s.farbe] });
    puff(S, locOf(o), 'sparkle', r.x + 6, r.y, 3, { spread: 4, vy: -12, life: 0.8 });
    PS.Sim.sfx(S_SQUISH, { pitch: 0.9 + (s.form % 4) * 0.07 });
    PS.emit(N('geknetet'), { S, o, c: c || null });
  }

  function perlenTipp(S, o) {
    o.state.open = 1.5;
    o.state.wiggle = 0.6;
    const r = rectOf(o), loc = locOf(o);
    for (let i = 0; i < 3; i++) {
      puff(S, loc, PT_PERLE, r.x + 5, r.y + 1, 2, { spread: 3, vy: -55, g: 260, life: 1.1, floor: r.y + r.h - 1, color: PERLEN[(i * 2 + ((o.state.t * 10) | 0)) % PERLEN.length] });
    }
    PS.Sim.sfx(S_BEAD);
  }

  // Wie viele Bauten kennt der Pappkarton? Ab 3 Sternen „basteln“ bei jemandem in der Familie auch Schiff und Flugzeug.
  function kartonFormen(S) {
    for (const c of S.chars || []) if ((PS.Skills.level(S, c, 'basteln') | 0) >= 3) return KARTON_FORMEN;
    return KARTON_GRUND;
  }
  function kartonTipp(S, o) {
    const s = o.state;
    s.form = ((s.form | 0) + 1) % kartonFormen(S);
    s.wiggle = 1;
    funkeln(S, o, 6);
    PS.Sim.sfx(S_FOLD);
    PS.emit(N('verwandelt'), { S, o, form: s.form });
  }

  /** Kette fädeln: nächstes Muster; nach dem letzten legt die Figur sie wieder ab (umkehrbar). */
  function kette(S, c) {
    const e = c.ext || (c.ext = {});
    const d = isObj(e[ID]) ? e[ID] : (e[ID] = {});
    d.kette = ((d.kette | 0) + 1) % (KETTEN.length + 1);
    puff(S, locOf(c), 'sparkle', c.x, c.y - 16, 5, { spread: 5, vy: -14, life: 0.9 });
    PS.Sim.sfx(S_BEAD, { pitch: 1.15 });
    if (d.kette) { PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID }); PS.Sim.say(c, 'excited', 2); }
    PS.emit(N('kette'), { S, c, muster: d.kette });
    return d.kette;
  }

  // ---------------------------------------------------------------------------
  // Bilder der Figuren (Staffelei) und Aufhängen
  function figurMalt(S, c, o, t) {
    if (PS.Settings.get(ID, 'figurenMalen') === false) return null;
    if (t != null && t < TUNE.figurMinSek) return null;
    if (c.item || !platzFuerFigurBild(S)) return null;
    const lvl = PS.Skills.level(S, c, 'malen') | 0;
    const q = lvl >= 5 ? 2 : lvl >= 3 ? 1 : 0;
    const id = neuesBild(S, { m: U.randi(0, 7), f: U.randi(0, 7), q, von: c.id });
    if (id == null) return null;
    if (!PS.Sim.give(S, c, I_BILD, { data: { bild: id } })) { bildWeg(D(S), id); return null; }
    puff(S, locOf(c), 'sparkle', c.x, c.y - 20, 6, { spread: 6, vy: -14, life: 1 });
    PS.Sim.sfx(S_DONE, { volume: 0.6 });
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    PS.emit(N('bildFertig'), { S, bild: id, c });
    return id;
  }

  // Wohin hängt die Figur ihr Bild? (freie Wand ihres Zimmers) @returns {number|null}
  function haengPlatz(S, c) {
    const room = zimmer(locOf(c), c.level, c.x);
    return room ? wandPlatz(S, locOf(c), c.level, room, c.x - 10) : null;
  }
  function rahmenImOrt(S, loc) {
    let n = 0;
    for (const o of S.objects) if (o.type === T_RAHMEN && locOf(o) === loc) n++;
    return n;
  }

  /** Figur hängt ihr Bild an die Wand, an der sie steht. @returns {object|null} Rahmen */
  function aufhaengen(S, c) {
    if (c.item !== I_BILD) return null;
    const x = haengPlatz(S, c);
    if (x == null) return null;
    const id = bildIdVon(c);
    const t = PS.Sim.take(S, c);
    if (!t) return null;
    const o = PS.World.addObject(S, { type: T_RAHMEN, loc: locOf(c), level: c.level, x });
    if (!o) { PS.Sim.give(S, c, I_BILD, { data: t.data || { bild: id } }); return null; }
    o.state.bild = findBild(D(S), id) ? id : 0;
    o.state.wiggle = 1;
    funkeln(S, o, 8);
    PS.Sim.sfx(S_DONE, { volume: 0.6 });
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    return o;
  }

  // Aufräumen (plan/07 §4): Im Zuhause (Ortsgruppe) hängen höchstens MAX_RAHMEN_ZUHAUSE Rahmen. Ein neuer darüber legt
  // den ältesten (Reihenfolge in S.objects, nicht der feste Startrahmen) in die Spielzeugkiste des Kerns
  // (PS.Kiste.rein, von 'platz'); das Kind holt ihn dort wieder heraus. Ohne PS.Kiste bleibt alles wie bisher.
  // Was nicht darf (feste Platzierung, gehalten, benutzt), lehnt PS.Kiste.rein selbst ab; dann der nächstälteste.
  // Morgens und im Elternmenü räumt der Kern Rahmen nicht weg (Filter aufraeumen): Bilder an der Wand sind kein
  // herumliegender Kram. Das Kind kann einen Rahmen selbst auf die Kiste ziehen.
  const zuhause = (loc) => PS.Loc.groupOf(loc) === PS.Loc.groupOf(home());
  function rahmenBegrenzen(S, neu) {
    const K = PS.Kiste;
    if (!K || typeof K.rein !== 'function' || !neu || neu.held || !zuhause(locOf(neu))) return false;
    const alle = [];
    for (const o of S.objects) if (o.type === T_RAHMEN && !o.held && zuhause(locOf(o))) alle.push(o);
    if (alle.length <= MAX_RAHMEN_ZUHAUSE) return false;
    // Den automatischen Rahmen zuerst verstauen; die echten Kinderbilder möglichst an der Wand lassen.
    for (const o of alle) if (o !== neu && !persoenlich(S, o.state.bild) && K.rein(S, o, 'platz') === true) return true;
    for (const o of alle) if (o !== neu && persoenlich(S, o.state.bild) && K.rein(S, o, 'platz') === true) return true;
    return false;
  }
  /** Kern-Filter aufraeumen: Rahmen nur beim Platzmachen und durch das Kind, nicht morgens oder im Elternmenü. */
  function filterAufraeumen(v, e) {
    return e && e.o && e.o.type === T_RAHMEN && (e.why === 'morgen' || e.why === 'eltern') ? false : v;
  }

  function istBildRahmen(o) { return o.type === T_RAHMEN && !!(o.state && o.state.bild) && !o.held; }

  // Knetetisch im Ort der Figur (der nächste; andere Ebene zählt als weiter weg)
  function knetetischBei(S, a) {
    let best = null, bd = 1e9;
    for (const o of S.objects) {
      if (o.type !== T_KNETE || o.held || locOf(o) !== locOf(a)) continue;
      const dd = Math.abs(o.x - a.x) + (o.level === a.level ? 0 : 120);
      if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  }

  // Startbild: ein Haus im Rahmen des Kinderzimmers
  function start(S) {
    const d = D(S);
    const o = findObj(S, PL_RAHMEN);
    if (o && !findBild(d, o.state.bild)) o.state.bild = neuesBild(S, { m: 1, f: 2, q: 0, von: 'kind' }) || 0;
  }

  // Bilderbuch: Originale bleiben auch ohne Wandplatz sichtbar. Eine eigene, schreibgeschützte Großansicht.
  let archivId = 0;
  const archivZellen = new Uint8Array(CELLS);
  function archivBild(A, b, x, y, k) {
    const paint = (ox, oy, z) => {
      zellen(b, archivZellen);
      for (let yy = 0; yy < BH; yy++) for (let xx = 0; xx < BW;) {
        const c = archivZellen[yy * BW + xx], start = xx++;
        while (xx < BW && archivZellen[yy * BW + xx] === c) xx++;
        if (c) A.R(ox + start * z, oy + yy * z, (xx - start) * z, z, FARBEN[c]);
      }
    };
    const cv = PS.Render && PS.Render.cached && PS.Render.cached(ID + ':archiv:' + b.id, BW, BH, () => paint(0, 0, 1), { sig: b.px });
    if (cv) A.g().drawImage(cv, 0, 0, cv.width, cv.height, x, y, BW * k, BH * k);
    else paint(x, y, k);
  }
  function archivKacheln(S) {
    const d = daten(S);
    if (!d) return [];
    return d.bilder.filter((b) => b.px != null).slice().reverse().map((b) => ({
      id: N('archiv-' + b.id),
      draw(A, x, y, w, h) {
        const bild = findBild(daten(PS.state), b.id);
        if (!bild) return;
        const bx = x + Math.floor((w - BW) / 2), by = y + Math.floor((h - BH) / 2);
        A.box(bx - 2, by - 2, BW + 4, BH + 4, PAPIER);
        archivBild(A, bild, bx, by, 1);
      },
      tap(S2) {
        if (!persoenlich(S2 || S, b.id)) return false;
        archivId = b.id;
        PS.Sim.sfx(S_FOLD);
        return PS.UI.pushMode(M_ARCHIV);
      },
    }));
  }
  function archivLayout(V) {
    const W = V.viewW, H = V.H || PS.H, k = Math.max(2, Math.floor(Math.min((W - 40) / BW, (H - 58) / BH)));
    const w = k * BW, h = k * BH, x = Math.floor((W - w) / 2), y = Math.floor((H - h - 24) / 2);
    return { x, y, w, h, k, bx: Math.floor(W / 2 - 8), by: y + h + 8, W, H };
  }
  function archivDraw(g, S, V) {
    const A = PS.Art, L = archivLayout(V), b = findBild(daten(S), archivId);
    if (!b) return;
    g.globalAlpha = 0.65; A.R(0, 0, L.W, L.H, '#2a2440'); g.globalAlpha = 1;
    A.box(L.x - 3, L.y - 3, L.w + 6, L.h + 6, PAPIER);
    archivBild(A, b, L.x, L.y, L.k);
    if (!benutzt(S)[b.id]) A.uiButton(L.bx, L.by, 'house', true);
  }
  function archivDown(p) {
    const S = PS.state, L = archivLayout(PS.view);
    if (p.sx >= L.bx - 2 && p.sx <= L.bx + 18 && p.sy >= L.by - 2 && p.sy <= L.by + 19 && !benutzt(S)[archivId]) {
      const o = rahmenNeu(S, archivId, mitte());
      if (o) {
        const d = D(S), i = d.offen.indexOf(archivId);
        if (i >= 0) d.offen.splice(i, 1);
        funkeln(S, o, 8); PS.Sim.sfx(S_DONE); PS.UI.popMode();
      } else PS.Sim.sfx(S_FOLD);
    } else if (p.sx < L.x - 3 || p.sx > L.x + L.w + 3 || p.sy < L.y - 3 || p.sy > L.y + L.h + 3) PS.UI.popMode();
    return true;
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder je Typ (plan/04 §5.4): sprite(o, S, night) → Frame-Name, ohne Zufall; overlay für Bewegtes
  // Rahmen: leer (Pinsel und Farbspur), kind (vom Kind gemalt: rosa Schleife), figur (heller Holzrahmen),
  // gold (Bild einer Figur mit Qualität > 0); das Papier im Bild bleibt frei für das Bild selbst (overlay)
  function sprRahmen(o, S) {
    const bild = findBild(daten(S), o.state.bild);
    if (!bild) return SPR_RAHMEN[0];
    if (bild.px != null) return SPR_RAHMEN[1];
    return (bild.q | 0) > 0 ? SPR_RAHMEN[3] : SPR_RAHMEN[2];
  }
  function overRahmen(x, y, w, h, s, S) {
    const bild = findBild(daten(S), s.bild);
    if (bild) bildZeichnen(bild, x + 2, y + 2);
  }
  // Knetetisch: die Farbe hängt fest an der Form (neueForm: Form +1, Farbe +3), also ein Bild je Form
  function sprKnete(o) { return SPR_KNETE[mod(o.state.form, FORMEN.length)]; }
  // Perlenkasten: zu, sonst offen mit hüpfenden Perlen (hop wie in drawPerlen, aus s.t)
  function sprPerlen(o) {
    const s = o.state;
    if (!(s.open > 0)) return SPR_PERLEN_ZU;
    return SPR_PERLEN_AUF[Math.floor(Math.abs(Math.sin((+s.t || 0) * 12)) * 1.5) ? 1 : 0];
  }
  // Pappkarton: je Form; mit Kind drin Rakete ohne Spitze und Auto mit Lenkrad
  function sprKarton(o) {
    const form = mod(o.state.form, KARTON_FORMEN);
    return o.occ && o.occ[0] ? SPR_KARTON_DRIN[form] : SPR_KARTON[form];
  }

  // ---------------------------------------------------------------------------
  // Zeichnen (alter Weg, Rückfall bis H3)
  function drawRahmen(x, y, w, h, s, S, o) {
    const A = PS.Art, R = A.R, P = A.P;
    const d = daten(S);
    const bild = d ? findBild(d, s.bild) : null;
    let rand = HOLZ, hell = HOLZ_L, dunkel = HOLZ_D;
    if (bild && bild.m != null && bild.q > 0) { rand = GOLD; hell = GOLD_L; dunkel = GOLD_D; }
    else if (bild && bild.m != null) { rand = HOLZ_L; hell = HOLZ_HL; dunkel = HOLZ; }
    P(x + 9, y - 2, C.inkSoft); P(x + 10, y - 2, C.inkSoft);
    P(x + 8, y - 1, C.inkSoft); P(x + 11, y - 1, C.inkSoft);
    R(x, y, w, h, HOLZ_D);
    R(x + 1, y + 1, w - 2, h - 2, rand);
    R(x + 1, y + 1, w - 2, 1, hell);
    R(x + 1, y + h - 2, w - 2, 1, dunkel);
    R(x + w - 2, y + 2, 1, h - 3, dunkel);
    R(x + 2, y + 2, TW, TH, PAPIER);
    if (bild) {
      vorschau(bild).draw(x + 2, y + 2);
      if (bild.px != null) { P(x + 1, y + 1, C.pink); P(x + 2, y, C.pink); P(x, y, C.pink); }   // Schleife: vom Kind gemalt
    } else {
      // leer: Pinsel und Farbspur laden zum Malen ein
      R(x + 4, y + 9, 5, 1, C.red); R(x + 6, y + 11, 6, 1, C.blue); R(x + 9, y + 7, 3, 1, C.yellow);
      R(x + 14, y + 3, 1, 6, HOLZ_D); R(x + 14, y + 9, 1, 2, C.red); P(x + 13, y + 3, C.greyDark);
    }
  }
  function drawKnete(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    R(x + 1, y + 8, 2, 4, HOLZ_D); R(x + w - 3, y + 8, 2, 4, HOLZ_D);
    R(x, y + 5, w, 4, C.ink);
    R(x + 1, y + 6, w - 2, 2, KTISCH);
    R(x + 1, y + 6, w - 2, 1, KTISCH_L);
    R(x + 1, y + 8, w - 2, 1, KTISCH_D);
    R(x + 2, y + 5, 9, 1, BRETT);
    const form = (s.form | 0) % FORMEN.length, farbe = (s.farbe | 0) % KPAL.length;
    A.map(x + 3, y, FORMEN[form], KPAL[farbe]);
    const k2 = KPAL[(farbe + 5) % KPAL.length];
    R(x + 12, y + 3, 3, 2, k2.a); P(x + 12, y + 3, k2.b);
    R(x + 15, y + 4, 2, 1, KPAL[(farbe + 2) % KPAL.length].a);
  }

  function drawPerlen(x, y, w, h, s) {
    const A = PS.Art, R = A.R, P = A.P;
    const auf = s.open > 0;
    R(x, y + 3, w, h - 3, C.ink);
    R(x + 1, y + 4, w - 2, h - 5, PLASTIK);
    R(x + 1, y + 4, w - 2, 1, PLASTIK_L);
    R(x + 4, y + 4, 1, h - 5, PLASTIK_D); R(x + 1, y + 7, w - 2, 1, PLASTIK_D);
    const hop = auf ? Math.floor(Math.abs(Math.sin(s.t * 12)) * 1.5) : 0;
    R(x + 2, y + 5 - hop, 2, 2, PERLEN[0]); R(x + 5, y + 5, 2, 2, PERLEN[1]); R(x + 7, y + 5 - hop, 2, 1, PERLEN[2]);
    R(x + 2, y + 8, 2, 1, PERLEN[3]); R(x + 5, y + 8, 3, 1, PERLEN[4]);
    P(x + 2, y + 5 - hop, C.white);
    if (auf) {   // Deckel klappt nach hinten auf
      R(x + 1, y - 2, w - 2, 5, C.ink); R(x + 2, y - 1, w - 4, 3, PLASTIK_L);
      P(x + 3, y - 3, PERLEN[4]); P(x + 6, y - 4 + hop, PERLEN[1]);
    } else {
      R(x, y + 1, w, 3, C.ink); R(x + 1, y + 2, w - 2, 1, C.pink); R(x + 4, y + 3, 2, 1, C.yellow);
    }
  }

  function drawKarton(x, y, w, h, s, S, o) {
    const A = PS.Art, R = A.R, P = A.P;
    const form = (s.form | 0) % KARTON_FORMEN;
    const drin = !!(o && o.occ && o.occ[0]);
    const by = y + 7, bh = h - 7;
    // Hinten Hohes, das den Kopf nicht verdecken darf, nur ohne Insassen
    if (form === 1 && !drin) {   // Raketenspitze
      R(x + 7, y - 2, 6, 3, C.ink); R(x + 5, y, 10, 3, C.ink); R(x + 3, y + 2, 14, 6, C.ink);
      R(x + 8, y - 1, 4, 2, C.red); R(x + 6, y + 1, 8, 2, C.red); R(x + 4, y + 3, 12, 4, C.red);
      R(x + 8, y - 1, 1, 2, FARBEN_L[1]);
    } else if (form === 4) {    // Schiff: Mast und Segel rechts
      R(x + 15, y - 6, 1, 13, HOLZ_D);
      R(x + 16, y - 5, 2, 2, SEGEL); R(x + 16, y - 3, 3, 2, SEGEL); R(x + 16, y - 1, 4, 3, SEGEL);
      R(x + 15, y - 7, 3, 1, C.red);
    } else if (form === 2) {    // Burgfahne
      R(x + 17, y - 3, 1, 10, HOLZ_D); R(x + 18, y - 3, 4, 3, C.pink); P(x + 18, y - 3, FARBEN_L[7]);
    } else if (form === 5) {    // Flugzeug: Leitwerk
      R(x + w - 5, by - 5, 4, 6, C.ink); R(x + w - 4, by - 4, 2, 5, C.blue);
    }
    if (form === 5) { R(x - 5, by + 3, w + 10, 4, C.ink); R(x - 4, by + 4, w + 8, 2, C.blue); R(x - 4, by + 4, w + 8, 1, FARBEN_L[5]); }
    // Kasten
    R(x, by, w, bh, C.ink);
    R(x + 1, by + 1, w - 2, bh - 2, PAPP);
    R(x + 1, by + 1, w - 2, 1, PAPP_L);
    R(x + w - 3, by + 2, 2, bh - 3, PAPP_D);
    R(x + 1, y + h - 2, w - 2, 1, PAPP_D);
    switch (form) {
      case 0:   // Karton mit offenen Klappen und Klebeband
        R(x - 3, by - 3, 6, 2, C.ink); R(x - 2, by - 2, 4, 1, PAPP_L); R(x + 2, by - 1, 2, 1, C.ink);
        R(x + w - 3, by - 3, 6, 2, C.ink); R(x + w - 2, by - 2, 4, 1, PAPP_L); R(x + w - 4, by - 1, 2, 1, C.ink);
        R(x + 8, by + 1, 4, bh - 2, KLEBE);
        break;
      case 1:   // Rakete: Bullauge, Flossen, Sterne
        R(x - 3, y + h - 7, 4, 7, C.ink); R(x - 2, y + h - 6, 3, 5, C.red);
        R(x + w - 1, y + h - 7, 4, 7, C.ink); R(x + w - 1, y + h - 6, 3, 5, C.red);
        R(x + 6, by + 2, 8, 6, C.ink); R(x + 7, by + 3, 6, 4, C.glass); P(x + 8, by + 3, C.white);
        if (drin) R(x + 1, by + 1, w - 2, 1, C.red);
        P(x + 3, by + 3, C.yellow); P(x + 16, by + 8, C.yellow); P(x + 4, by + 8, C.yellow);
        break;
      case 2:   // Burg: Zinnen und Tor
        for (let i = 0; i < 5; i++) { R(x + i * 4, by - 3, 3, 4, C.ink); R(x + i * 4 + 1, by - 2, 1, 3, PAPP_L); }
        R(x + 7, by + 4, 6, bh - 4, C.ink); R(x + 8, by + 5, 4, bh - 5, PAPP_D);
        R(x + 2, by + 3, 2, 3, C.ink); R(x + w - 5, by + 3, 2, 3, C.ink);
        break;
      case 3:   // Auto: Fenster, Pappteller-Räder, Licht
        R(x + 2, by + 2, 6, 4, C.ink); R(x + 3, by + 3, 4, 2, C.glass);
        R(x + 11, by + 2, 6, 4, C.ink); R(x + 12, by + 3, 4, 2, C.glass);
        R(x + 1, y + h - 4, 6, 5, C.ink); R(x + 2, y + h - 3, 4, 3, C.white); P(x + 3, y + h - 2, C.greyLight);
        R(x + w - 7, y + h - 4, 6, 5, C.ink); R(x + w - 6, y + h - 3, 4, 3, C.white); P(x + w - 5, y + h - 2, C.greyLight);
        R(x + w - 2, by + 5, 2, 2, C.yellow);
        if (drin) R(x + 7, by - 1, 5, 1, C.ink);
        break;
      case 4:   // Schiff: Wellen und Bullaugen
        R(x + 1, y + h - 4, w - 2, 2, WELLE);
        for (let i = 2; i < w - 2; i += 4) P(x + i, y + h - 5, WELLE);
        R(x + 4, by + 3, 3, 3, C.ink); P(x + 5, by + 4, C.glass);
        R(x + 12, by + 3, 3, 3, C.ink); P(x + 13, by + 4, C.glass);
        break;
      default:  // Flugzeug: Propeller und Fenster
        R(x - 2, by + 1, 1, 9, C.greyDark); R(x - 3, by + 5, 3, 1, C.ink);
        R(x + 4, by + 2, 3, 3, C.ink); P(x + 5, by + 3, C.glass);
        R(x + 13, by + 2, 3, 3, C.ink); P(x + 14, by + 3, C.glass);
    }
  }

  function drawKette(S, c, F) {
    const e = c.ext && c.ext[ID];
    const m = e ? (e.kette | 0) : 0;
    if (m <= 0) return;
    const cols = KETTEN[(m - 1) % KETTEN.length];
    const P = PS.Art.P;
    const xm = Math.round(F.bx + F.bw / 2), y0 = Math.round(F.bodyTop) + 1;   // die oberste Körperzeile deckt der Kopf
    // HD: fig.koerper.<b>.basteln:kette.<m>, Pivot = (xm, y0); Rumpfklasse b<bw>x<bh> (plan/04 §6.1)
    const n = ketteBild(F.bw, F.bh, ((m - 1) % KETTEN.length) + 1);
    if (n && hd(n)) { PS.Art.spr(n, xm, y0); return; }
    P(xm - 3, y0, cols[0]); P(xm - 2, y0 + 1, cols[1]); P(xm - 1, y0 + 2, cols[2]);
    P(xm, y0 + 2, cols[0]); P(xm + 1, y0 + 2, cols[2]); P(xm + 2, y0 + 1, cols[1]); P(xm + 3, y0, cols[0]);
    P(xm, y0 + 3, C.yellow);
  }
  function hatKette(c) { const e = c.ext && c.ext[ID]; return !!(e && (e.kette | 0) > 0); }
  // Frame-Name der Kette je Rumpfklasse und Muster (einmal gebaut, nicht in jedem Bild)
  const KETTE_BILD = {};
  function ketteBild(bw, bh, m) {
    if (!(bw > 0 && bh > 0)) return null;
    const k = bw * 1000 + bh * 10 + m;
    return KETTE_BILD[k] || (KETTE_BILD[k] = 'fig.koerper.b' + bw + 'x' + bh + '.' + L_KETTE + '.' + m);
  }

  // ---------------------------------------------------------------------------
  // Posen-Effekte (nur im angezeigten Ort, Zufall nur in der Logik)
  function knetFx(S, c, o) {
    puff(S, locOf(c), PT_KNETE, c.x + 4 * (c.dir || 1), c.y - 12, 2, { spread: 2, vy: -20, g: 140, life: 0.8, floor: c.y - 6, color: U.pick(KNETE_FARBEN) });
    if (U.chance(0.5)) PS.Sim.sfx(S_SQUISH, { volume: 0.45, pitch: U.rand(0.9, 1.1) });
  }
  function perlFx(S, c, o) {
    puff(S, locOf(c), PT_PERLE, c.x + 3, c.y - 14, 1, { spread: 2, vy: -24, g: 200, life: 0.8, floor: c.y, color: U.pick(PERLEN) });
    if (U.chance(0.6)) PS.Sim.sfx(S_BEAD, { volume: 0.4, pitch: U.rand(0.9, 1.15) });
  }
  function kartonFx(S, c, o) {
    const form = o && o.state ? (o.state.form | 0) : 0;
    const kind = form === 1 ? 'star' : form === 2 ? 'flower' : form === 3 ? 'note' : 'sparkle';
    puff(S, locOf(c), kind, c.x, c.y - 22, 1, { vy: -14, life: 1.2 });
    if (U.chance(0.35)) PS.Sim.say(c, 'happy', 2);
  }

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Malen & Basteln',
    requires: ['grundhaus'], optional: ['geld', 'gefuehle', 'charakter', 'miteinander', 'einrichten'],
    canDisable: true,

    types: {
      [T_RAHMEN]: {
        w: 20, h: 16, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        kiste: true,                    // Kram für die Spielzeugkiste des Kerns (plan/07 §1.2), trotz fehlendem Tag 'ding'
        state: { bild: 0 }, persist: ['bild'], tags: ['bild', 'deko', 'wand', 'basteln'],
        catalog: { group: 'basteln', order: 10, price: 1 },
        sprite: sprRahmen, spriteStates: RAHMEN_ARTEN, overlay: overRahmen,
        draw: drawRahmen,
        tap(S, o) { rahmenTipp(S, o); },
        receive(S, o, c) { return rahmenNimmt(S, o, c); },
      },
      [T_KNETE]: {
        w: 18, h: 12, movable: true, layer: PS.LAYER.FURN, place: 'beides',
        state: { form: 0, farbe: 0 }, persist: ['form', 'farbe'], tags: ['basteln', 'spielzeug', 'knete'], skill: 'basteln',
        catalog: { group: 'basteln', order: 20, price: 4 },
        sprite: sprKnete, spriteStates: FORM_NAMEN,
        draw: drawKnete,
        tap(S, o) { neueForm(S, o, null); },
        use: {
          need: 'fun', rate: 11, dur: 7, pose: P_KNETEN, slots: [3, 15], stages: GEHER, prefer: ['kind'], sfx: S_SQUISH,
          start(S, c) { PS.Feelings.cause(S, c, 'inspiriert', { staerke: 1, quelle: ID }); },
          end(S, c, o, interrupted) {
            if (interrupted) return;
            neueForm(S, o, c);
            PS.Feelings.cause(S, c, 'stolz', { staerke: 1, quelle: ID });
          },
        },
      },
      [T_PERLEN]: {
        w: 10, h: 10, movable: true, layer: PS.LAYER.SMALL, place: 'innen',
        tags: ['basteln', 'spielzeug', 'perlen'], skill: 'basteln',
        catalog: { group: 'basteln', order: 30, price: 3 },
        sprite: sprPerlen, spriteStates: ['zu', 'offen.0', 'offen.1'],
        draw: drawPerlen,
        tap(S, o) { perlenTipp(S, o); },
        use: {
          need: 'fun', rate: 10, dur: 6, pose: P_FAEDELN, slots: [5], stages: AB_KIND, sfx: S_BEAD,
          end(S, c, o, interrupted) { if (!interrupted) kette(S, c); },
        },
      },
      [T_KARTON]: {
        w: 20, h: 18, movable: true, layer: PS.LAYER.FURN, place: 'beides',
        state: { form: 0 }, persist: ['form'], tags: ['basteln', 'spielzeug', 'karton'], skill: 'basteln',
        catalog: { group: 'basteln', order: 40, price: 2 },
        sprite: sprKarton, spriteStates: KARTON_NAMEN.concat(['rakete.drin', 'auto.drin']),
        draw: drawKarton,
        tap(S, o) { kartonTipp(S, o); },
        use: {
          need: 'fun', rate: 13, dur: 8, pose: P_KARTON, slots: [10], sitY: 2, stages: KINDER, prefer: ['kind'], sfx: S_FOLD,
          appeal(S, c) { const st = PS.Life.stage(c); return st === 'kind' || st === 'kleinkind' ? 1.3 : 0.8; },
          start(S, c) { PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID }); },
        },
      },
    },

    // Belegungsplan: fester Wandplatz im Kinderzimmer zwischen Fenster (202–222) und Bild (252); der Platz ist
    // für basteln reserviert, deshalb ohne ifFree (das prüft in core-v2 auch Bodenmöbel, hier das Schaukelpferd).
    // Knetetisch, Perlenkasten und Pappkarton kommen nur über die Kiste (der Boden im Zuhause ist voll).
    placements: [
      { id: PL_RAHMEN, type: T_RAHMEN, loc: 'zuhause', level: 1, x: 232 },
    ],

    poses: {
      [P_KNETEN]: { face: 'happy', arms(t) { return Math.floor(t * 3) % 2 ? ARME_L : ARME_R; }, fx: { every: 1.4, run: knetFx } },
      [P_FAEDELN]: { face: 'happy', arms(t) { return Math.floor(t * 2) % 2 ? ARME_HOCH : ARME_R; }, fx: { every: 1.3, run: perlFx } },
      [P_KARTON]: {
        sitting: true, behind: true, face: 'happy',
        arms(t) { return Math.floor(t * 2) % 2 ? ARME_HOCH : ARME_UNTEN; },
        bob(t) { return Math.floor(t * 2) % 2 ? -1 : 0; },
        fx: { every: 1.6, run: kartonFx },
      },
      [P_STAUNEN]: { face: 'happy', arms(t) { return Math.floor(t * 1.5) % 2 ? ARME_HOCH : ARME_L; } },
      [P_HAENGEN]: { face: 'happy', arms() { return ARME_HOCH; } },
    },

    charLayers: [{ id: L_KETTE, z: 'koerper', when: hatKette, draw: drawKette }],

    items: {
      [I_BILD]: {
        sprite: SPR_BILD,                       // Pivot = Handpunkt (F.handR)
        draw(x, y) {
          if (hd(SPR_BILD)) { PS.Art.spr(SPR_BILD, x, y); return; }
          const R = PS.Art.R, P = PS.Art.P;
          R(x - 3, y - 6, 7, 6, HOLZ_D); R(x - 2, y - 5, 5, 4, PAPIER);
          P(x - 1, y - 4, C.red); R(x, y - 3, 2, 1, C.green); P(x + 1, y - 5, C.yellow);
        },
        wert: 3, objType: T_RAHMEN, stages: GEHER,
      },
    },

    particles: {
      // Bild je Farbe (Pivot = linke obere Ecke der Perle, Halbpixel), sonst Rechtecke wie bisher
      [PT_PERLE](A, p, x, y) {
        const i = PERLEN.indexOf(p.color);
        if (!ptBild(A, SPR_PERLE, i < 0 ? 4 : i, p)) { A.R(x, y, 2, 2, p.color || C.pink); A.P(x, y, C.white); }
      },
      [PT_KNETE](A, p, x, y) {
        const i = KNETE_FARBEN.indexOf(p.color);
        if (!ptBild(A, SPR_KNETE_PT, i < 0 ? 1 : i, p)) A.R(x, y, 2, 1, p.color || C.orange);
      },
      [PT_KLECKS](A, p, x, y) {
        const i = FARBEN.indexOf(p.color);
        if (!ptBild(A, SPR_KLECKS, i < 1 ? 4 : i - 1, p)) A.R(x, y, 2, 2, p.color || C.blue);
      },
    },

    icons: {
      [IC_PINSEL]: { rows: ['......w', '.....w.', '....w..', '...g...', '..rr...', '.rr....', 'r......'],
        pal: { w: HOLZ_D, g: C.grey, r: C.red } },
      [IC_KNETE]: { rows: ['.......', '..ppp..', '.ppppp.', 'pplpppp', 'ppppppp', '.ppppp.', '.......'],
        pal: { p: C.pink, l: FARBEN_L[7] } },
    },

    sounds: {
      [S_DAB](A, c, d, t, p, v) {   // Farbtupfer: weicher Tropfen, Tonhöhe je Topf
        A.N(c, d, t, { ft: 'bandpass', f: 1800 * p, q: 1.2, a: 0.003, r: 0.05, v: 0.12 * v });
        return A.T(c, d, t, { f: 523 * p, f2: 600 * p, gl: 0.06, a: 0.004, r: 0.16, v: 0.22 * v });
      },
      [S_SQUISH](A, c, d, t, p, v) {   // Knete quetschen
        A.N(c, d, t, { ft: 'lowpass', f: 700 * p, f2: 260 * p, gl: 0.16, a: 0.01, r: 0.16, v: 0.35 * v });
        return A.T(c, d, t + 0.02, { f: 240 * p, f2: 170 * p, gl: 0.12, a: 0.006, r: 0.12, v: 0.1 * v });
      },
      [S_BEAD](A, c, d, t, p, v) {   // Perlen klicken
        let end = t;
        for (let i = 0; i < 3; i++) end = A.T(c, d, t + i * 0.075, { w: 'triangle', f: (2100 + i * 260) * p, a: 0.002, r: 0.045, v: 0.1 * v });
        return end;
      },
      [S_FOLD](A, c, d, t, p, v) {   // Pappe und Papier rascheln
        A.N(c, d, t, { ft: 'bandpass', f: 1500 * p, f2: 900 * p, gl: 0.12, q: 0.9, a: 0.012, h: 0.04, r: 0.1, v: 0.3 * v });
        return A.N(c, d, t + 0.15, { ft: 'bandpass', f: 1100 * p, q: 0.9, a: 0.01, r: 0.12, v: 0.22 * v });
      },
      [S_DONE](A, c, d, t, p, v) {   // fertig: vier Töne aufwärts (C E G C)
        const n = [523, 659, 784, 1047];
        let end = t;
        for (let i = 0; i < 4; i++) end = A.T(c, d, t + i * 0.09, { f: n[i] * p, a: 0.004, r: i === 3 ? 0.45 : 0.18, v: 0.13 * v });
        return end;
      },
      [S_RUB](A, c, d, t, p, v) {   // Radier-Wolke
        return A.N(c, d, t, { ft: 'lowpass', f: 1300 * p, f2: 700 * p, gl: 0.2, a: 0.03, h: 0.04, r: 0.12, v: 0.3 * v });
      },
    },

    actions: {
      // Ein Bild an der Wand ansehen: Spaß und Inspiration
      [A_ANSCHAUEN]: {
        band: 'wunsch', stages: GEHER, cooldown: 300,
        plan(S, c, ctx) {
          if (!ctx || typeof ctx.nearest !== 'function' || (c.needs && c.needs.fun > 85)) return null;
          const o = ctx.nearest(c, istBildRahmen, { free: false });
          return o ? { score: TUNE.anschauen, target: o.id } : null;
        },
        run(S, c, plan) {
          const o = findObj(S, plan.target);
          if (!o) return false;
          return PS.Sim.walkTo(S, c, { loc: locOf(o), level: o.level, x: o.x + 10 }, { action: A_ANSCHAUEN, obj: o.id });
        },
        arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 3, pose: P_STAUNEN, action: A_ANSCHAUEN, data: { obj: goal.obj } }); },
        done(S, c, data, interrupted) {
          if (interrupted) return;
          if (c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + 8);
          PS.Feelings.cause(S, c, 'inspiriert', { staerke: 2, quelle: ID });
          const o = data && findObj(S, data.obj);
          if (o) { const r = rectOf(o); puff(S, locOf(o), 'heart', r.x + r.w / 2, r.y, 2, { vy: -12, life: 1.4 }); }
          PS.Sim.say(c, 'happy', 2);
        },
      },
      // Eigenes Bild aus der Hand an die Wand hängen
      [A_HAENGEN]: {
        band: 'wunsch', stages: GEHER, cooldown: 40,
        plan(S, c) {
          if (c.item !== I_BILD || rahmenImOrt(S, locOf(c)) >= RAHMEN_JE_ORT || haengPlatz(S, c) == null) return null;
          return { score: TUNE.haengen };
        },
        run(S, c) { return PS.Sim.busy(S, c, { dur: 1.6, pose: P_HAENGEN, action: A_HAENGEN, data: {} }) !== false; },
        done(S, c, data, interrupted) { if (!interrupted) aufhaengen(S, c); },
      },
      // Miteinander-Rad: zusammen kneten (nur auf Wunsch des Kindes)
      [A_ZUSAMMEN]: {
        band: 'wunsch', stages: GEHER, cooldown: 120,
        ring: { icon: IC_KNETE, on: 'char', minHerzen: 0, when: (S, a) => !!knetetischBei(S, a) },   // nur mit Knetetisch hier
        plan() { return null; },
        run(S, a, plan) {
          const b = plan && plan.target ? findChar(S, plan.target) : null;
          const best = knetetischBei(S, a);
          if (!best || !PS.Sim.Cmd.use(S, a, best)) return false;
          if (b) PS.Sim.Cmd.use(S, b, best);
          return true;
        },
      },
    },

    filters: {
      // Ab 3 Sternen „malen“ sind Bilder mehr wert (ohne charakter: Stufe 0, kein Zuschlag)
      itemValue(v, e) {
        if (!e || e.item !== I_BILD || !e.c) return v;
        return (PS.Skills.level(e.S, e.c, 'malen') | 0) >= 3 ? v + 2 : v;
      },
      aufraeumen: filterAufraeumen,    // Kern-Filter (plan/07 §1.2, 52-kiste.js)
    },

    tick(S) {
      const l = S._rahmenNeu;
      if (!l) return;
      S._rahmenNeu = null;
      for (let i = 0; i < l.length; i++) { const o = findObj(S, l[i]); if (o) rahmenBegrenzen(S, o); }
    },

    on: {
      activated() {
        const album = PS.Packs.api('album');
        if (album && album.seite) album.seite({ id: N('bilderbuch'), icon: IC_PINSEL, items: archivKacheln });
      },
      objectTapped(e) { if (istStaffelei(e.o)) oeffnen(e.S, null); },
      objectUseEnd(e) {
        if (e.interrupted || !istStaffelei(e.o)) return;
        figurMalt(e.S, e.c, e.o, e.t);
      },
      // Bild aus der Hand abgestellt (PS.Sim.putDown, z. B. weil die Figur etwas anderes bekommt): Der Kern legt
      // einen Rahmen mit o.state.itemData = { bild } an. Das Bild kommt hinein, der Rahmen an eine freie Wandstelle.
      // Danach (plan/07 §4): höchstens 6 Rahmen im Zuhause, der älteste geht in die Spielzeugkiste. Geprüft wird im
      // tick des Packs, nicht hier: addObject kann gerade aus PS.Kiste.raus kommen (kein rein mitten im raus).
      objectAdded(e) {
        const o = e.o;
        if (o.type !== T_RAHMEN) return;
        const x = o.state.itemData;
        if (x) {
          delete o.state.itemData;
          if (!o.state.bild && findBild(D(e.S), x.bild)) o.state.bild = x.bild;
          const room = zimmer(locOf(o), o.level, o.x + 10);
          const nx = room ? wandPlatz(e.S, locOf(o), o.level, room, o.x, o) : null;
          if (nx != null) o.x = nx;
        }
        if (PS.Kiste) (e.S._rahmenNeu || (e.S._rahmenNeu = [])).push(o.id);
      },
      beforeSave(e) {
        if (!MAL.auf) return;
        D(e.S).entwurf = hatInhalt(MAL.cells) ? enc(MAL.cells) : null;
      },
    },

    ui: {
      modes: {
        [M_ARCHIV]: { blocksWorld: true, down: archivDown, draw: archivDraw, exit() { archivId = 0; } },
        [M_MALEN]: {
          blocksWorld: true,
          enter(S) { malStart(S); PS.Sim.sfx(S_FOLD, { pitch: 1.2 }); },
          exit(S) { malEnde(S); },
          down(p) { return malDown(p); },
          move(p) { malMove(p); },
          up() { absetzen(); },
          draw(g, S, V) { malDraw(g, S, V); },
        },
      },
      parentMenu: [{
        id: N('bilderplatz'), label: 'Ältestes unaufgehängtes Kinderbild entfernen', order: 61, danger: true,
        confirm: 'Wirklich das älteste nicht verwendete Kinderbild entfernen? Vorher ggf. Spielstand sichern.',
        run(S) {
          const d = D(S), used = benutzt(S), b = d.bilder.find((b) => b.px != null && !used[b.id]);
          if (!b) return 'Kein unaufgehängtes Kinderbild vorhanden.';
          bildWeg(d, b.id);
          return 'Ein unaufgehängtes Kinderbild entfernt.';
        },
      }],
      settings: {
        figurenMalen: { label: 'Figuren malen an der Staffelei eigene Bilder', type: 'toggle', default: true },
      },
    },

    newGame(S) { start(S); },
    added(S) { start(S); },

    save: { sanitize(d, v, S) { return sanitize(d, S); } },

    api: {
      FARBEN, MOTIVE: FORMEN.length,
      bilder: (S) => D(S).bilder,
      bild: (S, id) => findBild(D(S), id),
      neuesBild, persoenlich, archivKacheln, zellen, enc, dec, istStaffelei, kette, oeffnen, aufhaengen,
      /** Malmodus ohne Oberfläche (Tests, andere Packs): start, tupfen, absetzen, fertig, ende, layout */
      malen: {
        start(S, ziel) { malStart(S, ziel === undefined ? null : ziel); },
        tupfen, absetzen, fertig, ende: malEnde, layout,
        zellen: () => MAL.cells,
        offen: () => MAL.auf,
        ziel: () => MAL.ziel,
      },
      figurMalt,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
