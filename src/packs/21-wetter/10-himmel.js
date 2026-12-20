// Pack „wetter“ – Render-Hooks: Himmel (Wolkendecke, Regenbogen), Boden (Schnee, Laub), Schmuck (Blüten, Nest,
// Äpfel, Schneehauben, Schmetterlinge, Tropfen am Fenster), Niederschlag. Ohne Partikel und Zufall: feste Tabellen
// und S.time, ohne Allokation im Bild, je Hook < 300 Rechtecke. Liest S._wetter (Sicht aus 00-pack) und S.ext.wetter.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'wetter';
  const MAX_DROPS = 150;

  // Tropfen: x-Anteil, y-Anteil, Tempo (goldener Schnitt statt Zufall)
  const DROP = new Float32Array(MAX_DROPS * 3);
  const frac = (v) => v - Math.floor(v);
  for (let i = 0; i < MAX_DROPS; i++) {
    DROP[i * 3] = frac(i * 0.6180339 + 0.13);
    DROP[i * 3 + 1] = frac(i * 0.7548777 + 0.41);
    DROP[i * 3 + 2] = 0.8 + frac(i * 0.5698403) * 0.4;
  }
  // Regenbogen: 5 Bänder à 2 px, Radius 48, als Rechtecke (dx, dy, w, Band)
  const BOW_COLS = [C.red, C.orange, C.yellow, C.green, C.blue];
  const BOW = [];
  for (let b = 0; b < 5; b++) {
    const ro = 48 - b * 2, ri = ro - 2;
    for (let y = 0; y < ro; y += 2) {
      const yy = y + 1, xo = Math.floor(Math.sqrt(ro * ro - yy * yy)), xi = yy < ri ? Math.floor(Math.sqrt(ri * ri - yy * yy)) : 0;
      if (!xi) BOW.push(-xo, -y - 2, xo * 2, b);
      else { const w = Math.max(1, xo - xi); BOW.push(xi, -y - 2, w, b, -xi - w, -y - 2, w, b); }
    }
  }
  const BOW_N = BOW.length / 4, BOW_TABLE = new Int16Array(BOW);

  const TINT = U.mix(C.grey, C.skyDayTop, 0.35);
  const CLOUD = { wolkig: '#f4f5f8', regen: U.mix(C.grey, C.white, 0.45), schnee: '#e6e9f0', wind: '#f7f7fa', klar: '#ffffff' };
  const CLOUD_NIGHT = U.mix(C.skyNightBot, C.grey, 0.45), CLOUD_SH = U.mix(C.grey, C.white, 0.6);
  const RAIN = '#7fb2e0', SNOW = C.white, SNOW_SHADE = U.mix(C.white, C.blue, 0.18);
  const LEAF = [C.orange, C.red, C.yellow, U.mix(C.orange, C.brown, 0.4)];
  const BLOSSOM_L = U.mix(C.pink, C.white, 0.5), NEST_D = U.mix(C.brown, C.ink, 0.3), APFEL_L = U.mix(C.red, C.white, 0.4);
  const DROP_WIN = U.mix(C.glass, C.blue, 0.3), WING = [C.yellow, C.pink, C.teal];

  // HD-Bilder (plan/04 §5.5, BACKDROP_DYN/Hooks dürfen Sprites zeichnen): Frame über A.spr, falls geladen; sonst
  // zeichnet der Hook die alten Rechtecke. Die Wolken der Wolkendecke sind Bilder (wetter:decke.<ton>.w<n>), die
  // Blätter und Flocken im Wind auch. Tönung, Regen und Schneefall, Schneedecke, Laub am Boden und Tropfen am Fenster
  // bleiben Code (globalAlpha, viele kleine Teile).
  const F_BOGEN = ID + ':regenbogen', F_NEST = ID + ':schmuck.nest', F_APFEL = ID + ':schmuck.apfel';
  const F_BLUETE = [ID + ':schmuck.bluete.0', ID + ':schmuck.bluete.1'];
  const F_HERBST = ID + ':schmuck.herbstlaub', F_HAUBE = ID + ':schmuck.schneehaube';
  const F_FALTER = [ID + ':schmetterling.v0', ID + ':schmetterling.v1', ID + ':schmetterling.v2'];
  const F_BLATT = [0, 1, 2, 3].map((i) => 'p.' + ID + ':blatt.' + i);
  const F_DECKE = {};
  for (const ton of ['hell', 'grau', 'nacht']) F_DECKE[ton] = [0, 1, 2, 3, 4].map((i) => ID + ':decke.' + ton + '.w' + i);
  const F_WIND_BLATT = [ID + ':wind.blatt.v0', ID + ':wind.blatt.v1'], F_FLOCKE = ['p.' + ID + ':flocke.0', 'p.' + ID + ':flocke.1'];
  const hd = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t) => PS.Sprites.anim(tag, t);

  // Sicht (weich angenähert); ohne Tick einmal sofort setzen (Laufzeitfeld, kein Spielzustand)
  function sicht(S) {
    if (!S._wetter || !S._wetter.init) PS.Packs.def(ID).tick(S, 0, 0);
    return S._wetter;
  }
  const ort = (view) => (view.L && view.L.sky !== false ? view.L : null);
  const boden = (L) => L.floorY(0);
  function teilchen() {
    let n = MAX_DROPS;
    if (PS.Settings.get(ID, 'teilchen') === 'sparsam') n >>= 1;
    if (PS.Settings.get('kern', 'sparmodus')) n >>= 1;
    return n;
  }
  // Tag je Typ zwischengespeichert (keine Zeichenketten im Bild)
  const IS_BAUM = {}, IS_FENSTER = {};
  function hat(cache, o, tag) {
    let v = cache[o.type];
    if (v === undefined) {
      v = cache[o.type] = PS.World.hasTag(o, tag);
    }
    return v;
  }
  // Bäume mit eigenem Bild je Jahreszeit (Frame <typ>.<jahreszeit>, z. B. die Waldbäume mit Schnee, Blüten, Laub)
  // zeigen die Jahreszeit selbst: Dort käme der Schmuck doppelt und säße neben der Krone. Frame-Name je Jahreszeit
  // und Typ gemerkt ('' = keiner); ist sein Bild nicht geladen (alte Zeichnung), bleibt der Schmuck.
  const EIGENE_SAISON = { fruehling: {}, sommer: {}, herbst: {}, winter: {} };
  function eigeneSaison(o, season) {
    const cache = EIGENE_SAISON[season];
    if (!cache || !PS.Sprites) return false;
    let name = cache[o.type];
    if (name === undefined) {
      name = o.type + '.' + season;
      name = cache[o.type] = PS.Sprites.has(name) ? name : '';
    }
    return name !== '' && PS.Sprites.drawable(name);
  }

  // 1. Himmel: Wolkendecke über dem Himmel (hinter dem Haus) und Regenbogen
  function drawHimmel(A, S, view) {
    const L = ort(view);
    if (!L) return;
    const v = sicht(S), g = A.g(), R = A.R;
    const camX = view.camX, vw = view.viewW, ex = view.extra, gy = boden(L);
    const art = PS.Env.weather(S), dl = view.dl;
    if (v.bogen > 0.02 && dl > 0.3) {
      const cx = camX + Math.round(vw * 0.64), by = gy - 8;
      g.globalAlpha = Math.min(1, v.bogen) * 0.55 * (1 - v.wolken * 0.6);
      if (hd(F_BOGEN)) A.spr(F_BOGEN, cx, by);             // Pivot unten Mitte
      else for (let i = 0; i < BOW_N; i++) {
        const j = i * 4;
        R(cx + BOW_TABLE[j], by + BOW_TABLE[j + 1], BOW_TABLE[j + 2], 2, BOW_COLS[BOW_TABLE[j + 3]]);
      }
    }
    if (v.wolken > 0.02) {
      g.globalAlpha = v.wolken * 0.42;
      R(camX, -ex, vw, gy + ex, TINT);
      const n = Math.min(5, Math.ceil(v.wolken * 6));
      const col = dl < 0.5 ? CLOUD_NIGHT : CLOUD[art] || CLOUD.wolkig, dark = dl < 0.5 ? CLOUD_NIGHT : CLOUD_SH;
      g.globalAlpha = Math.min(0.95, 0.35 + v.wolken * 0.7);
      const speed = 2 + v.wind * 14;
      const fr = F_DECKE[dl < 0.5 ? 'nacht' : art === 'regen' ? 'grau' : 'hell'], sp = hd(fr[n - 1]);
      for (let i = 0; i < n; i++) {
        const w = 44 + i * 9, span = vw + w + 20;
        const off = ((i * 131 + S.time * (speed + i * 0.4)) % span + span) % span;
        const y = 4 + i * 10 - Math.round(ex * 0.5);
        if (sp) { A.spr(fr[i], camX - w + Math.round(off * 2) / 2, y); continue; }   // Halbpixel: gleitet weich
        const x = camX - w + Math.round(off);
        R(x, y + 5, w, 7, dark);
        R(x + 3, y + 3, w - 6, 6, col);
        R(x + 8, y, Math.round(w * 0.4), 5, col);
        R(x + Math.round(w * 0.5), y + 1, Math.round(w * 0.3), 4, col);
      }
    }
    g.globalAlpha = 1;
  }

  // 2. Boden: Schneedecke, Schnee auf dem Dach (falls der Ort roofLine hat), Herbstlaub
  function drawBoden(A, S, view) {
    const L = ort(view);
    if (!L) return;
    const d = S.ext && S.ext[ID], R = A.R, P = A.P;
    const camX = view.camX, vw = view.viewW, gy = boden(L);
    const schnee = d ? d.schnee : 0;
    if (schnee > 0.03) {
      const h0 = 1 + Math.round(schnee * 2);
      for (let x = camX - (camX % 8); x < camX + vw; x += 8) {
        if (!L.isOutdoor(x + 4, gy - 3)) continue;
        const h = h0 + ((x >> 3) % 3 === 0 ? 1 : 0);
        R(x, gy - h + 1, 8, h, SNOW);
        if (h > 1) P(x + ((x >> 3) % 5), gy, SNOW_SHADE);
      }
      for (let x = camX - (camX % 6); x < camX + vw; x += 6) {
        const ry = L.roofLine(x + 3);
        if (typeof ry === 'number') R(x, ry - h0, 6, h0, SNOW);
      }
    }
    if (PS.Cal.season(S) === 'herbst') {
      for (let i = 0; i < 24; i++) {
        const x = camX + Math.round(DROP[i * 3] * vw);
        if (!L.isOutdoor(x, gy - 3)) continue;
        R(x, gy - 1 - (i % 2), 2, 1, LEAF[i % 4]);
      }
    }
  }

  // 3. Schmuck: Bäume je Jahreszeit, Schmetterlinge, Regentropfen an Fenstern
  function drawSchmuck(A, S, view) {
    const L = ort(view);
    if (!L) return;
    const R = A.R, P = A.P, v = sicht(S), d = S.ext && S.ext[ID];
    const season = PS.Cal.season(S), loc = view.loc;
    const camX = view.camX, vw = view.viewW, gy = boden(L);
    const regen = v.regen > 0.1;
    for (let k = 0; k < S.objects.length; k++) {
      const o = S.objects[k];
      if (o.loc !== loc || o.held) continue;
      const isTree = hat(IS_BAUM, o, 'baum') && !eigeneSaison(o, season);
      const isWin = regen && !o.state.on && hat(IS_FENSTER, o, 'fenster');   // on: Vorhang zu
      if (!isTree && !isWin) continue;
      const r = L.objRect(o), x = Math.round(r.x), y = Math.round(r.y);
      if (x + r.w < camX || x > camX + vw) continue;
      if (isWin) {
        for (let i = 0; i < 3; i++) {
          const dy = Math.floor((S.time * (3 + i) + i * 5) % (r.h - 4));
          R(x + 4 + i * 6, y + 2 + dy, 1, 2, DROP_WIN);
        }
        continue;
      }
      // Baumkrone ungefähr im oberen Teil des Objekts
      const cx = x + (r.w >> 1), cy = y + Math.round(r.h * 0.28);
      if (season === 'fruehling') {
        const sp = hd(F_NEST + '.0');
        for (let i = 0; i < 9; i++) {
          const bx = cx - 14 + ((i * 7) % 28), by = cy - 8 + ((i * 11) % 20);
          if (sp) A.spr(F_BLUETE[i % 3 ? 0 : 1], bx, by); else P(bx, by, i % 3 ? C.pink : BLOSSOM_L);
        }
        // Nest mit zwei Küken, die abwechselnd piepen (Schnabel auf)
        const nx = cx + 6, ny = cy + 6, peep = Math.floor(S.time * 2) % 2;
        if (sp) { A.spr(anim(F_NEST, S.time), nx, ny); continue; }
        R(nx, ny + 2, 8, 2, C.brown); R(nx + 1, ny + 4, 6, 1, NEST_D);
        R(nx + 1, ny - peep, 2, 2, C.yellow); R(nx + 5, ny - 1 + peep, 2, 2, C.yellow);
        P(nx + 3, ny + (peep ? 1 : 0), C.orange);
      } else if (season === 'sommer') {
        const sp = hd(F_APFEL);
        for (let i = 0; i < 5; i++) {
          const ax = cx - 12 + ((i * 9) % 24), ay = cy - 4 + ((i * 13) % 16);
          if (sp) A.spr(F_APFEL, ax, ay); else { R(ax, ay, 2, 2, C.red); P(ax, ay, APFEL_L); }
        }
      } else if (season === 'herbst') {   // bunte Blätter in der Krone, zwei fallen langsam herab
        if (hd(F_HERBST)) A.spr(F_HERBST, cx, cy);
        else for (let i = 0; i < 40; i++) {
          const dx = Math.round((DROP[i * 3 + 1] - 0.5) * 36), dy = Math.round((DROP[i * 3 + 2] - 1) * 65);   // R2-Folge
          if (dx * dx * 36 + dy * dy * 81 <= 11664) R(cx + dx - 1, cy + dy - 1, 2, 2, LEAF[i % 4]);   // Ellipse 18 × 12
        }
        for (let i = 0; i < 2; i++) {
          const f = (S.time * 0.2 + i * 0.5) % 1;
          const lx = cx - 10 + i * 18 + Math.round(Math.sin(S.time * 2 + i * 3) * 3), ly = cy + 10 + Math.round(f * (y + r.h - cy - 12));
          if (hd(F_BLATT[i + 1])) A.spr(F_BLATT[i + 1], lx, ly); else R(lx, ly, 2, 1, LEAF[i + 1]);
        }
      } else if (season === 'winter' && d && d.schnee > 0.15) {
        if (hd(F_HAUBE)) { A.spr(F_HAUBE, cx, cy); continue; }
        R(cx - 14, cy - 14, 28, 2, SNOW); R(cx - 10, cy - 16, 20, 2, SNOW); R(cx - 16, cy - 2, 8, 2, SNOW); R(cx + 8, cy, 8, 2, SNOW);
      }
    }
    // Schmetterlinge (Frühling und Sommer, sonnig, tagsüber)
    if ((season === 'fruehling' || season === 'sommer') && v.wolken < 0.3 && v.regen < 0.05 && view.dl > 0.6) {
      for (let i = 0; i < 3; i++) {
        const span = vw + 40;
        const bx = camX - 20 + Math.round(((i * 97 + S.time * (9 + i * 3)) % span + span) % span);
        const by = gy - 28 - i * 9 + Math.round(Math.sin(S.time * 1.7 + i * 2) * 6);
        if (!L.isOutdoor(bx, by)) continue;
        if (hd(F_FALTER[i] + '.0')) { A.spr(anim(F_FALTER[i], S.time + i / 6), bx, by); continue; }
        const flap = Math.floor(S.time * 6 + i) % 2;
        R(bx - 2, by - flap, 2, 2, WING[i]); R(bx + 1, by - flap, 2, 2, WING[i]); P(bx, by, C.ink);
      }
    }
  }

  // 4. Niederschlag: Regen, Schnee und Wind über allem, was draußen ist
  function drawNiederschlag(A, S, view) {
    const L = ort(view);
    if (!L) return;
    const v = sicht(S), g = A.g(), R = A.R, P = A.P;
    const camX = view.camX, vw = view.viewW, ex = view.extra, gy = boden(L);
    const top = -ex, H = gy - top, max = teilchen(), t = S.time;
    if (v.regen > 0.02) {
      const n = Math.round(max * Math.min(1, v.regen));
      const slant = v.wind * 40, span = vw + 20;
      g.globalAlpha = 0.75;
      for (let i = 0; i < n; i++) {
        const j = i * 3, sp = DROP[j + 2];
        const x = camX - 10 + Math.round(((DROP[j] * span + t * slant) % span + span) % span);
        const y = top + Math.round(((DROP[j + 1] * H + t * 170 * sp) % H + H) % H);
        if (L.isOutdoor(x, y)) R(x, y, 1, 3, RAIN);
      }
      // kleine Spritzer am Boden
      for (let i = 0; i < (n >> 3); i++) {
        const x = camX + Math.round(DROP[i * 3 + 1] * vw);
        if ((Math.floor(t * 4) + i) % 3 === 0 && L.isOutdoor(x, gy - 2)) { P(x - 1, gy - 2, RAIN); P(x + 1, gy - 2, RAIN); }
      }
    }
    if (v.schnee > 0.02) {
      const n = Math.round(max * Math.min(1, v.schnee)), span = vw + 20;
      g.globalAlpha = 0.95;
      for (let i = 0; i < n; i++) {
        const j = i * 3, sp = DROP[j + 2];
        const x = camX - 10 + Math.round(((DROP[j] * span + t * v.wind * 20 + Math.sin(t * 1.3 + i) * 3) % span + span) % span);
        const y = top + Math.round(((DROP[j + 1] * H + t * 22 * sp) % H + H) % H);
        if (!L.isOutdoor(x, y)) continue;
        if (i % 3 === 0) R(x, y, 2, 2, SNOW); else P(x, y, SNOW);
      }
    }
    if (v.wind > 0.3) {
      const n = Math.round(14 * v.wind), span = vw + 20, season = PS.Cal.season(S);
      g.globalAlpha = 0.9;
      for (let i = 0; i < n; i++) {
        const j = i * 3, sp = DROP[j + 2];
        const x = camX - 10 + Math.round(((DROP[j + 1] * span + t * 70 * sp) % span + span) % span);
        const y = gy - 20 - Math.round(DROP[j] * 120) + Math.round(Math.sin(t * 3 + i) * 3);
        if (!L.isOutdoor(x, y)) continue;
        const f = season === 'winter' ? F_FLOCKE[i % 2] : season === 'herbst' ? F_BLATT[i % 4] : F_WIND_BLATT[i % 2];
        if (hd(f)) { A.spr(f, x, y); continue; }
        R(x, y, 2, 1, season === 'winter' ? SNOW : season === 'herbst' ? LEAF[i % 4] : i % 2 ? C.grassLight : C.green);
      }
    }
    g.globalAlpha = 1;
  }

  PS.Packs.addTo(ID, {
    render: [
      { id: ID + ':himmel', z: PS.Z.SKY + 2, loc: null, draw: drawHimmel },
      { id: ID + ':boden', z: PS.Z.BACKDROP_DYN, loc: null, draw: drawBoden },
      { id: ID + ':schmuck', z: PS.Z.OBJECTS + 5, loc: null, draw: drawSchmuck },
      { id: ID + ':niederschlag', z: PS.Z.WEATHER, loc: null, draw: drawNiederschlag },
    ],
  });
})(globalThis.PS = globalThis.PS || {});
