// Pack „Ausflug“, Datei 3 von 4: am Teich.
// Teich (Enten mit drei Küken, Fische, Schilf; Antippen: Wellenringe, ein Fisch springt, die Ente quakt;
// im Winter zugefroren: eine Ente rutscht übers Eis), Steg (Angeln = fangen und freilassen: auswerfen,
// warten, der Schwimmer taucht, der Fisch wird fröhlich hochgehalten und springt zurück ins Wasser; nie ein
// Haken am Fisch), Seerosen mit Frosch (hüpft beim Antippen hinüber; im Winter hält er Winterruhe).
// Benutzen: Enten füttern oder (Winter) schlittern am Teich, angeln oder (Winter) auf dem Steg sitzen.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'ausflug';
  const N = (k) => ID + ':' + k;
  const def = PS.Packs.def(ID);
  const api = (def && def.api) || {};
  const F = api._farben || {};
  const T = api.T || {};
  const gefroren = (S) => api.gefroren(S);
  const laufzeit = (c) => api._laufzeit(c);
  const gefuehl = (S, c, art, st) => api._gefuehl(S, c, art, st);
  const sichtbar = (S, o) => api._sichtbar(S, o);
  const ortVon = (e) => api._ortVon(e);
  const boden = (o) => { const L = PS.Loc.of(o); return L && L.floorY ? L.floorY(o.level || 0) : 190; };

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const ARME_UNTEN = [0, 0], ARME_HOCH = [1, 1], ARM_R = [0, 1];
  const phaseOf = (c) => (c._ausflug ? c._ausflug.p : 0);
  const modeOf = (c) => (c._ausflug ? c._ausflug.m : '');
  const PKT = { x: 0, y: 0 };

  const WASSER = F.WASSER || C.glass, WASSER_L = F.WASSER_L || C.white, WASSER_D = F.WASSER_D || C.blue;
  const EIS = F.EIS || C.white, EIS_D = F.EIS_D || C.greyLight, SCHNEE = F.SCHNEE || C.white;
  const FISCHE = F.FISCHE || [C.orange, C.teal, C.green, C.pink];
  const ENTE = C.white, ENTE_D = U.mix(C.white, C.grey, 0.45), KUEKEN = C.yellow;
  const SCHILF = C.grassDark, SCHILF_W = U.mix(C.woodLight, C.white, 0.3), KOLBEN = C.brown;
  const FROSCH = C.green, FROSCH_L = U.mix(C.green, C.white, 0.45);
  const SEEROSE = U.mix(C.grassDark, C.teal, 0.3), SEEROSE_L = U.mix(SEEROSE, C.white, 0.3);
  const SEEROSE_W = U.mix(SEEROSE, C.white, 0.55);

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4, Blatt art/ausflug.*): Teich (Glitzern als frameTag), Steg, Seerosen je Froschplatz
  // und Winter; Enten, Küken, Fische, Frosch, Wellenring, Angelrute und Schwimmer sind Teile mit Pivot am
  // Bezugspunkt der alten Zeichenfunktion und werden in overlay bzw. der Pose an berechneten Stellen gesetzt.
  // Angelschnur bleibt Code (Halbpixel). draw bleibt als Rückfall (Mischbetrieb), bis H3 es löscht.
  const spr = (name, x, y, flip) => A.spr(name, x, y, flip);
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');
  const nr = (v, n) => { const i = v | 0; return i < 0 ? 0 : i >= n ? n - 1 : i; };
  const vier = (v) => ((v | 0) % 4 + 4) % 4;
  const B = {
    teich: N('teich'), teichWinter: N('teich.winter'), welle: [0, 1, 2, 3].map((i) => N('teich.welle.' + i)),
    steg: [N('steg'), N('steg.winter')],
    seerosen: N('seerosen'), links: N('seerosen.links'), rechts: N('seerosen.rechts'), rosenWinter: N('seerosen.winter'),
    ente: N('ente'), enteFutter: N('ente.futter'), enteEis: N('ente.eis'), kueken: N('kueken'), kuekenNick: N('kueken.nick'),
    fisch: [0, 1, 2, 3].map((i) => N('fisch.' + i)), frosch: N('frosch'), froschSprung: N('frosch.sprung'),
    rute: [0, 1].map((i) => 'pose.' + N('angeln') + '.over.' + i), schwimmer: N('schwimmer'),
  };
  api._BT = B;

  // Fisch 8×4, schaut nach links; froh: mit Lächeln
  function fisch(x, y, col, froh) {
    box(x, y, 6, 4, col);
    R(x + 6, y + 1, 1, 2, col); P(x + 7, y, col); P(x + 7, y + 3, col);
    P(x + 1, y + 1, C.ink);
    P(x + 3, y + 1, C.white);
    if (froh) P(x + 1, y + 2, C.ink);
  }

  // Ente von der Seite; y = Wasserlinie bzw. Eis (Unterkante)
  function ente(x, y, dir, futter) {
    box(x - 4, y - 4, 8, 4, ENTE);
    R(x - 2 * dir - (dir < 0 ? 1 : 0), y - 3, 3, 1, ENTE_D);
    const kx = dir > 0 ? x + 2 : x - 5, ky = y - 7 + (futter ? 2 : 0);
    box(kx, ky, 4, 4, ENTE);
    R(dir > 0 ? kx + 4 : kx - 2, ky + 2, 2, 1, C.orange);
    P(dir > 0 ? kx + 2 : kx + 1, ky + 1, C.ink);
  }
  function kueken(x, y, dir, nick) {
    R(x - 2, y - 2, 4, 2, KUEKEN);
    const kx = dir > 0 ? x + 1 : x - 2;
    R(kx, y - 4 + nick, 2, 2, KUEKEN);
    P(dir > 0 ? kx + 2 : kx - 1, y - 3 + nick, C.orange);
  }

  function schilf(x, y0, winter) {
    const col = winter ? SCHILF_W : SCHILF;
    for (let i = 0; i < 3; i++) R(x + i * 2, y0 - 7 - (i % 2) * 3, 1, 10 + (i % 2) * 3, col);
    R(x, y0 - 10, 1, 3, KOLBEN); R(x + 2, y0 - 13, 1, 3, KOLBEN);
    if (winter) { P(x, y0 - 11, C.white); P(x + 2, y0 - 14, C.white); }
  }

  // ---------------------------------------------------------------------------
  // Teich
  const WELLE_T = 1.2, SPRUNG_T = 1, RUTSCH_T = 2;

  function zeichneTeich(x, y, w, h, s, S) {
    const y0 = y + h, eis = gefroren(S), t = S.time;
    R(x - 2, y0 + 1, w + 4, 25, eis ? EIS : WASSER);
    R(x - 2, y0 + 1, w + 4, 1, eis ? C.white : WASSER_L);
    R(x + 8, y0 + 13, w - 16, 13, eis ? EIS_D : WASSER_D);
    for (let i = 0; i < 3; i++) {
      const gx = x + 16 + ((i * 31 + Math.floor(t * (eis ? 0.6 : 3))) % (w - 24));
      R(gx, y0 + 4 + i * 3, eis ? 2 : 4, 1, eis ? C.white : WASSER_L);
    }
    schilf(x + 1, y0 + 2, eis);
    schilf(x + w - 7, y0 + 2, eis);
    // Wellenringe
    if (s.welle > 0 && !eis) {
      const r = 2 + Math.round((WELLE_T - s.welle) * 10), cx = x + 46;
      R(cx - r, y0 + 3, 2, 1, WASSER_L); R(cx + r - 1, y0 + 3, 2, 1, WASSER_L);
      R(cx - (r >> 1), y0 + 5, r, 1, WASSER_L);
    }
    // ein Fisch springt (fröhlich, im Bogen)
    if (s.sprung > 0 && !eis) {
      const k = 1 - s.sprung / SPRUNG_T;
      fisch(x + 40 + Math.round(k * 14), y0 - Math.round(Math.sin(k * Math.PI) * 12), FISCHE[(s.fisch | 0) % 4], true);
    }
    // Enten: Mutter vorne, drei Küken in einer Reihe dahinter
    let ex, dir;
    if (eis) {
      const k = s.rutsch > 0 ? 1 - s.rutsch / RUTSCH_T : 1;
      ex = x + 14 + Math.round(k * 64);
      dir = 1;
      ente(ex, y0 + 1, dir, false);
      P(ex - 1, y0 + 1, C.orange); P(ex + 1, y0 + 1, C.orange);
      for (let i = 0; i < 3; i++) kueken(x + 88 - i * 6, y0 + 1, -1, 0);
      return;
    }
    if (s.futter > 0) { ex = x + 18; dir = -1; }
    else {
      // Die Entenfamilie schwimmt gemächlich links im Teich hin und her: Küken nie unter den Seerosen (ab x + 52)
      // und nie im Schilf (bis x + 6)
      const ph = (t * 0.05) % 2, tri = Math.abs(ph - 1);
      ex = x + 25 + Math.round((1 - tri) * 9);
      dir = ph < 1 ? 1 : -1;
    }
    const wob = Math.floor(t * 2) % 2;
    const nick = s.futter > 0 ? Math.floor(t * 3) % 2 : 0;
    ente(ex, y0 + 3 + wob, dir, nick === 1);
    for (let i = 0; i < 3; i++) kueken(ex - dir * (8 + i * 5), y0 + 3 + ((wob + i) % 2), dir, s.futter > 0 ? (Math.floor(t * 3) + i) % 2 : 0);
  }

  // HD-Teile des Teichs: Wellenring, springender Fisch, Entenfamilie (Mutter vorn, drei Küken dahinter)
  function teichOverlay(x, y, w, h, s, S) {
    const y0 = y + h, eis = gefroren(S), t = S.time;
    if (eis) {
      const k = s.rutsch > 0 ? 1 - s.rutsch / RUTSCH_T : 1;
      spr(B.enteEis, x + 14 + Math.round(k * 64), y0 + 1, false);                 // steht mit Füßen auf dem Eis
      for (let i = 0; i < 3; i++) spr(B.kueken, x + 88 - i * 6, y0 + 1, true);
      return;
    }
    if (s.welle > 0) spr(B.welle[nr((1 - s.welle / WELLE_T) * 4, 4)], x + 46, y0 + 4);
    if (s.sprung > 0) {
      const k = 1 - s.sprung / SPRUNG_T;
      spr(B.fisch[vier(s.fisch)], x + 40 + Math.round(k * 14), y0 - Math.round(Math.sin(k * Math.PI) * 12));
    }
    let ex, dir;
    if (s.futter > 0) { ex = x + 18; dir = -1; }
    else {
      const ph = (t * 0.05) % 2, tri = Math.abs(ph - 1);
      ex = x + 25 + Math.round((1 - tri) * 9);
      dir = ph < 1 ? 1 : -1;
    }
    const wob = Math.floor(t * 2) % 2;
    const nick = s.futter > 0 ? Math.floor(t * 3) % 2 : 0;
    spr(nick === 1 ? B.enteFutter : B.ente, ex, y0 + 3 + wob, dir < 0);
    for (let i = 0; i < 3; i++) {
      const kn = s.futter > 0 ? (Math.floor(t * 3) + i) % 2 : 0;
      spr(kn ? B.kuekenNick : B.kueken, ex - dir * (8 + i * 5), y0 + 3 + ((wob + i) % 2), dir < 0);
    }
  }

  function tippeTeich(S, o, r) {
    const s = o.state, wy = boden(o) + 2;
    if (gefroren(S)) {
      s.rutsch = RUTSCH_T;                          // die Ente rutscht vorsichtig übers Eis
      PS.Sim.sfx(N('ice_slide'));
      PS.Sim.sfx(N('ice_ting'), { volume: 0.6 });
      PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, wy, 5, { spread: 20 });
      return;
    }
    s.welle = WELLE_T;
    s.sprung = SPRUNG_T;
    s.fisch = ((s.fisch | 0) + 1) % 4;
    PS.Sim.sfx(N('pond_plop'));
    PS.Sim.sfx(N('duck_quack'), { volume: 0.8 });
    PS.Sim.puff(S, ortVon(o), N('tropfen'), o.x + 46, wy, 6, { spread: 6, vy: -40, g: 160, life: 0.8, floor: wy + 2 });
  }

  function tickTeich(S, o, dt) {
    const s = o.state;
    if (s.welle > 0) s.welle = Math.max(0, s.welle - dt);
    if (s.futter > 0) s.futter = Math.max(0, s.futter - dt);
    if (s.rutsch > 0) s.rutsch = Math.max(0, s.rutsch - dt);
    if (s.sprung > 0) {
      s.sprung -= dt;
      if (s.sprung <= 0) {
        s.sprung = 0;
        if (sichtbar(S, o)) {
          const wy = boden(o) + 2;
          PS.Sim.puff(S, ortVon(o), N('tropfen'), o.x + 54, wy, 4, { spread: 3, vy: -30, g: 160, life: 0.7, floor: wy + 2 });
          PS.Sim.sfx(N('fish_splash'), { volume: 0.6 });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Steg: Angeln = fangen und freilassen. Zeitplan (Spielsekunden):
  // 1 auswerfen · 2 warten · 3 Schwimmer taucht · 4 Fisch hochhalten · 5 freilassen · 6 winken
  const ANGEL_DUR = 9;
  const angelPhase = (z) => (z < 1 ? 1 : z < 5 ? 2 : z < 5.8 ? 3 : z < 7.6 ? 4 : z < 8.4 ? 5 : 6);

  function zeichneSteg(x, y, w, h, s, S) {
    const y0 = y + h, eis = gefroren(S);
    R(x + 6, y0, 2, 5, C.woodDark);                                  // Pfosten an Land
    for (let i = 0; i < 2; i++) R(x + 38 + i * 10, y0, 2, 20, C.woodDark);   // Pfosten im Wasser
    R(x, y0 - 3, w, 4, C.ink);
    R(x + 1, y0 - 2, w - 2, 2, C.wood);
    R(x + 1, y0 - 2, w - 2, 1, C.woodLight);
    for (let i = 0; i < 5; i++) P(x + 6 + i * 9, y0 - 1, C.woodDark);
    R(x + w - 3, y0 - 9, 2, 6, C.woodDark);                          // Poller am Ende
    R(x + w - 4, y0 - 10, 4, 1, C.woodDark);
    if (eis) { R(x + 1, y0 - 4, w - 2, 1, SCHNEE); R(x + w - 4, y0 - 11, 4, 1, C.white); }
    if (s.sprung > 0 && !eis) {                                       // Antippen: ein Fisch springt am Steg
      const k = 1 - s.sprung / SPRUNG_T;
      fisch(x + w + 4 - Math.round(k * 10), y0 + 2 - Math.round(Math.sin(k * Math.PI) * 14), FISCHE[(s.fisch | 0) % 4], true);
    }
  }

  // HD: am Steg springt ein Fisch (Pivot = linke obere Ecke wie fisch())
  function stegOverlay(x, y, w, h, s, S) {
    if (!(s.sprung > 0) || gefroren(S)) return;
    const k = 1 - s.sprung / SPRUNG_T;
    spr(B.fisch[vier(s.fisch)], x + w + 4 - Math.round(k * 10), y + h + 2 - Math.round(Math.sin(k * Math.PI) * 14));
  }

  function tippeSteg(S, o, r) {
    const s = o.state, wy = boden(o) + 2;
    if (gefroren(S)) {
      s.wiggle = 0.8;
      PS.Sim.sfx(N('ice_ting'));
      PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + r.w, wy, 4, { spread: 6 });
      return;
    }
    s.sprung = SPRUNG_T;
    s.fisch = ((s.fisch | 0) + 1) % 4;              // Durchwechseln: jedes Mal ein anderer Fisch
    PS.Sim.sfx(N('pond_plop'));
    PS.Sim.puff(S, ortVon(o), N('tropfen'), r.x + r.w + 2, wy, 5, { spread: 4, vy: -36, g: 160, life: 0.8, floor: wy + 2 });
  }

  function tickSteg(S, o, dt) {
    const s = o.state;
    if (s.sprung > 0) s.sprung = Math.max(0, s.sprung - dt);
    if (!s.nutzer) return;
    const vor = angelPhase(s.zeit);
    s.zeit += dt;
    const c = api._figur(S, s.nutzer);
    if (!c || c.mode !== 'use') { s.nutzer = ''; s.zeit = 0; if (c) laufzeit(c).p = 0; return; }
    const lz = laufzeit(c);
    lz.t = s.zeit;
    if (lz.m !== 'angeln') { lz.p = 2; return; }
    const ph = angelPhase(s.zeit);
    lz.p = ph;
    if (ph === vor || !sichtbar(S, o)) return;
    const wy = boden(o) + 2, ex = o.x + 56;
    if (ph === 3) PS.Sim.sfx(N('pond_plop'), { volume: 0.6 });
    else if (ph === 4) {
      PS.Sim.sfx(N('fish_reel'));
      PS.Sim.sfx(N('fish_happy'));
      PS.Sim.puff(S, ortVon(o), 'sparkle', o.x + 44, wy - 34, 6, { spread: 6 });
      PS.Sim.say(c, 'excited', 2);
    } else if (ph === 5) {
      PS.Sim.sfx(N('fish_splash'));
      PS.Sim.puff(S, ortVon(o), N('tropfen'), ex, wy, 6, { spread: 4, vy: -38, g: 160, life: 0.8, floor: wy + 2 });
    }
  }

  // Pose angeln (overlay): HD mit Rute pose.ausflug:angeln.over.<0 auswerfen | 1 Schnur> (Pivot = F.handR),
  // senkrechter Schnur (Code, Halbpixel) und Schwimmer (Pivot = Schnurende); Fisch als Teil. Ohne Bild wie bisher.
  function zeichneAngel(S, c, F) {
    const lz = c._ausflug;
    if (!lz || lz.m !== 'angeln') return;                             // im Winter nur sitzen
    const p = lz.p, hx = F.handR.x + 1, hy = F.handR.y, wy = F.y + 4;
    const hd = !!PS.Sprites && PS.Sprites.drawable(B.rute[1]);
    if (p === 4) {                                                    // Fisch fröhlich hochgehalten
      const hop = Math.floor(S.time * 3) % 2;
      if (hd) spr(B.fisch[vier(lz.f)], F.x - 3, F.headTop - 6 - hop);
      else fisch(F.x - 3, F.headTop - 6 - hop, FISCHE[(lz.f | 0) % 4], true);
      return;
    }
    if (p === 5) {                                                    // im Bogen zurück ins Wasser
      const k = U.clamp((lz.t - 7.6) / 0.8, 0, 1);
      const fx = F.x + 2 + Math.round(k * 16);
      const fy = F.headTop - 6 + Math.round(k * k * (wy - F.headTop + 6)) - Math.round(Math.sin(k * Math.PI) * 6);
      if (hd) spr(B.fisch[vier(lz.f)], fx, fy);
      else fisch(fx, fy, FISCHE[(lz.f | 0) % 4], true);
      return;
    }
    if (hd) {
      spr(B.rute[p === 1 ? 0 : 1], F.handR.x, F.handR.y);
      if (p === 1) return;                                            // Schnur fliegt noch (im Bild)
      const sx = F.handR.x + 15, ty = F.handR.y - 10;                 // Ende der Schnur an der Rutenspitze
      const by = wy + (p === 3 ? Math.floor(S.time * 6) % 2 + 1 : 0);
      A.R2(sx, ty, 0.5, Math.max(0.5, by - 2 - ty), C.grey);
      spr(B.schwimmer, sx, by - 2);
      return;
    }
    // Rute steil nach oben (über den Poller des Stegs hinaus), Schnur zum Schwimmer (rot-weiß)
    for (let i = 0; i < 5; i++) R(hx + 1 + i * 2, hy - 1 - i * 2, 2, 2, C.woodDark);
    const tx = hx + 10, ty = hy - 10;
    if (p === 1) { R(tx, ty - 1, 3, 1, C.grey); return; }
    const bx = tx + 4, by = wy + (p === 3 ? Math.floor(S.time * 6) % 2 + 1 : 0);
    R(tx, ty, 4, 1, C.grey);
    R(bx, ty, 1, Math.max(1, by - ty - 2), C.grey);
    R(bx - 1, by - 2, 3, 1, C.red); R(bx - 1, by - 1, 3, 1, C.white);
  }

  // ---------------------------------------------------------------------------
  // Seerosen mit Frosch
  const FROSCH_T = 0.7;
  function seerosenblatt(x, wy, eis) {
    R(x, wy - 1, 12, 2, eis ? SEEROSE_W : SEEROSE);
    R(x + 2, wy - 2, 8, 1, eis ? C.white : SEEROSE_L);
    P(x + 6, wy - 1, eis ? EIS : WASSER);
  }
  function frosch(x, y, springt) {
    box(x - 3, y - 3, 7, 4, FROSCH);
    R(x - 2, y - 5, 2, 2, FROSCH); R(x + 1, y - 5, 2, 2, FROSCH);
    P(x - 2, y - 5, C.ink); P(x + 2, y - 5, C.ink);
    R(x - 2, y - 1, 5, 1, FROSCH_L);
    if (springt) { R(x - 5, y, 2, 1, FROSCH); R(x + 4, y, 2, 1, FROSCH); }
  }

  function zeichneSeerosen(x, y, w, h, s, S) {
    const wy = y + h + 2, eis = gefroren(S);
    seerosenblatt(x + 2, wy, eis);
    seerosenblatt(x + 24, wy, eis);
    if (eis) { R(x + 4, wy - 3, 8, 1, SCHNEE); R(x + 26, wy - 3, 8, 1, SCHNEE); return; }   // Frosch hält Winterruhe
    R(x + 30, wy - 4, 3, 2, C.pink); P(x + 31, wy - 5, C.pink); P(x + 31, wy - 4, C.yellow);
    const a = x + 8, b = x + 30;
    let fx = s.frosch ? b : a, fy = wy - 2;
    if (s.sprung > 0) {
      const k = 1 - s.sprung / FROSCH_T, von = s.frosch ? b : a, nach = s.frosch ? a : b;
      fx = Math.round(von + (nach - von) * k);
      fy = wy - 2 - Math.round(Math.sin(k * Math.PI) * 9);
    }
    frosch(fx, fy, s.sprung > 0);
  }

  // HD: Seerosen mit Frosch links/rechts bzw. ohne (er springt gerade als Teil), Winter ohne Frosch
  function seerosenBild(o, S) {
    const s = o.state;
    if (gefroren(S)) return B.rosenWinter;
    if (s.sprung > 0) return B.seerosen;
    return s.frosch ? B.rechts : B.links;
  }
  function seerosenOverlay(x, y, w, h, s, S) {
    if (!(s.sprung > 0) || gefroren(S)) return;
    const wy = y + h + 2, a = x + 8, b = x + 30;
    const k = 1 - s.sprung / FROSCH_T, von = s.frosch ? b : a, nach = s.frosch ? a : b;
    spr(B.froschSprung, Math.round(von + (nach - von) * k), wy - 2 - Math.round(Math.sin(k * Math.PI) * 9));
  }

  function tippeSeerosen(S, o, r) {
    const s = o.state, wy = boden(o) + 2;
    if (gefroren(S)) {
      PS.Sim.sfx(N('ice_ting'));
      PS.Sim.puff(S, ortVon(o), 'sparkle', r.cx, wy, 4, { spread: 10 });
      return;
    }
    PS.Sim.sfx(N('frog_ribbit'));
    if (s.sprung > 0) return;                        // springt schon: nur quaken
    s.sprung = FROSCH_T;
    PS.Sim.puff(S, ortVon(o), N('tropfen'), o.x + (s.frosch ? 30 : 8), wy, 4, { spread: 3, vy: -26, g: 160, life: 0.6, floor: wy + 2 });
  }

  function tickSeerosen(S, o, dt) {
    const s = o.state;
    if (!(s.sprung > 0)) return;
    s.sprung -= dt;
    if (s.sprung > 0) return;
    s.sprung = 0;
    s.frosch = s.frosch ? 0 : 1;
    if (sichtbar(S, o)) {
      const wy = boden(o) + 2;
      PS.Sim.puff(S, ortVon(o), N('tropfen'), o.x + (s.frosch ? 30 : 8), wy, 3, { spread: 3, vy: -20, g: 160, life: 0.6, floor: wy + 2 });
      PS.Sim.sfx(N('pond_plop'), { volume: 0.5, pitch: 1.4 });
    }
  }

  // Treffer auch unterhalb der Wasserlinie (Kinderfinger tippen aufs Wasser). Der Teich reicht bis zum
  // Bildrand (26 px unter dem Boden); Steg und Seerosen liegen darüber und werden zuerst geprüft.
  const wasserTreffer = (unten) => function (o, x, y, r) {
    return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 6 && y <= r.y + r.h + unten;
  };

  // ---------------------------------------------------------------------------
  const types = {
    [T.teich]: {
      w: 106, h: 14, movable: false, layer: PS.LAYER.BACK, place: 'aussen',
      state: { welle: 0, sprung: 0, futter: 0, rutsch: 0, fisch: 0 }, resetOnLoad: { welle: 0, sprung: 0, futter: 0, rutsch: 0 },
      tags: ['wasser', 'draussen'],
      // Wasser mit Glitzern (frameTag, 3 Hz) bzw. Eis
      sprite(o, S) { return gefroren(S) ? B.teichWinter : anim(B.teich, S.time); },
      overlay: teichOverlay,
      hit: wasserTreffer(26), draw: zeichneTeich, tap: tippeTeich, tick: tickTeich,
      use: {
        ads: { fun: 11 }, dur: 6, pose: N('teich'), slots: [-8, -2], stages: ALLE,
        start(S, c, o) {
          const lz = laufzeit(c);
          lz.m = gefroren(S) ? 'schlittern' : 'fuettern';
          lz.p = 1;
          if (lz.m === 'fuettern') o.state.futter = 7;
        },
        end(S, c, o, interrupted) {
          const lz = laufzeit(c), m = lz.m;
          lz.p = 0;
          if (!interrupted) gefuehl(S, c, m === 'schlittern' ? 'aufgeregt' : 'zufrieden', 2);
        },
      },
    },

    [T.steg]: {
      w: 52, h: 12, movable: false, layer: PS.LAYER.FURN, place: 'aussen',
      state: { zeit: 0, nutzer: '', fisch: 0, sprung: 0 }, persist: ['fisch'], resetOnLoad: { zeit: 0, nutzer: '', sprung: 0 },
      tags: ['wasser', 'draussen'],
      sprite(o, S) { return B.steg[gefroren(S) ? 1 : 0]; },
      overlay: stegOverlay,
      hit: wasserTreffer(10), draw: zeichneSteg, tap: tippeSteg, tick: tickSteg,
      use: {
        ads: { fun: 10, energy: 2 }, dur: ANGEL_DUR, pose: N('angeln'), slots: [34],
        stages: ['kind', 'teen', 'erwachsen', 'senior'],
        appeal(S) { return gefroren(S) ? 0.3 : 1.2; },
        start(S, c, o) {
          const s = o.state, lz = laufzeit(c);
          s.nutzer = c.id;
          s.zeit = 0;
          lz.m = gefroren(S) ? 'sitzen' : 'angeln';
          lz.p = 1;
          lz.t = 0;
          if (lz.m === 'angeln') {
            s.fisch = ((s.fisch | 0) + 1) % 4;      // jedes Mal ein anderer Fisch
            lz.f = s.fisch;
            if (sichtbar(S, o)) PS.Sim.sfx(N('fish_reel'), { volume: 0.6 });
          }
        },
        end(S, c, o, interrupted) {
          const s = o.state, lz = laufzeit(c), m = lz.m;
          s.nutzer = '';
          s.zeit = 0;
          lz.p = 0;
          if (interrupted || m !== 'angeln') return;
          const d = api.daten(S), f = (lz.f | 0) % 4;
          d.fische++;
          d.arten |= 1 << f;
          api._album(S, N('fisch' + f), c);
          gefuehl(S, c, 'stolz', 2);
          PS.emit(N('fang'), { S, c, o, fisch: f });
        },
      },
    },

    [T.seerosen]: {
      w: 40, h: 10, movable: false, layer: PS.LAYER.SMALL, place: 'aussen',
      state: { frosch: 0, sprung: 0 }, persist: ['frosch'], resetOnLoad: { sprung: 0 }, tags: ['wasser', 'draussen'],
      sprite: seerosenBild, overlay: seerosenOverlay,
      hit: wasserTreffer(10), draw: zeichneSeerosen, tap: tippeSeerosen, tick: tickSeerosen,
    },
  };

  // ---------------------------------------------------------------------------
  const poses = {
    [N('teich')]: {
      anchor(S, c, o) {
        if (!o || o.type !== T.teich || modeOf(c) !== 'schlittern') return null;
        const k = Math.sin(c.anim * 1.1 + (Math.round(c.x) % 7));
        PKT.x = Math.round(o.x + 50 + k * 34);
        PKT.y = boden(o) + 2;
        return PKT;
      },
      arms(t, c) { return modeOf(c) === 'schlittern' ? ARME_HOCH : Math.floor(t * 2) % 2 ? ARM_R : ARME_UNTEN; },
      face(c) { return modeOf(c) === 'schlittern' ? 'wow' : 'happy'; },
      fx: { every: 1, run(S, c, o) {
        if (!o || !sichtbar(S, o)) return;
        const wy = boden(o) + 2;
        if (modeOf(c) === 'schlittern') {
          if (U.chance(0.5)) PS.Sim.sfx(N('ice_slide'), { volume: 0.5 });
          PS.Sim.puff(S, ortVon(o), 'sparkle', o.x + 50, wy, 2, { spread: 30 });
        } else {
          PS.Sim.puff(S, ortVon(o), N('krume'), c.x + 4, c.y - 12, 3, { vx: 22, vy: -22, g: 120, life: 0.9, floor: wy });
          if (U.chance(0.35)) PS.Sim.sfx(N('duck_quack'), { volume: 0.6, pitch: U.rand(0.9, 1.2) });
        }
      } },
    },

    [N('angeln')]: {
      sitting: true,
      anchor(S, c, o) {
        if (!o || o.type !== T.steg) return null;
        PKT.x = Math.round(o.x) + 44;
        PKT.y = boden(o) - 2;
        return PKT;
      },
      arms(t, c) { const p = phaseOf(c); return p === 4 || p === 5 ? ARME_HOCH : p === 6 ? ARM_R : ARME_UNTEN; },
      face(c) { const p = phaseOf(c); return p === 3 ? 'wow' : p >= 4 ? 'happy' : null; },
      overlay: zeichneAngel,
    },
  };

  api.angelPhase = angelPhase;
  api.ANGEL_DUR = ANGEL_DUR;

  PS.Packs.addTo(ID, { types, poses });
})(globalThis.PS = globalThis.PS || {});
