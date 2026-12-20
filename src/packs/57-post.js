// Pack „post“ – Post & Bilderbriefe (Welle 5, Datei 57, M). Kein eigener Ort. Entwurf ohne Block in plan/01,
// angelehnt an #7 besuch, #17 album, #31 basteln. Für das Kind nur Bilder: keine Buchstaben auf Karten.
//
// Tut:
// - Postbotin (Objekt post:botin, fährt selbst, verschwindet danach): werktags morgens (8–9:30 Uhr, Schalter
//   werktags/täglich/nie) radelt sie mit gelbem Fahrrad vom nächsten Weltrand zum Briefkasten (Tag
//   'briefkasten'), klingelt, steckt Post hinein, winkt, fährt weg. Antippen: klingeln, winken, Herz.
//   Ohne Briefkasten im Garten legt sie die Post im Garten nächst der Haustür ab. Ihr Weg liegt nur im Garten.
// - Briefkasten: rotes Fähnchen und Karte im Schlitz, solange Post drin ist (Render-Schicht). Antippen: die
//   Post hüpft heraus. Familie holt sie auch selbst (post:holen) und nimmt die erste Karte in die Hand.
// - Postkarte (Ding post:karte), 13 Motive: Oma, Strand, Berge, Giraffe, Wald, Ballon, Regenbogen, Schneemann
//   (Winter), Leuchtturm, Blumen (nicht Winter), Danke-Herzen, Selbstgemalt, Oma mit Herzen. Antippen: klappt
//   hoch und zeigt das Bild groß. Anschauen (Spaß, glücklich), danach bleibt sie in der Hand.
// - Kühlschrank (Tag 'kuehlschrank'): Figur mit Karte dort (hinziehen oder post:anpinnen) → Karte hängt mit
//   Magnet an der Tür, bis 6; die älteste hüpft dann als Karte herunter. Antippen lässt sie funkeln.
// - Verschicken: Karte oder 'basteln:bild' zum Briefkasten (Figur hinziehen, Briefkasten mit ausgewählter
//   Figur antippen, Karte auf den Kasten ziehen). Von selbst (post:einwerfen) verschickt eine Figur nur ihre am
//   Kartenständer gemalte Karte, ein gemaltes Bild nie (Entscheidung 18). 2–4 Spielstunden später kommt
//   eine Dankeskarte mit Herzen (werktags bringt sie die Botin extra, sonst liegt sie im Kasten); mit
//   grosseltern von Oma, mit Geld fällt eine Münze heraus.
// - Päckchen (Schalter oft/manchmal/nie): aufreißen (Antippen oder auspacken), Überraschung hüpft heraus:
//   neues Katalog-Möbel (weich einrichten.schenken/aufstellen, sonst PS.World.addObject; nichts, was bei
//   besuch noch gesperrt oder im Katalog ausgeblendet ist) oder Kreisel (von spielzeug, falls da), Schneekugel,
//   Kartenständer. Der Karton löst sich funkelnd auf.
// - Höchstens 3 Karten liegen im Garten; die älteste wandert an einen Kühlschrank mit Platz.
// - Kartenständer (Katalog): Antippen dreht ihn, eine Karte hüpft heraus (≤ 4 lose je Ort). Figur malt dort eine
//   eigene Karte (Übung 'malen'). Kreisel (summt, Kinder kreiseln), Schneekugel (schneit, schütteln).
// - Rad (ring an post:zeigen): Karte einer anderen Figur zeigen (Herzen).
// Systeme (alle optional): gefuehle, charakter (malen), geld (Preise, Münze), miteinander, album (Sticker je
//   Motiv), einrichten, grosseltern, basteln.
// Bietet api: postBringen(S, liste?), karteSchicken(S, motiv?, opts?), paketSchicken(S), hatPost, kasten,
//   holen(S, kasten?, c?), einwerfen(S, c), anpinnen(S, c, kuehl), oeffnen(S, paket, c?), pinnwand, MOTIVE, motiv,
//   sammlung(S) → { motiv: n } (Kopie), insAlbum(S, karte) → bool, karteRaus(S, motiv, at?) → Karte|null,
//   aufraeumen(S, opts?) → Anzahl (wie morgens; opts.alle: auch die 2 neuesten, Elternmenü), albumKacheln(S),
//   filterAufraeumen(v, e).
// Ereignisse: post:angekommen {S,o,anzahl}, post:geholt {S,o,c,anzahl}, post:geoeffnet {S,o,inhalt,c},
//   post:verschickt {S,c,was}, post:antwort {S,m}, post:angepinnt {S,c,o,m}.
// Nutzt: objectTapped, objectUseStart, itemGiven, charDropped (onObject), activated, tick, tickSlow,
//   type.tick; PS.World (moveObject für die fahrende Botin, reason 'post:fahren'), PS.Sim (walkTo, busy, give, take, puff, sfx, say, gameNow, Autonomy), PS.Cal, PS.Loc,
//   PS.Feelings, PS.Wallet, PS.Settings, PS.Life.bump; weich besuch.gesperrt, einrichten, album, grosseltern.
// Daten: S.ext.post { v, tag, runde, kasten, unterwegs, antworten, pinnwand, gesehen, zaehler, sammlung }; o.state.
//   Kartenmotiv { m, f } als itemData (Hand) bzw. o.state.itemData (liegende Karte), wie der Kern es überträgt.
// Aufräumen (plan/07 §2): Am Kern-Filter 'aufraeumen' liefert post für post:karte false: Karten
//   sind kein Kistenkram. Morgens (dayStart) kommen lose Karten (nicht gehalten, nicht benutzt) ins Album, außer den
//   2 neuesten in der Ortsgruppe des Zuhauses; unterwegs liegen gelassene alle. Sammlung S.ext.post.sammlung =
//   { <motiv-id>: Anzahl ≤ 999 } (13 Motive, also begrenzt), auch ohne album. Ist der Ort zu sehen, fliegt die Karte
//   funkelnd nach oben weg (Render-Schicht post:flug, leises 'pop'). Mit album: Seite „Postkarten“ (album.seite)
//   mit je einer Kachel pro gesammeltem Motiv (Karte post:sammelkarte, ab 2 ein Stapel und Perlen statt Ziffern);
//   Antippen: die Karte hüpft heraus (api.karteRaus), eine weniger in der Sammlung. Eine Karte, die das Kind auf die
//   Spielzeugkiste zieht, fliegt gleich funkelnd ins Album (Kern-Ereignis kisteDrauf, übernommen). Das Elternmenü
//   („Kram in die Spielzeugkiste“) legt alle losen Karten ins Album (aufraeumen mit alle).
// Kern-Wünsche (offen): addObject mit Hüpfer statt o.fallY; Treffertest für Render-Hooks (Botin/Karten ohne
//   Objekt; bis dahin bleiben beide Objekte).
// HD (plan/04, Blatt src/packs/57-post/art/post.*): alle 6 Typen haben sprite (Karte: Motiv post:motiv.* und
//   Marke post:marke.* im overlay), Briefkasten-Schicht, Kühlschrank-Karten, Album-Sticker, Pose-Overlays und das
//   Schnipsel-Partikel zeichnen ihre Frames über A.spr, p.post:kaertchen als Bildname, item.post:karte als
//   items.sprite (zeichnet erst die Figuren-Ebene von hd/figuren), icon.post:* findet A.icon selbst. Zappeln
//   (Päckchen) und Eiern (Kreisel) laufen über s.wiggle des Kerns (type.tick). Die fahrende Postbotin steht bei
//   s.p und schaut in s.dir: das Bild kommt aus dem Kern-Bildpfad, spriteOpts { dx, flip } versetzt und spiegelt
//   es (drawBotin zeichnet dasselbe nur noch ohne Bilder). Alle draw-Funktionen bleiben als Rückfall ohne Bilder
//   (H3 löscht sie). Ablage: Post-Dinge landen nebeneinander auf freien Plätzen (freierPlatz), was am Briefkasten
//   keinen Platz mehr findet, bleibt im Kasten.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const A = PS.Art, R = A.R, P = A.P, box = A.box;
  const ID = 'post';
  const N = (k) => ID + ':' + k;

  // Namen
  const T_BOTIN = N('botin'), T_KARTE = N('karte'), T_PAKET = N('paeckchen'), T_STAENDER = N('kartenstaender');
  const T_KREISEL = N('kreisel'), T_KUGEL = N('schneekugel');
  const I_KARTE = N('karte'), I_BILD = 'basteln:bild';
  const P_SCHAUEN = N('anschauen'), P_MALEN = N('malen'), P_EINWERFEN = N('einwerfen'), P_PINNEN = N('anpinnen');
  const P_AUSPACKEN = N('auspacken'), P_KREISELN = N('kreiseln'), P_SCHUETTELN = N('schuetteln');
  const A_HOLEN = N('holen'), A_PINNEN = N('anpinnen'), A_EINWERFEN = N('einwerfen'), A_ZEIGEN = N('zeigen');
  const S_KLINGEL = N('bike_bell'), S_EINWURF = N('mail_drop'), S_KLAPPEN = N('card_flip'), S_AUF = N('parcel_open');
  const S_MAGNET = N('magnet_click'), S_DREHEN = N('rack_spin'), S_KREISEL = N('top_spin'), S_KUGEL = N('globe_shimmer');
  const S_STIFT = N('pencil_scribble');
  const PT_SCHNIPSEL = N('schnipsel'), PT_KAERTCHEN = N('kaertchen');
  const IC_KARTE = N('karte'), IC_PAKET = N('paket');
  const RD_KASTEN = N('kasten');
  const E_ANGEKOMMEN = N('angekommen'), E_GEHOLT = N('geholt'), E_GEOEFFNET = N('geoeffnet');
  const E_VERSCHICKT = N('verschickt'), E_ANTWORT = N('antwort'), E_ANGEPINNT = N('angepinnt');

  const LAUFEN = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const GROSS = ['kind', 'teen', 'erwachsen', 'senior'];
  const MAX_KASTEN = 6, MAX_ANTWORTEN = 6, MAX_PINS = 12, PINS_JE_KUEHLSCHRANK = 6, MAX_LOSE = 4, MAX_GARTEN = 3;
  const MAX_SAMMLUNG = 999, BLEIBEN_ZUHAUSE = 2, FLUG_DAUER = 1.6, MAX_FLUG = 12;

  // Zahlen, die der Integrator abstimmen darf
  const TUNE = { tempo: 40, halt: 2.8, antwortMin: 2, antwortMax: 4, paketOft: 0.45, paketManchmal: 0.2 };

  // Farben (einmal gemischt, nie pro Bild)
  const hell = (c) => U.mix(c, C.white, 0.35), dunkel = (c) => U.mix(c, C.ink, 0.3);
  const HIMMEL = C.glass, SAND = '#f5dc9b', HAUT = '#f6d0b1', HAAR_GRAU = '#e6e1ec', HAAR_GRAU_D = '#cfc8d8';
  const BRILLE = '#8a6a5a', MUND = '#a3443f', GIRAFFE = '#e8b84a', GIRAFFE_D = '#b8862e', ROSA = '#ffe4ec';
  const GLANZ_ROSA = '#ffb3c6', SCHNEE_BG = '#dfe8f5', WALD_BG = '#e3f4d8', BERG_D = '#9a96b0', ZOO_BG = '#fff0b8';
  const KARTON = '#d9a86c', KARTON_L = hell(KARTON), KARTON_D = dunkel(KARTON);
  const GELB = C.yellow, GELB_D = dunkel(C.yellow);
  const JACKE = C.blue, JACKE_L = hell(C.blue), HOSE = '#3b4a6b';
  const MUETZE = C.blue, MUETZE_D = dunkel(C.blue), HAUT_BOTIN = '#c68a5c', HAAR_BOTIN = '#3b2a2a';
  const TASCHE = '#c98b55', TASCHE_D = dunkel(TASCHE);
  const KORB = C.wood;
  const STAENDER = C.greyDark, STAENDER_L = C.grey;
  const GLAS = '#d4f1ff', GLAS_N = '#30386e', KUGEL_FUSS = C.wood, KUGEL_FUSS_L = C.woodLight;
  const BAND = [C.red, C.blue, C.pink, C.teal, C.purple, C.green], BAND_D = BAND.map(dunkel);
  const MARKE = [C.red, C.blue, C.green, C.purple];
  const KINDERFARBEN = [C.red, C.blue, C.yellow, C.green, C.purple, C.orange, C.pink, C.teal];
  const KREISEL_A = [C.red, C.blue, C.purple, C.teal], KREISEL_B = [C.yellow, C.white, C.pink, C.yellow];
  const KREISEL_L = KREISEL_A.map(hell), ROT_L = hell(C.red);
  const SCHNIPSEL = [C.red, C.yellow, C.blue, C.pink, C.white];

  // Kartenmotive: Bild 10×6 aus Rechtecken (Farbe 'F' = Variante f), klein (×1) auf der Karte, groß (×2)
  // beim Hochklappen. Keine Buchstaben, keine Ziffern.
  // nur: Jahreszeiten der Morgenpost (null = immer, [] = nie)
  const MOTIVE = [
    { id: 'oma', bg: ROSA, nur: null, pal: [HAAR_GRAU, HAUT, HAAR_GRAU_D, BRILLE, C.ink, C.cheek, MUND, C.purple, C.red, GLANZ_ROSA],
      r: '20630 31441 40212 32413 32114 62114 33115 63115 44216 25617 81228 81119' },
    { id: 'strand', bg: HIMMEL, nur: null, pal: [C.blue, SAND, C.yellow, '#88bdf0', C.pink, C.orange],
      r: '03a10 04a21 70222 33213 24214 65115' },
    { id: 'berge', bg: '#d4f1ff', nur: null, pal: [BERG_D, C.white, C.grey, C.green],
      r: '51440 61211 13522 22312 31111 05a13' },
    { id: 'zoo', bg: ZOO_BG, nur: null, pal: [C.green, GIRAFFE, GIRAFFE_D],
      r: '05a10 33421 35112 65112 60131 70111 43112 61112' },
    { id: 'wald', bg: WALD_BG, nur: null, pal: [C.grassDark, C.green, C.brown, C.red, C.white],
      r: '05a10 12321 21111 24112 51330 60110 64112 83213 84114' },
    { id: 'ballon', bg: HIMMEL, nur: null, pal: [C.red, C.yellow, C.inkSoft, C.wood, C.white],
      r: '30430 40131 60131 43212 44213 74314 01214' },
    { id: 'regenbogen', bg: HIMMEL, nur: null, pal: [C.red, C.yellow, C.blue, C.white],
      r: '21610 12130 82130 32411 23121 73121 43212 34112 64112 05313 75313' },
    { id: 'schneemann', bg: SCHNEE_BG, nur: ['winter'], pal: [C.white, C.inkSoft, C.orange, C.red],
      r: '05a10 33420 41220 40211 62112 43213 11110 82110' },
    { id: 'leuchtturm', bg: HIMMEL, nur: null, pal: [C.blue, C.white, C.red, C.yellow, C.stone],
      r: '05a10 41241 42212 44212 40213 35414 71211' },
    { id: 'blumen', bg: HIMMEL, nur: ['fruehling', 'sommer', 'herbst'], pal: [C.grass, C.pink, C.yellow, C.grassDark, C.red, C.purple],
      r: '04a20 13111 32112 33113 53114 72115 73113 83111 00212' },
    { id: 'danke', bg: ROSA, nur: [], pal: [C.red, GLANZ_ROSA, C.pink],
      r: '21210 51210 12710 23510 34310 45110 22111 80212 84112' },
    { id: 'eigen', bg: C.white, nur: [], pal: [C.yellow, 'F', C.brown, C.green, C.inkSoft],
      r: '00220 32431 31412 53122 05a13 81114 82134 73314' },
    { id: 'oma_danke', bg: ROSA, nur: [], pal: [HAAR_GRAU, HAUT, HAAR_GRAU_D, BRILLE, C.ink, C.cheek, MUND, C.purple, C.red, C.pink],
      r: '20630 31441 40212 32413 32114 62114 33115 63115 44216 25617 01228 81228 04119 94119' },
  ];
  // Rechtecke aus 'xywhp' (Basis 36, p = Index in pal) einmal beim Laden in flache Listen umrechnen
  for (const mo of MOTIVE) {
    const flach = [];
    for (const t of mo.r.split(' ')) for (let i = 0; i < 5; i++) flach.push(i < 4 ? parseInt(t[i], 36) : mo.pal[parseInt(t[4], 36)]);
    mo.r = flach;
  }
  const M = {};
  for (let i = 0; i < MOTIVE.length; i++) M[MOTIVE[i].id] = i;
  const MORGEN = [M.oma, M.strand, M.berge, M.zoo, M.wald, M.ballon, M.regenbogen, M.schneemann, M.leuchtturm, M.blumen];
  const STAENDER_MOTIVE = [M.strand, M.berge, M.zoo, M.wald, M.ballon, M.regenbogen, M.leuchtturm, M.blumen];
  // Hauptfarbe je Motiv (Hand-Ding, Ständer, Daumennagel): erste Fläche
  const HAUPT = MOTIVE.map((mo) => (mo.r[4] === 'F' ? C.red : mo.r[4]));

  // HD-Bilder (plan/04 §5, Blatt src/packs/57-post/art/post.json; welcher Frame zu welchem Zustand gehört, steht im
  // Kopf von art-src/post.mjs). Namen einmal beim Laden, nie pro Bild. Fehlt ein Bild (Seite noch nicht dekodiert,
  // Bau ohne Bilder), zeichnet der alte Code (Mischbetrieb, draw bleibt bis H3).
  const mod = (v, n) => ((((v | 0) % n) + n) % n);
  const reihe = (pre, n) => { const a = []; for (let i = 0; i < n; i++) a.push(pre + i); return a; };
  const FR_MOTIV = MOTIVE.map((mo) => KINDERFARBEN.map((_, f) => 'post:motiv.' + mo.id + (mo.id === 'eigen' ? '.f' + f : '')));
  const FR_MOTIV_GROSS = FR_MOTIV.map((l) => l.map((n) => n + '.gross'));
  const FR_MARKE = reihe('post:marke.', MARKE.length), FR_MARKE_GROSS = FR_MARKE.map((n) => n + '.gross');
  const FR_KASTEN_KARTE = MOTIVE.map((mo) => 'post:kasten.karte.' + mo.id);
  const FR_PIN = MOTIVE.map((mo) => 'post:pin.' + mo.id), FR_MAGNET = reihe('post:pin.magnet.', MARKE.length);
  const FR_ALBUM = MOTIVE.map((mo) => 'post:album.' + mo.id);
  const FR_PAKET = reihe('post:paeckchen.v', BAND.length);
  const FR_STAENDER = reihe('post:kartenstaender.v', 8), FR_STAENDER_DREHT = reihe('post:kartenstaender.dreht.', 8);
  const FR_KREISEL = reihe('post:kreisel.v', KREISEL_A.length);
  const FR_KREISEL_DREHT = FR_KREISEL.map((n) => reihe(n + '.dreht.', 8));
  // Schneekugel [motiv][tag 0 | nacht 1]
  const FR_KUGEL = [0, 1].map((m) => ['post:schneekugel.v' + m, 'post:schneekugel.v' + m + '.nacht']);
  const FR_KUGEL_SCHNEE = [0, 1].map((m) => [reihe('post:schneekugel.v' + m + '.schneit.', 4), reihe('post:schneekugel.v' + m + '.schneit.nacht.', 4)]);
  // Postbotin: [ohne Winken, winkt]
  const FR_BOTIN = ['post:botin', reihe('post:botin.winkt.', 2)], FR_HALT = ['post:botin.halt', reihe('post:botin.halt.winkt.', 2)];
  const FR_HIN = [reihe('post:botin.hin.', 4), reihe('post:botin.hin.winkt.', 4)];
  const FR_WEG = [reihe('post:botin.weg.', 4), reihe('post:botin.weg.winkt.', 4)];
  const FR_SCHNIPSEL = reihe('p.post:schnipsel.', SCHNIPSEL.length);
  /** Frame zeichnen, falls er da ist (A.spr; anchor wie PS.Sprites.draw, null = Pivot bzw. unten links). */
  function bild(name, x, y, anchor, flip) {
    const Sp = PS.Sprites;
    return !!name && !!Sp && typeof A.spr === 'function' && Sp.drawable(name) && A.spr(name, x, y, flip, anchor);
  }

  function motiv(m, x, y, k, f) {
    const mo = MOTIVE[m] || MOTIVE[1];
    const r = mo.r, fc = KINDERFARBEN[(f | 0) % KINDERFARBEN.length] || C.red;
    R(x, y, 10 * k, 6 * k, mo.bg);
    for (let i = 0; i < r.length; i += 5) R(x + r[i] * k, y + r[i + 1] * k, r[i + 2] * k, r[i + 3] * k, r[i + 4] === 'F' ? fc : r[i + 4]);
  }
  const gueltig = (m) => Number.isInteger(m) && m >= 0 && m < MOTIVE.length;

  // Helfer
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const num = (v, a, b, d) => (isNum(v) ? U.clamp(v, a, b) : d);
  const int = (v, a, b, d) => (isNum(v) ? Math.floor(U.clamp(v, a, b)) : d);
  const heim = () => PS.Loc.home;
  const jetzt = (S) => PS.Sim.gameNow(S);
  const typDef = (name) => PS.R.types[name] || null;
  const locOf = (e) => PS.Sim.locOf(e);
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, loc, kind, x, y, n, opts) => PS.Sim.puff(S, loc, kind, x, y, n, opts);
  const fuehlt = (S, c, art, staerke) => { if (c) PS.Feelings.cause(S, c, art, { staerke: staerke, quelle: ID }); };
  const einstellung = (key, d) => { const v = PS.Settings.get(ID, key); return v === undefined || v === null ? d : v; };
  const opt = (id, fn) => { const a = PS.Packs.api(id); return a && typeof a[fn] === 'function' ? a : null; };

  // Typen mit Tag 'briefkasten'/'kuehlschrank' (beim Aktivieren gemerkt, fürs Zeichnen je Bild)
  let KASTEN_TYP = {}, KUEHL_TYP = {};
  function typenMerken() {
    KASTEN_TYP = {}; KUEHL_TYP = {};
    for (const n of Object.keys(PS.R.types)) {
      if (PS.World.hasTag(n, 'briefkasten')) KASTEN_TYP[n] = true;
      if (PS.World.hasTag(n, 'kuehlschrank')) KUEHL_TYP[n] = true;
    }
  }
  const istKasten = (o) => !!(o && KASTEN_TYP[o.type] === true);
  const istKuehl = (o) => !!(o && KUEHL_TYP[o.type] === true);
  const istKarte = (c) => !!(c && c.item === I_KARTE);
  const versendbar = (c) => !!(c && (c.item === I_KARTE || c.item === I_BILD));
  const eigeneKarte = (c) => istKarte(c) && !!(c.itemData && c.itemData.m === M.eigen);
  const freundVon = (v) => typeof v === 'string' && /^freund:[0-2]$/.test(v);
  const empfaenger = (v) => v === 'oma' || freundVon(v) ? v : null;
  // Kartenmotiv einer liegenden Karte (o.state.itemData, so legt der Kern Hand-Dinge ab)
  const kd = (o) => { const d = o && o.state && o.state.itemData; return isObj(d) && gueltig(d.m) ? d : null; };
  const kartenState = (m, f, von) => {
    const data = { m: gueltig(m) ? m : M.strand, f: (f | 0) % KINDERFARBEN.length };
    if (freundVon(von)) data.von = von;
    return { itemData: data };
  };

  function rect(o) {
    const r = PS.Loc.of(o).objRect(o);
    return { x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2 };
  }

  function briefkasten(S, loc) {
    loc = loc || heim();
    let best = null;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (istKasten(o) && !o.held && locOf(o) === loc && (!best || (o.level | 0) < (best.level | 0))) best = o;
    }
    return best;
  }
  function finde(S, type) {
    for (let i = 0; i < S.objects.length; i++) if (S.objects[i].type === type) return S.objects[i];
    return null;
  }
  function zaehle(S, type, loc) {
    let n = 0;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type === type && (loc == null || locOf(o) === loc)) n++;
    }
    return n;
  }
  const tagsueber = (S) => { const h = PS.Cal.time(S).h; return h >= 8 && h < 18; };

  // Daten (S.ext.post). sanitize ist auch der Initialisierer.
  function saneEintrag(e) {
    if (!isObj(e) || (e.k !== 'karte' && e.k !== 'paket')) return null;
    const out = { k: e.k, m: gueltig(e.m) ? e.m : M.strand, f: int(e.f, 0, 7, 0) };
    if (empfaenger(e.von)) out.von = e.von;
    if (e.mz === 1) out.mz = 1;
    return out;
  }
  function saneListe(a, max) {
    const out = [];
    if (!Array.isArray(a)) return out;
    for (let i = 0; i < a.length && out.length < max; i++) { const e = saneEintrag(a[i]); if (e) out.push(e); }
    return out;
  }
  // Postkarten-Sammlung (Album): { <motiv-id>: 1..999 }, nur gültige Motive, Reihenfolge wie MOTIVE
  function saneSammlung(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    for (let i = 0; i < MOTIVE.length; i++) {
      const n = int(raw[MOTIVE[i].id], 0, MAX_SAMMLUNG, 0);
      if (n > 0) out[MOTIVE[i].id] = n;
    }
    return out;
  }
  function sanitize(raw) {
    const r = isObj(raw) ? raw : {};
    const z = isObj(r.zaehler) ? r.zaehler : {};
    const antworten = [], pinnwand = [], gesehen = [];
    if (Array.isArray(r.antworten)) {
      for (let i = 0; i < r.antworten.length && antworten.length < MAX_ANTWORTEN; i++) {
        const a = r.antworten[i];
        if (isObj(a) && isNum(a.due)) antworten.push({ due: num(a.due, -1e12, 1e12, 0), m: gueltig(a.m) ? a.m : M.danke, von: empfaenger(a.von) });
      }
    }
    if (Array.isArray(r.pinnwand)) {
      for (let i = 0; i < r.pinnwand.length && pinnwand.length < MAX_PINS; i++) {
        const p = r.pinnwand[i];
        if (isObj(p) && typeof p.o === 'string' && p.o.length > 0 && p.o.length < 80) pinnwand.push({ o: p.o, m: gueltig(p.m) ? p.m : M.strand, f: int(p.f, 0, 7, 0) });
      }
    }
    if (Array.isArray(r.gesehen)) for (let i = 0; i < r.gesehen.length; i++) if (gueltig(r.gesehen[i]) && gesehen.indexOf(r.gesehen[i]) < 0) gesehen.push(r.gesehen[i]);
    let runde = null;
    if (isObj(r.runde) && isNum(r.runde.um)) runde = { um: num(r.runde.um, 0, 1, 0.1), los: r.runde.los === true };
    return {
      v: 1,
      tag: int(r.tag, -1, 1e7, -1),
      runde,
      kasten: saneListe(r.kasten, MAX_KASTEN),
      unterwegs: saneListe(r.unterwegs, MAX_KASTEN),
      antworten, pinnwand, gesehen, sammlung: saneSammlung(r.sammlung),
      zaehler: { karten: int(z.karten, 0, 1e9, 0), pakete: int(z.pakete, 0, 1e9, 0), gesendet: int(z.gesendet, 0, 1e9, 0),
        antworten: int(z.antworten, 0, 1e9, 0) },
    };
  }
  const dat = (S) => S.ext[ID];

  // Album: ein Sticker je Motiv (beim ersten Ansehen)
  function gesehen(S, m, at) {
    if (!gueltig(m)) return;
    const d = dat(S);
    if (d.gesehen.indexOf(m) >= 0) return;
    d.gesehen.push(m);
    const al = opt('album', 'gefunden');
    if (al) al.gefunden(S, N('motiv_' + MOTIVE[m].id), { at: at });
  }

  // Gültiger Bodenplatz (ganz in einem Zimmer bzw. im Garten; beim Laden bleibt er so)
  function platz(L, level, x, w) {
    x = U.clamp(Math.round(x), 0, Math.max(0, L.width - w));
    return typeof L.placeX === 'function' ? L.placeX(level, x, w) : x;
  }
  // Dinge in die Welt legen (mit kleinem Hüpfer und Funkeln)
  function hinlegen(S, type, loc, level, cx, state) {
    const L = PS.Loc.get(loc) || PS.Loc.get(heim());
    const t = typDef(type);
    if (!L || !t) return null;
    const x = platz(L, level | 0, cx - t.w / 2, t.w);
    const o = PS.World.addObject(S, { type: type, loc: L.id, level: level | 0, x: x, state: state || undefined, reason: ID });
    if (!o) return null;
    o.fallY = -10; o.fallV = -70;
    const r = rect(o);
    puff(S, L.id, 'sparkle', r.cx, r.y, 4, { spread: 6 });
    return o;
  }

  // Stelle neben einem Objekt: abwechselnd links und rechts, draußen bleibt draußen
  function nebenX(S, o, i, w) {
    const L = PS.Loc.of(o), r = rect(o);
    const fy = L.floorY(o.level | 0) - 4;
    const draussen = !!L.isOutdoor(r.cx, fy);
    for (let k = i; k < i + 8; k++) {
      const seite = k % 2 ? 1 : -1, weit = 4 + Math.floor(k / 2) * 6 + w / 2 + r.w / 2;
      const cx = U.clamp(r.cx + seite * weit, w / 2, L.width - w / 2);
      if (!draussen || L.isOutdoor(cx, fy)) return cx;
    }
    return U.clamp(r.cx - r.w, w / 2, L.width - w / 2);
  }

  // Freie Ablage (QA hd: Karten und Päckchen stapelten sich am schmalen linken Gartenrand): nächste Stelle beim
  // Punkt cx im selben Stück Garten bzw. im selben Zimmer, an der kein liegendes Post-Ding und kein Briefkasten
  // steht (Kante an Kante: links vom Kasten im Grundhaus passen so Karte und Päckchen nebeneinander). i ungerade
  // fängt rechts an, gerade links (wie nebenX). → Mitte oder null (kein Platz).
  const LUFT = 0;
  const POST_DING = { [T_KARTE]: true, [T_PAKET]: true, [T_STAENDER]: true, [T_KREISEL]: true, [T_KUGEL]: true };
  /** Zusammenhängendes Bodenstück [lo, hi) um cx: draußen das Gartenstück, drinnen das Zimmer. */
  function stueck(L, level, cx) {
    const fy = L.floorY(level) - 4, draussen = !!L.isOutdoor(cx, fy);
    const raum = !draussen && typeof L.roomAt === 'function' ? L.roomAt(level, cx) : null;
    if (raum && isNum(raum.x0) && isNum(raum.x1)) return [Math.max(0, raum.x0), Math.min(L.width, raum.x1)];
    const gleich = (x) => !!L.isOutdoor(x, fy) === draussen;
    let lo = Math.round(cx), hi = lo;
    while (lo > 0 && gleich(lo - 1)) lo--;
    while (hi < L.width && gleich(hi)) hi++;
    return [lo, hi];
  }
  function freierPlatz(S, loc, level, cx, w, i) {
    const L = PS.Loc.get(loc);
    if (!L || !isNum(cx)) return null;
    level = level | 0;
    const [lo, hi] = stueck(L, level, cx);
    const blk = [];
    for (let k = 0; k < S.objects.length; k++) {
      const b = S.objects[k];
      if (b.held || (b.level | 0) !== level || locOf(b) !== L.id || !(POST_DING[b.type] || istKasten(b))) continue;
      blk.push(b.x - LUFT, b.x + typDef(b.type).w + LUFT);
    }
    const frei = (x) => {
      for (let k = 0; k < blk.length; k += 2) if (x < blk[k + 1] && x + w > blk[k]) return false;
      return typeof L.placeX !== 'function' || L.placeX(level, x, w) === x;
    };
    const x0 = Math.round(cx - w / 2), zuerst = i % 2 ? 1 : -1;
    for (let d = 0; d <= hi - lo; d++) {
      for (let s = 0; s < (d ? 2 : 1); s++) {
        const x = x0 + (s ? -zuerst : zuerst) * d;
        if (x >= lo && x + w <= hi && frei(x)) return x + w / 2;
      }
    }
    return null;
  }
  const freiNeben = (S, o, w, i) => freierPlatz(S, locOf(o), o.level | 0, rect(o).cx, w, i);
  // freie Ablage neben o, sonst wie bisher daneben (nichts geht verloren)
  const neben = (S, o, i, w) => { const cx = freiNeben(S, o, w, i); return cx == null ? nebenX(S, o, i, w) : cx; };
  // Kein Platz neben dem Briefkasten: die älteste Karte, die dort schon eine halbe Minute liegt, wandert an einen
  // Kühlschrank mit Platz (wie beim Aufräumen in tickSlow; nichts geht verloren). → true, wenn Platz frei wurde
  function platzMachen(S, mb) {
    const L = PS.Loc.of(mb), [lo, hi] = stueck(L, mb.level | 0, rect(mb).cx);
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== T_KARTE || o.held || locOf(o) !== locOf(mb) || (o.level | 0) !== (mb.level | 0) || !(o.state.t > 30)) continue;
      if (o.x >= lo && o.x < hi) return zumKuehlschrank(S, o);
    }
    return false;
  }

  // Post: Inhalt der Morgenpost, Briefkasten, holen
  function morgenMotiv(S) {
    const s = PS.Cal.season(S), list = [];
    for (let i = 0; i < MORGEN.length; i++) {
      const nur = MOTIVE[MORGEN[i]].nur;
      if (!nur || nur.indexOf(s) >= 0) list.push(MORGEN[i]);
    }
    return U.pick(list);
  }
  function paketUnterwegs(S) {
    const d = dat(S);
    for (const l of [d.kasten, d.unterwegs]) for (let i = 0; i < l.length; i++) if (l[i].k === 'paket') return true;
    return zaehle(S, T_PAKET, null) > 0;
  }
  function morgenPost(S) {
    const list = [{ k: 'karte', m: morgenMotiv(S), f: U.randi(0, 3) }];
    const art = einstellung('pakete', 'manchmal');
    const p = art === 'oft' ? TUNE.paketOft : art === 'manchmal' ? TUNE.paketManchmal : 0;
    if (p > 0 && !paketUnterwegs(S) && U.chance(p)) list.push({ k: 'paket', m: M.strand, f: U.randi(0, BAND.length - 1) });
    return list;
  }
  function faelligeAntworten(S, alle) {
    const d = dat(S), t = jetzt(S), out = [];
    for (let i = d.antworten.length - 1; i >= 0; i--) {
      const a = d.antworten[i];
      if (alle || a.due <= t) {
        const e = { k: 'karte', m: a.m, f: U.randi(0, 3) };
        if (empfaenger(a.von)) e.von = a.von;
        if (a.von === 'oma') e.mz = 1;
        out.unshift(e);
        d.antworten.splice(i, 1);
      }
    }
    return out;
  }

  // In den Briefkasten legen (ohne Botin); was nicht mehr passt, landet in rest (falls angegeben)
  function einlegen(S, list, mitFunkeln, rest) {
    const d = dat(S);
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const e = saneEintrag(list[i]);
      if (!e) continue;
      if (d.kasten.length >= MAX_KASTEN) { if (rest) rest.push(e); continue; }
      d.kasten.push(e);
      n++;
    }
    const mb = briefkasten(S);
    if (n && mb && mitFunkeln) {
      const r = rect(mb);
      puff(S, locOf(mb), 'sparkle', r.cx, r.y - 2, 5, { spread: 5 });
      sfx(S_EINWURF, { at: mb, volume: 0.7 });
    }
    return n;
  }

  // Post herausnehmen: c bekommt die erste Karte, der Rest hüpft nebeneinander vor den Kasten. Was dort keinen
  // freien Platz mehr findet, bleibt im Kasten (Fähnchen bleibt oben), bis Karten weggeräumt sind.
  function holen(S, mb, c) {
    const d = dat(S);
    mb = mb || briefkasten(S);
    if (!d.kasten.length) return 0;
    const list = d.kasten.splice(0, d.kasten.length);
    let n = 0, i = 0;
    const loc = mb ? locOf(mb) : c ? locOf(c) : heim();
    for (const e of list) {
      let ok = false;
      if (e.k === 'karte' && c && !c.item) {
        ok = PS.Sim.give(S, c, I_KARTE, { data: kartenDaten(e) }) === true;
        if (ok) { gesehen(S, e.m, c); fuehlt(S, c, 'gluecklich', 2); }
      }
      if (!ok) {
        const type = e.k === 'paket' ? T_PAKET : T_KARTE;
        const tw = typDef(type).w;
        const state = e.k === 'paket' ? { farbe: e.f } : kartenState(e.m, e.f, e.von);
        const level = mb ? mb.level | 0 : c ? c.level | 0 : 0;
        let cx;
        if (mb) {
          cx = freiNeben(S, mb, tw, i);
          if (cx == null && platzMachen(S, mb)) cx = freiNeben(S, mb, tw, i);
        } else {
          const x = c ? c.x : 40;
          cx = freierPlatz(S, loc, level, x, tw, i);
          if (cx == null) cx = x;
        }
        i++;
        ok = cx != null && !!hinlegen(S, type, loc, level, cx, state);
      }
      if (!ok) { d.kasten.push(e); continue; }
      n++;
      if (e.k === 'paket') d.zaehler.pakete++;
      else d.zaehler.karten++;
      if (e.mz === 1) muenzeVonOma(S, mb || c);
    }
    if (n) {
      if (mb) {
        const r = rect(mb);
        mb.state.open = 1.6;
        puff(S, loc, 'letter', r.cx, r.y + 2, 1, { vx: 8, vy: -30, life: 1.6 });
        sfx('letter', { at: mb });
      }
      if (c) { c.emote = { kind: 'happy', t: 0, dur: 1.0 }; PS.Sim.say(c, 'excited', 2); }
      PS.emit(E_GEHOLT, { S: S, o: mb || null, c: c || null, anzahl: n });
    } else if (mb) {
      // alles bleibt drin (kein Platz davor): der Kasten wackelt freundlich, die Post wartet
      mb.state.wiggle = 0.6;
      const r = rect(mb);
      puff(S, loc, 'sparkle', r.cx, r.y - 2, 2, { spread: 4 });
    }
    return n;
  }
  const kartenDaten = (e) => kartenState(e.m, e.f, e.von).itemData;

  function muenzeVonOma(S, at) {
    if (!PS.Wallet.enabled(S)) return;
    PS.Wallet.earn(S, 1, { at: at || null, why: ID });
    if (at && isNum(at.x)) {
      const y = isNum(at.y) ? at.y - 16 : rect(at).y;
      puff(S, locOf(at), 'sparkle', at.x + 4, y, 5, { spread: 4, color: C.yellow });
    }
  }

  // Postbotin: Objekt mit type.tick; o.x bleibt in der Welt, s.p darf darüber hinaus
  const BOTIN_W = 22, BOTIN_H = 32;
  function botinUnterwegs(S) { const o = finde(S, T_BOTIN); return !!(o && !o.state.weg); }

  // Postbotin losschicken. true: sie bringt die Post (kommt sie gerade, nimmt sie alles mit); false: die Post
  // liegt gleich im Kasten (kein addObject vor core-v2, oder sie fährt schon weg).
  function postBringen(S, list) {
    list = Array.isArray(list) ? list : morgenPost(S);
    const d = dat(S);
    const da = finde(S, T_BOTIN);
    if (da && !da.state.weg) {
      if (da.state.live && da.state.ph === 0) {
        const rest = [];
        for (let i = 0; i < list.length; i++) { const e = saneEintrag(list[i]); if (e && d.unterwegs.length < MAX_KASTEN) d.unterwegs.push(e); else if (e) rest.push(e); }
        if (rest.length) einlegen(S, rest, true);
        return true;
      }
      einlegen(S, list, true);
      return false;
    }
    const L = PS.Loc.get(heim());
    if (!L) { einlegen(S, list, true); return false; }
    // Ziel im Erdgeschoss draußen; Start am näheren Weltrand (so fährt sie nie durchs Haus)
    const zielX = botinZiel(S, L);
    const vonRechts = zielX > L.width / 2;
    const ziel = vonRechts ? zielX + 6 : zielX - BOTIN_W - 2;
    const p0 = vonRechts ? L.width + 24 : -BOTIN_W - 30;
    const o = PS.World.addObject(S, { type: T_BOTIN, loc: L.id, level: 0, x: platz(L, 0, p0, BOTIN_W), reason: ID });
    if (!o) { einlegen(S, list, true); return false; }
    const s = o.state;
    s.live = 1; s.p = p0; s.ziel = U.clamp(Math.round(ziel), 0, L.width - BOTIN_W); s.aus = vonRechts ? 1 : -1;
    s.dir = vonRechts ? -1 : 1; s.ph = 0; s.pt = 0; s.weg = 0;
    d.unterwegs = saneListe(list, MAX_KASTEN);
    return true;
  }

  // neben einem Briefkasten im Garten, sonst im Garten nächst der Haustür, mit Abstand zur Tür (ihr Hotspot bleibt
  // frei; ohne Briefkasten liegt die Post dort)
  function botinZiel(S, L) {
    const mb = briefkasten(S, L.id);
    if (mb && (mb.level | 0) === 0 && draussen(mb)) return rect(mb).cx;
    const fy = L.floorY(0) - 4, ex = L.entry && isNum(L.entry.x) ? L.entry.x : L.width - 30;
    for (let dx = 0; dx < L.width; dx += 4) {
      if (ex + dx < L.width && L.isOutdoor(ex + dx, fy)) return Math.min(L.width - 30, ex + dx + 30);
      if (ex - dx >= 0 && L.isOutdoor(ex - dx, fy)) return Math.max(30, ex - dx - 30);
    }
    return L.width - 30;
  }

  function ankunft(S, o) {
    const d = dat(S), mb = briefkasten(S, locOf(o));
    const list = d.unterwegs;
    d.unterwegs = [];
    sfx(S_KLINGEL, { at: o });
    let n = 0;
    if (mb && Math.abs(rect(mb).cx - (o.x + BOTIN_W / 2)) < 60) {
      const rest = [];
      n = einlegen(S, list, false, rest);
      const r = rect(mb);
      puff(S, locOf(mb), PT_KAERTCHEN, r.cx, r.y - 6, 1, { vx: 0, vy: 10, life: 0.6 });
      sfx(S_EINWURF, { at: mb, volume: 0.8 });
      for (let i = 0; i < rest.length; i++) if (ablegenVor(S, o, rest[i], i)) n++;
    } else {
      for (let i = 0; i < list.length; i++) if (ablegenVor(S, o, list[i], i)) n++;
    }
    // Familie in der Nähe winkt
    for (let i = 0; i < S.chars.length; i++) {
      const c = S.chars[i];
      if (locOf(c) === locOf(o) && Math.abs(c.x - o.x) < 140 && (c.mode === 'idle' || c.mode === 'walk')) c.emote = { kind: 'wave', t: 0, dur: 1.2 };
    }
    PS.emit(E_ANGEKOMMEN, { S: S, o: o, anzahl: n });
  }
  function ablegenVor(S, o, e, i) {
    e = saneEintrag(e);
    if (!e) return false;
    const type = e.k === 'paket' ? T_PAKET : T_KARTE;
    const state = e.k === 'paket' ? { farbe: e.f } : kartenState(e.m, e.f, e.von);
    const ok = !!hinlegen(S, type, locOf(o), o.level | 0, neben(S, o, i, typDef(type).w), state);
    if (ok && e.mz === 1) muenzeVonOma(S, o);
    return ok;
  }

  // o.x folgt s.p über PS.World.moveObject (K7/K16; nur wenn sich x ändert), vor der Ankunft, damit Briefkasten-
  // Abstand und Ablegeplatz von ihrem echten Halt aus gelten
  function botinTick(S, o, dt) {
    const s = o.state;
    if (!s.live || s.weg) return;
    const L = PS.Loc.of(o);
    s.pt += dt;
    let da = false;
    if (s.ph === 0) {
      const step = TUNE.tempo * dt, dx = s.ziel - s.p;
      if (Math.abs(dx) <= step) { s.p = s.ziel; s.ph = 1; s.pt = 0; da = true; } else { s.p += dx > 0 ? step : -step; s.dir = dx > 0 ? 1 : -1; }
    } else if (s.ph === 1) {
      if (s.pt >= TUNE.halt) { s.ph = 2; s.pt = 0; s.dir = s.aus; }
    } else {
      s.p += s.dir * TUNE.tempo * dt;
      if (s.p < -BOTIN_W - 34 || s.p > L.width + 30) s.weg = 1;
    }
    const x = platz(L, o.level | 0, s.p, BOTIN_W);
    if (x !== o.x) PS.World.moveObject(S, o.id, { x: x, reason: N('fahren') });
    if (da) ankunft(S, o);
  }

  // Karten: aufheben, anpinnen, einwerfen, Antwort
  function aufheben(S, c, o) {
    if (!c || !o || c.item) return false;
    const d = kd(o) || kartenState().itemData;
    if (PS.Sim.give(S, c, I_KARTE, { data: { m: d.m, f: d.f | 0 } }) !== true) return false;
    PS.World.removeObject(S, o.id, 'gegeben');
    return true;
  }

  function anpinnen(S, c, k) {
    if (!istKarte(c) || !istKuehl(k)) return false;
    const d = dat(S), data = c.itemData || {};
    const m = gueltig(data.m) ? data.m : M.strand;
    // voller Kühlschrank: die älteste Karte hüpft herunter (nichts geht verloren)
    let auf = 0, erste = -1;
    for (let i = 0; i < d.pinnwand.length; i++) if (d.pinnwand[i].o === k.id) { auf++; if (erste < 0) erste = i; }
    if (auf >= PINS_JE_KUEHLSCHRANK || d.pinnwand.length >= MAX_PINS) {
      const idx = auf >= PINS_JE_KUEHLSCHRANK ? erste : 0;
      const alt = d.pinnwand[idx];
      if (!hinlegen(S, T_KARTE, locOf(k), k.level | 0, neben(S, k, 1, 12), kartenState(alt.m, alt.f))) return false;
      d.pinnwand.splice(idx, 1);
    }
    PS.Sim.take(S, c);
    d.pinnwand.push({ o: k.id, m: m, f: data.f | 0 });
    const r = rect(k);
    puff(S, locOf(k), 'sparkle', r.x + r.w / 2, r.y + 16, 5, { spread: 6 });
    sfx(S_MAGNET, { at: k });
    c.emote = { kind: 'happy', t: 0, dur: 1.0 };
    fuehlt(S, c, 'stolz', 2);
    PS.emit(E_ANGEPINNT, { S: S, c: c, o: k, m: m });
    return true;
  }

  function antwortPlanen(S, c, an) {
    const d = dat(S);
    if (d.antworten.length >= MAX_ANTWORTEN) return;
    const std = PS.Cal.DAY_SECONDS * 0.7 / 12;
    const von = empfaenger(an) || (PS.Packs.api('grosseltern') ? 'oma' : null);
    d.antworten.push({ due: jetzt(S) + U.rand(TUNE.antwortMin, TUNE.antwortMax) * std, m: von === 'oma' ? M.oma_danke : M.danke, von });
  }

  // Figur steckt ihre Karte oder ihr Bild in den Briefkasten
  function einwerfen(S, c, an) {
    if (!versendbar(c) || (freundVon(an) && dat(S).antworten.length >= MAX_ANTWORTEN)) return false;
    const was = c.item, mb = briefkasten(S, locOf(c));
    PS.Sim.take(S, c);
    verschickt(S, c, mb, was, an);
    return true;
  }
  function verschickt(S, c, mb, was, an) {
    const d = dat(S);
    d.zaehler.gesendet++;
    antwortPlanen(S, c, an);
    const at = mb || c;
    if (at) {
      const r = mb ? rect(mb) : { cx: c.x, y: c.y - 20 };
      puff(S, locOf(at), PT_KAERTCHEN, r.cx, r.y - 4, 1, { vx: 0, vy: 14, life: 0.5 });
      puff(S, locOf(at), 'heart', r.cx, r.y - 6, 2, { vy: -14 });
      if (mb) mb.state.open = 1.4;
      sfx(S_EINWURF, { at: at });
    }
    if (c) { c.emote = { kind: 'happy', t: 0, dur: 1.2 }; PS.Sim.say(c, 'happy', 2); fuehlt(S, c, 'stolz', 2); }
    PS.emit(E_VERSCHICKT, { S: S, c: c || null, was: was, an: empfaenger(an) });
  }

  const freundPortraet = (S, von) => {
    const fr = PS.Packs.api('freunde');
    if (!freundVon(von) || !fr || !fr.freundeskinder) return null;
    const k = Number(von.slice(-1)), id = fr.freundId && fr.freundId(S, k);
    const live = id && PS.Sim.findChar(S, id);
    const f = fr.freundeskinder()[k];
    return live || (f && Object.assign({ dir: 1, id: von }, f)) || null;
  };
  function empfaengerTafel(S, c, mb) {
    const fr = PS.Packs.api('freunde');
    if (!fr || !fr.freundeskinder || !PS.UI || !PS.UI.panel) return null;
    const was = c.item;
    const senden = (st, von) => {
      const sender = PS.Sim.findChar(st, c.id), kasten = PS.Sim.findObj(st, mb.id);
      if (!sender || !kasten || sender.item !== was || !versendbar(sender) || locOf(sender) !== locOf(kasten)) return false;
      if (freundVon(von) && dat(st).antworten.length >= MAX_ANTWORTEN) return false;
      if (Math.abs(sender.x - rect(kasten).cx) < 40 && sender.level === kasten.level) return einwerfen(st, sender, von);
      return !!PS.Sim.walkTo(st, sender, kasten, { action: A_EINWERFEN, obj: kasten.id, fromUser: true, von });
    };
    const items = [{ id: ID + ':brief', draw(A, x, y, w, h) { motiv(PS.Packs.api('grosseltern') ? M.oma_danke : M.danke, x + (w >> 1) - 10, y + (h >> 1) - 6, 2, 0); },
      tap(st) { return senden(st, null); } }];
    for (let k = 0; k < fr.freundeskinder().length; k++) {
      const von = 'freund:' + k;
      items.push({ id: ID + ':' + von, draw(A, x, y, w, h) {
        const p = freundPortraet(S, von);
        if (p) A.drawHead(p, x + (w >> 1) - 5, y + (h >> 1) - 5, 10, 10, 'happy', p.look);
        A.icon(IC_KARTE, x + w - 13, y + 6);
      }, tap(st) { return senden(st, von); } });
    }
    return { id: ID + ':empfaenger', pack: ID, rows: 1, tabs: [{ icon: IC_KARTE, items }] };
  }

  // Päckchen: Überraschung aus dem Katalog (am liebsten Neues) oder eigenes Spielzeug. Nie etwas, das bei besuch
  // noch auf seinen Paketdienst wartet (Reiter „Neu“), und nichts im Katalog Ausgeblendetes (Dubletten).
  function geschenkWaehlen(S, o) {
    const L = PS.Loc.of(o), r = rect(o);
    const draussen = !!L.isOutdoor(r.cx, L.floorY(o.level | 0) - 4);
    const ein = opt('einrichten', 'besitzt'), bs = opt('besuch', 'gesperrt');
    const neu = [], alle = [];
    for (const n of Object.keys(PS.R.types)) {
      const t = PS.R.types[n];
      if (!t || !t.catalog || t.catalog.hidden || t.movable === false || t.wall || t.ceiling || t.portal || t.w > 26 || t.h > 30) continue;
      if (n === T_PAKET || n === T_BOTIN || n === T_KARTE || (bs && bs.gesperrt(S, n))) continue;
      const pl = t.place || 'beides';
      if (pl !== 'beides' && pl !== (draussen ? 'aussen' : 'innen')) continue;
      alle.push(n);
      if (!(ein && ein.besitzt(S, n)) && zaehle(S, n, null) === 0) neu.push(n);
    }
    if (neu.length) return U.pick(neu);
    if (alle.length && U.chance(0.5)) return U.pick(alle);
    const eigen = [PS.R.types['spielzeug:kreisel'] ? 'spielzeug:kreisel' : T_KREISEL, T_KUGEL, T_STAENDER]
      .filter((n) => !(bs && bs.gesperrt(S, n)));
    return eigen.length ? U.pick(eigen) : T_KREISEL;    // der eigene Kreisel steht nicht im Katalog
  }

  function oeffnen(S, o, c) {
    if (!o || o.type !== T_PAKET || o.state.auf) return null;
    const s = o.state, r = rect(o), loc = locOf(o);
    const g = geschenkWaehlen(S, o);
    const ein = opt('einrichten', 'aufstellen');
    let neu = null;
    if (ein) {
      if (typeof ein.schenken === 'function') ein.schenken(S, g);
      neu = ein.aufstellen(S, g, { loc: loc, level: o.level | 0, x: neben(S, o, 1, typDef(g).w) });
    }
    if (!neu) neu = hinlegen(S, g, loc, o.level | 0, neben(S, o, 1, typDef(g).w), null);
    // Ort ganz voll, auch nachdem addObject im Zuhause Kram in die Spielzeugkiste gelegt hat (plan/07 §4: nie still
    // scheitern): das Päckchen bleibt zu und zappelt, später noch einmal
    if (!neu) {
      s.wiggle = 0.8;
      sfx('tap', { at: o, volume: 0.6 });
      puff(S, loc, 'sparkle', r.cx, r.y - 2, 2, { spread: 4 });
      return null;
    }
    s.auf = 1;
    s.bis = S.time + 1.2;
    puff(S, loc, PT_SCHNIPSEL, r.cx, r.y + 2, 10, { spread: 6, vy: -50, g: 140, life: 1.4, floor: r.y + r.h });
    puff(S, loc, 'sparkle', r.cx, r.y, 6, { spread: 8 });
    sfx(S_AUF, { at: o });
    if (c) { c.emote = { kind: 'happy', t: 0, dur: 1.2 }; PS.Sim.say(c, 'excited', 3); }
    // alle in der Nähe freuen sich mit
    for (let i = 0; i < S.chars.length; i++) {
      const x = S.chars[i];
      if (locOf(x) === loc && Math.abs(x.x - r.cx) < 80) fuehlt(S, x, 'aufgeregt', 2);
    }
    PS.emit(E_GEOEFFNET, { S: S, o: o, inhalt: g, c: c || null });
    return g;
  }

  // Kartenständer: Karte herausnehmen (Antippen) bzw. selbst malen (Benutzen)
  function karteAusStaender(S, o) {
    const s = o.state;
    s.k = ((s.k | 0) + 1) % STAENDER_MOTIVE.length;
    if (zaehle(S, T_KARTE, locOf(o)) >= MAX_LOSE) return null;
    return hinlegen(S, T_KARTE, locOf(o), o.level | 0, neben(S, o, (s.k | 0) % 2, 12), kartenState(STAENDER_MOTIVE[s.k], (s.k | 0) % 4));
  }
  function selbstGemalt(S, c, o) {
    const f = U.randi(0, KINDERFARBEN.length - 1);
    const ok = !c.item && PS.Sim.give(S, c, I_KARTE, { data: { m: M.eigen, f: f } }) === true;
    if (!ok) hinlegen(S, T_KARTE, locOf(o), o.level | 0, neben(S, o, 0, 12), kartenState(M.eigen, f));
    puff(S, locOf(c), 'sparkle', c.x, c.y - 20, 5, { spread: 5, color: KINDERFARBEN[f] });
    fuehlt(S, c, 'stolz', 2);
    gesehen(S, M.eigen, c);
  }

  // HD: Bild je Typ (sprite(o, S, night) → Frame-Name), Teile im overlay (plan/04 §5.4). Kein Zufall.
  // Karte: Grundbild (zu oder hochgeklappt mit großer Karte), Motiv und Marke legt overlay darauf
  const spriteKarte = (o) => (o.state.open > 0 ? 'post:karte.offen' : 'post:karte');
  function overlayKarte(x, y, w, h, s, S, o) {
    const d = kd(o), m = d ? d.m : M.strand, f = d ? mod(d.f, KINDERFARBEN.length) : 0, mk = f % MARKE.length;
    bild(FR_MOTIV[m][f], x + 1, y + 2, 'oben');
    bild(FR_MARKE[mk], x + 8, y, 'oben');
    if (s.open > 0) {
      bild(FR_MOTIV_GROSS[m][f], x - 4, y - 17, 'oben'); bild(FR_MARKE_GROSS[mk], x + 8, y - 18, 'oben');
      const p = d && freundPortraet(S, d.von);
      if (p) { R(x - 4, y - 17, 11, 12, C.white); A.drawHead(p, x - 2, y - 15, 8, 8, 'happy', p.look); }
    }
  }
  // Päckchen: Bandfarbe, aufgerissen (Klappen ragen über den Rand, Anker-Slice); Zappeln über s.wiggle (paketTick)
  const spritePaket = (o) => (o.state.auf ? 'post:paeckchen.offen' : FR_PAKET[mod(o.state.farbe, BAND.length)]);
  // Kartenständer: Kärtchen-Stellung s.k, beim Drehen 6 Stellungen je Sekunde (Funkeln wechselt die Seite)
  const spriteStaender = (o, S) => (S.time < (o.state.bis || 0) ? FR_STAENDER_DREHT[mod(Math.floor(S.time * 6), 8)] : FR_STAENDER[mod(o.state.k, 8)]);
  // Kreisel: Farbe s.f, beim Drehen wandert der Lichtstreifen (10 je Sekunde); Eiern über s.wiggle (kreiselTick)
  function spriteKreisel(o, S) {
    const v = mod(o.state.f, KREISEL_A.length);
    return S.time < (o.state.bis || 0) ? FR_KREISEL_DREHT[v][mod(Math.floor(S.time * 10), 8)] : FR_KREISEL[v];
  }
  // Schneekugel: Häuschen oder Tanne, Glas nachts dunkel, Schneien 4 Bilder je Sekunde
  function spriteKugel(o, S, night) {
    const m = mod(o.state.motiv, 2), n = night ? 1 : 0;
    return S.time < (o.state.bis || 0) ? FR_KUGEL_SCHNEE[m][n][mod(Math.floor(S.time * 4), 4)] : FR_KUGEL[m][n];
  }
  // Postbotin: Bild zum Zustand (steht, hält, fährt hin/weg, winkt); null = nichts (weggefahren)
  function botinBild(s, S) {
    if (s.weg) return null;
    const up = mod(Math.floor(S.time * 4), 2), wink = S.time < (s.wink || 0);
    if (!s.live) return wink ? FR_BOTIN[1][up] : FR_BOTIN[0];
    if (s.ph === 1) return wink || s.pt > 0.6 ? FR_HALT[1][up] : FR_HALT[0];
    const l = s.ph === 0 ? FR_HIN : FR_WEG;
    return l[wink ? 1 : 0][mod(Math.floor(S.time * 8), 4)];
  }
  // Kern-Bildpfad auch beim Fahren (spriteOpts, hd-int): unterwegs steht sie bei s.p (dx = s.p − o.x, o.x ist auf
  // die Welt begrenzt) und schaut in s.dir (flip; das Bild hat keinen Anker-Slice, es spiegelt im eigenen Rechteck
  // wie drawBotin). Weggefahren: false (bewusst nichts).
  const spriteBotin = (o, S) => (o.state.weg ? false : botinBild(o.state, S));
  const BOTIN_LAGE = { flip: false, dx: 0 };
  function botinLage(o) {
    const s = o.state;
    BOTIN_LAGE.flip = (s.dir | 0) < 0;
    BOTIN_LAGE.dx = s.live && isNum(s.p) ? Math.round(s.p) - o.x : 0;
    return BOTIN_LAGE;
  }
  // Päckchen zappelt ab und zu (2 s alle 14 s), der Kreisel eiert in der letzten Sekunde: über das Wackeln des
  // Kerns (s.wiggle), so gilt es für Bild und draw gleich
  function paketTick(S, o) {
    const s = o.state;
    if (!s.auf && !o.held && Math.floor(S.time * 0.5 + o.x * 0.13) % 7 === 0 && !(s.wiggle >= 0.7)) s.wiggle = 0.7;
  }
  function kreiselTick(S, o) {
    const s = o.state, rest = (s.bis || 0) - S.time;
    if (rest > 0 && rest < 1 && !(s.wiggle >= 0.5)) s.wiggle = 0.5;
  }

  // Zeichnen der Typen (draw(x, y, w, h, s, S, o, night)); kein Zufall, ganze Pixel. Rückfall ohne Bilder (bis H3).
  function drawKarte(x, y, w, h, s, S, o) {
    const d = kd(o), m = d ? d.m : M.strand, f = d ? d.f | 0 : 0;
    R(x + 2, y + 9, 1, 1, C.woodDark); R(x + 9, y + 9, 1, 1, C.woodDark);
    box(x, y + 1, 12, 8, C.white);
    motiv(m, x + 1, y + 2, 1, f);
    R(x + 8, y, 4, 4, C.white); R(x + 9, y + 1, 2, 2, MARKE[f % MARKE.length]);
    if (s.open > 0) {
      const bx = x - 6, by = y - 19;
      box(bx, by, 24, 16, C.white);
      motiv(m, bx + 2, by + 2, 2, f);
      const p = d && freundPortraet(S, d.von);
      if (p) { R(bx + 2, by + 2, 11, 12, C.white); A.drawHead(p, bx + 4, by + 4, 8, 8, 'happy', p.look); }
      R(bx + 18, by + 1, 5, 5, C.white); R(bx + 19, by + 2, 3, 3, MARKE[f % MARKE.length]);
      R(bx + 15, by + 3, 3, 1, C.inkSoft); R(bx + 15, by + 5, 3, 1, C.inkSoft);
      P(x + 5, by + 16, C.ink); P(x + 6, by + 16, C.ink);
    }
  }

  function drawPaket(x, y, w, h, s, S) {
    const f = (s.farbe | 0) % BAND.length;
    if (s.auf && S.time >= s.bis) return;
    const bx = x;                                      // Zappeln: Wackeln des Kerns (paketTick)
    box(bx, y + 2, 14, 9, KARTON);
    R(bx + 1, y + 3, 12, 1, KARTON_L);
    R(bx + 1, y + 9, 12, 1, KARTON_D);
    if (s.auf) {  // Klappen auf
      R(bx - 2, y - 1, 4, 4, KARTON_L); R(bx - 2, y - 1, 1, 4, C.ink);
      R(bx + 12, y - 1, 4, 4, KARTON_L); R(bx + 15, y - 1, 1, 4, C.ink);
      R(bx + 2, y + 3, 10, 2, KARTON_D);
      return;
    }
    R(bx + 6, y + 2, 2, 9, BAND[f]); R(bx + 1, y + 6, 12, 1, BAND[f]);
    R(bx + 4, y, 2, 2, BAND[f]); R(bx + 8, y, 2, 2, BAND[f]); P(bx + 6, y + 1, BAND_D[f]); P(bx + 7, y + 1, BAND_D[f]);
    R(bx + 10, y + 7, 3, 3, C.white); P(bx + 11, y + 8, MARKE[f % MARKE.length]);
    P(bx + 2, y + 8, C.red); P(bx + 3, y + 8, C.red); P(bx + 2, y + 9, C.red);
  }

  function drawStaender(x, y, w, h, s, S) {
    const dreht = S.time < (s.bis || 0);
    const k = dreht ? Math.floor(S.time * 6) : s.k | 0;
    R(x + 3, y + h - 2, 8, 2, STAENDER); R(x + 4, y + h - 2, 6, 1, STAENDER_L);
    R(x + 6, y + 2, 2, h - 4, STAENDER); P(x + 6, y + 2, STAENDER_L);
    R(x + 5, y, 4, 2, C.red);
    for (let row = 0; row < 3; row++) {
      const yy = y + 3 + row * 7;
      R(x + 1, yy + 5, 12, 1, STAENDER);
      for (let col = 0; col < 2; col++) {
        const m = STAENDER_MOTIVE[(k + row * 2 + col) % STAENDER_MOTIVE.length];
        const xx = x + 1 + col * 7;
        R(xx, yy, 6, 5, C.ink);
        R(xx + 1, yy + 1, 4, 3, MOTIVE[m].bg);
        R(xx + 1, yy + 3, 4, 1, HAUPT[m]);
        P(xx + 3 + (row % 2), yy + 1, MOTIVE[m].r[9] === undefined ? C.red : MOTIVE[m].r[9]);
      }
    }
    if (dreht) P(x + (Math.floor(S.time * 6) % 2 ? 1 : 12), y + 1, C.white);
  }

  function drawKreisel(x, y, w, h, s, S) {
    const dreht = S.time < (s.bis || 0);
    const v = (s.f | 0) % KREISEL_A.length, a = KREISEL_A[v], b = KREISEL_B[v];
    const xx = x;                                      // Eiern: Wackeln des Kerns (kreiselTick)
    R(xx + 4, y, 2, 2, C.woodDark);
    R(xx + 1, y + 2, 8, 2, C.ink); R(xx + 2, y + 2, 6, 1, a);
    R(xx, y + 4, 10, 2, C.ink); R(xx + 1, y + 4, 8, 2, b);
    R(xx + 2, y + 6, 6, 2, C.ink); R(xx + 3, y + 6, 4, 1, a);
    R(xx + 4, y + 8, 2, 1, C.ink); P(xx + 4, y + 9, C.inkSoft); P(xx + 5, y + 9, C.inkSoft);
    // Drehen: ein heller Streifen wandert über den Körper (Bewegung statt Farbwechsel, 03 §3.4)
    const st = dreht ? Math.floor(S.time * 10) % 8 : 3;
    R(xx + 1 + st, y + 4, 1, 2, C.white);
    if (st > 0 && st < 7) P(xx + 1 + st, y + 2, KREISEL_L[v]);
  }

  function drawKugel(x, y, w, h, s, S, o, night) {
    const glas = night ? GLAS_N : GLAS;
    R(x + 2, y, 6, 1, C.ink); R(x + 1, y + 1, 8, 1, C.ink); R(x, y + 2, 10, 5, C.ink); R(x + 1, y + 7, 8, 1, C.ink);
    R(x + 2, y + 1, 6, 1, glas); R(x + 1, y + 2, 8, 5, glas); R(x + 2, y + 7, 6, 1, glas);
    // Häuschen oder Tanne im Glas
    if ((s.motiv | 0) % 2) { R(x + 4, y + 3, 2, 3, C.grassDark); P(x + 4, y + 2, C.grassDark); R(x + 3, y + 5, 4, 1, C.grassDark); }
    else { R(x + 3, y + 4, 4, 3, C.red); R(x + 3, y + 3, 4, 1, C.roof); P(x + 5, y + 5, C.lightWarm); }
    R(x + 1, y + 7, 8, 1, C.white);
    P(x + 2, y + 2, C.white);
    if (S.time < (s.bis || 0)) {
      for (let i = 0; i < 6; i++) {
        const fx = x + 1 + ((i * 3 + Math.floor(S.time * 2 + i * 0.7)) % 8);
        const fy = y + 1 + Math.floor((S.time * 3 + i * 1.3) % 6);
        P(fx, fy, C.white);
      }
    }
    box(x, y + 8, 10, 4, KUGEL_FUSS); R(x + 1, y + 9, 8, 1, KUGEL_FUSS_L);
  }

  // Postbotin mit gelbem Fahrrad; Fußlinie y + h, gespiegelt über Koordinaten
  let bD = 1, bX = 0, bG = 0;
  function RR(dx, dy, ww, hh, col) { R(bD > 0 ? bX + dx : bX - dx - ww + 1, bG + dy, ww, hh, col); }
  function drawBotin(x, y, w, h, s, S, o) {
    if (s.weg) return;
    const d = (s.dir | 0) < 0 ? -1 : 1;
    const base = x + (s.live ? Math.round(s.p) - o.x : 0);
    // HD: das ganze Bild in seinem Rechteck spiegeln (Achse base + 11,5 wie RR), Fußlinie y + h
    if (bild(botinBild(s, S), base, y + h, 'unten', d < 0)) return;
    const cx = base + 11, g = y + h;
    bD = d; bX = cx; bG = g;
    const faehrt = !!s.live && s.ph !== 1;
    const bob = faehrt ? Math.floor(S.time * 6) % 2 : 0;
    // Räder 7×7: Ring, Reifen, Nabe, Speiche
    const sp = faehrt ? Math.floor(S.time * 8) % 2 : 0;
    for (let k = 0; k < 2; k++) {
      const dx = k ? 3 : -10;
      RR(dx + 1, -7, 5, 7, C.ink); RR(dx, -6, 7, 5, C.ink);
      RR(dx + 1, -6, 5, 5, C.greyDark);
      RR(dx + 2, -5, 3, 3, C.greyLight);
      RR(dx + 3, sp ? -5 : -4, 1, sp ? 3 : 1, C.grey); RR(sp ? dx + 3 : dx + 2, -4, sp ? 1 : 3, 1, C.grey);
    }
    // Rahmen, Lenker, Sattel, Korb mit Post
    RR(-7, -4, 7, 1, GELB_D);
    RR(-3, -11, 1, 8, GELB); RR(-3, -9, 9, 1, GELB); RR(0, -6, 6, 1, GELB_D);
    RR(6, -11, 1, 7, GELB);
    RR(4, -13, 4, 1, C.greyDark);
    RR(-5, -12, 4, 1, C.ink);
    RR(7, -12, 5, 4, C.ink); RR(8, -11, 3, 2, KORB);
    if (!s.live || s.ph === 0) { RR(8, -14, 2, 3, C.white); RR(10, -13, 1, 2, C.pink); }
    // Beine treten
    RR(-4, -14 - bob, 5, 2, HOSE);
    if (sp) { RR(0, -12 - bob, 2, 6, HOSE); RR(0, -6, 3, 1, C.ink); } else { RR(-2, -12 - bob, 2, 5, HOSE); RR(-2, -7, 3, 1, C.ink); }
    // Körper mit Jacke und Posttasche
    RR(-5, -22 - bob, 8, 9, C.ink); RR(-4, -21 - bob, 6, 7, JACKE); RR(-4, -21 - bob, 6, 1, JACKE_L);
    RR(-3, -20 - bob, 1, 5, TASCHE_D);
    RR(-8, -17 - bob, 5, 5, C.ink); RR(-7, -16 - bob, 3, 3, TASCHE); P(d > 0 ? cx - 6 : cx + 6, g - 15 - bob, C.white);
    // Arme: einer am Lenker, der andere winkt beim Halt (2 Hz) oder nach dem Antippen
    RR(2, -20 - bob, 2, 2, JACKE); RR(3, -18 - bob, 1, 5, JACKE); RR(3, -14, 2, 1, HAUT_BOTIN);
    const winkt = (s.ph === 1 && s.pt > 0.6) || S.time < (s.wink || 0);
    if (winkt) {
      const up = Math.floor(S.time * 4) % 2;
      RR(-6, -28 - bob - up, 1, 7, JACKE); RR(-7, -30 - bob - up, 2, 2, HAUT_BOTIN);
    } else {
      RR(-6, -20 - bob, 1, 5, JACKE); RR(-6, -15 - bob, 1, 1, HAUT_BOTIN);
    }
    // Kopf (frontal wie alle Figuren), Mütze mit Schirm, Zopf
    const hy = -31 - bob;
    RR(-5, hy, 10, 9, C.ink); RR(-4, hy + 1, 8, 7, HAUT_BOTIN);
    RR(-5, hy - 1, 10, 3, MUETZE); RR(-4, hy - 2, 8, 1, MUETZE); RR(5, hy + 1, 3, 1, MUETZE_D); RR(0, hy - 1, 1, 1, C.yellow);
    RR(-4, hy + 1, 8, 1, HAAR_BOTIN); RR(-4, hy + 2, 1, 3, HAAR_BOTIN); RR(-7, hy + 3, 2, 3, HAAR_BOTIN);
    RR(-2, hy + 3, 1, 2, C.ink); RR(2, hy + 3, 1, 2, C.ink);
    RR(-3, hy + 5, 1, 1, C.cheek); RR(3, hy + 5, 1, 1, C.cheek);
    RR(0, hy + 6, 2, winkt ? 2 : 1, MUND);
  }

  // Antippen
  function tapKarte(S, o, r) {
    o.state.open = 1.6;
    sfx(S_KLAPPEN, { at: o });
    puff(S, locOf(o), 'sparkle', r.cx, r.y, 3, { spread: 5 });
    const d = kd(o);
    if (d) gesehen(S, d.m, { x: r.cx, y: r.y, loc: locOf(o) });
  }
  // Karte vom Kind auf den Briefkasten gezogen (beim Loslassen): sie geht auf die Reise. Laufzeitfelder o._h
  // (war getragen) und S._postWurf (verschickt wird im tick des Packs, nicht während der Kern Objekte durchläuft)
  function karteTick(S, o) {
    const war = o._h === true;
    o._h = !!o.held;
    if (!war || o.held) return;
    const r = rect(o);
    for (let i = 0; i < S.objects.length; i++) {
      const mb = S.objects[i];
      if (!istKasten(mb) || mb.held || locOf(mb) !== locOf(o) || (mb.level | 0) !== (o.level | 0)) continue;
      const q = rect(mb);
      if (r.cx >= q.x - 6 && r.cx <= q.x + q.w + 6) { (S._postWurf || (S._postWurf = [])).push([o.id, mb.id]); return; }
    }
  }
  function tick(S) {
    const l = S._postWurf;
    if (!l || !l.length) return;
    S._postWurf = null;
    for (let i = 0; i < l.length; i++) {
      const mb = PS.Sim.findObj(S, l[i][1]);
      if (PS.World.removeObject(S, l[i][0], 'verschickt')) verschickt(S, null, mb, I_KARTE);
    }
  }
  function tapPaket(S, o) {
    if (o.state.auf) { sfx('pop', { at: o }); return; }
    oeffnen(S, o, null);
  }
  function tapStaender(S, o, r) {
    o.state.bis = S.time + 1.4;
    sfx(S_DREHEN, { at: o });
    if (!karteAusStaender(S, o)) puff(S, locOf(o), 'sparkle', r.cx, r.y + 4, 3, { spread: 6 });
  }
  function tapKreisel(S, o, r) {
    o.state.bis = S.time + 3;
    sfx(S_KREISEL, { at: o });
    puff(S, locOf(o), 'star', r.cx, r.y, 1, { vy: -18 });
  }
  function tapKugel(S, o, r) {
    o.state.bis = S.time + 3;
    o.state.wiggle = 0.6;
    sfx(S_KUGEL, { at: o });
    puff(S, locOf(o), 'sparkle', r.cx, r.y - 2, 3, { spread: 4, color: C.white });
  }
  function tapBotin(S, o) {
    const s = o.state;
    s.wink = S.time + 1.4;
    sfx(S_KLINGEL, { at: o });
    const px = (s.live ? Math.round(s.p) : o.x) + 11;
    puff(S, locOf(o), 'heart', px, rect(o).y - 2, 1, { vy: -14 });
  }

  // Render-Schicht (vor der Nacht): Fähnchen und Karte am Briefkasten, Karten am Kühlschrank
  function drawKasten(A2, S, view) {
    const d = dat(S);
    if (!d) return;
    const viewLoc = (view && view.loc) || heim();
    const post = d.kasten.length > 0, pins = d.pinnwand.length > 0;
    if (!post && !pins) return;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.held || locOf(o) !== viewLoc) continue;
      if (post && KASTEN_TYP[o.type] === true && viewLoc === heim()) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y) + (o.fallY ? Math.round(o.fallY) : 0);
        const wv = Math.floor(S.time * 1.5) % 2;
        if (!bild('post:kasten.fahne', x + r.w, y - 5, 'oben')) {
          R(x + r.w, y - 5, 1, 8, C.ink); R(x + r.w + 1, y - 5, 4, 3, C.red); R(x + r.w + 1, y - 5, 4, 1, ROT_L);
        }
        const e = d.kasten[0];
        if (!bild(e.k === 'paket' ? 'post:kasten.paket' : FR_KASTEN_KARTE[e.m], x + 1, y - 3 + wv, 'oben')) {
          R(x + 1, y - 3 + wv, 6, 4, C.ink); R(x + 2, y - 2 + wv, 4, 2, e.k === 'paket' ? KARTON : C.white);
          P(x + 3, y - 2 + wv, e.k === 'paket' ? C.red : HAUPT[e.m]);
        }
      } else if (pins && KUEHL_TYP[o.type] === true && !(o.state.open > 0)) {
        const r = PS.Loc.of(o).objRect(o);
        let n = 0;
        for (let j = 0; j < d.pinnwand.length && n < PINS_JE_KUEHLSCHRANK; j++) {
          const p = d.pinnwand[j];
          if (p.o !== o.id) continue;
          const px = Math.round(r.x) + 2 + (n % 2) * 6, py = Math.round(r.y) + 13 + Math.floor(n / 2) * 5;
          if (!bild(FR_PIN[p.m], px, py, 'oben')) { R(px, py, 5, 4, C.ink); R(px + 1, py + 1, 3, 2, MOTIVE[p.m].bg); R(px + 1, py + 2, 3, 1, HAUPT[p.m]); }
          if (!bild(FR_MAGNET[n % MARKE.length], px + 2.5, py + 0.5)) P(px + 2, py, MARKE[n % MARKE.length]);
          n++;
        }
      }
    }
  }

  // Posen (Hand-Dinge zeichnet der Kern selbst an F.handR)
  const takt = (t, f) => Math.floor(t * f) % 2;
  // Arme [links, rechts] als feste Listen (keine Allokation je Bild)
  const ARME = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const arme = (l, r) => ARME[l * 2 + r];
  // Pose-Overlays: Bild pose.<pose>.over mit Pivot = Handpunkt (gespiegelt wie Hand-Dinge), sonst Rechtecke
  function karteInHand(c, F, name) {
    if (c.item === I_KARTE) return;
    const x = F.handR.x, y = F.handR.y;
    if (bild(name, x, y, null, c.dir < 0)) return;
    R(x - 1, y - 5, 6, 5, C.ink); R(x, y - 4, 4, 3, C.white); R(x, y - 2, 4, 1, C.blue); P(x + 3, y - 4, C.red);
  }
  const POSES = {
    [P_SCHAUEN]: { arms: () => ARME[1], face: 'happy', overlay(S, c, F) { karteInHand(c, F, 'pose.post:anschauen.over'); } },
    [P_MALEN]: {
      arms: (t) => arme(0, takt(t, 3)),
      overlay(S, c, F) {
        const x = F.handR.x, y = F.handR.y;
        if (bild('pose.post:malen.over', x, y, null, c.dir < 0)) return;
        R(x - 2, y + 1, 6, 4, C.ink); R(x - 1, y + 2, 4, 2, C.white); P(x, y + 2, C.red);
        R(x + 1, y - 3, 1, 3, C.orange); P(x + 1, y, C.ink);
      },
      fx: { every: 1.6, run(S, c) { sfx(S_STIFT, { at: c, volume: 0.6 }); } },
    },
    [P_EINWERFEN]: { arms: () => ARME[1], face: 'happy' },
    [P_PINNEN]: { arms: (t) => arme(0, t % 1 < 0.6 ? 1 : 0), face: 'happy', overlay(S, c, F) { karteInHand(c, F, 'pose.post:anpinnen.over'); } },
    [P_AUSPACKEN]: { arms: (t) => arme(takt(t, 4), 1 - takt(t, 4)), face: 'wow',
      fx: { every: 0.8, run(S, c, o) { if (o) puff(S, locOf(o), PT_SCHNIPSEL, c.x, c.y - 6, 2, { vy: -30, g: 120, life: 1, floor: c.y }); } } },
    [P_KREISELN]: { sitting: true, arms: (t) => arme(takt(t, 2), 1 - takt(t, 2)), face: 'happy',
      fx: { every: 1.2, run(S, c, o) { if (o) { o.state.bis = S.time + 2; puff(S, locOf(o), 'star', c.x, c.y - 14, 1, { vy: -16 }); } } } },
    [P_SCHUETTELN]: { arms: (t) => arme(takt(t, 2), takt(t, 2)), face: 'happy',
      fx: { every: 1.4, run(S, c, o) { if (o) { o.state.bis = S.time + 2; if (U.chance(0.5)) sfx(S_KUGEL, { at: o, volume: 0.5 }); } } } },
  };

  // Töne (03 §4.2: Höhepunkt ≤ 0,20, Klick ≤ 0,25; Energie 150–3000 Hz, weiche Einsätze)
  const SOUNDS = {
    [S_KLINGEL](A2, c, d, t, p, v) {
      let e = t;
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.16;
        A2.T(c, d, s, { f: 2093 * p, a: 0.003, r: 0.3, v: 0.07 * v });
        e = A2.T(c, d, s, { f: 2637 * p, a: 0.002, r: 0.14, v: 0.03 * v });
      }
      return Math.max(e, t + 0.46);
    },
    [S_EINWURF](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'bandpass', f: 2200 * p, f2: 900 * p, gl: 0.14, q: 1.2, a: 0.004, r: 0.14, v: 0.22 * v });
      return A2.T(c, d, t + 0.14, { w: 'triangle', f: 240 * p, f2: 170 * p, gl: 0.06, a: 0.003, r: 0.1, v: 0.16 * v });
    },
    [S_KLAPPEN](A2, c, d, t, p, v) {
      return A2.N(c, d, t, { ft: 'bandpass', f: 2600 * p, q: 1.4, a: 0.003, r: 0.08, v: 0.2 * v });
    },
    [S_AUF](A2, c, d, t, p, v) {
      A2.N(c, d, t, { ft: 'bandpass', f: 1100 * p, f2: 2600 * p, gl: 0.2, q: 1, a: 0.004, h: 0.1, r: 0.1, v: 0.22 * v });
      let e = t;
      const tone = [523, 659, 784, 1047];
      for (let i = 0; i < tone.length; i++) e = A2.T(c, d, t + 0.24 + i * 0.07, { f: tone[i] * p, a: 0.004, r: 0.22, v: 0.07 * v });
      return e;
    },
    [S_MAGNET](A2, c, d, t, p, v) {
      A2.T(c, d, t, { w: 'triangle', f: 880 * p, a: 0.002, r: 0.05, v: 0.14 * v });
      return A2.T(c, d, t + 0.03, { f: 1319 * p, a: 0.003, r: 0.25, v: 0.05 * v });
    },
    [S_DREHEN](A2, c, d, t, p, v) {
      let e = t;
      for (let i = 0; i < 5; i++) e = A2.N(c, d, t + i * 0.07, { ft: 'bandpass', f: (2600 - i * 120) * p, q: 2, a: 0.003, r: 0.03, v: 0.12 * v });
      return e;
    },
    [S_KREISEL](A2, c, d, t, p, v) {
      return A2.T(c, d, t, { w: 'triangle', f: 520 * p, f2: 700 * p, gl: 0.8, vib: [9, 10], a: 0.06, h: 0.5, r: 0.35, v: 0.06 * v });
    },
    [S_KUGEL](A2, c, d, t, p, v) {
      const tone = [1568, 1319, 1175, 1047, 880];
      let e = t;
      for (let i = 0; i < tone.length; i++) e = A2.T(c, d, t + i * 0.09, { f: tone[i] * p, a: 0.004, r: 0.4, v: 0.04 * v });
      return e;
    },
    [S_STIFT](A2, c, d, t, p, v) {
      return A2.N(c, d, t, { ft: 'bandpass', f: 2800 * p, q: 2, trem: [14, 0.6], a: 0.02, h: 0.3, r: 0.1, v: 0.09 * v });
    },
  };

  // dinge-5: Post holt nur, wer beim Briefkasten wohnt (Zuhause in seiner Ortsgruppe); Gäste haben kein Zuhause hier
  function wohntDa(c, mb) {
    const h = PS.Life.homeOf(c);
    return h != null && PS.Loc.groupOf(h) === PS.Loc.groupOf(locOf(mb));
  }
  // Geht ein Gast mit einer Postkarte in der Hand (Ablage), kommt die Karte ins Album statt mit ihm zu verschwinden
  // (wie insAlbum: das Motiv zählt eins mehr; Ablage-Gäste können verdrängt werden, dann wäre sie ganz weg)
  function karteVomGast(S, rec) {
    if (!isObj(rec) || rec.item !== I_KARTE) return false;
    const h = PS.Life.homeOf(rec);
    if (h != null && PS.Loc.groupOf(h) === PS.Loc.groupOf(heim())) return false;   // Familie behält ihre Karte
    const m = isObj(rec.itemData) && gueltig(rec.itemData.m) ? rec.itemData.m : M.strand, d = dat(S), id = MOTIVE[m].id;
    d.sammlung[id] = Math.min(MAX_SAMMLUNG, (d.sammlung[id] | 0) + 1);
    gesehen(S, m, null);
    rec.item = null;
    rec.itemData = null;
    return true;
  }

  // Aktionen (eigene nur für Handlungen ohne passendes Möbel-use, 02 §4.7)
  // Hingehen, kurz in einer Pose stehen, dann tun (gemeinsamer Ablauf der Aktionen am Objekt)
  function amObjekt(id, pose, dur, tun) {
    return {
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && PS.Sim.walkTo(S, c, o, { action: id, obj: o.id, fromUser: !!plan.fromUser });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: dur, pose: pose, action: id, data: { obj: goal.obj, kind: !!goal.fromUser, von: goal.von } }); },
      done(S, c, data, interrupted) { const o = !interrupted && PS.Sim.findObj(S, data.obj); if (o) tun(S, c, o, data); },
    };
  }
  const ACTIONS = {
    [A_HOLEN]: Object.assign({  // Post holen, wenn das Fähnchen oben ist
      band: 'routine', stages: GROSS, cooldown: 90,
      plan(S, c, ctx) {
        if (!dat(S).kasten.length || c.item || (ctx.phase !== 'morgen' && ctx.phase !== 'tag')) return null;
        const mb = ctx.nearest(c, istKasten, { free: false });
        if (!mb || !wohntDa(c, mb)) return null;          // dinge-5: Gäste leeren den Kasten der Familie nicht
        // nur Päckchen drin und kein Platz davor: Hingehen brächte nichts (es bleibt im Kasten)
        if (!dat(S).kasten.some((e) => e.k === 'karte') && freiNeben(S, mb, typDef(T_PAKET).w, 0) == null) return null;
        return { score: 38, target: mb.id };
      },
    }, amObjekt(A_HOLEN, P_EINWERFEN, 1.2, (S, c, o) => holen(S, o, c))),
    [A_PINNEN]: Object.assign({  // Postkarte an den Kühlschrank
      band: 'wunsch', stages: LAUFEN, cooldown: 40,
      plan(S, c, ctx) {
        if (!istKarte(c) || eigeneKarte(c)) return null;
        const d = dat(S);                                     // voller Kühlschrank: nur noch, wenn das Kind es will
        const k = ctx.nearest(c, (o) => istKuehl(o) && d.pinnwand.filter((p) => p.o === o.id).length < PINS_JE_KUEHLSCHRANK, { free: false });
        return k ? { score: 30, target: k.id } : null;
      },
    }, amObjekt(A_PINNEN, P_PINNEN, 1.4, anpinnen)),
    // Verschicken: von selbst nur die am Kartenständer gemalte Karte; ein gemaltes Bild nur, wenn das Kind es
    // auslöst (Briefkasten mit ausgewählter Figur antippen, fromUser), nie von selbst (Entscheidung 18)
    [A_EINWERFEN]: Object.assign({
      band: 'wunsch', stages: GROSS, cooldown: 40,
      plan(S, c, ctx) {
        if (!eigeneKarte(c)) return null;
        const mb = ctx.nearest(c, istKasten, { free: false });
        return mb ? { score: 34, target: mb.id } : null;
      },
    }, amObjekt(A_EINWERFEN, P_EINWERFEN, 1.2, (S, c, o, data) => { if (data.kind || eigeneKarte(c)) einwerfen(S, c, data.von); })),
    // Karte zeigen (auch im Miteinander-Rad)
    [A_ZEIGEN]: {
      band: 'wunsch', stages: GROSS, cooldown: 60,
      ring: { icon: IC_KARTE, on: 'char', minHerzen: 0, when(S, a) { return istKarte(a); } },
      plan(S, c, ctx) {
        if (!istKarte(c)) return null;
        const chars = ctx.chars || [];
        let best = null, bd = 1e9;
        for (let i = 0; i < chars.length; i++) {
          const b = chars[i];
          if (b === c || b.level !== c.level || (b.mode !== 'idle' && b.mode !== 'walk')) continue;
          const dd = Math.abs(b.x - c.x);
          if (dd < 120 && dd < bd) { bd = dd; best = b; }
        }
        return best ? { score: 16, target: best.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        if (!b || !istKarte(c)) return false;
        const seite = c.x <= b.x ? -10 : 10;
        return PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x: b.x + seite }, { action: A_ZEIGEN, b: b.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 2.5, pose: P_SCHAUEN, action: A_ZEIGEN, data: { b: goal.b } }); },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        const b = PS.Sim.findChar(S, data.b);
        if (!b) return;
        b.emote = { kind: 'happy', t: 0, dur: 1.2 };
        puff(S, locOf(c), 'heart', (c.x + b.x) / 2, c.y - 26, 2, { vy: -14 });
        PS.Life.bump(S, c.id, b.id, 2);
        fuehlt(S, c, 'gluecklich', 2); fuehlt(S, b, 'gluecklich', 2);
        if (c.itemData) gesehen(S, c.itemData.m, b);
      },
    },
  };

  // Morgenrunde und Antworten (1× je Spielsekunde)
  function tickSlow(S) {
    const d = dat(S), day = PS.Cal.day(S);
    const runde = einstellung('runde', 'werktags');
    if (d.tag !== day) {
      d.tag = day;
      d.runde = null;
      if (runde === 'taeglich' || (runde === 'werktags' && PS.Cal.isWorkday(S))) d.runde = { um: PS.Cal.at(S, 8, U.randi(0, 90)), los: false };
    }
    const tag = tagsueber(S);
    if (d.runde && !d.runde.los && tag && S.clock >= d.runde.um) {
      d.runde.los = true;
      postBringen(S, morgenPost(S).concat(faelligeAntworten(S, false)));
    }
    // fällige Antworten: werktags extra vorbeiradeln, sonst funkelnd in den Kasten
    if (d.antworten.length && tag && !botinUnterwegs(S)) {
      let faellig = false;
      for (let i = 0; i < d.antworten.length; i++) if (d.antworten[i].due <= jetzt(S)) faellig = true;
      if (faellig) {
        const list = faelligeAntworten(S, false);
        const mitBotin = runde === 'taeglich' || (runde === 'werktags' && PS.Cal.isWorkday(S));
        if (mitBotin) postBringen(S, list);
        else einlegen(S, list, true);
      for (let i = 0; i < list.length; i++) { d.zaehler.antworten++; PS.emit(E_ANTWORT, { S: S, m: list[i].m, von: list[i].von || null }); }
      }
    }
    // Flug ins Album vorbei: Laufzeit-Einträge weg
    const fl = S._postFlug;
    if (fl && fl.length) S._postFlug = fl.filter((x) => S.time - x.t < FLUG_DAUER && S.time >= x.t);
    // Aufräumen: ausgepackte Kartons und die weggefahrene Postbotin
    let weg = null;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if ((o.type === T_PAKET && o.state.auf && S.time >= o.state.bis) || (o.type === T_BOTIN && o.state.weg)) (weg || (weg = [])).push(o);
    }
    if (weg) {
      for (const o of weg) {
        if (o.type === T_PAKET) { const r = rect(o); puff(S, locOf(o), 'sparkle', r.cx, r.y + 4, 4, { spread: 6 }); }
        PS.World.removeObject(S, o.id);
      }
    }
    // Höchstens 3 Karten im Garten: die älteste, die schon eine halbe Minute liegt, wandert an einen Kühlschrank
    // mit Platz (nichts geht verloren)
    let n = 0, alt = null;
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (o.type !== T_KARTE || o.held || locOf(o) !== heim() || !draussen(o)) continue;
      if (!alt && o.state.t > 30) alt = o;
      n++;
    }
    if (n > MAX_GARTEN && alt) zumKuehlschrank(S, alt);
  }
  function draussen(o) {
    const L = PS.Loc.of(o), r = rect(o);
    return !!L.isOutdoor(r.cx, L.floorY(o.level | 0) - 4);
  }
  function zumKuehlschrank(S, o) {
    const d = dat(S), m = kd(o) || kartenState().itemData;
    if (d.pinnwand.length >= MAX_PINS) return false;
    let k = null;
    for (let i = 0; i < S.objects.length && !k; i++) {
      const x = S.objects[i];
      if (!istKuehl(x) || x.held || locOf(x) !== locOf(o)) continue;
      let auf = 0;
      for (let j = 0; j < d.pinnwand.length; j++) if (d.pinnwand[j].o === x.id) auf++;
      if (auf < PINS_JE_KUEHLSCHRANK) k = x;
    }
    if (!k) return false;
    const r = rect(o), q = rect(k);
    puff(S, locOf(o), 'sparkle', r.cx, r.y, 4, { spread: 5 });
    PS.World.removeObject(S, o.id, 'angepinnt');
    d.pinnwand.push({ o: k.id, m: m.m, f: m.f | 0 });
    puff(S, locOf(k), 'sparkle', q.cx, q.y + 16, 4, { spread: 6 });
    return true;
  }

  // Aufräumen (plan/07 §2): lose Karten ins Album, die Sammlung führt post selbst (auch ohne album)
  const belegt = (o) => !!(o.occ && o.occ.some(Boolean));
  const zuhause = (loc) => PS.Loc.groupOf(loc) === PS.Loc.groupOf(heim());
  const lose = (o) => o.type === T_KARTE && !o.held && o.fallY == null && !belegt(o);
  /** Am Filter 'aufraeumen' des Kerns: Postkarten sind kein Kistenkram (post räumt sie selbst ins Album). */
  function filterAufraeumen(v, e) { return e && e.o && e.o.type === T_KARTE ? false : v; }
  /** Karte ins Album: Objekt weg, Motiv zählt eins mehr; ist der Ort zu sehen, fliegt sie funkelnd nach oben. */
  function insAlbum(S, o) {
    if (!o || o.type !== T_KARTE || o.held) return false;
    const d = dat(S), k = kd(o), m = k ? k.m : M.strand, f = k ? mod(k.f, KINDERFARBEN.length) : 0;
    const loc = locOf(o), r = rect(o), y = r.y + (o.fallY ? o.fallY : 0);
    if (!PS.World.removeObject(S, o.id, 'album')) return false;
    const id = MOTIVE[m].id;
    d.sammlung[id] = Math.min(MAX_SAMMLUNG, (d.sammlung[id] | 0) + 1);
    if (PS.Sim.isVisible(S, loc)) {
      const l = S._postFlug || (S._postFlug = []);
      if (l.length < MAX_FLUG) l.push({ loc: loc, x: r.x, y: y, m: m, f: f, t: S.time });
      puff(S, loc, 'sparkle', r.cx, y, 5, { spread: 5, vy: -34, life: 1.4 });
    }
    return true;
  }
  /**
   * Wie morgens: die 2 neuesten losen Karten im Zuhause bleiben, alle anderen kommen ins Album. opts.alle (Elternmenü):
   * alle losen Karten. → Anzahl
   */
  function aufraeumen(S, opts) {
    const bleiben = opts && opts.alle ? 0 : BLEIBEN_ZUHAUSE;
    const heimKarten = [], weg = [];
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (!lose(o)) continue;
      if (zuhause(locOf(o))) heimKarten.push(o); else weg.push(o);
    }
    for (let i = 0; i < heimKarten.length - bleiben; i++) weg.push(heimKarten[i]);   // S.objects = Alter
    let n = 0, zu = false;
    for (const o of weg) {
      const loc = locOf(o);
      if (insAlbum(S, o)) { n++; zu = zu || PS.Sim.isVisible(S, loc); }
    }
    if (n && zu) sfx('pop', { volume: 0.5 });
    return n;
  }
  /** Karte aus dem Album: hüpft an at (Bildmitte) heraus, eine weniger in der Sammlung. → Karte|null */
  function karteRaus(S, motivId, at) {
    const d = dat(S), m = typeof motivId === 'number' ? motivId : M[motivId];
    if (!gueltig(m)) return null;
    const id = MOTIVE[m].id;
    if (!(d.sammlung[id] > 0)) return null;
    at = at || PS.UI.center();
    // im vollen Zuhause macht addObject selbst Platz (Spielzeugkiste)
    const o = hinlegen(S, T_KARTE, at.loc, at.level | 0, at.x, kartenState(m, U.randi(0, 3)));
    if (!o) return null;
    if (--d.sammlung[id] <= 0) delete d.sammlung[id];
    o.fallV = -90;
    sfx('pop', { at: o, volume: 0.7 });
    return o;
  }

  // Album-Seite „Postkarten“: je gesammeltem Motiv eine Kachel (Karte; ab 2 Stapel und Perlen statt Ziffern)
  const FR_SAMMEL = 'post:sammelkarte', FR_SAMMEL_HINTEN = 'post:sammelkarte.hinten', FR_SAMMEL_LEER = 'post:sammelkarte.leer';
  const FR_PERLE = ['rot', 'gelb', 'blau', 'gruen', 'lila'].map((n) => 'post:sammelkarte.perle.' + n);
  function sammelKarte(m, n, x, y, w) {
    const cx = x + ((w - 36) >> 1), cy = y + 9;
    for (let k = Math.min(2, n - 1); k >= 1; k--) {
      if (!bild(FR_SAMMEL_HINTEN, cx + k * 3, cy - k * 3, 'oben')) box(cx + k * 3, cy - k * 3, 30, 20, C.white);
    }
    if (!bild(FR_SAMMEL, cx, cy, 'oben')) box(cx, cy, 30, 20, C.white);
    if (!bild(FR_MOTIV_GROSS[m][0], cx + 2, cy + 4, 'oben')) motiv(m, cx + 2, cy + 4, 2, 0);
    if (!bild(FR_MARKE[m % MARKE.length], cx + 24, cy + 2, 'oben')) R(cx + 24, cy + 2, 4, 4, MARKE[m % MARKE.length]);
    if (n < 2) return;
    const k = Math.min(5, n), x0 = x + (w >> 1) - ((k * 5 - 1) >> 1);
    for (let i = 0; i < k; i++) if (!bild(FR_PERLE[i], x0 + i * 5, y + 34, 'oben')) box(x0 + i * 5, y + 34, 4, 4, KINDERFARBEN[i]);
  }
  function albumKacheln(S) {
    const out = [];
    for (let i = 0; i < MOTIVE.length; i++) {
      const id = MOTIVE[i].id, m = i;
      if (!(dat(S).sammlung[id] > 0)) continue;
      out.push({
        id: N('sammel-' + id),
        draw(A2, x, y, w) { const d = PS.state && dat(PS.state); sammelKarte(m, d ? d.sammlung[id] | 0 : 1, x, y, w); },
        tap(S2, at) { return !!karteRaus(S2 || PS.state, id, at); },   // kein Platz: die Kachel wackelt
      });
    }
    if (!out.length) {
      out.push({ id: N('sammel-leer'), tap() { return false; },
        draw(A2, x, y, w) { if (!bild(FR_SAMMEL_LEER, x + ((w - 30) >> 1), y + 12, 'oben')) box(x + ((w - 30) >> 1), y + 12, 30, 20, '#ddd8e6', '#a9a3b8'); } });
    }
    return out;
  }
  // Render-Schicht: Karten auf dem Weg ins Album steigen funkelnd auf und verblassen (nur Laufzeit S._postFlug)
  function drawFlug(A2, S, view) {
    const l = S._postFlug;
    if (!l || !l.length) return;
    const g = A.g(), loc = (view && view.loc) || heim();
    for (let i = 0; i < l.length; i++) {
      const e = l[i], u = (S.time - e.t) / FLUG_DAUER;
      if (e.loc !== loc || u < 0 || u >= 1) continue;
      const k = u * u * (3 - 2 * u);
      const x = Math.round((e.x + Math.sin(u * 8) * 2) * 2) / 2, y = Math.round((e.y - 6 - 46 * k) * 2) / 2;
      g.globalAlpha = u > 0.6 ? Math.max(0, 1 - (u - 0.6) / 0.4) : 1;
      if (!bild('post:karte', x, y, 'oben')) { R(x, y, 12, 9, C.ink); R(x + 1, y + 1, 10, 7, C.white); }
      bild(FR_MOTIV[e.m][e.f], x + 1, y + 2, 'oben');
      bild(FR_MARKE[e.f % MARKE.length], x + 8, y, 'oben');
      const t = Math.floor(S.time * 8) % 2;
      R(x - 2 + t, y + 1, 1, 1, C.yellow); R(x + 13 - t, y + 4, 1, 1, C.white); R(x + 5, y - 3 + t, 1, 1, C.yellow);
    }
    g.globalAlpha = 1;
  }

  // Ereignisse
  const ON = {
    // Morgens: lose Karten ins Album (plan/07 §2)
    dayStart(e) { aufraeumen(e.S); },
    activated() {
      typenMerken();
      const as = opt('album', 'seite');
      if (as) as.seite({ id: N('postkarten'), icon: IC_KARTE, items: albumKacheln });
      const al = opt('album', 'registriere');
      if (!al) return;
      for (let i = 0; i < MOTIVE.length; i++) {
        const m = i;
        al.registriere({ id: N('motiv_' + MOTIVE[i].id), draw(x, y, grau) {
          if (bild(grau ? 'post:album.grau' : FR_ALBUM[m], x, y, 'oben')) return;
          if (grau) { box(x, y, 12, 8, '#ddd8e6', '#a9a3b8'); return; }
          box(x, y, 12, 8, C.white); motiv(m, x + 1, y + 1, 1, 0);
        } });
      }
    },
    // Briefkasten antippen: Post springt heraus; ausgewählte Figur mit Karte/Bild: einwerfen
    objectTapped(e) {
      const S = e.S, o = e.o;
      if (istKasten(o)) {
        const sel = S.selectedId ? PS.Sim.findChar(S, S.selectedId) : null;
        if (sel && versendbar(sel) && locOf(sel) === locOf(o)) {
          const tafel = empfaengerTafel(S, sel, o);
          if (tafel) { PS.UI.panel.open(tafel); return; }
          if (PS.Sim.Autonomy.runAction(S, sel, A_EINWERFEN, o.id, { fromUser: true })) return;
          if (Math.abs(sel.x - rect(o).cx) < 40 && sel.level === o.level) { einwerfen(S, sel); return; }
        }
        if (dat(S).kasten.length) holen(S, o, null);
      } else if (istKuehl(o)) {
        const d = dat(S), r = rect(o);
        for (let i = 0; i < d.pinnwand.length; i++) {
          if (d.pinnwand[i].o === o.id) { puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y + 18, 3, { spread: 6 }); break; }
        }
      }
    },
    // Karte auf die Spielzeugkiste gezogen (Kern, übernehmbar): sie fliegt gleich funkelnd ins Album, von der Stelle,
    // an der das Kind sie losgelassen hat
    kisteDrauf(e) {
      const S = e.S, o = e.o, box = e.box;
      if (e.handled || !o || o.type !== T_KARTE || !box) return;
      const L = PS.Loc.of(box), war = { held: o.held, level: o.level, fallY: o.fallY, heldY: o.heldY };
      const floor = L.floorY(box.level);
      o.level = box.level;
      o.fallY = typeof o.heldY === 'number' ? Math.min(0, o.heldY - floor) : null;
      o.held = false;
      if (insAlbum(S, o)) { e.handled = true; return; }
      Object.assign(o, war);
    },
    // Figur mit Karte oder Bild auf den Briefkasten fallen lassen (übernehmbar; das Kind löst es aus)
    charDropped(e) {
      if (e.handled || !versendbar(e.c) || !istKasten(e.onObject)) return;
      e.handled = true;
      const tafel = empfaengerTafel(e.S, e.c, e.onObject);
      if (tafel) { PS.UI.panel.open(tafel); return; }
      einwerfen(e.S, e.c);
    },
    // dinge-5: Gast geht mit Karte in die Ablage → die Karte kommt ins Album (Sammlung)
    charAway(e) { if (e && e.S && dat(e.S)) karteVomGast(e.S, e.rec); },
    // Figur mit Postkarte am Kühlschrank: Karte kommt an die Tür
    objectUseStart(e) {
      if (e.c && istKarte(e.c) && istKuehl(e.o)) anpinnen(e.S, e.c, e.o);
    },
    // Karte in der Hand (auch vom Kern über o.state.itemData): Motiv fürs Album merken; ohne Motiv ein Strandbild
    itemGiven(e) {
      const c = e.to;
      if (!c || e.item !== I_KARTE) return;
      if (!isObj(c.itemData) || !gueltig(c.itemData.m)) c.itemData = kartenState().itemData;
      gesehen(e.S, c.itemData.m, c);
    },
  };

  // Typen
  const TYPES = {
    [T_BOTIN]: {
      w: BOTIN_W, h: BOTIN_H, movable: false, place: 'aussen', layer: PS.LAYER.SMALL, tags: ['post'],
      state: { live: 0, p: 0, dir: 1, ziel: 0, aus: -1, ph: 0, pt: 0, weg: 0, wink: 0 },
      persist: ['live', 'p', 'dir', 'ziel', 'aus', 'ph', 'pt', 'weg'], resetOnLoad: { wink: 0 },
      sprite: spriteBotin, spriteOpts: botinLage, draw: drawBotin, tap: tapBotin, tick: botinTick,
    },
    [T_KARTE]: {
      w: 12, h: 10, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['ding', 'post', 'karte', 'deko'], item: I_KARTE,
      state: { itemData: null }, persist: ['itemData'],
      sprite: spriteKarte, overlay: overlayKarte, draw: drawKarte, tap: tapKarte, tick: karteTick,
      use: {
        ads: { fun: 10 }, dur: 3, pose: P_SCHAUEN, slots: [6], stages: LAUFEN, sfx: S_KLAPPEN,
        appeal() { return 1.2; },
        end(S, c, o, interrupted) {
          if (interrupted) return;
          const d = kd(o);
          if (d) gesehen(S, d.m, c);
          fuehlt(S, c, 'gluecklich', 2);
          puff(S, locOf(o), 'heart', c.x, c.y - 26, 1, { vy: -14 });
          aufheben(S, c, o);
        },
      },
    },
    [T_PAKET]: {
      w: 14, h: 11, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['post', 'paket', 'ueberraschung'],
      state: { farbe: 0, auf: 0, bis: 0 }, persist: ['farbe', 'auf'],
      sprite: spritePaket, draw: drawPaket, tap: tapPaket, tick: paketTick,
      use: {
        ads: { fun: 8 }, dur: 2.5, pose: P_AUSPACKEN, slots: [-4], stages: LAUFEN, sfx: S_KLAPPEN,
        appeal(S, c, o) { return o.state.auf ? 0 : 1.6; },
        end(S, c, o, interrupted) { if (!interrupted) oeffnen(S, o, c); },
      },
    },
    [T_STAENDER]: {
      w: 14, h: 24, movable: true, place: 'beides', layer: PS.LAYER.TALL, tags: ['post', 'basteln'], skill: 'malen',
      state: { k: 0, bis: 0 }, persist: ['k'], resetOnLoad: { bis: 0 },
      catalog: { group: 'basteln', order: 57, price: 5 },
      sprite: spriteStaender, draw: drawStaender, tap: tapStaender,
      use: {
        ads: { fun: 11 }, dur: 6, pose: P_MALEN, slots: [-4], stages: GROSS, sfx: S_STIFT,
        end(S, c, o, interrupted) { if (!interrupted) selbstGemalt(S, c, o); },
      },
    },
    [T_KREISEL]: {
      w: 10, h: 10, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['spielzeug', 'post'],
      state: { f: 0, bis: 0 }, persist: ['f'], resetOnLoad: { bis: 0 },
      catalog: { group: 'spielen', order: 57, price: 3, hidden: true },   // Katalog-Kreisel: spielzeug
      sprite: spriteKreisel, draw: drawKreisel, tap: tapKreisel, tick: kreiselTick,
      use: {
        ads: { fun: 12 }, dur: 6, pose: P_KREISELN, slots: [-3], stages: ['kleinkind', 'kind', 'teen'], sfx: S_KREISEL,
        start(S, c, o) { o.state.bis = S.time + 6; },
        end(S, c, o, interrupted) { if (!interrupted) fuehlt(S, c, 'verspielt', 2); },
      },
    },
    [T_KUGEL]: {
      w: 10, h: 12, movable: true, place: 'beides', layer: PS.LAYER.SMALL, tags: ['spielzeug', 'deko', 'post'],
      state: { motiv: 0, bis: 0 }, persist: ['motiv'], resetOnLoad: { bis: 0 },
      catalog: { group: 'deko', order: 57, price: 4 },
      sprite: spriteKugel, draw: drawKugel, tap: tapKugel,
      use: {
        ads: { fun: 9 }, dur: 5, pose: P_SCHUETTELN, slots: [5], stages: LAUFEN, sfx: S_KUGEL,
        start(S, c, o) { o.state.bis = S.time + 5; },
        end(S, c, o, interrupted) { if (!interrupted) fuehlt(S, c, 'gluecklich', 1); },
      },
    },
  };

  // Öffentliche Funktionen
  const API = {
    MOTIVE: MOTIVE.map((mo) => mo.id),
    motiv: (name) => (M[name] != null ? M[name] : -1),
    postBringen,
    karteSchicken(S, m, opts) {
      opts = opts || {};
      const mm = typeof m === 'string' ? M[m] : m;
      return einlegen(S, [{ k: 'karte', m: gueltig(mm) ? mm : morgenMotiv(S), f: int(opts.f, 0, 7, 0), von: opts.von }], true) > 0;
    },
    paketSchicken(S) { return einlegen(S, [{ k: 'paket', m: 0, f: U.randi(0, BAND.length - 1) }], true) > 0; },
    hatPost: (S) => dat(S).kasten.length > 0,
    kasten: (S) => JSON.parse(JSON.stringify(dat(S).kasten)),
    holen, einwerfen, empfaengerTafel, anpinnen, oeffnen,
    pinnwand: (S) => JSON.parse(JSON.stringify(dat(S).pinnwand)),
    daten: dat,
    sammlung: (S) => Object.assign({}, dat(S).sammlung),
    insAlbum, karteRaus, aufraeumen, albumKacheln, filterAufraeumen,
  };

  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Post & Bilderbriefe', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['post:album', 'post:kasten', 'post:marke', 'post:motiv', 'post:pin', 'post:sammelkarte'],
    requires: ['grundhaus'],
    optional: ['gefuehle', 'charakter', 'geld', 'miteinander', 'album', 'einrichten', 'grosseltern', 'basteln', 'freunde'],

    types: TYPES,
    items: {
      [I_KARTE]: {
        sprite: 'item.post:karte',                   // HD (Figuren-Ebenen, hd/figuren): Pivot = Handpunkt
        draw(x, y) {
          R(x - 1, y - 5, 6, 5, C.ink); R(x, y - 4, 4, 3, C.white); R(x, y - 2, 4, 1, C.blue); P(x + 3, y - 4, C.red);
        },
        use: { ads: { fun: 8 }, dur: 3, pose: P_SCHAUEN },
        objType: T_KARTE, wert: 1, stages: LAUFEN,
      },
    },
    poses: POSES,
    actions: ACTIONS,
    particles: {
      // Farbe nach p.seed: Bild p.post:schnipsel.<n> (Pivot links oben), sonst ein Rechteck
      [PT_SCHNIPSEL](A2, p, x, y) {
        const i = Math.floor(p.seed * SCHNIPSEL.length) % SCHNIPSEL.length;
        if (!bild(FR_SCHNIPSEL[i], p.x, p.y)) R(x, y, 2, 1, SCHNIPSEL[i]);
      },
      [PT_KAERTCHEN]: 'p.post:kaertchen',             // Bild, mittig über den Pivot (früher 5×4 Rechtecke)
    },
    icons: {
      [IC_KARTE]: { rows: ['kkkkkkk', 'kbbbbrk', 'kbbbbbk', 'kbbbbbk', 'kbbbbbk', 'kkkkkkk', '.......'],
        pal: { k: C.inkSoft, b: '#88bdf0', r: C.red } },
      [IC_PAKET]: { rows: ['..r.r..', 'bbbrbbb', 'bbbrbbb', 'rrrrrrr', 'bbbrbbb', 'bbbrbbb', '.......'],
        pal: { b: KARTON, r: C.red } },
    },
    sounds: SOUNDS,
    render: [{ id: RD_KASTEN, z: PS.Z.OBJECTS + 5, loc: null, draw: drawKasten },
      { id: N('flug'), z: PS.Z.PARTICLES - 1, loc: null, draw: drawFlug }],
    on: ON,
    // Kern-Filter 'aufraeumen' (plan/07 §1.2, 52-kiste.js): eigene Dinge räumt das Pack selbst weg
    filters: { aufraeumen: filterAufraeumen },
    tick,
    tickSlow,
    ui: {
      settings: {
        runde: { label: 'Postbotin kommt', type: 'choice', default: 'werktags',
          choices: [['werktags', 'Werktags morgens'], ['taeglich', 'Jeden Morgen'], ['aus', 'Nie (Antworten liegen im Kasten)']] },
        pakete: { label: 'Päckchen mit Überraschung', type: 'choice', default: 'manchmal',
          choices: [['oft', 'Oft'], ['manchmal', 'Manchmal'], ['aus', 'Nie']] },
      },
      parentMenu: [{ id: N('jetzt'), label: 'Post jetzt bringen', order: 70,
        run(S) { return postBringen(S) ? 'Die Postbotin ist unterwegs.' : 'Die Post liegt im Briefkasten.'; } }],
    },
    save: { sanitize(d) { return sanitize(d); } },
    api: API,
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
