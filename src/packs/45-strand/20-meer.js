// Pack „Strand“, Datei 3 von 3: Meer, Schatzsuche und Strandtiere.
// Badestelle (Welle antippen: eine Welle rollt heran und macht Sandburgen flach; mit Figur: baden mit Schwimmring,
// das Wasser reicht höchstens bis zur Brust), Flaschenpost (darin eine Schatzkarte: ein X erscheint im Sand),
// Schatztruhe (X → ausgraben → öffnen, Münzen über PS.Wallet), Muscheln (6 Arten als Sticker, spülen wieder an),
// Krebs (krabbelt seitwärts, winkt beim Antippen mit den Scheren). tickSlow: neue Flaschenpost, Muscheln.
// HD (plan/04 §5.4): Jeder Typ hat sprite (art/strand.json); die heranrollende Welle (Brecher) schiebt der Code
// als Bild im overlay nach links, der Schwimmring der Pose baden ist ein Bild je Rumpfklasse, die Album-Sticker
// nehmen icon.strand:muschel0–5 und icon.strand:schatz. draw bleibt Rückfall (Mischbetrieb, bis H3).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'strand', ORT = 'strand';
  const def = PS.Packs.def(ID);
  const api = (def && def.api) || {};
  const F = api._farben || {};
  const T = api.T || {};
  const tune = api._tune || { flascheSek: 150, muschelSek: 40, muenzen: 3, reichweite: 220 };
  const ortVon = (e) => (e && e.loc) || PS.Loc.home;
  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const T_WELLE = T.welle || 'strand:welle', T_FLASCHE = T.flasche || 'strand:flaschenpost';
  const T_TRUHE = T.truhe || 'strand:schatztruhe', T_MUSCHEL = T.muschel || 'strand:muschel';
  const T_KREBS = T.krebs || 'strand:krebs', T_BURG = T.burg || 'strand:sandburg';

  const SAND_D = F.SAND_D || '#d8bf86';
  const WASSER = F.WASSER || C.glass, WASSER_L = F.WASSER_L || C.white;
  const LICHT = F.LICHT || '#fff3b0';
  const FLASCHE = U.mix(C.green, C.glass, 0.45);
  const KREBS = U.mix(C.red, C.orange, 0.35), KREBS_L = U.mix(KREBS, C.white, 0.35), KREBS_D = U.mix(KREBS, C.ink, 0.3);
  const RING = C.pink;
  const FARBEN = api._muschelFarben || [C.pink, C.orange, C.white, C.purple, C.orange, C.teal];
  // HD: Bild zeichnen, wenn da (00-pack.js _bild), Frame eines Tags zur Zeit t (_anim)
  const bild = api._bild || (() => false);
  const anim = api._anim || ((tag) => tag);
  const B_WELLE_FREI = [0, 1, 2, 3].map((i) => 'strand:welle.frei.' + i);
  const B_WELLE_BES = [0, 1, 2, 3].map((i) => 'strand:welle.benutzt.' + i);
  const B_BRECHER = [0, 1, 2, 3].map((i) => 'strand:welle.brecher.' + i);
  const B_MUSCHEL = ['herz', 'jakob', 'schnecke', 'mies', 'seestern', 'perle'].map((n) => 'strand:muschel.' + n);
  const B_TRUHE = ['strand:schatztruhe.versteckt', 'strand:schatztruhe.markiert', 'strand:schatztruhe.zu', 'strand:schatztruhe.offen'];
  const B_RING = { 604: 'pose.strand:baden.over.b6x4', 705: 'pose.strand:baden.over.b7x5', 807: 'pose.strand:baden.over.b8x7',
    808: 'pose.strand:baden.over.b8x8' };
  const B_STICKER = [0, 1, 2, 3, 4, 5].map((i) => 'icon.strand:muschel' + i);

  // Sechs Muschelarten als Pixelkarten 7×5 (a Grundton, b Licht, c Schatten, w Perle)
  const BILD = [
    ['..aaa..', '.ababa.', 'abababa', 'abababa', '.ccccc.'],     // Herzmuschel
    ['.aaaaa.', 'abababa', 'abababa', '.ababa.', 'cc.a.cc'],     // Jakobsmuschel
    ['...aa..', '..abba.', '.aabbaa', 'aaaaaac', '.ccccc.'],     // Schnecke
    ['..aaaa.', '.abbbaa', 'aabbaa.', 'aaaa...', '.c.....'],     // Miesmuschel
    ['...a...', '..aba..', 'aabbbaa', '.ab.ba.', 'a.....a'],     // Seestern
    ['.aaaaa.', 'ab...ba', 'ab.w.ba', '.ccccc.', '.......'],     // Perlmuschel
  ];
  const PAL = FARBEN.map((f) => ({ a: f, b: U.mix(f, C.white, 0.45), c: U.mix(f, C.ink, 0.3), w: C.white }));

  // Sticker fürs Album (weich, siehe 00-pack.js on.activated). Das Album ruft draw(x, y, grau) und malt in ein
  // 16×16-Feld; noch nicht gefunden: grau. Muschel doppelt groß mit weißem Schneiderand wie die Album-Sticker.
  // HD: bleibt Code (die Symbole icon.strand:* sind 7×7 und fürs 16er-Feld zu klein).
  const ST_RAND = C.white, ST_GRAU = C.greyLight, ST_GRAU_RAND = C.grey;
  function stickerMuschel(i, x, y, grau) {
    const rows = BILD[i], pal = PAL[i];
    x = Math.round(x) + 1; y = Math.round(y) + 3;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < rows.length; j++) {
        for (let k = 0; k < rows[j].length; k++) {
          const f = pal[rows[j][k]];
          if (!f) continue;
          if (pass === 0) R(x + k * 2 - 1, y + j * 2 - 1, 4, 4, grau ? ST_GRAU_RAND : ST_RAND);
          else R(x + k * 2, y + j * 2, 2, 2, grau ? ST_GRAU : f);
        }
      }
    }
  }
  function stickerSchatz(x, y, grau) {   // offene Truhe voller Gold
    x = Math.round(x); y = Math.round(y);
    R(x + 1, y, 14, 15, grau ? ST_GRAU_RAND : ST_RAND);
    if (grau) {   // Umriss einer Truhe: Deckel, Band und Schloss angedeutet
      R(x + 2, y + 1, 12, 13, ST_GRAU);
      R(x + 2, y + 6, 12, 1, ST_GRAU_RAND); R(x + 7, y + 8, 2, 2, ST_GRAU_RAND);
      return;
    }
    box(x + 2, y + 1, 12, 5, C.woodDark);
    R(x + 3, y + 5, 10, 2, C.yellow);
    P(x + 5, y + 5, LICHT); P(x + 10, y + 5, LICHT);
    box(x + 2, y + 7, 12, 7, C.wood);
    R(x + 3, y + 8, 10, 1, C.woodLight);
    R(x + 2, y + 9, 12, 1, C.yellow);
    R(x + 7, y + 9, 2, 2, C.orange);
  }
  api._stickers = BILD.map((rows, i) => ({ id: 'strand:muschel' + i, draw(x, y, grau) { stickerMuschel(i, x, y, grau); } }))
    .concat([{ id: 'strand:schatz', draw(x, y, grau) { stickerSchatz(x, y, grau); } }]);

  function rect(o, r) {
    if (r && typeof r.cx === 'number') return r;
    const q = PS.Loc.of(o).objRect(o);
    q.cx = q.x + q.w / 2;
    return q;
  }
  const puff = (S, o, kind, x, y, n, opts) => PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts);
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const sichtbar = (S, o) => PS.Sim.isVisible(S, ortVon(o));
  // Truhe und Muschel sind nicht verschiebbar, das Meer versetzt sie trotzdem: Lage in state.px, damit der Kern
  // sie beim Laden nicht auf die Platzierung zurückstellt (00-pack.js loaded)
  function verschieben(o, x) { o.x = x; o.state.px = x; }
  const daten = (S) => api.daten(S);
  api._suchende = new WeakSet();

  // Das X bekommt einen freien Platz zwischen den Strandkörben, der Burg und den Muscheln.
  // Ein Zufallswert wie bisher, die Suche nach Platz bleibt deterministisch.
  function schatzplatz(S, loc) {
    const start = U.randi(170, 392);
    const dinge = S.objects.filter((o) => ortVon(o) === loc && !o.held && o.type !== T_TRUHE)
      .map((o) => PS.Loc.of(o).objRect(o)).filter((r) => r.y + r.h >= 176);
    for (const rand of [4, 0]) for (let k = 0; k < 223; k++) {
      const x = 170 + (start - 170 + k * 17) % 223;
      if (dinge.every((r) => x + 12 + rand <= r.x || x >= r.x + r.w + rand)) return x;
    }
    return start;
  }
  // Eine gepunktete Spur führt von der Flaschenpost zur Markierung. Das Fähnchen
  // gehört zur Trefferfläche der Truhe und bleibt bis zum Ausgraben sichtbar.
  function schatzspur(A, S) {
    const tr = truheIn(S, ORT);
    if (!tr || tr.state.phase !== 1) return;
    const x = Math.round(tr.x + 6), t = S.time, alter = t - tr.state._spur;
    if (alter >= 0 && alter < 8) {
      const start = tr.state._start;
      const anzahl = Math.max(2, Math.round(Math.abs(start - x) / 8));
      const bis = Math.min(anzahl, Math.floor(alter * 20));
      for (let i = 1; i < bis; i++) {
        const q = i / anzahl, px = Math.round(start + (x - start) * q), py = Math.round(196 - 5 * Math.sin(q * Math.PI));
        A.R(px - 1, py, 3, 2, C.woodDark);
        A.R(px - 1, py, 2, 1, (i + Math.floor(t * 5)) % 5 === 0 ? C.white : C.orange);
      }
    }
    const y = 157 + Math.round(1.5 * Math.sin(t * 3));
    A.box(x - 9, y, 18, 15, '#fff3ce', C.woodDark);
    A.R(x - 3, y + 15, 6, 2, C.woodDark); A.R(x - 1, y + 17, 2, 2, C.woodDark);
    for (let i = 0; i < 7; i++) {
      A.R(x - 4 + i, y + 3 + i, 2, 2, C.red);
      A.R(x + 2 - i, y + 3 + i, 2, 2, C.red);
    }
  }

  // ---------------------------------------------------------------------------
  // Welle: rollt heran, macht Sandburgen in Reichweite flach, scheucht den Krebs (nur, wenn das Kind tippt)
  function welle(S, o, r) {
    if (!o) {
      for (const x of S.objects) if (x.type === T_WELLE) { o = x; break; }
      if (!o) return 0;
    }
    r = rect(o, r);
    o.state.rollen = 1;
    sfx('strand:beach_splash');
    puff(S, o, 'strand:tropfen', r.x + 8, r.y + 2, 8, { spread: 8, vy: -40, g: 160, life: 0.9, floor: r.y + r.h });
    let flach = 0;
    for (const b of S.objects) {
      if (b === o || b.held || ortVon(b) !== ortVon(o) || b.level !== o.level) continue;
      if (b.type === T_BURG && Math.abs(b.x - o.x) <= tune.reichweite && b.state.tuerme > 0) {
        b.state.tuerme = 0;
        b.state.flach = 1;
        const rb = rect(b);
        puff(S, b, 'sand', rb.cx, rb.y + rb.h - 6, 8, { vy: -30, g: 140, life: 0.9, floor: rb.y + rb.h, spread: 10 });
        puff(S, b, 'strand:tropfen', rb.cx, rb.y + rb.h - 8, 5, { vy: -30, g: 160, life: 0.8, floor: rb.y + rb.h, spread: 10 });
        flach++;
      } else if (b.type === T_KREBS) {
        b.state.flink = 1.5;
        b.state.scheren = 1;
      }
    }
    if (flach) sfx('dig', { pitch: 0.75, volume: 0.7 });
    PS.emit('strand:welle', { S, o });
    return flach;
  }

  // ---------------------------------------------------------------------------
  // Flaschenpost und Schatz
  function truheIn(S, loc) {
    for (const x of S.objects) if (x.type === T_TRUHE && ortVon(x) === loc) return x;
    return null;
  }

  // Eine neue Flaschenpost treibt an (nicht, solange eine Schatzsuche läuft)
  function flaschenpost(S) {
    let fl = null;
    for (const o of S.objects) if (o.type === T_FLASCHE) { fl = o; break; }
    if (!fl || fl.state.da) return false;
    const tr = truheIn(S, ortVon(fl));
    if (tr && (tr.state.phase === 1 || tr.state.phase === 2)) return false;
    fl.state.da = 1;
    daten(S).flascheT = tune.flascheSek;
    if (sichtbar(S, fl)) {
      const r = rect(fl);
      puff(S, fl, 'strand:tropfen', r.cx, r.y + r.h - 2, 4, { spread: 6, vy: -24, g: 160, life: 0.7, floor: r.y + r.h });
      sfx('splash', { volume: 0.3, pitch: 1.3 });
    }
    return true;
  }

  // Flasche öffnen: die Schatzkarte zeigt ein X im Sand (die Truhe wartet dort)
  function flascheLesen(S, o, c, r, gesucht) {
    const s = o.state;
    r = rect(o, r);
    if (!s.da) {
      sfx('splash', { volume: 0.35, pitch: 1.3 });
      puff(S, o, 'strand:tropfen', r.cx, r.y + r.h - 2, 4, { spread: 5, vy: -26, g: 160, life: 0.7, floor: r.y + r.h });
      return false;
    }
    s.da = 0;
    const d = daten(S);
    d.karten++;
    d.flascheT = tune.flascheSek;
    sfx('strand:beach_bottle');
    puff(S, o, 'letter', r.cx, r.y, 1, { vx: 0, vy: -26, life: 1.8 });
    puff(S, o, 'sparkle', r.cx, r.y, 5, { spread: 6 });
    const nx = schatzplatz(S, ortVon(o));
    let tr = truheIn(S, ortVon(o));
    if (!tr) tr = PS.World.addObject(S, { type: T_TRUHE, loc: ortVon(o), level: o.level, x: nx }) || null;
    if (tr && tr.state.phase !== 2) {
      tr.state.phase = 1;
      verschieben(tr, nx);
      const rt = rect(tr);
      tr.state._spur = S.time;
      tr.state._start = r.cx;
      if (gesucht && ortVon(o) === ORT && PS.UI && PS.UI.loc() === ORT) {
        PS.UI.centerWorld(rt.cx, 155, true);
      }
      puff(S, tr, 'sparkle', rt.cx, rt.y + 2, 6, { spread: 5 });
    }
    if (c) PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
    PS.emit('strand:schatzkarte', { S, o, truhe: tr, c: c || null });
    return true;
  }

  function ausgraben(S, o, r) {
    if (o.state.phase !== 1) return false;
    r = rect(o, r);
    o.state.phase = 2;
    sfx('dig', { pitch: 1.1 });
    puff(S, o, 'sand', r.cx, r.y + r.h - 2, 10, { vy: -45, g: 140, life: 1, floor: r.y + r.h, spread: 8 });
    puff(S, o, 'sparkle', r.cx, r.y, 4, { spread: 5 });
    return true;
  }

  function oeffnen(S, o, c, r) {
    if (o.state.phase !== 2) return false;
    r = rect(o, r);
    o.state.phase = 3;
    daten(S).schaetze++;
    PS.Wallet.earn(S, tune.muenzen, { at: o, why: 'schatz' });          // ohne geld oder „Geld aus“: tut nichts
    sfx('strand:beach_treasure');
    puff(S, o, 'strand:muenze', r.cx, r.y + 2, 6, { vy: -55, g: 160, life: 1.3, floor: r.y + r.h, spread: 5 });
    puff(S, o, 'sparkle', r.cx, r.y, 8, { spread: 8 });
    api._album(S, 'strand:schatz');
    if (c) PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 3, quelle: ID });
    PS.emit('strand:schatz', { S, o, c: c || null });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Muscheln
  function muschelSammeln(S, o, c, r) {
    const s = o.state;
    r = rect(o, r);
    if (!s.da) {   // hier ist gerade keine: Sand fliegt
      sfx('dig', { pitch: 1.3, volume: 0.6 });
      puff(S, o, 'sand', r.cx, r.y + r.h - 1, 4, { vy: -30, g: 130, life: 0.8, floor: r.y + r.h, spread: 4 });
      return false;
    }
    const art = U.clamp(Math.floor(s.art || 0), 0, 5);
    const d = daten(S);
    const neu = !(d.gefunden & (1 << art));
    d.gefunden |= 1 << art;
    s.da = 0;
    s.zurueck = tune.muschelSek;
    sfx('strand:beach_shell', { pitch: neu ? 1 : 1.12 });
    puff(S, o, 'strand:muschel', r.cx, r.y, 1, { vx: 0, vy: -26, life: 1.6, color: FARBEN[art] });
    puff(S, o, 'sparkle', r.cx, r.y, neu ? 8 : 4, { spread: 6 });
    api._album(S, 'strand:muschel' + art);
    if (c) PS.Feelings.cause(S, c, neu ? 'stolz' : 'verspielt', { staerke: neu ? 2 : 1, quelle: ID });
    PS.emit('strand:muschel', { S, o, c: c || null, art });
    return true;
  }

  // Eine weggesammelte Muschel spült nach einer Weile woanders wieder an, bevorzugt eine noch fehlende Art
  function muschelZurueck(S, o) {
    const s = o.state;
    s.zurueck = (typeof s.zurueck === 'number' && isFinite(s.zurueck) ? s.zurueck : 0) - 1;
    if (s.zurueck > 0) return false;
    const bits = daten(S).gefunden;
    let n = 0;
    for (let i = 0; i < 6; i++) if (!(bits & (1 << i))) n++;
    let art = U.randi(0, 5);
    if (n) {
      let k = U.randi(0, n - 1);
      for (let i = 0; i < 6; i++) if (!(bits & (1 << i)) && k-- === 0) { art = i; break; }
    }
    s.art = art;
    s.da = 1;
    s.zurueck = 0;
    if (ortVon(o) === ORT && !o.held) verschieben(o, U.randi(160, 410));
    if (sichtbar(S, o)) {
      const r = rect(o);
      puff(S, o, 'strand:tropfen', r.cx, r.y + r.h - 2, 3, { spread: 5, vy: -20, g: 160, life: 0.6, floor: r.y + r.h });
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Krebs: krabbelt seitwärts auf dem Sand hin und her
  function krebsGrenzen(o) {
    const L = PS.Loc.of(o);
    const lv = L.levels && L.levels[o.level];
    let lo = lv && lv.walk ? lv.walk[0] : 6, hi = lv && lv.walk ? lv.walk[1] - 12 : 300;
    if (ortVon(o) === ORT) { lo = Math.max(lo, 150); hi = Math.min(hi, 430); }
    return hi > lo ? [lo, hi] : [lo, lo];
  }

  function krebsTick(S, o, dt) {
    const s = o.state;
    if (s.scheren > 0) s.scheren = Math.max(0, s.scheren - dt);
    if (s.flink > 0) s.flink = Math.max(0, s.flink - dt);
    if (o.held || o.fallY != null) { s.lauf = 0; return; }
    if (s.pause > 0) { s.pause -= dt; s.lauf = 0; return; }
    const g = krebsGrenzen(o);
    const dx = s.ziel - o.x;
    if (!(s.ziel >= g[0] && s.ziel <= g[1]) || Math.abs(dx) < 0.5) {
      s.ziel = Math.round(U.clamp(o.x + U.rand(-36, 36), g[0], g[1]));
      s.pause = s.flink > 0 ? 0 : U.rand(1.5, 5);
      s.lauf = 0;
      return;
    }
    const v = (s.flink > 0 ? 26 : 9) * dt;
    o.x = Math.abs(dx) <= v ? s.ziel : o.x + (dx > 0 ? v : -v);
    s.lauf = 1;
  }

  // Welle rollt zum Strand (alter Code, Rückfall ohne Bild): vorne hoch mit Schaumkrone, hinten flach
  function brecher(x, y, w, h, s, S) {
    if (!(s.rollen > 0)) return;
    const wl = y + 6 + Math.round(Math.sin(S.time * 1.3));
    const k = Math.min(1, s.rollen), hh = Math.round(3 + 6 * Math.min(1, k * 1.5));
    const wx = x + 2 - Math.round((1 - k) * 70), fuss = y + h;
    R(wx, wl - hh, 6, fuss - wl + hh, WASSER);
    R(wx + 6, wl - hh + 2, 8, fuss - wl + hh - 2, WASSER);
    R(wx + 14, wl - hh + 4, 10, fuss - wl + hh - 4, WASSER);
    R(wx + 6, wl - hh + 2, 8, 1, WASSER_L); R(wx + 14, wl - hh + 4, 10, 1, WASSER_L);
    R(wx, wl - hh, 6, 1, C.white); R(wx - 2, wl - hh + 1, 3, 2, C.white);
    R(wx - 3, fuss - 1, 4, 1, C.white);
  }

  // Acht Einstiege am Ufer. Im freien Wasser schwimmt die Familie auf zwei
  // versetzten Bahnen. Die echte Position nimmt Kamera und Trefferfläche mit.
  const EINSTIEGE = [6, 17, 28, 39, 3, 14, 25, 36];
  const BADEZEIT = 16;
  const imMeer = (x, y) => x >= 258 && x <= 488 && y >= 124 && y <= 169;
  function schwimmen(S, c, o) {
    const i = c.use.slot, t = c.use.t;
    const start = o.x + EINSTIEGE[i], hinten = i >= 4;
    const weg = U.clamp(Math.min(t, BADEZEIT - t) / 4, 0, 1);
    // Beim Einsteigen zuerst vom Sand weg und beim Aussteigen erst ganz
    // zum Schluss ans Ufer. Die Mitte bleibt frei für die Schwimmzüge.
    const q = Math.max(0, (weg - 0.15) / 0.85);
    const seitlich = q * q * (3 - 2 * q);
    const zug = Math.sin(U.clamp(t - 4, 0, 8) * Math.PI / 4);
    const ziel = 301 + (i % 4) * 48 + (hinten ? -18 * zug : 18 * zug);
    const x = start + (ziel - start) * seitlich;
    if (Math.abs(x - c.x) > 0.001) c.dir = x > c.x ? 1 : -1;
    c.x = x;
    c.y = PS.Loc.of(o).floorY(o.level) - (hinten ? 47 : 24) * Math.min(1, weg * 1.65);
  }

  // Rot-weiße Bojen und ein treibender Schwimmring markieren die Badestelle.
  function bojen(A, S) {
    const t = S.time;
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 479 : 267, y = (i < 2 ? 133 : 162) + Math.round(Math.sin(t * 2 + i));
      R(x - 5, y, 10, 1, WASSER_L);
      R(x - 3, y - 4, 6, 4, C.red);
      R(x - 2, y - 5, 4, 1, C.red);
      R(x - 3, y - 3, 6, 1.5, C.white);
      R(x - 1, y - 7, 2, 2, C.orange);
      P(x - 4, y - 1, C.white);
    }
    const x = 373 + Math.round(Math.sin(t * 0.6) * 3), y = 149 + Math.round(Math.sin(t * 2));
    R(x - 8, y, 16, 1, WASSER_L);
    if (!bild(A, B_RING[808], x - 6, y)) R(x - 6, y - 3, 12, 3, RING);
  }

  // ---------------------------------------------------------------------------
  const types = {
    [T_WELLE]: {
      w: 44, h: 12, movable: false, layer: PS.LAYER.FURN, place: 'aussen', tags: ['wasser', 'strand'],
      skill: 'sport', state: { rollen: 0 }, persist: [], resetOnLoad: { rollen: 0 },
      hit(o, x, y, r) {
        return (ortVon(o) === ORT && imMeer(x, y)) ||
          (x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2);
      },
      // Wasser wogt im Takt des Wassers vorn (00-pack.js wasserVorn: wob = round(sin(1,3·t))): Bild 0 (wob 0,
      // fällt), 1 (−1), 2 (0, steigt), 3 (+1); mit Schwimmring (frei) oder ohne (benutzt)
      sprite(o, S) {
        const t = S.time * 1.3, wob = Math.round(Math.sin(t));
        const i = wob < 0 ? 1 : wob > 0 ? 3 : Math.cos(t) < 0 ? 0 : 2;
        return o.occ && o.occ.some(Boolean) ? B_WELLE_BES[i] : B_WELLE_FREI[i];
      },
      // heranrollende Welle: Bild nach Höhe (9/7/5/3 px), Pivot = (wx, Fuß), der Code schiebt sie nach links
      overlay(x, y, w, h, s, S) {
        if (!(s.rollen > 0)) return;
        const k = Math.min(1, s.rollen), hh = Math.round(3 + 6 * Math.min(1, k * 1.5));
        const wx = x + 2 - Math.round((1 - k) * 70);
        if (!bild(A, B_BRECHER[U.clamp(Math.round((9 - hh) / 2), 0, 3)], wx, y + h)) brecher(x, y, w, h, s, S);
      },
      draw(x, y, w, h, s, S, o) {
        const t = S.time, wob = Math.round(Math.sin(t * 1.3));
        const wl = y + 6 + wob;
        R(x, wl, w, y + h - wl, WASSER);
        R(x, wl, w, 1, WASSER_L);
        const f = Math.floor(t * 4);
        for (let i = 0; i < 4; i++) P(x + ((i * 11 + f) % w), wl + 2 + (i % 2) * 2, C.white);
        if (!(o && o.occ && o.occ.some(Boolean))) {   // Schwimmring wartet
          R(x + 30, wl - 1, 8, 3, RING); R(x + 32, wl - 1, 4, 1, C.white); P(x + 30, wl, C.white); P(x + 37, wl, C.white);
        }
        brecher(x, y, w, h, s, S);
      },
      tick(S, o, dt) { if (o.state.rollen > 0) o.state.rollen = Math.max(0, o.state.rollen - dt * 0.8); },
      tap(S, o, r) {
        // Im Meer darf man auch ohne Figur spritzen. Nur die Uferwelle
        // löst den Brecher aus, der Sandburgen flach macht.
        if (r && imMeer(r.px, r.py)) {
          puff(S, o, 'strand:tropfen', r.px, r.py, 7, { vy: -38, g: 145, spread: 5, floor: r.py + 1 });
          sfx('splash', { volume: 0.5, pitch: 1.15 });
        } else welle(S, o, r);
      },
      use: {
        ads: { fun: 8, hygiene: 2 }, dur: BADEZEIT, pose: 'strand:baden', slots: EINSTIEGE, stages: ALLE, sfx: 'splash',
        tick: schwimmen,
        appeal(S) {
          const zeit = PS.Cal.season(S), w = PS.Env.weather(S);
          let f = zeit === 'sommer' ? 1.6 : zeit === 'winter' ? 0.25 : 0.8;
          if (w === 'regen' || w === 'schnee' || w === 'wind') f *= 0.3;
          if (PS.Cal.daylight(S) < 0.5) f *= 0.2;
          return f;
        },
        end(S, c, o, interrupted) {
          if (interrupted) c.x = o.x + 22;
          else PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
        },
      },
    },

    [T_FLASCHE]: {
      w: 12, h: 8, movable: false, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['strand'],
      state: { da: 1 }, persist: ['da'],
      sprite(o, S) { return o.state.da ? anim('strand:flaschenpost.da', S.time) : 'strand:flaschenpost.leer'; },   // schaukelt
      draw(x, y, w, h, s, S) {
        if (!s.da) { R(x + 2, y + h - 1, 8, 1, WASSER_L); P(x + 5, y + h - 2, C.white); return; }
        const yy = y + 2 + Math.round(Math.sin(S.time * 2.2));
        R(x, yy, 9, 5, C.ink); R(x + 1, yy + 1, 7, 3, FLASCHE);
        R(x + 8, yy + 1, 3, 3, C.ink); P(x + 9, yy + 2, FLASCHE);
        R(x + 11, yy + 1, 1, 3, C.woodLight);
        R(x + 2, yy + 2, 4, 1, C.white); P(x + 2, yy + 1, C.white);
      },
      tap(S, o, r) { flascheLesen(S, o, null, r, true); },
      use: {
        ads: { fun: 6 }, dur: 2.5, pose: 'read', slots: [6], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        appeal(S, c, o) { return o.state.da ? 2.5 : 0.1; },
        end(S, c, o, interrupted) {
          const gesucht = api._suchende.delete(c);
          if (!interrupted) flascheLesen(S, o, c, null, gesucht);
        },
      },
    },

    [T_TRUHE]: {
      w: 12, h: 10, movable: false, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['schatz', 'strand'],
      state: { phase: 0, px: 0 }, persist: ['phase', 'px'],
      hit(o, x, y, r) {
        const markiert = o.state.phase === 1;
        return o.state.phase > 0 && x >= r.x - 3 && x <= r.x + r.w + 3 &&
          y >= r.y - (markiert ? 25 : 4) && y <= r.y + r.h + 3;
      },
      // 0 versteckt, 1 X im Sand, 2 zu mit Funkeln (Tag), 3 offen voller Gold (Tag); Deckel ragt (Pivot)
      sprite(o, S) {
        const ph = U.clamp(Math.floor(o.state.phase || 0), 0, 3);
        return ph >= 2 ? anim(B_TRUHE[ph], S.time) : B_TRUHE[ph];
      },
      draw(x, y, w, h, s, S) {
        const ph = U.clamp(Math.floor(s.phase || 0), 0, 3);
        if (ph === 0) { P(x + 5, y + h - 1, SAND_D); return; }
        if (ph === 1) {   // X auf dem Sand
          R(x + 1, y + h - 2, 10, 2, SAND_D);
          for (let i = 0; i < 5; i++) { P(x + 3 + i, y + h - 8 + i, C.red); P(x + 7 - i, y + h - 8 + i, C.red); }
          return;
        }
        R(x - 1, y + h - 2, 14, 2, SAND_D);
        box(x, y + 4, 12, 6, C.wood);
        R(x + 1, y + 5, 10, 1, C.woodLight);
        const glanz = Math.floor(S.time * 2) % 4;
        if (ph === 2) {   // zu, mit Goldband
          box(x, y + 1, 12, 4, C.woodDark);
          R(x + 1, y + 2, 10, 1, C.wood);
          R(x, y + 4, 12, 1, C.yellow); R(x + 5, y + 4, 2, 2, C.orange);
          if (glanz === 0) P(x + 2, y + 2, C.white);
        } else {          // offen, voller Gold
          box(x, y - 3, 12, 4, C.woodDark);
          R(x + 1, y + 3, 10, 2, C.yellow);
          P(x + 3, y + 3, LICHT); P(x + 8, y + 3, LICHT);
          P(x + 3 + glanz * 2, y + 2, C.white);
        }
      },
      tap(S, o, r) {
        const ph = o.state.phase;
        if (ph === 1) return ausgraben(S, o, r);
        if (ph === 2) return oeffnen(S, o, null, r);
        r = rect(o, r);
        if (ph === 3) { sfx('sparkle'); puff(S, o, 'sparkle', r.cx, r.y + 2, 5, { spread: 6 }); return false; }
        sfx('dig', { pitch: 1.2, volume: 0.6 });
        puff(S, o, 'sand', r.cx, r.y + r.h - 1, 4, { vy: -30, g: 130, life: 0.8, floor: r.y + r.h, spread: 4 });
        return false;
      },
      use: {
        ads: { fun: 12 }, dur: 4, pose: 'dig', slots: [-3, 15], stages: ALLE, sfx: 'dig',
        appeal(S, c, o) { const p = o.state.phase; return p === 1 || p === 2 ? 3 : 0.3; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          if (o.state.phase === 1) ausgraben(S, o);
          if (o.state.phase === 2) oeffnen(S, o, c);
        },
      },
    },

    [T_MUSCHEL]: {
      w: 10, h: 6, movable: false, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['strand', 'sammeln'],
      state: { da: 1, art: 0, zurueck: 0, px: 0 }, persist: ['da', 'art', 'zurueck', 'px'],
      // Art 0–5, blinkt sanft (Tag: .0 mit Glanz), versetzt nach o.x wie bisher; weg: Delle im Sand
      sprite(o, S) {
        const s = o.state;
        if (!s.da) return 'strand:muschel.leer';
        const x = typeof o.x === 'number' && isFinite(o.x) ? o.x : 0;
        return anim(B_MUSCHEL[U.clamp(Math.floor(s.art || 0), 0, 5)], S.time + x * 0.1 / 1.5);
      },
      draw(x, y, w, h, s, S, o) {
        if (!s.da) { R(x + 3, y + h - 1, 4, 1, SAND_D); return; }
        const art = U.clamp(Math.floor(s.art || 0), 0, 5);
        A.map(x + 1, y + 1, BILD[art], PAL[art]);
        if (Math.floor(S.time * 1.5 + (o ? o.x * 0.1 : 0)) % 4 === 0) P(x + 2, y, C.white);   // blinkt sanft (< 2 Hz)
      },
      tap(S, o, r) { muschelSammeln(S, o, null, r); },
      use: {
        ads: { fun: 7 }, dur: 2.5, pose: 'dig', slots: [5], stages: ALLE,
        appeal(S, c, o) { return o.state.da ? 1.6 : 0.1; },
        end(S, c, o, interrupted) { if (!interrupted) muschelSammeln(S, o, c); },
      },
    },

    [T_KREBS]: {
      w: 12, h: 7, movable: true, layer: PS.LAYER.SMALL, place: 'aussen', tags: ['tier', 'strand'],
      state: { ziel: 0, pause: 2, lauf: 0, scheren: 0, flink: 0 }, persist: [], resetOnLoad: { lauf: 0, scheren: 0, flink: 0 },
      // Beine trippeln (lauf), Scheren winken (scheren), beides zugleich (flink)
      sprite(o, S) {
        const s = o.state, lauf = s.lauf > 0, winkt = s.scheren > 0;
        if (lauf) return anim(winkt ? 'strand:krebs.flink' : 'strand:krebs.lauf', S.time);
        return winkt ? anim('strand:krebs.winken', S.time) : 'strand:krebs';
      },
      draw(x, y, w, h, s, S) {
        const ph = s.lauf > 0 ? Math.floor(S.time * 8) % 2 : 0;
        const hoch = s.scheren > 0 ? (Math.floor(S.time * 4) % 2) + 1 : 0;   // winkt (2 Hz)
        for (let i = 0; i < 3; i++) P(x + 2 + i * 3 + ph, y + 6, KREBS_D);
        box(x + 2, y + 2, 8, 4, KREBS);
        R(x + 3, y + 3, 6, 1, KREBS_L);
        R(x + 5, y + 4, 2, 1, KREBS_D);
        P(x + 4, y + 1, KREBS); P(x + 7, y + 1, KREBS); P(x + 4, y, C.ink); P(x + 7, y, C.ink);
        R(x, y + 2 - hoch, 2, 2, KREBS); P(x, y + 2 - hoch, KREBS_L);
        R(x + 10, y + 2 - hoch, 2, 2, KREBS); P(x + 11, y + 2 - hoch, KREBS_L);
      },
      tick: krebsTick,
      tap(S, o, r) {
        r = rect(o, r);
        const s = o.state, g = krebsGrenzen(o);
        s.scheren = 1.2;
        s.flink = 1.5;
        s.pause = 0;
        s.ziel = Math.round(U.clamp(o.x + (U.chance(0.5) ? 30 : -30), g[0], g[1]));
        sfx('strand:beach_crab');
        puff(S, o, 'sand', r.cx, r.y + r.h - 1, 3, { vy: -20, g: 130, life: 0.6, floor: r.y + r.h, spread: 4 });
      },
    },
  };

  const poses = {
    // Nur der Oberkörper ragt aus dem Wasser. Der Ring sitzt bei allen
    // Altersstufen an derselben Wasserlinie, sechs Pixel über dem Fußpunkt.
    'strand:baden': {
      sitting: true, face: 'happy', stages: ALLE,
      anchor(S, c) {
        const m = PS.Sim.metricsOf(c);
        return { x: c.x, y: c.y - 13 + m.bh + m.lh };
      },
      box(c, m) { return { x0: c.x - 9, x1: c.x + 9, y0: c.y - 13 - m.hh, y1: c.y - 3 }; },
      bob(t) { return Math.round(Math.sin(t * 2.5)); },
      draw(S, c, f) {
        const y = f.bodyTop, x = f.bx, w = f.bw;
        const zug = Math.sin(f.t * 5), hoch = Math.round(zug * 1.5);
        // Kleine Bugwelle, Kielwasser und abwechselnde Armzüge.
        R(f.x - 8, y + 5, 16, 1, WASSER_L);
        R(f.x - f.dir * 10 - 2, y + 4, 4, 1, C.white);
        R(x, y, w, 4, f.out.shirt);
        R(x - 4, y + 1 + hoch, 4, 2, f.look.skin);
        R(x + w, y + 1 - hoch, 4, 2, f.look.skin);
        A.drawHead(c, f.x - Math.floor(f.hw / 2), f.headTop, f.hw, f.hh, f.face, f.look);
      },
      // Schwimmring: Bild je Rumpfklasse (Anker unten links = (bx − 2, bodyTop + 5)), sonst Rechtecke
      overlay(S, c, Fr) {
        if (bild(A, B_RING[Fr.bw * 100 + Fr.bh], Fr.bx - 2, Fr.bodyTop + 5)) return;
        const ry = Fr.bodyTop + 2, x0 = Fr.bx - 2, w = Fr.bw + 4;
        R(x0, ry, w, 3, RING);
        R(x0 + 1, ry, w - 2, 1, U.mix(RING, C.white, 0.4));
        P(x0 + 1, ry + 1, C.white); P(x0 + w - 2, ry + 1, C.white);
      },
      fx: { every: 1.2, run(S, c) {
        if (!sichtbar(S, c)) return;
        puff(S, c, 'strand:tropfen', c.x, c.y - 12, 3, { vy: -30, g: 160, life: 0.8, floor: c.y - 2, spread: 6 });
        if (U.chance(0.3)) sfx('splash', { volume: 0.35, pitch: 1.2 });
      } },
    },
  };
  Object.assign(api, { welle, flaschenpost, flascheLesen, ausgraben, oeffnen, muschelSammeln });

  PS.Packs.addTo(ID, {
    types, poses,
    render: [{ id: 'strand:bojen', z: 39, loc: ORT, draw: bojen },
      { id: 'strand:schatzspur', z: 56, loc: ORT, draw: schatzspur }],
    tickSlow(S) {
      let fl = null, tr = null;
      for (const o of S.objects) {
        if (o.type === T_MUSCHEL) { if (!o.state.da) muschelZurueck(S, o); }
        else if (o.type === T_FLASCHE) { if (!fl) fl = o; }
        else if (o.type === T_TRUHE && !tr && ortVon(o) === ORT) tr = o;
      }
      if (!fl || fl.state.da || (tr && (tr.state.phase === 1 || tr.state.phase === 2))) return;
      const d = daten(S);
      d.flascheT = Math.max(0, d.flascheT - 1);
      if (d.flascheT <= 0) flaschenpost(S);
    },
  });
})(globalThis.PS = globalThis.PS || {});
