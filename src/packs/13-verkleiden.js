// Pack „Verkleiden“ – Verkleidekiste & Frisiersalon (plan/01 Nr. 24, Welle 2).
// Tut: Kostümkiste (Figur darauf ziehen → Bildtafel mit 11 Kostümen; Benutzen wechselt durch), Frisierstuhl
//   und Salonspiegel (Frisuren, Haarfarben, Schleife, Föhn-Wuschel), Schminktisch (6 Motive, Waschen wäscht
//   ab), Kostümständer (Figur darauf: aufhängen/anziehen). Verkleidete spielen ihre Rolle: Fee schwebt,
//   Raumanzug hüpft in Zeitlupe, Dino stampft (Filter walkSpeed, Aktion rolle). Wer ausgewählt ist oder vom
//   Kind gezogen wurde, wechselt der Reihe nach; wer von selbst kommt, wählt zufällig (Kostüm kommt beim
//   Zubettgehen oder nach einem halben Tag wieder ab). Keine Waffen, kein Totenkopf.
// Daten: c.ext.verkleiden = { k Kostüm, a 1 = von selbst, s Schminke, b Schleife, w Wuschel bis, seit },
//   S.ext.verkleiden = { frei: gekaufte Kostüme, anzahl }; Frisur/Haarfarbe in c.look (Kernfelder);
//   o.state.zeigt (Kiste) und o.state.topf (Schminktisch) mit eigenem persist statt v.
// Bietet: Ereignisse verkleiden:verkleidet/frisiert/geschminkt; api kostueme, kostuem, anziehen, ausziehen,
//   schminke, schminken, abwaschen, frisieren, freischalten (Kleiderladen der stadt), istFrei.
// Nutzt: objectUseStart (Tag bett), objectUseEnd (Tag waschen), walkSpeed, PS.UI.panel, PS.Sim.busy/walkTo,
//   PS.Feelings, PS.Wallet (3 Kostüme kosten Münzen, mit Geld „aus“ gratis), PS.Life.bump; optional ausbau
//   (Verkleide-Ecke auf dem Dachboden), stadt, miteinander (Rad: nur mit Verkleide-Ding im Ort oder Kostüm).
//   Zuhause: kein fester Platz (Belegungsplan), Kiste & Co. kommen aus der Möbelkiste. Kern-Wünsche: keine.
// HD (plan/04, H2 Teil 2): Möbel über sprite (Blatt verkleiden/art/verkleiden.png, Zustände wie die alten
//   draw-Funktionen, die als Rückfall bleiben), Spiegel-Lichter als glowSprite, Partikel, Symbole (icon.*) und
//   Salon-Kacheln (ui.*) als Bild mit Rechteck-Rückfall. Figuren-Schichten zeichnen noch Rechtecke; ihre Frames
//   (figur.png) nennt figurBilder; Rumpf-Anzug und Schminke haben charLayers.sprite für die Figuren-Pipeline.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'verkleiden';
  const n = (s) => ID + ':' + s;

  // Typen
  const KISTE = n('kostuemkiste'), STUHL = n('frisierstuhl'), SPIEGEL = n('salonspiegel');
  const TISCH = n('schminktisch'), STAENDER = n('kostuemstaender');
  // Posen
  const ANPROBIEREN = n('anprobieren'), FRISIEREN = n('frisieren'), SCHMINKEN = n('schminken');
  const DREHEN = n('drehen'), ROLLE = n('rolle'), MALEN = n('malen');
  // Partikel
  const STOFF = n('stoff'), WIRBEL = n('wirbel'), HAAR = n('haar'), PUDER = n('puder');
  // Töne (englisch, thema_ding)
  const POOF = n('dress_poof'), FANFARE = n('dress_fanfare'), SNIP = n('hair_snip'), DRYER = n('hair_dryer');
  const ROAR = n('dino_roar_cute'), CHEST = n('chest_open'), CLINK = n('makeup_clink');
  const LIGHTS = n('mirror_lights'), SPIN = n('chair_spin'), SWISH = n('dress_swish');
  // Symbole
  const I_KRONE = n('krone'), I_SCHERE = n('schere'), I_FARBE = n('farbe'), I_SCHLEIFE = n('schleife'), I_PINSEL = n('pinsel');

  // ---
  const mixInk = (c, t) => U.mix(c, C.ink, t == null ? 0.3 : t);
  const mixHell = (c, t) => U.mix(c, C.white, t == null ? 0.35 : t);
  const GOLD = '#f2c14e', GOLD_D = mixInk(GOLD), GOLD_L = mixHell(GOLD);
  const TRUHE = U.mix(C.purple, C.blue, 0.4), TRUHE_D = mixInk(TRUHE), TRUHE_L = mixHell(TRUHE);
  const ROSA = C.pink, ROSA_D = mixInk(ROSA), ROSA_L = mixHell(ROSA);
  const CHROM = C.greyLight, CHROM_D = C.grey;
  const STAHL = '#b9bcc8', STAHL_D = mixInk(STAHL, 0.25), STAHL_L = mixHell(STAHL, 0.5);
  const ANZUG = '#eef0f4', ANZUG_D = '#c9cdd8', RAND = '#9fd6f0';
  const UMHANG = C.red, UMHANG_D = mixInk(C.red), HELDUMHANG = C.blue, HELDUMHANG_D = mixInk(C.blue);
  const FLUEGEL = '#b8dcff', FLUEGEL2 = U.mix(C.pink, C.white, 0.45);
  const HUT = U.mix(C.ink, C.purple, 0.25), HUT_L = mixHell(HUT, 0.25);
  const FELL_KATZE = C.orange, BAUCH_KATZE = U.mix(C.orange, C.white, 0.55);
  const FELL_HASE = '#f3eee8', BAUCH_HASE = U.mix(C.pink, C.white, 0.45);
  const FELL_BAER = C.brown, BAUCH_BAER = U.mix(C.brown, C.white, 0.45);
  const FELL_DINO = C.green, BAUCH_DINO = U.mix(C.yellow, C.white, 0.3), ZACKEN = C.yellow;
  const FLOSSE = C.teal, FLOSSE_L = mixHell(C.teal, 0.45), KORALLE = '#ff8a7a';
  const HOLZ = C.wood, HOLZ_D = C.woodDark, HOLZ_L = C.woodLight;
  const GLAS = C.glass, GLAS_L = mixHell(GLAS, 0.6), BIRNE_AN = '#fff3b0', BIRNE_AUS = C.greyLight;
  const TOPF = [C.red, C.blue, C.yellow, C.green, C.pink];
  const KNOTEN = mixInk(C.red);

  // ---
  // Kostüme (Reihenfolge = Durchwechseln; nur hinten anhängen). preis: kostet mit geld Münzen (Kleiderladen).
  // haube: verdeckt das Haar (dann keine Schleife, kein Wuschel). fell/bauch: Anzug; bein: Beinfarbe.
  const KOSTUEME = [
    { id: 'krone', farbe: GOLD, tempo: 1 },
    { id: 'fee', farbe: FLUEGEL2, tempo: 1.1, schweben: 1 },
    { id: 'ritter', farbe: STAHL, haube: 1, tempo: 0.95 },
    { id: 'raumanzug', farbe: ANZUG, haube: 1, tempo: 0.75, bein: ANZUG, huepfen: 1 },
    { id: 'pirat', farbe: C.red, haube: 1, tempo: 1 },
    { id: 'katze', farbe: FELL_KATZE, haube: 1, fell: FELL_KATZE, bauch: BAUCH_KATZE, bein: FELL_KATZE, tempo: 1.05 },
    { id: 'hase', farbe: FELL_HASE, haube: 1, fell: FELL_HASE, bauch: BAUCH_HASE, bein: FELL_HASE, tempo: 1.05 },
    { id: 'dino', farbe: FELL_DINO, haube: 1, fell: FELL_DINO, bauch: BAUCH_DINO, bein: FELL_DINO, tempo: 0.9 },
    { id: 'held', farbe: HELDUMHANG, tempo: 1.15, preis: 5 },
    { id: 'baer', farbe: FELL_BAER, haube: 1, fell: FELL_BAER, bauch: BAUCH_BAER, bein: FELL_BAER, tempo: 0.95, preis: 4 },
    { id: 'flosse', farbe: FLOSSE, tempo: 0.8, huepfen: 2, preis: 6 },
  ];
  const K = {};
  for (const k of KOSTUEME) K[k.id] = k;

  const SCHMINKE = ['schnurrhaare', 'tiger', 'schmetterling', 'sternchen', 'herz', 'blume'];
  const SCHLEIFEN = [C.red, C.pink, C.blue, C.yellow, C.purple, C.green];
  // Haarfarben: natürliche (03 §2.4), dann Spaßfarben (Rosa, Hellblau, Lila) und zwei eigene (Mint, Koralle)
  const HAARFARBEN = ['#3b2a2a', '#2e2326', '#8a4b2a', '#c8642e', '#f2c14e', '#f7e3a1', '#b8b2bf', '#eeeae4',
    '#f49ac1', '#7fd0e8', '#a27ad8', '#8fe0b0', '#ff9e7a'];
  const KERN_FRISUREN = ['short', 'long', 'pigtails'];

  const WUSCHEL_DAUER = 150;
  const AUTO_DAUER = 240;
  const ARME = [[0, 0], [1, 0], [0, 1], [1, 1]];

  // ---
  const now = (S) => PS.Sim.gameNow(S);
  const ortVon = (e) => PS.Loc.locId(e);
  const sichtbar = (S, e) => PS.Sim.isVisible(S, ortVon(e));
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const puff = (S, e, kind, x, y, cnt, opts) => PS.Sim.puff(S, ortVon(e), kind, x, y, cnt, opts);   // still, wenn unsichtbar
  function lesen(c) { return (c && c.ext && c.ext[ID]) || null; }
  function daten(c) {
    if (!c.ext || typeof c.ext !== 'object') c.ext = {};
    let d = c.ext[ID];
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = c.ext[ID] = {};
    return d;
  }
  function aufraeumen(c) {
    const d = lesen(c);
    if (d && d.k == null && d.s == null && d.b == null && !d.w) delete c.ext[ID];
  }
  function packDaten(S) {
    if (!S.ext || typeof S.ext !== 'object') S.ext = {};
    const d = S.ext[ID];
    if (d && typeof d === 'object' && Array.isArray(d.frei)) return d;
    return (S.ext[ID] = sanitize(d));
  }
  function freude(S, c, art, staerke) {
    PS.Feelings.cause(S, c, art, { staerke: staerke || 2, quelle: ID });
  }
  function jubeln(S, c, dur) {
    c.emote = { kind: 'happy', t: 0, dur: dur || 1.2 };
    PS.Sim.say(c, 'excited', 3);
  }
  const kopfY = (c) => c.y - PS.Sim.metricsOf(c).h;
  function vomKind(S, c) {
    return S.selectedId === c.id || (c._vkDrop != null && S.time - c._vkDrop < 45);
  }
  const autoErlaubt = () => PS.Settings.get(ID, 'auto') !== false;
  const findChar = (S, id) => {
    for (let i = 0; i < S.chars.length; i++) if (S.chars[i].id === id) return S.chars[i];
    return null;
  };

  // ---
  function istFrei(S, id) {
    const k = K[id];
    if (!k) return false;
    if (!k.preis || !PS.Wallet.enabled(S)) return true;
    return packDaten(S).frei.indexOf(id) >= 0;
  }
  function freischalten(S, id) {
    const k = K[id];
    if (!k) return false;
    const d = packDaten(S);
    if (d.frei.indexOf(id) < 0) d.frei.push(id);
    return true;
  }
  function freieKostueme(S) {
    const out = [];
    for (const k of KOSTUEME) if (istFrei(S, k.id)) out.push(k.id);
    return out;
  }

  // ---
  function wirbel(S, c, farbe) {
    const y = kopfY(c) + 8;
    puff(S, c, WIRBEL, c.x, y, 8, { spread: 9, vy: -22, life: 1.1, color: farbe || GOLD });
    puff(S, c, 'sparkle', c.x, y - 4, 5, { spread: 7 });
  }

  function anziehen(S, c, id, opts) {
    if (!c || (id != null && !K[id])) return false;
    opts = opts || {};
    const d = daten(c), vorher = d.k || null;
    if (id == null) return ausziehen(S, c, opts);
    d.k = id;
    if (opts.auto) d.a = 1; else delete d.a;
    d.seit = now(S);
    const pd = packDaten(S);
    pd.anzahl = Math.min(1e6, pd.anzahl + 1);
    if (!opts.still) {
      wirbel(S, c, K[id].farbe);
      sfx(POOF, { at: c });
      PS.Sim.later(S, 0.25, FANFARE, { at: ortVon(c) });
      if (id === 'dino') PS.Sim.later(S, 0.9, ROAR, { at: ortVon(c), pitch: PS.Sim.metricsOf(c).h < 22 ? 1.15 : 1 });
      jubeln(S, c);
      if (pd.anzahl % 10 === 0) puff(S, c, 'star', c.x, kopfY(c), 6, { spread: 10, vy: -26 });
    }
    freude(S, c, 'verspielt', 2);
    PS.emit(n('verkleidet'), { S, c, kostuem: id, vorher });
    return true;
  }

  function ausziehen(S, c, opts) {
    const d = lesen(c);
    if (!d || !d.k) return false;
    const vorher = d.k;
    delete d.k; delete d.a; delete d.seit;
    aufraeumen(c);
    if (!(opts && opts.still)) {
      puff(S, c, 'sparkle', c.x, kopfY(c) + 8, 7, { spread: 8 });
      sfx(POOF, { at: c, pitch: 1.2, volume: 0.8 });
    }
    PS.emit(n('verkleidet'), { S, c, kostuem: null, vorher });
    return true;
  }

  function schminken(S, c, id, opts) {
    if (!c) return false;
    if (id == null) return abwaschen(S, c, opts);
    if (SCHMINKE.indexOf(id) < 0) return false;
    daten(c).s = id;
    if (!(opts && opts.still)) {
      puff(S, c, PUDER, c.x, kopfY(c) + 5, 6, { spread: 5, vy: -14, life: 1 });
      sfx(CLINK, { at: c });
      c.emote = { kind: 'happy', t: 0, dur: 1 };
    }
    freude(S, c, 'verspielt', 1);
    PS.emit(n('geschminkt'), { S, c, schminke: id });
    return true;
  }

  function abwaschen(S, c, opts) {
    const d = lesen(c);
    if (!d || d.s == null) return false;
    delete d.s;
    aufraeumen(c);
    if (!(opts && opts.still)) {
      puff(S, c, 'bubble', c.x, kopfY(c) + 6, 5, { spread: 5, vy: -10 });
      puff(S, c, 'sparkle', c.x, kopfY(c) + 4, 3, { spread: 5 });
    }
    PS.emit(n('geschminkt'), { S, c, schminke: null });
    return true;
  }

  // was: { frisur?, farbe?, schleife? (Index | null), wuschel? (bool) }
  function frisieren(S, c, was, opts) {
    if (!c || !c.look || !was) return false;
    const d = daten(c);
    let neu = false;
    if (typeof was.frisur === 'string' && frisuren().indexOf(was.frisur) >= 0) { c.look.hairStyle = was.frisur; neu = true; }
    if (typeof was.farbe === 'string' && /^#[0-9a-f]{6}$/i.test(was.farbe)) { c.look.hair = was.farbe; neu = true; }
    if (was.schleife === null) delete d.b;
    else if (Number.isInteger(was.schleife) && was.schleife >= 0 && was.schleife < SCHLEIFEN.length) d.b = was.schleife;
    if (was.wuschel === true) d.w = now(S) + WUSCHEL_DAUER;
    else if (was.wuschel === false) delete d.w;
    aufraeumen(c);
    if (!(opts && opts.still)) {
      puff(S, c, HAAR, c.x, kopfY(c) + 2, 6, { spread: 6, vy: -12, g: 60, life: 1.2, color: c.look.hair });
      puff(S, c, 'sparkle', c.x, kopfY(c), 4, { spread: 7 });
      sfx(was.wuschel ? DRYER : SNIP, { at: c });
      c.emote = { kind: 'happy', t: 0, dur: 1.1 };
    }
    if (neu) freude(S, c, U.chance(0.2) ? 'verlegen' : 'stolz', 2);
    PS.emit(n('frisiert'), { S, c, frisur: c.look.hairStyle, farbe: c.look.hair });
    return true;
  }

  function frisuren() {
    const out = KERN_FRISUREN.slice();
    const reg = (PS.R.looks && PS.R.looks.hairStyle) || {};
    for (const s of Object.keys(reg)) if (out.indexOf(s) < 0) out.push(s);
    return out;
  }

  function naechstesKostuem(S, c) {
    const frei = freieKostueme(S), d = lesen(c), cur = d && d.k;
    const i = cur ? frei.indexOf(cur) : -1;
    return i + 1 < frei.length ? frei[i + 1] : null;
  }
  function naechsteSchminke(c) {
    const d = lesen(c), i = d && d.s ? SCHMINKE.indexOf(d.s) : -1;
    return i + 1 < SCHMINKE.length ? SCHMINKE[i + 1] : null;
  }
  function naechsteFrisur(c) {
    const list = frisuren(), i = list.indexOf(c.look.hairStyle);
    return list[(i + 1) % list.length];
  }
  function zufallsKostuem(S, c) {
    const frei = freieKostueme(S), d = lesen(c), cur = d && d.k;
    const list = frei.filter((k) => k !== cur);
    return list.length ? U.pick(list) : null;
  }

  // ---
  // Bildtafeln (Kern-Widget, 02 §4.16), je Figur eine eigene id: die nächste Figur ersetzt die offene Tafel.
  // Nicht geöffnet (false) → Durchwechseln beim Benutzen.
  const tafel = (name, c, tabs) => PS.UI.panel.open({ id: n(name) + '@' + c.id, pack: ID, tabs }) === true;

  function drehung(S, c) {
    if (c.mode === 'idle' && PS.Sim.busy) PS.Sim.busy(S, c, { dur: 1.3, pose: DREHEN, action: n('drehen'), data: {} });
  }

  function kostuemTafel(S, c) {
    const id = c.id, items = [];
    for (const k of KOSTUEME) {
      const kid = k.id, frei = istFrei(S, kid);
      items.push({
        id: n('k-' + kid),
        draw: kachel(c, kid),
        badge: frei ? undefined : k.preis,
        dim: !frei && !PS.Wallet.canPay(S, k.preis),
        tap(S2) {
          const f = findChar(S2, id);
          if (!f) return false;
          if (!istFrei(S2, kid)) {
            if (!PS.Wallet.pay(S2, k.preis, { why: n('kostuem') })) return false;   // Kachel wackelt
            freischalten(S2, kid);
          }
          f._vkWahl = S2.time;
          anziehen(S2, f, kid);
          drehung(S2, f);
        },
      });
    }
    items.push({
      id: n('k-aus'), draw: kachel(c, null),
      tap(S2) { const f = findChar(S2, id); if (f) { f._vkWahl = S2.time; ausziehen(S2, f); } },
    });
    return tafel('kiste', c, [{ icon: I_KRONE, items }]);
  }

  function salonTafel(S, c) {
    const id = c.id;
    const wahl = (was) => function (S2) {
      const f = findChar(S2, id);
      if (!f) return;
      f._vkWahl = S2.time;
      frisieren(S2, f, was);
    };
    const tabFrisur = [], tabFarbe = [], tabExtra = [];
    for (const st of frisuren()) tabFrisur.push({ id: n('f-' + st), draw: kachel(c, null, st), tap: wahl({ frisur: st, wuschel: false }) });
    for (const col of HAARFARBEN) tabFarbe.push({ id: n('h-' + col.slice(1)), draw: kachel(c, null, null, col), tap: wahl({ farbe: col }) });
    for (let i = 0; i < SCHLEIFEN.length; i++) tabExtra.push({ id: n('b-' + i), draw: kachelSchleife(i), tap: wahl({ schleife: i }) });
    tabExtra.push({ id: n('b-wuschel'), draw: kachelFoehn, tap: wahl({ wuschel: true }) });
    tabExtra.push({ id: n('b-aus'), draw: kachelKamm, tap: wahl({ schleife: null, wuschel: false }) });
    return tafel('salon', c, [{ icon: I_SCHERE, items: tabFrisur }, { icon: I_FARBE, items: tabFarbe }, { icon: I_SCHLEIFE, items: tabExtra }]);
  }

  function schminkTafel(S, c) {
    const id = c.id, items = [];
    for (const s of SCHMINKE) {
      items.push({ id: n('s-' + s), draw: kachelGesicht(c, s), tap(S2) { const f = findChar(S2, id); if (f) { f._vkWahl = S2.time; schminken(S2, f, s); } } });
    }
    items.push({ id: n('s-aus'), draw: kachelGesicht(c, null), tap(S2) { const f = findChar(S2, id); if (f) { f._vkWahl = S2.time; abwaschen(S2, f); } } });
    return tafel('schminke', c, [{ icon: I_PINSEL, items }]);
  }

  // Figur auf ein Möbel gezogen: Tafel öffnen und merken, dass das Kind lenkt. false = der Kern macht weiter
  // (Figur landet und benutzt das Möbel wie gewohnt).
  function empfangen(oeffnen) {
    return function (S, o, c) {
      c._vkDrop = S.time;
      c._vkTafel = oeffnen(S, c) ? S.time : null;
      return false;
    };
  }

  function tafelBenutzt(S, c) { return c._vkTafel != null && S.time - c._vkTafel < 60; }

  function kisteEnde(S, c, o, interrupted) {
    if (interrupted || tafelBenutzt(S, c)) return;
    if (vomKind(S, c)) anziehen(S, c, naechstesKostuem(S, c));
    else if (autoErlaubt()) {
      const k = zufallsKostuem(S, c);
      if (k) anziehen(S, c, k, { auto: true });
    }
    c._vkDrop = null;
  }
  function stuhlEnde(S, c, o, interrupted) {
    if (interrupted || tafelBenutzt(S, c)) return;
    if (vomKind(S, c)) frisieren(S, c, { frisur: naechsteFrisur(c), wuschel: false });
    else {
      // von selbst: nur föhnen und manchmal eine Schleife (die Frisur wählt das Kind)
      const d = lesen(c);
      frisieren(S, c, { wuschel: true, schleife: d && d.b != null ? undefined : (U.chance(0.5) ? U.randi(0, SCHLEIFEN.length - 1) : undefined) });
    }
    c._vkDrop = null;
  }
  function tischEnde(S, c, o, interrupted) {
    if (interrupted || tafelBenutzt(S, c)) return;
    if (vomKind(S, c)) schminken(S, c, naechsteSchminke(c));
    else if (autoErlaubt()) schminken(S, c, U.pick(SCHMINKE));
    c._vkDrop = null;
  }

  // ---
  // Figuren-Schichten (charLayers, 02 §4.5). F = Rahmen der Pipeline, schreibgeschützt.
  // Höchstens ≈ 22 Rechtecke zusätzlich je Figur (Budget 60 je Figur).
  // Posen, die den Körper ersetzen (Bett, Wanne, Planschen …) oder Schlafposen: keine Kostümteile
  const ohne = (F) => { const d = PS.Sim.poseDef(F.pose); return !!(d.draw || d.sleep); };
  const R = (x, y, w, h, col) => PS.Art.R(x, y, w, h, col);
  const P = (x, y, col) => PS.Art.R(x, y, 1, 1, col);
  const hand = (h, fx, fy) => (h ? h : null) || (TMP.x = fx, TMP.y = fy, TMP);
  const TMP = { x: 0, y: 0 };

  // hinter dem Körper: Umhang, Flügel, Schwanz, Rucksack
  function zeichneHinten(F, k, dir) {
    const bx = F.bx, bw = F.bw, bt = F.bodyTop, bh = F.bh, lh = F.lh, t = F.t || 0;
    const sx = dir > 0 ? -1 : 1;
    const tx = sx > 0 ? bx + bw : bx - 1;
    switch (k) {
      case 'krone':
        R(bx - 4, bt, bw + 8, bh + lh - 1, UMHANG);
        R(bx - 4, bt + bh + lh - 2, bw + 8, 1, UMHANG_D);
        break;
      case 'held': {
        const fl = F.pose === 'walk' ? Math.floor(t * 8) % 2 : 0;
        R(bx - 4, bt, bw + 8, bh + lh - 2, UMHANG);
        R(bx - 4 - fl, bt + bh + lh - 3, bw + 8 + fl * 2, 1, UMHANG_D);
        break;
      }
      case 'fee': {
        const fl = Math.floor(t * 4) % 2;
        R(bx - 5, bt - 3 + fl, 4, 5, FLUEGEL); R(bx - 4, bt + 2 + fl, 3, 3, FLUEGEL2);
        R(bx + bw + 1, bt - 3 + fl, 4, 5, FLUEGEL); R(bx + bw + 1, bt + 2 + fl, 3, 3, FLUEGEL2);
        break;
      }
      case 'raumanzug':
        R(bx - 1, bt + 1, bw + 2, bh - 1, ANZUG_D);
        break;
      case 'katze':
        R(sx > 0 ? tx : tx - 2, bt + bh - 1, 3, 1, FELL_KATZE);
        R(sx > 0 ? tx + 2 : tx - 2, bt + bh - 4, 1, 3, FELL_KATZE);
        break;
      case 'hase': R(sx > 0 ? tx : tx - 1, bt + bh - 2, 2, 2, C.white); break;
      case 'baer': P(tx, bt + bh - 2, FELL_BAER); break;
      case 'dino':
        R(sx > 0 ? tx : tx - 2, bt + bh - 2, 3, 2, FELL_DINO);
        R(sx > 0 ? tx + 3 : tx - 4, bt + bh - 1, 2, 2, FELL_DINO);
        P(sx > 0 ? tx + 1 : tx - 1, bt + bh - 3, ZACKEN);
        break;
      default:
    }
  }

  // über dem Rumpf: Anzüge, Rüstung, Streifen, Tutu, Abzeichen
  function zeichneAnzug(F, k) {
    const bx = F.bx, bw = F.bw, bt = F.bodyTop, bh = F.bh;
    const kk = K[k];
    if (kk.fell) {
      R(bx, bt, bw, bh, kk.fell);
      if (bh > 3) R(bx + 2, bt + 1, bw - 4, bh - 2, kk.bauch);
      return;
    }
    switch (k) {
      case 'ritter':
        R(bx, bt, bw, bh, STAHL); R(bx + 1, bt + 1, bw - 2, 1, STAHL_L);
        if (bh > 3) R(bx, bt + bh - 2, bw, 1, C.brown);
        break;
      case 'raumanzug':
        R(bx, bt, bw, bh, ANZUG);
        if (bh > 3) R(bx, bt + bh - 3, bw, 1, C.blue);
        P(bx + 1, bt + 1, C.red); P(bx + bw - 2, bt + 1, C.yellow);
        break;
      case 'pirat':
        for (let i = 1; i < bh - 1; i += 2) R(bx, bt + i, bw, 1, C.white);
        R(bx, bt + bh - 1, bw, 1, C.red);
        break;
      case 'fee':
        R(bx - 2, bt + bh - 2, bw + 4, 2, ROSA_L); P(bx, bt + bh - 1, C.white); P(bx + bw - 1, bt + bh - 2, C.white);
        break;
      case 'held': {
        const cx = bx + (bw >> 1);
        R(bx, bt, bw, bh, HELDUMHANG);
        R(cx - 1, bt + 2, 3, 1, C.yellow); P(cx, bt + 1, C.yellow); P(cx, bt + 3, C.yellow);
        break;
      }
      case 'krone': R(bx, bt, bw, 1, C.white); P(bx + (bw >> 1), bt + 2, GOLD); break;
      case 'flosse': R(bx, bt, bw, bh, FLOSSE); P(bx + 1, bt + 1, FLOSSE_L); P(bx + bw - 2, bt + 2, FLOSSE_L); break;
      default:
    }
  }

  // Beine: Anzugfarbe (nur die oberen Reihen, passt zum Laufschritt) oder Fischschwanz
  function zeichneBeine(F, k) {
    const bx = F.bx, bw = F.bw, lt = F.legTop, lh = F.lh;
    if (k === 'flosse') {
      R(bx, lt, bw, lh - 1, FLOSSE);
      R(bx - 2, lt + lh - 1, 4, 1, FLOSSE_L); R(bx + bw - 2, lt + lh - 1, 4, 1, FLOSSE_L);
      P(bx + 2, lt + 1, FLOSSE_L);
      return;
    }
    const col = K[k].bein, hh = F.sitting ? 2 : lh - 1;
    if (!col || hh < 1) return;
    R(bx + 1, lt, 2, hh, col); R(bx + bw - 3, lt, 2, hh, col);
  }

  // Kopf: Hauben, Hüte, Krone, Helm, Ohren; in der Hand: Zauberstab, Schild, Fahne; Papagei
  function zeichneKopf(F, k, dir) {
    const hw = F.hw, hh = F.hh, hx = F.x - (hw >> 1), hy = F.headTop, cx = hx + (hw >> 1);
    const kk = K[k];
    if (kk.fell) {
      const f = kk.fell;
      R(hx - 1, hy - 2, hw + 2, 2, f); R(hx - 1, hy, 1, hh - 2, f); R(hx + hw, hy, 1, hh - 2, f);
      switch (k) {
        case 'katze':
          R(hx, hy - 4, 2, 2, f); R(hx + hw - 2, hy - 4, 2, 2, f);
          P(hx + 1, hy - 3, C.pink); P(hx + hw - 2, hy - 3, C.pink);
          break;
        case 'hase':
          R(hx + 1, hy - 8, 2, 6, f); R(hx + hw - 3, hy - 8, 2, 6, f);
          R(hx + 1, hy - 7, 1, 4, C.pink); R(hx + hw - 2, hy - 7, 1, 4, C.pink);
          break;
        case 'baer':
          R(hx - 1, hy - 4, 3, 2, f); R(hx + hw - 2, hy - 4, 3, 2, f);
          P(hx, hy - 3, BAUCH_BAER); P(hx + hw - 1, hy - 3, BAUCH_BAER);
          break;
        case 'dino':
          R(hx + 2, hy - 4, 1, 2, ZACKEN); R(cx, hy - 5, 1, 3, ZACKEN); R(hx + hw - 3, hy - 4, 1, 2, ZACKEN);
          P(hx + 1, hy - 2, C.white); P(hx + hw - 2, hy - 2, C.white);
          break;
        default:
      }
      return;
    }
    switch (k) {
      case 'krone':
        R(hx + 1, hy - 3, hw - 2, 2, GOLD); P(hx + 1, hy - 4, GOLD); P(hx + hw - 2, hy - 4, GOLD);
        R(cx, hy - 5, 1, 2, GOLD); P(cx, hy - 2, C.red); P(hx + 2, hy - 2, GOLD_L);
        break;
      case 'fee': {
        R(cx - 1, hy - 2, 3, 1, C.white); P(cx, hy - 3, C.pink);
        const h = hand(F.handR, F.bx + F.bw + 1, F.bodyTop - 4);
        R(h.x, h.y - 4, 1, 5, HOLZ_L); R(h.x - 1, h.y - 5, 3, 1, C.yellow); P(h.x, h.y - 6, C.yellow);
        break;
      }
      case 'ritter': {
        R(hx - 1, hy - 3, hw + 2, 3, STAHL); R(hx, hy - 3, 3, 1, STAHL_L);
        R(hx - 1, hy, 1, hh - 3, STAHL); R(hx + hw, hy, 1, hh - 3, STAHL);
        R(cx - 1, hy - 5, 2, 2, C.red); P(cx + 1, hy - 6, C.red);
        const l = hand(F.handL, F.bx - 2, F.bodyTop + F.bh);
        R(l.x - 3, l.y - 4, 5, 6, C.ink); R(l.x - 2, l.y - 3, 3, 4, C.blue); P(l.x - 1, l.y - 2, C.yellow);
        const r = hand(F.handR, F.bx + F.bw + 1, F.bodyTop + F.bh);
        const w = Math.floor((F.t || 0) * 3) % 2;
        R(r.x, r.y - 11, 1, 12, HOLZ_D); R(r.x + 1, r.y - 11, 4 + w, 3, C.yellow);
        break;
      }
      case 'raumanzug':
        R(hx - 2, hy - 3, hw + 4, 1, RAND); R(hx - 3, hy - 2, 1, hh + 2, RAND); R(hx + hw + 2, hy - 2, 1, hh + 2, RAND);
        R(hx - 2, hy + hh, hw + 4, 1, ANZUG_D); P(hx - 1, hy - 2, C.white);
        R(hx + hw, hy - 5, 1, 2, CHROM_D); P(hx + hw, hy - 6, C.red);
        break;
      case 'pirat': {
        R(hx - 2, hy - 2, hw + 4, 2, HUT); R(hx, hy - 4, hw, 2, HUT); R(hx - 2, hy - 2, hw + 4, 1, HUT_L);
        P(cx, hy - 3, C.yellow);
        const px = dir > 0 ? F.bx - 3 : F.bx + F.bw + 1, py = F.bodyTop - 3;
        R(px, py, 2, 3, C.green); P(px, py - 1, C.red); P(dir > 0 ? px - 1 : px + 2, py, C.yellow);
        break;
      }
      case 'flosse': R(hx + hw - 3, hy - 2, 3, 1, KORALLE); P(hx + hw - 2, hy - 3, KORALLE); P(hx + hw - 2, hy - 1, KORALLE); break;
      default:
    }
  }

  function zeichneSchminke(hx, hy, hw, hh, s) {
    const ey = hy + (hh >> 1), cx = hx + (hw >> 1), rx = hx + hw - 2;
    switch (s) {
      case 'schnurrhaare':
        R(hx - 2, ey + 1, 3, 1, C.inkSoft); R(hx + hw - 1, ey + 1, 3, 1, C.inkSoft); P(cx, ey + 1, C.pink);
        break;
      case 'tiger':
        R(hx + 1, hy + 2, 1, 2, C.orange); R(hx + hw - 2, hy + 2, 1, 2, C.orange); R(cx, hy + 1, 1, 2, C.orange);
        R(hx, ey + 1, 2, 1, C.orange); R(hx + hw - 2, ey + 1, 2, 1, C.orange);
        break;
      case 'schmetterling':
        R(rx - 1, ey, 1, 2, C.pink); R(rx + 1, ey, 1, 2, C.blue); P(rx, ey + 1, C.purple);
        break;
      case 'sternchen':
        R(rx - 1, ey + 1, 3, 1, C.yellow); R(rx, ey, 1, 3, C.yellow); P(hx + 1, ey + 1, C.yellow);
        break;
      case 'herz':
        P(rx - 1, ey, C.red); P(rx + 1, ey, C.red); R(rx - 1, ey + 1, 3, 1, C.red); P(rx, ey + 2, C.red);
        break;
      case 'blume':
        R(rx - 1, ey + 1, 3, 1, C.pink); R(rx, ey, 1, 3, C.pink); P(rx, ey + 1, C.yellow);
        break;
      default:
    }
  }

  // Schleife (oben rechts am Kopf) und Föhn-Wuschel (mehr Volumen, Gesicht bleibt frei)
  function zeichneSchleife(hx, hy, hw, b) {
    const col = SCHLEIFEN[b] || C.red, x0 = hx + hw - 2, y0 = hy - 3;
    R(x0 - 2, y0, 2, 3, col); R(x0 + 1, y0, 2, 3, col); P(x0, y0 + 1, mixKnoten(col));
  }
  const KNOTEN_CACHE = {};
  function mixKnoten(col) { return KNOTEN_CACHE[col] || (KNOTEN_CACHE[col] = col === C.red ? KNOTEN : mixInk(col)); }
  function zeichneWuschel(hx, hy, hw, col) {
    R(hx - 2, hy - 3, hw + 4, 2, col); R(hx - 3, hy - 1, 2, 4, col); R(hx + hw + 1, hy - 1, 2, 4, col);
  }

  const CHAR_LAYERS = [
    { id: n('hinten'), z: 'unter',
      when(c) { const d = c.ext && c.ext[ID]; return !!(d && d.k && K[d.k]); },
      draw(S, c, F) { if (ohne(F)) return; zeichneHinten(F, c.ext[ID].k, c.dir); } },
    { id: n('beine'), z: 'beine',
      when(c) { const d = c.ext && c.ext[ID]; return !!(d && d.k && K[d.k] && (K[d.k].bein || d.k === 'flosse')); },
      draw(S, c, F) { if (ohne(F)) return; zeichneBeine(F, c.ext[ID].k); } },
    { id: n('anzug'), z: 'koerper',
      when(c) { const d = c.ext && c.ext[ID]; return !!(d && d.k && K[d.k]); },
      draw(S, c, F) { if (ohne(F)) return; zeichneAnzug(F, c.ext[ID].k); },
      sprite(c, S, F) { return anzugBild(c, S, F); } },   // HD: nur mit der Figuren-Pipeline (hd/figuren), sonst draw
    { id: n('schminke'), z: 'ueber',
      when(c) { const d = c.ext && c.ext[ID]; return !!(d && d.s); },
      draw(S, c, F) {
        if (ohne(F)) return;
        zeichneSchminke(F.x - (F.hw >> 1), F.headTop, F.hw, F.hh, c.ext[ID].s);
      },
      sprite(c, S, F) { return schminkBild(c, F); } },   // HD: ein Frame, Pivot Kopfmitte (partAt 'schminke')
    { id: n('kopf'), z: 'ueber',
      when(c) { const d = c.ext && c.ext[ID]; return !!(d && (d.k || d.b != null || d.w)); },
      draw(S, c, F) {
        if (ohne(F)) return;
        const d = c.ext[ID], kk = d.k ? K[d.k] : null;
        const hx = F.x - (F.hw >> 1), hy = F.headTop;
        if (!kk || !kk.haube) {
          if (d.w && d.w > now(S) && c.look) zeichneWuschel(hx, hy, F.hw, c.look.hair);
          if (d.b != null) zeichneSchleife(hx, hy, F.hw, d.b);
        }
        if (kk) zeichneKopf(F, d.k, c.dir);
      } },
  ];

  // ---
  // Frisuren (looks.hairStyle, Signatur (hx, hy, hw, col, hh)); Haare ohne Umriss, 1 px über die Kopflinie
  const FRISUREN = {};
  FRISUREN[n('wuschel')] = function (hx, hy, hw, col) {
    R(hx - 1, hy - 2, hw + 2, 4, col); R(hx - 2, hy, 2, 5, col); R(hx + hw, hy, 2, 5, col); P(hx + 2, hy - 3, col); P(hx + hw - 3, hy - 3, col);
  };
  FRISUREN[n('locken')] = function (hx, hy, hw, col) {
    R(hx, hy - 1, hw, 3, col); R(hx - 2, hy + 1, 2, 4, col); R(hx + hw, hy + 1, 2, 4, col);
    for (let i = 1; i < hw - 1; i += 3) P(hx + i, hy - 2, col);
    P(hx - 1, hy, col); P(hx + hw, hy, col);
  };
  FRISUREN[n('dutt')] = function (hx, hy, hw, col) {
    R(hx, hy - 1, hw, 2, col); R(hx + 1, hy - 2, hw - 2, 1, col); R(hx + (hw >> 1) - 2, hy - 5, 4, 3, col);
    R(hx - 1, hy + 1, 1, 2, col); R(hx + hw, hy + 1, 1, 2, col);
  };
  FRISUREN[n('zoepfe')] = function (hx, hy, hw, col, hh) {
    const l = (hh || 8) + 3;
    R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
    R(hx - 2, hy + 1, 2, l, col); R(hx + hw, hy + 1, 2, l, col);
    P(hx - 2, hy + l, C.red); P(hx + hw + 1, hy + l, C.red);
  };
  FRISUREN[n('bob')] = function (hx, hy, hw, col, hh) {
    R(hx - 1, hy - 1, hw + 2, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
    R(hx - 1, hy + 1, 2, (hh || 8) - 2, col); R(hx + hw - 1, hy + 1, 2, (hh || 8) - 2, col);
  };
  FRISUREN[n('igel')] = function (hx, hy, hw, col) {
    R(hx, hy - 1, hw, 2, col);
    for (let i = 0; i < hw; i += 2) R(hx + i, hy - 3, 1, 2, col);
    R(hx - 1, hy + 1, 1, 2, col); R(hx + hw, hy + 1, 1, 2, col);
  };
  FRISUREN[n('pferdeschwanz')] = function (hx, hy, hw, col) {
    R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
    R(hx + hw, hy - 1, 2, 2, col); R(hx + hw + 1, hy + 1, 2, 6, col); P(hx + hw, hy, C.pink);
  };
  FRISUREN[n('prinzessin')] = function (hx, hy, hw, col, hh) {
    const l = (hh || 8) + 6;
    R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
    R(hx - 2, hy + 1, 2, l, col); R(hx + hw, hy + 1, 2, l, col); P(hx + 2, hy - 2, C.yellow);
  };

  // ---
  // Kacheln der Bildtafel (nur in der UI, nicht im Spieltakt): Kostüme als Puppe 1:1; Frisur, Haarfarbe und
  // Schminke als Kopf in doppelter Größe, damit das Kind die kleinen Motive erkennt
  const KF = { x: 0, y: 0, hw: 9, hh: 8, bw: 7, bh: 6, lh: 4, bx: 0, legTop: 0, bodyTop: 0, headTop: 0, t: 0,
    pose: 'idle', sitting: false, handL: null, handR: null };
  function kopf(hx, hy, look, k, style, haar, schminke) {
    R(hx - 1, hy - 1, 11, 10, C.ink); R(hx, hy, 9, 8, look.skin);
    const fr = PS.R.looks.hairStyle;
    if (!(k && K[k].haube)) (fr[style || look.hairStyle] || fr.short)(hx, hy, 9, haar || look.hair, 8);
    R(hx + 2, hy + 3, 1, 2, C.ink); R(hx + 6, hy + 3, 1, 2, C.ink);
    P(hx + 1, hy + 5, C.cheek); P(hx + 7, hy + 5, C.cheek);
    P(hx + 3, hy + 6, C.ink); P(hx + 4, hy + 7, C.ink); P(hx + 5, hy + 6, C.ink);
    if (schminke) zeichneSchminke(hx, hy, 9, 8, schminke);
  }
  function gross(A, x, y, w, h, fn) {
    const g = A.g();
    g.save(); g.translate(x + (w >> 1), y + (h >> 1)); g.scale(2, 2);
    fn();
    g.restore();
  }
  function puppe(x, y, look, k) {
    const skin = look.skin;
    KF.x = x; KF.y = y; KF.bx = x - 3; KF.legTop = y - 4; KF.bodyTop = y - 10; KF.headTop = y - 17;
    const hx = x - 4, hy = KF.headTop;
    if (k) zeichneHinten(KF, k, 1);
    R(KF.bx + 1, KF.legTop, 2, 4, C.blue); R(KF.bx + 4, KF.legTop, 2, 4, C.blue);
    R(KF.bx, y - 1, 3, 1, C.ink); R(KF.bx + 4, y - 1, 3, 1, C.ink);
    R(KF.bx - 1, KF.bodyTop - 1, 9, 8, C.ink); R(KF.bx, KF.bodyTop, 7, 6, C.yellow);
    if (k) { zeichneBeine(KF, k); zeichneAnzug(KF, k); }
    R(KF.bx - 2, KF.bodyTop + 1, 2, 4, C.yellow); R(KF.bx + 7, KF.bodyTop + 1, 2, 4, C.yellow);
    R(KF.bx - 2, KF.bodyTop + 5, 2, 2, skin); R(KF.bx + 7, KF.bodyTop + 5, 2, 2, skin);
    kopf(hx, hy, look, k);
    if (k) zeichneKopf(KF, k, 1);
  }
  function rund(x, y, w, h, col) {
    const cx = x + (w >> 1), cy = y + (h >> 1);
    R(cx - 12, cy - 14, 24, 28, col); R(cx - 15, cy - 11, 30, 22, col); R(cx - 17, cy - 7, 34, 14, col);
  }
  const HINTER = mixHell(C.yellow, 0.75);
  function kachel(c, k, style, haar) {
    const look = c.look;
    const bg = k ? mixHell(K[k].farbe, 0.6) : haar ? mixHell(haar, 0.6) : HINTER;
    return function (A, x, y, w, h) {
      rund(x, y, w, h, bg);
      if (style || haar) return gross(A, x, y, w, h, () => kopf(-5, -6, look, null, style, haar));
      puppe(x + (w >> 1), y + h - 6, look, k);
      if (!k) {
        const cx = x + (w >> 1);
        R(cx - 6, y + 8, 12, 1, C.inkSoft); P(cx - 7, y + 9, C.inkSoft); P(cx + 6, y + 9, C.inkSoft); R(cx, y + 5, 1, 3, C.inkSoft);
      }
    };
  }
  function kachelGesicht(c, s) {
    return function (A, x, y, w, h) {
      rund(x, y, w, h, HINTER);
      gross(A, x, y, w, h, () => {
        kopf(-5, -6, c.look, null, null, null, s);
        if (!s) { P(-8, 0, C.white); P(6, -2, '#cfefff'); P(6, 2, C.white); P(-7, 3, '#cfefff'); }   // Seifenbläschen
      });
    };
  }
  function kachelSchleife(i) {
    return function (A, x, y, w, h) { rund(x, y, w, h, HINTER); const cx = x + (w >> 1), cy = y + (h >> 1);
      if (bildDa(KACHEL_SCHLEIFE[i]) && A.spr(KACHEL_SCHLEIFE[i], cx + 0.5, cy, false, 'mitte')) return;
      R(cx - 7, cy - 4, 6, 8, SCHLEIFEN[i]); R(cx + 2, cy - 4, 6, 8, SCHLEIFEN[i]); R(cx - 1, cy - 2, 3, 4, mixKnoten(SCHLEIFEN[i])); };
  }
  function kachelFoehn(A, x, y, w, h) {
    rund(x, y, w, h, HINTER);
    const cx = x + (w >> 1), cy = y + (h >> 1);
    if (bildDa(KACHEL_FOEHN) && A.spr(KACHEL_FOEHN, cx - 9, cy - 5, false, 'oben')) return;
    R(cx - 8, cy - 5, 12, 7, C.ink); R(cx - 7, cy - 4, 10, 5, ROSA); R(cx + 4, cy - 3, 4, 3, CHROM_D); R(cx - 4, cy + 2, 3, 8, ROSA_D);
    P(cx + 10, cy - 4, C.white); P(cx + 11, cy - 1, C.white); P(cx + 10, cy + 2, C.white);
  }
  function kachelKamm(A, x, y, w, h) {
    rund(x, y, w, h, HINTER);
    const cx = x + (w >> 1), cy = y + (h >> 1);
    if (bildDa(KACHEL_KAMM) && A.spr(KACHEL_KAMM, cx - 10, cy - 3, false, 'oben')) return;
    R(cx - 10, cy - 3, 20, 3, C.purple);
    for (let i = 0; i < 9; i++) R(cx - 9 + i * 2, cy, 1, 4, C.purple);
  }

  // ---
  // Möbel zeichnen. Signatur draw(x, y, w, h, s, S, o, night). Höchstens ≈ 40 Rechtecke je Objekt.
  const ZEIGT = ['krone', 'fee', 'ritter', 'raumanzug', 'pirat', 'katze', 'hase', 'dino'];
  function kisteZeichnen(x, y, w, h, s) {
    const box = PS.Art.box, offen = s.open > 0;
    if (offen) {
      box(x, y - 4, w, 5, TRUHE_D);
      R(x + 1, y - 3, w - 2, 1, TRUHE_L);
      const z = ZEIGT[Math.abs(Math.floor(s.zeigt || 0)) % ZEIGT.length], cx = x + (w >> 1);
      switch (z) {
        case 'krone': R(cx - 3, y - 1, 7, 2, GOLD); P(cx - 3, y - 2, GOLD); P(cx, y - 3, GOLD); P(cx + 3, y - 2, GOLD); P(cx, y - 1, C.red); break;
        case 'fee': R(cx - 5, y - 2, 4, 4, FLUEGEL); R(cx + 2, y - 2, 4, 4, FLUEGEL); break;
        case 'ritter': R(cx - 3, y - 2, 6, 3, STAHL); R(cx - 1, y - 4, 2, 2, C.red); break;
        case 'raumanzug': R(cx - 4, y - 3, 8, 4, RAND); R(cx - 3, y - 2, 6, 3, GLAS); break;
        case 'pirat': R(cx - 5, y - 1, 10, 2, HUT); R(cx - 3, y - 3, 6, 2, HUT); P(cx, y - 2, C.yellow); break;
        case 'katze': R(cx - 4, y - 1, 8, 2, FELL_KATZE); R(cx - 4, y - 3, 2, 2, FELL_KATZE); R(cx + 2, y - 3, 2, 2, FELL_KATZE); break;
        case 'hase': R(cx - 3, y - 5, 2, 6, FELL_HASE); R(cx + 1, y - 5, 2, 6, FELL_HASE); P(cx - 2, y - 4, C.pink); P(cx + 2, y - 4, C.pink); break;
        default: R(cx - 4, y - 1, 8, 2, FELL_DINO); P(cx - 2, y - 2, ZACKEN); P(cx, y - 3, ZACKEN); P(cx + 2, y - 2, ZACKEN);
      }
    }
    box(x, y + 3, w, h - 3, TRUHE);
    R(x + 1, y + 4, w - 2, 1, TRUHE_L);
    R(x + 1, y + h - 2, w - 2, 1, TRUHE_D);
    R(x + 3, y + 4, 1, h - 6, GOLD_D); R(x + w - 4, y + 4, 1, h - 6, GOLD_D);
    P(x + 6, y + 7, C.yellow); P(x + 12, y + 6, C.pink); P(x + 13, y + 9, C.white); P(x + 5, y + 9, C.pink);
    R(x + 8, y + 6, 2, 2, GOLD);
    if (!offen) { box(x - 1, y, w + 2, 4, TRUHE_L); R(x, y + 1, w, 1, mixHellTruhe); R(x + 8, y + 2, 2, 2, GOLD); }
    R(x + 1, y + h, 2, 1, C.ink); R(x + w - 3, y + h, 2, 1, C.ink);
  }
  const mixHellTruhe = mixHell(TRUHE_L, 0.4);

  function stuhlZeichnen(x, y, w, h, s, S) {
    const box = PS.Art.box;
    const dreh = s._dreh != null ? S.time - s._dreh : 99;
    const phase = dreh < 1.2 ? Math.floor(dreh * 5) % 2 : 0;
    R(x + 2, y + h - 1, w - 4, 1, CHROM_D); R(x + 3, y + h - 2, w - 6, 1, CHROM);
    R(x + 6, y + h - 8, 2, 6, CHROM_D);
    R(x + 4, y + h - 5, 6, 1, CHROM);
    if (phase) box(x + 5, y + 1, 4, 11, ROSA_D);
    else {
      box(x + 2, y + 1, w - 4, 11, ROSA);
      R(x + 3, y + 2, w - 6, 1, ROSA_L);
      P(x + 5, y + 5, ROSA_D); P(x + 8, y + 5, ROSA_D); P(x + 5, y + 8, ROSA_D); P(x + 8, y + 8, ROSA_D);
    }
    box(x + 1, y + h - 11, w - 2, 4, ROSA);
    R(x + 2, y + h - 10, w - 4, 1, ROSA_L);
    R(x, y + h - 13, 3, 1, CHROM_D); R(x + w - 3, y + h - 13, 3, 1, CHROM_D);
    R(x, y + h - 12, 1, 2, CHROM_D); R(x + w - 1, y + h - 12, 1, 2, CHROM_D);
  }

  const BIRNEN = [[2, -1], [6, -1], [10, -1], [-1, 4], [-1, 10], [13, 4], [13, 10]];
  function spiegelZeichnen(x, y, w, h, s) {   // Spiegel bleibt nachts Spiegel (kein Nachthimmel)
    const box = PS.Art.box;
    box(x, y, w, h, GOLD_D);
    R(x + 1, y + 1, w - 2, 1, GOLD_L);
    R(x + 2, y + 2, w - 4, h - 4, GLAS);
    R(x + 3, y + 4, 1, 4, C.white); P(x + 4, y + 3, C.white); R(x + 9, y + 10, 1, 3, GLAS_L);
    const col = s.on ? BIRNE_AN : BIRNE_AUS;
    for (let i = 0; i < BIRNEN.length; i++) R(x + BIRNEN[i][0], y + BIRNEN[i][1], 2, 2, col);
  }

  function tischZeichnen(x, y, w, h, s, S) {
    const box = PS.Art.box;
    const kl = s._klimper != null ? S.time - s._klimper : 99;
    const hop = kl < 0.6 ? Math.floor(kl * 8) % 2 : 0;
    // Spiegelchen oben
    box(x + 4, y, 10, 9, ROSA);
    R(x + 5, y + 1, 8, 7, GLAS); P(x + 6, y + 2, C.white); R(x + 6, y + 3, 1, 2, C.white);
    R(x + 8, y + 9, 2, 2, ROSA_D);
    // Tischplatte und Schublade
    box(x, y + 10, w, 4, C.white);
    R(x + 1, y + 11, w - 2, 1, ROSA_L);
    box(x + 2, y + 13, w - 4, 4, ROSA);
    R(x + 8, y + 15, 2, 1, GOLD);
    // Beinchen
    R(x + 2, y + 17, 2, h - 17, HOLZ_D); R(x + w - 4, y + 17, 2, h - 17, HOLZ_D);
    // Farbtöpfchen (Durchwechseln: topf wählt das offene Töpfchen)
    const v = Math.abs(Math.floor(s.topf || 0)) % 3;
    for (let i = 0; i < 3; i++) {
      const tx = x + 1 + i * 3 + (i === 2 ? 9 : 0), ty = y + 7 - (i === v ? hop : 0);
      R(tx, ty, 3, 3, C.ink); P(tx + 1, ty + 1, TOPF[(i + v) % TOPF.length]);
      if (i === v) P(tx + 1, ty - 1, TOPF[(i + v) % TOPF.length]);
    }
    R(x + 15, y + 4, 1, 5, HOLZ_L); P(x + 15, y + 3, C.pink);
  }

  const HAENGT = [[3, UMHANG, UMHANG_D], [9, ROSA, ROSA_D], [15, FELL_DINO, mixInk(FELL_DINO)]];
  function staenderZeichnen(x, y, w, h, s, S) {
    R(x + 1, y + 2, 1, h - 3, HOLZ_D); R(x + w - 2, y + 2, 1, h - 3, HOLZ_D);
    R(x, y + 1, w, 2, HOLZ); R(x, y + 1, w, 1, HOLZ_L);
    R(x - 1, y + h - 1, 5, 1, HOLZ_D); R(x + w - 4, y + h - 1, 5, 1, HOLZ_D);
    const age = s._schwing != null ? S.time - s._schwing : 99;
    const amp = age < 1.6 ? 2 * (1 - age / 1.6) : 0;
    for (let i = 0; i < HAENGT.length; i++) {
      const hx = x + HAENGT[i][0] + Math.round(Math.sin(S.time * 7 + i * 1.7) * amp);
      P(hx + 1, y + 3, C.inkSoft);
      R(hx - 1, y + 4, 5, 1, C.inkSoft);
      PS.Art.box(hx - 1, y + 5, 5, 11 + (i === 1 ? 3 : 0), HAENGT[i][1]);
      R(hx, y + 6, 1, 8, HAENGT[i][2]);
      if (i === 1) R(hx - 2, y + 17, 7, 2, ROSA_L);
      if (i === 2) { P(hx + 1, y + 4, ZACKEN); }
    }
  }

  // ---
  // HD-Bilder (plan/04 §5.4): Blatt art/verkleiden.png. sprite(o, S, night) wählt den Frame nach dem Zustand,
  // den bisher die draw-Funktionen oben unterschieden haben; die bleiben als Rückfall (Mischbetrieb, H3 löscht sie).
  // Zähler: Kiste und Tisch zählen in s.zeigt bzw. s.topf (eigenes persist), ältere Stände in s.v.
  const zaehler = (s, k) => Math.abs(Math.floor((s[k] != null ? s[k] : s.v) || 0));
  const seit = (s, k, S) => (s[k] != null ? S.time - s[k] : 99);
  const BILD_KISTE = KISTE + '.zu', BILD_OFFEN = ZEIGT.map((z) => KISTE + '.offen.' + z);
  const BILD_TOPF = [0, 1, 2].map((v) => [TISCH + '.topf' + v, TISCH + '.topf' + v + '.hops']);
  const TAG_SCHWINGT = STAENDER + '.schwingt';
  const BILD_LICHT = SPIEGEL + '.licht';
  function kisteBild(o) {
    const s = o.state;
    return s.open > 0 ? BILD_OFFEN[zaehler(s, 'zeigt') % ZEIGT.length] : BILD_KISTE;
  }
  function stuhlBild(o, S) {   // Drehen: 1,2 s lang abwechselnd die schmale Seitenansicht
    const t = seit(o.state, '_dreh', S);
    return t >= 0 && t < 1.2 && Math.floor(t * 5) % 2 ? STUHL + '.dreh' : STUHL;
  }
  function spiegelBild(o) { return o.state.on ? SPIEGEL + '.an' : SPIEGEL + '.aus'; }
  function spiegelLicht(o) { return o.state.on ? BILD_LICHT : ''; }   // Glanz-Durchgang (nachts)
  function tischBild(o, S) {   // Klimpern: 0,6 s lang hopst das offene Töpfchen
    const s = o.state, t = seit(s, '_klimper', S);
    return BILD_TOPF[zaehler(s, 'topf') % 3][t >= 0 && t < 0.6 && Math.floor(t * 8) % 2 ? 1 : 0];
  }
  function staenderBild(o, S) {   // nach Tippen/Empfangen schaukeln die Kleider (frameTag), danach Ruhe
    const t = seit(o.state, '_schwing', S);
    if (!(t >= 0 && t < 1.2)) return STAENDER;
    return PS.Sprites && PS.Sprites.anim ? PS.Sprites.anim(TAG_SCHWINGT, t) : TAG_SCHWINGT + '.0';
  }

  // Partikel (plan/04 §5.7): Frame je Farbe, sonst wie bisher ein Rechteck (Bild fehlt oder lädt noch)
  const STOFF_BILD = [0, 1, 2, 3, 4, 5].map((i) => 'p.' + STOFF + '.' + i);   // STOFF_FARBEN[seed]
  const PUDER_BILD = [0, 1, 2, 3, 4].map((i) => 'p.' + PUDER + '.' + i);      // PUDER_FARBEN[seed]
  const WIRBEL_BILD = {};   // Farbe → Frame (Kostümfarben K[id].farbe; Gold/Krone = Grundbild)
  for (const k of KOSTUEME) WIRBEL_BILD[k.farbe] = 'p.' + WIRBEL + (k.id === 'krone' ? '' : '.' + k.id);
  WIRBEL_BILD[GOLD] = 'p.' + WIRBEL;
  const HAAR_BILD = 'p.' + HAAR;
  // Frame zeichnen, Anker aus dem Blatt (Partikel: Pivot); false = nicht gezeichnet
  const OPT_P = { flip: false, anchor: null, pal: null, alpha: null };
  function bild(A, name, x, y) { return !!name && !!PS.Sprites && PS.Sprites.drawable(name) && PS.Sprites.draw(A.g(), name, x, y, OPT_P); }
  // Schlüsselrampe Haar im Blatt (tools/pixel RAMPS.hairBrown, gleich FIG_KEY.hair der Figuren)
  const KEY_HAAR = ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'];
  const HAAR_PAL = {};
  const OPT_HAAR = { flip: false, anchor: null, pal: null, alpha: null };
  function haarPal(col) {
    const Sp = PS.Sprites;
    if (typeof col !== 'string' || !Sp || !Sp.recolor) return null;
    if (col in HAAR_PAL) return HAAR_PAL[col];
    return (HAAR_PAL[col] = Sp.recolor(HAAR_BILD, Sp.rampMap(KEY_HAAR, Sp.ramp(col) || KEY_HAAR)));
  }
  function haarPartikel(A, p) {
    const Sp = PS.Sprites;
    if (!Sp || !Sp.drawable(HAAR_BILD)) return false;
    OPT_HAAR.pal = haarPal(p.color || C.brown);
    return Sp.draw(A.g(), HAAR_BILD, p.x, p.y, OPT_HAAR);
  }

  // Kacheln der Bildtafel als Bild (Klecks rund() bleibt Code); false = Bild fehlt, dann die alte Zeichnung
  const KACHEL_FOEHN = 'ui.' + n('foehn'), KACHEL_KAMM = 'ui.' + n('kamm');
  const SCHLEIFE_NAMEN = ['rot', 'rosa', 'blau', 'gelb', 'lila', 'gruen'];
  const KACHEL_SCHLEIFE = SCHLEIFE_NAMEN.map((f) => 'ui.' + n('schleife-' + f));
  const bildDa = (name) => !!PS.Sprites && PS.Sprites.drawable(name);

  // Figuren-Schichten (plan/04 §6.4, Blatt art/figur.png): Namen der Frames für die Figur c im Rahmen F.
  // Gezeichnet wird noch mit draw (Rechtecke); die Teilbilder übernimmt die Figuren-Pipeline (hd/figuren).
  // Anker im Blatt: Rumpf-Ebenen (hinten, beine, rumpf, schulter) an (F.bx, F.bodyTop), Kopf-Kostüme (kopf) an
  // (hx = F.x − (hw >> 1), F.headTop), Schminke und Frisuren an der Kopfmitte oben (hx + hw/2, F.headTop, wie partAt);
  // nach rechts gezeichnet, Schwänze hinten (spiegeln).
  const HINTEN = { krone: 1, held: 1, fee: 1, raumanzug: 1, katze: 1, hase: 1, baer: 1, dino: 1 };
  const klasseB = (F) => 'b' + F.bw + 'x' + F.bh;
  const klasseK = (F) => 'k' + F.hw;
  function figurBilder(c, F, S) {
    const out = [], d = lesen(c);
    if (!d || !F) return out;
    const b = klasseB(F), kk = klasseK(F), t = F.t || 0;
    const k = d.k && K[d.k] ? d.k : null, kd = k ? K[k] : null;
    if (k) {
      if (HINTEN[k]) {
        let x = 'fig.hinten.' + b + '.' + n(k);
        if (k === 'fee') x += '.' + (Math.floor(t * 4) % 2);
        else if (k === 'held' && F.pose === 'walk' && Math.floor(t * 8) % 2) x += '.lauf';
        out.push(x);
      }
      if (k === 'flosse') out.push('fig.beine.' + b + '.' + n(k));
      else if (kd.bein) out.push('fig.beine.' + b + '.' + n(k) + (F.sitting ? '.sitz' : ''));
      out.push('fig.rumpf.' + b + '.' + n(k));
    }
    if (d.s) out.push('fig.schminke.' + kk + '.' + n(d.s));
    if (!kd || !kd.haube) {
      if (d.w && (!S || d.w > now(S))) out.push('fig.kopf.' + kk + '.' + n('foehn'));
      if (d.b != null && SCHLEIFE_NAMEN[d.b]) out.push('fig.kopf.' + kk + '.' + n('schleife-' + SCHLEIFE_NAMEN[d.b]));
    }
    if (k && k !== 'held') out.push('fig.kopf.' + kk + '.' + n(k));
    if (k === 'pirat') out.push('fig.schulter.' + n('papagei'));
    if (k === 'fee') out.push('item.' + n('zauberstab'));
    if (k === 'ritter') out.push('item.' + n('schild'), 'item.' + n('fahne') + '.' + (Math.floor(t * 3) % 2));
    return out;
  }
  // Rumpf-Anzug als Bild: Anker (F.bx, F.bodyTop), ohne Spiegeln – passt zur Figuren-Pipeline (hd/figuren partAt)
  function anzugBild(c, S, F) {
    if (ohne(F)) return null;
    const d = c.ext && c.ext[ID];
    return d && d.k && K[d.k] ? 'fig.rumpf.' + klasseB(F) + '.' + n(d.k) : null;
  }
  // Schminke als Bild: Pivot Kopfmitte oben (wie die Frisuren), nicht gespiegelt; fehlt der Frame, zeichnet draw
  function schminkBild(c, F) {
    if (ohne(F)) return null;
    const d = c.ext && c.ext[ID];
    return d && d.s && SCHMINKE.indexOf(d.s) >= 0 ? 'fig.schminke.' + klasseK(F) + '.' + n(d.s) : null;
  }

  // ---
  function rect(o) { return PS.Loc.of(o).objRect(o); }
  function kisteTippen(S, o, r) {
    r = r || rect(o);
    const s = o.state, cx = r.x + r.w / 2;
    s.open = 1.6;
    s.zeigt = (Math.floor(s.zeigt || 0) + 1) % ZEIGT.length;
    sfx(CHEST, { at: o });
    PS.Sim.puff(S, ortVon(o), STOFF, cx, r.y, 6, { vy: -55, g: 150, life: 1.4, spread: 5, floor: r.y + r.h - 1 });
    PS.Sim.puff(S, ortVon(o), 'sparkle', cx, r.y - 2, 3, { spread: 6 });
  }
  function stuhlTippen(S, o, r) {
    r = r || rect(o);
    o.state._dreh = S.time;
    sfx(SPIN, { at: o });
    PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + r.w / 2, r.y + 4, 3, { spread: 6 });
  }
  function spiegelTippen(S, o, r) {
    r = r || rect(o);
    o.state.on = !o.state.on;
    sfx(o.state.on ? LIGHTS : 'lamp', { at: o });
    if (o.state.on) PS.Sim.puff(S, ortVon(o), 'sparkle', r.x + r.w / 2, r.y, 4, { spread: 8 });
  }
  function tischTippen(S, o, r) {
    r = r || rect(o);
    const s = o.state;
    s._klimper = S.time;
    s.topf = (Math.floor(s.topf || 0) + 1) % 3;
    sfx(CLINK, { at: o });
    PS.Sim.puff(S, ortVon(o), PUDER, r.x + 6, r.y + 7, 5, { vy: -24, spread: 4, life: 1 });
  }
  function staenderTippen(S, o, r) {
    r = r || rect(o);
    o.state._schwing = S.time;
    sfx(SWISH, { at: o });
    PS.Sim.puff(S, ortVon(o), STOFF, r.x + r.w / 2, r.y + 10, 3, { vy: -10, g: 80, life: 1.2, spread: 6, floor: r.y + r.h - 1 });
  }

  // Ständer und Spiegel haben kein use: true = erledigt, die Figur landet davor (kein charDropped)
  function staenderEmpfangen(S, o, c) {
    o.state._schwing = S.time;
    const d = lesen(c);
    if (d && d.k) ausziehen(S, c);
    else {
      const k = zufallsKostuem(S, c);
      if (k) anziehen(S, c, k);
    }
    return true;
  }
  function spiegelEmpfangen(S, o, c) {
    o.state.on = true;
    puff(S, c, 'sparkle', c.x, kopfY(c), 6, { spread: 8 });
    sfx(LIGHTS, { at: c });
    jubeln(S, c, 1);
    freude(S, c, 'stolz', 2);
    return true;
  }

  // ---
  const STOFF_FARBEN = [C.red, C.pink, C.purple, GOLD, C.teal, C.green];
  const PUDER_FARBEN = [C.red, C.blue, C.yellow, C.pink, C.green];

  // ---
  function kostuemVon(c) { const d = lesen(c); return (d && d.k) || null; }
  function rolleArme(t, c) {
    switch (kostuemVon(c)) {
      case 'fee': case 'raumanzug': case 'hase': return ARME[3];
      case 'dino': case 'baer': case 'katze': return ARME[Math.floor(t * 2) % 2 ? 3 : 0];
      case 'ritter': case 'krone': case 'pirat': return ARME[2];
      case 'held': return ARME[Math.floor(t * 4) % 2 ? 2 : 3];
      default: return ARME[1 + (Math.floor(t * 4) % 2)];
    }
  }
  function rolleWippen(t, c) {
    switch (kostuemVon(c)) {
      case 'raumanzug': return -Math.round(Math.abs(Math.sin(t * 2)) * 3);
      case 'fee': return -2 - Math.round(Math.sin(t * 3));
      case 'dino': return Math.floor(t * 4) % 2;
      case 'hase': case 'flosse': return -Math.round(Math.abs(Math.sin(t * 5)) * 2);
      default: return 0;
    }
  }
  function rolleEffekt(S, c) {
    if (!sichtbar(S, c)) return;
    const k = kostuemVon(c), y = kopfY(c);
    switch (k) {
      case 'fee': puff(S, c, 'sparkle', c.x, c.y - 2, 3, { spread: 6, vy: -8, color: C.pink }); break;
      case 'raumanzug': puff(S, c, 'star', c.x, y - 2, 1, { vy: -10, life: 1.6 }); break;
      case 'dino':
        puff(S, c, 'sand', c.x, c.y - 1, 3, { vy: -20, g: 120, life: 0.7, floor: c.y, spread: 6 });
        sfx(U.chance(0.35) ? ROAR : 'land', { at: c, volume: 0.6, pitch: U.rand(0.95, 1.1) });
        break;
      case 'krone': case 'held': puff(S, c, WIRBEL, c.x, y + 4, 2, { spread: 6, vy: -16, color: GOLD }); break;
      case 'flosse': puff(S, c, 'bubble', c.x, y + 6, 2, { spread: 5, vy: -12 }); break;
      case 'pirat': if (U.chance(0.4) && PS.Sim.say) PS.Sim.say(c, 'happy', 2); break;
      default: puff(S, c, 'heart', c.x, y, 1, { vy: -14 });
    }
  }

  // ---
  // Klänge (03 §4: weich, kurz; Höhepunkt ≤ 0,20, Aktion ≤ 0,30)
  const SOUNDS = {};
  SOUNDS[POOF] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { ft: 'bandpass', f: 700 * p, f2: 2200 * p, gl: 0.18, q: 0.9, a: 0.012, r: 0.26, v: 0.32 * v });
    return A.T(c, d, t + 0.05, { f: 1568 * p, a: 0.004, r: 0.2, v: 0.08 * v, vib: [12, 8] });
  };
  SOUNDS[FANFARE] = function (A, c, d, t, p, v) {
    const fs = [392, 523, 659, 784];
    let end = t;
    for (let i = 0; i < fs.length; i++) {
      end = A.T(c, d, t + i * 0.09, { w: 'triangle', f: fs[i] * p, a: 0.006, h: i === 3 ? 0.18 : 0.03, r: i === 3 ? 0.35 : 0.1, v: 0.16 * v });
    }
    return end;
  };
  SOUNDS[SNIP] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { ft: 'bandpass', f: 2600 * p, q: 3, a: 0.003, r: 0.035, v: 0.5 * v });
    return A.N(c, d, t + 0.09, { ft: 'bandpass', f: 2900 * p, q: 3, a: 0.003, r: 0.035, v: 0.45 * v });
  };
  SOUNDS[DRYER] = function (A, c, d, t, p, v) {
    return A.N(c, d, t, { ft: 'bandpass', f: 1300 * p, q: 0.8, a: 0.08, h: 0.45, r: 0.25, v: 0.22 * v, trem: [18, 0.25] });
  };
  SOUNDS[ROAR] = function (A, c, d, t, p, v) {
    return A.VO(c, d, t, { fc: [[0, 330 * p], [0.12, 420 * p], [0.45, 260 * p]], F: [[0, 750, 1250], [0.25, 820, 1150], [0.45, 600, 950]],
      q: 4, a: 0.04, h: 0.18, r: 0.25, v: 0.55 * v, lp: 2000 });
  };
  SOUNDS[CHEST] = function (A, c, d, t, p, v) {
    A.T(c, d, t, { w: 'triangle', f: 260 * p, f2: 190 * p, gl: 0.08, a: 0.004, r: 0.12, v: 0.3 * v });
    return A.T(c, d, t + 0.09, { f: 1047 * p, f2: 1319 * p, gl: 0.08, a: 0.004, r: 0.18, v: 0.1 * v });
  };
  SOUNDS[CLINK] = function (A, c, d, t, p, v) {
    A.T(c, d, t, { f: 1760 * p, a: 0.002, r: 0.12, v: 0.13 * v });
    A.T(c, d, t + 0.07, { f: 2093 * p, a: 0.002, r: 0.1, v: 0.11 * v });
    return A.T(c, d, t + 0.13, { f: 1568 * p, a: 0.002, r: 0.12, v: 0.1 * v });
  };
  SOUNDS[LIGHTS] = function (A, c, d, t, p, v) {
    const fs = [1047, 1319, 1568];
    let end = t;
    for (let i = 0; i < fs.length; i++) end = A.T(c, d, t + i * 0.05, { f: fs[i] * p, a: 0.003, r: 0.18, v: 0.1 * v });
    return end;
  };
  SOUNDS[SPIN] = function (A, c, d, t, p, v) {
    return A.N(c, d, t, { ft: 'bandpass', f: 500 * p, f2: 1500 * p, gl: 0.4, q: 1.2, a: 0.05, h: 0.15, r: 0.3, v: 0.3 * v });
  };
  SOUNDS[SWISH] = function (A, c, d, t, p, v) {
    A.N(c, d, t, { ft: 'bandpass', f: 900 * p, f2: 600 * p, gl: 0.25, q: 1, a: 0.04, r: 0.22, v: 0.26 * v });
    return A.N(c, d, t + 0.18, { ft: 'bandpass', f: 700 * p, f2: 1000 * p, gl: 0.2, q: 1, a: 0.04, r: 0.2, v: 0.2 * v });
  };

  // ---
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const frei = [];
    if (Array.isArray(d.frei)) for (const k of d.frei) if (typeof k === 'string' && K[k] && K[k].preis && frei.indexOf(k) < 0) frei.push(k);
    const a = Number(d.anzahl);
    return { frei, anzahl: isFinite(a) ? U.clamp(Math.floor(a), 0, 1e6) : 0 };
  }
  function figurSaeubern(c) {
    if (!c || !c.ext || c.ext[ID] == null) return;
    const d = c.ext[ID];
    if (typeof d !== 'object' || Array.isArray(d)) { delete c.ext[ID]; return; }
    const out = {};
    if (typeof d.k === 'string' && K[d.k]) {
      out.k = d.k;
      if (d.a === 1) out.a = 1;
      if (typeof d.seit === 'number' && isFinite(d.seit)) out.seit = d.seit;
    }
    if (typeof d.s === 'string' && SCHMINKE.indexOf(d.s) >= 0) out.s = d.s;
    if (Number.isInteger(d.b) && d.b >= 0 && d.b < SCHLEIFEN.length) out.b = d.b;
    if (typeof d.w === 'number' && isFinite(d.w) && d.w > 0) out.w = d.w;
    if (Object.keys(out).length) c.ext[ID] = out; else delete c.ext[ID];
  }

  // Ring nur, wenn es hier passt: ein Verkleide-Ding im Ort oder a bzw. b trägt ein Kostüm (Teil 2: enges when)
  function hierPasst(S, a, b) {
    if (!b || b === a || b.stage === 'baby' || ortVon(b) !== ortVon(a)) return false;
    if (kostuemVon(a) || kostuemVon(b)) return true;
    const loc = ortVon(a);
    for (let i = 0; i < S.objects.length; i++) {
      const o = S.objects[i];
      if (!o.held && PS.World.hasTag(o, ID) && ortVon(o) === loc) return true;
    }
    return false;
  }
  // Aktion „zu einer Figur gehen und ihr etwas Gutes tun“ (Ring-Eintrag, KW9)
  function zuFigur(name, dur, cooldown, icon, wirkung, plan, when) {
    return {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown, plan,
      ring: { icon, on: 'char', minHerzen: 0, when(S, a, b) { return hierPasst(S, a, b) && when(b); } },
      run(S, c, pl) {
        const b = pl && findChar(S, pl.target);
        if (!b || b === c) return false;
        return PS.Sim.walkTo(S, c, { loc: b.loc, level: b.level, x: b.x + (b.x > c.x ? -10 : 10) }, { action: name, b: b.id, fromUser: !!pl.fromUser });
      },
      arrive(S, c, goal) {
        const b = findChar(S, goal.b);
        if (!b || b.loc !== c.loc || b.level !== c.level || Math.abs(b.x - c.x) > 40) return;
        c.dir = b.x >= c.x ? 1 : -1;
        PS.Sim.busy(S, c, { dur, pose: MALEN, action: name, data: { b: b.id, kind: !!goal.fromUser } });
      },
      done(S, c, data, interrupted) {
        const b = data && findChar(S, data.b);
        if (interrupted || !b) return;
        wirkung(S, c, b, data.kind);
        if (PS.Life.bump) PS.Life.bump(S, c, b, 2);
        puff(S, b, 'heart', b.x, kopfY(b), 2, { vy: -14 });
      },
    };
  }

  // ---
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Verkleiden',
    requires: ['grundhaus'], optional: ['ausbau', 'stadt', 'miteinander', 'gefuehle', 'geld'],
    canDisable: true,

    types: {
      [KISTE]: {
        w: 18, h: 12, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['verkleiden', 'spielzeug', 'kiste'], catalog: { group: 'spielen', order: 60 },
        state: { zeigt: 0 }, persist: ['zeigt'],   // Kostüm oben auf dem offenen Deckel
        draw: kisteZeichnen, tap: kisteTippen, receive: empfangen(kostuemTafel),
        use: {
          ads: { fun: 11 }, dur: 3.5, pose: ANPROBIEREN, slots: [9], sfx: CHEST, open: 1.6,
          appeal(S, c) {
            if (!autoErlaubt()) return 0.05;
            const d = lesen(c);
            return d && d.k ? 0.5 : 1.2;
          },
          end: kisteEnde,
        },
        sprite: kisteBild, spriteStates: ['zu'].concat(ZEIGT.map((z) => 'offen.' + z)),
      },
      [STUHL]: {
        w: 14, h: 20, movable: true, layer: PS.LAYER.FURN, place: 'innen',
        tags: ['verkleiden', 'friseur'], catalog: { group: 'spielen', order: 61, price: 6 },
        draw: stuhlZeichnen, tap: stuhlTippen, receive: empfangen(salonTafel),
        use: {
          ads: { fun: 8, hygiene: 4 }, dur: 5, pose: FRISIEREN, slots: [7], sitY: 7, sfx: SNIP,
          appeal() { return autoErlaubt() ? 1 : 0.3; },
          end: stuhlEnde,
        },
        sprite: stuhlBild, spriteStates: ['dreh'],
      },
      [SPIEGEL]: {
        w: 14, h: 18, wall: 24, movable: false, layer: PS.LAYER.WALL, place: 'innen',
        tags: ['verkleiden', 'spiegel', 'wand'], catalog: { group: 'deko', order: 62, price: 3 },
        draw: spiegelZeichnen, tap: spiegelTippen, receive: spiegelEmpfangen,
        sprite: spiegelBild, spriteStates: ['aus', 'an'], glowSprite: spiegelLicht,
      },
      [TISCH]: {
        w: 18, h: 22, movable: true, layer: PS.LAYER.FURN, place: 'innen',
        tags: ['verkleiden', 'schminke', 'skill:malen'], catalog: { group: 'spielen', order: 63, price: 5 },
        state: { topf: 0 }, persist: ['topf'],     // offenes Farbtöpfchen
        draw: tischZeichnen, tap: tischTippen, receive: empfangen(schminkTafel),
        use: {
          ads: { fun: 9 }, dur: 4, pose: SCHMINKEN, slots: [9], sfx: CLINK,
          appeal(S, c) {
            if (!autoErlaubt()) return 0.05;
            const d = lesen(c);
            return d && d.s ? 0.4 : 1;
          },
          end: tischEnde,
        },
        sprite: tischBild, spriteStates: ['topf0', 'topf0.hops', 'topf1', 'topf1.hops', 'topf2', 'topf2.hops'],
      },
      [STAENDER]: {
        w: 20, h: 28, movable: true, layer: PS.LAYER.TALL, place: 'innen',
        tags: ['verkleiden', 'deko'], catalog: { group: 'spielen', order: 64, price: 4 },
        draw: staenderZeichnen, tap: staenderTippen, receive: staenderEmpfangen,
        sprite: staenderBild, spriteStates: ['schwingt.0', 'schwingt.1', 'schwingt.2', 'schwingt.3'],
      },
    },

    // Zuhause: kein fester Platz (Belegungsplan, Lücke gehört dem Wäschekorb), alles über die Möbelkiste.
    // Dachboden (ausbau): Verkleide-Ecke links, vor der Gerümpelkiste (118–136) und der Leine (145).
    placements: [
      { id: n('dachboden-kiste'), type: KISTE, loc: 'ausbau:dachboden', level: 0, x: 40, ifFree: true },
      { id: n('dachboden-staender'), type: STAENDER, loc: 'ausbau:dachboden', level: 0, x: 62, ifFree: true },
      { id: n('dachboden-tisch'), type: TISCH, loc: 'ausbau:dachboden', level: 0, x: 88, ifFree: true },
    ],

    poses: {
      [ANPROBIEREN]: {
        face: 'happy',
        arms(t) { return ARME[Math.floor(t * 4) % 2 ? 1 : 2]; },
        bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; },
        fx: { every: 0.9, run(S, c, o) {
          if (!o || !sichtbar(S, c)) return;
          const r = rect(o);
          PS.Sim.puff(S, ortVon(o), STOFF, r.x + r.w / 2, r.y, 3, { vy: -45, g: 150, life: 1.2, spread: 5, floor: r.y + r.h - 1 });
          if (U.chance(0.5)) sfx(SWISH, { at: c, volume: 0.6 });
        } },
      },
      [FRISIEREN]: {
        sitting: true, face: 'happy',
        arms() { return ARME[0]; },
        fx: { every: 0.8, run(S, c) {
          if (!sichtbar(S, c)) return;
          const f = U.chance(0.7);
          sfx(f ? SNIP : DRYER, { at: c, volume: 0.6, pitch: U.rand(0.92, 1.08) });
          puff(S, c, HAAR, c.x, kopfY(c) + 1, 2, { spread: 5, vy: -6, g: 60, life: 1, color: c.look && c.look.hair });
        } },
      },
      [SCHMINKEN]: {
        face: 'happy',
        arms(t) { return ARME[Math.floor(t * 3) % 2 ? 2 : 0]; },
        fx: { every: 1.1, run(S, c) {
          if (!sichtbar(S, c)) return;
          puff(S, c, PUDER, c.x + 3, kopfY(c) + 5, 2, { spread: 3, vy: -8, life: 0.9 });
          sfx(CLINK, { at: c, volume: 0.5, pitch: U.rand(0.92, 1.08) });
        } },
      },
      [DREHEN]: {
        face: 'happy',
        arms() { return ARME[3]; },
        bob(t) { return -Math.round(Math.abs(Math.sin(t * 6)) * 2); },
      },
      [ROLLE]: {
        face: 'happy', arms: rolleArme, bob: rolleWippen,
        fx: { every: 1.2, run(S, c) { rolleEffekt(S, c); } },
      },
      [MALEN]: {
        face: 'happy',
        arms(t) { return ARME[Math.floor(t * 3) % 2 ? 2 : 0]; },
        fx: { every: 1, run(S, c) { puff(S, c, PUDER, c.x + c.dir * 6, kopfY(c) + 5, 2, { spread: 2, vy: -8, life: 0.8 }); } },
      },
    },

    charLayers: CHAR_LAYERS,
    looks: { hairStyle: FRISUREN },

    particles: {
      // HD: Frame je Farbe (Anker im Blatt = bisherige Ecke bzw. Mitte), Rechtecke nur als Rückfall
      [STOFF](A, p, x, y) {
        if (!p.color && bild(A, STOFF_BILD[Math.floor(p.seed * STOFF_FARBEN.length) % 6], p.x, p.y)) return;
        A.R(x, y, 2, 2, p.color || STOFF_FARBEN[Math.floor(p.seed * STOFF_FARBEN.length)]);
      },
      [WIRBEL](A, p, x, y) {
        const col = p.color || GOLD;
        if (bild(A, WIRBEL_BILD[col], p.x, p.y)) return;
        A.R(x - 1, y, 3, 1, col); A.R(x, y - 1, 1, 3, col);
      },
      [HAAR](A, p, x, y) { if (!haarPartikel(A, p)) A.R(x, y, 1, 2, p.color || C.brown); },
      [PUDER](A, p, x, y) {
        const i = Math.floor(p.seed * PUDER_FARBEN.length);
        if (!bild(A, PUDER_BILD[i], p.x, p.y)) A.R(x, y, 1, 1, PUDER_FARBEN[i]);
      },
    },

    icons: {
      [I_KRONE]: { rows: ['.......', 'y..y..y', 'yy.y.yy', 'yyyyyyy', 'yyryyyy', 'yyyyyyy', '.......'], pal: { y: GOLD, r: C.red } },
      [I_SCHERE]: { rows: ['k.....k', '.k...k.', '..k.k..', '...k...', '.kk.kk.', 'k..k..k', '.kk.kk.'], pal: { k: C.ink } },
      [I_FARBE]: { rows: ['...p...', '..ppp..', '.ppppp.', 'pppwppp', 'ppppppp', 'ppppppp', '.ppppp.'], pal: { p: C.pink, w: C.white } },
      [I_SCHLEIFE]: { rows: ['.......', 'rr...rr', 'rrr.rrr', 'rrrkrrr', 'rrr.rrr', 'rr...rr', '.......'], pal: { r: C.red, k: KNOTEN } },
      [I_PINSEL]: { rows: ['.....pp', '....ppp', '...kpp.', '..kk...', '.kk....', 'kk.....', 'k......'], pal: { p: C.pink, k: C.woodDark } },
    },

    sounds: SOUNDS,

    actions: {
      // Verkleidete Figuren spielen ihre Rolle (Fee schwebt, Dino stampft, Raumanzug hüpft …)
      [n('rolle')]: {
        band: 'wunsch', stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'], cooldown: 70,
        plan(S, c, ctx) {
          const d = lesen(c);
          if (!d || !d.k || !K[d.k]) return null;
          const u = ctx && ctx.urgency ? ctx.urgency(c, 'fun') : 0;
          return { score: Math.min(45, 20 + u * 0.4) };
        },
        run(S, c) {
          const d = lesen(c);
          if (!d || !d.k) return false;
          return PS.Sim.busy(S, c, { dur: 4.5, pose: ROLLE, action: n('rolle'), data: { k: d.k } });
        },
        done(S, c, data, interrupted) {
          if (interrupted) return;
          if (c.needs && typeof c.needs.fun === 'number') c.needs.fun = Math.min(100, c.needs.fun + 8);
          freude(S, c, 'verspielt', 1);
        },
      },
      // Miteinander-Rad (und selten von selbst): a malt b die Wange an bzw. steckt b eine Schleife ins Haar
      [n('anmalen')]: zuFigur(n('anmalen'), 3, 300, I_PINSEL, (S, c, b, kind) => schminken(S, b, kind ? naechsteSchminke(b) || SCHMINKE[0] : U.pick(SCHMINKE)),
        function (S, c) {
          if (!autoErlaubt()) return null;
          for (let i = 0; i < S.chars.length; i++) {
            const b = S.chars[i], d = lesen(b);
            if (b === c || b.loc !== c.loc || b.level !== c.level || b.mode !== 'idle' || b.stage === 'baby' || (d && d.s)) continue;
            if (Math.abs(b.x - c.x) < 120) return { score: 10, target: b.id };
          }
          return null;
        }, (b) => !(lesen(b) && lesen(b).s)),
      [n('schleife')]: zuFigur(n('schleife'), 2.5, 120, I_SCHLEIFE, (S, c, b) => {
        const d = lesen(b);
        frisieren(S, b, { schleife: ((d && d.b != null ? d.b : -1) + 1) % SCHLEIFEN.length });
      }, () => null, (b) => !(kostuemVon(b) && K[kostuemVon(b)].haube)),
      [n('drehen')]: {
        band: 'wunsch', cooldown: 0,
        plan() { return null; },
        run() { return false; },
        done(S, c, data, interrupted) { if (!interrupted) puff(S, c, 'sparkle', c.x, kopfY(c), 4, { spread: 8 }); },
      },
    },

    render: [{
      // Lichter des Salonspiegels leuchten nachts weiter (Glanz-Durchgang zwischen NIGHT und HELD)
      id: n('spiegellicht'), z: 75, loc: null,
      draw(A, S, view) {
        if (!view.night || bildDa(BILD_LICHT)) return;   // mit Bild: glowSprite des Spiegels (Kern-Glanz-Durchgang)
        for (let i = 0; i < S.objects.length; i++) {
          const o = S.objects[i];
          if (o.type !== SPIEGEL || !o.state.on || o.held || ortVon(o) !== view.loc) continue;
          const r = PS.Loc.of(o).objRect(o);
          for (let j = 0; j < BIRNEN.length; j++) A.R(r.x + BIRNEN[j][0], r.y + BIRNEN[j][1], 2, 2, BIRNE_AN);
        }
      },
    }],

    on: {
      // Waschbecken, Wanne, Dusche (Tag 'waschen'): Schminke ist ab
      objectUseEnd(e) {
        if (!e.c || !e.o || e.interrupted || !PS.World.hasTag(e.o, 'waschen')) return;
        abwaschen(e.S, e.c);
      },
      // Zubettgehen: von selbst angezogene Kostüme kommen mit Funkeln ab (Schlafanzug).
      // Vom Kind hingeschickt (fromUser) an Kiste, Stuhl oder Tisch: der Reihe nach statt zufällig.
      objectUseStart(e) {
        if (!e.c || !e.o) return;
        if (e.fromUser && PS.World.hasTag(e.o, ID)) e.c._vkDrop = e.S.time;
        if (!PS.World.hasTag(e.o, 'bett')) return;
        const d = lesen(e.c);
        if (d && d.k && d.a === 1) ausziehen(e.S, e.c);
      },
    },

    filters: {
      walkSpeed(v, e) {
        const d = e && e.c && lesen(e.c);
        if (!d || !d.k || !K[d.k]) return v;
        return v * K[d.k].tempo;
      },
    },

    // Rolle sichtbar machen: Fee schwebt, Raumanzug hüpft in Zeitlupe, Flosse hopst (nur stehend/gehend)
    tick(S) {
      const list = S && S.chars;
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        const c = list[i], d = c.ext && c.ext[ID];
        if (!d || !d.k) continue;
        const kk = K[d.k];
        if (!kk || !(kk.schweben || kk.huepfen) || (c.mode !== 'idle' && c.mode !== 'walk')) continue;
        const L = PS.Loc.of(c), fy = L && L.floorY ? L.floorY(c.level) : c.y;
        let off;
        if (kk.schweben) off = 2 + Math.round(Math.sin(S.time * 3) + 1);
        else if (c.mode !== 'walk') continue;
        else if (kk.huepfen === 1) off = Math.round(Math.abs(Math.sin(S.time * 2.2)) * 4);
        else off = Math.round(Math.abs(Math.sin(S.time * 6)) * 2);
        if (fy - off < c.y) c.y = fy - off;
      }
    },
    // Föhn-Wuschel vergeht, von selbst angezogene Kostüme nach einem halben Tag; Dino brummt manchmal
    tickSlow(S) {
      if (!S || !S.chars) return;
      const t = now(S);
      for (let i = 0; i < S.chars.length; i++) {
        const c = S.chars[i], d = c.ext && c.ext[ID];
        if (!d) continue;
        if (d.w && d.w <= t) { delete d.w; aufraeumen(c); continue; }
        if (d.k && d.a === 1 && typeof d.seit === 'number' && t - d.seit > AUTO_DAUER && c.mode === 'idle') { ausziehen(S, c); continue; }
        if (d.k === 'dino' && c.mode === 'walk' && sichtbar(S, c) && U.chance(0.25)) {
          puff(S, c, 'sand', c.x, c.y - 1, 2, { vy: -16, g: 120, life: 0.6, floor: c.y, spread: 4 });
          if (U.chance(0.08)) sfx(ROAR, { at: c, volume: 0.5 });
        }
      }
    },

    loaded(S) {
      if (!S || !S.chars) return;
      for (let i = 0; i < S.chars.length; i++) figurSaeubern(S.chars[i]);
      packDaten(S);
    },

    ui: {
      settings: {
        auto: { label: 'Figuren verkleiden und schminken sich auch von selbst', type: 'toggle', default: true },
      },
    },

    save: {
      sanitize(d) { return sanitize(d); },
    },

    api: {
      kostueme: () => KOSTUEME.map((k) => k.id),
      schminken_arten: () => SCHMINKE.slice(),
      kostuem: (S, c) => { const d = lesen(c); return (d && d.k) || null; },
      schminke: (S, c) => { const d = lesen(c); return (d && d.s) || null; },
      anziehen, ausziehen, schminken, abwaschen, frisieren, freischalten, istFrei,
      // HD-Vorbereitung: Frame-Namen der Figuren-Schichten (figur.png) für c im Rahmen F (Tests, Integration)
      figurBilder: (c, F, S) => figurBilder(c, F, S),
    },
  });
})(globalThis.PS = globalThis.PS || {});
