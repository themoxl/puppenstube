// Pack „Spielplatz“, Teil 3: Spielgeräte (02 §4.2/§4.5/§4.8), ihre Posen und die Aufstellung im Park (§4.3).
// Jedes Gerät hat ein Antippen ohne Figur, ein Benutzen mit Figur und einen Ton. Spielgeräte: place 'aussen'
// und catalog (Reiter draussen), also auch im eigenen Garten. Ententeich und Parktor sind fest; Laterne und
// Trampolin stehen nur im Park (im Katalog sind die von einrichten/feste bzw. sport).
// Animationen hängen an S.time und kurzen state-Feldern (open, wiggle, _ph, _ft …), nie am Zufall.
// Offener Kern-Wunsch (nicht blockierend): Pose während des Benutzens wechseln. Bis dahin stellt der Salto
// c.use.pose für 1,2 s auf 'spielplatz:salto' (PS.Sim.poseName liest c.use.pose), type.tick stellt zurück.
// HD (plan/04 §5.4, H2 Teil 2): Jeder Typ hat sprite (Frames aus art/spielplatz.json, Namen siehe Kopf von
// art-src/spielplatz.mjs). Was sich bewegt oder vom Spielstand abhängt, zeichnet overlay darüber: Ball auf der
// Rutsche, Vogel auf der Wippe, Enten und Küken (Teil-Frames über A.spr, gespiegelt nach Blickrichtung), Glitzern
// und Wellenringe auf dem Teich (R2), Glocke und Sorten-Schild am Eiswagen (deckungsgleiche Ebenen). Die alten
// draw-Funktionen bleiben als Rückfall stehen, bis H3 sie löscht. Die Salto-Pose liefert sprite(c, S, F) →
// pose.spielplatz:salto.<Phase> (Blatt spielplatz-figur, umgefärbt vom Figuren-Kern, hd/figuren); draw bleibt.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, R2 = A.R2, box = A.box;
  const ID = 'spielplatz', ORT = 'spielplatz';
  const N = (k) => ID + ':' + k;
  const API = PS.Packs.def(ID).api;

  const TYP = {
    rutsche: N('rutsche'), wippe: N('wippe'), karussell: N('karussell'), kletter: N('klettergeruest'),
    trampolin: N('trampolin'), teich: N('ententeich'), eiswagen: N('eiswagen'), bank: N('parkbank'),
    laterne: N('laterne'), parktor: N('parktor'), gartentor: N('gartentor'),
  };
  const POSE = {
    rutschen: N('rutschen'), wippen: N('wippen'), karussell: N('karussell_fahren'), klettern: N('klettern'),
    huepfen: N('huepfen'), salto: N('salto'), fuettern: N('fuettern'), eis: N('eis_holen'), sitzen: N('sitzen'),
  };
  const SND = {
    wippe: N('park_seesaw'), karussell: N('park_roundabout'), boing: N('park_boing'),
    quak: N('duck_quack'), piep: N('duck_peep'), bimmel: N('park_icecream_bell'),
  };
  const SALTO_DAUER = 1.2;
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KINDER = ['kleinkind', 'kind'];

  // Farben (einmal gemischt)
  const RED = C.red, RED_D = U.mix(C.red, C.ink, 0.3), RED_L = U.mix(C.red, C.white, 0.35);
  const BLUE = C.blue, BLUE_D = U.mix(C.blue, C.ink, 0.3), BLUE_L = U.mix(C.blue, C.white, 0.35);
  const WOOD = C.wood, WOOD_D = C.woodDark, WOOD_L = C.woodLight;
  const METAL = C.greyDark, METAL_L = C.grey;
  const ROPE = '#f1e2c0';
  const NETZ = U.mix(C.greyLight, C.white, 0.3);
  const WATER = '#7fc8f0', WATER_D = U.mix('#7fc8f0', C.blue, 0.45), WATER_L = '#cfefff';
  const EIS_W = '#dff3fb', EIS_W_D = U.mix('#dff3fb', C.blue, 0.25);
  const STONE = C.stone, STONE_D = U.mix(C.stone, C.ink, 0.3), STONE_L = U.mix(C.stone, C.white, 0.35);
  const YELLOW = C.yellow, YELLOW_D = U.mix(C.yellow, C.ink, 0.25), YELLOW_L = '#fff3b0';
  const ORANGE = C.orange, WHITE = C.white, INK = C.ink;
  const ENTE = C.white, ENTE_D = U.mix(C.white, C.greyDark, 0.35);
  const VOGEL = C.blue, VOGEL_D = BLUE_D;
  const PINK = '#ffd6e0', PINK_D = U.mix('#ffd6e0', C.ink, 0.2);
  const SCHILF = C.grassDark, KOLBEN = C.brown;
  const WAFFEL = '#e0a75e';
  const LAMPE_AUS = '#e8d6f0', LAMPE_AN = '#fff3b0', GLAS_NACHT = '#30386e';
  const KARU = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple];

  // HD-Frames (plan/04 §2.3; Namen aus dem Generator art-src/spielplatz.mjs), einmal gebaut: keine Strings im Frame
  const nummern = (pre, n) => { const a = []; for (let i = 0; i < n; i++) a.push(pre + i); return a; };
  const FR = {
    rutsche: TYP.rutsche, ball: nummern(TYP.rutsche + '.ball.', 4),
    wippe: TYP.wippe, neigung: nummern(TYP.wippe + '.neigung.', 4), vogel: nummern(TYP.wippe + '.vogel.', 2),
    dreh: nummern(TYP.karussell + '.dreh.', 6),
    kletter: TYP.kletter, weht: nummern(TYP.kletter + '.weht.', 3),
    trampolin: [TYP.trampolin, TYP.trampolin + '.leicht', TYP.trampolin + '.tief'],
    teich: TYP.teich, teichWinter: TYP.teich + '.winter', ente: TYP.teich + '.ente', kueken: TYP.teich + '.kueken',
    eiswagen: TYP.eiswagen + '.leer', glocke: nummern(TYP.eiswagen + '.glocke.', 3),
    sorte: API.EIS.map((e) => TYP.eiswagen + '.sorte.' + e.item.slice(N('eis_').length)),
    bank: TYP.bank,
    laterne: TYP.laterne, laterneAn: TYP.laterne + '.an', laterneNacht: TYP.laterne + '.nacht',
    parktor: [TYP.parktor, TYP.parktor + '.offen'], gartentor: [TYP.gartentor, TYP.gartentor + '.offen'],
    salto: nummern('pose.' + POSE.salto + '.', 4),
  };

  // ---------------------------------------------------------------------------
  // Helfer
  const AN = { x: 0, y: 0 };                          // wiederverwendet: anchor liefert ohne Allokation
  const boden = (o) => PS.Loc.of(o).floorY(o.level);
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const sichtbar = (S, o) => PS.Sim.isVisible(S, o.loc);
  const useT = (c) => (c.use && typeof c.use.t === 'number' ? c.use.t : 0);
  const slotOf = (c) => (c.use && c.use.slot) || 0;
  const pi = Math.PI;

  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o)) PS.Sim.puff(S, o.loc, kind, x, y, n, opts); }

  // Wer benutzt o gerade (Modus use)? slot < 0: irgendein Platz. Ohne Allokation.
  function nutzer(S, o, slot) {
    const list = S.chars;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id && (slot < 0 || c.use.slot === slot)) return c;
    }
    return null;
  }
  function feelVerspielt(S, c, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'verspielt', { staerke: 1, quelle: ID }); }

  // Lust auf Spielgeräte: draußen bei Regen und nachts weniger, Kinder lieber als Erwachsene
  function lust(S, c) {
    let f = 1;
    const w = PS.Env.weather(S);
    if (w === 'regen') f *= 0.35;
    else if (w === 'schnee' || w === 'wind') f *= 0.8;
    if (PS.Cal.daylight(S) < 0.4) f *= 0.3;
    const st = PS.Life.stage(c);
    if (st === 'erwachsen' || st === 'senior') f *= 0.5;
    return f;
  }

  // ---------------------------------------------------------------------------
  // Rutsche 30×30: Leiter links, Plattform, rote Bahn nach unten rechts. Antippen: ein Ball rollt herunter.
  const BAHN = [0, 3, 6, 9, 12, 15, 18, 20, 21];        // Höhe der Bahn je 2-px-Spalte (ab y + 5)
  function bahnY(f) {
    const i = Math.min(7, Math.floor(f)), fr = f - i;
    return BAHN[i] + (BAHN[i + 1] - BAHN[i]) * fr;
  }
  function drawRutsche(x, y, w, h, s) {
    x = Math.round(x); y = Math.round(y);
    // Leiter
    R(x + 1, y + 6, 1, h - 6, WOOD_D); R(x + 7, y + 6, 1, h - 6, WOOD_D);
    for (let j = y + 10; j < y + h - 1; j += 4) R(x + 2, j, 5, 1, WOOD);
    // Geländer und Plattform
    R(x + 1, y - 2, 1, 6, METAL); R(x + 11, y - 2, 1, 6, METAL); R(x + 1, y - 2, 11, 1, METAL_L);
    box(x, y + 4, 13, 3, WOOD); R(x + 1, y + 5, 6, 1, WOOD_L);
    // Stütze unter der Bahn
    R(x + 20, y + 17, 2, h - 17, METAL);
    // Bahn
    for (let i = 0; i < 9; i++) {
      const bx = x + 12 + i * 2, by = y + 5 + BAHN[i];
      R(bx, by, 2, 3, RED);
      R(bx, by, 2, 1, RED_L);
      R(bx, by + 3, 2, 1, RED_D);
    }
    // Ball
    if (s.open > 0) {
      ballPos(x, y, h, s);
      const bx = Math.round(BALL.x), by = Math.round(BALL.y);
      box(bx, by, 4, 4, YELLOW); P(bx + 1, by + 1, YELLOW_L);
    }
  }
  // Ball auf der Bahn (s.open 1,6 → 0): linke obere Ecke der 4×4-Kugel und gerollter Weg (logische px)
  const BALL = { x: 0, y: 0, weg: 0 };
  function ballPos(x, y, h, s) {
    const p = U.clamp(1 - s.open / 1.6, 0, 1);
    if (p < 0.75) { const f = (p / 0.75) * 8; BALL.x = x + 12 + f * 2; BALL.y = y + 5 + bahnY(f) - 4; BALL.weg = f * 3; }
    else { const q = (p - 0.75) / 0.25; BALL.x = x + 30 + q * 8; BALL.y = y + h - 4; BALL.weg = 24 + q * 8; }
    return BALL;
  }
  // HD: Ball als Teil-Frame (Pivot = linke untere Ecke der Kugel), 4 Phasen nach dem gerollten Weg
  function overlayRutsche(x, y, w, h, s) {
    if (!(s.open > 0)) return;
    ballPos(x, y, h, s);
    A.spr(FR.ball[Math.floor(BALL.weg / 2) & 3], BALL.x, BALL.y + 4);
  }
  // Pose: hochklettern (1,2 s), oben sitzen (0,4 s), runterrutschen (0,9 s), unten jubeln (0,5 s)
  const RUTSCH_ZYKLUS = 3;
  function rutschPhase(c) { const t = useT(c); return t - Math.floor(t / RUTSCH_ZYKLUS) * RUTSCH_ZYKLUS; }
  function rutschAnchor(S, c, o) {
    if (!o) return null;
    const k = rutschPhase(c), fy = boden(o);
    if (k < 1.2) { AN.x = o.x + 4; AN.y = fy - Math.round((26 * k) / 1.2); }
    else if (k < 1.6) { AN.x = o.x + 10; AN.y = fy - 26; }
    else if (k < 2.5) { const q = (k - 1.6) / 0.9; AN.x = Math.round(o.x + 12 + q * 18); AN.y = Math.round(fy - 25 + q * 25); }
    else { AN.x = o.x + 31; AN.y = fy; }
    return AN;
  }

  // ---------------------------------------------------------------------------
  // Wippe 40×10: Balken auf rotem Bock. Allein? Dann setzt sich ein Vogel auf die andere Seite.
  // Neigung -1 … 1 (rechts unten positiv), in den 4 Stufen der HD-Frames (neigung.0–3 = -1, -1/3, 1/3, 1),
  // damit Figuren (wippAnchor) und Balken gleich stehen; Ruhe 0,7 = Frame spielplatz:wippe
  const NEIGUNG = [-1, -1 / 3, 1 / 3, 1];
  function wippeStufe(S, o) {
    const s = o.state;
    let t;
    if (S.chars && nutzer(S, o, -1)) t = Math.sin(S.time * 2.6);
    else if (s.wiggle > 0) t = Math.sin(S.time * 7) * Math.min(1, s.wiggle);
    else return -1;
    return U.clamp(Math.round((t + 1) * 1.5), 0, 3);
  }
  function wippeNeigung(S, o) {
    const k = wippeStufe(S, o);
    return k < 0 ? 0.7 : NEIGUNG[k];
  }
  // Oberkante des Balkens im HD-Frame an der Sprite-Spalte u (wie im Generator), logisch relativ zu y
  const balkenOben = (tilt, u) => 2.5 + Math.round((tilt * 6 * (u + 0.5 - 40)) / 40) / 2;
  function spriteWippe(o, S) {
    const k = wippeStufe(S, o);
    return k < 0 ? FR.wippe : FR.neigung[k];
  }
  // HD: allein auf der Wippe? Vogel (Teil-Frame, Pivot = Fußpunkt) auf das freie Ende, Hüpfer jede halbe Sekunde
  function overlayWippe(x, y, w, h, s, S, o) {
    if (!o || !S.chars) return;
    const a = nutzer(S, o, 0), b = nutzer(S, o, 1);
    if (!a === !b) return;
    const tilt = wippeNeigung(S, o), hop = Math.floor(S.time * 2) & 1;
    if (a) A.spr(FR.vogel[hop], x + 35, y + balkenOben(tilt, 70), true);
    else A.spr(FR.vogel[hop], x + 4, y + balkenOben(tilt, 8), false);
  }
  function drawVogel(bx, by, d, S) {
    const hop = Math.floor(S.time * 2) % 2;
    const fx = (dx, w) => (d > 0 ? bx + dx : bx - dx - w);
    R(fx(-2, 4), by - 3 - hop, 4, 3, VOGEL);
    R(fx(1, 2), by - 5 - hop, 2, 2, VOGEL);
    P(fx(3, 1), by - 4 - hop, ORANGE);
    P(fx(2, 1), by - 5 - hop, INK);
    P(fx(-1, 2), by - 2 - hop, VOGEL_D);
    P(fx(-3, 1), by - 3 - hop, VOGEL_D);
  }
  function drawWippe(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const tilt = wippeNeigung(S, o);
    // Bock
    R(x + 15, y + 9, 10, 1, INK);
    box(x + 16, y + 5, 8, 4, RED); R(x + 17, y + 6, 6, 1, RED_L);
    // Balken in 5 Stücken, die Enden heben und senken sich um bis zu 3 px
    let d0 = 0, d4 = 0;
    for (let i = 0; i < 5; i++) {
      const dy = Math.round(tilt * 1.5 * (i - 2));
      if (i === 0) d0 = dy;
      if (i === 4) d4 = dy;
      R(x + i * 8, y + 2 + dy, 8, 3, INK);
      R(x + i * 8 + (i === 0 ? 1 : 0), y + 3 + dy, i === 0 || i === 4 ? 7 : 8, 1, WOOD_L);
    }
    P(x + 20, y + 4, METAL);
    // Griffe
    R(x + 5, y - 1 + d0, 1, 3, METAL); R(x + 4, y - 1 + d0, 3, 1, METAL);
    R(x + 34, y - 1 + d4, 1, 3, METAL); R(x + 33, y - 1 + d4, 3, 1, METAL);
    // allein? Vogel auf die freie Seite
    if (o && S.chars) {
      const a = nutzer(S, o, 0), b = nutzer(S, o, 1);
      if (a && !b) drawVogel(x + 35, y + 2 + d4, -1, S);
      else if (b && !a) drawVogel(x + 4, y + 2 + d0, 1, S);
    }
  }
  function wippAnchor(S, c, o) {
    if (!o) return null;
    const side = slotOf(c) === 0 ? -2 : 2;
    const dy = Math.round(wippeNeigung(S, o) * 1.5 * side);
    AN.x = o.x + (slotOf(c) === 0 ? 4 : 36);
    AN.y = boden(o) - 6 + dy;
    return AN;
  }

  // ---------------------------------------------------------------------------
  // Karussell 30×10: bunte Scheibe mit Haltestangen. Antippen dreht schneller (state.v 0..1).
  function karuPhase(S, s) { return typeof s._ph === 'number' ? s._ph : S.time * (1 + 3 * (s.v || 0)); }
  function drawKarussell(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    const ph = karuPhase(S, s);
    const step = Math.floor(ph * 2);
    // Mittelstange mit Kappe und Haltering
    R(x + 14, y, 2, 6, METAL);
    R(x + 12, y - 1, 6, 1, RED);
    R(x + 3, y + 1, 24, 1, METAL_L);
    // Haltestangen wandern mit der Drehung
    for (let k = 0; k < 4; k++) R(x + 3 + ((k * 6 + step) % 24), y + 1, 1, 4, METAL);
    // Scheibe: Farbfelder rücken weiter
    R(x, y + 5, 30, 4, INK);
    for (let i = 0; i < 7; i++) R(x + 1 + i * 4, y + 6, 4, 2, KARU[(i + step) % KARU.length]);
    // Fuß
    R(x + 11, y + 9, 8, 1, METAL);
  }
  // HD: Farbfelder und Haltestangen wiederholen sich nach 6 Schritten (6 Farben, Stangen alle 6 px)
  function spriteKarussell(o, S) {
    const step = Math.floor(karuPhase(S, o.state) * 2) % 6;
    return FR.dreh[step < 0 ? step + 6 : step];
  }
  function karuAnchor(S, c, o) {
    if (!o) return null;
    const ph = karuPhase(S, o.state);
    const base = slotOf(c) === 0 ? 8 : 22;
    AN.x = Math.round(o.x + base + Math.sin(ph * 1.3 + slotOf(c) * pi) * 4);
    AN.y = boden(o) - 5;
    return AN;
  }

  // ---------------------------------------------------------------------------
  // Klettergerüst 30×32: Holzturm mit Dach, Netz, Kletterwand und Fahne. Antippen: die Fahne flattert.
  function drawKletter(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    // Fahne
    R(x + 15, y - 9, 1, 10, METAL);
    const schnell = s.open > 0 || s.wiggle > 0;
    const f = Math.floor(S.time * (schnell ? 6 : 1.5)) % 2;
    R(x + 16, y - 9, f ? 5 : 6, 2, YELLOW); R(x + 16, y - 7, f ? 6 : 5, 2, ORANGE);
    // Dach
    R(x + 3, y + 4, 24, 2, RED_D); R(x + 6, y + 2, 18, 2, RED); R(x + 10, y, 10, 2, RED_L);
    // Pfosten, Geländer, Plattform
    R(x + 3, y + 6, 2, h - 6, WOOD_D); R(x + 25, y + 6, 2, h - 6, WOOD_D);
    R(x + 3, y + 10, 24, 1, WOOD);
    box(x + 1, y + 15, 28, 3, WOOD); R(x + 2, y + 16, 26, 1, WOOD_L);
    // Netz links
    for (let i = 0; i < 3; i++) R(x + 6 + i * 3, y + 18, 1, h - 18, ROPE);
    for (let j = 0; j < 3; j++) R(x + 5, y + 21 + j * 4, 10, 1, ROPE);
    // Kletterwand rechts mit bunten Griffen
    box(x + 16, y + 18, 9, h - 18, WOOD);
    P(x + 18, y + 21, RED); P(x + 21, y + 24, YELLOW); P(x + 19, y + 27, BLUE); P(x + 22, y + 29, C.green);
  }
  // HD: Fahne weht langsam (ruhig ↔ weht.0, 1,5 Hz wie bisher); angetippt flattert sie schnell durch weht.0–2
  function spriteKletter(o, S) {
    const s = o.state;
    if (s.open > 0 || s.wiggle > 0) return FR.weht[Math.floor(S.time * 6) % 3];
    return Math.floor(S.time * 1.5) % 2 ? FR.weht[0] : FR.kletter;
  }
  // Nur im Park und nur bei passendem Abstand. Beide Teile bleiben weiterhin einzeln verschiebbar.
  function bruecke(S, turm) {
    if (!turm || turm.loc !== ORT || turm.id !== N('klettergeruest') || turm.held || turm.fallY != null) return null;
    const r = PS.Sim.findObj(S, N('rutsche'));
    return r && r.loc === ORT && !r.held && r.fallY == null && r.x - turm.x === 44 ? r : null;
  }
  function steg(a, S) {
    const turm = PS.Sim.findObj(S, N('klettergeruest'));
    if (!bruecke(S, turm)) return;
    const x = turm.x + 28, y = boden(turm) - 17;
    for (let i = 0; i <= 20; i++) {
      const dy = Math.round(-i * 0.45 + 2 * Math.sin(pi * i / 20));
      R(x + i, y + dy, 1, 3, C.woodDark);
      if (i % 3) R(x + i, y + dy, 1, 2, C.woodLight);
      if (i % 5 === 0) R(x + i, y + dy - 8, 1, 8, C.wood);
      P(x + i, y + dy - 8, C.woodDark);
    }
  }
  function kletterAnchor(S, c, o) {
    if (!o) return null;
    const k = useT(c), fy = boden(o);
    if (k < 2) { AN.x = o.x + 9; AN.y = fy - Math.round((17 * k) / 2); }
    else if (c.use.steg && bruecke(S, o)) {
      const dx = Math.min(20, Math.max(0, (k - 3.2) * 13));
      AN.x = o.x + Math.round(9 + Math.min(39, (k - 2) * 16));
      AN.y = fy - 17 + Math.round(-dx * 0.45 + 2 * Math.sin(pi * dx / 20));
      if (k >= 4.75) {
        const q = Math.min(1, (k - 4.75) / 1.35);
        AN.x = o.x + 48 + Math.round(26 * q);
        AN.y = fy - Math.round(26 * Math.min(1, (1 - q) * 1.35));
      }
    } else { AN.x = o.x + 15; AN.y = fy - 17; }
    return AN;
  }

  // ---------------------------------------------------------------------------
  // Trampolin 34×12: blaues Tuch, Netz. Antippen mit Springer: höher (hoch 0..3), danach Salto.
  const SPRUNG = 0.9;
  function saltoAlter(S, s) { return typeof s.saltoT === 'number' ? S.time - s.saltoT : 99; }
  function sprungHoehe(S, s) {
    const a = saltoAlter(S, s);
    if (a >= 0 && a < SALTO_DAUER) return Math.round(26 * Math.sin((pi * a) / SALTO_DAUER));
    const ph = (S.time % SPRUNG) / SPRUNG;
    return Math.round((6 + 5 * U.clamp(s.hoch || 0, 0, 3)) * Math.sin(pi * ph));
  }
  function drawTrampolin(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    // Netz hinten
    R(x + 1, y - 8, 1, 14, METAL); R(x + 32, y - 8, 1, 14, METAL);
    R(x + 1, y - 8, 32, 1, METAL_L);
    for (let i = 1; i < 6; i++) for (let j = 0; j < 3; j++) R(x + 1 + i * 5, y - 6 + j * 4, 1, 2, NETZ);
    // Tuch: gibt beim Landen nach
    const dip = tuchDip(S, s, o);
    // Rahmen und Beine
    R(x + 3, y + 8, 2, 4, METAL); R(x + 29, y + 8, 2, 4, METAL);
    R(x + 2, y + 11, 4, 1, INK); R(x + 28, y + 11, 4, 1, INK);
    box(x, y + 5, 34, 3, BLUE); R(x + 1, y + 6, 32, 1, BLUE_L);
    R(x + 6, y + 6, 22, 1, BLUE_D);
    if (dip > 0) R(x + 9, y + 8, 16, dip, BLUE_D);
  }
  // Wie tief das Tuch nachgibt (0–2): beim Landen des Springers bzw. nach dem Antippen
  function tuchDip(S, s, o) {
    if (o && S.chars && nutzer(S, o, -1)) { const hh = sprungHoehe(S, s); return hh < 2 ? 2 : hh < 4 ? 1 : 0; }
    if (s.open > 0) return U.clamp(Math.round(Math.abs(Math.sin(S.time * 12)) * Math.min(1, s.open) * 2), 0, 2);
    return 0;
  }
  function spriteTrampolin(o, S) { return FR.trampolin[tuchDip(S, o.state, o)]; }
  function huepfAnchor(S, c, o) {
    if (!o) return null;
    AN.x = o.x + 17;
    AN.y = boden(o) - 6 - sprungHoehe(S, o.state);
    return AN;
  }

  // Salto in 4 Phasen ohne Drehen (03 §1.1): Kopf oben, rechts, unten, links um den eingerollten Körper
  const SALTO_KOPF = [[0, -6], [6, 0], [0, 6], [-6, 0]];
  function saltoPhase(S, c) {
    const o = c && c.use ? PS.Sim.findObj(S, c.use.objId) : null;
    const s = o ? o.state : null;
    const a = s ? saltoAlter(S, s) : 0;
    return U.clamp(Math.floor((a / SALTO_DAUER) * 4), 0, 3);
  }
  // HD (plan/04 §6.2, Ganzkörper-Pose): Frame je Phase mit Kopf und Gesicht, Pivot = Fußpunkt F; der
  // Figuren-Kern (hd/figuren) färbt ihn mit den Farben der Figur um. Ohne Frames zeichnet drawSalto.
  function spriteSalto(c, S) { return FR.salto[saltoPhase(S, c)]; }
  function drawSalto(S, c, F) {
    const ph = saltoPhase(S, c);
    const x = F.x, fy = F.y, look = F.look || {}, out = F.out || {};
    const skin = look.skin || '#f6d0b1', hair = look.hair || C.brown;
    const shirt = out.shirt || C.red, pants = out.pants || C.blue;
    const cy = fy - 9;
    // eingerollter Körper
    R(x - 4, cy - 4, 9, 9, INK); R(x - 3, cy - 3, 7, 7, shirt);
    // Beine gegenüber dem Kopf
    const k = SALTO_KOPF[ph];
    R(x - k[0] / 2 - 1, cy - k[1] / 2 - 1, 3, 3, pants);
    // Kopf
    const hx = x + k[0], hy = cy + k[1];
    R(hx - 3, hy - 3, 7, 7, INK); R(hx - 2, hy - 2, 5, 5, skin);
    if (ph === 0) R(hx - 2, hy - 2, 5, 2, hair);
    else if (ph === 1) R(hx + 1, hy - 2, 2, 5, hair);
    else if (ph === 2) R(hx - 2, hy + 1, 5, 2, hair);
    else R(hx - 2, hy - 2, 2, 5, hair);
    // Augen zur Mitte hin
    P(hx - k[0] / 6 - 1, hy - k[1] / 6, INK); P(hx - k[0] / 6 + 1, hy - k[1] / 6, INK);
  }

  function trampolinTap(S, o, r) {
    const s = o.state;
    const c = nutzer(S, o, 0);
    if (!c) {
      s.open = 1.2;
      sfx(SND.boing, { pitch: 1.15, volume: 0.7 });
      puff(S, o, 'star', r.cx, r.y + 2, 2, { vy: -24 });
      return;
    }
    if ((s.hoch || 0) < 3) {
      s.hoch = (s.hoch || 0) + 1;
      s._hz = 0;
      sfx(SND.boing, { pitch: 1 + 0.15 * s.hoch });
      puff(S, o, 'sparkle', c.x, c.y - 20 - s.hoch * 5, 3, { spread: 5 });
      return;
    }
    salto(S, o, c);
  }
  function salto(S, o, c) {
    const s = o.state;
    if (saltoAlter(S, s) < SALTO_DAUER) return false;
    s.saltoT = S.time;
    s._hz = 0;
    if (c.use) c.use.pose = POSE.salto;
    const d = API.daten(S);
    d.salti = Math.min(1e6, d.salti + 1);
    sfx('whee', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 200 });
    PS.Sim.say(c, 'excited', 2);
    puff(S, o, 'star', c.x, c.y - 30, 6, { spread: 10, vy: -20 });
    PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
    PS.emit(N('salto'), { S, c, o });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Ententeich 70×12 (fest): Mama-Ente mit drei Küken in einer Reihe. Antippen: Wellenringe und Futter.
  function entenX(o, S, t) {
    const s = o.state;
    const idle = 35 + Math.sin(t * 0.21 + (o.x % 7)) * 22;
    const age = typeof s._ft === 'number' ? t - s._ft : 99;
    if (age < 0 || age > 10) return idle;
    const inn = age < 1.8 ? age / 1.8 : 1, aus = age > 7 ? (10 - age) / 3 : 1;
    const w = inn * inn * (3 - 2 * inn) * aus;
    return idle + ((typeof s._fx === 'number' ? s._fx : 35) - idle) * w;
  }
  function entenRichtung(o, S, t) { return entenX(o, S, t) - entenX(o, S, t - 0.25) >= 0 ? 1 : -1; }
  function drawEnte(mx, wl, d) {
    const fx = (dx, w) => (d > 0 ? mx + dx : mx - dx - w);
    R(mx - 4, wl - 3, 8, 4, INK); R(mx - 3, wl - 2, 6, 2, ENTE);
    R(fx(1, 4), wl - 6, 4, 4, INK); R(fx(2, 2), wl - 5, 2, 2, ENTE);
    R(fx(5, 2), wl - 4, 2, 1, ORANGE);
    P(fx(3, 1), wl - 5, INK);
    R(fx(-2, 3), wl - 2, 3, 1, ENTE_D);
    P(fx(-5, 1), wl - 3, INK);
  }
  function drawKueken(kx, wl, d) {
    const fx = (dx, w) => (d > 0 ? kx + dx : kx - dx - w);
    R(kx - 2, wl - 2, 4, 2, YELLOW);
    R(fx(0, 2), wl - 4, 2, 2, YELLOW);
    P(fx(2, 1), wl - 3, ORANGE);
    P(fx(1, 1), wl - 4, INK);
  }
  function drawTeich(x, y, w, h, s, S, o) {
    x = Math.round(x); y = Math.round(y);
    const winter = PS.Cal.season(S) === 'winter';
    const wa = winter ? EIS_W : WATER, wd = winter ? EIS_W_D : WATER_D;
    const t = S.time;
    // Schilf links
    R(x + 3, y + 1, 1, 6, SCHILF); R(x + 5, y, 1, 7, SCHILF); P(x + 5, y - 1, KOLBEN);
    // Wasser
    R(x + 3, y + 5, 64, 1, WATER_L);
    R(x + 2, y + 6, 66, 3, wa);
    R(x + 4, y + 9, 62, 1, wd);
    // Glitzern
    for (let i = 0; i < 3; i++) R(x + 6 + Math.floor((t * 4 + i * 21) % 56), y + 7 + (i % 2), 3, 1, WATER_L);
    // Wellenringe
    if (s.open > 0) {
      const rx = x + (typeof s._rx === 'number' ? s._rx : 35);
      const rw = Math.round((1.6 - s.open) * 9) + 1;
      R(rx - rw, y + 6, 2, 1, WATER_L); R(rx + rw - 1, y + 6, 2, 1, WATER_L);
      R(rx - (rw >> 1) - 1, y + 8, 2, 1, WATER_L); R(rx + (rw >> 1), y + 8, 2, 1, WATER_L);
    }
    // Steinrand
    R(x, y + 7, 3, 4, STONE); R(x + 67, y + 7, 3, 4, STONE);
    R(x + 2, y + 10, 66, 2, STONE);
    R(x + 2, y + 10, 66, 1, STONE_L);
    for (let i = 0; i < 4; i++) P(x + 9 + i * 16, y + 11, STONE_D);
    // Enten (Küken folgen mit Verzögerung in einer Reihe)
    const wl = y + 7;
    const mx = Math.round(x + U.clamp(entenX(o, S, t), 6, 64));
    const md = entenRichtung(o, S, t);
    for (let k = 3; k >= 1; k--) {
      const tk = t - 0.6 * k;
      const dk = entenRichtung(o, S, tk);
      const kx = Math.round(x + U.clamp(entenX(o, S, tk) - dk * (4 + 4 * k), 4, 66));
      drawKueken(kx, wl + (Math.floor(t * 1.5 + k) % 2), dk);
    }
    drawEnte(mx, wl, md);
    // Schilf rechts
    R(x + 61, y - 2, 1, 9, SCHILF); R(x + 63, y - 4, 1, 11, SCHILF); R(x + 65, y - 1, 1, 8, SCHILF);
    R(x + 63, y - 5, 2, 3, KOLBEN); R(x + 60, y - 3, 1, 2, KOLBEN);
  }
  // HD: Teich mit Schilf und Steinrand ist das Bild (Sommer oder Eis); darüber Glitzern, Wellenringe (R2) und
  // die Enten als Teil-Frames (Pivot = Punkt auf der Wasserlinie, Blick rechts, nach links gespiegelt).
  // Höchstens 12 Zeichenaufrufe: Bild + 4 Enten + 3 Glitzer + 4 Ringstücke.
  function spriteTeich(o, S) { return PS.Cal.season(S) === 'winter' ? FR.teichWinter : FR.teich; }
  function overlayTeich(x, y, w, h, s, S, o) {
    const t = S.time;
    for (let i = 0; i < 3; i++) R2(x + 6 + Math.floor((t * 4 + i * 21) % 56), y + 7 + (i % 2), 3, 0.5, WATER_L);
    if (s.open > 0) {
      const rx = x + (typeof s._rx === 'number' ? s._rx : 35);
      const rw = Math.round((1.6 - s.open) * 9) + 1;
      R2(rx - rw, y + 6, 2, 0.5, WATER_L); R2(rx + rw - 1, y + 6, 2, 0.5, WATER_L);
      R2(rx - (rw >> 1) - 1, y + 8, 2, 0.5, WATER_L); R2(rx + (rw >> 1), y + 8, 2, 0.5, WATER_L);
    }
    const wl = y + 7;
    for (let k = 3; k >= 1; k--) {
      const tk = t - 0.6 * k;
      const dk = entenRichtung(o, S, tk);
      const kx = x + U.clamp(entenX(o, S, tk) - dk * (4 + 4 * k), 4, 66);
      A.spr(FR.kueken, kx, wl + (Math.floor(t * 1.5 + k) % 2) * 0.5, dk < 0);
    }
    A.spr(FR.ente, x + U.clamp(entenX(o, S, t), 6, 64), wl, entenRichtung(o, S, t) < 0);
  }
  function teichTap(S, o, r) {
    const s = o.state;
    s._rx = U.randi(12, 58);
    s.open = 1.6;
    API.entenFuettern(S, o, s._rx);
    puff(S, o, N('tropfen'), r.x + s._rx, r.y + 6, 4, { spread: 3, vy: -30, g: 160, life: 0.7, floor: r.y + 7 });
  }

  // ---------------------------------------------------------------------------
  // Eiswagen 26×28: Wagen mit gestreiftem Schirm und Glöckchen; vorne die Sorte, die als Nächstes kommt.
  function drawEiswagen(x, y, w, h, s, S) {
    x = Math.round(x); y = Math.round(y);
    // Schirm
    R(x + 12, y + 5, 2, 10, METAL);
    R(x + 1, y + 5, 24, 2, RED); R(x + 5, y + 5, 4, 2, WHITE); R(x + 13, y + 5, 4, 2, WHITE); R(x + 21, y + 5, 4, 2, WHITE);
    R(x + 4, y + 3, 18, 2, RED); R(x + 8, y + 3, 3, 2, WHITE); R(x + 15, y + 3, 3, 2, WHITE);
    R(x + 8, y + 1, 10, 2, RED); R(x + 12, y + 1, 2, 2, WHITE);
    P(x + 12, y, METAL); P(x + 13, y, METAL);
    P(x + 3, y + 7, RED_D); P(x + 11, y + 7, RED_D); P(x + 19, y + 7, RED_D);
    // Glöckchen
    const sw = glockeSchwung(S, s);
    R(x + 21 + sw, y + 8, 3, 2, YELLOW); P(x + 22 + sw, y + 10, YELLOW_D);
    // Wagen
    box(x + 2, y + 13, 22, 3, C.greyLight);
    box(x + 1, y + 15, 24, 9, PINK);
    R(x + 2, y + 16, 22, 1, WHITE);
    R(x + 2, y + 21, 22, 1, PINK_D);
    R(x + 24, y + 14, 2, 1, METAL);
    // Bild der nächsten Sorte
    const d = S.ext && S.ext[ID];
    const e = API.EIS[(d ? d.eisSorte : 0) % API.EIS.length];
    R(x + 11, y + 17, 4, 2, e.col); P(x + 11, y + 17, e.hell);
    R(x + 12, y + 19, 2, 2, WAFFEL);
    // Räder
    R(x + 4, y + 23, 5, 5, INK); R(x + 5, y + 24, 3, 3, METAL_L); P(x + 6, y + 25, INK);
    R(x + 17, y + 23, 5, 5, INK); R(x + 18, y + 24, 3, 3, METAL_L); P(x + 19, y + 25, INK);
  }
  // Glocke schwingt nach dem Antippen (-1, 0, 1)
  const glockeSchwung = (S, s) => (s.open > 0 ? U.clamp(Math.round(Math.sin(S.time * 14) * Math.min(1, s.open)), -1, 1) : 0);
  // HD: Wagen ohne Glocke und Schild ist das Bild; Glocke und Schild der nächsten Sorte sind deckungsgleiche
  // Ebenen (gleicher Anker wie der Typ: unten links). Funktion statt Name: so zählen alle Ebenen
  // (spielplatz:eiswagen.*) im Vertragstest als erreichbar.
  function spriteEiswagen() { return FR.eiswagen; }
  function overlayEiswagen(x, y, w, h, s, S) {
    const d = S.ext && S.ext[ID];
    A.spr(FR.glocke[glockeSchwung(S, s) + 1], x, y + h);
    A.spr(FR.sorte[(d ? d.eisSorte : 0) % FR.sorte.length], x, y + h);
  }
  function eiswagenTap(S, o, r) {
    o.state.open = 1.4;
    sfx(SND.bimmel);
    puff(S, o, 'sparkle', r.x + 22, r.y + 9, 3, { spread: 3 });
  }

  // ---------------------------------------------------------------------------
  // Parkbank 26×10 und Laterne 10×30
  function drawBank(x, y) {
    x = Math.round(x); y = Math.round(y);
    box(x + 1, y, 24, 3, WOOD); R(x + 2, y + 1, 22, 1, WOOD_L);
    R(x + 4, y + 3, 1, 2, WOOD_D); R(x + 21, y + 3, 1, 2, WOOD_D);
    R(x, y + 2, 2, 3, METAL); R(x + 24, y + 2, 2, 3, METAL);
    box(x, y + 4, 26, 3, WOOD); R(x + 1, y + 5, 24, 1, WOOD_L);
    R(x + 2, y + 7, 2, 3, METAL); R(x + 22, y + 7, 2, 3, METAL);
  }
  function spriteLaterne(o, S, night) { return o.state.on ? FR.laterneAn : night ? FR.laterneNacht : FR.laterne; }
  function drawLaterne(x, y, w, h, s, S, o, night) {
    x = Math.round(x); y = Math.round(y);
    R(x + 2, y + 27, 6, 3, METAL); R(x + 1, y + 29, 8, 1, INK);
    R(x + 4, y + 8, 2, 19, METAL); R(x + 4, y + 8, 1, 19, METAL_L);
    R(x + 1, y + 2, 8, 7, INK);
    R(x + 2, y + 3, 6, 5, s.on ? LAMPE_AN : night ? GLAS_NACHT : LAMPE_AUS);
    if (s.on) P(x + 3, y + 4, WHITE);
    R(x, y, 10, 2, METAL); P(x + 4, y - 1, METAL); P(x + 5, y - 1, METAL);
  }

  // ---------------------------------------------------------------------------
  // Tore 14×26: Parktor (zurück nach Hause, fest) und Gartentor (in den Park, aus der Kiste)
  const HAUS = { rows: ['..rr..', '.rrrr.', 'rrrrrr', '.wwdw.', '.wwdw.'], pal: { r: C.red, w: C.wallOutDark, d: C.woodDark } };
  const RUTSCHE = { rows: ['l.....', 'lrr...', 'l..r..', 'l...r.', 'l....r'], pal: { l: C.woodDark, r: C.red } };
  function drawTor(x, y, s, bild) {
    x = Math.round(x); y = Math.round(y);
    box(x, y + 4, 3, 22, WOOD); box(x + 11, y + 4, 3, 22, WOOD);
    R(x + 1, y + 3, 12, 2, WOOD_D);
    box(x + 2, y - 5, 10, 8, WHITE, WOOD_D);
    A.map(x + 4, y - 4, bild.rows, bild.pal);
    if (s.open > 0) {
      R(x + 9, y + 11, 2, 14, WOOD_D);
    } else {
      R(x + 3, y + 12, 8, 1, WOOD_D); R(x + 3, y + 20, 8, 1, WOOD_D);
      R(x + 4, y + 11, 1, 14, WOOD); R(x + 6, y + 11, 1, 14, WOOD); R(x + 8, y + 11, 1, 14, WOOD);
    }
  }
  const spriteParktor = (o) => FR.parktor[o.state.open > 0 ? 1 : 0];
  const spriteGartentor = (o) => FR.gartentor[o.state.open > 0 ? 1 : 0];
  function torTap(S, o, r) {
    o.state.open = 1.6;
    sfx('door', { pitch: 1.2, volume: 0.7 });
    puff(S, o, 'sparkle', r.cx, r.y - 2, 3, { spread: 4 });
  }

  // ---------------------------------------------------------------------------
  const types = {
    [TYP.rutsche]: {
      w: 30, h: 30, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['spielplatz', 'spielgeraet'],
      catalog: { group: 'draussen', order: 60, price: 8 },
      sprite: FR.rutsche, overlay: overlayRutsche,
      draw: drawRutsche,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('whee', { pitch: 1.6, volume: 0.5 });
        puff(S, o, 'star', r.x + 6, r.y, 1, { vy: -16 });
      },
      use: {
        need: 'fun', rate: 14, dur: 6, pose: POSE.rutschen, slots: [4], stages: ALLE, prefer: KINDER,
        appeal: lust,
        start(S, c, o) { o.state._wn = -1; },
        end(S, c, o, interrupted) { feelVerspielt(S, c, interrupted); },
      },
    },
    [TYP.wippe]: {
      w: 40, h: 10, movable: true, place: 'aussen', tags: ['spielplatz', 'spielgeraet'],
      catalog: { group: 'draussen', order: 61, price: 6 },
      sprite: spriteWippe, overlay: overlayWippe,
      draw: drawWippe,
      tap(S, o, r) {
        o.state.wiggle = 2;
        sfx(SND.wippe);
        puff(S, o, 'sparkle', r.cx, r.y, 2, { spread: 10 });
      },
      use: {
        need: 'fun', rate: 13, dur: 7, pose: POSE.wippen, slots: [4, 36], sitY: 5, stages: ALLE, prefer: KINDER,
        appeal: lust, sfx: SND.wippe,
        end(S, c, o, interrupted) { feelVerspielt(S, c, interrupted); },
      },
    },
    [TYP.karussell]: {
      w: 30, h: 10, movable: true, place: 'aussen', tags: ['spielplatz', 'spielgeraet'],
      catalog: { group: 'draussen', order: 62, price: 8 },
      state: { v: 0 }, resetOnLoad: { v: 0 },
      sprite: spriteKarussell,
      draw: drawKarussell,
      tap(S, o, r) {
        const s = o.state;
        s.v = Math.min(1, (s.v || 0) + 0.34);
        sfx(SND.karussell, { pitch: 0.9 + 0.3 * s.v });
        puff(S, o, 'star', r.cx, r.y - 2, 1 + Math.round(s.v * 2), { spread: 8, vy: -20 });
      },
      // Drehung: Phase weiterzählen, Schwung klingt langsam aus; wer mitfährt, hält es in Fahrt
      tick(S, o, dt) {
        const s = o.state, besetzt = !!(o.occ && (o.occ[0] || o.occ[1]));
        s.v = besetzt ? Math.max(s.v || 0, 0.45) : Math.max(0, (s.v || 0) - dt * 0.06);
        s._ph = ((typeof s._ph === 'number' ? s._ph : 0) + dt * (0.5 + 3.5 * s.v)) % 1000;
      },
      use: {
        need: 'fun', rate: 13, dur: 7, pose: POSE.karussell, slots: [8, 22], sitY: 4, stages: ALLE, prefer: KINDER,
        appeal: lust, sfx: SND.karussell,
        end(S, c, o, interrupted) { feelVerspielt(S, c, interrupted); },
      },
    },
    [TYP.kletter]: {
      w: 30, h: 32, movable: true, layer: PS.LAYER.FURN, place: 'aussen', skill: 'sport', tags: ['spielplatz', 'spielgeraet'],
      catalog: { group: 'draussen', order: 63, price: 10 },
      sprite: spriteKletter,
      draw: drawKletter,
      tap(S, o, r) {
        o.state.open = 1.6;
        sfx('swing', { pitch: 1.6, volume: 0.5 });
        puff(S, o, 'sparkle', r.x + 19, r.y - 8, 3, { spread: 4 });
      },
      use: {
        need: 'fun', rate: 12, dur: 7, pose: POSE.klettern, slots: [9], stages: ALLE, prefer: KINDER,
        appeal: lust,
          start(S, c, o) {
            o.state._winkt = null;
            const r = bruecke(S, o);
            if (r && !(r.occ && r.occ[0])) { c.use.steg = true; c.dir = 1; }
          },
          tick(S, c, o) {
            if (!c.use.steg) return;
            const r = bruecke(S, o);
            if (!r || (c.use.t < 4.75 && r.occ && r.occ[0])) { c.use.steg = false; return; }
            if (c.use.t >= 4.75 && !c.use.rutscht) {
              c.use.rutscht = true;
              if (PS.Sim.isVisible(S, ORT)) sfx('whee', { pitch: 1.1 });
            }
            if (c.use.t >= 6.1 && !c.use.unten) {
              c.use.unten = true; c.x = r.x + 30;
              puff(S, o, 'star', c.x, c.y - 5, 4, { spread: 5 });
            }
          },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          PS.Feelings.cause(S, c, 'stolz', { staerke: 2, quelle: ID });
        },
      },
    },
    [TYP.trampolin]: {
      w: 34, h: 12, movable: true, place: 'aussen', skill: 'sport', tags: ['spielplatz', 'spielgeraet'],
      catalog: { group: 'draussen', order: 64, price: 9, hidden: true },
      state: { hoch: 0, saltoT: -99 }, resetOnLoad: { hoch: 0 },
      sprite: spriteTrampolin,
      draw: drawTrampolin,
      tap: trampolinTap,
      // langsam wieder niedriger; nach dem Salto zurück in die Hüpf-Pose
      tick(S, o, dt) {
        const s = o.state;
        if (s.hoch > 0) {
          s._hz = (s._hz || 0) + dt;
          if (s._hz > 6) { s._hz = 0; s.hoch--; }
        }
        if (saltoAlter(S, s) >= SALTO_DAUER) {
          const c = nutzer(S, o, 0);
          if (c && c.use.pose === POSE.salto) c.use.pose = POSE.huepfen;
        }
      },
      use: {
        need: 'fun', rate: 15, dur: 7, pose: POSE.huepfen, slots: [17], stages: ALLE, prefer: KINDER,
        appeal: lust, sfx: SND.boing,
        end(S, c, o, interrupted) {
          if (c.use && c.use.pose === POSE.salto) c.use.pose = POSE.huepfen;
          feelVerspielt(S, c, interrupted);
        },
      },
    },
    [TYP.teich]: {
      w: 70, h: 12, movable: false, layer: PS.LAYER.BACK, place: 'aussen', tags: ['spielplatz', 'wasser', 'enten'],
      sprite: spriteTeich, overlay: overlayTeich,
      draw: drawTeich,
      tap: teichTap,
      use: {
        need: 'fun', rate: 11, dur: 7, pose: POSE.fuettern, slots: [-4, 74], stages: ALLE, sfx: SND.quak,
        appeal(S, c) { return PS.Env.weather(S) === 'regen' ? 0.4 : 1; },
        end(S, c, o, interrupted) { feelVerspielt(S, c, interrupted); },
      },
    },
    [TYP.eiswagen]: {
      w: 26, h: 28, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['spielplatz', 'essen', 'eis'],
      catalog: { group: 'draussen', order: 65, price: 12 },
      sprite: spriteEiswagen, overlay: overlayEiswagen,
      draw: drawEiswagen,
      tap: eiswagenTap,
      use: {
        need: 'hunger', rate: 4, dur: 2.5, pose: POSE.eis, slots: [-4], stages: ALLE, sfx: SND.bimmel,
        appeal(S, c) { return PS.Env.weather(S) === 'schnee' ? 0.5 : PS.Cal.season(S) === 'sommer' ? 1.4 : 1; },
        end(S, c, o, interrupted) { if (!interrupted) API.eisGeben(S, c, o); },
      },
    },
    [TYP.bank]: {
      w: 26, h: 10, movable: true, layer: PS.LAYER.FURN, place: 'aussen', tags: ['spielplatz', 'sitz', 'bank'],
      catalog: { group: 'draussen', order: 66, price: 3 },
      sprite: FR.bank,
      draw: drawBank,
      tap: 'wiggle',
      use: { need: 'energy', rate: 5, dur: 8, pose: POSE.sitzen, slots: [7, 19], sitY: 5 },
    },
    [TYP.laterne]: {
      w: 10, h: 30, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['spielplatz', 'licht', 'laterne'],
      catalog: { group: 'draussen', order: 67, price: 3, hidden: true },
      sprite: spriteLaterne,
      draw: drawLaterne,
      tap: 'light',
    },
    [TYP.parktor]: {
      w: 14, h: 26, movable: false, layer: PS.LAYER.TALL, place: 'aussen', tags: ['spielplatz', 'tor'],
      portal: { to: 'zuhause' },
      sprite: spriteParktor,
      draw(x, y, w, h, s) { drawTor(x, y, s, HAUS); },
      tap: torTap,
    },
    [TYP.gartentor]: {
      w: 14, h: 26, movable: true, layer: PS.LAYER.TALL, place: 'aussen', tags: ['spielplatz', 'tor'],
      catalog: { group: 'draussen', order: 59, price: 0 },
      portal: { to: ORT, arriveAt: N('parktor') },
      sprite: spriteGartentor,
      draw(x, y, w, h, s) { drawTor(x, y, s, RUTSCHE); },
      tap: torTap,
    },
  };

  // ---------------------------------------------------------------------------
  // Posen der Spielgeräte (02 §4.5)
  const poses = {
    [POSE.rutschen]: {
      face: 'happy',
      anchor: rutschAnchor,
      arms(t, c) {
        const k = rutschPhase(c);
        if (k < 1.2) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; }
        return k < 2.5 ? [1, 1] : [1, 0];
      },
      fx: { every: 0.3, run(S, c, o) {
        const n = Math.floor(useT(c) / RUTSCH_ZYKLUS), k = rutschPhase(c);
        if (k >= 1.6 && o.state._wn !== n) {
          o.state._wn = n;
          sfx('whee', { pitch: (c.voice && c.voice.pitch ? c.voice.pitch : 220) / 220, volume: 0.8 });
        }
        if (k >= 2.5 && k < 2.8) puff(S, o, 'sparkle', o.x + 30, boden(o) - 4, 2, { spread: 4 });
      } },
    },
    [POSE.wippen]: {
      sitting: true, face: 'happy',
      anchor: wippAnchor,
      arms() { return [1, 1]; },
      fx: { every: 1.2, run(S, c, o) { if (slotOf(c) === 0 && U.chance(0.6)) sfx(SND.wippe, { volume: 0.5, pitch: U.rand(0.92, 1.08) }); } },
    },
    [POSE.karussell]: {
      sitting: true, face: 'happy',
      anchor: karuAnchor,
      arms(t) { return [1, Math.floor(t * 2) % 2]; },
      fx: { every: 1.6, run(S, c, o) {
        if (slotOf(c) === 0) sfx(SND.karussell, { volume: 0.45, pitch: U.rand(0.92, 1.08) });
        puff(S, o, 'star', c.x, c.y - 20, 1, { vy: -14 });
      } },
    },
    [POSE.klettern]: {
      face: 'happy',
      anchor: kletterAnchor,
      arms(t, c) {
        if (useT(c) < 2) { const a = Math.floor(t * 4) % 2; return [a, 1 - a]; }
        return [0, 1];   // oben: winken
      },
      bob(t, c) { return useT(c) >= 2 ? -Math.round(Math.abs(Math.sin(t * 4))) : 0; },
      fx: { every: 0.8, run(S, c, o) {
        if (useT(c) < 2) { sfx('step', { pitch: 1.3, volume: 0.5 }); return; }
        if (o.state._winkt !== c.id) {
          o.state._winkt = c.id;
          PS.Sim.say(c, 'happy', 2);
          puff(S, o, 'sparkle', c.x, c.y - 26, 4, { spread: 6 });
        }
      } },
    },
    [POSE.huepfen]: {
      face: 'happy',
      anchor: huepfAnchor,
      arms(t, c) { return [1, 1]; },
      fx: { every: SPRUNG, run(S, c, o) {
        sfx(SND.boing, { volume: 0.45, pitch: 1 + 0.1 * (o.state.hoch || 0) });
        // ab und zu ein Salto von selbst
        if ((o.state.hoch || 0) >= 2 && U.chance(0.15)) salto(S, o, c);
      } },
    },
    [POSE.salto]: {
      face: 'happy',
      anchor: huepfAnchor,
      sprite: spriteSalto,
      draw: drawSalto,
    },
    [POSE.fuettern]: {
      face: 'happy',
      arms(t) { return [0, Math.floor(t * 2) % 2]; },
      fx: { every: 1.4, run(S, c, o) {
        const rel = U.clamp(c.x - o.x + (slotOf(c) === 0 ? 14 : -14), 6, 64);
        API.entenFuettern(S, o, rel);
      } },
    },
    [POSE.eis]: {
      face: 'happy',
      arms() { return [0, 1]; },
    },
    [POSE.sitzen]: { sitting: true },
  };

  // ---------------------------------------------------------------------------
  // Aufstellung im Park (01 §3 Nr. 10); dazu Schaukel, Sandkasten und Apfelbaum des Grundhauses
  const P_ = (id, type, x) => ({ id: N(id), type, loc: ORT, level: 0, x });
  const placements = [
    P_('parktor', TYP.parktor, 2),
    P_('laterne', TYP.laterne, 20),
    P_('bank', TYP.bank, 34),
    P_('klettergeruest', TYP.kletter, 66),
    P_('rutsche', TYP.rutsche, 110),
    P_('wippe', TYP.wippe, 143),
    P_('karussell', TYP.karussell, 186),
    P_('trampolin', TYP.trampolin, 220),
    P_('schaukel', 'swing', 260),
    P_('sandkasten', 'sandbox', 296),
    P_('baum', 'tree', 332),
    P_('ententeich', TYP.teich, 374),
    P_('eiswagen', TYP.eiswagen, 448),
    P_('laterne2', TYP.laterne, 478),
  ];

  PS.Packs.addTo(ID, { types, poses, placements,
    render: [{ id: N('steg'), z: PS.Z.OBJECTS - 1, loc: ORT, draw: steg }],
    loaded(S) {
      // Ausschließlich die unveränderte alte Aufstellung nachrüsten.
      const alt = [184, 66, 102, 148], neu = placements.slice(3, 7);
      const objekte = neu.map(p => PS.Sim.findObj(S, p.id));
      if (objekte.every((o, i) => o && o.loc === ORT && o.x === alt[i]) &&
          !S.objects.some(o => o.loc === ORT && !objekte.includes(o) && o.x < 216 && o.x + PS.R.types[o.type].w > 66)) {
        objekte.forEach((o, i) => { o.x = neu[i].x; });
      }
    },
  });
})(globalThis.PS = globalThis.PS || {});
