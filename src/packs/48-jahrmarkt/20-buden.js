// Pack „Jahrmarkt“, Teil 3: Fahrgeschäfte, Buden, Preise (02 §4.2/§4.5/§4.8), ihre Posen und die Aufstellung (§4.3).
// Jedes Ding hat ein Antippen ohne Figur mit Bild und Ton, die meisten ein Benutzen mit Figur.
// Drehen ohne Drehen (03 §1.1): Karussell-Figuren gleiten über sin/cos, das Riesenrad läuft über eine Tabelle mit
// 48 festen Pixelpositionen. Animation hängt an S.time und Laufzeitfeldern in o.state (_ph, _sp, _bis, _ft), nie am
// Zufall. type.tick zählt die Drehung weiter; ohne _ph (Kontaktbogen, Vorschau) rechnet das Bild mit S.time.
// HD (plan/04 §5.4, H2 Teil 2): Jeder Typ hat sprite (Frames aus art/jahrmarkt.json, Namen nach §2.3). Fahrgeschäfte
// zeichnen im Stand (Phase 0) ihr Standbild, in Fahrt das Gerüst als sprite und die bewegten Teile im overlay
// (Karussell: Stangen und Figuren, Riesenrad: Rad je Stellung % 8 und 6 Körbe, Autoscooter: 3 Wagen, Entenangeln:
// 5 Enten), an denselben Punkten wie die alte draw. Posen-Overlays über A.spr. draw bleibt als Rückfall (Bild fehlt
// oder lädt noch), wird in H3 gelöscht.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'jahrmarkt', ORT = 'jahrmarkt';
  const N = (k) => ID + ':' + k;
  const DEF = PS.Packs.def(ID) || {};
  const API = DEF.api || {}, TUNE = DEF.tune || {};
  const TYP = API.TYP || {};
  const SND = {
    musik: N('carousel_music'), glocke: N('wheel_chime'), watte: N('floss_whirr'), quietsch: N('balloon_squeak'),
    ente: N('duck_squeak'), preis: N('prize_ding'), stups: N('bumper_boing'), dosen: N('can_clatter'), wurf: N('ball_throw'),
    fanfare: N('gate_fanfare'),
  };
  const POSE = {
    reiten: N('reiten'), gondel: N('gondel'), scooter: N('scooter'), angeln: N('angeln'), werfen: N('werfen'),
    kaufen: N('kaufen'), sitzen: N('sitzen'),
  };
  const PT = { watte: N('watte'), ball: N('softball'), tropfen: N('tropfen') };
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind'];

  // ---------------------------------------------------------------------------
  // Farben (einmal gemischt)
  const INK = C.ink, WHITE = C.white, RED = C.red, RED_D = U.mix(C.red, C.ink, 0.3);
  const GOLD = C.yellow, GOLD_D = '#d9a93a', GLANZ = '#fff3b0', LAMPE = '#ffe9a8';
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const METAL = C.greyDark, METAL_L = C.grey;
  const PINK = C.pink, PINK_L = U.mix(C.pink, C.white, 0.5), PINK_D = U.mix(C.pink, C.ink, 0.25);
  const BLUE = C.blue, BLUE_L = U.mix(C.blue, C.white, 0.4);
  const TEAL = C.teal, TEAL_L = U.mix(C.teal, C.white, 0.75);
  const GLAS = C.glass, GRAU_L = C.greyLight;
  const WATER = '#7fc8f0', WATER_L = '#cfefff';
  const BAHN = U.mix(C.purple, C.white, 0.55), BAHN_L = U.mix(C.purple, C.white, 0.75), GUMMI = U.mix(C.greyDark, C.purple, 0.3);
  const SPEICHE = U.mix(C.grey, C.white, 0.35);
  const RED_L = U.mix(C.red, C.white, 0.4), BRAUN_L = U.mix(C.brown, C.white, 0.4);
  const dunkel = (c) => U.mix(c, C.ink, 0.28), hell = (c) => U.mix(c, C.white, 0.4);
  // Karussell: Pferd, Auto, Pferd (je hell/dunkel für vorne/hinten)
  const KARU = [
    { auto: false, col: WHITE, d: dunkel(WHITE), mae: GOLD },
    { auto: true, col: TEAL, d: dunkel(TEAL), mae: GOLD },
    { auto: false, col: U.mix(C.blue, C.white, 0.55), d: dunkel(U.mix(C.blue, C.white, 0.55)), mae: C.pink },
  ];
  const GONDEL = [C.red, C.yellow, C.teal, C.purple, C.orange, C.green];
  const GONDEL_L = GONDEL.map(hell);
  const WAGEN = [C.red, C.blue, C.green], WAGEN_L = WAGEN.map(hell), WAGEN_D = WAGEN.map(dunkel);
  const DOSE = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple];
  const LAMPION = [C.red, C.yellow, C.pink, C.teal, C.orange];
  const LAMPION_AN = LAMPION.map((c) => U.mix(c, '#ffe9a8', 0.55));
  const WIMPEL = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple];

  // ---------------------------------------------------------------------------
  // Helfer (ohne Allokation, für Bild und Logik)
  const AN = { x: 0, y: 0 };                          // wiederverwendet: anchor liefert ohne neues Objekt
  const boden = (o) => PS.Loc.of(o).floorY(o.level);
  const ortVon = (o) => (o && o.loc) || PS.Loc.home;
  const sichtbar = (S, o) => PS.Sim.isVisible(S, ortVon(o));
  function ton(S, o, name, opts) { if (sichtbar(S, o)) PS.Sim.sfx(name, opts); }
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts); }
  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + Math.floor(r.w / 2) };
  }
  function besetzt(o) {
    const occ = o && o.occ;
    if (!occ) return false;
    for (let i = 0; i < occ.length; i++) if (occ[i]) return true;
    return false;
  }
  const laeuft = (S, s, o) => (typeof s._bis === 'number' && s._bis > S.time) || besetzt(o);
  // Drehwinkel-Zeit (Sekunden Fahrt): aus type.tick, sonst aus S.time
  const phase = (S, s, o) => (typeof s._ph === 'number' ? s._ph : laeuft(S, s, o) ? S.time : 0);
  // type.tick: Fahrt sanft an- und auslaufen lassen (Tempo 0..1), Zeit weiterzählen
  function drehTick(S, o, dt) {
    const s = o.state;
    const ziel = laeuft(S, s, o) ? 1 : 0;
    s._sp = U.approach(typeof s._sp === 'number' ? s._sp : 0, ziel, dt * 0.6);
    s._ph = ((typeof s._ph === 'number' ? s._ph : 0) + dt * s._sp) % 4800;
  }
  const useT = (c) => (c.use && typeof c.use.t === 'number' ? c.use.t : 0);
  const slotOf = (c) => (c.use && c.use.slot) || 0;
  const daten = (S) => (API.daten ? API.daten(S) : {});
  const leseDaten = (S) => (S.ext && S.ext[ID]) || null;    // im Bild nur lesen, nie anlegen

  // HD-Bilder (plan/04 §5): Frame eines Tags zur Zeit t; Bild zeichnen, wenn es da ist (sonst false → alter Code)
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const bild = (name, x, y, flip) => !!PS.Sprites && PS.Sprites.drawable(name) && A.spr(name, x, y, flip);
  const reihe = (pre, n) => { const out = []; for (let i = 0; i < n; i++) out.push(pre + i); return out; };

  // Lust auf Fahrgeschäfte: Regen und späte Stunde weniger, Erwachsene etwas weniger als Kinder
  function lust(S, c) {
    let f = 1;
    const w = PS.Env.weather(S);
    if (w === 'regen') f *= 0.35;
    else if (w === 'schnee') f *= 0.7;
    if (PS.Cal.daylight(S) < 0.4) f *= 0.5;
    const st = PS.Life.stage(c);
    if (st === 'erwachsen' || st === 'senior') f *= 0.6;
    return f;
  }
  // Fahrt beginnt (Münze, falls Geld an) und endet (Freude, Zähler, Ereignis)
  function fahrtStart(S, c, o) { if (API.bezahlen) API.bezahlen(S, c, TUNE.preisFahrt, o, o.type); }
  function fahrtEnde(S, c, o, interrupted) {
    if (interrupted) return;
    const d = daten(S);
    if (typeof d.fahrten === 'number') d.fahrten = Math.min(1e6, d.fahrten + 1);
    PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
    PS.emit(N('fahrt'), { S, c, o });
  }

  // ---------------------------------------------------------------------------
  // Karussell 56×72: gestreiftes Dach in drei Stufen, Volant mit Lämpchen, Mittelsäule, Plattform. So hoch, dass auch
  // eine sitzende große Figur unter das Dach passt. Drei Figuren (Pferd, Auto, Pferd) gleiten über sin(Winkel) vorbei;
  // hintere sind dunkler und zuerst gezeichnet.
  const KARU_R = 19, KARU_W = 1.4;
  function karuWinkel(ph, i) { return ph * KARU_W + i * 2.0944; }
  function karuFigur(x, y, i, a, lauf) {
    const f = KARU[i];
    const sx = x + 28 + Math.round(Math.sin(a) * KARU_R);
    const hinten = Math.cos(a) < 0, dir = Math.cos(a) >= 0 ? 1 : -1;
    const bob = lauf ? Math.round(Math.sin(a * 2) * 1.5) : 0;
    const col = hinten ? f.d : f.col;
    R(sx, y + 24, 1, 42, GOLD_D);                                      // Stange
    if (f.auto) {
      const by = y + 57 + bob;
      box(sx - 6, by, 12, 6, col);
      R(dir > 0 ? sx + 1 : sx - 4, by + 1, 3, 2, GLAS);
      R(sx - 5, by + 6, 3, 2, INK); R(sx + 2, by + 6, 3, 2, INK);
      P(dir > 0 ? sx + 5 : sx - 6, by + 3, GLANZ);
    } else {
      const by = y + 56 + bob;
      box(sx - 5, by, 10, 5, col);
      box(dir > 0 ? sx + 3 : sx - 7, by - 4, 4, 5, col);
      R(dir > 0 ? sx + 3 : sx - 4, by - 4, 1, 4, f.mae);
      P(dir > 0 ? sx + 5 : sx - 5, by - 3, INK);
      R(sx - 4, by + 5, 1, 3, INK); R(sx + 3, by + 5, 1, 3, INK);
      R(dir > 0 ? sx - 6 : sx + 5, by + 1, 1, 3, f.mae);
      R(sx - 2, by, 4, 2, RED);
    }
  }
  function drawKarussell(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const cx = x + 28, lauf = laeuft(S, s, o), ph = phase(S, s, o);
    // Dach
    R(cx, y, 1, 12, GOLD_D); R(cx + 1, y, 7, 4, RED);
    box(cx - 9, y + 12, 18, 4, RED); R(cx - 4, y + 13, 3, 2, WHITE); R(cx + 2, y + 13, 3, 2, WHITE);
    box(cx - 17, y + 15, 34, 4, RED);
    for (let i = 0; i < 4; i++) R(cx - 14 + i * 8, y + 16, 4, 2, WHITE);
    box(x, y + 18, 56, 5, RED);
    for (let i = 0; i < 6; i++) R(x + 5 + i * 8, y + 19, 4, 3, WHITE);
    for (let i = 0; i < 6; i++) R(x + 4 + i * 8, y + 23, 6, 1, i % 2 ? WHITE : RED_D);
    for (let i = 0; i < 6; i++) P(x + 7 + i * 8, y + 24, LAMPE);
    // Säule und Plattform
    R(cx - 1, y + 24, 3, 43, GOLD); R(cx - 1, y + 24, 1, 43, GLANZ);
    box(x + 1, y + 66, 54, 6, WOOD); R(x + 2, y + 67, 52, 1, WOOD_L);
    for (let i = 0; i < 3; i++) R(x + 10 + i * 16, y + 69, 6, 2, i === 1 ? BLUE : GOLD);
    // Figuren: erst die hinteren, dann die vorderen
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 3; i++) {
        const a = karuWinkel(ph, i);
        if ((Math.cos(a) < 0) === (pass === 0)) karuFigur(x, y, i, a, lauf);
      }
    }
  }
  // HD: Standbild in Phase 0, sonst Dach/Säule/Plattform (.leer) und je Figur Stange + Figur (.hinten dunkler, nach
  // links). Pivot der Figur = (sx, y+56+bob) wie karuFigur, Stange oben an (sx, y+24). ≤ 7 Bilder.
  const KARU_F = { leer: TYP.karussell + '.leer', stange: TYP.karussell + '.stange',
    vorn: reihe(TYP.karussell + '.figur.', 3), hinten: reihe(TYP.karussell + '.figur.', 3).map((n) => n + '.hinten') };
  function karuSprite(o, S) { return phase(S, o.state, o) === 0 ? TYP.karussell : KARU_F.leer; }
  function karuOverlay(x, y, w, h, s, S, o) {
    const ph = phase(S, s, o);
    if (ph === 0) return;                               // Standbild zeigt die Figuren schon
    const lauf = laeuft(S, s, o);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 3; i++) {
        const a = karuWinkel(ph, i), hinten = Math.cos(a) < 0;
        if (hinten !== (pass === 0)) continue;
        const sx = x + 28 + Math.round(Math.sin(a) * KARU_R);
        const bob = lauf ? Math.round(Math.sin(a * 2) * 1.5) : 0;
        bild(KARU_F.stange, sx, y + 24);
        bild(hinten ? KARU_F.hinten[i] : KARU_F.vorn[i], sx, y + 56 + bob);
      }
    }
  }
  // Reiter: Platz 0 auf dem ersten Pferd, Platz 1 im Auto
  function karuAnchor(S, c, o) {
    const i = slotOf(c) === 1 ? 1 : 0;
    const a = karuWinkel(phase(S, o.state, o), i);
    const top = boden(o) - 72;
    AN.x = o.x + 28 + Math.round(Math.sin(a) * KARU_R);
    AN.y = top + (i === 1 ? 59 : 57) + Math.round(Math.sin(a * 2) * 1.5);
    return AN;
  }
  function karuTap(S, o, r) {
    o.state._bis = S.time + 6;
    ton(S, o, SND.musik);
    puff(S, o, 'note', r.cx, r.y + 4, 3, { spread: 14, vy: -16 });
  }

  // ---------------------------------------------------------------------------
  // Riesenrad 68×86: geschlossener Kranz (Mittelpunkt-Kreis, 52 Striche), 6 Speichen und 6 Körbe aus einer Tabelle
  // mit 48 Stellungen, Hub, gerades A-Gestell mit Querstrebe, Sockel. Eine Runde dauert 16 s (3 Stellungen je Sekunde).
  const RAD = 28, STELL = 48;
  const POS_X = [], POS_Y = [], SP = [], RIM = [];
  for (let k = 0; k < STELL; k++) {
    const a = (k / STELL) * Math.PI * 2;
    POS_X.push(Math.round(Math.cos(a) * RAD)); POS_Y.push(Math.round(Math.sin(a) * RAD));
    for (const r of [11, 21]) SP.push(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r));
  }
  // Kranz: Pixel des Mittelpunkt-Kreises, oben/unten zu waagrechten, seitlich zu senkrechten Strichen zusammengefasst
  (function () {
    const px = {};
    for (let x = RAD, y = 0, e = 1 - RAD; x >= y;) {
      for (const p of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) px[p[0] + ',' + p[1]] = p;
      y++;
      if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; }
    }
    const zeilen = {}, spalten = {};
    for (const k in px) {
      const a = px[k][0], b = px[k][1];
      if (Math.abs(b) >= Math.abs(a)) (zeilen[b] = zeilen[b] || []).push(a); else (spalten[a] = spalten[a] || []).push(b);
    }
    const laeufe = (tab, quer) => {
      for (const k in tab) {
        const v = tab[k].sort((p, q) => p - q);
        for (let i = 0, s0 = v[0]; i < v.length; i++) {
          if (i + 1 < v.length && v[i + 1] === v[i] + 1) continue;
          if (quer) RIM.push(s0, +k, v[i] - s0 + 1, 1); else RIM.push(+k, s0, 1, v[i] - s0 + 1);
          s0 = v[i + 1];
        }
      }
    };
    laeufe(zeilen, true); laeufe(spalten, false);
  })();
  const RIM_COL = '#e07fae';
  const radSchritt = (ph) => Math.floor(ph * 3) % STELL;
  function drawRiesenrad(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const cx = x + 34, cy = y + 32, st = radSchritt(phase(S, s, o));
    // A-Gestell vom Hub zum Sockel (hinter dem Rad), mit Querstrebe
    for (let j = 0; j < 10; j++) {
      const dx = Math.round(j * 1.5);
      R(cx - 3 - dx, y + 32 + j * 5, 2, 5, WOOD_D);
      R(cx + 2 + dx, y + 32 + j * 5, 2, 5, WOOD_D);
    }
    R(cx - 10, y + 63, 21, 1, WOOD_D);
    box(cx - 25, y + 81, 50, 5, BLUE); R(cx - 24, y + 82, 48, 1, BLUE_L);
    // Kranz und Speichen
    for (let i = 0; i < RIM.length; i += 4) R(cx + RIM[i], cy + RIM[i + 1], RIM[i + 2], RIM[i + 3], RIM_COL);
    for (let g = 0; g < 6; g++) {
      const k = (st + g * 8) % STELL;
      for (let j = 0; j < 2; j++) P(cx + SP[k * 4 + j * 2], cy + SP[k * 4 + j * 2 + 1], SPEICHE);
    }
    box(cx - 2, cy - 2, 5, 5, GOLD);
    // Körbe hängen immer gerade nach unten
    for (let g = 0; g < 6; g++) {
      const k = (st + g * 8) % STELL;
      const gx = cx + POS_X[k], gy = cy + POS_Y[k];
      R(gx, gy, 1, 3, METAL);
      R(gx - 5, gy + 3, 11, 6, GONDEL[g]);
      R(gx - 4, gy + 4, 9, 1, GONDEL_L[g]);
    }
  }
  // HD: Standbild (Stellung 0) in Phase 0, sonst Gestell als sprite, darüber Rad der Stellung st % 8 (Speichen
  // wiederholen sich alle 8 Stellungen) und 6 Körbe, Pivot = Aufhängung (gx, gy). ≤ 8 Bilder.
  const RAD_F = { gestell: TYP.riesenrad + '.gestell', rad: reihe(TYP.riesenrad + '.rad.', 8), korb: reihe(TYP.riesenrad + '.korb.', 6) };
  function radSprite(o, S) { return phase(S, o.state, o) === 0 ? TYP.riesenrad : RAD_F.gestell; }
  function radOverlay(x, y, w, h, s, S, o) {
    const ph = phase(S, s, o);
    if (ph === 0) return;
    const cx = x + 34, cy = y + 32, st = radSchritt(ph);
    bild(RAD_F.rad[st % 8], x, y + h);
    for (let g = 0; g < 6; g++) {
      const k = (st + g * 8) % STELL;
      bild(RAD_F.korb[g], cx + POS_X[k], cy + POS_Y[k]);
    }
  }
  // Mitfahrer: Platz 0 im Korb 0, Platz 1 im Korb 3 (gegenüber)
  function radKorb(S, o, slot) {
    const st = radSchritt(phase(S, o.state, o));
    return (st + (slot === 1 ? 3 : 0) * 8) % STELL;
  }
  function radAnchor(S, c, o) {
    const k = radKorb(S, o, slotOf(c));
    const top = boden(o) - 86;
    AN.x = o.x + 34 + POS_X[k];
    AN.y = top + 32 + POS_Y[k] + 9;
    return AN;
  }
  function radTap(S, o, r) {
    o.state._bis = S.time + 4;
    ton(S, o, SND.glocke);
    puff(S, o, 'sparkle', r.cx, r.y + 2, 4, { spread: 10 });
  }

  // ---------------------------------------------------------------------------
  // Autoscooter 76×52: Bahn mit Gummikante, Dach mit Wimpeln, drei runde Wagen ohne Lenkrad (Entscheidung 17, 03 §6.1:
  // kein Kind am Steuer). Sie fahren von selbst wie ein Kinderkarussell: hinten eine hohe Lehne, vorn zwei freundliche
  // Lichtaugen. Wagen 0 und 1 fahren aufeinander zu und stupsen sich sanft an (genau berühren, nie durchdringen);
  // Wagen 2 kurvt in der hinteren Reihe.
  function wagenX(i, ph) {
    if (i === 0) return 4 + Math.round(10 * (1 - Math.cos(ph * 1.6)));
    if (i === 1) return 58 - Math.round(10 * (1 - Math.cos(ph * 1.6)));
    return 22 + Math.round(16 * Math.sin(ph * 0.9));
  }
  const stups = (ph) => (1 - Math.cos(ph * 1.6)) > 1.85;
  function drawWagen(x, y, i, ph) {
    const hop = i < 2 && stups(ph) ? 1 : 0, hinten = i === 2 ? 3 : 0;
    const wx = x + wagenX(i, ph), wy = y + 39 - hop - hinten;
    const col = i === 2 ? WAGEN_D[i] : WAGEN[i], vorn = i === 1 ? 0 : 1;    // Wagen 1 fährt nach links
    R(wx + 7, y + 10, 1, wy - y - 10, METAL);
    R(vorn ? wx + 1 : wx + 10, wy - 3, 3, 3, WAGEN_D[i]);                  // Lehne hinten
    box(wx, wy, 14, 7, col);
    R(wx + 1, wy + 1, 12, 1, WAGEN_L[i]);
    P(vorn ? wx + 10 : wx + 1, wy + 3, GLANZ); P(vorn ? wx + 12 : wx + 3, wy + 3, GLANZ);   // Lichtaugen vorn
    R(wx, wy + 5, 14, 2, GUMMI);
  }
  function drawScooter(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const ph = phase(S, s, o);
    box(x, y + 46, 76, 6, BAHN); R(x + 1, y + 47, 74, 1, BAHN_L);
    for (let i = 0; i < 6; i++) R(x + 4 + i * 12, y + 49, 6, 2, GOLD);
    R(x + 1, y + 10, 2, 36, METAL); R(x + 73, y + 10, 2, 36, METAL);
    box(x + 27, y, 22, 8, BLUE); R(x + 32, y + 3, 12, 2, GOLD);
    box(x, y + 7, 76, 4, BLUE);
    for (let i = 0; i < 6; i++) {
      const px = x + 7 + i * 11, flat = s.open > 0 && Math.floor(S.time * 4 + i) % 2 ? 1 : 0;
      R(px, y + 11, 5, 2, WIMPEL[i]); R(px + 1 + flat, y + 13, 3 - flat, 1, WIMPEL[i]); P(px + 2, y + 14, WIMPEL[i]);
    }
    for (let i = 0; i < 4; i++) P(x + 11 + i * 18, y + 8, LAMPE);
    drawWagen(x, y, 2, ph);
    drawWagen(x, y, 0, ph);
    drawWagen(x, y, 1, ph);
  }
  // HD: Standbild in Phase 0 ohne Antippen, sonst Bahn (Wimpel flattern bei s.open: Tag .bahn.offen) und die Wagen
  // 2, 0, 1 (Bild 14×36 ab y+10 mit Stromstange; Wagen 2 ist im Bild schon 3 höher), unten links (x+wagenX, y+46-hop).
  const SCOOT_F = { bahn: TYP.scooter + '.bahn', offen: TYP.scooter + '.bahn.offen', wagen: reihe(TYP.scooter + '.wagen.', 3) };
  const WAGEN_REIHE = [2, 0, 1];
  const scooterStill = (S, s, o) => phase(S, s, o) === 0 && !(s.open > 0);
  function scooterSprite(o, S) {
    const s = o.state;
    if (scooterStill(S, s, o)) return TYP.scooter;
    return s.open > 0 ? anim(SCOOT_F.offen, S.time) : SCOOT_F.bahn;
  }
  function scooterOverlay(x, y, w, h, s, S, o) {
    if (scooterStill(S, s, o)) return;
    const ph = phase(S, s, o), hop = stups(ph) ? 1 : 0;
    for (let k = 0; k < 3; k++) {
      const i = WAGEN_REIHE[k];
      bild(SCOOT_F.wagen[i], x + wagenX(i, ph), y + 46 - (i < 2 ? hop : 0));
    }
  }
  function scooterAnchor(S, c, o) {
    const i = slotOf(c) === 1 ? 1 : 0, ph = phase(S, o.state, o);
    const top = boden(o) - 52;
    AN.x = o.x + wagenX(i, ph) + 7;
    AN.y = top + 42 - (stups(ph) ? 1 : 0);
    return AN;
  }
  // Beim Anstupsen Sternchen und Boing (nur sichtbar und nur, wenn die Bahn läuft)
  function scooterTick(S, o, dt) {
    const s = o.state, vor = typeof s._ph === 'number' ? s._ph : 0;
    drehTick(S, o, dt);
    if (!stups(vor) && stups(s._ph) && s._sp > 0.3 && sichtbar(S, o)) {
      const r = rechteck(o);
      PS.Sim.puff(S, ortVon(o), 'star', r.x + 38, r.y + 38, 2, { spread: 4, vy: -18 });
      PS.Sim.sfx(SND.stups, { volume: 0.6, pitch: U.rand(0.92, 1.08) });
      if (besetzt(o) && U.chance(0.5)) PS.Sim.sfx('giggle', { volume: 0.6 });
    }
  }
  function scooterTap(S, o, r) {
    o.state._bis = S.time + 5;
    o.state.open = 1.6;
    ton(S, o, SND.stups);
    PS.Sim.later(S, 0.2, 'giggle', { volume: 0.7, at: ortVon(o) });
    puff(S, o, 'star', r.cx, r.y + 36, 3, { spread: 10, vy: -18 });
  }

  // ---------------------------------------------------------------------------
  // Zuckerwatte 30×34: rosa Markise, Bild einer Watte auf dem Dach, Maschine mit wachsender Wolke, drei Stäbe im
  // Ständer. Die Wolke zeigt die nächste Farbe (Antippen wechselt sie, Durchwechseln).
  function drawWatte(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const d = leseDaten(S), sorten = API.WATTE || [];
    const n = sorten.length || 1, cur = sorten[(d && d.watte ? d.watte : 0) % n];
    const col = cur ? cur.col : PINK, gross = s.open > 0 ? 2 : 0;
    R(x + 12, y, 6, 3, PINK); P(x + 13, y + 1, PINK_L); R(x + 14, y + 3, 1, 1, WHITE);
    box(x, y + 4, 30, 5, PINK);
    for (let i = 0; i < 3; i++) R(x + 4 + i * 8, y + 5, 4, 3, WHITE);
    for (let i = 0; i < 5; i++) R(x + 1 + i * 6, y + 9, 4, 1, i % 2 ? PINK_D : PINK);
    R(x + 1, y + 9, 2, 13, WOOD_D); R(x + 27, y + 9, 2, 13, WOOD_D);
    // Maschine
    box(x + 4, y + 17, 10, 5, GRAU_L);
    R(x + 6 - gross, y + 13 - gross, 6 + gross * 2, 4 + gross, col);
    P(x + 7 - gross, y + 14 - gross, WHITE);
    if (s.open > 0) { const k = Math.floor(S.time * 6) % 2; P(x + 5 + k * 7, y + 16, WHITE); }
    // Ständer mit drei Watte-Stäben
    R(x + 17, y + 20, 10, 2, WOOD);
    for (let i = 0; i < n && i < 3; i++) {
      const sx = x + 18 + i * 3;
      R(sx + 1, y + 17, 1, 3, WHITE);
      R(sx, y + 14, 3, 3, sorten[i].col);
    }
    // Theke
    R(x, y + 21, 30, 2, WOOD);
    box(x, y + 22, 30, 12, WHITE);
    for (let i = 0; i < 4; i++) R(x + 3 + i * 7, y + 23, 3, 10, PINK);
  }
  // HD: Wolke in der nächsten Sorte (rosa, .v1 blau, .v2 gelb), bei s.open groß mit Flusen (Tag …an)
  const WATTE_F = [TYP.watte, TYP.watte + '.v1', TYP.watte + '.v2'];
  const WATTE_AN = WATTE_F.map((n) => n + '.an');
  function watteSprite(o, S) {
    const d = leseDaten(S), n = (API.WATTE || []).length || 1;
    const v = ((d && d.watte ? d.watte : 0) % n) % WATTE_F.length;
    return o.state.open > 0 ? anim(WATTE_AN[v], S.time) : WATTE_F[v];
  }
  function watteTap(S, o, r) {
    const d = daten(S), n = (API.WATTE || []).length || 1;
    d.watte = ((d.watte || 0) + 1) % n;
    const cur = (API.WATTE || [])[d.watte];
    o.state.open = 1.6;
    ton(S, o, SND.watte);
    puff(S, o, PT.watte, r.x + 9, r.y + 13, 4, { spread: 4, vy: -14, color: cur ? cur.col : null });
  }

  // ---------------------------------------------------------------------------
  // Ballonwagen 26×46: Wagen mit Rädern und Griff, Stange, Querholz, sechs Ballons, die leise wippen.
  // Der Ballon der nächsten Farbe hüpft beim Antippen hoch (Durchwechseln).
  const BAL_POS = [5, 4, 12, 1, 19, 4, 2, 11, 9, 9, 16, 11];
  function drawBallonwagen(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const d = leseDaten(S), farben = API.BALLON || [];
    const n = farben.length || 1, next = (d && d.ballon ? d.ballon : 0) % n;
    R(x + 3, y + 18, 19, 1, WOOD_D);
    R(x + 12, y + 18, 1, 14, WOOD_D);
    for (let i = 0; i < 6; i++) {
      const b = farben[i % n];
      if (!b) break;
      const hoch = i === next && s.open > 0 ? 3 : 0;
      const bx = x + BAL_POS[i * 2] + Math.round(Math.sin(S.time * 1.3 + i) * 0.8), by = y + BAL_POS[i * 2 + 1] - hoch;
      R(bx + 2, by + 6, 1, Math.max(1, y + 18 - by - 6), GRAU_L);
      R(bx, by, 5, 6, b.col); R(bx + 1, by - 1, 3, 1, b.col); P(bx + 1, by + 1, b.hell);
    }
    box(x + 2, y + 32, 22, 10, BLUE);
    R(x + 3, y + 35, 20, 2, WHITE);
    R(x + 22, y + 30, 4, 1, WOOD_D);
    box(x + 4, y + 41, 5, 5, METAL); box(x + 17, y + 41, 5, 5, METAL);
  }
  // HD: Ballons wippen (Tag .wippen, 4 Viertelphasen); bei s.open hüpft der Ballon der nächsten Farbe (.offen.v<n>)
  const BALLON_F = { wippen: TYP.ballon + '.wippen', offen: reihe(TYP.ballon + '.offen.v', 5) };
  function ballonSprite(o, S) {
    if (!(o.state.open > 0)) return anim(BALLON_F.wippen, S.time);
    const d = leseDaten(S), n = (API.BALLON || []).length || 1;
    return BALLON_F.offen[((d && d.ballon ? d.ballon : 0) % n) % BALLON_F.offen.length];
  }
  function ballonTap(S, o, r) {
    const d = daten(S), n = (API.BALLON || []).length || 1;
    d.ballon = ((d.ballon || 0) + 1) % n;
    o.state.open = 1.6;
    ton(S, o, SND.quietsch, { pitch: U.rand(0.95, 1.1) });
    puff(S, o, 'sparkle', r.cx, r.y + 2, 3, { spread: 8 });
  }

  // ---------------------------------------------------------------------------
  // Entenangeln 56×22: Holzbecken mit Wasser, fünf Gummienten ziehen im Kreis, zwei Angeln am Rand.
  function drawEnten(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 11, 56, 11, WOOD);
    R(x + 2, y + 13, 52, 6, WATER);
    R(x + 4, y + 14, 18, 1, WATER_L);
    for (let i = 0; i < 6; i++) R(x + 3 + i * 9, y + 19, 5, 2, i % 2 ? BLUE : WHITE);
    if (s.open > 0) { R(x + 18, y + 15, 6, 1, WATER_L); R(x + 31, y + 16, 4, 1, WATER_L); }
    // Angeln
    R(x + 50, y, 1, 13, WOOD_D); R(x + 53, y + 2, 1, 11, WOOD_D); P(x + 49, y + 1, METAL_L);
    // Enten (5 Rechtecke-Paare, ziehen langsam im Kreis)
    const sprung = typeof s._ft === 'number' && S.time - s._ft < 0.8 ? 3 : 0;
    for (let i = 0; i < 5; i++) {
      const pos = (i * 10 + Math.floor(S.time * 5)) % 46;
      const ex = x + 3 + pos, bob = (Math.floor(S.time * 1.5 + i) % 2) + (i === 0 ? sprung : 0);
      R(ex, y + 10 - bob, 5, 3, GOLD);
      R(ex + 3, y + 8 - bob, 3, 3, GOLD);
      P(ex + 6, y + 9 - bob, C.orange);
      P(ex + 4, y + 9 - bob, INK);
    }
  }
  // HD: Becken mit Angeln (.becken, Wellen bei s.open: .becken.offen) als sprite, die 5 Enten im overlay; Pivot der
  // Ente = unten links ihres Rumpfs (x+3+pos, y+13-bob) wie drawEnten. ≤ 6 Bilder.
  const ENTE_F = { becken: TYP.enten + '.becken', offen: TYP.enten + '.becken.offen', ente: TYP.enten + '.ente' };
  function entenSprite(o) { return o.state.open > 0 ? ENTE_F.offen : ENTE_F.becken; }
  function entenOverlay(x, y, w, h, s, S) {
    const sprung = typeof s._ft === 'number' && S.time - s._ft < 0.8 ? 3 : 0;
    for (let i = 0; i < 5; i++) {
      const pos = (i * 10 + Math.floor(S.time * 5)) % 46;
      const bob = (Math.floor(S.time * 1.5 + i) % 2) + (i === 0 ? sprung : 0);
      bild(ENTE_F.ente, x + 3 + pos, y + 13 - bob);
    }
  }
  function entenTap(S, o, r) {
    o.state.open = 1.4;
    o.state._ft = S.time;
    ton(S, o, SND.ente, { pitch: U.rand(0.95, 1.1) });
    puff(S, o, PT.tropfen, r.x + 8, r.y + 12, 5, { spread: 6, vy: -40, g: 160, life: 0.8, floor: r.y + 16 });
  }

  // ---------------------------------------------------------------------------
  // Dosenwerfen 32×34: Bude mit gestreiftem Dach, Dosenpyramide (3-2-1) auf dem Brett, Theke, Korb mit Stoffbällen.
  // Getroffen liegen die Dosen weich herum und stehen nach 1,5 s wieder (open).
  const STEHT = [7, 16, 13, 16, 19, 16, 10, 11, 16, 11, 13, 6];
  const LIEGT = [3, 18, 10, 19, 19, 18, 24, 19, 8, 28, 22, 29];
  function drawDosen(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    box(x, y, 32, 5, TEAL);
    for (let i = 0; i < 3; i++) R(x + 4 + i * 9, y + 1, 4, 3, WHITE);
    R(x + 2, y + 5, 28, 18, TEAL_L);
    R(x, y + 5, 2, 29, WOOD_D); R(x + 30, y + 5, 2, 29, WOOD_D);
    R(x + 4, y + 21, 24, 2, WOOD_D);
    const um = s.open > 0;
    for (let i = 0; i < 6; i++) {
      const dx = um ? LIEGT[i * 2] : STEHT[i * 2], dy = um ? LIEGT[i * 2 + 1] : STEHT[i * 2 + 1];
      if (um) { R(x + dx, y + dy, 6, 4, DOSE[i]); R(x + dx + 1, y + dy, 1, 4, GRAU_L); }
      else { R(x + dx, y + dy, 5, 5, DOSE[i]); R(x + dx, y + dy + 1, 5, 1, GRAU_L); }
    }
    R(x, y + 23, 32, 2, WOOD);
    box(x, y + 24, 32, 10, RED);
    R(x + 1, y + 28, 30, 1, WHITE);
    R(x + 22, y + 21, 7, 3, WOOD_L);
    P(x + 23, y + 20, PINK); P(x + 25, y + 20, BLUE); P(x + 27, y + 20, GOLD);
  }
  function wurf(S, o, von) {
    const r = rechteck(o);
    o.state.open = 1.5;
    ton(S, o, SND.wurf);
    PS.Sim.later(S, 0.3, SND.dosen, { at: ortVon(o) });
    const vx = (r.cx - von) * 2.2;
    puff(S, o, PT.ball, von, r.y + 22, 1, { vx, vy: -50, g: 120, life: 0.6, color: DOSE[Math.floor(S.time) % 6] });
  }
  function dosenTap(S, o, r) { wurf(S, o, r.cx); puff(S, o, 'star', r.cx, r.y + 12, 2, { spread: 8, vy: -16 }); }

  // ---------------------------------------------------------------------------
  // Lampions 40×46: zwei Masten, durchhängende Schnur, fünf Papierlaternen. Antippen schaltet, nachts von selbst an.
  const SAG = [1, 2, 3, 2, 1];
  const lampionX = (x, i, S) => x + 6 + i * 7 + Math.round(Math.sin(S.time * 0.8 + i) * 0.6);
  function drawLampions(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y + 4, 2, 42, WOOD_D); R(x + 37, y + 4, 2, 42, WOOD_D);
    P(x + 1, y + 3, GOLD); P(x + 38, y + 3, GOLD);
    R(x + 3, y + 5, 7, 1, C.inkSoft); R(x + 10, y + 6, 7, 1, C.inkSoft); R(x + 17, y + 7, 6, 1, C.inkSoft);
    R(x + 23, y + 6, 7, 1, C.inkSoft); R(x + 30, y + 5, 7, 1, C.inkSoft);
    for (let i = 0; i < 5; i++) {
      const lx = lampionX(x, i, S), ly = y + 6 + SAG[i];
      R(lx - 1, ly, 3, 1, C.inkSoft);
      R(lx - 2, ly + 1, 5, 5, s.on ? LAMPION_AN[i] : LAMPION[i]);
      R(lx - 1, ly + 2, 1, 3, s.on ? GLANZ : WHITE);
      R(lx - 1, ly + 6, 3, 1, C.inkSoft);
    }
  }

  // ---------------------------------------------------------------------------
  // Nachtleuchten (Typ-Feld glow, Entscheidung 9, 03 §1.8): Der Kern ruft glow(x, y, w, h, s, S, o) nachts nach der
  // Abdunklung auf, nur für sichtbare Objekte des angezeigten Ortes (auch im eigenen Garten). Lampions (wenn an) mit
  // warmem Schein, Lämpchen an Karussell, Riesenrad, Torbogen und Autoscooter. Schein heller, je dunkler es ist.
  const SCHEIN = C.lightWarm, FUNKE = '#fffbe0';
  const dunkelheit = (S) => U.clamp(1 - PS.Cal.daylight(S), 0, 1);
  // Lämpchen als HD-Bild '<typ>.licht' (art/jahrmarkt.json, unten links am Objekt), sonst die alten Punkte;
  // der weiche Schein bleibt Code (globalAlpha)
  const lichtBild = (t, x, y, h) => !!PS.Sprites && PS.Sprites.drawable(t + '.licht') && A.spr(t + '.licht', x, y + h);
  function glowLampions(x, y, w, h, s, S) {
    if (!s.on) return;
    const g = A.g();
    g.globalAlpha = 0.2 * dunkelheit(S);
    for (let i = 0; i < 5; i++) R(lampionX(x, i, S) - 4, y + 5 + SAG[i], 9, 9, SCHEIN);
    g.globalAlpha = 1;
    if (lichtBild(TYP.lampions, x, y, h)) return;
    for (let i = 0; i < 5; i++) {
      const lx = lampionX(x, i, S), ly = y + 6 + SAG[i];
      R(lx - 2, ly + 1, 5, 5, LAMPION_AN[i]);
      R(lx - 1, ly + 2, 1, 3, GLANZ);
    }
  }
  function glowKarussell(x, y, w, h, s, S) {
    const g = A.g();
    g.globalAlpha = 0.16 * dunkelheit(S);
    R(x + 5, y + 24, 46, 10, SCHEIN);
    g.globalAlpha = 1;
    if (lichtBild(TYP.karussell, x, y, h)) return;
    for (let i = 0; i < 6; i++) P(x + 7 + i * 8, y + 24, GLANZ);
  }
  function glowRiesenrad(x, y, w, h) {
    if (lichtBild(TYP.riesenrad, x, y, h)) return;
    const cx = x + 34, cy = y + 32;
    for (let k = 0; k < STELL; k += 4) P(cx + POS_X[k], cy + POS_Y[k], GLANZ);
    P(cx, cy, FUNKE);
  }
  function glowTor(x, y, w, h) {
    if (lichtBild(TYP.tor, x, y, h)) return;
    for (let i = 0; i < 5; i++) P(x + 4 + i * 8, y + 9, GLANZ);
  }
  function glowScooter(x, y, w, h) {
    if (lichtBild(TYP.scooter, x, y, h)) return;
    for (let i = 0; i < 4; i++) P(x + 11 + i * 18, y + 8, GLANZ);
  }

  // ---------------------------------------------------------------------------
  // Torbogen 40×48 (fest, Portal nach Hause): gestreifte Säulen, gelber Balken mit Lämpchen, Bild-Schild mit
  // Karussell (kein Text), Wimpel flattern beim Antippen.
  function drawTor(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 8, 6, 40, RED); box(x + 34, y + 8, 6, 40, RED);
    for (let j = 0; j < 3; j++) { R(x + 1, y + 14 + j * 11, 4, 3, WHITE); R(x + 35, y + 14 + j * 11, 4, 3, WHITE); }
    box(x, y + 6, 40, 5, GOLD); R(x + 1, y + 7, 38, 1, GLANZ);
    for (let i = 0; i < 5; i++) P(x + 4 + i * 8, y + 9, LAMPE);
    box(x + 14, y, 12, 9, WHITE);
    R(x + 16, y + 2, 8, 2, RED); R(x + 19, y + 4, 2, 2, GOLD_D); R(x + 16, y + 6, 8, 1, BLUE);
    const flat = s.open > 0 ? Math.floor(S.time * 4) % 2 : 0;
    for (let i = 0; i < 5; i++) {
      const px = x + 7 + i * 6;
      R(px, y + 11, 4, 2, WIMPEL[i]); P(px + 1 + flat, y + 13, WIMPEL[i]);
    }
  }
  function torTap(S, o, r) {
    o.state.open = 1.6;
    ton(S, o, SND.fanfare);
    puff(S, o, 'sparkle', r.cx, r.y + 4, 4, { spread: 10 });
  }

  // Wegweiser 12×28 (Kiste, Garten): Schild mit Karussell und Ballon, bringt auf den Jahrmarkt
  function drawWeiser(x, y) {
    x = Math.round(x); y = Math.round(y);
    R(x + 5, y + 9, 2, 19, WOOD_D);
    box(x, y, 12, 10, WHITE, WOOD_D);
    R(x + 2, y + 2, 6, 2, RED); R(x + 4, y + 4, 2, 4, GOLD_D);
    R(x + 9, y + 2, 2, 3, BLUE);
  }

  // Bank 26×10 (Holz, rot gestrichen)
  function drawBank(x, y) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 6, 2, 4, WOOD_D); R(x + 22, y + 6, 2, 4, WOOD_D);
    box(x + 1, y, 24, 3, RED); R(x + 2, y + 1, 22, 1, RED_L);
    box(x, y + 4, 26, 3, RED); R(x + 1, y + 5, 24, 1, RED_L);
  }

  // ---------------------------------------------------------------------------
  // Preise als Dinge (Tag 'ding', KW1): auf eine Figur ziehen = in die Hand
  function drawWindrad(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const v = s.open > 0 ? Math.floor(S.time * 6) % 2 : 0;
    R(x + 4, y + 5, 1, 7, WOOD_D);
    R(x + 1, y, 3, 3, v ? C.green : C.red); R(x + 5, y, 3, 3, v ? C.red : C.blue);
    R(x + 1, y + 4, 3, 3, v ? C.yellow : C.green); R(x + 5, y + 4, 3, 3, v ? C.blue : C.yellow);
    P(x + 4, y + 3, WHITE);
  }
  function drawStern(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    R(x + 4, y, 2, 3, GOLD); R(x, y + 3, 10, 3, GOLD); R(x + 2, y + 6, 6, 2, GOLD);
    R(x + 1, y + 8, 3, 2, GOLD); R(x + 6, y + 8, 3, 2, GOLD);
    P(x + 3, y + 4, INK); P(x + 6, y + 4, INK); P(x + 4, y + 1, s.open > 0 && Math.floor(S.time * 4) % 2 ? WHITE : GLANZ);
  }
  function drawTeddy(x, y) {
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y, 2, 2, C.brown); R(x + 7, y, 2, 2, C.brown);
    box(x + 2, y + 1, 6, 5, C.brown); box(x + 2, y + 5, 6, 6, C.brown);
    P(x + 4, y + 3, INK); R(x + 4, y + 4, 2, 1, BRAUN_L); R(x + 4, y + 7, 2, 2, BRAUN_L);
  }
  function drawFlummi(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const hop = s.open > 0 ? Math.round(Math.abs(Math.sin(S.time * 8)) * 3) : 0;
    if (hop) R(x + 2, y + 9, 6, 1, GRAU_L);
    box(x + 1, y + 3 - hop, 8, 7, C.purple);
    R(x + 2, y + 6 - hop, 6, 1, PINK); P(x + 2, y + 4 - hop, GLANZ);
  }
  function preisTap(S, o, r) {
    o.state.open = 1.6;
    o.state.wiggle = 0.8;
    ton(S, o, o.type === TYP.flummi ? SND.stups : SND.preis, { volume: 0.5, pitch: o.type === TYP.flummi ? 1.6 : 1.2 });
    puff(S, o, 'sparkle', r.cx, r.y, 3, { spread: 5 });
  }

  // HD: einfache Zustände (s.open = angetippt, s.on = Lampions an); Animationen über frameTags zur Zeit S.time
  // offenOder(typ, animiert): angetippt '<typ>.offen' (animiert: Frame des Tags '<typ>.offen'), sonst '<typ>'
  function offenOder(name, animiert) {
    const off = name + '.offen';
    return function (o, S) { return o.state.open > 0 ? (animiert ? anim(off, S.time) : off) : name; };
  }
  const LAMP_F = { an: TYP.lampions + '.an', aus: TYP.lampions + '.aus' };
  function lampionSprite(o, S) { return anim(o.state.on ? LAMP_F.an : LAMP_F.aus, S.time); }

  // ---------------------------------------------------------------------------
  const types = {
    [TYP.karussell]: {
      w: 56, h: 72, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['jahrmarkt', 'fahrgeschaeft', 'musik'],
      sprite: karuSprite, overlay: karuOverlay, draw: drawKarussell, glow: glowKarussell, tap: karuTap, tick: drehTick,
      use: {
        need: 'fun', rate: 14, ads: { fun: 14 }, dur: 10, pose: POSE.reiten, slots: [15, 41], sitY: 9, stages: ALLE,
        prefer: KINDER, appeal: lust, sfx: SND.musik, start: fahrtStart, end: fahrtEnde,
      },
    },
    [TYP.riesenrad]: {
      w: 68, h: 86, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['jahrmarkt', 'fahrgeschaeft'],
      sprite: radSprite, overlay: radOverlay, draw: drawRiesenrad, glow: glowRiesenrad, tap: radTap, tick: drehTick,
      use: {
        need: 'fun', rate: 10, ads: { fun: 10 }, dur: 16, pose: POSE.gondel, slots: [26, 42], stages: ALLE,
        prefer: KINDER, appeal: lust, sfx: SND.glocke,
        // Der eigene Korb startet unten (wenn sonst niemand fährt)
        start(S, c, o) {
          fahrtStart(S, c, o);
          if (o.occ && o.occ[0] && o.occ[1]) return;
          const g = slotOf(c) === 1 ? 3 : 0;
          const st = (((12 - g * 8) % STELL) + STELL) % STELL;
          o.state._ph = st / 3 + 0.01;
          o.state._w0 = o.state._w1 = -1;
        },
        end: fahrtEnde,
      },
    },
    [TYP.scooter]: {
      w: 76, h: 52, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['jahrmarkt', 'fahrgeschaeft'],
      sprite: scooterSprite, overlay: scooterOverlay, draw: drawScooter, glow: glowScooter, tap: scooterTap, tick: scooterTick,
      use: {
        need: 'fun', rate: 14, ads: { fun: 14 }, dur: 8, pose: POSE.scooter, slots: [11, 65], sitY: 4, stages: ALLE,
        prefer: KINDER, appeal: lust, sfx: SND.stups, start: fahrtStart, end: fahrtEnde,
      },
    },
    [TYP.watte]: {
      w: 30, h: 34, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['jahrmarkt', 'essen', 'bude'],
      catalog: { group: 'garten', order: 72, price: 10 },
      sprite: watteSprite, draw: drawWatte, tap: watteTap,
      use: {
        need: 'hunger', rate: 4, ads: { hunger: 4 }, dur: 3, pose: POSE.kaufen, slots: [15], stages: ALLE, sfx: SND.watte,
        end(S, c, o, interrupted) { if (!interrupted && API.watteGeben) API.watteGeben(S, c, o); },
      },
    },
    [TYP.ballon]: {
      w: 26, h: 46, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['jahrmarkt', 'bude', 'ballon'],
      catalog: { group: 'garten', order: 73, price: 8 },
      sprite: ballonSprite, draw: drawBallonwagen, tap: ballonTap,
      receive(S, o, c) { return API.ballonZurueck ? API.ballonZurueck(S, o, c) : false; },
      use: {
        need: 'fun', rate: 4, ads: { fun: 4 }, dur: 2.5, pose: POSE.kaufen, slots: [13], stages: ALLE, sfx: SND.quietsch,
        appeal(S, c) { return c.item ? 0.15 : 1; },
        end(S, c, o, interrupted) { if (!interrupted && API.ballonGeben) API.ballonGeben(S, c, o); },
      },
    },
    [TYP.enten]: {
      w: 56, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['jahrmarkt', 'wasser', 'spiel'],
      catalog: { group: 'garten', order: 74, price: 8 },
      sprite: entenSprite, overlay: entenOverlay, draw: drawEnten, tap: entenTap,
      use: {
        need: 'fun', rate: 11, ads: { fun: 11 }, dur: 6, pose: POSE.angeln, slots: [-4, 60], stages: ALLE, prefer: KINDER,
        appeal(S, c) { return PS.Env.weather(S) === 'regen' ? 0.4 : 1; },
        end(S, c, o, interrupted) { if (!interrupted && API.enteFangen) API.enteFangen(S, c, o); },
      },
    },
    [TYP.dosen]: {
      w: 32, h: 34, movable: true, layer: PS.LAYER.FURN, place: 'aussen', skill: 'sport', tags: ['jahrmarkt', 'spiel', 'bude'],
      catalog: { group: 'garten', order: 75, price: 8 },
      sprite: offenOder(TYP.dosen, false), draw: drawDosen, tap: dosenTap,
      use: {
        need: 'fun', rate: 12, ads: { fun: 12 }, dur: 6, pose: POSE.werfen, slots: [16], stages: ALLE, appeal: lust,
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const d = daten(S);
          if (typeof d.wuerfe === 'number') d.wuerfe = Math.min(1e6, d.wuerfe + 1);
          PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
          puff(S, o, 'star', c.x, c.y - 26, 3, { spread: 6, vy: -16 });
          ton(S, o, SND.preis, { volume: 0.6 });
        },
      },
    },
    [TYP.lampions]: {
      w: 40, h: 46, movable: true, layer: PS.LAYER.BACK, place: 'aussen', tags: ['jahrmarkt', 'licht', 'lichterkette'],
      // Nicht mehr in der Kiste: dort gibt es die Lampions von feste (Dublette); sie bleiben auf dem Jahrmarkt
      catalog: { group: 'garten', order: 71, price: 3, hidden: true }, persist: ['on'],
      sprite: lampionSprite, draw: drawLampions, glow: glowLampions,
      tap(S, o, r) {
        o.state.on = !o.state.on;
        ton(S, o, 'lamp');
        puff(S, o, 'sparkle', r.cx, r.y + 10, 4, { spread: 14, color: '#ffe9a8' });
      },
    },
    [TYP.tor]: {
      w: 40, h: 48, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['jahrmarkt', 'tor'],
      portal: { to: 'zuhause' }, sprite: offenOder(TYP.tor, true), draw: drawTor, glow: glowTor, tap: torTap,
    },
    [TYP.weiser]: {
      w: 12, h: 28, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['jahrmarkt', 'tor'],
      catalog: { group: 'garten', order: 70, price: 0, hidden: true },   // Landkarte ersetzt ihn (Abstimmung 14)
      portal: { to: ORT, arriveAt: N('torbogen') }, sprite: TYP.weiser, draw: drawWeiser,
      tap(S, o, r) { o.state.wiggle = 1; ton(S, o, SND.quietsch, { volume: 0.6 }); puff(S, o, 'sparkle', r.cx, r.y, 2, { spread: 4 }); },
    },
    [TYP.bank]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['jahrmarkt', 'sitz', 'bank'],
      sprite: TYP.bank, draw: drawBank, tap: 'wiggle',
      use: { need: 'energy', rate: 5, ads: { energy: 5 }, dur: 8, pose: POSE.sitzen, slots: [7, 19], sitY: 5 },
    },
    [TYP.windrad]: { w: 10, h: 12, movable: true, place: 'beides', tags: ['ding', 'spielzeug', 'jahrmarkt'], item: N('windrad'), sprite: offenOder(TYP.windrad, true), draw: drawWindrad, tap: preisTap },
    [TYP.stern]: { w: 10, h: 10, movable: true, place: 'beides', tags: ['ding', 'spielzeug', 'jahrmarkt'], item: N('kuschelstern'), sprite: offenOder(TYP.stern, true), draw: drawStern, tap: preisTap },
    [TYP.teddy]: { w: 10, h: 11, movable: true, place: 'beides', tags: ['ding', 'spielzeug', 'jahrmarkt'], item: N('mini_teddy'), sprite: TYP.teddy, draw: drawTeddy, tap: preisTap },
    [TYP.flummi]: { w: 10, h: 10, movable: true, place: 'beides', tags: ['ding', 'spielzeug', 'jahrmarkt'], item: N('flummi'), sprite: offenOder(TYP.flummi, true), draw: drawFlummi, tap: preisTap },
  };

  // ---------------------------------------------------------------------------
  // Posen der Geräte (02 §4.5)
  const POSE_F = {
    gondel: reihe('pose.' + POSE.gondel + '.over.v', 2), scooter: reihe('pose.' + POSE.scooter + '.over.v', 2),
    angeln: 'pose.' + POSE.angeln + '.over', angelnLinks: 'pose.' + POSE.angeln + '.over.links',
  };
  const poses = {
    [POSE.reiten]: {
      sitting: true, face: 'happy', anchor: karuAnchor,
      arms() { return [1, 0]; },
      fx: { every: 1.6, run(S, c, o) {
        puff(S, o, 'note', c.x, c.y - 24, 1, { vy: -14 });
        if (slotOf(c) === 0 && U.chance(0.35)) ton(S, o, SND.musik, { volume: 0.5 });
      } },
    },
    [POSE.gondel]: {
      sitting: true, face: 'happy', anchor: radAnchor,
      arms(t) { return [0, Math.floor(t * 3) % 2]; },
      // Korb-Vorderseite über die Beine (wie der Wannenrand); HD: pose.jahrmarkt:gondel.over.v<Platz>, Pivot = F
      overlay(S, c, F) {
        if (bild(POSE_F.gondel[slotOf(c) === 1 ? 1 : 0], F.x, F.y)) return;
        const g = slotOf(c) === 1 ? 3 : 0, x = Math.round(F.x), y = Math.round(F.y);
        box(x - 5, y - 6, 11, 6, GONDEL[g]);
        R(x - 4, y - 5, 9, 1, GONDEL_L[g]);
      },
      // Ganz oben: winken, Herzchen, Glöckchen (einmal je Runde)
      fx: { every: 0.5, run(S, c, o) {
        const s = o.state, slot = slotOf(c), k = radKorb(S, o, slot);
        if (POS_Y[k] > -25) return;
        const runde = Math.floor(phase(S, s, o) * 3 / STELL);
        if ((slot === 1 ? s._w1 : s._w0) === runde) return;
        if (slot === 1) s._w1 = runde; else s._w0 = runde;
        c.emote = { kind: 'wave', t: 0, dur: 1.2 };
        PS.Sim.say(c, 'happy', 2);
        puff(S, o, 'heart', c.x, c.y - 24, 2, { vy: -12 });
        ton(S, o, SND.glocke, { volume: 0.6 });
        PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        const al = PS.Packs.api('album');
        if (al && typeof al.gefunden === 'function') al.gefunden(S, N('riesenrad'), { c });
      } },
    },
    [POSE.scooter]: {   // nur drin sitzen und winken, kein Lenkrad
      sitting: true, face: 'happy', anchor: scooterAnchor,
      arms(t) { return [1, Math.floor(t * 2) % 2]; },
      // HD: Wagenfront pose.jahrmarkt:scooter.over.v<Platz> (0 rot nach rechts, 1 blau nach links), Pivot = F
      overlay(S, c, F) {
        const i = slotOf(c) === 1 ? 1 : 0, x = Math.round(F.x), y = Math.round(F.y);
        if (bild(POSE_F.scooter[i], F.x, F.y)) return;
        box(x - 7, y - 3, 14, 7, WAGEN[i]);
        R(x - 6, y - 2, 12, 1, WAGEN_L[i]);
        P(i ? x - 6 : x + 3, y, GLANZ); P(i ? x - 4 : x + 5, y, GLANZ);
        R(x - 7, y + 2, 14, 2, GUMMI);
      },
      fx: { every: 1.8, run(S, c, o) { if (U.chance(0.4)) PS.Sim.say(c, 'happy', 2); } },
    },
    [POSE.angeln]: {
      face: 'happy',
      arms() { return [0, 1]; },
      // Angelrute aus der Hand schräg zum Becken, Schnur mit Haken; HD: Tag pose.jahrmarkt:angeln.over (Platz 1:
      // .links), Pivot = F.handR, die Schnur wippt
      overlay(S, c, F) {
        const d = slotOf(c) === 1 ? -1 : 1, hx = Math.round(F.handR.x), hy = Math.round(F.handR.y);
        if (bild(anim(d > 0 ? POSE_F.angeln : POSE_F.angelnLinks, S.time), F.handR.x, F.handR.y)) return;
        const wipp = Math.floor(S.time * 2) % 2;
        R(d > 0 ? hx : hx - 3, hy - 1, 3, 1, WOOD_D);
        R(d > 0 ? hx + 3 : hx - 6, hy - 2, 3, 1, WOOD_D);
        R(d > 0 ? hx + 6 : hx - 8, hy - 3, 2, 1, WOOD_D);
        R(hx + d * 7, hy - 2, 1, 7 + wipp, GRAU_L);
        P(hx + d * 7, hy + 5 + wipp, METAL_L);
      },
      fx: { every: 1.5, run(S, c, o) {
        const r = rechteck(o);
        puff(S, o, PT.tropfen, r.cx, r.y + 13, 3, { spread: 14, vy: -26, g: 160, life: 0.7, floor: r.y + 16 });
        if (U.chance(0.3)) ton(S, o, SND.ente, { volume: 0.5, pitch: U.rand(0.95, 1.1) });
      } },
    },
    [POSE.werfen]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 1.4) % 2]; },
      fx: { every: 1.5, run(S, c, o) { wurf(S, o, c.x); } },
    },
  };

  // ---------------------------------------------------------------------------
  // Aufstellung auf dem Jahrmarkt (540 px, nichts überlappt)
  const P_ = (id, type, x) => ({ id: N(id), type, loc: ORT, level: 0, x });
  const placements = [
    P_('torbogen', TYP.tor, 2),
    P_('ballonwagen', TYP.ballon, 48),
    P_('karussell', TYP.karussell, 80),
    P_('lampions', TYP.lampions, 136),
    P_('riesenrad', TYP.riesenrad, 180),
    P_('zuckerwatte', TYP.watte, 248),
    P_('bank', TYP.bank, 284),
    P_('entenangeln', TYP.enten, 316),
    P_('autoscooter', TYP.scooter, 376),
    P_('dosenwerfen', TYP.dosen, 454),
    P_('lampions2', TYP.lampions, 492),
  ];

  PS.Packs.addTo(ID, { types, poses, placements });
})(globalThis.PS = globalThis.PS || {});
