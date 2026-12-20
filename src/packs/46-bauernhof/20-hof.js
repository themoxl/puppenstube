// Pack bauernhof, Teil 3: Hof-Dinge, Hand-Dinge und Hof-Arbeit.
//   huehnerstall 24×18  Hühner legen Eier (bis 6, sichtbar im Nest); Antippen: Tür auf, Henne guckt, gackert;
//                       Benutzen: Eier holen → Eierkorb in die Hand (ohne Hand-Dinge: direkt in den Hofladen)
//   hofladen     24×22  Glocke; Benutzen: verkaufen (PS.Wallet.earn, mit Geld aus nur Funkeln);
//                       Figur mit Eiern/Milch/Wolle daraufziehen: liefert in den Vorrat (receive)
//   matschpfuetze 30×8  blubbert; hineinspringen (Spaß), danach Matschflecken an den Beinen, bis gebadet
//   heuhaufen    28×12  auf dem Heuboden; ins Heu springen. heuballen 16×10: draufsitzen und ausruhen
//   traktor      32×22  tuckert; Große fahren langsam hin und her (Kind-Figuren nie am Steuer, 03 §6.1)
//   futtertrog   20×10  Große füllen Heu nach (morgens), Tiere freuen sich
//   moehrenkiste 14×10  Möhre springt heraus; Benutzen: Möhre in die Hand (fürs Pony oder zum Knabbern)
//   laterne      10×26  an/aus; geht abends von selbst an, morgens aus; leuchtet nachts (30-ort.js)
//   eierkorb, milchkanne, wollknaeuel: Dinge (Tag 'ding') zum Weitergeben, Hand-Dinge eier/milch/moehre/wolle
//   Zutaten für kochen (KW10): Hand-Dinge eier/milch/moehre mit Feld zutat, eierkorb/milchkanne mit Tag zutat:<z>
// Aktionen: eier_holen, abliefern, verkaufen, fuettern (nur am Ort des Objekts, 02 §4.7).
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'bauernhof';
  const T = (n) => ID + ':' + n;
  const STALL = T('huehnerstall'), LADEN = T('hofladen'), PFUETZE = T('matschpfuetze'), HEUHAUFEN = T('heuhaufen');
  const HEUBALLEN = T('heuballen'), TRAKTOR = T('traktor'), TROG = T('futtertrog'), KISTE = T('moehrenkiste');
  const LATERNE = T('laterne'), EIERKORB = T('eierkorb'), KANNE = T('milchkanne'), KNAEUEL = T('wollknaeuel');
  const HUHN = T('huhn'), KUEKEN = T('kueken');
  const EIER = T('eier'), MILCH = T('milch'), MOEHRE = T('moehre'), WOLLE_I = T('wolle');
  const P_HUEPFEN = T('huepfen'), P_HEU = T('heu_springen'), P_FAHREN = T('fahren'), P_ARBEIT = T('arbeiten'), P_LADEN = T('verkaufen');
  const S_CLUCK = T('farm_cluck'), S_BELL = T('farm_bell'), S_MUD = T('farm_mud'), S_HAY = T('farm_hay');
  const S_TRACTOR = T('farm_tractor'), S_EGG = T('farm_egg');
  const GEHEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['teen', 'erwachsen', 'senior'];
  const ARTEN = ['eier', 'milch', 'wolle'];
  const ART_VON = { [EIER]: 'eier', [MILCH]: 'milch', [WOLLE_I]: 'wolle' };
  const WERT = { eier: 2, milch: 2, wolle: 3 };

  // Farben
  const sh = (c) => U.mix(c, C.ink, 0.3), li = (c) => U.mix(c, C.white, 0.35);
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const HEU = U.mix(C.yellow, C.woodLight, 0.4), HEU_D = sh(HEU), HEU_L = li(HEU);
  const MATSCH = U.mix(C.soil, C.ink, 0.1), MATSCH_L = U.mix(C.soil, C.white, 0.2), MATSCH_D = sh(C.soil);
  const STALLDACH = C.red, STALLDACH_D = sh(C.red), NEST = U.mix(HEU, C.wood, 0.4);
  const TRAKTOR_R = C.red, TRAKTOR_D = sh(C.red), TRAKTOR_L = li(C.red);
  const EI = '#fff6e8', EI_D = '#e8d9c0', MILCHFLASCHE = C.white, DECKEL = C.blue;
  const WOLLE = '#f4efe6', WOLLE_D = U.mix(WOLLE, C.ink, 0.18);
  const LAMPE_AN = '#fff3b0', HELL = '#ffffff';

  // ---------------------------------------------------------------------------
  // Helfer
  const ortVon = (e) => e.loc || PS.Loc.home;
  const stufe = (c) => PS.Life.stage(c);
  const sichtbar = (S, o) => PS.Sim.isVisible(S, ortVon(o));
  function puff(S, o, kind, x, y, n, opts) { if (sichtbar(S, o)) PS.Sim.puff(S, ortVon(o), kind, x, y, n, opts); }
  function ton(S, o, name, opts) { if (sichtbar(S, o)) PS.Sim.sfx(name, opts); }
  function rect(o) { return PS.Loc.of(o).objRect(o); }
  const daten = (S) => S.ext[ID];
  const hof = () => PS.Packs.def(ID).api;
  const tune = () => PS.Packs.def(ID).tune;
  function minBed(n) { const d = PS.R.needs && PS.R.needs[n]; return d && typeof d.min === 'number' ? d.min : 5; }
  function freude(S, c, art, staerke) { if (c) PS.Feelings.cause(S, c, art || 'gluecklich', { staerke: staerke || 1, quelle: ID }); }
  // Nächstes Objekt eines Typs im Ort der Figur (nicht getragen), optional mit Bedingung
  function finde(S, c, type, pred) {
    let best = null, bd = 1e9;
    const loc = ortVon(c);
    for (const o of S.objects) {
      if (o.type !== type || o.held || ortVon(o) !== loc) continue;
      if (pred && !pred(o)) continue;
      const d = Math.abs(o.x - c.x) + (o.level !== c.level ? 80 : 0);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const findObj = (S, id) => PS.Sim.findObj(S, id);

  // ---------------------------------------------------------------------------
  // Eier holen, abliefern, verkaufen (auch über die API)
  function sammeln(S, c, o) {
    const s = o.state, n = s.eier | 0;
    const r = rect(o);
    if (n <= 0) {   // freundlicher Ausweg: eine Henne gackert, eine Feder fliegt
      s.open = 1.2;
      ton(S, o, S_CLUCK, { pitch: 1.1 });
      puff(S, o, T('feder'), r.x + 6, r.y + 8, 2, { vy: -20, g: 40, life: 1.4 });
      return 0;
    }
    s.eier = 0;
    s.open = 1.4;
    const gegeben = !!c && PS.Sim.give(S, c, EIER, { data: { n }, from: o });
    if (!gegeben) hof().liefern(S, 'eier', n);
    puff(S, o, 'sparkle', r.x + 17, r.y + 10, 6, { spread: 5 });
    ton(S, o, S_EGG);
    freude(S, c, 'gluecklich', 2);
    PS.emit(T('eier'), { S, c: c || null, n });
    return n;
  }

  // Hand-Ding (Eier, Milch, Wolle) in den Hofladen legen
  function abliefern(S, c, o) {
    const art = ART_VON[c.item];
    if (!art) return false;
    const it = PS.Sim.take(S, c);
    if (!it) return false;
    const n = it.data && it.data.n > 0 ? Math.floor(it.data.n) : 1;
    hof().liefern(S, art, n);
    o.state.wiggle = 1;
    const r = rect(o);
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 10, 6, { spread: 8 });
    ton(S, o, S_BELL);
    freude(S, c, 'stolz', 1);
    return true;
  }

  function verkaufen(S, c, o) {
    const d = daten(S), l = d.laden;
    let art = null;
    for (const a of ARTEN) if (l[a] > 0 && (!art || l[a] > l[art])) art = a;
    const r = rect(o);
    o.state.wiggle = 1;
    ton(S, o, S_BELL);
    if (!art) { puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 4, 3, { spread: 6 }); return 0; }
    const n = Math.min(l[art], 2);
    l[art] -= n;
    d.verkauft = Math.min(1e6, d.verkauft + n);
    // Münzen nur mit Geld-Pack und „Geld sanft“; sonst Funkeln (03 §6.1)
    PS.Wallet.earn(S, n * WERT[art], { at: o, why: T('hofladen') });
    puff(S, o, 'sparkle', r.x + r.w / 2, r.y + 2, 8, { spread: 10, color: C.yellow });
    freude(S, c, 'stolz', 2);
    PS.emit(T('verkauft'), { S, c: c || null, art, n });
    return n;
  }

  function matschig(S, c) {
    if (!c.ext) c.ext = {};
    const e = c.ext.bauernhof || (c.ext.bauernhof = {});
    e.matsch = 240;   // Spielsekunden; Baden macht früher sauber
    c.needs.hygiene = Math.max(minBed('hygiene'), c.needs.hygiene - 15);
  }

  // ---------------------------------------------------------------------------
  // Zeichnen
  function drawStall(x, y, w, h, s, S) {
    const n = Math.min(6, s.eier | 0);
    R(x + 3, y + 15, 2, 3, HOLZ_D); R(x + 19, y + 15, 2, 3, HOLZ_D);           // Stelzen
    box(x + 1, y + 5, 22, 11, HOLZ);
    for (let i = x + 5; i < x + 22; i += 4) R(i, y + 6, 1, 9, HOLZ_D);         // Bretter
    R(x + 2, y + 6, 20, 1, HOLZ_L);
    R(x, y + 2, 24, 4, C.ink); R(x + 1, y + 3, 22, 2, STALLDACH); R(x + 1, y + 4, 22, 1, STALLDACH_D);
    R(x + 3, y, 18, 2, C.ink); R(x + 4, y + 1, 16, 1, STALLDACH);
    // Tür (offen: Henne guckt heraus)
    R(x + 3, y + 8, 6, 7, C.inkSoft);
    if (s.open > 0) { R(x + 4, y + 9, 4, 4, C.white); P(x + 6, y + 8, C.red); P(x + 8, y + 10, C.orange); P(x + 6, y + 10, C.ink); }
    else R(x + 4, y + 9, 4, 6, HOLZ_D);
    R(x + 1, y + 15, 9, 1, HOLZ_L);                                            // Rampe
    // Nest mit Eiern
    R(x + 12, y + 8, 10, 7, NEST);
    for (let i = 0; i < n; i++) {
      const ex = x + 13 + (i % 3) * 3, ey = y + 9 + Math.floor(i / 3) * 3;
      R(ex, ey, 2, 2, EI); P(ex + 1, ey + 1, EI_D);
    }
  }

  function drawLaden(x, y, w, h, s, S) {
    const d = S.ext && S.ext.bauernhof, l = d && d.laden;
    R(x + 2, y + 6, 1, 7, HOLZ_D); R(x + 21, y + 6, 1, 7, HOLZ_D);           // Pfosten
    // Markise aus 2-px-Streifen
    R(x, y + 1, 24, 6, C.ink);
    for (let i = 0; i < 11; i++) R(x + 1 + i * 2, y + 2, 2, 4, i % 2 ? C.white : C.red);
    for (let i = 0; i < 6; i++) R(x + 1 + i * 4, y + 6, 2, 1, i % 2 ? C.white : C.red);
    // Glocke (schwingt beim Antippen)
    const sw = s.wiggle > 0 ? Math.floor(S.time * 8) % 2 : 0;
    R(x + 19 + sw, y + 7, 2, 2, C.yellow); P(x + 19 + sw, y + 9, C.orange);
    // Tresen
    box(x + 1, y + 12, 22, 10, HOLZ);
    R(x + 2, y + 13, 20, 1, HOLZ_L);
    R(x + 3, y + 16, 18, 1, HOLZ_D); R(x + 3, y + 19, 18, 1, HOLZ_D);
    // Ware
    if (l && l.eier > 0) { R(x + 3, y + 9, 7, 3, HOLZ_D); P(x + 4, y + 8, EI); P(x + 6, y + 8, EI); if (l.eier > 2) P(x + 8, y + 8, EI); }
    if (l && l.milch > 0) { R(x + 12, y + 7, 2, 5, MILCHFLASCHE); P(x + 12, y + 6, DECKEL); if (l.milch > 1) { R(x + 15, y + 7, 2, 5, MILCHFLASCHE); P(x + 15, y + 6, DECKEL); } }
    if (l && l.wolle > 0) { R(x + 18, y + 9, 3, 3, WOLLE); P(x + 19, y + 10, WOLLE_D); }
  }

  function drawPfuetze(x, y, w, h, s, S) {
    R(x + 4, y + 3, 22, 5, MATSCH_D);
    R(x + 1, y + 4, 28, 3, MATSCH_D);
    R(x + 5, y + 4, 20, 3, MATSCH);
    R(x + 2, y + 5, 26, 1, MATSCH);
    R(x + 7, y + 4, 5, 1, MATSCH_L); P(x + 18, y + 5, MATSCH_L);
    if (s.wiggle > 0) {
      const k = Math.floor(S.time * 4) % 2;
      R(x + 9 + k * 6, y + 2, 2, 2, MATSCH_L); P(x + 20 - k * 4, y + 3, MATSCH_L);
    }
  }

  function drawHeuhaufen(x, y, w, h, s) {
    R(x + 5, y + 1, 18, 3, C.ink); R(x + 2, y + 3, 24, 4, C.ink); R(x, y + 6, 28, 6, C.ink);
    R(x + 6, y + 2, 16, 3, HEU); R(x + 3, y + 4, 22, 4, HEU); R(x + 1, y + 7, 26, 4, HEU);
    R(x + 7, y + 2, 6, 1, HEU_L); R(x + 4, y + 4, 4, 1, HEU_L);
    R(x + 9, y + 6, 1, 3, HEU_D); R(x + 15, y + 5, 1, 4, HEU_D); R(x + 21, y + 7, 1, 3, HEU_D); R(x + 5, y + 8, 1, 2, HEU_D);
    R(x + 1, y + 10, 26, 1, HEU_D);
    if (s.wiggle > 0) { P(x + 10, y, HEU); P(x + 18, y - 1, HEU); }
  }

  function drawHeuballen(x, y, w, h, s) {
    box(x, y + 1, w, h - 1, HEU);
    R(x + 1, y + 2, w - 2, 1, HEU_L);
    R(x + 3, y + 3, 1, 5, HEU_D); R(x + 7, y + 3, 1, 5, HEU_D); R(x + 11, y + 3, 1, 5, HEU_D);
    R(x + 1, y + h - 2, w - 2, 1, HEU_D);
    R(x + 5, y + 1, 1, h - 1, C.red);                                         // Schnur
    if (s.wiggle > 0) { P(x + 4, y, HEU); P(x + 12, y - 1, HEU); }
  }

  function rad(x, y, n, frame) {   // rundes Rad aus Rechtecken; n = 12 oder 8
    const q = n === 12 ? 3 : 2;
    R(x + q, y, n - 2 * q, n, C.ink); R(x, y + q, n, n - 2 * q, C.ink); R(x + 1, y + 1, n - 2, n - 2, C.ink);
    R(x + q, y + 1, n - 2 * q, n - 2, C.greyDark); R(x + 1, y + q, n - 2, n - 2 * q, C.greyDark);
    const m = (n >> 1) - 2;
    R(x + m, y + m, 4, 4, C.grey);
    P(x + m + (frame ? 3 : 0), y + m, HELL);
    P(x + 2, y + 2, C.grey);
  }

  // Spiegeln ohne Closure: Ursprung und Richtung je Bild setzen
  let tx0 = 0, tw0 = 0, td = 1;
  function X(dx, ww) { return td > 0 ? tx0 + dx : tx0 + tw0 - dx - ww; }

  function drawTraktor(x, y, w, h, s, S, o, night) {
    tx0 = x; tw0 = w; td = s.dir < 0 ? -1 : 1;
    const run = s.fahr || s.tuck > 0;
    const bob = run ? -(Math.floor(S.time * 6) % 2) : 0;
    const frame = s.fahr ? Math.floor(S.time * 8) % 2 : 0;
    const yb = y + bob;
    // Kabine
    R(X(4, 14), yb, 14, 2, C.ink); R(X(5, 12), yb + 1, 12, 1, TRAKTOR_D);
    R(X(5, 1), yb + 2, 1, 8, C.inkSoft); R(X(16, 1), yb + 2, 1, 8, C.inkSoft);
    R(X(6, 10), yb + 3, 10, 5, night ? C.glassNight : C.glass);
    // Motorhaube und Körper
    box(X(4, 26), yb + 9, 26, 7, TRAKTOR_R);
    R(X(5, 24), yb + 10, 24, 1, TRAKTOR_L);
    R(X(18, 11), yb + 13, 11, 1, TRAKTOR_D);
    R(X(26, 2), yb + 11, 2, 2, C.lightWarm);                                   // Scheinwerfer
    R(X(22, 1), yb + 3, 1, 6, C.greyDark); R(X(21, 3), yb + 2, 3, 1, C.greyDark);   // Auspuff
    // Räder
    rad(X(2, 12), y + 10, 12, frame);
    rad(X(22, 8), y + 14, 8, frame);
  }

  function drawTrog(x, y, w, h, s) {
    R(x + 2, y + 8, 2, 2, HOLZ_D); R(x + 16, y + 8, 2, 2, HOLZ_D);
    box(x, y + 3, w, 6, HOLZ);
    R(x + 1, y + 4, w - 2, 1, HOLZ_L);
    if (s.voll > 0.05) {
      R(x + 2, y + 2, 16, 2, HEU); P(x + 4, y + 1, HEU); P(x + 9, y + 1, HEU_D); P(x + 14, y + 1, HEU);
      if (s.voll > 0.5) { R(x + 3, y + 1, 4, 1, HEU_L); R(x + 11, y + 1, 4, 1, HEU); }
    }
  }

  function drawKiste(x, y, w, h, s) {
    const pop = s.wiggle > 0 ? 1 : 0;
    R(x + 3, y + 1 - pop, 1, 3, C.orange); P(x + 3, y - pop, C.green);
    R(x + 6, y, 1, 4, C.orange); P(x + 6, y - 1, C.green); P(x + 7, y - 2, C.green);
    R(x + 10, y + 1 - pop, 1, 3, C.orange); P(x + 10, y - pop, C.green);
    box(x, y + 3, w, h - 3, HOLZ);
    R(x + 1, y + 4, w - 2, 1, HOLZ_L);
    R(x + 1, y + 6, w - 2, 1, HOLZ_D);
  }

  function drawLaterne(x, y, w, h, s, S, o, night) {
    R(x + 4, y + 9, 2, 17, C.greyDark); R(x + 3, y + 25, 4, 1, C.ink);
    R(x + 4, y, 2, 1, C.ink);
    box(x + 2, y + 1, 6, 8, C.greyDark);
    R(x + 3, y + 2, 4, 6, s.on ? LAMPE_AN : (night ? C.glassNight : C.glass));
    if (s.on) P(x + 4, y + 3, HELL);
  }

  function drawEierkorb(x, y, w, h, s) {
    R(x + 2, y, 8, 1, HOLZ_D); R(x + 2, y + 1, 1, 3, HOLZ_D); R(x + 9, y + 1, 1, 3, HOLZ_D);   // Henkel
    R(x + 2, y + 3, 2, 2, EI); R(x + 5, y + 2, 2, 3, EI); R(x + 8, y + 3, 2, 2, EI);
    box(x, y + 4, w, h - 4, HOLZ);
    R(x + 2, y + 6, w - 4, 1, HOLZ_D); R(x + 1, y + 5, w - 2, 1, HOLZ_L);
  }
  function drawKanne(x, y, w, h, s) {
    R(x + 3, y, 4, 2, C.greyDark);
    box(x + 2, y + 2, 6, 3, C.grey);
    box(x, y + 4, w, h - 4, C.grey);
    R(x + 1, y + 5, 2, h - 7, C.greyLight); R(x + w - 2, y + 5, 1, h - 7, C.greyDark);
    R(x + 2, y + 8, w - 4, 1, C.blue);
  }
  function drawKnaeuel(x, y, w, h, s) {
    R(x + 2, y + 1, 6, 8, C.ink); R(x + 1, y + 2, 8, 6, C.ink);
    R(x + 2, y + 2, 6, 6, WOLLE); R(x + 3, y + 3, 4, 1, HELL);
    R(x + 3, y + 5, 4, 1, WOLLE_D); P(x + 6, y + 4, WOLLE_D);
    R(x + 8, y + 8, 2, 1, WOLLE_D);
  }

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §5.4; Frames in art/bauernhof.json, Herkunft im Kopf von art-src/bauernhof.mjs). sprite
  // liefert den Frame aus dem Zustand; die alten draw-Funktionen bleiben bis H3 als Rückfall (Bild fehlt).
  const anim = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag);
  const STALL_B = ['zu', 'offen'].map((z) => [0, 1, 2, 3, 4, 5, 6].map((n) => STALL + '.' + z + '.eier' + n));
  const LADEN_BIMMELT = LADEN + '.bimmelt';
  const WARE = { eier1: LADEN + '.ware.eier1', eier2: LADEN + '.ware.eier2', milch1: LADEN + '.ware.milch1',
    milch2: LADEN + '.ware.milch2', wolle: LADEN + '.ware.wolle' };
  const TRAKTOR_B = { steht: TRAKTOR + '.steht', tuckert: TRAKTOR + '.tuckert', faehrt: TRAKTOR + '.faehrt',
    stehtN: TRAKTOR + '.steht.nacht', tuckertN: TRAKTOR + '.tuckert.nacht', faehrtN: TRAKTOR + '.faehrt.nacht' };
  const TROG_B = [TROG + '.leer', TROG + '.halb', TROG + '.voll'];
  const LATERNE_B = { aus: LATERNE + '.aus', an: LATERNE + '.an', nacht: LATERNE + '.aus.nacht' };
  // Wackeln (Antippen) als eigenes Bild: <typ>.wackelt bzw. <typ>.<z>
  const wackel = (base, z) => { const w = base + '.' + (z || 'wackelt'); return (o) => (o.state.wiggle > 0 ? w : base); };
  const PFUETZE_BLUBB = PFUETZE + '.blubb';

  function stallBild(o) {
    const s = o.state;
    return STALL_B[s.open > 0 ? 1 : 0][U.clamp(s.eier | 0, 0, 6)];
  }
  function ladenBild(o, S) { return o.state.wiggle > 0 ? anim(LADEN_BIMMELT, S.time) : LADEN; }
  // Ware auf dem Tresen (S.ext.bauernhof.laden), je Sorte ein Zusatz-Bild in Typgröße
  function ladenWare(x, y, w, h, s, S) {
    const d = S.ext && S.ext.bauernhof, l = d && d.laden;
    if (!l) return;
    const yb = y + h;
    if (l.eier > 0) A.spr(l.eier > 2 ? WARE.eier2 : WARE.eier1, x, yb);
    if (l.milch > 0) A.spr(l.milch > 1 ? WARE.milch2 : WARE.milch1, x, yb);
    if (l.wolle > 0) A.spr(WARE.wolle, x, yb);
  }
  function pfuetzeBild(o, S) { return o.state.wiggle > 0 ? anim(PFUETZE_BLUBB, S.time) : PFUETZE; }
  // Traktor: fährt (wippt, Räder drehen) · tuckert (wippt) · steht; nachts mit Nachtglas
  function traktorBild(o, S, night) {
    const s = o.state, B = TRAKTOR_B;
    if (s.fahr) return anim(night ? B.faehrtN : B.faehrt, S.time);
    if (s.tuck > 0) return anim(night ? B.tuckertN : B.tuckert, S.time);
    return night ? B.stehtN : B.steht;
  }
  function trogBild(o) { const v = o.state.voll; return TROG_B[v > 0.5 ? 2 : v > 0.05 ? 1 : 0]; }
  function laterneBild(o, S, night) { return o.state.on ? LATERNE_B.an : night ? LATERNE_B.nacht : LATERNE_B.aus; }
  // Der Traktor schaut im Bild nach rechts. Nach links (dir < 0) spiegelt der Kern das Bild im eigenen Rechteck
  // (spriteOpts, hd-int); ohne Bild zeichnet draw die alte Zeichnung.
  const LINKS = { flip: true };
  const traktorLage = (o) => (o.state.dir < 0 ? LINKS : null);

  // ---------------------------------------------------------------------------
  // Typen
  const typ = (w, h, extra) => Object.assign({ w, h, movable: true, place: 'aussen', tags: ['bauernhof'] }, extra);
  const types = {
    [STALL]: typ(24, 18, {
      layer: PS.LAYER.FURN, skill: 'gaertnern', state: { eier: 2 }, persist: ['eier'],
      catalog: { group: 'draussen', order: 61, price: 8 },
      sprite: stallBild, draw: drawStall,
      tap(S, o, r) {
        o.state.open = 1.5;
        ton(S, o, S_CLUCK, { pitch: U.rand(0.95, 1.1) });
        puff(S, o, T('feder'), r.x + 6, r.y + 8, 3, { spread: 3, vy: -24, g: 40, life: 1.6, floor: r.y + r.h });
        if ((o.state.eier | 0) > 0) puff(S, o, 'sparkle', r.x + 17, r.y + 10, 3, { spread: 4 });
      },
      use: { need: null, dur: 3, pose: P_ARBEIT, slots: [12], stages: GEHEN, sfx: S_CLUCK,
        end(S, c, o, interrupted) { if (!interrupted) sammeln(S, c, o); } },
    }),
    [LADEN]: typ(24, 22, {
      layer: PS.LAYER.FURN, movable: false,
      sprite: ladenBild, overlay: ladenWare, draw: drawLaden,
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        ton(S, o, S_BELL);
        puff(S, o, 'sparkle', r.x + 20, r.y + 8, 3, { spread: 3 });
      },
      use: { need: null, dur: 5, pose: P_LADEN, slots: [12], stages: GEHEN, prefer: ['erwachsen', 'senior'], sfx: S_BELL,
        end(S, c, o, interrupted) { if (!interrupted) verkaufen(S, c, o); } },
      receive(S, o, c) { return abliefern(S, c, o); },
    }),
    [PFUETZE]: typ(30, 8, {
      layer: PS.LAYER.BACK, movable: false, tags: ['bauernhof', 'matsch'],
      sprite: pfuetzeBild, draw: drawPfuetze,
      tap(S, o, r) {
        o.state.wiggle = 1.2;
        ton(S, o, S_MUD, { pitch: U.rand(0.9, 1.1) });
        puff(S, o, T('matsch'), r.x + r.w / 2, r.y + 3, 5, { spread: 8, vy: -34, g: 160, life: 0.9, floor: r.y + r.h });
      },
      use: { need: 'fun', rate: 15, dur: 6, pose: P_HUEPFEN, slots: [9, 21], stages: GEHEN, prefer: ['kleinkind', 'kind'], sfx: S_MUD,
        appeal(S, c) {
          const kl = stufe(c) === 'kind' || stufe(c) === 'kleinkind' ? 1.4 : 0.6;
          return kl * (PS.Env.weather(S) === 'regen' ? 1.5 : 1);
        },
        start(S, c, o) { o.state.wiggle = 1.5; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          matschig(S, c);
          PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID });
        } },
    }),
    [HEUHAUFEN]: typ(28, 12, {
      layer: PS.LAYER.FURN, movable: false, tags: ['bauernhof', 'heu'],
      sprite: wackel(HEUHAUFEN), draw: drawHeuhaufen,
      tap(S, o, r) {
        o.state.wiggle = 1;
        ton(S, o, S_HAY, { pitch: U.rand(0.9, 1.1) });
        puff(S, o, T('heu'), r.x + r.w / 2, r.y + 2, 8, { spread: 10, vy: -30, g: 60, life: 1.6, floor: r.y + r.h });
      },
      use: { need: 'fun', rate: 14, dur: 6, pose: P_HEU, slots: [8, 20], sitY: 3, stages: GEHEN, sfx: S_HAY,
        end(S, c, o, interrupted) { if (!interrupted) PS.Feelings.cause(S, c, 'verspielt', { staerke: 2, quelle: ID }); } },
    }),
    [HEUBALLEN]: typ(16, 10, {
      layer: PS.LAYER.FURN, tags: ['bauernhof', 'heu'],
      catalog: { group: 'draussen', order: 62, price: 2 },
      sprite: wackel(HEUBALLEN), draw: drawHeuballen,
      tap(S, o, r) {
        o.state.wiggle = 1;
        ton(S, o, S_HAY, { pitch: 1.15, volume: 0.7 });
        puff(S, o, T('heu'), r.x + r.w / 2, r.y + 1, 4, { spread: 5, vy: -24, g: 60, life: 1.2, floor: r.y + r.h });
      },
      use: { need: 'energy', rate: 5, dur: 6, pose: 'sit', slots: [8], sitY: 9, stages: GEHEN },
    }),
    [TRAKTOR]: typ(32, 22, {
      layer: PS.LAYER.FURN, movable: false, tags: ['bauernhof', 'fahrzeug'],
      state: { dir: 1, fahr: 0, tuck: 0, rx: 0, rt: 0, fxT: 0 }, persist: ['dir'], resetOnLoad: { fahr: 0, tuck: 0, on: false },
      sprite: traktorBild, spriteOpts: traktorLage, draw: drawTraktor,
      tap(S, o, r) {
        o.state.tuck = 1.6;
        o.state.wiggle = 0.4;
        ton(S, o, S_TRACTOR);
        puff(S, o, 'steam', r.x + (o.state.dir < 0 ? 9 : 22), r.y + 1, 2, { vy: -16, life: 1.4 });
      },
      // Fahren nur für Große (keine Kind-Figur am Steuer, 03 §6.1)
      use: { need: 'fun', rate: 12, dur: 7, pose: P_FAHREN, slots: [12], stages: GROSS, sfx: S_TRACTOR,
        start(S, c, o) { const s = o.state; s.fahr = 1; s.rx = o.x; s.rt = 0; s.on = true; },
        end(S, c, o) { const s = o.state; s.fahr = 0; s.on = false; o.x = s.rx; } },
      tick(S, o, dt) {
        const s = o.state;
        if (s.tuck > 0) s.tuck = Math.max(0, s.tuck - dt);
        if (s.fahr) {
          s.rt += dt;
          o.x = PS.Loc.of(o).placeX(o.level, s.rx + Math.round(Math.sin(s.rt * 0.5) * 22), 32);
          s.dir = Math.cos(s.rt * 0.5) >= 0 ? 1 : -1;
        }
        if (s.fahr || s.tuck > 0) {
          s.fxT -= dt;
          if (s.fxT <= 0) {
            s.fxT = 0.6;
            const r = rect(o);
            puff(S, o, 'steam', r.x + (s.dir < 0 ? 9 : 22), r.y + 1, 1, { vy: -14, vx: -s.dir * 4, life: 1.5 });
          }
        }
      },
    }),
    [TROG]: typ(20, 10, {
      skill: 'gaertnern', state: { voll: 1 }, persist: ['voll'],
      sprite: trogBild, draw: drawTrog,
      tap(S, o, r) {
        o.state.wiggle = 1;
        ton(S, o, S_HAY, { volume: 0.6 });
        if (o.state.voll > 0.05) puff(S, o, T('heu'), r.x + r.w / 2, r.y + 2, 3, { spread: 6, vy: -20, g: 60, life: 1 });
      },
      use: { need: null, dur: 3, pose: P_ARBEIT, slots: [-4], stages: GEHEN, sfx: S_HAY,
        end(S, c, o, interrupted) { if (!interrupted) fuellen(S, c, o); } },
    }),
    [KISTE]: typ(14, 10, {
      tags: ['bauernhof', 'arbeitsplatz:gaertnerei'],   // berufe: Gärtner arbeiten sichtbar auf dem Hof
      sprite: wackel(KISTE, 'hopst'), draw: drawKiste,
      tap(S, o, r) {
        o.state.wiggle = 1;
        ton(S, o, 'pop', { pitch: U.rand(0.95, 1.1) });
        puff(S, o, T('moehre'), r.x + r.w / 2, r.y, 2, { spread: 4, vy: -50, g: 160, life: 1.2, floor: r.y + r.h });
      },
      use: { need: null, dur: 1.5, pose: P_ARBEIT, slots: [7], stages: GEHEN, sfx: 'pop',
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const r = rect(o);
          if (!PS.Sim.give(S, c, MOEHRE, { from: o })) puff(S, o, T('moehre'), r.x + r.w / 2, r.y, 2, { vy: -40, g: 160, life: 1, floor: r.y + r.h });
          puff(S, o, 'sparkle', r.x + r.w / 2, r.y, 3, { spread: 4 });
        } },
    }),
    [LATERNE]: typ(10, 26, {
      tags: ['bauernhof', 'licht'], persist: ['on'],
      catalog: { group: 'draussen', order: 63, price: 3, hidden: true },   // Laternen gibt es bei einrichten/feste
      sprite: laterneBild, draw: drawLaterne,
      tap(S, o, r) {
        o.state.on = !o.state.on;
        ton(S, o, 'lamp');
        puff(S, o, 'sparkle', r.x + 5, r.y + 4, 3, { spread: 3, color: LAMPE_AN });
      },
    }),
    [EIERKORB]: typ(12, 10, {
      tags: ['bauernhof', 'ding', 'zutat:ei'], item: EIER, catalog: { group: 'draussen', order: 64, price: 1 },
      sprite: EIERKORB, draw: drawEierkorb,
      tap(S, o, r) { o.state.wiggle = 1; ton(S, o, S_EGG); puff(S, o, 'sparkle', r.x + 6, r.y + 2, 3, { spread: 3 }); },
    }),
    [KANNE]: typ(10, 14, {
      tags: ['bauernhof', 'ding', 'zutat:milch'], item: MILCH,
      sprite: KANNE, draw: drawKanne,
      tap(S, o, r) { o.state.wiggle = 1; ton(S, o, T('farm_milk'), { volume: 0.7 }); puff(S, o, T('milch'), r.x + 5, r.y, 3, { spread: 2, vy: -30, g: 120, life: 0.8, floor: r.y + r.h }); },
    }),
    [KNAEUEL]: typ(10, 10, {
      tags: ['bauernhof', 'ding', 'spielzeug'], item: WOLLE_I,
      sprite: KNAEUEL, draw: drawKnaeuel,
      tap(S, o, r) { o.state.wiggle = 1.5; ton(S, o, 'pop', { pitch: 1.3, volume: 0.6 }); puff(S, o, T('wolle'), r.x + 5, r.y + 2, 2, { vy: -20, g: 60, life: 1 }); },
    }),
  };

  function fuellen(S, c, o) {
    o.state.voll = 1;
    const r = rect(o);
    puff(S, o, T('heu'), r.x + r.w / 2, r.y + 2, 6, { spread: 8, vy: -20, g: 60, life: 1.2, floor: r.y + r.h });
    // Tiere in der Nähe freuen sich
    const loc = ortVon(o);
    for (const x of S.objects) {
      if (x === o || ortVon(x) !== loc || Math.abs(x.x - o.x) > 90) continue;
      const t = PS.R.types[x.type];
      if (!t || !t.tags || t.tags.indexOf('tier') < 0) continue;
      x.state.wiggle = 1;
      const rr = rect(x);
      puff(S, x, 'heart', rr.x + rr.w / 2, rr.y, 1, { vy: -14 });
    }
    freude(S, c, 'gluecklich', 2);
  }

  // ---------------------------------------------------------------------------
  // Hand-Dinge (an F.handR, höchstens 12 Rechtecke). sprite = item.<name> (Pivot = Hand) für die HD-Figuren
  // (hd/figuren nimmt sprite, sobald die Figur aus Frames besteht); draw bleibt für die alten Figuren.
  const items = {
    [EIER]: { wert: WERT.eier, objType: EIERKORB, stages: GEHEN, zutat: 'ei', sprite: 'item.' + EIER,
      draw(x, y) { R(x - 2, y - 1, 6, 3, HOLZ); R(x - 2, y + 2, 6, 1, HOLZ_D); P(x - 1, y - 2, EI); P(x + 1, y - 2, EI); P(x + 2, y - 2, EI); R(x - 2, y - 3, 1, 2, HOLZ_D); R(x + 3, y - 3, 1, 2, HOLZ_D); } },
    [MILCH]: { wert: WERT.milch, objType: KANNE, stages: GEHEN, zutat: 'milch', sprite: 'item.' + MILCH,
      use: { ads: { hunger: 10 }, dur: 2.5, pose: 'eat', consume: true },
      draw(x, y) { R(x - 1, y - 4, 3, 5, C.grey); R(x - 1, y - 5, 3, 1, C.greyDark); P(x, y - 3, C.greyLight); P(x + 2, y - 3, C.greyDark); } },
    [MOEHRE]: { wert: 1, stages: GEHEN, zutat: 'moehre', sprite: 'item.' + MOEHRE,
      use: { ads: { hunger: 8 }, dur: 2, pose: 'eat', consume: true },
      draw(x, y) { R(x, y - 3, 1, 4, C.orange); P(x + 1, y - 2, C.orange); P(x, y - 4, C.green); P(x - 1, y - 5, C.green); P(x + 1, y - 5, C.green); } },
    [WOLLE_I]: { wert: WERT.wolle, objType: KNAEUEL, stages: GEHEN, sprite: 'item.' + WOLLE_I,
      draw(x, y) { R(x - 1, y - 3, 3, 3, WOLLE); P(x, y - 2, HELL); P(x + 2, y - 1, WOLLE_D); P(x + 2, y, WOLLE_D); } },
  };

  // ---------------------------------------------------------------------------
  // Posen
  const ARME = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const arme = (l, r) => ARME[(l ? 2 : 0) + (r ? 1 : 0)];
  const ANKER = { x: 0, y: 0 };
  const ARBEIT_OVER = 'pose.' + P_ARBEIT + '.over';
  const poses = {
    [P_HUEPFEN]: {   // in die Pfütze springen
      face: 'happy',
      arms() { return ARME[3]; },
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 5)) * 3); },
      fx: { every: 0.7, run(S, c, o) {
        puff(S, o, T('matsch'), c.x, c.y - 1, 4, { spread: 6, vy: -36, g: 170, life: 0.8, floor: c.y });
        if (U.chance(0.5)) ton(S, o, S_MUD, { volume: 0.6, pitch: U.rand(0.9, 1.15) });
      } },
    },
    [P_HEU]: {   // im Heu sitzen, Heu fliegt
      sitting: true, behind: true, face: 'happy',
      arms(t) { const k = Math.floor(t * 2) % 2; return arme(k, 1 - k); },
      bob(t) { return Math.round(Math.sin(t * 6)); },
      fx: { every: 1.0, run(S, c, o) {
        puff(S, o, T('heu'), c.x, c.y - 10, 4, { spread: 6, vy: -30, g: 60, life: 1.4 });
        if (U.chance(0.4)) ton(S, o, S_HAY, { volume: 0.5 });
      } },
    },
    [P_FAHREN]: {   // auf dem Traktorsitz
      sitting: true, face: 'happy',
      arms() { return ARME[0]; },
      bob(t) { return -(Math.floor(t * 6) % 2); },
      anchor(S, c, o) {
        if (!o) return null;
        const d = o.state && o.state.dir < 0 ? -1 : 1;
        ANKER.x = Math.round(o.x + (d > 0 ? 11 : 21));
        ANKER.y = PS.Loc.of(o).floorY(o.level) - 10;
        return ANKER;
      },
    },
    [P_ARBEIT]: {   // bücken und sammeln (Eier, Heu, Möhren)
      face: 'happy',
      arms(t) { const k = Math.floor(t * 3) % 2; return arme(k, k); },
      overlay(S, c, F) {   // Sammelkorb (pose.bauernhof:arbeiten.over, Pivot = linke Hand)
        if (A.spr(ARBEIT_OVER, F.handL.x, F.handL.y, c.dir < 0)) return;
        R(F.handL.x - 3, F.handL.y - 1, 5, 3, HOLZ); R(F.handL.x - 3, F.handL.y + 2, 5, 1, HOLZ_D);
      },
    },
    [P_LADEN]: {   // hinter dem Tresen, winkt den Kunden
      behind: true, face: 'happy',
      arms(t) { return arme(0, Math.floor(t * 1.5) % 2); },
      fx: { every: 1.6, run(S, c, o) { const r = rect(o); puff(S, o, 'sparkle', r.x + 6 + U.randi(0, 12), r.y + 8, 1, { spread: 2 }); } },
    },
  };

  // Matschflecken an den Beinen (bis zum Baden oder nach 4 Spielminuten). sprite: Frame
  // fig.beine.<b-Klasse>.bauernhof:matsch (Pivot = F.bx, F.legTop; Senioren mit Beinlänge 5: .l5) für die
  // HD-Figuren aus hd/figuren; die alten Figuren zeichnen weiter draw.
  const MATSCH_B = {};
  function matschBild(F) {
    const k = F.bw * 100 + F.bh * 10 + (F.lh === 5 && F.bw === 8 && F.bh === 8 ? 1 : 0);
    return MATSCH_B[k] || (MATSCH_B[k] = 'fig.beine.b' + F.bw + 'x' + F.bh + '.' + T('matsch') + (k % 10 ? '.l5' : ''));
  }
  const charLayers = [{
    id: T('matsch'), z: 'beine',
    when(c) { return !!(c.ext && c.ext.bauernhof && c.ext.bauernhof.matsch > 0); },
    sprite(c, S, F) { return matschBild(F); },
    draw(S, c, F) {
      const y0 = F.legTop;
      R(F.bx, y0 + F.lh - 2, 2, 1, MATSCH); R(F.bx + F.bw - 2, y0 + 1, 2, 1, MATSCH);
      P(F.bx + 2, y0 + 1, MATSCH); P(F.bx + 1, F.bodyTop + F.bh - 2, MATSCH);
    },
  }];

  // ---------------------------------------------------------------------------
  // Aktionen (02 §4.7): nur am Ort, an dem das Objekt steht
  const tag = (ctx) => ctx.dl >= 0.5;
  function geh(S, c, o, action) {
    return !!(o && PS.Sim.walkTo(S, c, o, { action, obj: o.id }));
  }
  function arbeite(action, dur, pose) {
    return function (S, c, goal) { PS.Sim.busy(S, c, { dur, pose, action, data: { obj: goal.obj } }); };
  }
  const actions = {
    [T('eier_holen')]: {
      band: 'routine', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 120,
      plan(S, c, ctx) {
        if (!tag(ctx)) return null;
        const o = finde(S, c, STALL, (x) => (x.state.eier | 0) >= 3);
        return o ? { score: 26 + 4 * Math.min(6, o.state.eier | 0), target: o.id } : null;
      },
      run(S, c, plan) { return geh(S, c, findObj(S, plan.target), T('eier_holen')); },
      arrive: arbeite(T('eier_holen'), 3, P_ARBEIT),
      done(S, c, data, interrupted) { const o = findObj(S, data && data.obj); if (o && !interrupted) sammeln(S, c, o); },
    },
    [T('abliefern')]: {
      band: 'routine', stages: GEHEN, cooldown: 30,
      plan(S, c) {
        if (!ART_VON[c.item]) return null;
        const o = finde(S, c, LADEN);
        return o ? { score: 45, target: o.id } : null;
      },
      run(S, c, plan) { return geh(S, c, findObj(S, plan.target), T('abliefern')); },
      arrive: arbeite(T('abliefern'), 1.5, P_ARBEIT),
      done(S, c, data, interrupted) { const o = findObj(S, data && data.obj); if (o && !interrupted) abliefern(S, c, o); },
    },
    [T('verkaufen')]: {
      band: 'wunsch', stages: GROSS, cooldown: 150,
      plan(S, c, ctx) {
        if (!tag(ctx)) return null;
        const l = daten(S).laden, n = l.eier + l.milch + l.wolle;
        if (n < 2) return null;
        const o = finde(S, c, LADEN, (x) => !x.occ || !x.occ[0]);
        return o ? { score: Math.min(40, 18 + n * 2), target: o.id } : null;
      },
      run(S, c, plan) { return geh(S, c, findObj(S, plan.target), T('verkaufen')); },
      arrive: arbeite(T('verkaufen'), 5, P_LADEN),
      done(S, c, data, interrupted) { const o = findObj(S, data && data.obj); if (o && !interrupted) verkaufen(S, c, o); },
    },
    [T('fuettern')]: {
      band: 'routine', stages: GROSS, cooldown: 300,
      plan(S, c, ctx) {
        if (!tag(ctx)) return null;
        const o = finde(S, c, TROG, (x) => !(x.state.voll > 0.3));
        return o ? { score: 32, target: o.id } : null;
      },
      run(S, c, plan) { return geh(S, c, findObj(S, plan.target), T('fuettern')); },
      arrive: arbeite(T('fuettern'), 3, P_ARBEIT),
      done(S, c, data, interrupted) { const o = findObj(S, data && data.obj); if (o && !interrupted) fuellen(S, c, o); },
    },
  };

  // ---------------------------------------------------------------------------
  // Takt und Ereignisse
  function tickSlow(S) {
    const tn = tune();
    for (const o of S.objects) {
      if (o.type === STALL) {
        if ((o.state.eier | 0) >= 6) continue;
        let hennen = 0;
        const loc = ortVon(o);
        for (const h of S.objects) if (h.type === HUHN && ortVon(h) === loc) hennen++;
        if (hennen && U.chance(Math.min(0.2, hennen * tn.eierJeMinute / 180))) {
          o.state.eier = (o.state.eier | 0) + 1;
          if (U.chance(0.5)) ton(S, o, S_CLUCK, { volume: 0.5, pitch: U.rand(0.95, 1.1) });
          const r = rect(o);
          puff(S, o, 'sparkle', r.x + 17, r.y + 10, 2, { spread: 3 });
        }
      } else if (o.type === TROG) {
        if (o.state.voll > 0) o.state.voll = Math.max(0, o.state.voll - 1 / 480);
      }
    }
    for (const c of S.chars) {
      const e = c.ext && c.ext.bauernhof;
      if (!e || !(e.matsch > 0)) continue;
      e.matsch = c.needs.hygiene >= 85 ? 0 : Math.max(0, e.matsch - 1);
    }
  }

  function laternen(S, an) {
    for (const o of S.objects) if (o.type === LATERNE) o.state.on = an;
  }

  // Morgens: ab und zu schlüpft ein Küken; Küken ab 2 Spieltagen werden Hühner (höchstens 6 je Ort)
  function morgen(S) {
    laternen(S, false);
    const W = PS.World;
    const zaehle = (type, loc) => { let n = 0; for (const x of S.objects) if (x.type === type && ortVon(x) === loc) n++; return n; };
    const gross = [];
    for (const o of S.objects) if (o.type === KUEKEN && (o.state.alter || 0) >= 960) gross.push(o);
    for (const k of gross) {
      const loc = ortVon(k);
      if (zaehle(HUHN, loc) >= 6) continue;
      const at = { type: HUHN, loc: k.loc, level: k.level, x: Math.round(k.x) };
      if (!W.removeObject(S, k.id)) continue;
      const h = W.addObject(S, at);
      if (h) { h.state.hx = h.x; h.state.variant = U.randi(0, 1); puff(S, h, 'sparkle', h.x + 5, PS.Loc.of(h).floorY(h.level) - 8, 6, { spread: 5 }); }
    }
    if (PS.Settings.get(ID, 'kueken') === false) return;
    for (const st of S.objects.slice()) {
      if (st.type !== STALL || (st.state.eier | 0) < 2) continue;
      if (zaehle(KUEKEN, ortVon(st)) >= 3 || !U.chance(tune().kuekenChance)) continue;
      const L = PS.Loc.of(st);
      const k = W.addObject(S, { type: KUEKEN, loc: st.loc, level: st.level, x: Math.round(L.placeX(st.level, st.x + 26, 10)) });
      if (!k) continue;
      k.state.hx = k.x;
      st.state.eier = (st.state.eier | 0) - 1;
      const d = daten(S);
      d.geschluepft = Math.min(1e4, d.geschluepft + 1);
      puff(S, k, 'sparkle', k.x + 5, L.floorY(k.level) - 6, 8, { spread: 6 });
      ton(S, k, T('farm_chick'));
      PS.emit(T('geschluepft'), { S, o: k });
    }
  }

  PS.Packs.addTo(ID, {
    types, items, poses, charLayers, actions, tickSlow,
    on: {
      nightStart(e) { laternen(e.S, true); },
      dayStart(e) { morgen(e.S); },
    },
    api: {
      /** Eier im (ersten) Hühnerstall eines Ortes */
      eierImStall(S, loc) {
        for (const o of S.objects) if (o.type === STALL && (!loc || ortVon(o) === loc)) return o.state.eier | 0;
        return 0;
      },
      /** Eier aus dem Stall o holen (c darf null sein: dann direkt in den Hofladen); liefert die Anzahl */
      sammeln,
      /** im Hofladen o verkaufen (Münzen über PS.Wallet, sonst Funkeln); liefert die Anzahl */
      verkaufen,
    },
  });
})(globalThis.PS = globalThis.PS || {});
