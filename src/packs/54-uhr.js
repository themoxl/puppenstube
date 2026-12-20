// Pack „Uhr & Zeittempo“ (54-uhr, Welle 1a, Größe S). Plan: 01 §3 Block 1, 02 §4.13/§4.16/§4.22, 03 §4.6, §5.10.
//
// Tut:
//   - Anzeige oben Mitte (ui.hud, KW11, 32 px): analoge Pixeluhr 15×15 ohne Ziffern (Zeiger aus festen
//     Pixel-Tabellen, Minutenzeiger in 5-Minuten-Schritten), rechts daneben Sonne oder Mond und ein 5×5-Tempo-
//     zeichen (▶ normal, ▶▶ schnell, ‖ Pause; gelb hinterlegt, wenn nicht normal). Darunter (mit Luft zum Zifferblatt)
//     7 Wochenperlen in Regenbogenfarben, Samstag und Sonntag als Herzen (zu Hause). Die heutige Perle hat einen
//     Ring und hüpft, am Morgen eines neuen Tages funkelt sie stattdessen. Kalenderbildchen (Torte, Fest …) aus `wetter` ersetzen ihre Perle.
//   - Uhr antippen: Tempo normal → schnell (×3, Eltern: ×2) → angehalten → normal (PS.Time.set, KW8), dazu
//     clock_fast / clock_pause / clock_tick und ein kurzes Wackeln. Angehalten steht nur die Spielzeit;
//     Antippen, Tragen, Animationen und Töne laufen weiter.
//   - Wanduhr (10×12, Wand 36, startet in der Küche): dieselbe Zeit, Pendel (steht in der Pause still).
//     Antippen: Pendel schwingt, Glockenspiel, jedes Antippen einen Ton höher (C-Dur-Pentatonik, Durchwechseln),
//     Schallwellen und Noten; oben angekommen funkelt es.
//   - Standuhr (12×34, Möbelkiste): dieselbe Zeit, großes Pendel, tiefer Gong. Kleinkind und Kind-Figur
//     verstecken sich darin (use, Pose hidden); durchs Pendelfenster blinzeln zwei Äuglein, danach Kichern.
//   - Morgens und abends schlagen sichtbare Uhren einmal (abschaltbar). Erwachsene ziehen morgens die Uhren auf
//     (Aktion uhr:aufziehen, Band wunsch, einmal je Spieltag und Uhr).
//   - Elternmenü: „Welcher Tag ist heute?“ (Spieltag, Wochentag, Uhrzeit, Jahreszeit, Tempo als Text),
//     „Spieltempo wieder normal“. Einstellungen: Kind darf das Tempo wechseln, Schnell = ×3/×2, Uhren schlagen.
//
// Bietet (PS.Packs.api('uhr')): uhrzeit(S) (= PS.Cal.time), wochentag(S), tempo(S), tempoWeiter(S) → neues
//   Tempo, anstossen(S, o) (Uhr-Objekt schwingen lassen), heute(S) (Text für Eltern). Eigene Ereignisse: keine,
//   der Kern sendet speedChanged.
// Nutzt: PS.Cal.time/weekday/isWorkday/daylight/season, PS.Time.set/speed, PS.Settings, PS.Feelings (neutral
//   ohne gefuehle), Ereignisse dayStart, nightStart, speedChanged; optional PS.Packs.api('wetter').bildchen(S, tag)
//   → Name, den ein Pack über wetter.markiere gesetzt hat (z. B. 'party:torte'; der Wortteil torte, geschenk,
//   stern oder fest zählt, Unbekanntes wird eine Torte) | { rows: [5×5], pal } | null für die Kalenderbildchen.
// Daten: keine in S.ext. Wanduhr und Standuhr merken in o.state.aufgezogen (persist) den Spieltag, an dem sie
//   aufgezogen wurden. Laufzeit: S._uhr (Wackeln, neuer Tag), o._stoss (Pendelschwung), o._ton (Tonleiter).
// Offene Kern-Wünsche: `ifFree` prüft Wandsachen nur gegen Wandsachen mit überlappender Höhe (Entscheidung 5,
//   core/pflege). Auf core-v2 entfällt die Küchenuhr über dem Herd noch; sie bleibt über die Möbelkiste da.
// HD (plan/04 §5, Blatt src/packs/54-uhr/art/uhr.json, Generator art-src/uhr.mjs):
//   - Wanduhr/Standuhr: sprite wählt das Pendelbild (Ausschlag −2…2 → .pendel.0–4 bzw. .zu/.offen.0–4, in Ruhe das
//     Grundbild), overlay setzt die Zeiger (<typ>.zeiger.std/min.0–11, Nabe auf dem Pivot) und bei der Standuhr
//     die Äuglein (.augen, beim Blinzeln .augen.zu). draw bleibt als Rückfall bis H3.
//   - Anzeige: ui.uhr:* (Zifferblatt, Zeiger, Tempo, Band, Perlen, Ring, Herzen, Bildchen, Funkeln), Sonne/Mond über
//     A.icon (icon.uhr:sonne/mond). Bildchen sind 7×9 HD-px und passen in den Platz eines Tages (keine Balken, wenn
//     mehrere Tage eins haben). Ohne Bilder (Seite fehlt) zeichnet der alte Code. Fremde Bildchen { rows, pal }
//     aus wetter bleiben Code (A.map).
//   - Partikel uhr:klang: p.uhr:klang (frameTag, gespiegelt bei vx < 0), sonst 3 Rechtecke wie bisher.
//   - Symbole: icon.uhr:* nimmt A.icon von selbst; PS.R.icons ({ rows, pal }) bleibt Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;

  const ID = 'uhr';
  const WANDUHR = ID + ':wanduhr', STANDUHR = ID + ':standuhr';
  const TICK = ID + ':clock_tick', CHIME = ID + ':clock_chime', FAST = ID + ':clock_fast';
  const PAUSE = ID + ':clock_pause', GONG = ID + ':clock_gong';      // Töne englisch, thema_ding (03 §4.3)
  const KLANG = ID + ':klang';                                       // Partikel: Schallwelle
  const AUFZIEHEN = ID + ':aufziehen';                               // Aktion und Pose
  const HUD_W = 32;
  const TUNE = { aufziehen: 22 };

  // Farben (einmal berechnet, nie pro Bild)
  const CREME = C.white, AKTIV = '#fff3b0', GOLD = C.yellow, GOLD_D = '#d9a93a', WELLE = '#c99a45';
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_H = C.woodLight;
  const STAND = U.mix(C.wood, C.red, 0.18), STAND_D = U.mix(STAND, C.ink, 0.3), STAND_H = U.mix(STAND, C.white, 0.3);
  const FENSTER = U.mix(C.woodDark, C.ink, 0.35), FENSTER_H = U.mix(FENSTER, C.white, 0.2);
  const PERLEN = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple, C.pink];
  const PERLEN_H = PERLEN.map((c) => U.mix(c, C.white, 0.55));
  const PERL_X = [0, 4, 8, 12, 16, 20, 25];                         // Mo–Fr 3×3, Sa/So Herzen 5×4 (Herz an Herz)
  const PENTA = [1, 1.125, 1.25, 1.5, 1.667];                       // C D E G A
  const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const JAHRESZEIT = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };

  // ---------------------------------------------------------------------------
  // Pixelbilder als waagerechte Läufe: [dx, dy, länge, farbe, …]; beim Laden gebaut, beim Zeichnen nur R()
  function laeufe(rows, pal) {
    const out = [];
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        let n = 1;
        while (x + n < row.length && row[x + n] === ch) n++;
        if (pal[ch]) out.push(x, y, n, pal[ch]);
        x += n;
      }
    }
    return out;
  }
  function malen(rr, x, y) {
    for (let i = 0; i < rr.length; i += 4) R(x + rr[i], y + rr[i + 1], rr[i + 2], 1, rr[i + 3]);
  }

  // Zifferblatt 15×15 (03 §5.10): Umriss ink, Fläche creme, 4 Hauptstriche 2 px ink, 8 Nebenpunkte inkSoft
  const BLATT_ROWS = [
    '.....kkkkk.....',
    '...kkwwwwwkk...',
    '..kwwwwkwwwwk..',
    '.kwwswwkwwswwk.',
    '.kwswwwwwwwswk.',
    'kwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwk',
    'kwkkwwwwwwwkkwk',
    'kwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwk',
    '.kwswwwwwwwswk.',
    '.kwwswwkwwswwk.',
    '..kwwwwkwwwwk..',
    '...kkwwwwwkk...',
    '.....kkkkk.....',
  ];
  const SONNE_ROWS = ['o..o..o', '..yyy..', '.yyyyy.', 'oywyyyo', '.yyyyy.', '..yyy..', 'o..o..o'];
  const MOND_ROWS = ['..yyy..', '.ywy..w', 'yyy....', 'yyy....', 'yyy..w.', '.yyy...', '..yyy..'];
  const UHR_ROWS = ['..kkk..', '.kwwwk.', 'kwwkwwk', 'kwwkkwk', 'kwwwwwk', '.kwwwk.', '..kkk..'];
  const BLATT = laeufe(BLATT_ROWS, { k: C.ink, w: CREME, s: C.inkSoft });
  const SONNE = laeufe(SONNE_ROWS, { y: C.yellow, o: C.orange, w: AKTIV });
  const MOND = laeufe(MOND_ROWS, { y: C.yellow, w: AKTIV });
  // Tempozeichen 5×5
  const G_NORMAL = laeufe(['.k...', '.kk..', '.kkk.', '.kk..', '.k...'], { k: C.ink });
  const G_SCHNELL = laeufe(['k.k..', 'kkkk.', 'kkkkk', 'kkkk.', 'k.k..'], { k: C.ink });
  const G_PAUSE = laeufe(['.k.k.', '.k.k.', '.k.k.', '.k.k.', '.k.k.'], { k: C.ink });
  // Wochenend-Herzen 5×4 und Ring 7×6 für heute
  const HERZ_ROWS = ['cc.cc', 'cwccc', '.ccc.', '..c..'];
  const HERZ = [laeufe(HERZ_ROWS, { c: PERLEN[5], w: PERLEN_H[5] }), laeufe(HERZ_ROWS, { c: PERLEN[6], w: PERLEN_H[6] })];
  const HERZ_RING = laeufe(['.kk.kk.', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...'], { k: C.ink });
  // Kalenderbildchen 5×5 (ersetzen ihre Perle)
  const BILDER = {
    torte: laeufe(['.y.y.', '.r.r.', 'ppppp', 'wwwww', 'ppppp'], { y: C.yellow, r: C.red, p: C.pink, w: '#fbe8ab' }),
    fest: laeufe(['.rr..', 'rwrr.', 'rrrr.', '.rr..', '..k..'], { r: C.red, w: '#ffb3ad', k: C.inkSoft }),
    geschenk: laeufe(['.y.y.', 'bbybb', 'yyyyy', 'bbybb', 'bbybb'], { y: C.yellow, b: C.blue }),
    stern: laeufe(['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.'], { y: C.yellow, w: AKTIV }),
  };

  // Unbewegte Bilder über sprite() (Kern speichert sie zwischen, 02 §4.4)
  const S_BLATT = A.sprite('uhr:blatt', 15, 15, (x, y) => malen(BLATT, x, y));
  const S_SONNE = A.sprite('uhr:sonne', 7, 7, (x, y) => malen(SONNE, x, y));
  const S_MOND = A.sprite('uhr:mond', 7, 7, (x, y) => malen(MOND, x, y));

  // ---------------------------------------------------------------------------
  // HD-Frame-Namen (plan/04 §2.3), einmal gebaut: beim Zeichnen nur nachschlagen, nichts zusammensetzen
  const reihe = (pre, n) => { const out = []; for (let i = 0; i < n; i++) out.push(pre + i); return out; };
  const F_WAND = reihe(WANDUHR + '.pendel.', 5);                     // Ausschlag d + 2
  const F_STAND_ZU = reihe(STANDUHR + '.zu.', 5), F_STAND_OFFEN = reihe(STANDUHR + '.offen.', 5);
  const F_AUGEN = STANDUHR + '.augen', F_AUGEN_ZU = STANDUHR + '.augen.zu';
  const F_WAND_H = reihe(WANDUHR + '.zeiger.std.', 12), F_WAND_M = reihe(WANDUHR + '.zeiger.min.', 12);
  const F_STAND_H = reihe(STANDUHR + '.zeiger.std.', 12), F_STAND_M = reihe(STANDUHR + '.zeiger.min.', 12);
  const F_HUD_H = reihe('ui.uhr:zeiger.std.', 12), F_HUD_M = reihe('ui.uhr:zeiger.min.', 12);
  const F_BLATT = 'ui.uhr:blatt', F_BAND = 'ui.uhr:band', F_RING = 'ui.uhr:ring', F_HERZRING = 'ui.uhr:herzring';
  const F_TEMPO = ['ui.uhr:tempo.pause', 'ui.uhr:tempo.normal', 'ui.uhr:tempo.schnell'];   // angehalten, normal, schnell
  const F_PERLE = reihe('ui.uhr:perle.', 5), F_HERZ = reihe('ui.uhr:herz.', 2), F_FUNKEL = 'ui.uhr:funkel';
  const F_BILD = { torte: 'ui.uhr:bild.torte', fest: 'ui.uhr:bild.fest', geschenk: 'ui.uhr:bild.geschenk', stern: 'ui.uhr:bild.stern' };
  const F_KLANG = 'p.' + KLANG;                                      // frameTag p.uhr:klang (.0–1)
  /** Gibt es die Bilder der Anzeige (Seite dekodiert)? Sonst zeichnet der alte Code. */
  const hudHD = () => !!PS.Sprites && PS.Sprites.drawable(F_BLATT);

  // ---------------------------------------------------------------------------
  // Zeiger: je Länge 12 feste Pixel-Linien (0 = 12 Uhr, im Uhrzeigersinn), symmetrisch gerundet
  const rnd = (v) => (v < 0 ? -Math.round(-v) : Math.round(v));
  const glatt = (v) => Math.round(v * 1e6) / 1e6;                  // 3·sin 30° = 1,4999… → 1,5
  function zeigerTabelle(len) {
    const out = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, ex = rnd(glatt(len * Math.sin(a))), ey = -rnd(glatt(len * Math.cos(a)));
      const n = Math.max(Math.abs(ex), Math.abs(ey)), px = [];
      for (let k = 1; k <= n; k++) px.push(rnd((ex * k) / n), rnd((ey * k) / n));
      out.push(px);
    }
    return out;
  }
  const Z_HUD_H = zeigerTabelle(3), Z_HUD_M = zeigerTabelle(5);       // Anzeige: 3 px ink, 5 px rot
  const Z_WAND_H = zeigerTabelle(2), Z_WAND_M = zeigerTabelle(3);     // Wanduhr: 2 / 3 px
  const Z_STAND_H = zeigerTabelle(3), Z_STAND_M = zeigerTabelle(4);   // Standuhr: 3 / 4 px
  function zeiger(tab, i, cx, cy, col) {
    const px = tab[i];
    for (let k = 0; k < px.length; k += 2) P(cx + px[k], cy + px[k + 1], col);
  }

  // Uhrzeit aus dem Kern (PS.Cal.time), zwischengespeichert je clock-Wert: Zeichnen legt nichts neu an
  let zClock = NaN, zH = 7, zM = 0;
  function zeit(S) {
    if (S.clock !== zClock) {
      const t = PS.Cal.time(S);
      zH = t.h; zM = t.m; zClock = S.clock;
    }
  }
  function zeigerPaar(cx, cy, th, tm) {
    zeiger(th, zH % 12, cx, cy, C.ink);
    zeiger(tm, Math.floor(zM / 5) % 12, cx, cy, C.red);
    P(cx, cy, C.red);
  }

  // ---------------------------------------------------------------------------
  // Tempo (KW8): normal → schnell → angehalten → normal
  const tempo = (S) => PS.Time.speed(S);
  const schnell = () => (String(PS.Settings.get(ID, 'schnell')) === '2' ? 2 : 3);
  function tempoWeiter(S) {
    const jetzt = tempo(S);
    const neu = jetzt === 1 ? schnell() : jetzt === 0 ? 1 : 0;
    PS.Time.set(S, neu);
    return neu;
  }
  function laufzeit(S) { return S._uhr || (S._uhr = { tippT: -99, neuT: -99, wechselT: -99 }); }

  function hudTap(S) {
    laufzeit(S).tippT = S.time;
    if (PS.Settings.get(ID, 'kindTempo') === false) { PS.Sim.sfx(TICK); return; }   // kein „Nein“: nur Tick
    const neu = tempoWeiter(S);
    PS.Sim.sfx(neu === 0 ? PAUSE : neu > 1 ? FAST : TICK);
  }

  // Anzeige oben Mitte, Platz 32 px: Sonne y-1, Zifferblatt y…y+14, Band y+17…y+22. Darunter hüpft die heutige Perle
  // höchstens bis y+16, so bleibt unter der Uhr immer 1 px Luft (03 §5.10 nennt 31×21; mit Hüpfen und Luft sind es 32×24)
  const BAND_Y = 18;                                                 // Perlenzeile relativ zu y; Band ab BAND_Y - 1
  function hudDraw(Art, S, V, x, y) {
    zeit(S);
    const u = S._uhr;
    const seit = u ? S.time - Math.max(u.tippT, u.wechselT) : 99;
    const ox = x + 1 + (seit < 0.4 ? rnd(Math.sin(seit * 40)) : 0);   // kurz wackeln nach dem Antippen
    const sp = tempo(S);
    if (hudHD()) {                                 // HD: dieselben Plätze, Bilder statt Rechtecke
      A.spr(F_BLATT, ox + 2, y, false, 'oben');
      A.spr(F_HUD_H[zH % 12], ox + 9, y + 7);      // Zeiger: Pivot = Nabe
      A.spr(F_HUD_M[Math.floor(zM / 5) % 12], ox + 9, y + 7);
      A.icon(PS.Cal.daylight(S) >= 0.5 ? ID + ':sonne' : ID + ':mond', ox + 20, y - 1);
      A.spr(F_TEMPO[sp === 0 ? 0 : sp > 1 ? 2 : 1], ox + 19, y + 6, false, 'oben');
      perlen(S, x, ox, y + BAND_Y, u, true);
      return;
    }
    S_BLATT.draw(ox + 2, y);
    zeigerPaar(ox + 9, y + 7, Z_HUD_H, Z_HUD_M);
    (PS.Cal.daylight(S) >= 0.5 ? S_SONNE : S_MOND).draw(ox + 20, y - 1);
    box(ox + 19, y + 6, 9, 9, sp === 1 ? CREME : AKTIV);             // 1 px Rand um das Zeichen, sonst liest es sich als „|▶“
    malen(sp === 0 ? G_PAUSE : sp > 1 ? G_SCHNELL : G_NORMAL, ox + 21, y + 8);
    perlen(S, x, ox, y + BAND_Y, u, false);
  }

  function perlen(S, x, ox, by, u, hd) {
    if (hd) A.spr(F_BAND, x, by - 1, false, 'oben');   // Band 32×6 (lesbar auf Himmel und Nacht)
    else {
      R(x, by - 1, HUD_W, 1, C.inkSoft);            // Band hinter den Perlen (lesbar auf Himmel und Nacht)
      R(x, by, HUD_W, 4, CREME);
      R(x, by + 4, HUD_W, 1, C.inkSoft);
    }
    const wd = PS.Cal.weekday(S);
    const neu = !!u && S.time - u.neuT < 2.5;
    const hop = !neu && Math.abs(Math.sin(S.time * 4)) > 0.5 ? 1 : 0;   // beim Funkeln still: Funkeln bleibt unter der Uhr
    const w = PS.Packs.api('wetter');
    const mitBild = !!w && typeof w.bildchen === 'function';
    const tag0 = (S.day || 0) - wd;
    for (let i = 0; i < 7; i++) {
      const bx = ox + PERL_X[i], heute = i === wd, yy = heute ? by - hop : by;
      const bild = mitBild ? w.bildchen(S, tag0 + i) : null;
      if (bild) bildchen(bild, i, bx, yy, hd);
      else if (i < 5) {
        if (hd) {
          if (heute) A.spr(F_RING, bx - 1, yy - 1, false, 'oben');
          A.spr(F_PERLE[i], bx, yy, false, 'oben');
        } else {
          if (heute) R(bx - 1, yy - 1, 5, 5, C.ink);
          R(bx, yy, 3, 3, PERLEN[i]);
          P(bx, yy, PERLEN_H[i]);
        }
      } else if (hd) {
        if (heute) A.spr(F_HERZRING, bx - 1, yy - 1, false, 'oben');
        A.spr(F_HERZ[i - 5], bx, yy, false, 'oben');
      } else {
        if (heute) malen(HERZ_RING, bx - 1, yy - 1);
        malen(HERZ[i - 5], bx, yy);
      }
      if (heute && neu && Math.floor(S.time * 4) % 2 === 0) {   // neuer Tag: zwei Funkelpunkte, ≤ 2 Hz
        const fx = bx + (i < 5 ? 3 : 5);
        // HD: Funkeln 3×3, Pivot = Mitte; auf die Perlenecke gesetzt, damit unter der Uhr 1 px Luft bleibt
        if (hd) { A.spr(F_FUNKEL, bx - 1, yy - 0.5); A.spr(F_FUNKEL, fx, yy - 0.5); }
        else { P(bx - 1, yy - 2, GOLD); P(fx, yy - 2, GOLD); }
      }
    }
  }

  // wetter liefert Namen, die andere Packs gesetzt haben (z. B. 'party:torte', 'feste:stern'); wie im Wandkalender
  // von wetter zählt der Wortteil, Unbekanntes wird eine Torte. Eigene Bilder { rows, pal } höchstens 5×5 (Rest fällt weg).
  const hasOwn = Object.prototype.hasOwnProperty;
  function bildArt(b) {
    if (hasOwn.call(BILDER, b)) return b;
    return b.indexOf('geschenk') >= 0 ? 'geschenk' : b.indexOf('stern') >= 0 ? 'stern'
      : b.indexOf('fest') >= 0 || b.indexOf('ballon') >= 0 ? 'fest' : 'torte';
  }
  // Platz je Tag: Mo–Fr 4 px (Perle 3 + 1 Luft), Sa/So je 5 px. HD-Bildchen sind 3,5×4,5 (7×9 HD-px) und stehen
  // bündig auf der Perle bzw. 0,5 px eingerückt im Herz: so bleibt zwischen zwei Tagen immer Luft, auch wenn jeder
  // Tag eins hat, und das erste hält Abstand zum Rand des Bands. Die alten 5×5-Bilder stehen wie bisher.
  function bildchen(b, i, bx, yy, hd) {
    const x = i < 5 ? bx - 1 : bx, y = yy - 1;
    if (typeof b === 'string') {
      const art = bildArt(b);
      if (hd) A.spr(F_BILD[art], i < 5 ? bx : bx + 0.5, yy - 0.5, false, 'oben');
      else malen(BILDER[art], x, y);
    } else if (b && b.rows && b.pal) {                 // fremdes Bildchen { rows, pal }: bleibt Code
      for (let j = 0; j < 5 && j < b.rows.length; j++) {
        const row = String(b.rows[j]);
        for (let i = 0; i < 5 && i < row.length; i++) if (b.pal[row[i]]) P(x + i, y + j, b.pal[row[i]]);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Wanduhr und Standuhr
  const istUhr = (o) => o.type === WANDUHR || o.type === STANDUHR;
  const rechteck = (o) => PS.Loc.of(o).objRect(o);

  // Pendelausschlag in px: normal ±2 (sin(t*3)), schnell flotter, in der Pause still; angestoßen schwingt es immer
  function pendel(S, o) {
    const sp = tempo(S), gestossen = S.time - (o._stoss || -99) < 2.5;
    if (sp === 0 && !gestossen) return 0;
    return rnd(Math.sin(S.time * (gestossen || sp > 1 ? 6 : 3)) * 2);
  }

  /** Uhr schwingen lassen: Pendel, Schallwellen (ohne Ton; den spielt der Aufrufer). */
  function anstossen(S, o) {
    if (!o) return;
    o._stoss = S.time;
    const r = rechteck(o), cx = r.x + r.w / 2, y = r.y + (o.type === STANDUHR ? 6 : 4);
    PS.Sim.puff(S, o.loc, KLANG, cx - r.w / 2 - 2, y, 1, { vx: -16, vy: -4, life: 0.9 });
    PS.Sim.puff(S, o.loc, KLANG, cx + r.w / 2 + 2, y, 1, { vx: 16, vy: -4, life: 0.9 });
  }

  function wanduhrTap(S, o, r) {
    r = r || rechteck(o);
    const n = (((o._ton | 0) + 1) % 5 + 5) % 5;         // Durchwechseln: jedes Antippen einen Ton höher
    o._ton = n;
    o.state.wiggle = 0.6;
    anstossen(S, o);
    PS.Sim.sfx(CHIME, { pitch: PENTA[n], at: o });
    PS.Sim.puff(S, o.loc, 'note', r.x + r.w / 2, r.y - 2, 1, { vy: -16, life: 1.4 });
    if (n === 4) PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y + 2, 6, { spread: 7 });   // Tonleiter oben
  }

  function standuhrTap(S, o, r) {
    r = r || rechteck(o);
    o.state.wiggle = 0.4;
    anstossen(S, o);
    PS.Sim.sfx(GONG, { at: o });
    PS.Sim.puff(S, o.loc, 'note', r.x + r.w / 2, r.y - 2, 2, { vy: -14, life: 1.5 });
    if (o.occ && o.occ[0]) {                              // da versteckt sich wer: Tür springt auf, Kichern
      o.state.open = 1.5;
      PS.Sim.sfx('giggle', { at: o });
      PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y + 18, 5, { spread: 5 });
    }
  }

  // Wanduhr 10×12: Holzgehäuse, Zifferblatt 7×7, Pendelfenster unten
  function wanduhrDraw(x, y, w, h, s, S, o) {
    zeit(S);
    box(x, y, 10, 12, HOLZ);
    R(x + 1, y + 1, 8, 1, HOLZ_H);                       // Lichtkante oben
    R(x + 8, y + 2, 1, 9, HOLZ_D);                       // Schattenseite rechts
    R(x + 2, y + 1, 5, 7, CREME); R(x + 1, y + 2, 7, 5, CREME);   // Zifferblatt mit abgeschnittenen Ecken
    P(x + 4, y + 1, C.inkSoft); P(x + 7, y + 4, C.inkSoft); P(x + 4, y + 7, C.inkSoft); P(x + 1, y + 4, C.inkSoft);
    zeigerPaar(x + 4, y + 4, Z_WAND_H, Z_WAND_M);
    R(x + 2, y + 8, 6, 3, FENSTER);                      // Pendelfenster
    const d = pendel(S, o);
    P(x + 4 + rnd(d / 2), y + 8, GOLD_D);
    R(x + 4 + d, y + 9, 2, 2, GOLD);
    P(x + 4 + d, y + 9, AKTIV);
  }

  // Standuhr 12×34: Kopf mit Zifferblatt 9×9, Rumpf mit Pendelfenster (Tür), Sockel
  function standuhrDraw(x, y, w, h, s, S, o) {
    zeit(S);
    R(x + 2, y, 8, 1, C.ink);                            // Krone
    P(x + 5, y - 1, GOLD_D); P(x + 6, y - 1, GOLD_D);
    box(x, y + 1, 12, 12, STAND);                        // Kopf
    R(x + 1, y + 2, 10, 1, STAND_H);
    R(x + 10, y + 3, 1, 9, STAND_D);
    R(x + 3, y + 2, 5, 9, CREME); R(x + 2, y + 3, 7, 7, CREME); R(x + 1, y + 4, 9, 5, CREME);   // Zifferblatt
    P(x + 5, y + 3, C.inkSoft); P(x + 8, y + 6, C.inkSoft); P(x + 5, y + 9, C.inkSoft); P(x + 2, y + 6, C.inkSoft);
    zeigerPaar(x + 5, y + 6, Z_STAND_H, Z_STAND_M);
    box(x + 1, y + 12, 10, 19, STAND);                   // Rumpf
    R(x + 2, y + 13, 8, 1, STAND_H);
    R(x + 9, y + 14, 1, 16, STAND_D);
    const offen = s.open > 0;
    R(x + 3, y + 14, 6, 13, FENSTER);                    // Pendelfenster
    if (!offen) P(x + 3, y + 14, FENSTER_H);
    const d = pendel(S, o);
    R(x + 5 + rnd(d * 0.4), y + 14, 1, 5, GOLD_D);       // Pendelstange in zwei Stücken (kein Drehen)
    R(x + 5 + rnd(d * 0.8), y + 19, 1, 4, GOLD_D);
    R(x + 5 + d, y + 23, 2, 3, GOLD);
    P(x + 5 + d, y + 23, AKTIV);
    if (o.occ && o.occ[0] && Math.floor(S.time * 1.5) % 4 !== 0) {   // versteckt: zwei Äuglein blinzeln
      R(x + 4, y + 16, 1, 1, CREME); R(x + 7, y + 16, 1, 1, CREME);
    }
    if (offen) R(x + 10, y + 13, 2, 17, STAND_D);        // Tür aufgeklappt
    box(x, y + 31, 12, 3, STAND_D);                      // Sockel
  }

  // HD (plan/04 §5.4): Gehäuse mit Pendel als Bild, Zeiger und Äuglein als Overlay-Bilder
  const ausschlag = (S, o) => U.clamp(pendel(S, o), -2, 2) + 2;   // Bildindex 0–4, Ruhe = 2
  function wanduhrSprite(o, S) {
    const i = ausschlag(S, o);
    return i === 2 ? WANDUHR : F_WAND[i];
  }
  function standuhrSprite(o, S) {
    const i = ausschlag(S, o);
    if (o.state.open > 0) return F_STAND_OFFEN[i];
    return i === 2 ? STANDUHR : F_STAND_ZU[i];
  }
  // Zeiger wie zeigerPaar: erst Stunde, dann Minute (rote Nabe obenauf), Pivot = linke obere Ecke der Nabe
  function zeigerBilder(fh, fm, cx, cy) {
    A.spr(fh[zH % 12], cx, cy);
    A.spr(fm[Math.floor(zM / 5) % 12], cx, cy);
  }
  function wanduhrOverlay(x, y, w, h, s, S) {
    zeit(S);
    zeigerBilder(F_WAND_H, F_WAND_M, x + 4, y + 4);
  }
  function standuhrOverlay(x, y, w, h, s, S, o) {
    zeit(S);
    zeigerBilder(F_STAND_H, F_STAND_M, x + 5, y + 6);
    if (o.occ && o.occ[0]) A.spr(Math.floor(S.time * 1.5) % 4 !== 0 ? F_AUGEN : F_AUGEN_ZU, x, y + h);   // gleicher Anker wie der Typ
  }

  // ---------------------------------------------------------------------------
  // Morgens und abends: sichtbare Uhren schlagen einmal (ein Ton, auch bei mehreren Uhren)
  function schlagen(S) {
    if (PS.Settings.get(ID, 'schlagen') === false) return;
    let ton = false, n = 0;
    for (const o of S.objects) {
      if (!istUhr(o) || o.held || n >= 3) continue;
      if (!PS.Sim.isVisible(S, o.loc || PS.Loc.home)) continue;
      n++;
      anstossen(S, o);
      if (!ton) { PS.Sim.sfx(o.type === STANDUHR ? GONG : CHIME, { at: o, volume: 0.8 }); ton = true; }
    }
  }

  function zwei(n) { return n < 10 ? '0' + n : String(n); }
  /** Text für das Elternmenü: Spieltag, Wochentag, Uhrzeit, Jahreszeit, Tempo. */
  function heute(S) {
    const t = PS.Cal.time(S), sp = tempo(S);
    return 'Spieltag ' + ((S.day || 0) + 1) + ', ' + TAGE[PS.Cal.weekday(S)] + (PS.Cal.isWorkday(S) ? '' : ' (Wochenende)') +
      ', ' + t.h + ':' + zwei(t.m) + ' Uhr, ' + (JAHRESZEIT[PS.Cal.season(S)] || PS.Cal.season(S)) + '. Tempo: ' +
      (sp === 0 ? 'angehalten' : sp === 1 ? 'normal' : sp + '-mal so schnell') + '.';
  }

  // ---------------------------------------------------------------------------
  // Töne (03 §4.6): Uhr ≤ 0,15 Spitze, weicher Einsatz, kurz
  function glocke(Au, c, d, t, f, v, r) {
    Au.T(c, d, t, { f: f * 2, a: 0.003, r: r * 0.4, v: v * 0.22 });
    Au.T(c, d, t, { f: f * 3, a: 0.002, r: r * 0.18, v: v * 0.08 });
    return Au.T(c, d, t, { f, a: 0.004, r, v });
  }
  const AUF = [523, 659, 784], AB = [784, 659, 523];
  const ARME = [0, 1];                // Pose aufziehen: [links, rechts], 1 = hoch (fest, nichts pro Bild anlegen)
  function dreiTon(Au, c, d, t, p, v, fs) {
    let e = t;
    for (let i = 0; i < 3; i++) e = Au.T(c, d, t + i * 0.08, { f: fs[i] * p, a: 0.004, r: 0.09, v: 0.22 * v });
    return e;
  }

  PS.Packs.register({
    id: ID, version: 1, title: 'Uhr & Zeittempo',
    coreApi: 2,
    requires: ['grundhaus'], optional: ['wetter'], canDisable: true,

    types: {
      [WANDUHR]: {
        w: 10, h: 12, wall: 36, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        state: { aufgezogen: -1 }, persist: ['aufgezogen'], tags: ['uhr', 'wand', 'deko'],
        catalog: { group: 'deko', order: 40, price: 4 },
        sprite: wanduhrSprite,
        overlay: wanduhrOverlay,
        draw: wanduhrDraw,                // Rückfall (Mischbetrieb), entfällt in H3
        tap: wanduhrTap,
      },
      [STANDUHR]: {
        w: 12, h: 34, movable: true, layer: PS.LAYER.TALL, place: 'innen',
        state: { aufgezogen: -1 }, persist: ['aufgezogen'], resetOnLoad: { open: 0 }, tags: ['uhr', 'deko', 'verstecken'],
        catalog: { group: 'deko', order: 41, price: 9 },
        sprite: standuhrSprite,
        overlay: standuhrOverlay,
        draw: standuhrDraw,               // Rückfall (Mischbetrieb), entfällt in H3
        tap: standuhrTap,
        use: {                        // Verstecken (Kleinkind, Kind-Figur): Tür auf, hinein, kichernd heraus
          ads: { fun: 9 }, dur: 4, pose: 'hidden', slots: [6], stages: ['kleinkind', 'kind'], sfx: 'door', open: 1.5,
          appeal() { return 0.8; },
          end(S, c, o, interrupted) {
            o.state.open = 1.5;
            if (interrupted) return;
            const r = rechteck(o);
            PS.Sim.sfx('giggle', { at: o });
            PS.Sim.puff(S, o.loc, 'sparkle', r.x + r.w / 2, r.y + 18, 5, { spread: 5 });
            PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
          },
        },
      },
    },

    placements: [
      { id: ID + ':kuechenuhr', type: WANDUHR, loc: 'zuhause', level: 0, x: 66, ifFree: true },   // über dem Herd (64–82), links der Rezepttafel
    ],

    poses: {
      [AUFZIEHEN]: { arms() { return ARME; }, bob() { return 0; }, face: 'happy' },   // rechte Hand oben am Schlüssel
    },

    actions: {
      [AUFZIEHEN]: {                  // Erwachsene ziehen morgens die Uhr auf: hingehen, drehen, sie schlägt
        band: 'wunsch', stages: ['teen', 'erwachsen', 'senior'], cooldown: 240,
        plan(S, c, ctx) {
          if (ctx.phase !== 'morgen') return null;
          const tag = S.day || 0;
          const o = ctx.nearest(c, (x) => istUhr(x) && !x.held && x.state.aufgezogen !== tag, { free: false });
          return o ? { score: TUNE.aufziehen, target: o.id } : null;
        },
        run(S, c, plan) {
          const o = PS.Sim.findObj(S, plan.target);
          return !!o && PS.Sim.walkTo(S, c, o, { action: AUFZIEHEN, obj: plan.target }) !== false;
        },
        arrive(S, c, goal) {
          PS.Sim.busy(S, c, { dur: 2.5, pose: AUFZIEHEN, action: AUFZIEHEN, data: { obj: goal.obj } });
          PS.Sim.sfx(TICK, { at: c, pitch: 0.9 });
        },
        done(S, c, data, interrupted) {
          const o = data ? PS.Sim.findObj(S, data.obj) : null;
          if (!o || interrupted) return;
          o.state.aufgezogen = S.day || 0;
          anstossen(S, o);
          PS.Sim.sfx(o.type === STANDUHR ? GONG : CHIME, { at: o });
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
        },
      },
    },

    particles: {
      [KLANG](Au, p, x, y) {          // Schallwelle „)“ bzw. „(“ in Flugrichtung, 3 Rechtecke
        const Sp = PS.Sprites, n = Sp ? Sp.anim(F_KLANG, p.t) : null;
        if (n && Sp.drawable(n)) {    // HD: Bild nach rechts, gespiegelt nach links; Pivot = Mitte der Kante
          A.spr(n, Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, p.vx < 0);
          return;
        }
        const d = p.vx < 0 ? -1 : 1;
        R(x, y - 1, 1, 3, WELLE); P(x - d, y - 2, WELLE); P(x - d, y + 2, WELLE);
      },
    },

    icons: {
      [ID + ':sonne']: { rows: SONNE_ROWS, pal: { y: C.yellow, o: C.orange, w: AKTIV } },
      [ID + ':mond']: { rows: MOND_ROWS, pal: { y: C.yellow, w: AKTIV } },
      [ID + ':uhr']: { rows: UHR_ROWS, pal: { k: C.ink, w: CREME } },
    },

    sounds: {
      [TICK](Au, c, d, t, p, v) {     // Holz-Tick, 0,05 s
        Au.N(c, d, t, { ft: 'bandpass', f: 2600 * p, q: 4, a: 0.003, r: 0.035, v: 0.3 * v });
        return Au.T(c, d, t, { w: 'triangle', f: 1500 * p, f2: 1000 * p, gl: 0.03, a: 0.002, r: 0.045, v: 0.14 * v });
      },
      [CHIME](Au, c, d, t, p, v) {    // 2 weiche Glockentöne
        glocke(Au, c, d, t, 784 * p, 0.2 * v, 0.8);
        return glocke(Au, c, d, t + 0.3, 659 * p, 0.2 * v, 0.9);
      },
      [FAST](Au, c, d, t, p, v) { return dreiTon(Au, c, d, t, p, v, AUF); },      // 3 Töne steigend
      [PAUSE](Au, c, d, t, p, v) { return dreiTon(Au, c, d, t, p, v, AB); },      // 3 Töne fallend
      [GONG](Au, c, d, t, p, v) {     // Standuhr: tiefer, weicher Doppelschlag
        glocke(Au, c, d, t, 392 * p, 0.22 * v, 1.2);
        return glocke(Au, c, d, t + 0.5, 294 * p, 0.22 * v, 1.4);
      },
    },

    on: {
      dayStart(e) { laufzeit(e.S).neuT = e.S.time; schlagen(e.S); },
      nightStart(e) { schlagen(e.S); },
      speedChanged(e) { laufzeit(e.S).wechselT = e.S.time; },
    },

    ui: {
      hud: [{ id: ID + ':anzeige', area: 'mitte', w: HUD_W, order: 10, draw: hudDraw, tap(S) { hudTap(S); } }],
      parentMenu: [
        { id: ID + ':heute', label: 'Uhr: Welcher Tag ist heute?', order: 30, run(S) { return heute(S); } },
        { id: ID + ':normal', label: 'Uhr: Spieltempo wieder normal', order: 31,
          run(S) { PS.Time.set(S, 1); return 'Das Spiel läuft wieder normal schnell.'; } },
      ],
      settings: {
        kindTempo: { label: 'Uhr: Kind darf das Tempo wechseln (Uhr antippen)', type: 'toggle', default: true },
        schnell: { label: 'Uhr: „Schnell“ heißt', type: 'choice',
          choices: [['3', 'dreimal so schnell'], ['2', 'doppelt so schnell']], default: '3' },
        schlagen: { label: 'Uhr: Uhren schlagen morgens und abends', type: 'toggle', default: true },
      },
    },

    api: {
      uhrzeit: (S) => PS.Cal.time(S),
      wochentag: (S) => PS.Cal.weekday(S),
      tempo, tempoWeiter, anstossen, heute,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
