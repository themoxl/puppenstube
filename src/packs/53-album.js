// Pack „album“ – Fotos & Sticker (plan/01 §3 Nr. 17, Welle 2, Datei 53).
// Tut: Kamera-Knopf oben rechts: Bildrand zieht sich zusammen (kein Blitz), Klick, Polaroid fliegt nach unten
//   links ins Familienbuch. Ein Foto ist eine Szenenbeschreibung (wer, wo, wann, Wetter, Dinge im Bild) und wird
//   als Pixel-Gruppenbild neu gezeichnet. 60 eigene, 30 automatische Fotos mit Goldrahmen (Geburt, Lebensphase,
//   Einzug, Geburtstag, 5 Herzen, erster Schneemann, Fest, erster Ausflug, Erinnerungsfotos der Erwachsenen).
//   Der Stern in der Großansicht schützt ein Foto als Favorit; automatische Fotos verdrängen nie eigene Fotos.
//   26 Sticker: 16 für besondere Fotos, 10 Glitzer-Sticker in funkelnden Briefchen im Haus, dazu fremde.
//   Dinge: Fotorahmen, Fotowand, Fotoalbum (öffnet die Bildtafel), Kamera mit Stativ (Selbstauslöser), Briefchen.
// Bietet api: registriere({ id, draw(x, y, grau) }), gefunden(S, id, { c, at }), hat, foto(S, { loc, x0, x1 }),
//   autoFoto(S, art, { chars, loc, x0, x1 }), fotos, zeichneFoto(foto, x, y, w, h), familienbuchReiter(S)
//   (= reiter: Fotos und Sticker für familien-editor, dahinter die Seiten anderer Packs), fotoReiter/stickerReiter(S),
//   oeffne(S, 'fotos'|'sticker'|Seiten-id), zeige(S, id), seite({ id: '<pack>:<name>', icon, items(S) → Kacheln })
//   (Aufräumen plan/07 §2: post zeigt so die Seite „Postkarten“; leere Seiten fehlen), seiten() → ids.
//   Ereignisse 'album:foto' { S, foto, auto }, 'album:sticker' { S, id }.
// Nutzt: Knopfplatz oben-rechts, PS.UI.panel/pushMode/popMode, Render-Schicht PS.Z.UI, PS.Loc, PS.Cal, PS.Env,
//   PS.Settings, PS.World, PS.Sim, PS.Feelings, PS.Pets; Ereignisse dayStart, charStageChanged, charSpawned,
//   homeChanged, relChanged, locationEnter, wachsen:geburt, party:geburtstag, wetter:schneemann,
//   ausflug:schneemann, feste:fest; große Momente schloss:gekroent, baustelle:fertig, zoo:show, buehne:vorstellung.
// Kern-Wunsch offen: Knopf wackeln (ui.buttons[].wiggle); bis dahin wackelt das Buch unten links in der Blende.
//   KW6 (PS.Store) ist nicht nötig (≈ 140 Byte je Foto in S.ext.album).
// Stand HD (plan/04 §5, H2 Teil 2): Bilder aus art/album.json. Alle fünf Typen haben sprite (Fotorahmen, Fotowand,
//   Fotoalbum zu/offen, Stativ mit blinkendem Lämpchen als frameTag, Briefchen mit wanderndem Funkeln als frameTag);
//   das Bild zeigt ohne Fotos das Kinderbild, overlay legt echte Fotos (Code, Farben aus den Looks) in die Löcher.
//   Posen-Overlays pose.album:blaettern.over (frameTag nach c.anim) und pose.album:knipsen.over, Konfetti
//   p.album:konfetti.0–4 (nach p.seed), Symbole icon.album:* (A.icon nimmt sie selbst), Sticker sticker.<id>(.grau)
//   (auch für Sticker anderer Packs, falls es das Bild gibt), Polaroid-Karten ui.album:polaroid.*, Buch, Jahreszeit
//   und die festen Dinge großer Fotos (album:motiv.*, Sonne, Mond, Wolken, Fenster, Hängelampe). Code bleibt:
//   Tiere im Foto, Himmel- und Bodenflächen, Regen/Schnee, Sterne, Blende, Funkeln beim Sticker-Flug.
//   Fotoinhalte zeichnen auf Halbpixel (R = A.R2), damit sie beim Wackeln im Loch des Rahmens bleiben. Die alten
//   draw-Funktionen bleiben als Rückfall (fehlendes Bild), H3 löscht sie; das eingesammelte Briefchen liefert
//   sprite false (bewusst nichts).
// HD-Fix (hdfix/album): Figuren im Foto zeichnet die Kern-Pipeline (PS.Art.drawChar) mit wiederverwendeten Puppen
//   im Look des Fotos (groß in voller, in der Kachel in halber Größe; Schlafen im Kinderbett, Baden in der Wanne);
//   Kachel-Fotos zeigen die Motiv-Bilder halb so groß statt 1–2 Rechtecken. Ausflugsfotos nehmen die reisende
//   Hauptfigur mit; große Momente haben eine Requisite (Haus, Krone, Robbe mit Ball, Bühne) und, ohne Hauptfigur,
//   alle vor Ort (bis 4).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C, A = PS.Art, box = A.box;
  const R = A.R2 || A.R, P = (x, y, col) => R(x, y, 1, 1, col);
  // HD-Bild vorhanden und dekodiert? (sonst zeichnet der alte Code)
  const bild = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const anim = (tag, t, d) => (PS.Sprites ? PS.Sprites.anim(tag, t) : d);
  const ID = 'album';
  const T_RAHMEN = ID + ':fotorahmen', T_WAND = ID + ':fotowand', T_BUCH = ID + ':fotoalbum';
  const T_STATIV = ID + ':stativ', T_FUND = ID + ':stickerfund';
  const S_KLICK = ID + ':photo_click', S_SEITE = ID + ':photo_page', S_STICKER = ID + ':sticker_found';
  const S_TIMER = ID + ':timer_beep';
  const P_ANSCHAUEN = ID + ':anschauen', P_BLAETTERN = ID + ':blaettern', P_KNIPSEN = ID + ':knipsen';
  const P_AUFHEBEN = ID + ':aufheben';
  const KONFETTI = ID + ':konfetti', MODUS = ID + ':ansehen', A_ERINNERUNG = ID + ':erinnerungsfoto';
  const MAX_EIGENE = 60, MAX_AUTO = 30, MAX_BYTES = 18000, MAX_FIG = 6, MAX_TIER = 2, MAX_MOTIV = 3;

  // Farben (einmal berechnet)
  const PAPIER = C.white, VIOLETT = '#2a2440', NACHT = '#141838';
  const GOLD = '#e8b84a', GOLD_H = '#f7d97a', GOLD_D = '#b8862e';
  const SEITE = '#e6def5', GRAU = '#ddd8e6', GRAU_RAND = '#a9a3b8';
  const KORK = '#d9a066', KORK_D = U.mix(KORK, C.ink, 0.25);
  const KAMERA = '#5b5f73', KAMERA_L = U.mix(KAMERA, C.white, 0.35);
  const BUCH = '#d9677a', BUCH_D = U.mix(BUCH, C.ink, 0.3), BUCH_L = U.mix(BUCH, C.white, 0.35);
  const BRIEF = '#fff3b0', BRIEF_D = '#f2c14e', MUND = '#a3443f', HOLZ_N = U.mix(C.wood, NACHT, 0.38);
  const GRAS = ['#8fd16a', C.grass, '#c9b04a', '#e8f0f7'];               // fruehling, sommer, herbst, winter
  const GRAS_D = GRAS.map((g) => U.mix(g, C.ink, 0.2));
  const GRAS_N = GRAS.map((g) => U.mix(g, NACHT, 0.4));
  const KONF = [C.red, C.yellow, C.blue, C.green, C.pink];
  const DUNKEL = {};                                                     // Tapete nachts, je Farbe einmal
  const dunkel = (col) => DUNKEL[col] || (DUNKEL[col] = U.mix(col, NACHT, 0.38));

  const STUFEN = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const WETTER = ['klar', 'wolkig', 'regen', 'schnee', 'wind'];
  const ZEITEN = ['fruehling', 'sommer', 'herbst', 'winter'];
  const STIL = { short: 0, long: 1, pigtails: 2 };
  const KLEID = { dress: 1, stripes: 2, overall: 3 };
  // Posen auf dem Foto
  const STEH = 0, SITZ = 1, SCHLAF = 2, BAD = 3, TANZ = 4, HOCH = 5;
  const SITZ_POSEN = { sit: 1, sit_eat: 1, ride: 1, swing: 1, floor: 1, dig: 1, play: 1 };
  // Arten automatischer Fotos
  const ARTEN = ['geburt', 'stufe', 'einzug', 'geburtstag', 'freunde', 'schneemann', 'fest', 'ausflug', 'schnapp', 'moment'];

  // Motive im Foto: sichtbare Möbel oder die Requisite eines großen Moments
  const M = { baum: 0, blume: 1, sofa: 2, bett: 3, wanne: 4, tisch: 5, schaukel: 6, fernseher: 7, kuchen: 8,
    wiege: 9, koffer: 10, herz: 11, schneemann: 12, girlande: 13, messlatte: 14, pflanze: 16, lampe: 17,
    haus: 18, krone: 19, robbe: 20, buehne: 21 };
  const MOTIV_FARBE = [C.green, C.pink, '#e98a7a', '#dfe7f5', '#eef7f7', C.wood, C.red, '#3b4a6b', C.pink,
    '#f7d9e4', C.red, '#f25f7a', C.white, C.yellow, C.yellow, C.yellow, C.green, '#f2c6a0',
    '#fff3d6', C.yellow, '#6f7f9c', C.red];
  const OBEN = { 11: 1, 13: 1 };   // Herz und Girlande hängen oben im Bild
  // HD-Bilder der Motive (Index wie M; 7 = Fernseher aus dem default-Zweig; Girlande über album:motiv.wimpel.*)
  const MOTIV_BILD = ['baum', 'blume', 'sofa', 'bett', 'wanne', 'tisch', 'schaukel', 'fernseher', 'kuchen', 'wiege',
    'koffer', 'herz', 'schneemann', null, 'messlatte', null, 'pflanze', 'lampe', 'haus', 'krone', 'robbe', 'buehne'].map((n) => (n ? ID + ':motiv.' + n : null));
  const WIMPEL = [0, 1, 2, 3, 4].map((i) => ID + ':motiv.wimpel.' + i);
  const LAMPE_AN = ID + ':motiv.lampe.an';
  const MOTIV_TYP = { tree: M.baum, flowers: M.blume, plant: M.pflanze, sofa: M.sofa, bed_double: M.bett,
    bed_kid: M.bett, tub: M.wanne, table: M.tisch, swing: M.schaukel, tv: M.fernseher, lamp: M.lampe };
  const MOTIV_TAG = ['baum', 'blume', 'sofa', 'bett', 'wanne', 'tisch', 'schaukel', 'fernseher', 'pflanze', 'lampe'];
  const REQUISITE = { geburt: M.wiege, stufe: M.messlatte, einzug: M.koffer, geburtstag: M.kuchen, freunde: M.herz,
    schneemann: M.schneemann, fest: M.girlande, ausflug: M.koffer, schnapp: -1, moment: -1 };

  // Sticker 16×16: je Rechteck x y b h (Basis 36) und Farbe, mit weißem Schneiderand
  const STP = { r: C.red, o: C.orange, O: '#c9622f', y: C.yellow, g: C.green, G: '#3f8f4a', b: C.blue, B: '#3b5f9e',
    l: '#bfe8ff', p: C.pink, P: C.purple, w: C.white, k: C.ink, n: C.wood, N: C.woodDark, s: '#f6d0b1', c: C.cheek,
    e: C.grey, E: C.greyDark, m: '#ffe9a8', t: C.teal };
  const FOTO_STICKER = {
    kamera: '25c8E5352E3421r5666k6744B7822lb621y3616e',
    katze: '35a8o3322ob322o4411pb411p7522O5812ka812k7a21p1a21kda21k',
    mond: '6242y4438y6c42y3614y7411y7b11yc313yb431y5812o',
    herz: '24c4r3341r9341r38a2r5a62r7c21r4421p',
    sonne: '5566y4684y6448y7122o7d22o1722od722o3311oc311o3c11occ11o6711k9711k7921O',
    regenschirm: '25c2r34a1r5361r2721r6741rc721r5413pa413p7716N6c11N5b11Nca12b2b12bdd12b',
    schneeflocke: '712eb17e2b3322bb322b3b22bbb22b5522b9522b5922b9922b7722l',
    blume: '6143p3434pa434p6842p6444y7a25g9b32g4c32g',
    blatt: '5262o34a4o4883o6b42o731aO4631O9631O7d12N',
    bett: '1ae3n1815Ne815N5893b2832w2633s2531Na141Pc211Pb311Pa441P',
    stern: '7123y5462y15e2y37a2y4982y3b32yab32y2d21ycd21y6511w7722o',
    koffer: '25c9r6341N6411N9411N5519Na519N7822y3616p',
    note: '922aPb321Pc422P5a53P6d31P6a11p',
    ente: '38a5y8355yd522oa411k5942o2722y1de2b',
    baby: '34a9s32a2b2413bd413b5711ka711k4911cb911c7a21p',
    kuchen: '1de1e28c5p27c2w4911w9911w7324b7122o4621ra621r',
  };
  const FUND_STICKER = {
    muschel: '35a6p4481p6341p5b62p5516c8418cb515c6d41o',
    marienkaefer: '35a8r4481r4d81r5263k7529k4722ka722k5a22k9a22k6311w9311w',
    schmetterling: '1266P9266P2855p9855p732ak6112k9112k3422yb422y',
    kleeblatt: '3344g9344g3844g9844g6643g7721G8b14G',
    pilz: '24c4r4381r6241r4521w9422wc611w5866m6e41m',
    eis: '5962n6b42n7d22n35a4p4184t7021r6a11N',
    ballon: '4189b33a5b6a41b7b21b5322l8c13k',
    regenbogen: '24c2r1627rd627r4682y3825yb825y6842b5a23b9a23b0c53wbc53w',
    krone: '26c7y2323y7224yc323y4922r7922ba922g2cc1o',
    apfel: '35a8r4431r9431r4d81r7213N8232g4622c',
  };
  const STICKER = {}, REIHE = [], FUND = [];   // id → { rects } oder { draw, pack }; Reihenfolge; Glitzer-Sticker
  function parse(s) {
    const out = [];
    for (let i = 0; i + 4 < s.length; i += 5) {
      out.push(parseInt(s[i], 36), parseInt(s[i + 1], 36), parseInt(s[i + 2], 36), parseInt(s[i + 3], 36), STP[s[i + 4]]);
    }
    return out;
  }
  for (const n of Object.keys(FOTO_STICKER)) { STICKER[ID + ':' + n] = { rects: parse(FOTO_STICKER[n]) }; REIHE.push(ID + ':' + n); }
  for (const n of Object.keys(FUND_STICKER)) {
    STICKER[ID + ':' + n] = { rects: parse(FUND_STICKER[n]) };
    REIHE.push(ID + ':' + n);
    FUND.push(ID + ':' + n);
  }
  const STICKER_ID = /^[a-z][a-z0-9-]*:[a-z0-9_-]{1,40}$/;

  // Daten in S.ext.album. Foto: { i, a, t, h, dl, l, o, b, w, s, f: [[look, stufe, x, pose]], p: [[farbe, x]], m: [[motiv, x]] }
  const int = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.round(v), a, b) : d);
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const farbe = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);
  const ORT = /^[a-z][a-z0-9:_-]{0,40}$/;

  function frisch() { return { v: 1, n: 1, f: [], a: [], lk: {}, st: {}, orte: {}, zahl: 0, sm: 0, snap: -1e6 }; }

  function saeubereFoto(p, auto) {
    if (!p || typeof p !== 'object') return null;
    const q = {
      i: int(p.i, 1, 1e9, 0), a: auto && ARTEN.indexOf(p.a) >= 0 ? p.a : auto ? 'schnapp' : '',
      t: int(p.t, -1e6, 1e6, 0), h: typeof p.h === 'number' && isFinite(p.h) ? U.clamp(Math.round(p.h * 100) / 100, 0, 1) : 0.3,
      dl: int(p.dl, 0, 10, 10), l: typeof p.l === 'string' && ORT.test(p.l) ? p.l : 'zuhause', o: p.o ? 1 : 0,
      b: farbe(p.b, ''), w: int(p.w, 0, WETTER.length - 1, 0), s: int(p.s, 0, 3, 0), f: [], p: [], m: [],
    };
    if (!q.i) return null;
    if (p.fav === 1 || p.fav === true) q.fav = 1;
    for (const e of Array.isArray(p.f) ? p.f.slice(0, MAX_FIG) : []) {
      if (Array.isArray(e) && typeof e[0] === 'string' && /^l\d{1,6}$/.test(e[0])) q.f.push([e[0], int(e[1], 0, 5, 4), int(e[2], 0, 100, 50), int(e[3], 0, 5, 0)]);
    }
    for (const e of Array.isArray(p.p) ? p.p.slice(0, MAX_TIER) : []) if (Array.isArray(e)) q.p.push([farbe(e[0], C.orange), int(e[1], 0, 100, 50)]);
    for (const e of Array.isArray(p.m) ? p.m.slice(0, MAX_MOTIV + 1) : []) {
      if (Array.isArray(e) && MOTIV_FARBE[int(e[0], -1, 99, -1)]) q.m.push([int(e[0], 0, 99, 0), int(e[1], 0, 100, 50)]);
    }
    return q;
  }

  function sanitize(raw) {
    const d = frisch();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
    const seen = {};
    const liste = (src, max, auto) => {
      const out = [];
      for (const p of Array.isArray(src) ? src : []) {
        const q = saeubereFoto(p, auto);
        if (q && !seen[q.i]) { seen[q.i] = 1; out.push(q); }
      }
      out.sort((x, y) => x.i - y.i);
      while (out.length > max) {
        const i = auto ? wegAuto(out) : out.findIndex((p) => !p.fav);
        out.splice(i < 0 ? 0 : i, 1);
      }
      return out;
    };
    d.f = liste(raw.f, MAX_EIGENE, false);
    d.a = liste(raw.a, MAX_AUTO, true);
    let maxId = 0;
    for (const p of d.f.concat(d.a)) maxId = Math.max(maxId, p.i);
    d.n = Math.max(int(raw.n, 1, 1e9, 1), maxId + 1);
    const lk = raw.lk && typeof raw.lk === 'object' ? raw.lk : {};
    const used = new Set(d.f.concat(d.a).flatMap((p) => p.f.map((e) => e[0])));
    for (const k of used) {
      const l = lk[k];
      if (!/^l\d{1,6}$/.test(k) || !Array.isArray(l)) continue;
      d.lk[k] = [farbe(l[0], '#f6d0b1'), farbe(l[1], '#8a4b2a'), int(l[2], 0, 2, 0), farbe(l[3], C.blue),
        farbe(l[4], C.inkSoft), int(l[5], 0, 3, 0), int(l[6], 0, 5, l[6] ? 1 : 0)];
    }
    const st = raw.st && typeof raw.st === 'object' ? raw.st : {};
    for (const k of Object.keys(st).slice(0, 200)) if (STICKER_ID.test(k)) d.st[k] = int(st[k], -1e6, 1e6, 0);
    const orte = raw.orte && typeof raw.orte === 'object' ? raw.orte : {};
    for (const k of Object.keys(orte).slice(0, 32)) if (ORT.test(k)) d.orte[k] = 1;
    d.zahl = int(raw.zahl, 0, 1e7, d.f.length);
    d.sm = raw.sm ? 1 : 0;
    d.snap = int(raw.snap, -1e6, 1e12, -1e6);
    looksAufraeumen(d);
    // Reguläre Spielstände halten das Budget vor dem Speichern ein. Nur zu große Importdaten reparieren.
    trimmen(d, true, true);
    return d;
  }

  // Nur lesen (Zeichnen darf nichts anlegen)
  const lese = (S) => (S && S.ext && S.ext[ID] && Array.isArray(S.ext[ID].f) ? S.ext[ID] : null);
  // Lesen und, falls nötig, anlegen (Logik)
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    if (!lese(S)) ext[ID] = sanitize(ext[ID]);
    return ext[ID];
  }
  // Laufzeit (nie gespeichert)
  function lauf(S) {
    return S._album || (S._album = { knips: null, stQ: [], stT: -99, voll: -99, zeige: 0, zeigeT: 0, timer: [], zuletzt: {} });
  }

  function looksAufraeumen(d) {
    const used = {};
    for (const list of [d.f, d.a]) for (const p of list) for (const e of p.f) used[e[0]] = 1;
    for (const k of Object.keys(d.lk)) if (!used[k]) delete d.lk[k];
  }
  // Voll: erst nicht markierte Schnappschüsse, dann andere nicht markierte Auto-Fotos.
  function wegAuto(list) {
    const i = list.findIndex((p) => p.a === 'schnapp' && !p.fav);
    return i >= 0 ? i : list.findIndex((p) => !p.fav);
  }
  // Normalbetrieb: Auto-Fotos dürfen niemals eigene Fotos oder Favoriten verdrängen.
  // Das letzte Argument gilt ausschließlich für übergroße, nicht regulär speicherbare Importdaten.
  function trimmen(d, eigene, importiert) {
    let n = JSON.stringify(d).length;
    while (n > MAX_BYTES && (d.a.length || d.f.length)) {
      const a = wegAuto(d.a), f = eigene ? d.f.findIndex((p) => !p.fav) : -1;
      if (a >= 0) d.a.splice(a, 1);
      else if (f >= 0) d.f.splice(f, 1);
      else if (importiert && d.a.length) d.a.shift();
      else if (importiert) d.f.shift();
      else return false;
      looksAufraeumen(d);
      n = JSON.stringify(d).length;
    }
    return n <= MAX_BYTES;
  }

  // Fotos suchen ohne neue Listen (auch beim Zeichnen)
  function fotoMitId(d, id) {
    for (let k = 0; d && k < 2; k++) { const l = k ? d.a : d.f; for (let i = 0; i < l.length; i++) if (l[i].i === id) return l[i]; }
    return null;
  }
  // das neueste Foto unter id (id = Infinity: das neueste überhaupt); nach dem ältesten wieder das neueste
  function aelter(d, id) {
    let best = null;
    for (let k = 0; d && k < 2; k++) {
      const l = k ? d.a : d.f;
      for (let i = 0; i < l.length; i++) if (l[i].i < id && (!best || l[i].i > best.i)) best = l[i];
    }
    return best || (d && id !== Infinity ? aelter(d, Infinity) : null);
  }
  const neuestes = (d) => aelter(d, Infinity);
  const alleFotos = (d) => d.f.concat(d.a).sort((x, y) => y.i - x.i);

  // Foto aufnehmen: die Szene beschreiben
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const zuhauseGruppe = (loc) => PS.Loc.groupOf(loc) === PS.Loc.home;
  function stufeVon(c) {
    const i = STUFEN.indexOf(c.stage);
    return i >= 0 ? i : 4;
  }
  const poseDef = (c) => PS.Sim.poseDef(PS.Sim.poseName(c));
  function poseVon(c) {
    if (c.mode === 'held' || c.mode === 'fall' || c.mode === 'carried') return HOCH;
    const ps = PS.Sim.poseName(c), def = poseDef(c);
    if (ps === 'lie' || def.sleep) return SCHLAF;
    if (ps === 'bath') return BAD;
    if (ps === 'dance') return TANZ;
    if (SITZ_POSEN[ps] || def.sitting) return SITZ;
    return c.emote && c.emote.kind === 'happy' ? HOCH : STEH;
  }
  const versteckt = (c) => c.mode === 'travel' || !!poseDef(c).hidden;
  function outfitVon(l) {
    const reg = PS.Sim.outfits(), o = l.outfit;
    return (typeof o === 'number' && isFinite(o) && reg[Math.abs(Math.floor(o)) % reg.length]) || {};
  }
  // Bart im Foto: 0 keiner, 1 + Nummer des Stils in PS.Art.BEARDS (alte Fotos: 1 = Vollbart)
  const bartNr = (b) => (b ? 1 + Math.max(0, PS.Art.BEARDS.indexOf(PS.Art.beardStyle(b))) : 0);
  function lookVon(c) {
    const l = c.look || {}, o = outfitVon(l);
    const stil = STIL[l.hairStyle];
    return [farbe(l.skin, '#f6d0b1'), farbe(l.hair, '#8a4b2a'), stil == null ? 0 : stil, farbe(o.shirt, C.blue),
      farbe(o.pants, C.inkSoft), KLEID[o.style] || 0, bartNr(l.beard)];
  }
  function lookKey(d, arr) {
    const s = arr.join('|');
    for (const k of Object.keys(d.lk)) if (d.lk[k].join('|') === s) return k;
    let n = 1;
    while (d.lk['l' + n]) n++;
    d.lk['l' + n] = arr;
    return 'l' + n;
  }
  function motivVon(o) {
    const t = PS.R.types[o.type];
    if (!t || t.wall || t.ceiling) return -1;
    if (MOTIV_TYP[o.type] != null) return MOTIV_TYP[o.type];
    if (/schneemann/.test(o.type)) return M.schneemann;
    const tags = t.tags || [];
    for (let i = 0; i < MOTIV_TAG.length; i++) if (tags.indexOf(MOTIV_TAG[i]) >= 0) return M[MOTIV_TAG[i]];
    return -1;
  }
  const rel = (x, x0, x1) => U.clamp(Math.round(((x - x0) / Math.max(1, x1 - x0)) * 100), 0, 100);

  // Szene beschreiben. opts: { loc, x0, x1, level, haupt: [Figuren, die drauf sollen], ohne: Fotograf, art }.
  // Ebene: opts.level, sonst die der ersten Hauptfigur; ohne beides (Kamera-Knopf) alles in der Ansicht.
  function erfasse(S, opts) {
    const d = daten(S);
    const loc = opts.loc || PS.Loc.home;
    const L = PS.Loc.get(loc) || PS.Loc.get(PS.Loc.home);
    const x0 = opts.x0 != null ? opts.x0 : 0, x1 = opts.x1 != null ? opts.x1 : L.width;
    const h0 = opts.haupt && opts.haupt[0], lv = opts.level != null ? opts.level : h0 ? h0.level : null;
    const drin = (e) => locOf(e) === loc && e.x >= x0 - 4 && e.x <= x1 + 4 && (lv == null || e.level === lv);
    let figs = [];
    // Hauptfiguren auch auf der Reise (locationEnter kommt, solange die Figur noch im Modus travel ist: Ausflugsfoto)
    for (const c of opts.haupt || []) if (c && figs.indexOf(c) < 0 && (c.mode === 'travel' || !versteckt(c))) figs.push(c);
    for (const c of S.chars) {
      if (figs.length >= MAX_FIG) break;
      if (c !== opts.ohne && figs.indexOf(c) < 0 && drin(c) && !versteckt(c)) figs.push(c);
    }
    figs = figs.slice(0, MAX_FIG).sort((a, b) => a.x - b.x);
    const fx0 = figs.length && opts.haupt ? Math.min(x0, figs[0].x - 20) : x0;
    const fx1 = figs.length && opts.haupt ? Math.max(x1, figs[figs.length - 1].x + 20) : x1;
    // drinnen/draußen und Tapete nach der Hauptfigur, sonst der ersten Figur
    const ref = h0 || figs[0] || null;
    const rx = ref ? ref.x : (x0 + x1) / 2;
    const rl = ref ? ref.level : lv || 0;
    const out = !!L.isOutdoor(rx, L.floorY(rl) - 10);
    let wand = '';
    if (!out) { const r = L.roomAt(rl, rx); if (r && r.paper) wand = farbe(r.paper, ''); }
    const p = {
      i: 0, a: opts.art || '', t: S.day | 0, h: Math.round((S.clock || 0) * 100) / 100,
      dl: U.clamp(Math.round(PS.Cal.daylight(S) * 10), 0, 10), l: loc, o: out || !wand ? 1 : 0, b: wand,
      w: Math.max(0, WETTER.indexOf(PS.Env.weather(S))), s: Math.max(0, ZEITEN.indexOf(PS.Cal.season(S))),
      f: figs.map((c) => [lookKey(d, lookVon(c)), stufeVon(c), rel(c.x, fx0, fx1), poseVon(c)]),
      p: [], m: [],
    };
    const pets = PS.Pets.list(S) || [];
    for (let i = 0; i < pets.length && p.p.length < MAX_TIER; i++) {
      const t = pets[i];
      if (!t || !drin(t) || t.mode === 'travel') continue;
      p.p.push([farbe(t.look && t.look.color, C.orange), rel(t.x, fx0, fx1)]);
    }
    const req = opts.req != null ? opts.req : opts.art ? REQUISITE[opts.art] : -1;
    if (req >= 0) {   // Requisite neben die Figuren (Herz und Girlande hängen oben in der Mitte)
      let mn = 100, mx = 0;
      for (const e of p.f) { mn = Math.min(mn, e[2]); mx = Math.max(mx, e[2]); }
      p.m.push([req, OBEN[req] || !p.f.length ? 50 : mx <= 76 ? mx + 22 : Math.max(0, mn - 22)]);
    } else {
      for (const o of S.objects) {
        if (p.m.length >= MAX_MOTIV) break;
        if (o.held || locOf(o) !== loc || o.x < x0 - 10 || o.x > x1 || (lv != null && o.level !== lv)) continue;
        const m = motivVon(o);
        let dup = false;
        for (const e of p.m) if (e[0] === m) dup = true;
        if (m >= 0 && !dup) p.m.push([m, rel(o.x, fx0, fx1)]);
      }
    }
    return p;
  }

  function einstellung(key) { return PS.Settings.get(ID, key); }
  const fuehlt = (S, c, art, n) => PS.Feelings.cause(S, c, art, { staerke: n, quelle: ID });

  // Foto ablegen; null = Album voll
  function ablegen(S, p, auto) {
    const d = daten(S);
    const ersetzen = !auto && einstellung('voll') === 'ersetzen';
    const neu = { ...d, f: d.f.slice(), a: d.a.slice(), lk: { ...d.lk }, n: d.n + 1 };
    const nein = () => { looksAufraeumen(d); return null; };   // erfasse() hat evtl. neue Looks angelegt
    if (!auto && d.f.length >= MAX_EIGENE && !ersetzen) return nein();
    p.i = d.n;
    if (auto) {
      neu.a.push(p);
      while (neu.a.length > MAX_AUTO) neu.a.splice(wegAuto(neu.a), 1);
    } else {
      neu.f.push(p);
      while (neu.f.length > MAX_EIGENE) {
        const i = neu.f.findIndex((q) => !q.fav && q !== p);
        if (i < 0) return nein();
        neu.f.splice(i, 1);
      }
      neu.zahl++;
    }
    looksAufraeumen(neu);
    if (!trimmen(neu, ersetzen, false) || !fotoMitId(neu, p.i)) return nein();
    Object.assign(d, neu);
    return p;
  }

  // Polaroid fliegt ins Familienbuch (nur, wenn der Ort angezeigt wird)
  function zeigeKnips(S, p, auto, loc) {
    if (!PS.Sim.isVisible(S, loc)) return;
    lauf(S).knips = { t: S.time, i: p.i, auto: !!auto };
    PS.Sim.sfx(S_KLICK, { volume: auto ? 0.5 : 1 });
  }

  function foto(S, opts) {
    opts = opts || {};
    const d = daten(S);
    if (d.f.length >= MAX_EIGENE && einstellung('voll') !== 'ersetzen') { lauf(S).voll = S.time; PS.Sim.sfx('tap', { volume: 0.5 }); return null; }
    const loc = opts.loc || PS.Loc.home;
    const p = ablegen(S, erfasse(S, { loc, x0: opts.x0, x1: opts.x1, level: opts.level, ohne: opts.ohne }), false);
    if (!p) { lauf(S).voll = S.time; PS.Sim.sfx('tap', { volume: 0.5 }); return null; }
    zeigeKnips(S, p, false, loc);
    let n = 0;
    for (const c of S.chars) {
      if (locOf(c) !== loc || versteckt(c) || (opts.x0 != null && (c.x < opts.x0 || c.x > opts.x1)) || (opts.level != null && c.level !== opts.level)) continue;
      fuehlt(S, c, 'gluecklich', 1);
      if (n++ < 2) { PS.Sim.say(c, 'happy', 1); PS.Sim.puff(S, loc, 'heart', c.x, c.y - 26, 1, { vy: -12 }); }
    }
    fotoSticker(S, p, d);
    PS.emit(ID + ':foto', { S, foto: p, auto: false });
    return p;
  }

  function autoFoto(S, art, opts) {
    if (einstellung('auto') === false || ARTEN.indexOf(art) < 0) return null;
    opts = opts || {};
    const a = lauf(S);
    if (a.zuletzt[art] != null && S.time - a.zuletzt[art] < 20 && art !== 'schnapp') return null;   // nicht doppelt
    a.zuletzt[art] = S.time;
    const haupt = (opts.chars || []).filter((c) => c && typeof c === 'object');
    const loc = opts.loc || (haupt[0] && locOf(haupt[0])) || PS.Loc.home;
    let x0 = opts.x0, x1 = opts.x1;
    if (x0 == null && haupt.length) { x0 = haupt[0].x - 80; x1 = haupt[0].x + 80; }
    const p = ablegen(S, erfasse(S, { loc, x0, x1, level: opts.level, haupt, art, ohne: opts.ohne, req: opts.req }), true);
    if (!p) return null;
    zeigeKnips(S, p, true, loc);
    const st = { geburtstag: 'kuchen', geburt: 'baby', schneemann: 'schneeflocke', ausflug: 'koffer' }[art];
    if (st) gefunden(S, ID + ':' + st);
    PS.emit(ID + ':foto', { S, foto: p, auto: true });
    return p;
  }

  // Foto-Sticker: was auf dem eigenen Foto zu sehen ist
  function fotoSticker(S, p, d) {
    let pose = 0, baby = 0;
    for (const e of p.f) { pose |= 1 << e[3]; if (!e[1]) baby = 1; }
    const regen = p.w === 2, schnee = p.w === 3;
    const neu = { kamera: 1, katze: p.p.length, mond: p.dl < 5, herz: p.f.length >= 3, sonne: p.o && p.dl >= 7 && !p.w,
      regenschirm: regen, schneeflocke: schnee || (p.o && p.s === 3), blume: p.o && p.s <= 1 && !regen && !schnee && p.dl >= 5,
      blatt: p.o && p.s === 2, bett: pose & (1 << SCHLAF), note: pose & (1 << TANZ), ente: pose & (1 << BAD), baby,
      stern: d.zahl >= 10, koffer: !zuhauseGruppe(p.l) };
    for (const n of Object.keys(neu)) if (neu[n]) gefunden(S, ID + ':' + n);
  }

  // Sticker
  function registriere(def) {
    if (!def || typeof def.id !== 'string' || !STICKER_ID.test(def.id) || typeof def.draw !== 'function' || STICKER[def.id]) return false;
    STICKER[def.id] = { draw: def.draw, pack: def.id.slice(0, def.id.indexOf(':')) };
    REIHE.push(def.id);
    return true;
  }
  const hat = (S, id) => { const d = lese(S); return !!(d && d.st[id] != null); };

  function gefunden(S, id, opts) {
    if (typeof id !== 'string' || !STICKER_ID.test(id)) return false;
    const d = daten(S);
    if (d.st[id] != null || Object.keys(d.st).length >= 200) return false;
    d.st[id] = S.day | 0;
    opts = opts || {};
    const a = lauf(S);
    if (S.time - a.stT > a.stQ.length * 1.0 + 0.4) { a.stQ = []; a.stT = S.time; PS.Sim.sfx(S_STICKER); }
    a.stQ.push(id);
    const at = opts.at || opts.c;
    if (at && at.x != null) PS.Sim.puff(S, locOf(at), KONFETTI, at.x, (at.y || 150) - 16, 10, { spread: 8, vy: -40, g: 90, life: 1.4 });
    if (opts.c) fuehlt(S, opts.c, 'stolz', 2);
    PS.emit(ID + ':sticker', { S, id });
    return true;
  }
  function naechsterFund(S) {
    const offen = FUND.filter((id) => !hat(S, id));
    return offen.length ? U.pick(offen) : null;
  }
  function sammeln(S, o, c) {
    if (o.state.gefunden) return false;
    o.state.gefunden = 1;
    const id = naechsterFund(S), r = PS.Loc.of(o).objRect(o);
    PS.Sim.puff(S, locOf(o), 'sparkle', r.x + 5, r.y, 8, { spread: 6, color: C.yellow });
    if (id) return gefunden(S, id, { c, at: c || { x: r.x + 5, y: r.y + 10, loc: locOf(o) } });
    PS.Sim.sfx('sparkle');
    return false;
  }

  // Foto zeichnen. stufe 2 = groß (≥ 100 px), 1 = Kachel, 0 = Mini (Rahmen)
  const POS = [0, 0, 0, 0, 0, 0, 0, 0];
  function verteile(list, x, w, pad, gap, n) {
    for (let i = 0; i < n; i++) POS[i] = x + pad + Math.round((list[i][list[i].length === 2 ? 1 : 2] / 100) * (w - 2 * pad));
    for (let i = 1; i < n; i++) if (POS[i] < POS[i - 1] + gap) POS[i] = POS[i - 1] + gap;
    const over = n ? POS[n - 1] - (x + w - pad) : 0;
    if (over > 0) for (let i = 0; i < n; i++) POS[i] = Math.max(x + pad, POS[i] - over);
  }

  function himmel(p, x, y, w, sh, stufe) {
    const nacht = p.dl < 5, daemmer = !nacht && p.dl < 8;
    const top = nacht ? C.skyNightTop : daemmer ? C.skyDuskTop : C.skyDayTop;
    const bot = nacht ? C.skyNightBot : daemmer ? C.skyDuskBot : C.skyDayBot;
    const hh = Math.ceil(sh / 2);
    R(x, y, w, hh, top);
    R(x, y + hh, w, sh - hh, bot);
    if (stufe === 0) return;
    const k = stufe === 2 ? 3 : 1;
    const sx = x + w - 6 * k, sy = y + 2 * k;
    if (nacht) {
      if (stufe === 2 && bild(MOND)) A.spr(MOND, sx, sy);
      else { R(sx, sy, 2 * k, 3 * k, C.lightWarm); R(sx + k, sy - (k > 1 ? 1 : 0), k, k, top); }
      for (let i = 0; i < (stufe === 2 ? 6 : 2); i++) P(x + ((i * 37 + p.i * 11) % (w - 4)) + 2, y + ((i * 19 + p.i * 5) % Math.max(1, hh)) + 1, C.lightWarm);
    } else if (p.w === 0 || p.w === 4) {
      if (stufe === 2 && bild(SONNE)) A.spr(SONNE, sx, sy);
      else {
        R(sx, sy, 2 * k, 2 * k, C.yellow);
        if (stufe === 2) { R(sx - 1, sy + 2, 1, 2, C.yellow); R(sx + 6, sy + 2, 1, 2, C.yellow); R(sx + 2, sy - 1, 2, 1, C.yellow); R(sx + 2, sy + 6, 2, 1, C.yellow); }
      }
    }
    if (p.w === 1 || p.w === 2 || p.w === 3) {   // Wolken
      const grau = p.w !== 1, wg = grau ? WOLKE_G[0] : WOLKE[0], wk = grau ? WOLKE_G[1] : WOLKE[1];
      if (stufe === 2 && bild(wg) && bild(wk)) { A.spr(wg, x + 12, y + 6); A.spr(wk, x + 70, y + 6); return; }
      const wc = grau ? C.greyLight : C.white;
      R(x + 4 * k, y + 2 * k, 9 * k, 2 * k, wc); R(x + 6 * k, y + k, 4 * k, k, wc);
      if (stufe === 2) { R(x + 70, y + 6, 22, 5, wc); R(x + 74, y + 3, 10, 3, wc); }
    }
  }
  const SONNE = ID + ':motiv.sonne', MOND = ID + ':motiv.mond';
  const WOLKE = [ID + ':motiv.wolke.gross', ID + ':motiv.wolke.klein'];
  const WOLKE_G = [ID + ':motiv.wolke.gross.grau', ID + ':motiv.wolke.klein.grau'];

  function wetter(p, x, y, w, sh, stufe) {
    if (stufe === 0 || (p.w !== 2 && p.w !== 3)) return;
    const n = stufe === 2 ? 16 : 6, col = p.w === 2 ? '#7fc8f0' : C.white;
    for (let i = 0; i < n; i++) {
      const dx = (i * 37 + p.i * 13) % Math.max(1, w - 2), dy = (i * 23 + p.i * 7) % Math.max(1, sh - 2);
      R(x + 1 + dx, y + 1 + dy, 1, p.w === 2 && stufe === 2 ? 2 : 1, col);
    }
  }

  // Motiv m bei (xc, fy) = Mitte/Fußlinie
  function motiv(m, xc, fy, y, w, stufe, nacht) {
    if (stufe === 0) return;
    if (stufe === 1) {
      const mk = MOTIV_BILD[m];
      if (mk && bild(mk) && halb(mk, xc, OBEN[m] ? y + 1 : fy)) return;
      if (OBEN[m]) R(xc - 2, y + 2, 4, 2, MOTIV_FARBE[m]);
      else if (m === M.baum) { R(xc, fy - 3, 1, 3, C.brown); R(xc - 2, fy - 7, 5, 4, C.green); }
      else R(xc - 2, fy - 3, 5, 3, MOTIV_FARBE[m]);
      return;
    }
    // HD: festes Bild am Bezugspunkt (Fußlinie Mitte; Herz oben an y + 4; Wimpel je Stück)
    if (m === M.girlande && bild(WIMPEL[0])) {
      for (let i = 0; i < 9; i++) A.spr(WIMPEL[i % 5], xc - w / 2 + 6 + i * Math.floor((w - 12) / 9), y + 3 + (i % 2));
      return;
    }
    const mb = m === M.lampe && nacht ? LAMPE_AN : MOTIV_BILD[m];
    if (mb && bild(mb)) { A.spr(mb, xc, m === M.herz ? y + 4 : fy); return; }
    switch (m) {
      case M.baum: R(xc - 1, fy - 9, 3, 9, C.brown); R(xc - 7, fy - 22, 15, 13, A.theme('laub', C.green)); R(xc - 5, fy - 25, 11, 3, A.theme('laub', C.green)); R(xc - 5, fy - 21, 3, 2, C.grassLight); break;
      case M.blume: case M.pflanze:
        R(xc, fy - 6, 1, 6, C.green); P(xc + 1, fy - 3, C.green);
        if (m === M.blume) { R(xc - 1, fy - 9, 3, 3, C.pink); P(xc, fy - 8, C.yellow); } else R(xc - 2, fy - 9, 5, 4, C.grassDark);
        break;
      case M.sofa: R(xc - 10, fy - 9, 20, 5, '#e98a7a'); R(xc - 11, fy - 5, 22, 4, '#d9756a'); R(xc - 10, fy - 1, 2, 1, C.ink); R(xc + 8, fy - 1, 2, 1, C.ink); break;
      case M.bett: R(xc - 11, fy - 4, 22, 4, C.wood); R(xc - 10, fy - 6, 20, 2, '#dfe7f5'); R(xc - 10, fy - 8, 5, 2, C.white); R(xc - 12, fy - 9, 2, 9, C.woodDark); break;
      case M.wanne: R(xc - 9, fy - 7, 18, 6, '#eef7f7'); R(xc - 8, fy - 6, 16, 2, C.glass); R(xc - 8, fy - 1, 2, 1, C.greyDark); R(xc + 6, fy - 1, 2, 1, C.greyDark); break;
      case M.tisch: R(xc - 10, fy - 8, 20, 2, C.wood); R(xc - 9, fy - 6, 1, 6, C.woodDark); R(xc + 8, fy - 6, 1, 6, C.woodDark); break;
      case M.schaukel: R(xc - 8, fy - 18, 1, 18, C.woodDark); R(xc + 7, fy - 18, 1, 18, C.woodDark); R(xc - 8, fy - 19, 16, 1, C.wood); R(xc - 3, fy - 18, 1, 11, C.greyDark); R(xc + 2, fy - 18, 1, 11, C.greyDark); R(xc - 4, fy - 7, 8, 1, C.red); break;
      case M.kuchen:
        R(xc - 9, fy - 8, 18, 2, C.wood); R(xc - 8, fy - 6, 1, 6, C.woodDark); R(xc + 7, fy - 6, 1, 6, C.woodDark);
        R(xc - 5, fy - 14, 10, 6, C.pink); R(xc - 5, fy - 14, 10, 2, C.white);
        R(xc - 3, fy - 17, 1, 3, C.blue); R(xc, fy - 17, 1, 3, C.yellow); R(xc + 3, fy - 17, 1, 3, C.green);
        P(xc - 3, fy - 18, C.orange); P(xc, fy - 18, C.orange); P(xc + 3, fy - 18, C.orange);
        break;
      case M.wiege: R(xc - 8, fy - 9, 16, 7, '#f7d9e4'); R(xc - 8, fy - 9, 16, 1, '#e9b6c8'); R(xc - 9, fy - 2, 18, 2, C.wood); R(xc - 3, fy - 11, 5, 3, '#f6d0b1'); P(xc - 2, fy - 10, C.ink); P(xc + 1, fy - 10, C.ink); break;
      case M.koffer: R(xc - 6, fy - 9, 12, 9, C.ink); R(xc - 5, fy - 8, 10, 7, C.red); R(xc - 2, fy - 11, 4, 2, C.ink); R(xc - 5, fy - 5, 10, 1, C.woodDark); break;
      case M.herz: { const ty = y + 4; R(xc - 6, ty, 5, 3, '#f25f7a'); R(xc + 1, ty, 5, 3, '#f25f7a'); R(xc - 6, ty + 3, 12, 2, '#f25f7a'); R(xc - 4, ty + 5, 8, 2, '#f25f7a'); R(xc - 2, ty + 7, 4, 1, '#f25f7a'); R(xc - 5, ty + 1, 2, 1, '#ffd0da'); break; }
      case M.schneemann: R(xc - 5, fy - 8, 10, 8, C.white); R(xc - 4, fy - 14, 8, 6, C.white); R(xc - 3, fy - 19, 6, 5, C.white); P(xc - 2, fy - 17, C.ink); P(xc + 1, fy - 17, C.ink); R(xc + 2, fy - 16, 2, 1, C.orange); R(xc - 3, fy - 21, 6, 2, C.red); break;
      case M.girlande: for (let i = 0; i < 9; i++) { const gx = xc - w / 2 + 6 + i * Math.floor((w - 12) / 9); R(gx, y + 3 + (i % 2), 4, 2, KONF[i % 5]); P(gx + 1, y + 5 + (i % 2), KONF[i % 5]); } break;
      case M.messlatte: R(xc - 1, fy - 30, 3, 30, C.yellow); for (let i = 1; i < 6; i++) R(xc - 1, fy - i * 5, 2, 1, C.ink); break;
      case M.lampe: R(xc, fy - 15, 1, 15, C.greyDark); R(xc - 2, fy - 1, 5, 1, C.greyDark); R(xc - 4, fy - 21, 9, 6, MOTIV_FARBE[m]); R(xc - 4, fy - 16, 9, 1, nacht ? C.lightWarm : '#d9a77f'); break;
      default: R(xc - 5, fy - 9, 10, 9, C.ink); R(xc - 4, fy - 8, 8, 7, MOTIV_FARBE[m] || C.grey);
    }
  }

  function kopf(lk, hx, hy, hw, hh, schlaf) {
    R(hx - 1, hy - 1, hw + 2, hh + 2, C.ink);
    R(hx, hy, hw, hh, lk[0]);
    R(hx, hy - 1, hw, 3, lk[1]);
    R(hx + 1, hy - 2, hw - 2, 1, lk[1]);
    if (lk[2] === 1) { R(hx - 1, hy + 1, 2, hh + 2, lk[1]); R(hx + hw - 1, hy + 1, 2, hh + 2, lk[1]); }
    else if (lk[2] === 2) { R(hx - 3, hy + 1, 3, 4, lk[1]); R(hx + hw, hy + 1, 3, 4, lk[1]); }
    else { R(hx - 1, hy + 1, 1, 3, lk[1]); R(hx + hw, hy + 1, 1, 3, lk[1]); }
    const ey = hy + (hh >> 1), e1 = hx + 2, e2 = hx + hw - 3;
    if (schlaf) { R(e1, ey, 2, 1, C.ink); R(e2 - 1, ey, 2, 1, C.ink); }
    else { R(e1, ey - 1, 1, 2, C.ink); R(e2, ey - 1, 1, 2, C.ink); }
    P(hx + 1, ey + 1, C.cheek); P(hx + hw - 2, ey + 1, C.cheek);
    const mx = hx + (hw >> 1) - 1, my = ey + 2;
    if (lk[6]) { R(hx + 1, hy + hh - 2, hw - 2, 2, lk[1]); R(mx, my, 2, 1, MUND); }
    else { P(mx - 1, my, C.ink); R(mx, my + 1, 2, 1, C.ink); P(mx + 2, my, C.ink); }
  }

  // Figur groß (Maßstab wie im Spiel, 02 §4.10): je Phase Kopf b/h, Körper b/h, Beine
  const FIG = [[8, 7, 6, 3, 0], [8, 7, 6, 4, 3], [9, 8, 7, 5, 4], [9, 8, 8, 7, 5], [10, 9, 8, 8, 6], [10, 9, 8, 8, 5]];
  function figurGross(lk, st, xc, fy, pose) {
    const m = FIG[st] || FIG[4];
    const hw = m[0], hh = m[1], bw = m[2], bh = m[3];
    if (pose === SCHLAF) {
      R(xc - 14, fy - 5, 28, 5, C.wood); R(xc - 15, fy - 10, 2, 10, C.woodDark);
      R(xc - 13, fy - 7, 7, 2, C.white);
      R(xc - 4, fy - 10, 17, 5, lk[3]); R(xc - 4, fy - 10, 17, 1, C.ink);
      kopf(lk, xc - 13, fy - 7 - hh, hw, hh, true);
      return;
    }
    if (pose === BAD) {
      kopf(lk, xc - (hw >> 1), fy - 9 - hh, hw, hh, false);
      R(xc - 3, fy - 10, 6, 2, lk[0]);
      R(xc - 12, fy - 9, 24, 9, C.ink); R(xc - 11, fy - 8, 22, 8, '#eef7f7'); R(xc - 11, fy - 8, 22, 1, C.glass);
      R(xc - 9, fy - 11, 3, 2, C.white); R(xc + 6, fy - 12, 2, 2, C.white);
      return;
    }
    let lh = m[4], y0 = fy;
    if (pose === SITZ) lh = Math.min(lh, 2);
    if (pose === HOCH) y0 -= 4;
    const bx = xc - (bw >> 1);
    if (lh > 0) {
      const lc = lk[5] === 1 ? lk[0] : lk[4];
      R(bx + 1, y0 - lh, 2, lh, lc); R(bx + bw - 3, y0 - lh, 2, lh, lc);
      R(bx, y0 - 1, 3, 1, C.ink); R(bx + bw - 3, y0 - 1, 3, 1, C.ink);
    }
    const bt = y0 - lh - bh;
    R(bx - 1, bt - 1, bw + 2, bh + 2, C.ink);
    R(bx, bt, bw, bh, lk[3]);
    if (lk[5] === 2) { R(bx, bt + 1, bw, 1, lk[4]); R(bx, bt + 3, bw, 1, lk[4]); }
    else if (lk[5] === 3) R(bx + 1, bt + (bh >> 1), bw - 2, bh - (bh >> 1), lk[4]);
    else if (lk[5] === 1) R(bx - 2, bt + bh - 2, bw + 4, 3, lk[3]);
    else if (bh >= 7) R(bx, bt + bh - 3, bw, 3, lk[4]);
    // Arme: hoch (Freude, Tanz, getragen) oder unten
    if (pose === HOCH || pose === TANZ) {
      R(bx - 3, bt - 4, 2, 5, lk[3]); R(bx - 3, bt - 6, 2, 2, lk[0]);
      R(bx + bw + 1, bt - 4, 2, 5, lk[3]); R(bx + bw + 1, bt - 6, 2, 2, lk[0]);
    } else {
      R(bx - 2, bt + 1, 2, bh - 2, lk[3]); R(bx - 2, bt + bh - 1, 2, 2, lk[0]);
      R(bx + bw, bt + 1, 2, bh - 2, lk[3]); R(bx + bw, bt + bh - 1, 2, 2, lk[0]);
    }
    kopf(lk, xc - (hw >> 1), bt - hh + 1, hw, hh, false);
  }
  function figurKlein(lk, st, xc, fy, pose) {
    if (pose === SCHLAF) { R(xc - 2, fy - 2, 5, 2, lk[3]); R(xc - 4, fy - 3, 2, 2, lk[0]); return; }
    const bh = st === 0 ? 1 : st >= 3 ? 3 : 2, lh = st === 0 || pose === SITZ || pose === BAD ? 0 : 1;
    const y0 = fy - (pose === HOCH ? 1 : 0);
    if (lh) R(xc - 1, y0 - 1, 3, 1, lk[5] === 1 ? lk[0] : lk[4]);
    R(xc - 1, y0 - lh - bh, 3, bh, lk[3]);
    R(xc - 1, y0 - lh - bh - 3, 3, 3, lk[0]);
    R(xc - 1, y0 - lh - bh - 3, 3, 1, lk[1]);
  }

  // HD-Bild verkleinert (Kachel-Fotos: halbe Größe, damit Motive dort mehr als ein Kästchen sind)
  function halb(name, x, y) {
    const g = A.g();
    g.save();
    g.translate(x, y);
    g.scale(0.5, 0.5);
    let ok = false;
    try { ok = A.spr(name, 0, 0); } finally { g.restore(); }
    return ok;
  }

  // HD-Figuren im Foto: wiederverwendete Puppen (wie familien-editor) mit dem Look des Fotos, gezeichnet von der
  // Kern-Figuren-Pipeline (PS.Art.drawChar). Kleid: das Alltagskleid mit denselben Farben; gibt es keins oder fehlt
  // das HD-Bild, zeichnet der alte Code (figurGross/figurKlein).
  const PUPPEN = [], FROH = { hunger: 95, energy: 95, fun: 95, hygiene: 95 };
  const HAAR = ['short', 'long', 'pigtails'];
  const POSE_MODUS = ['idle', 'floor', 'lie', 'bath', 'dance', 'idle'];   // STEH SITZ SCHLAF BAD TANZ HOCH
  const KLEID_NR = {};
  function kleidNr(lk) {
    const key = lk[3] + lk[4] + lk[5];
    if (KLEID_NR[key] !== undefined) return KLEID_NR[key];
    const reg = PS.Sim.outfits() || [];
    let n = -1;
    for (let i = 0; i < reg.length && n < 0; i++) {
      const o = reg[i] || {};
      if (farbe(o.shirt, '') === lk[3] && farbe(o.pants, '') === lk[4] && (KLEID[o.style] || 0) === lk[5]) n = i;
    }
    return (KLEID_NR[key] = n);
  }
  function puppe(i, lk, st, pose, dir, t) {
    let c = PUPPEN[i];
    if (!c) {
      c = PUPPEN[i] = { id: '_' + ID + '-puppe' + i, stage: 'kind', look: { accessories: [] }, voice: { pitch: 235 }, x: 0, y: 0,
        dir: 1, mode: 'idle', use: null, goal: null, emote: null, talkT: 0, bounce: 0, anim: 0, needs: FROH, ext: {},
        cond: {}, item: null, itemData: null, loc: null, level: 0, fam: { partner: null, parents: [] }, home: null, bubble: null };
    }
    const l = c.look;
    l.skin = lk[0]; l.hair = lk[1]; l.hairStyle = HAAR[lk[2]] || 'short'; l.outfit = Math.max(0, kleidNr(lk)); l.beard = lk[6] ? PS.Art.BEARDS[lk[6] - 1] || 'voll' : false;
    c.stage = STUFEN[st] || 'erwachsen';
    c.mode = POSE_MODUS[pose] || 'idle';
    c.emote = pose === HOCH ? FREUDE : null;
    c.dir = dir;
    c.anim = t;
    c.loc = PS.Loc.home;
    return c;
  }
  const FREUDE = { kind: 'happy', t: 0.15 };
  function figurHD(i, lk, st, xc, fy, pose, dir, k, seed) {
    if (!PS.Sprites || !PS.Sprites.ready() || kleidNr(lk) < 0 || typeof PS.Art.drawChar !== 'function') return false;
    const c = puppe(i, lk, st, pose, dir, 0.3 + ((seed * 7 + i * 3) % 10) * 0.11);
    const g = A.g();
    g.save();
    let ok = true;
    try {
      g.translate(xc, fy);
      if (k !== 1) g.scale(k, k);
      if (pose === SCHLAF) {   // im Kinderbett des Grundhauses wie im Spiel (Platz 15, sitY 8), sonst im Foto-Bett
        if (bild(KINDERBETT)) { A.spr(KINDERBETT, -15, 0); c.x = 0; c.y = -8; }
        else { if (bild(LIEGE_BETT)) A.spr(LIEGE_BETT, 0, 0); c.x = 2; c.y = -6; }
      } else if (pose === BAD) {   // in der Wanne: Schultern hinter dem Rand, Kopf schaut heraus
        c.x = 0; c.y = 5;
      } else { c.x = 0; c.y = 0; }
      PS.Art.drawChar(PS.state, c);
      if (pose === BAD && bild(BAD_WANNE)) A.spr(BAD_WANNE, 0, 0);
    } catch (err) {
      ok = false;
    } finally {
      g.restore();
    }
    return ok;
  }
  const LIEGE_BETT = ID + ':motiv.bett', BAD_WANNE = ID + ':motiv.wanne', KINDERBETT = 'bed_kid';

  // Ein Kinderbild, solange es noch keine Fotos gibt
  function leeresBild(x, y, w, h) {
    const g = Math.max(1, Math.round(h * 0.25));
    R(x, y, w, h - g, C.skyDayBot); R(x, y + h - g, w, g, C.grass);
    const k = Math.max(1, Math.floor(w / 12));
    R(x + w - 3 * k, y + k, 2 * k, 2 * k, C.yellow);
    R(x + 2 * k, y + h - g - 3 * k, 4 * k, 3 * k, C.white); R(x + 2 * k, y + h - g - 4 * k, 4 * k, k, C.red);
  }

  function zeichneFoto(p, x, y, w, h) {
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; w = Math.round(w); h = Math.round(h);   // Halbpixel
    if (!p) { leeresBild(x, y, w, h); return; }
    const stufe = w >= 100 ? 2 : w >= 20 ? 1 : 0;
    const nacht = p.dl < 5;
    const fh = stufe === 2 ? 16 : stufe === 1 ? Math.max(3, Math.round(h * 0.18)) : 2;
    const sh = h - fh;
    const fy = y + h - (stufe === 2 ? 10 : stufe === 1 ? 2 : 1);
    if (p.o || !p.b) {
      himmel(p, x, y, w, sh, stufe);
      R(x, y + sh, w, fh, nacht ? GRAS_N[p.s] : GRAS[p.s]);
      if (stufe === 2) R(x, y + sh, w, 2, GRAS_D[p.s]);
      wetter(p, x, y, w, sh, stufe);
    } else {
      R(x, y, w, sh, nacht ? dunkel(p.b) : p.b);
      R(x, y + sh, w, fh, nacht ? HOLZ_N : C.wood);
      if (stufe >= 1) R(x, y + sh, w, 1, C.woodDark);
      if (stufe === 2) {
        const fe = nacht ? FENSTER[1] : FENSTER[0], hl = nacht ? HAENGE[1] : HAENGE[0], lx = x + w - 34;
        if (bild(fe)) A.spr(fe, x + 8, y + 10);
        else { R(x + 8, y + 10, 18, 16, C.ink); R(x + 9, y + 11, 16, 14, nacht ? C.glassNight : C.glass); R(x + 16, y + 11, 1, 14, C.ink); }
        if (bild(hl)) A.spr(hl, lx, y);
        else { R(lx, y, 1, 5, C.inkSoft); R(lx - 5, y + 5, 11, 4, nacht ? C.lightWarm : '#f2c6a0'); }
      }
    }
    const pad = stufe === 2 ? 14 : stufe === 1 ? 4 : 2;
    // Motive (hinter den Figuren)
    const nm = stufe === 0 ? 0 : p.m.length;
    verteile(p.m, x, w, pad + 6, 0, nm);
    for (let i = 0; i < nm; i++) motiv(p.m[i][0], OBEN[p.m[i][0]] ? x + (w >> 1) : POS[i], fy, y, w, stufe, nacht);
    // Figuren
    const nf = Math.min(p.f.length, stufe === 0 ? 3 : MAX_FIG);
    const lks = lookTabelle(p);
    verteile(p.f, x, w, pad, stufe === 2 ? 20 : stufe === 1 ? 5 : 3, nf);
    for (let i = 0; i < nf; i++) {
      const e = p.f[i], lk = (lks && lks[e[0]]) || LOOK_STD;
      const blick = POS[i] < x + (w >> 1) ? 1 : -1;   // alle schauen zur Bildmitte
      if (stufe >= 1 && figurHD(i, lk, e[1], POS[i], fy, e[3], blick, stufe === 2 ? 1 : 0.5, p.i)) continue;
      if (stufe === 2) figurGross(lk, e[1], POS[i], fy, e[3]);
      else if (stufe === 1) figurKlein(lk, e[1], POS[i], fy, e[3]);
      else { R(POS[i], fy - 3, 2, 2, lk[3]); R(POS[i], fy - 4, 2, 1, lk[0]); }
    }
    // Tiere vorne
    const nt = stufe === 0 ? 0 : p.p.length;
    verteile(p.p, x, w, pad, 6, nt);
    for (let i = 0; i < nt; i++) {
      const col = p.p[i][0], tx = POS[i];
      if (stufe === 2) { R(tx - 4, fy - 4, 8, 4, col); R(tx + 2, fy - 7, 4, 4, col); P(tx + 2, fy - 8, col); P(tx + 5, fy - 8, col); P(tx + 4, fy - 6, C.ink); R(tx - 6, fy - 6, 1, 3, col); }
      else R(tx - 1, fy - 2, 3, 2, col);
    }
  }
  const FENSTER = [ID + ':motiv.fenster', ID + ':motiv.fenster.nacht'];
  const HAENGE = [ID + ':motiv.haengelampe', ID + ':motiv.haengelampe.an'];
  const LOOK_STD = ['#f6d0b1', '#8a4b2a', 0, C.blue, C.inkSoft, 0, 0];
  // Looks aus dem aktuellen Spielstand
  function lookTabelle() { const d = lese(PS.state); return d ? d.lk : null; }

  // HD-Karten je Größe (Polaroid-Flug 30×27, Bildtafel-Kachel 40×36, Großansicht 152×128), je [weiß, Gold]
  const KARTE = [[30, 27, 'flug'], [40, 36, 'kachel'], [152, 128, 'gross']].map(([w, h, n]) =>
    [w, h, 'ui.' + ID + ':polaroid.' + n, 'ui.' + ID + ':polaroid.' + n + '.gold']);
  // Karte (Bild oder Kiste mit Umriss) ohne Foto; true = Bild
  function karteZeichnen(x, y, cw, ch, auto) {
    let n = null;
    for (let i = 0; i < KARTE.length; i++) if (KARTE[i][0] === cw && KARTE[i][1] === ch) n = KARTE[i][auto ? 3 : 2];
    if (n && bild(n)) { A.spr(n, x, y); return true; }
    box(x, y, cw, ch, auto ? GOLD : PAPIER);
    const b = cw >= 100 ? 2 : 1;
    if (auto) { R(x + 1, y + 1, cw - 2, b, GOLD_H); R(x + 1, y + ch - 1 - b, cw - 2, b, GOLD_D); }
    return false;
  }
  // Polaroid: Karte (Gold bei automatischen Fotos) mit Foto
  function polaroid(p, x, y, cw, ch) {
    karteZeichnen(x, y, cw, ch, !!(p && p.a));
    const pw = cw - 4, ph = Math.min(ch - 6, Math.round(pw * 0.75));
    zeichneFoto(p, x + 2, y + 2, pw, ph);
  }

  // Sticker-Bilder sticker.<id> und sticker.<id>.grau (Pivot = Zeichenpunkt x, y), je id einmal gebildet
  const STICKER_BILD = {};
  const stickerBild = (id, grau) => (STICKER_BILD[id] || (STICKER_BILD[id] = ['sticker.' + id, 'sticker.' + id + '.grau']))[grau ? 1 : 0];
  const FREMD_GRAU = 'sticker.' + ID + ':fremd.grau';

  function sticker(id, x, y, grau) {
    const sd = STICKER[id];
    x = Math.round(x); y = Math.round(y);
    const sb = sd ? stickerBild(id, grau) : null;   // nur registrierte Sticker (Cache bleibt klein)
    if (sb && bild(sb)) { A.spr(sb, x, y); return; }
    if (sd && sd.rects) {
      const rs = sd.rects;
      for (let i = 0; i < rs.length; i += 5) R(x + rs[i] - 1, y + rs[i + 1] - 1, rs[i + 2] + 2, rs[i + 3] + 2, grau ? GRAU_RAND : PAPIER);
      for (let i = 0; i < rs.length; i += 5) R(x + rs[i], y + rs[i + 1], rs[i + 2], rs[i + 3], grau ? GRAU : rs[i + 4]);
      return;
    }
    if (sd && sd.draw && (!grau || sd.draw.length >= 3) && !PS.Packs.blocked(sd.pack)) {
      if (PS.Packs.has(sd.pack)) PS.Packs.call(sd.pack, sd.draw, x, y, !!grau);
      else { try { sd.draw(x, y, !!grau); } catch (err) { PS.Packs.fail(sd.pack, err, 'album-sticker'); } }
      return;
    }
    // grauer Umriss für fremde Sticker ohne eigene Grau-Form
    if (bild(FREMD_GRAU)) { A.spr(FREMD_GRAU, x, y); return; }
    R(x + 2, y + 1, 12, 14, GRAU_RAND); R(x + 1, y + 2, 14, 12, GRAU_RAND); R(x + 3, y + 3, 10, 10, GRAU);
  }

  // UI-Schicht: Blende, Polaroid- und Sticker-Flug
  const glatt = (f) => f * f * (3 - 2 * f);
  function overlay(S, view) {
    const a = S._album;
    if (!a) return;
    const g = A.g();
    const W = Math.round(view.viewW || 352), H = Math.round(view.H || 216);
    const zx = 10, zy = H - 34;   // Ziel unten links (Familienbuch)
    if (a.knips) {
      const u = S.time - a.knips.t;
      if (u >= 0 && u < 0.6 && !a.knips.auto) {   // Bildrand zieht sich zusammen und geht wieder auf (kein Blitz)
        const k = Math.round(Math.sin((u / 0.6) * Math.PI) * Math.min(W, H) * 0.16);
        if (k > 0) {
          g.globalAlpha = 0.55;
          R(0, 0, W, k, VIOLETT); R(0, H - k, W, k, VIOLETT); R(0, k, k, H - 2 * k, VIOLETT); R(W - k, k, k, H - 2 * k, VIOLETT);
          g.globalAlpha = 1;
          for (let e = 0; e < 4; e++) {   // Sucher-Ecken
            const ex = e & 1 ? W - k - 4 : k + 3, ey = e & 2 ? H - k - 4 : k + 3;
            R(e & 1 ? ex - 7 : ex, ey, 8, 1, PAPIER); R(ex, e & 2 ? ey - 7 : ey, 1, 8, PAPIER);
          }
        }
      }
      const f = (u - 0.25) / 1.35;
      if (f >= 0 && f < 1) {
        const e = glatt(f), sx = (W >> 1) - 15, sy = (H >> 1) - 14;
        const px = Math.round(U.lerp(sx, zx, e)), py = Math.round(U.lerp(sy, zy, e) - Math.sin(f * Math.PI) * 18);
        polaroid(fotoMitId(lese(S), a.knips.i), px, py, 30, 27);
      }
    }
    // Sticker nacheinander: springt auf, funkelt, fliegt ins Buch
    const k = Math.floor((S.time - a.stT) / 1.0);
    if (k >= 0 && k < a.stQ.length) {
      const u = S.time - a.stT - k, cx = (W >> 1) - 8, cy = 36;
      let x = cx, y = cy;
      if (u < 0.2) y = cy + Math.round((1 - U.easeOutBack(u / 0.2)) * 12);
      else if (u > 0.6) { const e = glatt(Math.min(1, (u - 0.6) / 0.4)); x = Math.round(U.lerp(cx, zx + 6, e)); y = Math.round(U.lerp(cy, zy + 6, e)); }
      if (u >= 0.15 && u <= 0.6) { const t = Math.floor(u * 8) % 2; R(cx - 4 + t, cy - 3, 1, 1, C.yellow); R(cx + 19 - t, cy + 1, 1, 1, C.yellow); R(cx + 7, cy - 5 + t, 1, 1, C.white); R(cx + 8, cy + 19 - t, 1, 1, C.white); }
      sticker(a.stQ[k], x, y, false);
    }
    // Album voll: das Buch unten links wackelt
    const v = S.time - a.voll;
    if (v >= 0 && v < 1.2) {
      const wx = zx + Math.round(Math.sin(v * 30) * 1.5 * (1.2 - v));
      if (bild(UI_BUCH)) A.spr(UI_BUCH, wx, zy);
      else {
        box(wx, zy, 16, 13, BUCH); R(wx + 1, zy + 1, 14, 1, BUCH_L); R(wx + 2, zy + 11, 13, 1, PAPIER);
        R(wx + 5, zy + 3, 6, 5, PAPIER); R(wx + 6, zy + 4, 4, 2, C.glass); R(wx + 6, zy + 6, 4, 1, C.grass);
      }
    }
  }
  const UI_BUCH = 'ui.' + ID + ':buch';
  const JAHRESZEIT = ZEITEN.map((z) => 'ui.' + ID + ':jahreszeit.' + z);

  // Großansicht (UI-Modus): Foto antippen blättert, daneben schließt
  function karte(V) {
    const W = Math.round((V && V.viewW) || 352), H = Math.round((V && V.H) || 216);
    return { x: (W >> 1) - 76, y: Math.max(2, (H >> 1) - 64), w: 152, h: 128, W, H };
  }
  function favoritenKnopf(k) { return { x: k.x + k.w + 6, y: k.y }; }
  /** Favoriten werden beim automatischen Kürzen und beim Ersetzen nie entfernt. */
  function favorit(S, id, an) {
    const d = lese(S), p = fotoMitId(d, id);
    if (!p) return false;
    if (an == null) an = !p.fav;
    if (!an) { delete p.fav; return true; }
    p.fav = 1;
    if (JSON.stringify(d).length > MAX_BYTES) { delete p.fav; return false; }
    return true;
  }
  function grossansicht(S, V) {
    const g = A.g(), a = S._album;
    if (!a || !a.zeige) return;
    const k = karte(V), d = lese(S), p = fotoMitId(d, a.zeige) || neuestes(d);
    g.globalAlpha = Math.min(1, Math.max(0, (S.time - a.zeigeT) / 0.5)) * 0.6;   // Überblendung ≥ 0,5 s
    R(0, 0, k.W, k.H, VIOLETT);
    g.globalAlpha = 1;
    karteZeichnen(k.x, k.y, k.w, k.h, !!(p && p.a));
    zeichneFoto(p, k.x + 4, k.y + 4, 144, 108);
    if (!p) return;
    const fav = favoritenKnopf(k);
    A.uiButton(fav.x, fav.y, 'star', !!p.fav);
    // Jahreszeit als Bildchen
    const bx = k.x + 6, by = k.y + k.h - 12;
    if (bild(JAHRESZEIT[p.s])) A.spr(JAHRESZEIT[p.s], bx, by);
    else if (p.s === 0) { R(bx + 2, by + 3, 1, 5, C.green); R(bx + 1, by, 3, 3, C.pink); }
    else if (p.s === 1) { R(bx, by + 1, 5, 5, C.yellow); }
    else if (p.s === 2) { R(bx, by + 1, 5, 4, C.orange); R(bx + 2, by + 5, 1, 2, C.woodDark); }
    else { R(bx + 2, by, 1, 7, C.blue); R(bx, by + 3, 5, 1, C.blue); }
  }

  function zeige(S, id) {
    const d = lese(S);
    const p = fotoMitId(d, id) || neuestes(d);
    if (!p) return false;
    const a = lauf(S);
    a.zeige = p.i;
    a.zeigeT = S.time;
    PS.Sim.sfx(S_SEITE);
    const sel = S.selectedId ? PS.Sim.findChar(S, S.selectedId) : null;
    if (sel) fuehlt(S, sel, 'gluecklich', 2);
    if (PS.UI.mode() !== MODUS) PS.UI.pushMode(MODUS);
    return true;
  }

  // Bildtafel-Reiter Fotos und Sticker
  const kachel = (p, x, y, w, h) => {
    polaroid(p, x + ((w - 40) >> 1), y + ((h - 36) >> 1), 40, 36);
    if (p && p.fav) { A.box(x + w - 13, y + 1, 10, 10, PAPIER); A.icon('star', x + w - 11, y + 3); }
  };
  function fotoReiter(S) {
    const d = daten(S), items = [];
    for (const p of alleFotos(d)) {
      const id = p.i;
      items.push({ id: ID + ':foto-' + id, draw(A2, x, y, w, h) { kachel(fotoMitId(lese(PS.state), id), x, y, w, h); }, tap(S2) { zeige(S2 || PS.state, id); } });
    }
    if (!items.length) {
      items.push({ id: ID + ':leer', draw(A2, x, y, w, h) { kachel(null, x, y, w, h); }, tap() { PS.Sim.sfx('tap'); } });
    }
    return { icon: ID + ':foto', items };
  }
  function stickerReiter(S) {
    const items = [];
    for (const id of REIHE) {
      items.push({
        id: ID + ':sticker-' + id.replace(':', '-'),
        draw(A2, x, y, w, h) {
          R(x + 1, y + 1, w - 2, h - 2, SEITE);
          sticker(id, x + ((w - 16) >> 1), y + ((h - 16) >> 1), !hat(PS.state, id));
        },
        tap(S2) {   // false: die Kachel wackelt, die Tafel bleibt offen
          if (hat(S2 || PS.state, id)) PS.Sim.sfx(S_STICKER, { volume: 0.4 });
          return false;
        },
      });
    }
    return { icon: ID + ':sticker', items };
  }
  // Seiten anderer Packs (plan/07 §2, z. B. post: „Postkarten“): { id: '<pack>:<name>', icon, items(S) → Kacheln }.
  // Sie stehen hinter Fotos und Stickern, nur solange ihr Pack an ist; items baut das Pack bei jedem Öffnen neu.
  const SEITEN = [];
  function seite(def) {
    if (!def || typeof def.id !== 'string' || !STICKER_ID.test(def.id) || typeof def.icon !== 'string' || typeof def.items !== 'function') return false;
    const e = { id: def.id, icon: def.icon, items: def.items, pack: def.id.slice(0, def.id.indexOf(':')) };
    const i = SEITEN.findIndex((s) => s.id === def.id);
    if (i >= 0) SEITEN[i] = e; else SEITEN.push(e);
    return true;
  }
  function fremdeSeiten(S) {
    const out = [];
    for (const s of SEITEN) {
      if (!PS.Packs.has(s.pack) || PS.Packs.blocked(s.pack)) continue;
      const items = PS.Packs.call(s.pack, s.items, S);
      if (Array.isArray(items) && items.length) out.push({ icon: s.icon, items, seite: s.id });
    }
    return out;
  }
  const reiter = (S) => [fotoReiter(S), stickerReiter(S)].concat(fremdeSeiten(S));
  /** welcher: 'fotos' | 'sticker' | id einer fremden Seite (z. B. 'post:postkarten') */
  function oeffne(S, welcher) {
    PS.Sim.sfx(S_SEITE);
    const tabs = reiter(S);
    let tab = welcher === 'sticker' ? 1 : 0;
    for (let i = 2; i < tabs.length; i++) if (tabs[i].seite === welcher) tab = i;
    return PS.UI.panel.open({ id: ID + ':tafel', pack: ID, tabs, tab });
  }

  // Dinge
  const rahmenFoto = (S, s) => { const d = lese(S); return d ? fotoMitId(d, s.foto) || neuestes(d) : null; };
  function anschauenEnde(S, c, o, interrupted) {
    if (interrupted) return;
    fuehlt(S, c, 'gluecklich', 2);
    PS.Sim.puff(S, locOf(o), 'heart', c.x, c.y - 26, 1, { vy: -12 });
    PS.Sim.say(c, 'happy', 1);
  }
  const mitFotos = (S) => { const d = lese(S); return d && (d.f.length || d.a.length) ? 1.2 : 0.4; };
  function weiter(S, o, schritte) {
    const d = lese(S);
    let p = rahmenFoto(S, o.state);
    for (let i = 0; i < schritte && p; i++) p = aelter(d, p.i);
    o.state.foto = p ? p.i : 0;
    o.state.wiggle = 0.6;
    PS.Sim.sfx(S_SEITE);
    const r = PS.Loc.of(o).objRect(o);
    PS.Sim.puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y + 2, 4, { spread: 5 });
  }

  // HD-Bilder der Dinge (plan/04 §2.3)
  const RAHMEN_GLANZ = T_RAHMEN + '.glanz', WAND_DY = [0, 3, 1];
  const WAND_KARTE = [T_WAND + '.karte', T_WAND + '.karte.gold'];
  const WAND_NADEL = ['rot', 'gelb', 'blau'].map((n) => T_WAND + '.nadel.' + n);
  const BUCH_ZU = T_BUCH + '.zu', BUCH_OFFEN = T_BUCH + '.offen', STATIV_AN = T_STATIV + '.an';
  const POSE_BLAETTERN = 'pose.' + P_BLAETTERN + '.over', POSE_KNIPSEN = 'pose.' + P_KNIPSEN + '.over';
  const KONFETTI_BILD = [0, 1, 2, 3, 4].map((i) => 'p.' + KONFETTI + '.' + i);

  const types = {
    [T_RAHMEN]: {
      w: 14, h: 11, wall: 30, movable: true, place: 'innen', layer: PS.LAYER.WALL,
      state: { foto: 0 }, persist: ['foto'], tags: ['bild', 'foto'],
      catalog: { group: 'deko', order: 40, price: 2 },
      // Bild mit Kinderbild; gibt es ein Foto, liegt es im Loch (10×7) und der Glasglanz darüber
      sprite: T_RAHMEN,
      overlay(x, y, w, h, s, S) {
        const p = rahmenFoto(S, s);
        if (!p) return;
        zeichneFoto(p, x + 2, y + 2, w - 4, h - 4);
        A.spr(RAHMEN_GLANZ, x, y + h);
      },
      draw(x, y, w, h, s, S) {
        box(x, y, w, h, C.wood, C.woodDark);
        R(x + 1, y + 1, w - 2, 1, C.woodLight);
        zeichneFoto(rahmenFoto(S, s), x + 2, y + 2, w - 4, h - 4);
      },
      tap(S, o) { weiter(S, o, 1); },
      use: { ads: { fun: 5 }, dur: 4, pose: P_ANSCHAUEN, slots: [7], appeal: mitFotos, end: anschauenEnde },
    },
    [T_WAND]: {
      w: 26, h: 18, wall: 28, movable: true, place: 'innen', layer: PS.LAYER.WALL,
      state: { foto: 0 }, persist: ['foto'], tags: ['bild', 'foto'],
      catalog: { group: 'deko', order: 41, price: 4 },
      // Bild: Kork mit drei Karten (Kinderbild) und Nadeln; jedes vorhandene Foto bekommt eine eigene Karte
      // (Gold bei automatischen Fotos) an derselben Stelle, das Foto ins Loch (6×5) und die Nadel darüber
      sprite: T_WAND,
      overlay(x, y, w, h, s, S) {
        const d = lese(S), erstes = rahmenFoto(S, s);
        let p = erstes;
        for (let i = 0; i < 3 && p; i++) {
          const px = x + 1 + i * 8, py = y + 2 + WAND_DY[i];
          A.spr(p.a ? WAND_KARTE[1] : WAND_KARTE[0], px, py);
          zeichneFoto(p, px + 1, py + 1, 6, 5);
          A.spr(WAND_NADEL[i], px + 3, py - 1);
          p = d ? aelter(d, p.i) : null;
          if (p === erstes) p = null;   // weniger als drei Fotos: keins doppelt, dahinter bleibt das Kinderbild
        }
      },
      draw(x, y, w, h, s, S) {
        const d = lese(S);
        box(x, y, w, h, KORK, C.woodDark);
        R(x + 1, y + h - 2, w - 2, 1, KORK_D);
        R(x + 4, y + 14, 1, 1, KORK_D); R(x + 20, y + 2, 1, 1, KORK_D); R(x + 12, y + 15, 1, 1, KORK_D);
        const erstes = rahmenFoto(S, s);
        let p = erstes;
        for (let i = 0; i < 3; i++) {
          const px = x + 1 + i * 8, py = y + 2 + (i === 1 ? 3 : i === 2 ? 1 : 0);
          box(px, py, 8, 8, p && p.a ? GOLD : PAPIER);
          zeichneFoto(p, px + 1, py + 1, 6, 5);
          R(px + 3, py - 1, 2, 2, KONF[i]);
          p = p && d ? aelter(d, p.i) : null;
          if (p === erstes) p = null;   // weniger als drei Fotos: keins doppelt, dann ein Kinderbild
        }
      },
      tap(S, o) { weiter(S, o, 3); },
      use: { ads: { fun: 6 }, dur: 5, pose: P_ANSCHAUEN, slots: [6, 20], appeal: mitFotos, end: anschauenEnde },
    },
    [T_BUCH]: {
      w: 14, h: 10, movable: true, place: 'innen',
      tags: ['buch', 'foto'], catalog: { group: 'spielen', order: 45, price: 3 },
      resetOnLoad: { open: 0 },
      // zu: Titelbild; offen (s.open > 0, Bild ragt 2 px über beide Seiten): zwei Seiten mit Kinderbildern,
      // overlay legt die zwei neuesten Fotos (5×3) darauf
      sprite(o) { return o.state.open > 0 ? BUCH_OFFEN : BUCH_ZU; },
      spriteStates: ['zu', 'offen'],
      overlay(x, y, w, h, s, S) {
        if (!(s.open > 0)) return;
        const d = lese(S), p = neuestes(d);
        if (!p) return;
        zeichneFoto(p, x, y + 5, 5, 3);
        zeichneFoto(aelter(d, p.i), x + 9, y + 5, 5, 3);
      },
      draw(x, y, w, h, s, S) {
        if (s.open > 0) {   // aufgeschlagen: zwei Seiten mit Mini-Fotos
          box(x - 2, y + 5, w + 4, 5, BUCH);
          R(x - 1, y + 4, 8, 5, PAPIER); R(x + 7, y + 4, 8, 5, PAPIER); R(x + 7, y + 4, 1, 5, C.greyLight);
          const d = lese(S), p = neuestes(d);
          zeichneFoto(p, x, y + 5, 5, 3);
          zeichneFoto(p && d ? aelter(d, p.i) : null, x + 9, y + 5, 5, 3);
          return;
        }
        box(x, y + 2, w, h - 2, BUCH);
        R(x + 1, y + 3, w - 2, 1, BUCH_L);
        R(x + 1, y + h - 2, w - 2, 1, PAPIER);
        R(x + 1, y + 2, 2, h - 3, BUCH_D);
        R(x + 5, y + 3, 6, 5, PAPIER); R(x + 6, y + 4, 4, 2, C.glass); R(x + 6, y + 6, 4, 1, C.grass);
        P(x + 9, y + 4, C.yellow);
      },
      tap(S, o) {
        o.state.open = 1.6;
        if (!oeffne(S, 'fotos')) {   // ohne Bildtafel: aufschlagen und funkeln
          const r = PS.Loc.of(o).objRect(o);
          PS.Sim.puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y, 5, { spread: 6 });
        }
      },
      use: {
        ads: { fun: 9 }, dur: 7, pose: P_BLAETTERN, slots: [7], sfx: S_SEITE, appeal: mitFotos,
        start(S, c, o) { o.state.open = 7; },
        end(S, c, o, interrupted) { o.state.open = 0; anschauenEnde(S, c, o, interrupted); },
      },
    },
    [T_STATIV]: {
      w: 12, h: 22, movable: true, place: 'beides',
      state: { ausl: 0 }, resetOnLoad: { ausl: 0 }, tags: ['kamera', 'foto'],
      catalog: { group: 'spielen', order: 46, price: 5 },
      // Lämpchen aus; Selbstauslöser läuft (s.ausl > 0): frameTag album:stativ.an, 2 Hz rot/aus (je 250 ms)
      sprite(o, S) { return o.state.ausl > 0 ? anim(STATIV_AN, S.time, STATIV_AN + '.0') : T_STATIV; },
      spriteStates: ['an'],
      draw(x, y, w, h, s, S) {
        R(x + 5, y + 9, 2, 8, C.greyDark);
        R(x + 4, y + 16, 1, 3, C.greyDark); R(x + 3, y + 19, 1, 3, C.greyDark);
        R(x + 7, y + 16, 1, 3, C.greyDark); R(x + 8, y + 19, 1, 3, C.greyDark);
        R(x + 5, y + 17, 2, 5, C.greyDark);
        box(x, y + 2, w, 8, KAMERA);
        R(x + 1, y + 3, w - 2, 1, KAMERA_L);
        R(x + 3, y, 4, 2, KAMERA);
        box(x + 4, y + 3, 5, 5, C.ink);
        R(x + 5, y + 4, 3, 3, '#7fc8f0'); P(x + 5, y + 4, C.white);
        const an = s.ausl > 0 && Math.floor(S.time * 4) % 2 === 0;   // 2 Hz, 1 px
        P(x + 10, y + 3, an ? C.red : '#8a3b3b');
      },
      tap(S, o) {
        if (o.state.ausl > 0) { o.state.wiggle = 0.6; PS.Sim.sfx('tap', { volume: 0.5 }); return; }
        o.state.ausl = S.time + 2;
        const a = lauf(S);
        if (a.timer.indexOf(o.id) < 0) a.timer.push(o.id);
        PS.Sim.sfx(S_TIMER);
      },
      use: {
        ads: { fun: 7 }, dur: 3, pose: P_KNIPSEN, slots: [2], stages: ['kind', 'teen', 'erwachsen', 'senior'],
        end(S, c, o, interrupted) {
          if (interrupted) return;
          autoFoto(S, 'schnapp', { loc: locOf(o), level: o.level, x0: o.x - 140, x1: o.x + 150, ohne: c });
          fuehlt(S, c, 'stolz', 1);
        },
      },
    },
    [T_FUND]: {
      w: 10, h: 8, movable: false, place: 'beides',
      state: { gefunden: 0 }, persist: ['gefunden'], tags: ['glitzer'],
      // Briefchen mit wanderndem Funkeln (frameTag album:stickerfund, 4 × 500 ms, 1 px Überstand oben).
      // Eingesammelt: false = bewusst nichts (hd-int), bis tickSlow es wegräumt
      sprite(o, S) { return o.state.gefunden ? false : anim(T_FUND, S.time, T_FUND + '.0'); },
      draw(x, y, w, h, s, S) {
        if (s.gefunden) return;
        box(x, y + 1, w, h - 1, BRIEF);
        R(x + 1, y + 2, 2, 1, BRIEF_D); R(x + 3, y + 3, 4, 1, BRIEF_D); R(x + 7, y + 2, 2, 1, BRIEF_D);
        P(x + 4, y + 5, C.pink); P(x + 5, y + 5, C.pink);
        const t = Math.floor(S.time * 2) % 4;   // langsames Funkeln, 1 px
        P(x + (t === 0 ? 1 : t === 1 ? 8 : t === 2 ? 5 : 2), y - (t % 2), C.white);
      },
      tap(S, o) { if (!sammeln(S, o, null)) { o.state.wiggle = 0.6; } },
      use: {
        ads: { fun: 12 }, dur: 1.5, pose: P_AUFHEBEN, slots: [5],
        appeal(S, c, o) { return o.state.gefunden ? 0 : 1.5; },
        end(S, c, o, interrupted) { if (!interrupted) sammeln(S, o, c); },
      },
    },
  };

  // Selbstauslöser: nach 2 s ein eigenes Foto um das Stativ
  function selbstausloeser(S, o) {
    o.state.wiggle = 0.6;
    if (!foto(S, { loc: locOf(o), level: o.level, x0: o.x - 140, x1: o.x + 150 })) return;
    PS.Sim.puff(S, locOf(o), 'sparkle', o.x + 6, (PS.Loc.of(o).objRect(o).y || 170) + 2, 4, { spread: 3 });
  }

  // Erster Schneemann: einmal ein Foto
  function schneemann(S, o) {
    const d = daten(S);
    if (d.sm) return;
    d.sm = 1;
    autoFoto(S, 'schneemann', o ? { loc: locOf(o), x0: o.x - 80, x1: o.x + 80 } : {});
  }

  // Große Momente anderer Packs: Foto der Szene mit Goldrahmen
  // Requisite je Moment (fertiges Haus, Krone, Robbe mit Ball, Bühne); ohne Figur kommen alle vor Ort mit aufs Bild
  const MOMENT = { 'baustelle:fertig': M.haus, 'schloss:gekroent': M.krone, 'zoo:show': M.robbe, 'buehne:vorstellung': M.buehne };
  function moment(name, e) {
    if (!e || !e.S) return null;
    const req = MOMENT[name], o = e.o;
    if (e.c) return autoFoto(e.S, 'moment', { chars: [e.c], req });
    if (!o) return autoFoto(e.S, 'moment', { req });
    const loc = locOf(o), da = [];
    for (const c of e.S.chars) if (locOf(c) === loc && !versteckt(c)) da.push(c);
    da.sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x));
    return autoFoto(e.S, 'moment', { chars: da.slice(0, 4), loc, level: o.level, x0: o.x - 80, x1: o.x + 80, req });
  }

  // Versteck: auf freiem Boden oder vor einem großen Möbelstück (das Briefchen lugt hervor), nie auf kleinen
  // Dingen, vor Portalen und Türen (Hotspots), am Eingang oder an der Treppe
  const nah = (lv, p, x) => p.level === lv && Math.abs(p.x - x - 5) <= 16;
  function versteckOk(S, L, level, x) {
    if (L.hotspotAt(x + 5, L.floorY(level) - 4, 8) || nah(level, L.entry, x)) return false;
    for (const st of L.stairs) if (nah(level, st.a, x) || nah(level, st.b, x)) return false;
    for (const o of S.objects) {
      const t = PS.R.types[o.type];
      if (o.held || o.level !== level || locOf(o) !== L.id || !t || t.wall || t.ceiling || o.x >= x + 13 || o.x + t.w <= x - 3) continue;
      if (t.h < 16 || t.portal || (t.use && t.use.travel)) return false;
    }
    return true;
  }

  // Glitzer-Briefchen verstecken (morgens, höchstens eins)
  function versteckeFund(S) {
    if (!einstellung('fund') || !naechsterFund(S)) return null;
    for (const o of S.objects) if (o.type === T_FUND && !o.state.gefunden) return null;
    if (!U.chance(0.6)) return null;
    const L = PS.Loc.get(PS.Loc.home);
    for (let i = 0; i < 16; i++) {
      const level = U.randi(0, L.levels.length - 1), wk = L.levels[level].walk;
      const x = Math.round(L.placeX(level, U.randi(wk[0] + 4, wk[1] - 14), 10));   // ganz in einem Zimmer
      if (versteckOk(S, L, level, x)) return PS.World.addObject(S, { type: T_FUND, loc: L.id, level, x });
    }
    return null;
  }

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Fotos & Sticker', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['album:motiv', 'sticker.album:*'],
    requires: ['grundhaus'],
    optional: ['wachsen', 'party', 'wetter', 'feste', 'miteinander', 'familien-editor', 'gefuehle'],

    types,
    // Belegungsplan Zuhause: Rahmen im Elternzimmer; Fotowand und Fotoalbum nur über die Kiste
    placements: [{ id: ID + ':rahmen', type: T_RAHMEN, loc: 'zuhause', level: 1, x: 76, ifFree: true }],

    poses: {
      [P_ANSCHAUEN]: { face: 'happy', arms() { return [0, 1]; } },
      [P_BLAETTERN]: {
        sitting: true, face: 'happy', arms(t) { return [0, Math.floor(t * 1.5) % 2]; },
        // Buch vor dem Bauch (Pivot = F.x, F.bodyTop); die Seite blättert im Takt der Arme (frameTag, c.anim)
        overlay(S, c, F) {
          if (!(F && isFinite(F.x) && isFinite(F.bodyTop))) return;
          const x = Math.round(F.x), y = Math.round(F.bodyTop);
          const n = anim(POSE_BLAETTERN, (c && c.anim) || 0, POSE_BLAETTERN + '.0');
          if (bild(n)) { A.spr(n, x, y); return; }
          R(x - 4, y + 1, 9, 5, BUCH); R(x - 3, y + 1, 7, 1, PAPIER); R(x, y + 1, 1, 5, BUCH_D);
        },
      },
      [P_KNIPSEN]: {
        face: 'happy', arms() { return [1, 1]; },
        // Kamera vor dem Gesicht (Pivot = F.x, F.headTop)
        overlay(S, c, F) {
          if (!(F && isFinite(F.x) && isFinite(F.headTop))) return;
          const x = Math.round(F.x), y = Math.round(F.headTop);
          if (bild(POSE_KNIPSEN)) { A.spr(POSE_KNIPSEN, x, y); return; }
          R(x - 4, y + 3, 8, 5, KAMERA); R(x - 1, y + 4, 3, 3, C.ink); P(x, y + 5, '#7fc8f0');
        },
      },
      [P_AUFHEBEN]: { face: 'happy', bob() { return 1; }, arms(t) { return [Math.floor(t * 3) % 2, 0]; } },
    },

    actions: {
      // Erinnerungsfoto, wenn zwei andere beisammen sind; im Rad: Foto vom Gegenüber
      [A_ERINNERUNG]: {
        band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 300,
        // im Miteinander-Rad: „mach ein Foto von mir“, nur am selben Ort und solange das Album Platz hat
        ring: {
          icon: ID + ':kamera', on: 'char', minHerzen: 0,
          when(S, a, b) { const d = lese(S); return locOf(a) === locOf(b) && !versteckt(b) && (!d || d.f.length < MAX_EIGENE || einstellung('voll') === 'ersetzen'); },
        },
        plan(S, c, ctx) {   // nur, wo das Kind zuschaut
          if (einstellung('knipsen') === false || stufeVon(c) < 3 || ctx.dl < 0.3 || !PS.Sim.isVisible(S, locOf(c))) return null;
          const d = lese(S);
          if (d && PS.Sim.gameNow(S) - d.snap < 600) return null;
          let n = 0;
          for (const o of S.chars) if (o !== c && locOf(o) === locOf(c) && o.level === c.level && Math.abs(o.x - c.x) < 90 && !versteckt(o)) n++;
          return n >= 2 ? { score: 14 + n * 4, target: c.id } : null;
        },
        run(S, c, plan) {
          const data = { ziel: plan && plan.fromUser ? plan.target : null };
          if (!data.ziel) daten(S).snap = Math.round(PS.Sim.gameNow(S));   // gleich sperren: eins nach dem anderen
          return PS.Sim.busy(S, c, { dur: 2.5, pose: P_KNIPSEN, action: A_ERINNERUNG, data }) !== false;
        },
        done(S, c, data, interrupted) {
          if (interrupted) return;
          const z = data && data.ziel ? PS.Sim.findChar(S, data.ziel) : null;
          if (z) { foto(S, { loc: locOf(z), level: z.level, x0: z.x - 50, x1: z.x + 50, ohne: c }); return; }   // vom Kind gewünscht
          daten(S).snap = Math.round(PS.Sim.gameNow(S));   // ganze Sekunden: Spielstand bleibt gleich
          autoFoto(S, 'schnapp', { loc: locOf(c), level: c.level, x0: c.x - 100, x1: c.x + 100, ohne: c });
        },
      },
    },

    particles: {
      // Bild p.album:konfetti.0–4 nach p.seed (oben links am Partikel, Halbpixel), sonst 2 Rechtecke
      [KONFETTI](A2, p, x, y) {
        const i = Math.floor(p.seed * 5) % 5;
        if (bild(KONFETTI_BILD[i])) { A.spr(KONFETTI_BILD[i], p.x, p.y); return; }
        R(x, y, 2, 1, KONF[i]);
        P(x + (i % 2), y + 1, KONF[(i + 2) % 5]);
      },
    },

    icons: {
      [ID + ':kamera']: { rows: ['..kkk..', 'kkkkkkk', 'kk...kk', 'k..k..k', 'kk...kk', 'kkkkkkk', '.......'], pal: { k: C.ink } },
      [ID + ':foto']: { rows: ['kkkkkkk', 'kbbbbbk', 'kbbbbbk', 'kgggggk', 'k.....k', 'k.....k', 'kkkkkkk'], pal: { k: C.ink, b: '#8fd3ff', g: '#7cc95a' } },
      [ID + ':sticker']: { rows: ['...p...', '..ppp..', 'ppppppp', '.ppppp.', '..ppp..', '.pp.pp.', '.p...p.'], pal: { p: C.pink } },
    },

    sounds: {
      // Verschluss: Klick und leises Spulen
      [S_KLICK](A, c, d, t, p, v) {
        A.N(c, d, t, { f: 2600 * p, q: 2, a: 0.002, r: 0.03, v: 0.5 * v });
        A.T(c, d, t + 0.05, { w: 'triangle', f: 900 * p, f2: 600 * p, gl: 0.04, a: 0.002, r: 0.05, v: 0.16 * v });
        return A.N(c, d, t + 0.1, { ft: 'lowpass', f: 1600 * p, a: 0.05, h: 0.12, r: 0.12, v: 0.14 * v });
      },
      // Seite umblättern
      [S_SEITE](A, c, d, t, p, v) {
        A.N(c, d, t, { f: 1200 * p, f2: 3000 * p, gl: 0.15, q: 0.8, a: 0.02, r: 0.12, v: 0.32 * v });
        return A.N(c, d, t + 0.12, { f: 2400 * p, q: 0.9, a: 0.01, r: 0.08, v: 0.18 * v });
      },
      // helles Glitzern über weichem Ton
      [S_STICKER](A, c, d, t, p, v) {
        const fs = [1047, 1319, 1568, 2093];
        let end = A.T(c, d, t, { w: 'triangle', f: 523 * p, a: 0.01, h: 0.05, r: 0.3, v: 0.12 * v });
        for (let i = 0; i < fs.length; i++) end = Math.max(end, A.T(c, d, t + 0.05 + i * 0.07, { f: fs[i] * p, a: 0.003, r: 0.24, v: 0.12 * v, vib: [12, 8] }));
        return end;
      },
      // Piepsen wird schneller (≈ 1,8 s)
      [S_TIMER](A, c, d, t, p, v) {
        const at = [0, 0.5, 1.0, 1.3, 1.5, 1.7];
        let end = t;
        for (let i = 0; i < at.length; i++) end = A.T(c, d, t + at[i], { f: 1320 * p, a: 0.004, r: 0.06, v: 0.08 * v });
        return end;
      },
    },

    render: [{ id: ID + ':blende', z: PS.Z.UI, loc: null, draw(A, S, view) { overlay(S, view); } }],

    ui: {
      buttons: [{
        id: ID + ':kamera', slot: 'oben-rechts', order: 30, icon: ID + ':kamera',
        visible() { return true; },
        active(S) { const a = S && S._album; return !!(a && a.knips && !a.knips.auto && S.time - a.knips.t < 0.6); },
        press(S, V) {
          const zoom = V.zoom === 2 ? 2 : 1, w = V.viewW / zoom, h = (V.H || PS.H) / zoom;
          const L = PS.Loc.get(V.loc);
          const level = zoom > 1 && L && L.levels.length > 1
            ? L.landing(V.camX + w / 2, (V.zoomTop || 0) + h / 2).level : undefined;
          foto(S, { loc: V.loc, x0: V.camX, x1: V.camX + w, level });
        },
      }],
      modes: {
        [MODUS]: {
          blocksWorld: true,
          enter(S) { lauf(S).zeigeT = S.time; },
          exit(S) { if (S._album) S._album.zeige = 0; },
          down(p) {
            const S = PS.state, a = S && S._album;
            if (!a) return true;
            const k = karte(PS.view);
            const fav = favoritenKnopf(k);
            if (p.sx >= fav.x - 2 && p.sx <= fav.x + 18 && p.sy >= fav.y - 2 && p.sy <= fav.y + 19) {
              if (favorit(S, a.zeige)) PS.Sim.sfx(S_STICKER, { volume: 0.4 });
              return true;
            }
            if (p.sx >= k.x && p.sx <= k.x + k.w && p.sy >= k.y && p.sy <= k.y + k.h) {
              const nx = aelter(lese(S), a.zeige);
              if (nx) { a.zeige = nx.i; PS.Sim.sfx(S_SEITE); }
            } else PS.UI.popMode();
            return true;
          },
          move() {}, up() {},
          draw(g, S, V) { grossansicht(S, V); },
        },
      },
      parentMenu: [{
        id: ID + ':aelteste', label: 'Bis zu 20 älteste eigene Fotos (ohne Favoriten) entfernen', order: 60, danger: true,
        confirm: 'Wirklich? Noch einmal tippen',
        run(S) {
          const d = daten(S);
          let n = 0;
          for (let i = 0; i < d.f.length && n < 20;) {
            if (d.f[i].fav) i++;
            else { d.f.splice(i, 1); n++; }
          }
          looksAufraeumen(d);
          return n ? n + ' Fotos entfernt.' : 'Keine eigenen Fotos ohne Favoriten vorhanden.';
        },
      }],
      settings: {
        auto: { label: 'Automatische Fotos bei großen Momenten', type: 'toggle', default: true },
        knipsen: { label: 'Erwachsene machen selbst Erinnerungsfotos', type: 'toggle', default: true },
        fund: { label: 'Glitzer-Sticker verstecken sich im Haus', type: 'toggle', default: true },
        voll: { label: 'Wenn das Album voll ist (60 eigene Fotos)', type: 'choice',
          choices: [['wackeln', 'kein Foto löschen'], ['ersetzen', 'ältestes nicht markiertes eigenes Foto ersetzen']], default: 'wackeln' },
      },
    },

    on: {
      dayStart(e) { versteckeFund(e.S); },
      charStageChanged(e) { if (e.c && e.from !== e.to) autoFoto(e.S, 'stufe', { chars: [e.c] }); },
      charSpawned(e) { if (e.c && e.reason === 'editor') autoFoto(e.S, 'einzug', { chars: [e.c] }); },
      homeChanged(e) { if (e.c && e.from == null && e.to) autoFoto(e.S, 'einzug', { chars: [e.c] }); },
      relChanged(e) {
        if (Math.floor((e.f || 0) / 20) < 5 || Math.floor((e.prev || 0) / 20) >= 5) return;
        const S = e.S, a = typeof e.a === 'string' ? PS.Sim.findChar(S, e.a) : e.a, b = typeof e.b === 'string' ? PS.Sim.findChar(S, e.b) : e.b;
        if (a && b) autoFoto(S, 'freunde', { chars: [a, b] });
      },
      locationEnter(e) {
        const ent = e.e, to = e.to;
        if (!ent || !ent.stage || typeof to !== 'string' || zuhauseGruppe(to)) return;   // nur Figuren, keine Tiere
        const d = daten(e.S);
        if (d.orte[to] || Object.keys(d.orte).length >= 32) return;
        d.orte[to] = 1;
        autoFoto(e.S, 'ausflug', { chars: [ent], loc: to });
      },
      'wachsen:geburt'(e) { const c = e.c || e.baby; autoFoto(e.S, 'geburt', { chars: c ? [c] : [], loc: e.loc }); },
      'party:geburtstag'(e) { autoFoto(e.S, 'geburtstag', { chars: e.c ? [e.c] : [], loc: e.loc }); },
      'wetter:schneemann'(e) { schneemann(e.S, e.o); },
      'ausflug:schneemann'(e) { schneemann(e.S, e.o); },
      'feste:fest'(e) { autoFoto(e.S, 'fest', { loc: e.loc }); },
      'schloss:gekroent'(e) { moment('schloss:gekroent', e); },
      'baustelle:fertig'(e) { moment('baustelle:fertig', e); },
      'zoo:show'(e) { moment('zoo:show', e); },
      'buehne:vorstellung'(e) { if (e.art === 'ende') moment('buehne:vorstellung', e); },
    },

    // Selbstauslöser in echter Zeit
    tick(S) {
      const a = S._album;
      if (!a || !a.timer.length) return;
      for (let i = a.timer.length - 1; i >= 0; i--) {
        const o = PS.Sim.findObj(S, a.timer[i]);
        if (!o || !(o.state.ausl > 0)) { a.timer.splice(i, 1); continue; }
        if (S.time >= o.state.ausl) { a.timer.splice(i, 1); o.state.ausl = 0; selbstausloeser(S, o); }
      }
    },
    // Gefundene Briefchen aufräumen
    tickSlow(S) {
      for (let i = S.objects.length - 1; i >= 0; i--) {
        const o = S.objects[i];
        if (o.type === T_FUND && o.state.gefunden) PS.World.removeObject(S, o.id);
      }
    },
    loaded(S) { S._album = null; daten(S); },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      registriere, gefunden, hat, foto, autoFoto, favorit, zeichneFoto, reiter, familienbuchReiter: reiter, fotoReiter,
      stickerReiter, oeffne, zeige, seite,
      seiten: () => SEITEN.map((s) => s.id),
      fotos(S) { const d = lese(S); return d ? JSON.parse(JSON.stringify(alleFotos(d))) : []; },
      sticker: () => REIHE.slice(),
      zeichneSticker: sticker,
      _intern: { FUND, polaroid },
    },
  });
})(globalThis.PS = globalThis.PS || {});
