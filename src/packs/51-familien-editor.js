// Pack „Familienbuch“ (familien-editor, 01 §3 Nr. 6, Welle 1a).
// Tut: Knopf Familienbuch unten links (Köpfchen über einem offenen Buch). Die Bildtafel zeigt die Familie (Plus = neue Figur,
//      Gesicht antippen = umstylen), die Ablage (Ausgezogene antippen = zurückholen), mit `charakter` das Können und
//      Reiter anderer Packs (Fotos, Sticker …). Plus öffnet den Baukasten: Vorschau in doppelter Größe, Reiter für
//      Lebensstufe, Mädchen/Junge (plan/08 §3), Haut, Frisur, Haarfarbe, Outfit, Bart (Stile), Brille/Sommersprossen, Stimme und mit
//      `charakter` 2 von 10 Eigenschaften, dazu Würfel und Häkchen. Häkchen: Die neue Figur klingelt, kommt mit Koffer
//      durch die Tür, packt aus, alle kommen zum Begrüßen (Herzen) – sie wohnt jetzt da. Ausziehen: Figur auf die
//      Haustür ziehen (winkt, Koffer, Ablage). Umstylen: Figur auf den Spiegel, auf das Buch oder ein Gesicht im Buch.
//      Familienwand (Wand 30) mit bis zu 4 Porträts der Bewohner: Antippen → die Porträts winken, Gast darauf → zieht
//      ein, Figuren schauen sie gern an. Koffer als Hand-Ding und als Ding zum Hinstellen.
// Bietet: api (s. unten), Ereignisse 'familien-editor:einzug' {S, c, neu}, 'familien-editor:auszug' {S, c},
//      'familien-editor:umgestylt' {S, c}, 'familien-editor:eigenschaften' {S, c, eigenschaften}.
//      Fremde Reiter im Familienbuch: ein Pack liefert in seiner api `familienbuchReiter(S)` → { icon, order?, items }
//      oder eine Liste davon (items wie bei PS.UI.panel). Eigenschaften setzt `charakter` über
//      api.setzeEigenschaften(S, c, ids), Liste und Symbole aus api.EIGENSCHAFTEN/EIG_SYMBOL.
//      Listen für den Figurenmacher: looks.skin und looks.hair (nur Farben, 03 §2.3/§2.4), andere Packs hängen an.
//      look.geschlecht 'w' | 'm' (fehlt = offen) setzen Baukasten, Würfel (api.zufallsFigur(S, { stage?, geschlecht? }),
//      passend zum Alter) und Gründen; Wimpern zeichnet PS.Art.drawChar. api.setzeGeschlecht, api.bauKacheln für Tests.
// Nutzt: PS.Life (spawn mit Grund 'editor', leave, recall, setHome, setStage, away, family, bump, metrics, homeOf,
//      groupOf), PS.Sim (give, take, putDown, walkTo, busy, say, sfx, puff, outfits, gameNow), PS.UI (panel,
//      pushMode, popMode, mode), PS.Loc (home, get, entry, hotspots), PS.Feelings, PS.Skills, PS.Wallet (Preis über
//      catalog.price), PS.Settings; Ereignisse charDropped, charRemoved.
//      Optional: charakter, album, besuch, wachsen, miteinander (Ring-Eintrag „begrüßen“).
// Kern-Wünsche (offen): PS.UI.panel mit Knöpfen eines Modus daneben (dann könnte der Baukasten die Kern-Tafel nutzen
//      statt seiner eigenen Leiste).
// Stil: Farben aus PS.C bzw. gemischt, Umriss über box(), kein Text; Vorschau 2× nur über Offscreen-Canvas + drawImage.
// HD (plan/04 §5, H2 Teil 2): Typen, Hand-Ding, Konfetti, Symbole und die Kacheln der Tafeln zeichnen Bilder aus
//      art/familien-editor.* und art/figur.* (Frame-Namen im Kopf von art-src/familien-editor.mjs). Porträts,
//      Silhouetten und Stimmen-Gesichter werden mit PS.Sprites.recolor in Haut-, Haar- und Hemdfarbe umgefärbt.
//      Knöpfe, Kästen und Symbole zeichnet der Kern, Frisuren und Zubehör der Figuren-Kern (fig.haar.<k>.…).
//      Passend zum Alter (Eltern 19.12.2026): eine Tabelle ALTER für Würfel, Stufenwechsel und Kacheln.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'familien-editor';
  const N = (s) => ID + ':' + s;

  const BUCH = N('buch'), TAFEL = N('tafel'), BAU = N('baukasten'), BAU_TAFEL = N('bautafel');
  const WAND = N('familienwand'), KOFFER = N('koffer'), KONFETTI = N('konfetti');
  const POSE_AUSPACKEN = N('auspacken'), POSE_ANSCHAUEN = N('anschauen'), POSE_WINKEN = N('winken');
  const ACT_AUSPACKEN = N('koffer_auspacken'), ACT_BEGRUESSEN = N('begruessen');
  const SND_KLINGEL = N('family_doorbell'), SND_KOFFER = N('family_suitcase'), SND_WILLKOMMEN = N('family_welcome');
  const SND_WUERFEL = N('family_dice'), SND_BLAETTERN = N('family_page');

  const STUFEN = ['baby', 'kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const LAEUFT = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  // Haut- und Haarfarben nach 03 §2.3/§2.4 (als looks.skin/looks.hair registriert)
  const HAUT = ['#fbe3cf', '#f6d0b1', '#e2a982', '#c68a5c', '#9c6440', '#6e4430'];
  const HAAR = ['#3b2a2a', '#2e2326', '#8a4b2a', '#c8642e', '#f2c14e', '#f7e3a1', '#b8b2bf', '#eeeae4', '#f49ac1', '#7fd0e8', '#a27ad8'];
  // Gesichtsfarben zum dunkelsten Hautton (gehen im Figuren-Kern vor SKIN_EXTRA): Augen fast schwarz, Mund und Wangen
  // heller, damit das Lächeln auch nachts zu sehen ist (QA-HD haus-34). Die anderen Töne behalten die Kernfarben.
  const GESICHT = { '#6e4430': { cheek: '#c8705e', faceInk: '#0f090b', mouthOpen: '#e08a7c' } };
  const GESICHT_K = ['cheek', 'faceInk', 'mouthOpen'];
  const GESICHT_EIGEN = {};          // Werte aus GESICHT setzt dieses Pack; fremde (andere Packs) bleiben stehen
  for (const s of Object.keys(GESICHT)) for (const k of GESICHT_K) GESICHT_EIGEN[GESICHT[s][k]] = 1;
  const istHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
  /** Gesichtsfarben passend zu l.skin setzen oder entfernen; fremd gesetzte Werte aus quelle bleiben. */
  function gesichtsFarben(l, quelle) {
    const g = GESICHT[String(l.skin).toLowerCase()] || null;
    for (const k of GESICHT_K) {
      const v = quelle ? quelle[k] : undefined;
      if (istHex(v) && !GESICHT_EIGEN[v.toLowerCase()]) l[k] = v;
      else if (g) l[k] = g[k];
      else delete l[k];
    }
    return l;
  }
  const FRISUREN_KERN = ['short', 'long', 'pigtails'];
  const STIMMEN = [{ pitch: 320, mund: 0 }, { pitch: 235, mund: 1 }, { pitch: 160, mund: 2 }];   // hoch, mittel, tief
  // Stimmen-Kachel zur Tonhöhe: die nächste der drei (Standard Mann 150 → tief, Oma 215 → mittel)
  const stimmTon = (p) => STIMMEN.reduce((a, s) => (Math.abs(s.pitch - p) < Math.abs(a - p) ? s.pitch : a), 320);
  // Mädchen/Junge (plan/08 §3): look.geschlecht 'w' | 'm', fehlt = offen. Selbstbeschreibung, keine Regel: Farben,
  // Outfits, Bart und Brille bleiben für alle. Typische Frisuren je Seite (Name ohne Pack-Präfix) nur für Vorschläge.
  const TYPISCH = { w: ['long', 'pigtails', 'zoepfe', 'zopf', 'dutt', 'pferdeschwanz', 'prinzessin', 'bob'], m: ['short', 'igel', 'wuschel'] };
  const kurzN = (fr) => String(fr).slice(String(fr).indexOf(':') + 1);
  const typisch = (fr, g) => TYPISCH[g].indexOf(kurzN(fr)) >= 0;
  const geschlecht = (l) => (obj(l) && (l.geschlecht === 'w' || l.geschlecht === 'm') ? l.geschlecht : null);
  // Standardstimme: Baby 420, Kleinkind 380, Kind 320, Teen 280; Erwachsen w 235, m 150; Senior w 215, m 140
  const KIND_TON = { baby: 420, kleinkind: 380, teen: 280 };
  const stimmeFuer = (st, g) => (st === 'erwachsen' ? (g === 'm' ? 150 : 235) : st === 'senior' ? (g === 'm' ? 140 : 215) : KIND_TON[st] || 320);
  // Vorschlag-Frisur: kurz; Baby Löckchen, Mädchen Zöpfe, Teen und Frau lang, Oma Dutt
  const typFrisur = (st, g) => (g === 'm' ? 'short' : st === 'baby' ? N('locken') : st === 'senior' ? N('dutt') : st === 'erwachsen' || st === 'teen' ? 'long' : 'pigtails');
  // Was zur Stufe passt (Eltern: „nichts, was älter ausschaut, kein Baby mit Bart“): grau = graue/weiße Haarfarbe, alt =
  // grosseltern:dutt, dutt, bart (Würfel nur 'm'), brille, zub = Zubehör, kurz = nur kurzes Haar. Sonst alles frei.
  const ALTER = { baby: { kurz: 1 }, kleinkind: { zub: 1 }, kind: { zub: 1, brille: 1 }, teen: { zub: 1, brille: 1, dutt: 1 },
    erwachsen: { zub: 1, brille: 1, dutt: 1, bart: 1 }, senior: { zub: 1, brille: 1, dutt: 1, bart: 1, grau: 1, alt: 1 } };
  const KURZ = ['short', 'locken', 'igel', 'wuschel'];
  // grau/weiß: fast ohne Farbe und hell (#b8b2bf, #eeeae4, Opas #b8b4bc, jede andere aus looks.hair)
  function grau(col) {
    const v = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col), r = v ? [1, 2, 3].map((i) => parseInt(v[i], 16)) : [0, 99];
    return Math.max(...r) >= 120 && Math.max(...r) - Math.min(...r) <= 28;
  }
  const istStufe = (st) => STUFEN.indexOf(st) >= 0, al = (st) => (istStufe(st) ? ALTER[st] : ALTER.senior);   // unbekannt: alles
  const PASST = {
    hair: (col, st) => !grau(col) || !!al(st).grau,
    hairStyle: (fr, st) => (fr === 'grosseltern:dutt' ? !!al(st).alt : kurzN(fr) === 'dutt' ? !!al(st).dutt : !al(st).kurz || KURZ.indexOf(kurzN(fr)) >= 0),
    beard: (b, st) => !b || !!al(st).bart,
    zub: (a, st) => !!al(st).zub && (!/brille/.test(a) || !!al(st).brille),
  };
  /** Stufe im Entwurf d wechseln: Unpassendes sanft ersetzen und merken (d.merk), Gemerktes zurück, wenn es wieder passt
   *  und der Ersatz noch steht; Stimme folgt, wenn sie der Standard war. */
  function setzeStufe(d, st) {
    if (d.stage === st || !istStufe(st)) return;
    const l = d.look, m = d.merk || (d.merk = {}), g = geschlecht(l), vor = d.stage;
    d.stage = st;
    for (const k of ['hair', 'hairStyle', 'beard']) {
      if (m[k] && l[k] === m[k][1] && PASST[k](m[k][0], st)) { l[k] = m[k][0]; delete m[k]; }
      if (PASST[k](l[k], st)) continue;
      const e = k === 'hair' ? HAAR[2] : k === 'beard' ? false : typFrisur(st, g || (typisch(l.hairStyle, 'w') ? 'w' : 'm'));
      m[k] = [l[k], e];
      l[k] = e;
    }
    const z = m.zub || [];
    m.zub = l.accessories.filter((a) => !PASST.zub(a, st));
    for (const a of z) if (l.accessories.indexOf(a) < 0) (PASST.zub(a, st) ? l.accessories : m.zub).push(a);
    l.accessories = l.accessories.filter((a) => PASST.zub(a, st));
    if (d.voice.pitch === stimmeFuer(vor, g)) d.voice = { pitch: stimmeFuer(st, g) };
  }
  const vergiss = (d, k) => { if (d.merk) delete d.merk[k]; };
  // Frisur einer Seite: die eigene, wenn sie dazu typisch ist, sonst der Vorschlag (Kachel-Vorschau)
  const frisurFuer = (l, st, g) => (typisch(l.hairStyle, g) ? l.hairStyle : typFrisur(st, g));
  /** Mädchen/Junge im Entwurf d wählen; einmal Vorschläge (Frisur nur, wenn typisch für die andere Seite; Bart aus bei w; Stimme). */
  function setzeGeschlecht(d, g) {
    if (d.look.geschlecht === g) return;
    d.look.geschlecht = g;
    if (typisch(d.look.hairStyle, g === 'w' ? 'm' : 'w')) d.look.hairStyle = typFrisur(d.stage, g);
    if (g === 'w') d.look.beard = false;
    d.voice = { pitch: stimmeFuer(d.stage, g) };
  }
  const KOENNEN = ['kochen', 'malen', 'musik', 'sport', 'lernen', 'gaertnern', 'basteln'];
  const NEU_SEK = 90;            // so lange kommen die anderen zum Begrüßen (Spielsekunden)

  // Farben (einmal gemischt)
  const GELB = '#fff3b0', CREME = '#fffaf2';
  const ROT = '#d9544d', ROT_H = U.mix(ROT, C.white, 0.35), ROT_D = U.mix(ROT, C.ink, 0.3);
  const SILHUETTE = U.mix(C.grey, C.white, 0.25);
  const HAPPY = { hunger: 90, energy: 90, fun: 90, hygiene: 90 };
  const HELL = {}, hell = (col) => HELL[col] || (HELL[col] = U.mix(col, C.white, 0.35));
  const SPROSS = {}, spross = (col) => SPROSS[col] || (SPROSS[col] = U.mix(col, C.brown, 0.5));

  // ---------------------------------------------------------------------------
  // HD-Bilder (plan/04 §2.3, §5): Frame-Namen im Pack-Atlas
  const SPR = {
    kofferOffen: KOFFER + '.offen', item: 'item.' + KOFFER,
    portraet: 'fig.' + N('portraet'),
    silhouette: 'fig.' + N('silhouette'), stimme: 'ui.' + N('stimme'),
    plus: 'ui.' + N('plus'), tuer: 'ui.' + N('tuer'), koennen: 'ui.' + N('koennen'), punkt: 'ui.' + N('punkt'),
    konfetti: 'p.' + KONFETTI,
  };
  // Schlüsselrampen der umgefärbten Frames (gleich KEY in art-src/familien-editor.mjs = FIG_KEY im Figuren-Kern)
  const KEY = {
    skin: ['#a8604f', '#e3a98d', '#f6d0b1', '#fde3cc', '#fff4e8'],
    hair: ['#4e2828', '#6e3a2c', '#8a4b2a', '#ad6838', '#cf8b52'],
    cloth1: ['#652f6e', '#a13ea7', '#c040b8', '#d67ec0', '#ecc2e1'],
    cheek: '#f7a3a3', eye: '#3b2a2b', mouth: '#a3443e',
  };
  // Bild da und dekodiert? (ohne PS.Sprites oder Bilddaten: nein → alter Code)
  const kann = (name) => !!PS.Sprites && typeof PS.Sprites.drawable === 'function' && PS.Sprites.drawable(name);
  const OPT = { flip: false, anchor: null, pal: null, alpha: null };
  // Frame zeichnen; anchor 'oben' = linke obere Ecke (x, y), sonst Pivot-Slice bzw. unten links
  function bild(A, name, x, y, anchor, pal) {
    OPT.anchor = anchor || null;
    OPT.pal = pal || null;
    return PS.Sprites.draw(A.g(), name, x, y, OPT);
  }
  // Zielrampe einer Farbe: handgezeichnete Kern-Rampe (PS.Art.figRamp, Figuren-Kern), sonst PS.Sprites.ramp
  const rampe = (col) => (typeof PS.Art.figRamp === 'function' ? PS.Art.figRamp(col) : PS.Sprites.ramp(col));
  // Umfärbe-Schlüssel je Gruppe und Farben; recolor legt die Variante einmal an, danach nur Nachschlagen
  const PALS = new Map();
  function farben(group, skin, hair, shirt) {
    const sig = group + '|' + (skin || '') + '|' + (hair || '') + '|' + (shirt || '');
    if (PALS.has(sig)) return PALS.get(sig);
    const Sp = PS.Sprites, map = {};
    if (skin) Sp.rampMap(KEY.skin, rampe(skin), map);
    if (hair) Sp.rampMap(KEY.hair, rampe(hair), map);
    if (shirt) Sp.rampMap(KEY.cloth1, rampe(shirt), map);
    const gs = skin ? GESICHT[String(skin).toLowerCase()] : null;     // Porträt: Augen, Mund, Wangen wie die Figur
    if (gs) { map[KEY.cheek] = gs.cheek; map[KEY.eye] = gs.faceInk; map[KEY.mouth] = gs.mouthOpen; }
    const key = typeof Sp.recolor === 'function' ? Sp.recolor(group, map) || null : null;
    if (PALS.size >= 64) PALS.clear();
    PALS.set(sig, key);
    return key;
  }

  // ---------------------------------------------------------------------------
  // Symbole 7×7 (Knöpfe und Reiter einfarbig ink; Eigenschaften bunt)
  const K = { k: C.ink };
  const ic = (rows, pal) => ({ rows, pal: pal || K });
  const ICONS = {
    [BUCH]: ic(['.kk.kk.', '.kk.kk.', '.......', 'kkk.kkk', 'k..k..k', 'k..k..k', 'kkkkkkk']),   // Köpfchen über offenem Buch
    [N('familie')]: ic(['.kk....', 'kkkk.k.', '.kk.kkk', '.....k.', 'kkkk.k.', 'kkkkkkk', 'kkkkkkk']),
    [N('ablage')]: ic(['..kkk..', '..k.k..', 'kkkkkkk', 'k.....k', 'kkkkkkk', 'k.....k', 'kkkkkkk']),
    [N('stern')]: ic(['...k...', '..kkk..', 'kkkkkkk', '.kkkkk.', '..kkk..', '.kk.kk.', '.k...k.']),
    [N('stufe')]: ic(['.k.....', 'kkk....', '.k...k.', 'kkk.kkk', '.k...k.', '.k..k.k', 'k.k.k.k']),
    [N('geschlecht')]: ic(['.kk..kk', 'kkkkkkk', 'k..kk..', 'k..kk..', 'k.k.kkk', 'k.k....', '.......']),   // zwei Köpfe: lang, kurz
    [N('haut')]: ic(['.kkkkk.', 'k.....k', 'k.k.k.k', 'k.....k', 'k.kkk.k', 'k.....k', '.kkkkk.']),
    [N('frisur')]: ic(['.kkkkk.', 'kkkkkkk', 'kk...kk', 'kk.k.kk', 'k.....k', 'k..k..k', '.kkkkk.']),
    [N('haarfarbe')]: ic(['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', 'kkkk.kk', '.kkk.k.', '..kkk..']),
    [N('kleid')]: ic(['.kk.kk.', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '.kkkkk.', '.kkkkk.', '.kkkkk.']),
    [N('extras')]: ic(['.......', '.......', 'kkk.kkk', 'k.kkk.k', 'kkk.kkk', '.......', '.......']),
    [N('bart')]: ic(['.......', 'k.....k', 'k.kkk.k', 'kk...kk', 'kkkkkkk', '.kkkkk.', '..kkk..']),
    [N('mund')]: ic(['.......', 'kkkkkkk', 'k.....k', '.k...k.', '..kkk..', '.......', '.......']),
    [N('herz')]: ic(['.kk.kk.', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...']),
    [N('haken')]: ic(['......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....', '.......'], { g: '#3f8f3d' }),
    [N('wuerfel')]: ic(['kkkkkkk', 'k.....k', 'k.k...k', 'k..k..k', 'k...k.k', 'k.....k', 'kkkkkkk']),
    [N('plus')]: ic(['..kkk..', '..kkk..', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', '..kkk..', '..kkk..']),
    [N('winken')]: ic(['.k.k.k.', '.k.k.k.', '.kkkkkk', 'kkkkkk.', '.kkkkk.', '..kkk..', '..kkk..']),
    [N('koffer')]: ic(['..kkk..', '..k.k..', 'rrrrrrr', 'rrryrrr', 'rrrrrrr', 'rdrrrdr', 'rrrrrrr'], { k: C.ink, r: ROT, d: ROT_D, y: C.yellow }),
    [N('aa')]: ic(['.k.....', 'k.k....', 'k.k.kk.', 'kkk...k', 'k.k.kkk', 'k.kk..k', '.....kk']),   // „Aa“ (Namen, Eltern)
    [N('tier')]: ic(['.k...k.', 'kkk.kkk', '.k...k.', '...k...', '.kkkkk.', 'kkkkkkk', '.kkkkk.']),   // Pfote
    [N('haus')]: ic(['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.k...k.', '.k.k.k.', '.kkkkk.']),
  };

  // ---------------------------------------------------------------------------
  // Kleine Helfer
  const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const now = (S) => PS.Sim.gameNow(S) || 0;
  const home = () => PS.Loc.home;
  const locOf = (e) => PS.Life.locOf(e);
  const hoehe = (c) => PS.Sim.metricsOf(c).h;
  const findChar = (S, id) => PS.Sim.findChar(S, id);
  const darfEinziehen = () => PS.Settings.get(ID, 'einziehen') !== false;
  const gruppe = (locId) => PS.Life.groupOf(locId);
  // Bewohner des Hauses: Zuhause in der Ortsgruppe von PS.Loc.home (Gäste: home null)
  const istBewohner = (c, S) => !!c && PS.Haushalt.istEigen(S, PS.Life.homeOf(c));
  function bewohner(S) {
    const out = [];
    for (const c of S.chars) if (istBewohner(c, S)) out.push(c);
    return out;
  }
  function hauswahl(S) {
    const loc = PS.UI && PS.UI.center && PS.UI.center().loc;
    const c = findChar(S, S.selectedId), h = c && PS.Life.homeOf(c);
    return PS.Haushalt.istEigen(S, loc) ? gruppe(loc) : PS.Haushalt.istEigen(S, h) ? gruppe(h) : home();
  }
  function eingang(loc) {
    const L = PS.Loc.get(loc || home()), e = L.entry;
    return { loc: L.id, level: e.level, x: e.x };
  }
  // Ein Platz mitten im Haus (Wohnzimmer, sonst ein Stück hinter dem Eingang)
  function drinnen(loc) {
    const L = PS.Loc.get(loc || home()), e = eingang(L.id);
    const rooms = (L && L.rooms) || [];
    for (const r of rooms) if (r.id === 'wohnen' && r.level === 0) return { loc: e.loc, level: 0, x: Math.round((r.x0 + r.x1) / 2) };
    return { loc: e.loc, level: e.level, x: Math.max(20, e.x - 70) };
  }
  function hatTag(o, tag) {
    const t = o && PS.R.types[o.type];
    return !!(t && t.tags && t.tags.indexOf(tag) >= 0);
  }
  function puffAn(S, c, kind, n, opts) {
    if (!c) return;
    PS.Sim.puff(S, locOf(c), kind, c.x, c.y - hoehe(c) - 2, n, opts || { spread: 6 });
  }

  // Namen (nur für Eltern): Leerraum zusammengezogen, höchstens 24 Zeichen; leer = kein Name
  const name = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 24) : '');

  // Packweite Daten (S.ext[ID]); sanitize ist auch der Initialisierer
  function sanitize(d) {
    d = obj(d) ? d : {};
    const neu = [];
    for (const e of Array.isArray(d.neu) ? d.neu : []) {
      if (!obj(e) || typeof e.id !== 'string' || !e.id || e.id.length > 60 || !isFinite(Number(e.bis))) continue;
      const gruss = Array.isArray(e.gruss) ? e.gruss.filter((x) => typeof x === 'string' && x.length <= 60).slice(0, 24) : [];
      neu.push({ id: e.id, bis: Number(e.bis), gruss });
    }
    const n = Number(d.einzuege), fam = name(d.familie);
    const out = { neu: neu.slice(-4), einzuege: isFinite(n) ? U.clamp(Math.floor(n), 0, 1e6) : 0 };
    if (fam) out.familie = fam;                     // Familienname (Eltern, plan/06 §3), Spielname „Familie …“
    return out;
  }
  function daten(S) {
    const ext = S.ext || (S.ext = {});
    if (!obj(ext[ID])) ext[ID] = sanitize();
    return ext[ID];
  }
  function istNeu(S, id) {
    const d = daten(S), t = now(S);
    for (const e of d.neu) if (e.id === id && e.bis > t) return e;
    return null;
  }

  // ---------------------------------------------------------------------------
  // Aussehen aus der Registry (looks.skin/looks.hair: Farben, auch { skin }/{ hair } anderer Packs)
  const farbe = (e) => (typeof e === 'string' ? e : obj(e) ? e.skin || e.hair || null : null);
  function liste(reg, fallback) {
    const l = PS.R.looks[reg];
    const out = [];
    if (Array.isArray(l)) for (const e of l) { const f = farbe(e); if (f && out.indexOf(f) < 0) out.push(f); }
    return out.length ? out : fallback.slice();
  }
  const hautListe = () => liste('skin', HAUT);
  const haarListe = () => liste('hair', HAAR);
  function frisuren() {
    const reg = PS.R.looks.hairStyle || {};
    const out = FRISUREN_KERN.slice();
    for (const k of Object.keys(reg)) {
      const kurz = k.indexOf(ID + ':') === 0 ? k.slice(ID.length + 1) : null;
      if (out.indexOf(k) >= 0 || (kurz && reg[kurz])) continue;     // eigene nur, wenn es die Frisur nicht schon gibt
      out.push(k);
    }
    return out;
  }
  function zubehoer() {
    const reg = PS.R.looks.accessory || {};
    const out = [];
    for (const k of Object.keys(reg)) {
      const kurz = k.indexOf(ID + ':') === 0 ? k.slice(ID.length + 1) : null;
      if (kurz && reg[kurz]) continue;
      out.push(k);
    }
    return out;
  }
  const outfitListe = () => PS.Sim.outfits();
  // Alltagskleider (ohne alltag: false = Wetter-, Arbeits-, Verkleidungs-Kleider, ohne Schlafanzug)
  function alltagsOutfits() {
    const l = outfitListe(), out = [];
    for (let i = 0; i < l.length; i++) if (l[i] && l[i].alltag !== false && l[i].style !== 'pyjama') out.push(i);
    return out.length ? out : [0];
  }
  // Eigenschaften von charakter (api.EIGENSCHAFTEN, Symbole 'charakter:<EIG_SYMBOL>'); ohne charakter leer
  function eigenschaftsListe() {
    const api = PS.Packs.api('charakter');
    const l = api && Array.isArray(api.EIGENSCHAFTEN) ? api.EIGENSCHAFTEN : [];
    const sym = (api && api.EIG_SYMBOL) || {};
    const out = [];
    for (const id of l) if (typeof id === 'string') out.push({ id, icon: sym[id] ? 'charakter:' + sym[id] : null });
    return out;
  }

  // ---------------------------------------------------------------------------
  // Entwurf (Baukasten) und Würfel
  // opts.stage/opts.geschlecht bleiben, sonst zufällig (Mädchen/Junge 50/50); der Rest passt zur Stufe (ALTER),
  // die Frisur zu 80 % typisch (jede einmal, eigene vor fremden), eine Brille, Bart (m) zu 60 %; Farben, Outfits aus allen
  function einmal(l) {
    const m = {};
    for (const f of l) if (!m[kurzN(f)] || f.indexOf(ID) === 0) m[kurzN(f)] = f;
    return Object.values(m);
  }
  function zufallsFigur(S, opts) {
    opts = opts || {};
    const stage = istStufe(opts.stage) ? opts.stage : U.pick(['kleinkind', 'kind', 'kind', 'teen', 'erwachsen', 'erwachsen', 'erwachsen', 'senior']);
    const haare = haarListe().filter((c) => PASST.hair(c, stage)), graue = haare.filter(grau);
    const haar = (graue.length && U.chance(0.6) ? U.pick(graue) : U.pick(haare)) || HAAR[2];
    const g = opts.geschlecht === 'w' || opts.geschlecht === 'm' ? opts.geschlecht : U.chance(0.5) ? 'w' : 'm';
    const alle = einmal(frisuren().filter((f) => PASST.hairStyle(f, stage))), typ = alle.filter((f) => typisch(f, g)), rest = alle.filter((f) => !typisch(f, g));
    const look = {
      skin: U.pick(hautListe()), hair: haar, hairStyle: U.pick(typ.length && (!rest.length || U.chance(0.8)) ? typ : rest) || 'short',
      outfit: U.pick(alltagsOutfits()), beard: g === 'm' && !!ALTER[stage].bart && U.chance(0.6) && U.pick(PS.Art.BEARDS), accessories: [], geschlecht: g,
    };
    gesichtsFarben(look);
    const p = stage === 'senior' ? 0.4 : 0.15, z = zubehoer().filter((a) => PASST.zub(a, stage)), br = z.filter((a) => /brille/.test(a));
    if (br.length && U.chance(p)) look.accessories.push(U.pick(br));
    for (const a of z) if (/sommersprossen/.test(a) && U.chance(p)) look.accessories.push(a);
    const eig = [];
    if (PS.Packs.has('charakter')) {
      const l = eigenschaftsListe();
      while (eig.length < 2 && l.length >= 2) { const e = U.pick(l).id; if (eig.indexOf(e) < 0) eig.push(e); }
    }
    return { stage, look, voice: { pitch: stimmeFuer(stage, g) }, eig };
  }

  function lookKopie(l) {
    l = l || {};
    const k = gesichtsFarben({ skin: l.skin || HAUT[1], hair: l.hair || HAAR[2], hairStyle: l.hairStyle || 'short',
      outfit: Number.isInteger(l.outfit) ? l.outfit : 0, beard: PS.Art.beardStyle(l.beard),
      accessories: Array.isArray(l.accessories) ? l.accessories.slice() : [] }, l);
    if (geschlecht(l)) k.geschlecht = l.geschlecht;
    return k;
  }

  // Entwurf zu Figur c; ohne c eine neue wie vom Würfel (Stufe stage, sonst zufällig)
  function neuerEntwurf(S, c, stage) {
    // fest: Stufe/Mädchen/Junge gewählt, der Würfel behält sie
    if (!c) {
      const z = zufallsFigur(S, { stage });
      return { charId: null, stage: z.stage, look: z.look, voice: z.voice, eig: z.eig, name: '', seit: S.time || 0, jubel: S.time || 0, rede: -9, wackel: -9,
        fest: { stufe: istStufe(stage), gs: false } };
    }
    const eig = [];
    if (PS.Packs.has('charakter')) for (const e of eigenschaftsListe()) if (eig.length < 2 && PS.Skills.has(S, c, e.id)) eig.push(e.id);
    return { charId: c.id, stage: PS.Life.stage(c), look: lookKopie(c.look), voice: { pitch: (c.voice && c.voice.pitch) || 235 },
      eig, name: name(c.name), seit: S.time || 0, jubel: -9, rede: -9, wackel: -9, fest: { stufe: true, gs: !!geschlecht(c.look) } };
  }

  function specAus(d) {
    const s = { stage: d.stage, look: lookKopie(d.look), voice: { pitch: d.voice.pitch }, home: home(),
      fam: { partner: null, parents: [] }, eigenschaften: d.eig.slice() };
    if (name(d.name)) s.name = name(d.name);
    return s;
  }
  // Entwurf aus einem spec (Gründen: Figur in der Reihe umstylen)
  function entwurfAus(S, spec) {
    const d = neuerEntwurf(S, null);
    if (STUFEN.indexOf(spec.stage) >= 0) d.stage = spec.stage;
    if (obj(spec.look)) d.look = lookKopie(spec.look);
    if (spec.voice && isFinite(Number(spec.voice.pitch))) d.voice = { pitch: Number(spec.voice.pitch) };
    d.eig = Array.isArray(spec.eigenschaften) ? spec.eigenschaften.slice(0, 2) : [];
    d.name = name(spec.name);
    d.jubel = -9;
    d.fest = { stufe: true, gs: !!geschlecht(d.look) };
    return d;
  }

  // ---------------------------------------------------------------------------
  // Einziehen, Ankommen, Auspacken, Begrüßen, Ausziehen, Zurückholen, Umstylen
  function setzeEigenschaften(S, c, list) {
    if (!c || !Array.isArray(list) || !list.length) return;
    const api = PS.Packs.api('charakter');
    if (api && typeof api.setzeEigenschaften === 'function') PS.Packs.call('charakter', api.setzeEigenschaften, S, c, list.slice(0, 2));
    PS.emit(N('eigenschaften'), { S, c, eigenschaften: list.slice(0, 2) });
  }

  // Ankunft an der Tür: Klingel, Koffer in die Hand, hineingehen und auspacken; die anderen begrüßen sie
  function ankunft(S, c, neu) {
    const d = daten(S);
    PS.Sim.sfx(SND_KLINGEL, { at: c });
    if (c.item === KOFFER) c.itemData = { einzug: 1 };              // aus der Ablage: Koffer ist noch in der Hand
    else PS.Sim.give(S, c, KOFFER, { data: { einzug: 1 } });
    PS.Sim.say(c, 'excited', 3);
    PS.Feelings.cause(S, c, 'aufgeregt', { staerke: 2, quelle: ID });
    puffAn(S, c, 'sparkle', 8, { spread: 8 });
    d.neu = d.neu.filter((e) => e.id !== c.id && e.bis > now(S));
    d.neu.push({ id: c.id, bis: now(S) + NEU_SEK, gruss: [] });
    if (d.neu.length > 4) d.neu.shift();
    if (neu) d.einzuege++;
    for (const o of PS.Life.family(S, c)) if (o !== c && istBewohner(o, S)) PS.Feelings.cause(S, o, 'aufgeregt', { staerke: 1, quelle: ID });
    PS.Sim.walkTo(S, c, drinnen(locOf(c)), { action: ACT_AUSPACKEN, fromUser: true });
    PS.emit(N('einzug'), { S, c, neu: !!neu });
  }

  /**
   * Neue Figur einziehen lassen (Häkchen im Baukasten). spec wie PS.Life.spawn plus eigenschaften.
   * @returns {object|null} die Figur oder null (Grenze, Elternschalter aus)
   */
  function einziehen(S, spec, at) {
    if ((!darfEinziehen() && !(at && at.gruenden)) || !obj(spec)) return null;
    const s = Object.assign({}, spec, { home: spec.home || home() });
    if (STUFEN.indexOf(s.stage) < 0) s.stage = 'kind';
    s.look = lookKopie(s.look);
    s.voice = { pitch: U.clamp(Number(s.voice && s.voice.pitch) || 235, 80, 500) };
    if (!name(s.name)) delete s.name;
    if (!PS.Loc.get(s.home)) return null;
    const c = PS.Life.spawn(S, s, Object.assign(eingang(s.home), at && isFinite(at.x) ? { x: at.x } : null, { reason: 'editor' }));
    if (!c) return null;
    setzeEigenschaften(S, c, spec.eigenschaften);
    ankunft(S, c, true);
    return c;
  }

  // Koffer auspacken: Kleider fliegen, der Koffer funkelt weg (Einzug) oder wird hingestellt (eigener Koffer)
  function auspacken(S, c) {
    if (!c || c.item !== KOFFER) return false;
    const vonEinzug = !!(c.itemData && c.itemData.einzug);
    if (vonEinzug) PS.Sim.take(S, c);
    else if (!PS.Sim.putDown(S, c)) PS.Sim.take(S, c);
    PS.Sim.sfx(SND_KOFFER, { at: c });
    PS.Sim.puff(S, locOf(c), 'toy', c.x, c.y - 6, 4, { vy: -50, g: 140, life: 1.3, floor: c.y, spread: 5 });
    puffAn(S, c, 'sparkle', 6, { spread: 7 });
    PS.Sim.say(c, 'happy', 3);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    if (vonEinzug) {
      PS.Sim.sfx(SND_WILLKOMMEN, { at: c });
      PS.Sim.puff(S, locOf(c), KONFETTI, c.x, c.y - hoehe(c) - 4, 10, { spread: 12, vy: -30, g: 40, life: 1.8 });
      for (const o of PS.Life.family(S, c)) {
        if (o === c || !istBewohner(o, S) || locOf(o) !== locOf(c)) continue;
        puffAn(S, o, 'heart', 2, { spread: 4, vy: -18 });
        PS.Life.bump(S, c, o, 3);
      }
    }
    return true;
  }

  function begruessen(S, a, b) {
    if (!a || !b || a === b) return false;
    a.dir = b.x >= a.x ? 1 : -1;
    b.dir = -a.dir;
    puffAn(S, a, 'heart', 2, { spread: 4, vy: -18 });
    puffAn(S, b, 'heart', 2, { spread: 4, vy: -18 });
    PS.Life.bump(S, a, b, 4);
    PS.Sim.say(a, 'happy', 2);
    PS.Feelings.cause(S, a, 'gluecklich', { staerke: 2, quelle: ID });
    PS.Feelings.cause(S, b, 'gluecklich', { staerke: 2, quelle: ID });
    const e = istNeu(S, b.id);
    if (e && e.gruss.indexOf(a.id) < 0) e.gruss.push(a.id);
    return true;
  }

  // B5: Blieben Kleine ohne Große (erwachsen, senior) daheim, wenn c auszieht (st null) bzw. st wird? Wie hatGrosse.
  function ohneGrosse(S, c, st) {
    let k = 0, g = 0;
    for (const x of bewohner(S)) {
      if (gruppe(PS.Life.homeOf(x)) !== gruppe(PS.Life.homeOf(c))) continue;
      const s = x !== c ? PS.Life.stage(x) : st;
      if (s === 'erwachsen' || s === 'senior') g++; else if (s && s !== 'teen') k++;
    }
    return k > 0 && !g;
  }

  /** Figur zieht aus: winkt, nimmt den Koffer, geht durch die Haustür in die Ablage. Die letzte bleibt (auch die
   *  letzte Große bei Kindern). */
  function ausziehen(S, c) {
    if (!istBewohner(c, S) || PS.Haushalt.bewohner(S, PS.Life.homeOf(c)).length <= 1 || ohneGrosse(S, c, null)) {
      if (c) { c.emote = { kind: 'wave', t: 0, dur: 1 }; PS.Sim.say(c, 'happy', 2); }
      return false;
    }
    const hatte = c.item;
    const koffer = !hatte && PS.Sim.give(S, c, KOFFER, { data: { einzug: 1 } });
    if (!PS.Life.leave(S, c, 'auszug')) {
      if (koffer) PS.Sim.take(S, c);
      c.emote = { kind: 'wave', t: 0, dur: 1 };
      PS.Sim.say(c, 'happy', 2);
      return false;
    }
    PS.Sim.sfx(SND_KOFFER, { at: c });
    PS.Sim.say(c, 'happy', 3);
    puffAn(S, c, 'sparkle', 5, { spread: 6 });
    const d = daten(S);
    d.neu = d.neu.filter((e) => e.id !== c.id);
    PS.emit(N('auszug'), { S, c });
    return true;
  }

  // Wer in der Ablage steht und zurückkommen kann (Arbeit, Kita, Ausflug kommen von selbst wieder)
  function ablage(S) {
    const out = [];
    const l = PS.Life.away(S) || [];
    for (const e of l) {
      if (!e || !obj(e.rec) || typeof e.rec.id !== 'string') continue;
      if (e.reason === 'arbeit' || e.reason === 'kita' || e.reason === 'ausflug') continue;
      out.push(e);
    }
    return out;
  }

  /** Figur aus der Ablage zurückholen: kommt mit Koffer durch die Tür und wohnt wieder hier. */
  function zurueckholen(S, id) {
    if (!darfEinziehen()) return null;
    const r = PS.Haushalt.person(S, id), loc = r && istBewohner(r, S) ? gruppe(PS.Life.homeOf(r)) : home();
    const c = PS.Life.recall(S, id, { loc });          // kommt durch die Haustür herein
    if (!c) return null;
    if (!istBewohner(c, S)) PS.Life.setHome(S, c, loc);
    ankunft(S, c, false);
    return c;
  }

  /** Aussehen, Stimme, Lebensstufe und Eigenschaften einer Figur ändern (Funkel-Wechsel). */
  function umstylen(S, c, d) {
    if (!c || !obj(d)) return false;
    if (STUFEN.indexOf(d.stage) >= 0 && istBewohner(c, S) && ohneGrosse(S, c, d.stage)) return false;   // B5
    const l = lookKopie(d.look);
    c.look = c.look || {};
    for (const k of ['skin', 'hair', 'hairStyle', 'outfit', 'beard', 'accessories']) c.look[k] = l[k];
    if (l.geschlecht) c.look.geschlecht = l.geschlecht;                // gewählt bleibt gewählt; offen bleibt offen
    for (const k of GESICHT_K) if (l[k] === undefined) delete c.look[k]; else c.look[k] = l[k];
    if (d.stage && STUFEN.indexOf(d.stage) >= 0) PS.Life.setStage(S, c, d.stage);   // zuerst: setStage passt die Stimme an
    if (d.voice && isFinite(Number(d.voice.pitch))) c.voice = Object.assign({}, c.voice, { pitch: U.clamp(Number(d.voice.pitch), 80, 500) });
    if (Array.isArray(d.eig) && d.eig.length) setzeEigenschaften(S, c, d.eig);
    if (typeof d.name === 'string') c.name = name(d.name) || null;
    const out = outfitListe()[c.look.outfit];
    puffAn(S, c, 'sparkle', 10, { spread: 8, color: out ? out.shirt : null });
    PS.Sim.sfx('sparkle', { at: c });
    c.emote = { kind: 'happy', t: 0, dur: 1.2 };
    PS.Sim.say(c, 'excited', 3);
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
    PS.emit(N('umgestylt'), { S, c });
    return true;
  }

  // Gast auf der Familienwand: zieht ein
  function gastZiehtEin(S, c) {
    if (!darfEinziehen()) return false;
    if (!PS.Life.setHome(S, c, home())) return false;
    ankunft(S, c, true);
    return true;
  }

  function platzFuerNeue(S) {
    const L = PS.LIMITS;
    if (S.chars.length >= L.chars) return false;
    let n = 0;
    const ziel = hauswahl(S);
    for (const c of S.chars) if (gruppe(locOf(c)) === ziel) n++;
    return n < L.charsPerLoc;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen: Figuren-Puppen (wiederverwendet, keine Zuteilung je Bild), Silhouetten, Knöpfe
  const PUPPEN = [];
  function puppe(i, stage, look, voice, needs) {
    let p = PUPPEN[i];
    if (!p) {
      p = PUPPEN[i] = { id: '_puppe' + i, stage: 'kind', look: null, voice: { pitch: 235 }, x: 0, y: 0, dir: 1,
        mode: 'idle', use: null, goal: null, emote: null, talkT: 0, bounce: 0, anim: 0, needs: HAPPY, ext: {}, cond: {},
        item: null, itemData: null, loc: null, level: 0, fam: { partner: null, parents: [] }, home: null, bubble: null };
    }
    p.stage = stage;
    p.look = look;
    p.voice = voice || p.voice;
    p.needs = needs || HAPPY;
    p.emote = null;
    p.talkT = 0;
    p.item = null;
    p.itemData = null;
    p.loc = home();
    return p;
  }
  function figur(S, p, x, y) {
    p.x = x;
    p.y = y;
    p.anim = S.time || 0;
    try { PS.Art.drawChar(S, p); } catch (e) { silhouette(PS.Art, x, y, p.stage, SILHUETTE); }
  }

  // Silhouette einer Stufe (Bild in KEY.cloth1, Pivot = Fußpunkt) in Hemdfarbe oder Grau
  const silhouette = (A, cx, fy, stage, col) => bild(A, SPR.silhouette + '.' + stage, cx, fy, null, farben(SPR.silhouette, null, null, col));
  const symbol = (A, name, x, y) => A.icon(name, x, y);              // icon.<name>, sonst die 7×7-Karte (Kern)
  const knopf = (A, x, y, name, an) => A.uiButton(x, y, name, an);   // Knopf 16×17 des Kerns mit Pack-Symbol
  const markiert = (A, x, y, w, h, an) => { if (an) A.R(x + 1, y + 1, w - 2, h - 2, GELB); };
  const kofferBild = (A, x, y) => bild(A, SPR.item, x, y, 'oben');   // 7×7, Griff oben bei (x+3, y)

  // ---------------------------------------------------------------------------
  // Namen für Eltern (plan/06 §3): kleiner Knopf „Aa“, 1 s halten → Textfeld (DOM, über dem Spiel). Das Kind braucht
  // ihn nicht (zu klein, nur Halten); der Name steht klein unter der Figur.
  const halten = { seit: 0, was: null };
  const HALTEN_MS = 1000;
  const jetztMs = () => (PS.Sprites && PS.Sprites.now ? PS.Sprites.now() : 0);   // Bildzeit in ms (main.js → Sprites.tick)
  const inAa = (sx, sy, x, y) => sx >= x - 3 && sx <= x + 17 && sy >= y - 3 && sy <= y + 15;
  function aaKnopf(A, x, y, was, ziel) {   // 14×12, blass; beim Halten ein grüner Balken wie am Zahnrad
    A.R(x, y, 14, 12, C.ink);
    A.R(x + 1, y + 1, 12, 10, CREME);
    symbol(A, N('aa'), x + 3, y + 2);
    if (!halten.seit || halten.was !== was) return;
    const f = Math.min(1, (jetztMs() - halten.seit) / HALTEN_MS);
    A.R(x, y - 3, 14, 2, C.ink);
    A.R(x + 1, y - 3, Math.round(12 * f), 1, C.green);
    if (f >= 1) { halten.seit = 0; const z = ziel(); namensFeld(z[0], z[1]); }
  }
  // Textfeld für einen Namen (nur im Browser, DOM nur in ui); fertig(name) bei Enter oder Wegtippen, Esc bricht ab.
  // Ohne Textzeichnen im Pack (Vertrag 7) sehen die Eltern den Namen im Feld, vorausgefüllt.
  const ui = { feld(wert, fertig) {
    if (typeof document === 'undefined' || !document.body) return false;
    const alt = document.getElementById('ps-namensfeld');
    if (alt) alt.remove();
    const f = document.createElement('input');
    Object.assign(f, { id: 'ps-namensfeld', type: 'text', maxLength: 24, value: wert || '', placeholder: 'Name', autocomplete: 'off' });
    f.setAttribute('aria-label', 'Name (für Eltern)');
    Object.assign(f.style, { position: 'fixed', left: '50%', top: '12%', transform: 'translateX(-50%)', zIndex: 60,
      font: '600 22px system-ui, sans-serif', padding: '10px 14px', border: '3px solid #3b2a2b', borderRadius: '10px',
      background: '#fffaf2', color: '#3b2a2b', width: 'min(70vw, 340px)', boxShadow: '0 4px 0 #3b2a2b' });
    let zu = false;
    const ende = (ok) => { if (zu) return; zu = true; const v = name(f.value); f.remove(); if (ok) fertig(v); };
    f.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ende(true); else if (e.key === 'Escape') ende(false); });
    f.addEventListener('blur', () => ende(true));
    document.body.appendChild(f);
    setTimeout(() => f.focus(), 0);
    return true;
  } };
  const namensFeld = (wert, fertig) => ui.feld(wert, fertig);
  /** Name einer Figur setzen (Eltern; leer = ohne Namen). @returns {boolean} */
  function setzeName(S, c, n) {
    if (!c) return false;
    c.name = name(n) || null;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Bildtafel Familienbuch
  function familienKachel(c) {
    return {
      id: N('fam_') + c.id,
      draw(A, x, y, w, h) {
        const S = PS.state, f = S && findChar(S, c.id);
        if (!f) return;
        markiert(A, x, y, w, h, S.selectedId === f.id);
        const p = puppe(1, PS.Life.stage(f), f.look, f.voice, f.needs);
        figur(S, p, x + (w >> 1), y + h - 6);
      },
      tap(S) { const f = findChar(S, c.id); if (!f) return false; PS.Sim.sfx(SND_BLAETTERN); return oeffneBaukasten(S, f); },
    };
  }
  function ablageKachel(e) {
    return {
      id: N('weg_') + e.rec.id,
      draw(A, x, y, w, h) {
        const S = PS.state;
        if (!S || !obj(e.rec.look)) return;
        bild(A, SPR.tuer, x + 26, y + 6, 'oben');                 // Tür im Hintergrund (16×34)
        const st = STUFEN.indexOf(e.rec.stage) >= 0 ? e.rec.stage : 'erwachsen';
        const p = puppe(2, st, e.rec.look, e.rec.voice, HAPPY);
        figur(S, p, x + 18, y + h - 6);
        kofferBild(A, x + 4, y + h - 13);
      },
      tap(S) { return !!zurueckholen(S, e.rec.id); },
    };
  }
  function plusKachel() {
    return {
      id: N('plus'),
      draw(A, x, y, w, h) {
        const cx = x + (w >> 1), cy = y + (h >> 1) - 2;
        bild(A, SPR.plus, cx - 10, cy - 10, 'oben');              // grünes Plus 20×20
        const t = PS.state ? PS.state.time || 0 : 0;   // Funkeln, langsam (≤ 2 Hz)
        if (Math.floor(t * 2) % 2) { A.P(cx + 12, cy - 9, C.yellow); A.P(cx - 13, cy + 8, C.yellow); }
        kofferBild(A, x + w - 11, y + h - 11);
      },
      tap(S) { if (!darfEinziehen() || !platzFuerNeue(S)) return false; PS.Sim.sfx(SND_BLAETTERN); return oeffneBaukasten(S, null); },
    };
  }
  function koennenKachel(c) {
    return {
      id: N('kon_') + c.id,
      draw(A, x, y, w, h) {
        const S = PS.state, f = S && findChar(S, c.id);
        if (!f) return;
        const p = puppe(3, PS.Life.stage(f), f.look, f.voice, f.needs);
        figur(S, p, x + 9, y + h - 5);
        for (let i = 0; i < KOENNEN.length; i++) {
          const ry = y + 3 + i * 6;
          bild(A, SPR.koennen + '.' + KOENNEN[i], x + 19, ry, 'oben');
          const n = U.clamp(Math.floor(Number(PS.Skills.level(S, f, KOENNEN[i])) || 0), 0, 5);
          for (let s = 0; s < 5; s++) bild(A, SPR.punkt + (s < n ? '.an' : '.aus'), x + 25 + s * 4, ry + 1, 'oben');
        }
      },
      tap(S) { const f = findChar(S, c.id); if (!f) return false; PS.Sim.Cmd.select(S, f); return true; },
    };
  }

  function fremdeReiter(S) {
    const out = [];
    for (const id of PS.Packs.active()) {
      if (id === ID) continue;
      const api = PS.Packs.api(id);
      if (!api || typeof api.familienbuchReiter !== 'function') continue;
      let r = PS.Packs.call(id, api.familienbuchReiter, S);
      if (!r) continue;
      if (!Array.isArray(r)) r = [r];
      for (const t of r) if (obj(t) && typeof t.icon === 'string' && Array.isArray(t.items)) out.push({ icon: t.icon, items: t.items, order: Number(t.order) || 50 });
    }
    out.sort((a, b) => a.order - b.order);
    return out;
  }

  /** Bildtafel des Familienbuchs (für PS.UI.panel.open) */
  function buchTafel(S) {
    const fam = [];
    if (darfEinziehen()) fam.push(plusKachel());
    for (const c of bewohner(S)) fam.push(familienKachel(c));
    const tabs = [{ icon: N('familie'), items: fam }];
    const weg = ablage(S);
    if (weg.length) tabs.push({ icon: N('ablage'), items: weg.map(ablageKachel) });
    if (PS.Packs.has('charakter')) tabs.push({ icon: N('stern'), items: bewohner(S).map(koennenKachel) });
    for (const t of fremdeReiter(S)) tabs.push({ icon: t.icon, items: t.items });
    return { id: TAFEL, pack: ID, tabs };
  }

  // ---------------------------------------------------------------------------
  // Baukasten (UI-Modus: Vorschaukarte oben, eigene Kachelleiste unten)
  let bau = null;                                    // Entwurf, nur Laufzeit (nie in S)
  const EMOTE = { kind: 'happy', t: 0, dur: 1 };

  function jubel(S) { if (bau) bau.jubel = (S && S.time) || 0; }
  function wahl(fn) {   // Kachel-Tap: Entwurf ändern, Vorschau jubelt
    return function (S) { if (!bau) return false; fn(bau, S); jubel(S); return true; };
  }

  function bauKachel(id, an, malen, tap) {
    return {
      id,
      draw(A, x, y, w, h) {
        if (!bau) return;
        const S = PS.state;
        markiert(A, x, y, w, h, an(bau));
        malen(A, S, x, y, w, h, bau);
      },
      tap: wahl(tap),
    };
  }
  // Vorschau einer Variante in der Kachel: Entwurf mit einer Änderung
  const VAR_LOOK = {};
  function varLook(d, k, v) {
    delete VAR_LOOK.geschlecht;                    // fehlt es im Entwurf, auch in der Vorschau offen
    const l = Object.assign(VAR_LOOK, d.look);
    l[k] = v;
    return gesichtsFarben(l, d.look);          // auch alte Gesichtsfarben der letzten Variante wieder weg
  }
  function figurKachel(A, S, x, y, w, h, stage, look, voice) {
    figur(S || { time: 0, chars: [] }, puppe(4, stage, look, voice, HAPPY), x + (w >> 1), y + h - 6);
  }
  // Kopf und Schultern der Figur als Seite g (oder mit Aussehen l), 3× groß (ganze Pixel), oben bündig, in der Kachel
  function kopfKachel(A, S, x, y, w, h, d, g, l) {
    const m = PS.R.stages[d.stage] || PS.R.stages.kind, gg = A.g();
    if (!l) {
      l = varLook(d, 'geschlecht', g);
      l.hairStyle = frisurFuer(d.look, d.stage, g);
      if (g === 'w') l.beard = false;
    }
    gg.save();
    gg.beginPath();
    gg.rect(x + 1, y + 1, w - 2, h - 2);
    gg.clip();
    gross(A, x + (w >> 1), y + 2 + 3 * (m.lh + m.bh + m.hh + 2), 3, () => figur(S || { time: 0, chars: [] }, puppe(4, d.stage, l, d.voice, HAPPY), 0, 0));
    gg.restore();
  }

  // nur Kacheln, die zur Stufe passen (ALTER); neue Stufe → neue Tafel (tafel())
  function bauTafel(S) {
    const tabs = [], stufe = bau ? bau.stage : null, passt = (k, v) => !stufe || PASST[k](v, stufe);
    tabs.push({ icon: N('stufe'), items: STUFEN.map((st) => bauKachel(N('st_') + st, (d) => d.stage === st,
      (A, S, x, y, w, h, d) => {
        const out = outfitListe()[d.look.outfit];
        silhouette(A, x + (w >> 1), y + h - 6, st, d.stage === st && out ? out.shirt : SILHUETTE);
      },
      (d) => { setzeStufe(d, st); d.fest.stufe = true; })) });
    // Mädchen/Junge: zwei große Kacheln mit dem Kopf der Figur (mit Wimpern und typischer Frisur bzw. kurzem Haar)
    tabs.push({ icon: N('geschlecht'), gross: 1, items: ['w', 'm'].map((g) => bauKachel(N('gs_') + g, (d) => d.look.geschlecht === g,
      (A, S, x, y, w, h, d) => kopfKachel(A, S, x, y, w, h, d, g), (d) => { setzeGeschlecht(d, g); d.fest.gs = true; })) });
    tabs.push({ icon: N('haut'), items: hautListe().map((col) => bauKachel(N('haut_') + col, (d) => d.look.skin === col,
      (A, S, x, y, w, h, d) => { A.box(x + w - 10, y + 3, 7, 7, col); figurKachel(A, S, x, y, w, h, d.stage, varLook(d, 'skin', col), d.voice); },
      (d) => { d.look.skin = col; gesichtsFarben(d.look, d.look); })) });
    tabs.push({ icon: N('frisur'), items: frisuren().filter((fr) => passt('hairStyle', fr)).map((fr) => bauKachel(N('fr_') + fr, (d) => d.look.hairStyle === fr,
      (A, S, x, y, w, h, d) => figurKachel(A, S, x, y, w, h, d.stage, varLook(d, 'hairStyle', fr), d.voice),
      (d) => { d.look.hairStyle = fr; vergiss(d, 'hairStyle'); })) });
    tabs.push({ icon: N('haarfarbe'), items: haarListe().filter((col) => passt('hair', col)).map((col) => bauKachel(N('haar_') + col, (d) => d.look.hair === col,
      (A, S, x, y, w, h, d) => { A.box(x + w - 10, y + 3, 7, 7, col); figurKachel(A, S, x, y, w, h, d.stage, varLook(d, 'hair', col), d.voice); },
      (d) => { d.look.hair = col; vergiss(d, 'hair'); })) });
    tabs.push({ icon: N('kleid'), items: alltagsOutfits().map((i) => bauKachel(N('out_') + i, (d) => d.look.outfit === i,
      (A, S, x, y, w, h, d) => figurKachel(A, S, x, y, w, h, d.stage, varLook(d, 'outfit', i), d.voice),
      (d) => { d.look.outfit = i; })) });
    const extras = [];
    for (const a of zubehoer().filter((z) => passt('zub', z))) {
      const nur = [a];                                    // Vorschau: Figur mit genau diesem Zubehör
      extras.push(bauKachel(N('zub_') + a, (d) => d.look.accessories.indexOf(a) >= 0,
        (A, S, x, y, w, h, d) => {
          if (/brille/.test(a)) symbol(A, N('extras'), x + 3, y + 3);
          else if (/sommersprossen/.test(a)) { A.P(x + 4, y + 4, C.brown); A.P(x + 6, y + 5, C.brown); A.P(x + 5, y + 7, C.brown); }
          figurKachel(A, S, x, y, w, h, d.stage, varLook(d, 'accessories', nur), d.voice);
        },
        (d) => { const i = d.look.accessories.indexOf(a); if (i >= 0) d.look.accessories.splice(i, 1); else d.look.accessories.push(a); }));
    }
    if (extras.length) tabs.push({ icon: N('extras'), items: extras });
    tabs.push({ icon: N('mund'), items: STIMMEN.map((v) => bauKachel(N('stimme_') + v.pitch, (d) => stimmTon(d.voice.pitch) === v.pitch,
      (A, S, x, y, w, h, d) => {
        const cx = x + (w >> 1), cy = y + (h >> 1), sg = SPR.stimme + '.' + v.mund;
        bild(A, sg, cx - 11, cy - 9, 'oben', farben(SPR.stimme, d.look.skin, null, null));   // Gesicht in Hautfarbe
        if (Math.floor(((S && S.time) || 0) * 2) % 2 === v.mund % 2) A.P(cx + 13, cy - 8 + v.mund * 2, C.purple);   // Notenpunkt
      },
      (d, S) => { d.voice.pitch = v.pitch; probeStimme(S); })) });
    if (PS.Packs.has('charakter')) {
      tabs.push({ icon: N('herz'), items: eigenschaftsListe().map((e) => bauKachel(N('eig_') + e.id, (d) => d.eig.indexOf(e.id) >= 0,
        (A, S, x, y, w, h) => {
          if (e.icon && (PS.R.icons[e.icon] || kann('icon.' + e.icon))) A.bigIcon(e.icon, x + (w >> 1) - 7, y + (h >> 1) - 7, 2);
          else A.box(x + (w >> 1) - 5, y + (h >> 1) - 5, 10, 10, C.pink);
        },
        (d) => { const i = d.eig.indexOf(e.id); if (i >= 0) d.eig.splice(i, 1); else { d.eig.push(e.id); if (d.eig.length > 2) d.eig.shift(); } })) });
    }
    // Bart (false oder ein Stil aus PS.Art.BEARDS) als großes Gesicht, nur wo er passt (ALTER); letzter Reiter
    if (passt('beard', 1)) tabs.push({ icon: N('bart'), items: [false].concat(PS.Art.BEARDS).map((b) => bauKachel(N('bart_') + (b || 'kein'),
      (d) => PS.Art.beardStyle(d.look.beard) === b, (A, S, x, y, w, h, d) => kopfKachel(A, S, x, y, w, h, d, 0, varLook(d, 'beard', b)),
      (d) => { d.look.beard = b; vergiss(d, 'beard'); })) });
    return { id: BAU_TAFEL, pack: ID, tabs, stufe };
  }
  const tafel = () => (bau.tafel.stufe === bau.stage ? bau.tafel : (bau.tafel = bauTafel(PS.state)));

  // Eigene Kachelleiste (Reiter, Kacheln 48×44, Wischen blättert): PS.UI.panel schlösse bei jedem Tippen außerhalb
  // (02 §4.16), Häkchen und Würfel auf der Vorschaukarte wären nicht erreichbar.
  const TW = 48, TH = 44, TG = 2, TX0 = 26;            // links frei für die Ortsleiste
  const lay = { x: 0, y: 0, w: 0, h: 0, tabY: 0, tileY: 0, cols: 1, tilesX: 0, vw: 320 };
  const zeiger = { an: false, sx: 0, sy: 0 };
  function layout(V) {
    const vw = (V && V.viewW) || 320, vh = (V && V.H) || PS.H || 216;
    lay.vw = vw;
    lay.w = 116;
    lay.h = U.clamp(Math.round(vh / 2) - 30, 64, 100);
    lay.x = Math.round(vw / 2 - lay.w / 2);
    lay.y = 26;
    lay.tabY = lay.y + lay.h + 4;
    lay.tileY = lay.tabY + 21;
    lay.cols = Math.max(1, Math.floor((vw - TX0 - 4 + TG) / (TW + TG)));
    lay.tilesX = TX0 + Math.round((vw - TX0 - 4 - (lay.cols * (TW + TG) - TG)) / 2);
    return lay;
  }
  const seiten = (items) => Math.max(1, Math.ceil(items.length / lay.cols));
  const bauItems = () => (bau && bau.tafel && tafel().tabs[bau.tab] ? bau.tafel.tabs[bau.tab].items : []);

  // Kacheln der Seite als [Kachel, x, Breite]; ein Reiter mit gross (Mädchen/Junge) hat doppelt breite Kacheln, mittig
  const KACHELN = [];
  function kacheln() {
    const its = bauItems(), gr = (bau.tafel.tabs[bau.tab] || {}).gross, w = gr ? 2 * TW + TG : TW;
    KACHELN.length = 0;
    for (let k = 0; k < lay.cols; k++) {
      const it = its[bau.seite * lay.cols + k];
      if (!it) break;
      KACHELN.push([it, gr ? TX0 + Math.round((lay.vw - TX0 - 4 - its.length * (w + 16) + 16) / 2) + k * (w + 16) : lay.tilesX + k * (TW + TG), w]);
    }
    return KACHELN;
  }
  function bauTippen(S, sx, sy) {   // beim Loslassen ohne Wischen
    if (sy < lay.tileY || sy > lay.tileY + TH) return;
    for (const [it, x, w] of kacheln()) if (sx >= x && sx <= x + w && it.tap(S) !== false) PS.Sim.sfx('pop', { volume: 0.6 });
  }

  function probeStimme(S) {
    if (!bau) return;
    const p = puppe(0, bau.stage, bau.look, bau.voice, HAPPY);
    p.talkT = 0;
    PS.Sim.say(p, 'happy', 3);
    bau.rede = ((S && S.time) || 0) + Math.max(0.6, p.talkT || 0);
    jubel(S);
  }
  function wuerfeln(S) {
    if (!bau) return;
    const f = bau.fest, z = zufallsFigur(S, { stage: f.stufe ? bau.stage : null, geschlecht: f.gs ? geschlecht(bau.look) : null });
    bau.look = z.look;
    bau.voice = z.voice;
    bau.stage = z.stage;
    bau.merk = null;
    if (z.eig.length) bau.eig = z.eig;
    PS.Sim.sfx(SND_WUERFEL);
    jubel(S);
  }
  function bestaetigen(S) {
    if (!bau || !S) return false;
    if (bau.gruenden) {                               // Gründen: die Figur stellt sich in die Reihe (noch kein Einzug)
      const fertig = bau.gruenden;
      const spec = specAus(bau);
      PS.UI.popMode();
      bau = null;
      fertig(spec);
      return true;
    }
    const c = bau.charId && findChar(S, bau.charId);
    if (c ? !umstylen(S, c, bau) : !bau.charId && !einziehen(S, Object.assign(specAus(bau), { home: hauswahl(S) }))) {
      bau.wackel = S.time || 0;                       // Grenze, letzte Große: Häkchen wackelt, kein Fehlerton
      PS.Sim.sfx('tap', { volume: 0.5 });
      return false;
    }
    PS.UI.popMode();
    bau = null;
    return true;
  }

  /**
   * Baukasten öffnen: c = Figur zum Umstylen, null = neue Figur. opts.gruenden (plan/06 §3): { spec?, fertig(spec) }
   * – das Häkchen gibt den Entwurf als spec zurück, statt einziehen zu lassen (spec: Figur der Reihe umstylen).
   */
  function oeffneBaukasten(S, c, opts) {
    const gr = opts && opts.gruenden && typeof opts.gruenden.fertig === 'function' ? opts.gruenden : null;
    if (!c && !gr && (!darfEinziehen() || !platzFuerNeue(S))) return false;
    bau = gr && obj(gr.spec) ? entwurfAus(S, gr.spec) : neuerEntwurf(S, gr ? null : c || null, gr && gr.stufe);
    bau.gruenden = gr ? gr.fertig : null;
    bau.tafel = bauTafel(S);
    bau.tab = c || (gr && gr.spec) ? 1 : 0;
    bau.seite = 0;
    if (PS.UI.panel.isOpen(TAFEL)) PS.UI.panel.close();
    if (PS.UI.mode() !== BAU) PS.UI.pushMode(BAU);
    PS.Sim.say(puppe(0, bau.stage, bau.look, bau.voice, HAPPY), 'happy', 2);
    return true;
  }

  function buchAufZu(S) {
    if (PS.UI.mode() === BAU) { PS.UI.popMode(); bau = null; return; }
    if (flow) { PS.Sim.sfx('tap', { volume: 0.5 }); return; }        // Gründen: das Buch ist gerade die Reihe vor dem Haus
    PS.Sim.sfx(SND_BLAETTERN);
    PS.UI.panel.open(buchTafel(S));
  }

  // Figur auf einem Spiegel losgelassen? (großzügig, 03 §5.2)
  function spiegelBei(S, c) {
    const L = PS.Loc.of(c), h = hoehe(c);
    for (const o of S.objects) {
      if (!hatTag(o, 'spiegel') || locOf(o) !== locOf(c) || o.held) continue;
      const r = L.objRect(o);
      if (c.x + 8 >= r.x - 4 && c.x - 8 <= r.x + r.w + 4 && c.y >= r.y - 12 && c.y - h <= r.y + r.h + 4) return o;
    }
    return null;
  }
  // Rückfall bis Kernpflege K3 Nr. 1: die Familienwand hängt über dem Sofa, wenn dort keine andere Wandsache hängt
  const WAND_X = 226;
  function wandAufhaengen(S) {
    const w = PS.R.types[WAND].w;
    for (const o of S.objects) {
      if (o.type === WAND) return;
      const t = PS.R.types[o.type];
      if (t && t.wall && !o.held && locOf(o) === home() && o.level === 0 && o.x < WAND_X + w && o.x + t.w > WAND_X) return;
    }
    PS.World.addObject(S, { id: WAND, type: WAND, loc: home(), level: 0, x: WAND_X, reason: 'platzierung' });
  }

  // ---------------------------------------------------------------------------
  // Familie gründen (plan/06 §3): Vollbild über dem leeren Haus. Reiter: 0 Figuren (Reihe; Plus = Baukasten „gründen“,
  // Würfel = zufällige Figur, antippen = umstylen, nach unten ziehen = Koffer), 1 Haustier (noch einmal = Fellfarbe),
  // 2 Hausfarbe mit Einzugs-Haken (grau ohne Erwachsenen, eine Erwachsenen-Silhouette wackelt). Zurück-Pfeil: einen
  // Schritt zurück, im ersten abbrechen (mit Figuren erst beim zweiten Tipp). S bekommt sofort nur die Hausfarbe.
  // HD-8: über den Figurenreiter Spielweise wählen. Bei Lebensgeschichte zusätzlich 3 Beziehungen: zwei
  // Figuren antippen, Paar/Eltern zuweisen oder durch erneutes Tippen lösen. Der Haken zieht auch ohne Rollen ein.
  // Modus und Rollen gelten bis zum Einzug nur im Entwurf; Änderung später ausschließlich über das Elternmenü.
  // QA start-1: nur Ton und Zahnrad, Tempo 0 bis zum Einzug, Haken nach Schrittwechsel 0,4 s taub.
  const GRUENDEN = N('gruenden'), MAX_FIG = 6, GROSS = ['erwachsen', 'senior'], RUHE = 0.4;
  const TIERART = { katze: 'katze', hund: 'haustiere:hund', hase: 'haustiere:hase' };
  let flow = null;
  const istGross = (e) => !!e && GROSS.indexOf(e.spec.stage) >= 0;
  const hatGrosse = (f) => f.figuren.some(istGross);
  const MODI = ['puppenstube', 'lebensgeschichte'];
  const letzter = (f) => f.modus === MODI[1] ? 3 : 2;
  function modusWahl(m) {
    if (!flow || MODI.indexOf(m) < 0) return false;
    flow.modus = m;
    if (flow.schritt > letzter(flow)) schritt(letzter(flow));
    PS.Sim.sfx(SND_BLAETTERN);
    return true;
  }
  // Beziehungen im Entwurf verweisen auf stabile Figureneinträge statt auf veränderliche Listenindizes.
  function rolleWahl(i) {
    const e = flow && flow.figuren[i];
    if (!e || flow.modus !== MODI[1]) return false;
    const k = flow.wahl.indexOf(e);
    if (k >= 0) flow.wahl.splice(k, 1);
    else { if (flow.wahl.length === 2) flow.wahl.shift(); flow.wahl.push(e); }
    PS.Sim.sfx('pop');
    return true;
  }
  function rollePaar(art, a, b) {
    if (!a || !b || a === b) return null;
    if (art === 'partner' && istGross(a) && istGross(b)) return [a, b];
    if (art === 'eltern' && istGross(a) !== istGross(b)) return istGross(a) ? [b, a] : [a, b];
    return null;
  }
  function rollenBereinigen(f) {
    for (const art of ['partner', 'eltern']) f[art] = f[art].filter(([a, b]) =>
      f.figuren.indexOf(a) >= 0 && f.figuren.indexOf(b) >= 0 && !!rollePaar(art, a, b) &&
      (art !== 'eltern' || !istGross(a)));
    f.wahl = f.wahl.filter((a) => f.figuren.indexOf(a) >= 0);
  }
  function rollenInfo(f, art, a, b) {
    const p = rollePaar(art, a, b);
    if (!p) return { erlaubt: false, i: -1 };
    const i = f[art].findIndex(([x, y]) => x === p[0] && y === p[1] || art === 'partner' && y === p[0] && x === p[1]);
    const frei = art === 'partner' ? !f.partner.some((x) => x.indexOf(a) >= 0 || x.indexOf(b) >= 0)
      : f.eltern.filter((x) => x[0] === p[0]).length < 2;
    return { erlaubt: i >= 0 || frei, i, p };
  }
  function rolle(art, i, j) {
    if (!flow || flow.modus !== MODI[1] || (art !== 'partner' && art !== 'eltern')) return false;
    const a = i == null ? flow.wahl[0] : flow.figuren[i], b = j == null ? flow.wahl[1] : flow.figuren[j];
    const r = rollenInfo(flow, art, a, b);
    if (!r.erlaubt) return voll();
    if (r.i >= 0) flow[art].splice(r.i, 1); else flow[art].push(r.p);
    PS.Sim.sfx('sparkle');
    return true;
  }
  const gh = () => PS.Packs.api('grundhaus') || {};
  function tierArten() {
    const out = [], k = PS.Packs.api('katze'), h = PS.Packs.has('haustiere') && PS.Packs.api('haustiere');
    if (k && typeof k.einziehen === 'function') out.push({ art: 'katze', farben: k.FARBEN });
    if (h && typeof h.einziehen === 'function') out.push({ art: 'hund', farben: h.FELL }, { art: 'hase', farben: h.HASENFELL });
    out.push({ art: null, farben: [] });
    return out;
  }

  /**
   * Ablauf starten. o: { S (Standard PS.state; gedacht für newState({ familie: 'leer' })), onDone(S, name), onCancel() }.
   * name beim Einzug: 'Familie <Familienname>' oder undefined. @returns {boolean} gestartet
   */
  function gruenden(o) {
    o = o || {};
    const S = o.S || PS.state;
    if (!S || flow || !(PS.R.ui.modes && PS.R.ui.modes[GRUENDEN])) return false;
    flow = { S, onDone: o.onDone, onCancel: o.onCancel, schritt: 0, figuren: [], weg: [], arten: tierArten(),
      modus: PS.Haushalt.modus(S), wahl: [], partner: [], eltern: [],
      tier: { i: 0, farbe: 0, seit: -9 }, haus: gh().hausfarbe ? gh().hausfarbe(S) : 0, hausSeit: -9, familie: '',
      ms0: jetztMs(), wackel: -9, arm: -9, zug: null, ende: false, schrittSeit: -9,
      tempo: PS.Time && PS.Time.speed ? PS.Time.speed(S) : 1 };
    S.clock = 0.3;
    if (PS.Time && PS.Time.set) PS.Time.set(S, 0);
    if (PS.UI.mode() === BAU) PS.UI.popMode();
    PS.UI.pushMode(GRUENDEN);
    PS.Sim.sfx(SND_BLAETTERN);
    return true;
  }
  const zeit = () => (flow ? (jetztMs() - flow.ms0) / 1000 : 0);

  // Figuren der Reihe
  function dazu(spec) {
    if (!flow || flow.figuren.length >= MAX_FIG) return false;
    flow.figuren.push({ spec, seit: zeit() });
    PS.Sim.sfx(SND_WILLKOMMEN, { volume: 0.6 });
    return true;
  }
  function voll() { if (flow) flow.wackel = zeit(); PS.Sim.sfx('tap', { volume: 0.5 }); return false; }
  function neueFigur(S, stufe) {
    if (!flow || flow.figuren.length >= MAX_FIG) return voll();
    PS.Sim.sfx(SND_BLAETTERN);
    return oeffneBaukasten(S, null, { gruenden: { stufe, fertig: dazu } });
  }
  function zufallsDazu(S) {
    if (!flow || flow.figuren.length >= MAX_FIG) return voll();
    const z = zufallsFigur(S, hatGrosse(flow) ? null : { stage: 'erwachsen' });   // ohne Erwachsenen zuerst einer
    PS.Sim.sfx(SND_WUERFEL);
    return dazu(specAus({ stage: z.stage, look: z.look, voice: z.voice, eig: z.eig, name: '' }));
  }
  function umstylenInReihe(S, i) {
    const e = flow && flow.figuren[i];
    if (!e) return false;
    PS.Sim.sfx(SND_BLAETTERN);
    return oeffneBaukasten(S, null, { gruenden: { spec: e.spec, fertig(spec) { e.spec = spec; e.seit = zeit(); if (flow) rollenBereinigen(flow); } } });
  }
  function entfernen(i) {
    const e = flow && flow.figuren[i];
    if (!e) return false;
    flow.figuren.splice(i, 1);
    rollenBereinigen(flow);
    flow.weg.push(e.spec);
    PS.Sim.sfx(SND_KOFFER);
    return true;
  }
  function ausKoffer() {
    if (!flow || !flow.weg.length) return false;
    if (flow.figuren.length >= MAX_FIG) return voll();
    return dazu(flow.weg.pop());
  }
  // Haustier: Art wählen; dieselbe noch einmal = nächste Fellfarbe
  function tierWahl(i, farbe) {
    const a = flow && flow.arten[i];
    if (!a) return false;
    if (farbe != null) flow.tier.farbe = U.clamp(farbe | 0, 0, Math.max(0, a.farben.length - 1));
    else if (flow.tier.i === i && a.farben.length) flow.tier.farbe = (flow.tier.farbe + 1) % a.farben.length;
    else flow.tier.farbe = 0;
    flow.tier.i = i;
    flow.tier.seit = zeit();
    PS.Sim.sfx(a.art ? 'sparkle' : 'pop');
    return true;
  }
  function hausWahl(S, i) {
    if (!flow || !gh().setzeHausfarbe || !gh().setzeHausfarbe(S, i)) return false;
    flow.haus = i;
    flow.hausSeit = zeit();
    PS.Sim.sfx('sparkle');
    return true;
  }
  function schritt(n) {
    if (!flow) return false;
    n = U.clamp(n, 0, letzter(flow));
    if (n > 0 && !hatGrosse(flow)) return voll();
    if (n !== flow.schritt) { flow.schritt = n; flow.arm = -9; flow.schrittSeit = zeit(); PS.Sim.sfx(SND_BLAETTERN); }
    return true;
  }
  function weiter(S) {
    if (!flow) return false;
    return flow.schritt < letzter(flow) ? schritt(flow.schritt + 1) : einzug(S);
  }
  // Zurück: Schritt zurück; im ersten Schritt abbrechen (mit Figuren erst nach einem zweiten Tipp binnen 3 s).
  // @returns {boolean} der Ablauf geht weiter
  function zurueck() {
    if (!flow) return false;
    if (flow.schritt > 0) { schritt(flow.schritt - 1); return true; }
    if (flow.figuren.length && zeit() - flow.arm > 3) { flow.arm = zeit(); PS.Sim.sfx('pop'); return true; }
    abbrechen();
    return false;
  }
  function schliessen(f) {
    f.ende = true;
    flow = null;
    if (PS.UI.mode() === BAU) PS.UI.popMode();
    if (PS.UI.mode() === GRUENDEN) PS.UI.popMode();
  }
  /** Ablauf abbrechen: nichts bleibt zurück (onCancel). @returns {boolean} */
  function abbrechen() {
    if (!flow) return false;
    const f = flow;
    schliessen(f);
    if (PS.Time && PS.Time.set) PS.Time.set(f.S, f.tempo);
    PS.Sim.sfx('tap');
    if (typeof f.onCancel === 'function') f.onCancel();
    return true;
  }

  // Einzug: alle kommen mit Koffern aus dem Garten durch die Haustür, das Tier dazu, Konfetti, Begrüßung
  function einzug(S) {
    if (!flow) return false;
    if (!hatGrosse(flow)) return voll();
    const f = flow, e = eingang(), L = PS.Loc.get(home());
    S = f.S;
    schliessen(f);
    if (PS.Time && PS.Time.set) PS.Time.set(S, f.tempo > 0 ? f.tempo : 1);
    const d = daten(S);
    if (f.familie) d.familie = f.familie; else delete d.familie;
    PS.Haushalt.setModus(S, f.modus);
    const neu = [], zugeordnet = new Map();
    f.figuren.forEach((x, i) => {
      const c = einziehen(S, x.spec, { gruenden: true, x: Math.min(L.width - 8, e.x + 6 + i * 11) });
      if (c) { neu.push(c); zugeordnet.set(x, c); }
    });
    if (f.modus === MODI[1]) {
      rollenBereinigen(f);
      for (const [a, b] of f.partner) {
        const x = zugeordnet.get(a), y = zugeordnet.get(b);
        if (x && y) { x.fam.partner = y.id; y.fam.partner = x.id; }
      }
      for (const e of f.figuren.filter((x) => !istGross(x))) {
        const c = zugeordnet.get(e);
        if (c) PS.Haushalt.elternSetzen(S, c, f.eltern.filter((p) => p[0] === e).map((p) => zugeordnet.get(p[1])).filter(Boolean));
      }
    } else {
      // Klassische Puppenstube: die ersten beiden Erwachsenen bilden wie bisher das Elternpaar.
      const eltern = neu.filter((c) => PS.Life.stage(c) === 'erwachsen').slice(0, 2);
      if (eltern.length === 2) { eltern[0].fam.partner = eltern[1].id; eltern[1].fam.partner = eltern[0].id; }
      for (const c of neu) if (GROSS.indexOf(PS.Life.stage(c)) < 0) c.fam.parents = eltern.map((p) => p.id);
    }
    const a = f.arten[f.tier.i];
    if (a && a.art) {
      const pk = a.art === 'katze' ? 'katze' : 'haustiere', api = PS.Packs.api(pk), col = a.farben[f.tier.farbe] || null;
      if (pk === 'katze') PS.Packs.call(pk, api.einziehen, S, { color: col });
      else PS.Packs.call(pk, api.einziehen, S, a.art, { color: col });
    }
    PS.Sim.sfx(SND_WILLKOMMEN);
    PS.Sim.puff(S, home(), KONFETTI, e.x - 20, L.levels[0].floorY - 40, 24, { spread: 30, vy: -30, g: 40, life: 2.2 });
    if (PS.UI.showLocation) PS.UI.showLocation(home());
    if (typeof f.onDone === 'function') f.onDone(S, f.familie ? 'Familie ' + f.familie : undefined);
    return true;
  }

  // Anordnung (logische Bildschirm-px): Bühne unten über den Knöpfen, Zurück und Reiter darüber; Tippziele ≥ 48 CSS-px
  const gl = { x: 0, y: 0, w: 0, h: 0, B: 24, back: null, tabs: [], check: null, slots: [], plus: null, wuerfel: null, koffer: null, geist: null, tiles: [], aa: null };
  const box = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w, h });
  function gLayout(V) {
    const W = (V && V.viewW) || 320, H = (V && V.H) || PS.H || 216, B = Math.max(24, Math.ceil(48 / ((V && V.scale) || 2)));
    const f = flow;
    gl.B = B;
    gl.x = TX0; gl.w = W - TX0 - 4; gl.h = U.clamp(Math.round(H * 0.4), 88, 100); gl.y = H - 25 - gl.h;
    gl.back = box(gl.x, gl.y - B - 3, B, B);
    gl.tabs = (f && f.modus === MODI[1] ? [0, 1, 2, 3] : [0, 1, 2]).map((i) => box(gl.x + B + 6 + i * B, gl.y - B - 3, B, B));
    gl.modi = [];
    gl.roleSlots = []; gl.roleButtons = [];
    if (f && f.schritt === 0) {
      const mw = Math.max(66, B * 2);
      gl.modi = MODI.map((_, i) => box(gl.x + i * (mw + 4), gl.y - 2 * B - 7, mw, B));
    }
    gl.check = box(gl.x + gl.w - B - 5, gl.y + gl.h - B - 5, B, B);
    gl.aa = box(gl.x + gl.w - 20, gl.y + 4, 14, 12);
    gl.slots = []; gl.tiles = []; gl.plus = gl.wuerfel = gl.koffer = gl.geist = null;
    if (!f) return gl;
    const fy = gl.y + gl.h - 9, SW = 34;
    if (f.schritt === 0) {
      let x = gl.x + 8;
      if (f.weg.length) { gl.koffer = box(x, fy - 34, 26, 34); x += 30; }
      if (!hatGrosse(f)) { gl.geist = box(x, fy - 58, SW, 60); x += SW; }
      for (let i = 0; i < f.figuren.length; i++) { gl.slots.push(box(x, fy - 62, SW, 64)); x += SW; }
      if (f.figuren.length < MAX_FIG) { gl.plus = box(x + 4, fy - 48, 40, 44); gl.wuerfel = box(x + 48, fy - B, B, B); }
    } else if (f.schritt === 3) {
      const sw = Math.min(42, Math.floor((gl.w - 16) / Math.max(1, f.figuren.length)));
      gl.roleSlots = f.figuren.map((_, i) => box(gl.x + 8 + i * sw, gl.y + 4, sw - 1, gl.h - B - 14));
      gl.roleButtons = [0, 1].map((i) => box(gl.x + 8 + i * (2 * B + 4), gl.y + gl.h - B - 5, 2 * B, B));
    } else {
      const n = f.schritt === 1 ? f.arten.length : 6, tw = f.schritt === 1 ? 58 : 46, gap = 4;
      const avail = gl.w - B - 18, w = Math.min(tw, Math.floor((avail - (n - 1) * gap) / n));
      const x0 = gl.x + 8 + Math.max(0, Math.round((avail - n * w - (n - 1) * gap) / 2));
      for (let i = 0; i < n; i++) gl.tiles.push(box(x0 + i * (w + gap), gl.y + 10, w, gl.h - 18));
    }
    return gl;
  }
  const trifft = (r, sx, sy, p) => !!r && sx >= r.x - (p || 0) && sx <= r.x + r.w + (p || 0) && sy >= r.y - (p || 0) && sy <= r.y + r.h + (p || 0);

  // Zeichnen
  const WINK = { kind: 'wave', t: 0, dur: 1 }, FROH = { kind: 'happy', t: 0, dur: 1 };
  const fake = { id: '_gruenden', species: null, x: 0, y: 0, dir: 1, mode: 'sit', anim: 0, look: null, ext: {}, level: 0, loc: null, vy: 0 };
  function gross(A, x, y, k, fn) {   // k-fach über die Transformation (Pixel bleiben scharf)
    const g = A.g();
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(k, k);
    try { fn(); } finally { g.restore(); }
  }
  function reihenFigur(A, S, spec, cx, fy, seit, dx, dy, wk) {
    const p = puppe(5, spec.stage, spec.look, spec.voice, HAPPY), a = zeit() - seit;
    p.dir = 1;
    if (a < 2.4) { WINK.t = a % 1; p.emote = WINK; } else if (Math.floor(zeit() * 0.4 + cx / 34) % 4 === 0) { FROH.t = zeit() % 1; p.emote = FROH; }
    gross(A, cx + dx + wk, fy + dy, 2, () => figur(S, p, 0, 0));
    if (a < 1.6) for (let j = 0; j < 2; j++) symbol(A, N('herz'), cx - 8 + j * 9 + dx, fy - 64 - Math.round(a * 14) - j * 3 + dy);
  }
  function tierBild(A, S, art, col, cx, fy) {
    const sp = PS.R.species[TIERART[art]];
    if (!sp || typeof sp.draw !== 'function') return;
    Object.assign(fake, { species: TIERART[art], x: 0, y: 0, dir: 1, mode: 'sit', anim: zeit(), look: { color: col, muster: 0 }, loc: home() });
    gross(A, cx, fy, 2, () => { try { sp.draw(S, fake); } catch (e) { /* Bild fehlt: Kachel bleibt leer */ } });
  }
  // Dach des kleinen Hauses in RAMPS.red (art-src), umgefärbt auf die Rampe der Hausfarbe
  const DACH_KEY = ['#8a2c45', '#bf414c', '#e5534b', '#f57f66', '#ffb38e'];
  function dachPal(sp, col) {
    const sig = 'dach|' + col;
    if (!PALS.has(sig)) PALS.set(sig, PS.Sprites.recolor(sp, PS.Sprites.rampMap(DACH_KEY, rampe(col))) || null);
    return PALS.get(sig);
  }
  function hausBild(A, i, cx, fy) {   // kleines Haus, Dach in der Hausfarbe (HD-Bild umgefärbt)
    const col = (gh().FARBTON || [])[i] || C.roof, sp = 'ui.' + N('haus');
    bild(A, sp, cx - 18, fy - 30, 'oben', i ? dachPal(sp, col) : null);
  }
  function leererKorb(A, cx, fy) {   // „kein Tier“: leeres Körbchen mit Kissen (Kern-Pack katze), sonst Rechtecke
    if (kann('catbed')) gross(A, cx - 16, fy - 12, 2, () => bild(A, 'catbed', 0, 0, 'oben'));
    else { A.R(cx - 16, fy - 10, 32, 10, C.ink); A.R(cx - 14, fy - 8, 28, 7, '#a35a9a'); A.R(cx - 10, fy - 8, 20, 3, '#e8c7e2'); }
  }
  function knopfGross(A, r, name, aus) {   // Bild 24×24 (ui.spiele.*) mittig in der Tippfläche
    const g = A.g();
    if (aus) g.globalAlpha = 0.35;
    bild(A, name, r.x + Math.round((r.w - 24) / 2), r.y + Math.round((r.h - 24) / 2), 'oben');
    g.globalAlpha = 1;
  }
  const wackeln = (seit, dauer) => (zeit() - seit < (dauer || 0.6) ? Math.round(Math.sin(zeit() * 30) * 1.5) : 0);

  function gZeichnen(g, S, V) {
    const f = flow;
    if (!f || PS.UI.mode() !== GRUENDEN) return;                  // Baukasten offen: der zeichnet
    const A = PS.Art, L = gLayout(V), x = L.x, y = L.y, w = L.w, h = L.h, fy = y + h - 9;
    knopfGross(A, { x: L.back.x + wackeln(f.arm, 3), y: L.back.y, w: L.back.w, h: L.back.h }, 'ui.spiele.zurueck');
    const icons = [N('familie'), N('tier'), N('haus'), N('herz')];
    for (let i = 0; i < L.tabs.length; i++) {
      const r = L.tabs[i], an = i === f.schritt, wk = i > 0 && !hatGrosse(f) ? wackeln(f.wackel) : 0;
      knopf(A, r.x + ((r.w - 16) >> 1) + wk, r.y + ((r.h - 17) >> 1) - (an ? 2 : 0), icons[i], an);
    }
    for (let i = 0; i < L.modi.length; i++) {
      const r = L.modi[i], an = f.modus === MODI[i];
      A.tileBox(r.x, r.y, r.w, r.h);
      markiert(A, r.x, r.y, r.w, r.h, an);
      knopf(A, r.x + 4, r.y + 1, N(i === 0 ? 'haus' : 'herz'), an);
      knopf(A, r.x + r.w - 20, r.y + 1, N(i === 0 ? 'familie' : 'stufe'), an);
      if (PS.Titel && PS.Titel.gruendenLabel) PS.Titel.gruendenLabel(MODI[i], r);
    }
    A.panelBox(x, y, w, h);
    if (f.schritt === 0) {
      A.R(x + 1, fy, w - 2, 8, C.grass); A.R(x + 1, fy, w - 2, 1, C.grassDark);   // Rasen vor dem Haus
      if (L.koffer) gross(A, L.koffer.x + 6, fy - 15, 2, () => { kofferBild(A, 0, 0); if (f.weg.length > 1) kofferBild(A, 2, -6); });
      if (L.geist) {
        const wk = zeit() % 2.5 < 0.5 ? Math.round(Math.sin(zeit() * 26) * 2) : wackeln(f.wackel) * 2;
        gross(A, L.geist.x + L.geist.w / 2 + wk, fy, 2, () => silhouette(A, 0, 0, 'erwachsen', SILHUETTE));
      }
      const z = f.zug;
      for (let i = 0; i < L.slots.length; i++) {
        const r = L.slots[i], e = f.figuren[i], mit = !!z && z.i === i && z.ziehen;
        reihenFigur(A, S, e.spec, r.x + r.w / 2, fy, e.seit, mit ? z.dx : 0, mit ? Math.max(0, z.dy) : 0, mit ? Math.round(Math.sin(zeit() * 28) * 1.5) : 0);
      }
      if (L.plus) {
        const wk = wackeln(f.wackel);
        gross(A, L.plus.x + wk, L.plus.y + 2, 2, () => bild(A, SPR.plus, 0, 0, 'oben'));
        if (Math.floor(zeit() * 2) % 2) { A.P(L.plus.x + 41, L.plus.y + 3, C.yellow); A.P(L.plus.x - 1, L.plus.y + 38, C.yellow); }
        knopf(A, L.wuerfel.x + ((L.wuerfel.w - 16) >> 1), L.wuerfel.y + ((L.wuerfel.h - 17) >> 1), N('wuerfel'), false);
      }
    } else if (f.schritt === 1) {
      for (let i = 0; i < L.tiles.length; i++) {
        const r = L.tiles[i], a = f.arten[i], an = i === f.tier.i, hop = an && zeit() - f.tier.seit < 0.4 ? -3 : 0;
        A.tileBox(r.x, r.y, r.w, r.h);
        markiert(A, r.x, r.y, r.w, r.h, an);
        if (a.art) tierBild(A, S, a.art, a.farben[an ? f.tier.farbe : 0], r.x + r.w / 2, r.y + r.h - 8 + hop);
        else leererKorb(A, r.x + r.w / 2, r.y + r.h - 8 + hop);
        if (an && a.farben.length > 1) for (let j = 0; j < a.farben.length; j++) A.box(r.x + 4 + j * 7, r.y + 4, 6, 6, a.farben[j]);
        if (an && a.farben.length > 1) A.R(r.x + 4 + f.tier.farbe * 7, r.y + 11, 6, 1, C.ink);
      }
    } else if (f.schritt === 3) {
      for (let i = 0; i < L.roleSlots.length; i++) {
        const r = L.roleSlots[i], e = f.figuren[i];
        A.tileBox(r.x, r.y, r.w, r.h);
        markiert(A, r.x, r.y, r.w, r.h, f.wahl.indexOf(e) >= 0);
        figurKachel(A, S, r.x, r.y, r.w, r.h, e.spec.stage, e.spec.look, e.spec.voice);
        if (f.partner.some((p) => p.indexOf(e) >= 0)) symbol(A, N('herz'), r.x + 3, r.y + 3);
        if (f.eltern.some((p) => p.indexOf(e) >= 0)) symbol(A, N('familie'), r.x + r.w - 11, r.y + 3);
      }
      ['partner', 'eltern'].forEach((art, i) => {
        const r = L.roleButtons[i], info = rollenInfo(f, art, f.wahl[0], f.wahl[1]);
        A.tileBox(r.x, r.y, r.w, r.h);
        markiert(A, r.x, r.y, r.w, r.h, info.i >= 0);
        g.globalAlpha = info.erlaubt ? 1 : 0.4;
        knopf(A, r.x + ((r.w - 16) >> 1), r.y + 1, N(i === 0 ? 'herz' : 'familie'), info.i >= 0);
        if (PS.Titel && PS.Titel.gruendenLabel) PS.Titel.gruendenLabel(art, r);
        g.globalAlpha = 1;
      });
    } else {
      for (let i = 0; i < L.tiles.length; i++) {
        const r = L.tiles[i], an = i === f.haus;
        A.tileBox(r.x, r.y, r.w, r.h);
        markiert(A, r.x, r.y, r.w, r.h, an);
        hausBild(A, i, r.x + r.w / 2, r.y + r.h - 6 - (an && zeit() - f.hausSeit < 0.4 ? 3 : 0));
      }
      aaKnopf(A, L.aa.x, L.aa.y, 'familie', () => [f.familie, (v) => { f.familie = v; }]);
    }
    // Haken (grau ohne Erwachsenen); auf dem letzten Schritt mit Koffer: Einzug
    const ok = hatGrosse(f), wk = ok ? 0 : wackeln(f.wackel);
    knopfGross(A, { x: L.check.x + wk, y: L.check.y, w: L.check.w, h: L.check.h }, 'ui.spiele.haken', !ok);
    if (f.schritt === letzter(f)) kofferBild(A, L.check.x - 9, L.check.y + L.check.h - 9);
  }

  // Finger
  function gDown(p) {
    const f = flow;
    if (!f || !p) return false;
    const S = f.S, sx = p.sx, sy = p.sy, L = gl;
    f.zug = null;
    if (trifft(L.back, sx, sy, 2)) { zurueck(); return true; }
    for (let i = 0; i < L.tabs.length; i++) if (trifft(L.tabs[i], sx, sy, 1)) { schritt(i); return true; }
    if (f.schritt === 2 && trifft(L.aa, sx, sy, 3)) { halten.seit = jetztMs(); halten.was = 'familie'; return true; }
    if (trifft(L.check, sx, sy, 3)) { if (zeit() - f.schrittSeit >= RUHE) weiter(S); return true; }
    if (f.schritt === 0) {
      for (let i = 0; i < L.modi.length; i++) if (trifft(L.modi[i], sx, sy)) { modusWahl(MODI[i]); return true; }
      for (let i = 0; i < L.slots.length; i++) if (trifft(L.slots[i], sx, sy)) { f.zug = { i, sx0: sx, sy0: sy, dx: 0, dy: 0, ziehen: false }; return true; }
      if (trifft(L.plus, sx, sy, 2)) neueFigur(S);
      else if (trifft(L.wuerfel, sx, sy, 2)) zufallsDazu(S);
      else if (trifft(L.koffer, sx, sy, 2)) ausKoffer();
      else if (trifft(L.geist, sx, sy)) neueFigur(S, 'erwachsen');
    } else if (f.schritt === 3) {
      for (let i = 0; i < L.roleSlots.length; i++) if (trifft(L.roleSlots[i], sx, sy)) { rolleWahl(i); return true; }
      for (let i = 0; i < L.roleButtons.length; i++) if (trifft(L.roleButtons[i], sx, sy)) { rolle(i === 0 ? 'partner' : 'eltern'); return true; }
    } else {
      for (let i = 0; i < L.tiles.length; i++) {
        if (!trifft(L.tiles[i], sx, sy, 1)) continue;
        if (f.schritt === 1) tierWahl(i); else hausWahl(S, i);
      }
    }
    return true;
  }
  function gMove(p) {
    const z = flow && flow.zug;
    if (!z || !p) return;
    z.dx = p.sx - z.sx0;
    z.dy = p.sy - z.sy0;
    if (!z.ziehen && Math.hypot(z.dx, z.dy) > 4) { z.ziehen = true; PS.Sim.sfx('pop', { volume: 0.5 }); }
  }
  function gUp() {
    halten.seit = 0;
    const z = flow && flow.zug;
    if (!z) return;
    flow.zug = null;
    if (!z.ziehen) umstylenInReihe(flow.S, z.i);
    else if (z.dy > 22) entfernen(z.i);                           // nach unten aus der Reihe: in den Koffer
  }

  const istHaustuer = (hs) => !!hs && (hs.id === 'haustuer' || !!(hs.tags && hs.tags.indexOf('haustuer') >= 0));

  // ---------------------------------------------------------------------------
  // Registrierung
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Familienbuch',
    requires: ['grundhaus'], optional: ['charakter', 'album', 'besuch', 'wachsen', 'miteinander', 'gefuehle'],
    canDisable: true,

    icons: ICONS,

    types: {
      [WAND]: {
        w: 22, h: 14, wall: 30, movable: true, layer: PS.LAYER.WALL, place: 'innen',
        tags: ['familie', 'bild', 'wand', 'deko'],
        catalog: { group: 'deko', order: 60, price: 3 },
        // HD: Brett mit vier leeren Kärtchen (Herzchen) als Bild, die Porträts der Bewohner legt overlay darüber
        sprite: WAND,
        draw(x, y, w, h) { PS.Art.box(x, y, w, h, C.wood, C.woodDark); },   // nur ohne Bild (Laden): leeres Brett
        overlay(x, y, w, h, s, S) {
          const A = PS.Art, wink = s.open > 0, t = (S && S.time) || 0;
          let n = 0;
          const chars = (S && S.chars) || [];
          for (let i = 0; i < chars.length && n < 4; i++) {
            const c = chars[i];
            if (!istBewohner(c, S) || !c.look) continue;
            // winken: Hand hoch, wippt je Porträt versetzt (Frame-Tag 250 ms); Mädchen/Frau mit Wimpern (nicht Baby)
            const out = outfitListe()[c.look.outfit];
            const f = SPR.portraet + (geschlecht(c.look) === 'w' && PS.Life.stage(c) !== 'baby' ? '.wimpern' : '');
            bild(A, wink ? PS.Sprites.anim(f + '.wink', t + n * 0.25) : f, x + 2 + n * 5, y + 3, 'oben',
              farben(SPR.portraet, c.look.skin || HAUT[1], c.look.hair || HAAR[2], out ? out.shirt : C.blue));
            n++;
          }
        },
        tap(S, o, r) {
          o.state.open = 1.6;                                       // Porträts winken
          PS.Sim.sfx(SND_WILLKOMMEN, { volume: 0.5, at: o });
          PS.Sim.puff(S, locOf(o), 'heart', r.x + r.w / 2, r.y, 2, { spread: 6, vy: -16 });
        },
        receive(S, o, c) {
          if (!c) return false;
          if (c.home === null) {                                     // Gast: zieht ein
            if (gastZiehtEin(S, c)) { o.state.open = 1.6; return true; }
            return false;
          }
          o.state.open = 1.6;                                        // Bewohner: freut sich über die Bilder
          c.emote = { kind: 'happy', t: 0, dur: 1 };
          PS.Sim.say(c, 'happy', 2);
          PS.Sim.puff(S, locOf(o), 'heart', c.x, c.y - hoehe(c) - 2, 2, { spread: 5, vy: -16 });
          return true;
        },
        use: {
          ads: { fun: 4 }, dur: 5, pose: POSE_ANSCHAUEN, slots: [11],
          stages: ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'],
          appeal(S) { return bewohner(S).length >= 2 ? 0.8 : 0.4; },
          end(S, c, o, interrupted) {
            if (interrupted) return;
            PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
            puffAn(S, c, 'heart', 1, { spread: 3, vy: -16 });
          },
        },
      },
      [KOFFER]: {
        w: 12, h: 9, movable: true, layer: PS.LAYER.SMALL, place: 'beides',
        tags: ['ding', 'koffer'], item: KOFFER,
        catalog: { group: 'deko', order: 61, price: 2 },
        // HD: zu bzw. offen (Deckel hoch, Kleider schauen heraus); Pivot-Slice: Deckel und Füßchen ragen über
        sprite(o) { return o.state && o.state.open > 0 ? SPR.kofferOffen : KOFFER; },
        spriteStates: ['offen'],
        draw(x, y, w, h) { PS.Art.box(x, y + 2, w, h - 2, ROT); },       // nur ohne Bild (Laden): roter Kasten
        tap(S, o, r) {
          o.state.open = 1.6;
          PS.Sim.sfx(SND_KOFFER, { at: o });
          PS.Sim.puff(S, locOf(o), 'toy', r.x + r.w / 2, r.y, 3, { vy: -50, g: 140, life: 1.2, floor: r.y + r.h, spread: 4 });
          PS.Sim.puff(S, locOf(o), 'sparkle', r.x + r.w / 2, r.y, 3, { spread: 5 });
        },
      },
    },

    items: {
      [KOFFER]: {
        sprite: SPR.item,                                            // HD: Pivot = Griff an der Hand (Figuren-Kern)
        draw(x, y, dir) {                                            // hängt an der Hand (≤ 12 Rechtecke)
          const A = PS.Art, R = A.R, x0 = Math.round(x) - 3, y0 = Math.round(y);
          R(x0 + 2, y0, 3, 1, C.ink);
          R(x0, y0 + 1, 7, 6, C.ink);
          R(x0 + 1, y0 + 2, 5, 4, ROT);
          R(x0 + 1, y0 + 2, 5, 1, ROT_H);
          R(x0 + (dir < 0 ? 4 : 2), y0 + 3, 1, 3, ROT_D);
          A.P(x0 + 3, y0 + 4, C.yellow);
        },
        objType: KOFFER,
        stages: LAEUFT,
      },
    },

    placements: [
      { id: WAND, type: WAND, loc: 'zuhause', level: 0, x: WAND_X, ifFree: true },   // Belegungsplan: Wohnzimmer
    ],

    poses: {
      [POSE_AUSPACKEN]: {
        sitting: true, face: 'happy',
        arms(t) { const a = Math.floor(t * 3) % 2; return [a, 1 - a]; },
        fx: { every: 0.9, run(S, c) { PS.Sim.puff(S, locOf(c), 'toy', c.x + 4, c.y - 4, 1, { vy: -40, g: 140, life: 1, floor: c.y, spread: 3 }); } },
      },
      [POSE_ANSCHAUEN]: { face: 'happy', arms(t) { return [0, 1]; }, bob() { return 0; } },
      [POSE_WINKEN]: { face: 'happy', arms(t) { return [0, Math.floor(t * 4) % 2]; }, bob(t) { return Math.floor(t * 4) % 2 ? -1 : 0; } },
    },

    looks: {
      skin: HAUT,
      hair: HAAR,
      hairStyle: {
        [N('bob')](hx, hy, hw, col, hh) {
          const R = PS.Art.R;
          R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col);
          R(hx - 1, hy + 1, 2, hh - 3, col); R(hx + hw - 1, hy + 1, 2, hh - 3, col);
        },
        [N('locken')](hx, hy, hw, col, hh) {
          const R = PS.Art.R, P = PS.Art.P, l = hell(col);
          R(hx - 1, hy - 1, hw + 2, 3, col); R(hx, hy - 2, hw, 1, col);
          R(hx - 2, hy + 1, 2, 3, col); R(hx + hw, hy + 1, 2, 3, col);
          P(hx + 1, hy - 1, l); P(hx + hw - 3, hy, l); P(hx - 2, hy + 2, l);
        },
        [N('dutt')](hx, hy, hw, col) {
          const R = PS.Art.R, P = PS.Art.P;
          R(hx, hy - 1, hw, 2, col); R(hx - 1, hy + 1, 1, 2, col); R(hx + hw, hy + 1, 1, 2, col);
          R(hx + (hw >> 1) - 2, hy - 4, 4, 3, col); P(hx + (hw >> 1) - 1, hy - 4, hell(col));
        },
        [N('zopf')](hx, hy, hw, col) {
          const R = PS.Art.R, P = PS.Art.P;
          R(hx, hy - 1, hw, 3, col); R(hx + 1, hy - 2, hw - 2, 1, col); R(hx - 1, hy + 1, 1, 3, col);
          R(hx + hw, hy + 1, 2, 5, col); P(hx + hw, hy + 6, C.red); P(hx + hw + 1, hy + 3, hell(col));
        },
      },
      accessory: {
        [N('brille')](F, c) {
          const R = PS.Art.R, P = PS.Art.P, hw = F.hw, hx = F.x - (hw >> 1), ey = F.headTop + (F.hh >> 1);
          const l = c && c.dir > 0 ? 1 : 0;
          const e1 = hw <= 8 ? hx + 1 : hx + 2 + l, e2 = hw <= 8 ? hx + hw - 3 : hx + hw - 4 + l;
          R(e1 - 1, ey - 2, 4, 1, C.inkSoft); P(e1 - 1, ey - 1, C.inkSoft); P(e1 + 2, ey - 1, C.inkSoft);
          R(e2 - 1, ey - 2, 4, 1, C.inkSoft); P(e2 - 1, ey - 1, C.inkSoft); P(e2 + 2, ey - 1, C.inkSoft);
        },
        [N('sommersprossen')](F, c) {
          const P = PS.Art.P, hw = F.hw, hx = F.x - (hw >> 1), ey = F.headTop + (F.hh >> 1);
          const col = spross((F.look && F.look.skin) || (c && c.look && c.look.skin) || HAUT[1]);
          P(hx + 1, ey + 2, col); P(hx + 2, ey + 1, col); P(hx + hw - 2, ey + 2, col); P(hx + hw - 3, ey + 1, col);
        },
      },
    },

    particles: {
      [KONFETTI](A, p, x, y) {                                       // p.familien-editor:konfetti.<0-5> nach p.seed
        bild(A, SPR.konfetti + '.' + (Math.floor((Number(p.seed) || 0) * 6) % 6), x, y, 'oben');
      },
    },

    sounds: {
      [SND_KLINGEL](A, c, d, t, p, v) {                             // ding-dong, sanft
        A.T(c, d, t, { f: 1568 * p, a: 0.003, r: 0.25, v: 0.04 * v });
        A.T(c, d, t, { f: 784 * p, a: 0.004, r: 0.6, v: 0.2 * v });
        return A.T(c, d, t + 0.38, { f: 622 * p, a: 0.004, r: 0.8, v: 0.2 * v });
      },
      [SND_KOFFER](A, c, d, t, p, v) {                              // Schnapp, Schnapp, weiches Abstellen
        A.N(c, d, t, { ft: 'bandpass', f: 2400 * p, q: 3, a: 0.003, r: 0.04, v: 0.45 * v });
        A.N(c, d, t + 0.09, { ft: 'bandpass', f: 2000 * p, q: 3, a: 0.003, r: 0.05, v: 0.4 * v });
        return A.T(c, d, t + 0.2, { w: 'triangle', f: 170 * p, f2: 115 * p, gl: 0.1, a: 0.004, r: 0.15, v: 0.25 * v });
      },
      [SND_WILLKOMMEN](A, c, d, t, p, v) {                          // vier Töne aufwärts
        const n = [523, 659, 784, 1047];
        let e = t;
        for (let i = 0; i < n.length; i++) e = A.T(c, d, t + i * 0.1, { w: 'triangle', f: n[i] * p, a: 0.005, h: 0.03, r: i === 3 ? 0.4 : 0.12, v: 0.18 * v });
        return e;
      },
      [SND_WUERFEL](A, c, d, t, p, v) {                             // Klappern
        let e = t;
        for (let i = 0; i < 4; i++) e = A.N(c, d, t + i * 0.07, { ft: 'bandpass', f: (1800 + i * 300) * p, q: 4, a: 0.003, r: 0.035, v: 0.35 * v });
        return e;
      },
      [SND_BLAETTERN](A, c, d, t, p, v) {                           // Seite umblättern
        return A.N(c, d, t, { ft: 'bandpass', f: 1600 * p, f2: 3000 * p, gl: 0.15, q: 0.9, a: 0.02, r: 0.16, v: 0.25 * v });
      },
    },

    actions: {
      [ACT_AUSPACKEN]: {   // Wer mit Einzugskoffer zu Hause ist, packt aus
        band: 'routine', stages: LAEUFT, cooldown: 15,
        plan(S, c) {
          if (c.item !== KOFFER || !c.itemData || !c.itemData.einzug || c._leave || !PS.Life.atHome(S, c)) return null;
          return { score: 55 };
        },
        run(S, c) { return PS.Sim.busy(S, c, { dur: 2.4, pose: POSE_AUSPACKEN, action: ACT_AUSPACKEN }); },
        arrive(S, c) { if (!PS.Sim.busy(S, c, { dur: 2.4, pose: POSE_AUSPACKEN, action: ACT_AUSPACKEN })) auspacken(S, c); },
        done(S, c, data, interrupted) { if (!interrupted) auspacken(S, c); },
      },
      [ACT_BEGRUESSEN]: {  // Alle kommen zur neuen Figur und begrüßen sie (Herzen)
        band: 'wunsch', stages: LAEUFT, cooldown: 30,
        plan(S, c) {
          const d = daten(S), t = now(S);
          for (const e of d.neu) {
            if (e.id === c.id || e.bis <= t || e.gruss.indexOf(c.id) >= 0) continue;
            const b = findChar(S, e.id);
            if (!b || locOf(b) !== locOf(c) || b.mode === 'travel') continue;
            return { score: 65, target: b.id };
          }
          return null;
        },
        run(S, c, plan) {
          const b = findChar(S, plan.target);
          if (!b || b === c) return false;
          const x = b.x + (b.x > c.x ? -12 : 12);
          return PS.Sim.walkTo(S, c, { loc: locOf(b), level: b.level, x }, { action: ACT_BEGRUESSEN, target: b.id, fromUser: !!plan.fromUser });
        },
        arrive(S, c, goal) {
          if (!PS.Sim.busy(S, c, { dur: 1.8, pose: POSE_WINKEN, action: ACT_BEGRUESSEN, data: { target: goal.target } })) {
            begruessen(S, c, findChar(S, goal.target));
          }
        },
        done(S, c, data, interrupted) {
          const b = findChar(S, data && data.target);
          if (!interrupted) begruessen(S, c, b);
          else { const e = b && istNeu(S, b.id); if (e && e.gruss.indexOf(c.id) < 0) e.gruss.push(c.id); }
        },
        ring: { icon: N('winken'), on: 'char', minHerzen: 0, when(S, a, b) { return !!b && a !== b && !!istNeu(S, b.id); } },
      },
    },

    on: {
      charDropped(e) {
        if (!e || e.handled || !e.c || !e.S) return;
        const S = e.S, c = e.c;
        if (istHaustuer(e.onHotspot)) {
          if (!istBewohner(c, S)) return;                              // Gäste: Sache von besuch
          e.handled = true;
          ausziehen(S, c);
          return;
        }
        if (e.onChar || e.onPet) return;
        const sp = e.onObject && hatTag(e.onObject, 'spiegel') ? e.onObject : spiegelBei(S, c);
        if (!sp) return;
        e.handled = true;
        const r = PS.Loc.of(sp).objRect(sp);
        PS.Sim.puff(S, locOf(sp), 'sparkle', r.x + r.w / 2, r.y + 2, 6, { spread: 6 });
        PS.Sim.sfx('sparkle', { at: sp });
        oeffneBaukasten(S, c);
      },
      charRemoved(e) {
        if (!e || !e.S || !e.c) return;
        const d = daten(e.S);
        if (d.neu.length) d.neu = d.neu.filter((x) => x.id !== e.c.id);
      },
    },

    newGame: wandAufhaengen,
    added: wandAufhaengen,

    tick(S) { if (flow && S === flow.S) S.clock = 0.3; },          // Gründen: es bleibt Vormittag

    tickSlow(S) {
      const d = daten(S);
      if (!d.neu.length) return;
      const t = now(S);
      let alt = false;
      for (const e of d.neu) if (e.bis <= t) alt = true;
      if (alt) d.neu = d.neu.filter((e) => e.bis > t);
    },

    ui: {
      buttons: [{
        id: BUCH, slot: 'unten-links', order: 20, icon: BUCH,
        visible() { return true; },
        active() { return PS.UI.panel.isOpen(TAFEL) || PS.UI.mode() === BAU; },
        press(S) { buchAufZu(S); },
        drop(S, V, what) {                                           // Figur auf das Buch: umstylen
          return !!what && what.kind === 'char' && S.chars.indexOf(what.e) >= 0 && oeffneBaukasten(S, what.e);
        },
      }],
      modes: {
        [GRUENDEN]: {
          blocksWorld: true, vollbild: true,
          down: gDown, move: gMove, up: gUp,
          draw: gZeichnen,
          // Zurück-Pfeil des Kerns (popMode): wie unser Pfeil; ein Spielwechsel dahinter (UI.reset) bricht ab
          exit() {
            const f = flow;
            if (!f || f.ende) return;
            if (PS.state !== f.S) { abbrechen(); return; }
            if (zurueck()) Promise.resolve().then(() => { if (flow === f && PS.UI.mode() !== GRUENDEN) PS.UI.pushMode(GRUENDEN); });
          },
        },
        [BAU]: {
          blocksWorld: true,
          enter(S) {
            if (!bau) { bau = neuerEntwurf(S, null); bau.tafel = bauTafel(S); bau.tab = 0; bau.seite = 0; }
          },
          exit() { bau = null; zeiger.an = false; },
          down(p) {
            if (!bau || !p) return false;
            const S = PS.state, sx = p.sx, sy = p.sy, L = lay;
            zeiger.an = false;
            if (bau.gruenden && trifft(gLayout(PS.view).back, sx, sy, 2)) { PS.Sim.sfx('tap'); PS.UI.popMode(); return true; }   // ohne neue Figur zurück
            if (inAa(sx, sy, L.x + L.w - 18, L.y + 2)) { halten.seit = jetztMs(); halten.was = 'figur'; return true; }   // „Aa“: Name (Eltern)
            if (sx >= L.x && sx <= L.x + L.w && sy >= L.y && sy <= L.y + L.h) {        // Vorschaukarte
              const by = L.y + L.h - 21;
              if (sx >= L.x + L.w - 22 && sy >= by - 2) bestaetigen(S);
              else if (sx <= L.x + 22 && sy >= by - 2) wuerfeln(S);
              else probeStimme(S);
              return true;
            }
            if (sy >= L.tabY - 4 && sy < L.tabY + 18) {                                // Reiter
              const i = Math.floor((sx - TX0 + 2) / 20), tabs = tafel().tabs;
              if (i >= 0 && i < tabs.length) { bau.tab = i; bau.seite = 0; PS.Sim.sfx('tap'); }
              return true;
            }
            if (sy >= L.tileY - 3 && sy <= L.tileY + TH + 9) { zeiger.an = true; zeiger.sx = sx; zeiger.sy = sy; }
            return true;                                                                // Welt ist gesperrt
          },
          move() {},
          up(p) {
            halten.seit = 0;
            if (!bau || !zeiger.an) return;
            zeiger.an = false;
            const dx = p ? p.sx - zeiger.sx : 0;
            if (Math.abs(dx) > 16) {                                                    // Wischen blättert
              const n = seiten(bauItems()), s = U.clamp(bau.seite + (dx < 0 ? 1 : -1), 0, n - 1);
              if (s !== bau.seite) { bau.seite = s; PS.Sim.sfx('tap', { volume: 0.5 }); }
              return;
            }
            bauTippen(PS.state, zeiger.sx, zeiger.sy);
          },
          draw(g, S, V) {
            if (!bau || !S) return;
            const A = PS.Art, t = S.time || 0, L = layout(V);
            const x = L.x, y = L.y, w = L.w, h = L.h;
            // Kachelleiste unten: Tafel, Reiter, Kacheln der Seite, Seitenpunkte
            const tabs = tafel().tabs, items = bauItems(), n = seiten(items);
            if (bau.seite >= n) bau.seite = n - 1;
            A.panelBox(TX0 - 4, L.tileY - 3, L.vw - TX0, TH + 12);
            for (let i = 0; i < tabs.length; i++) knopf(A, TX0 + i * 20, i === bau.tab ? L.tabY - 2 : L.tabY, tabs[i].icon, i === bau.tab);
            for (const [it, tx, tw] of kacheln()) { A.tileBox(tx, L.tileY, tw, TH); it.draw(A, tx, L.tileY, tw, TH); }
            A.pageDots(L.vw / 2 + TX0 / 2 - 1, L.tileY + TH + 3, n, bau.seite);
            // Vorschaukarte oben
            A.panelBox(x, y, w, h);
            A.R(x + 1, y + h - 8, w - 2, 1, '#ead8bf');               // Boden der kleinen Bühne
            if (Math.floor(t * 2) % 2) { A.P(x + 30, y + 8, C.yellow); A.P(x + w - 30, y + 14, C.pink); }
            const p = puppe(0, bau.stage, bau.look, bau.voice, HAPPY);
            const jt = t - bau.jubel;
            if (jt >= 0 && jt < 1) { EMOTE.t = jt; p.emote = EMOTE; }
            p.talkT = t < bau.rede ? 1 : 0;
            p.anim = t;
            const fx = x + (w >> 1), fy = y + h - 8;
            // Vorschau in doppelter Größe: einmal in eine kleine Leinwand zeichnen, dann 2× ausgeben (03 §1.1).
            // HD: Leinwand im Bildraster (PS.RES-fach), damit Sprite-Pixel nicht verloren gehen
            let oc = null;
            const RES = PS.RES || 1, CW = 48 * RES;
            if (typeof document !== 'undefined' && g && typeof g.drawImage === 'function') {
              if (!bau.cv) { bau.cv = document.createElement('canvas'); bau.cv.width = CW; bau.cv.height = CW; }
              oc = bau.cv.getContext('2d');
            }
            if (oc) {
              oc.setTransform(1, 0, 0, 1, 0, 0);
              oc.clearRect(0, 0, CW, CW);
              oc.setTransform(RES, 0, 0, RES, 0, 0);
              oc.imageSmoothingEnabled = false;
              const v = A.view();
              A.begin(oc, v);
              figur(S, p, 24, 46);
              A.begin(g, v);
              g.imageSmoothingEnabled = false;
              g.drawImage(bau.cv, fx - 48, fy - 92, 96, 96);
            } else {
              figur(S, p, fx, fy);
            }
            const wk = t - bau.wackel < 0.6 ? Math.round(Math.sin(t * 30) * 1.5) : 0;
            knopf(A, x + 4, y + h - 21, N('wuerfel'), false);
            knopf(A, x + w - 20 + wk, y + h - 21, N('haken'), true);
            if (bau.charId == null && !bau.gruenden) kofferBild(A, x + w - 32, y + h - 16);
            aaKnopf(A, x + w - 18, y + 2, 'figur', () => { const d = bau; return [d.name, (v) => { d.name = v; }]; });
            if (bau.gruenden) knopfGross(A, gLayout(V).back, 'ui.spiele.zurueck');   // Gründen: zurück zur Reihe
          },
        },
      },
      parentMenu: [{
        id: N('alle_zurueck'), label: 'Ausgezogene Figuren zurückholen', order: 60,
        run(S) {
          let n = 0;
          for (const e of ablage(S)) if (e.reason === 'auszug' && zurueckholen(S, e.rec.id)) n++;
          return n ? (n === 1 ? 'Eine Figur ist wieder da.' : n + ' Figuren sind wieder da.') : 'Niemand konnte zurückkommen.';
        },
      }],
      settings: {
        einziehen: { label: 'Kind darf Figuren einziehen lassen', type: 'toggle', default: true },
      },
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      einziehen, ausziehen, zurueckholen, umstylen, auspacken, begruessen, bewohner, ablage, zufallsFigur,
      istNeu: (S, id) => !!istNeu(S, id),
      oeffnen: buchAufZu, oeffneBaukasten, buchTafel, bauTafel,
      entwurf: () => bau,
      // Kacheln des offenen Reiters in Ansicht V (Tests, QA): [{ id, x, y, w, h }] in logischen px
      bauKacheln: (V) => (bau ? (layout(V), kacheln().map(([it, x, w]) => ({ id: it.id, x, y: lay.tileY, w, h: TH }))) : []),
      setzeGeschlecht: (d, g) => (obj(d) && obj(d.look) && (g === 'w' || g === 'm') ? (setzeGeschlecht(d, g), true) : false),
      // Familie gründen (plan/06 §3) und Namen (Eltern)
      gruenden, setzeName, namensFeld,
      gruendenStand: () => (flow ? { schritt: flow.schritt, modus: flow.modus,
        rollen: { partner: flow.partner.map((p) => p.map((e) => flow.figuren.indexOf(e))), eltern: flow.eltern.map((p) => p.map((e) => flow.figuren.indexOf(e))) }, figuren: flow.figuren.map((e) => e.spec), weg: flow.weg.length,
        tier: flow.arten[flow.tier.i] ? { art: flow.arten[flow.tier.i].art, farbe: flow.arten[flow.tier.i].farben[flow.tier.farbe] || null } : null,
        arten: flow.arten.map((a) => a.art), haus: flow.haus, familie: flow.familie, erwachsen: hatGrosse(flow) } : null),
      gruendenSchritte: { modusWahl, rolleWahl, rolle, dazu, neueFigur, zufallsDazu, umstylenInReihe, entfernen, ausKoffer, tierWahl, hausWahl, schritt, weiter,
        zurueck, abbrechen, einzug, familie(n) { if (flow) flow.familie = name(n); }, layout: gLayout },
    },
  });
})(globalThis.PS = globalThis.PS || {});
