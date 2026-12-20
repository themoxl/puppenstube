// HD-Objektblatt „jahrmarkt“ (plan/04 H2 Teil 1, nur Grafik). Start:
//   node src/packs/48-jahrmarkt/art-src/jahrmarkt.mjs [--vorschau]
// Schreibt art/jahrmarkt.png + art/jahrmarkt.json. Den Ortshintergrund (ort.jahrmarkt) zeichnet ort-*.mjs.
// Alle Maße in HD-px (1 logischer px = 2 HD-px). Licht von oben links, farbige Umrisse (Rampe [0]).
//
// Bestand (Frame-Name → Herkunft im Pack-Code). Typen: 20-buden.js, Hand-Dinge/Partikel/Symbole: 00-pack.js,
// Lichter/Ballons: 10-ort.js. „Teil“-Frames setzt die Laufzeit per Code zusammen (Bewegung bleibt Code, §1).
//
// Karussell 56×72 (drawKarussell, karuFigur; Drehung über s._ph / S.time, Figuren gleiten über sin/cos)
//   jahrmarkt:karussell                  Standbild (Phase 0: Pferd vorn Mitte, Auto und Pferd 2 hinten)
//   jahrmarkt:karussell.leer             Dach, Säule, Plattform ohne Figuren (Teil, Anker unten links)
//   jahrmarkt:karussell.stange           Stange einer Figur 1×42 (Teil, Pivot oben = (sx, y+24))
//   jahrmarkt:karussell.figur.<i>        Figur i vorn, schaut nach rechts (0 weißes Pferd, 1 Auto, 2 blaues Pferd)
//   jahrmarkt:karussell.figur.<i>.hinten dieselbe hinten: dunkler, schaut nach links (cos < 0)
//                                        Pivot = (sx, y+56+bob) wie karuFigur
//   jahrmarkt:karussell.licht            Lämpchen für den Glanz-Durchgang (licht-Hook, nachts)
// Riesenrad 68×86 (drawRiesenrad; 48 Stellungen, radSchritt = floor(ph*3) % 48)
//   jahrmarkt:riesenrad                  Standbild (Stellung 0)
//   jahrmarkt:riesenrad.gestell          A-Gestell, Querstrebe, Sockel (Teil, hinter dem Rad)
//   jahrmarkt:riesenrad.rad.<n>          Kranz, 6 Speichen, Nabe für Stellung st % 8 = n (Tag jahrmarkt:riesenrad.rad)
//   jahrmarkt:riesenrad.korb.<g>         Korb g (0 rot, 1 gelb, 2 türkis, 3 lila, 4 orange, 5 grün), Pivot = Aufhängung (gx, gy)
//   jahrmarkt:riesenrad.licht            12 Lämpchen am Kranz + Nabe (licht-Hook)
// Autoscooter 76×52 (drawScooter, drawWagen; Wagen gleiten über wagenX(i, ph), Wimpel flattern bei s.open)
//   jahrmarkt:autoscooter                Standbild (Phase 0)
//   jahrmarkt:autoscooter.bahn           Boden, Masten, Dach, Wimpel ohne Wagen (Teil)
//   jahrmarkt:autoscooter.bahn.offen.<0|1>  Wimpel flattern (Tag jahrmarkt:autoscooter.bahn.offen)
//   jahrmarkt:autoscooter.wagen.<i>      Wagen i mit Stromstange, 14×36 ab y+10 (unten links = (x+wagenX, y+46-hop));
//                                        0 rot nach rechts, 1 blau nach links, 2 grün hinten (dunkler, 3 höher)
//   jahrmarkt:autoscooter.licht          4 Dachlämpchen (licht-Hook)
// Zuckerwatte 30×34 (drawWatte; Wolke in der nächsten Sorte S.ext.jahrmarkt.watte, wächst bei s.open)
//   jahrmarkt:zuckerwatte, .v1, .v2      Wolke rosa / blau / gelb
//   jahrmarkt:zuckerwatte[.v1|.v2].an.<0|1>  s.open > 0: große Wolke, Flusen (Tags …an)
// Ballonwagen 26×46 (drawBallonwagen; Ballons wippen sin(S.time*1.3+i), nächster hüpft bei s.open)
//   jahrmarkt:ballonwagen                Standbild (S.time 0)
//   jahrmarkt:ballonwagen.wippen.<0-3>   Wippen (Tag jahrmarkt:ballonwagen.wippen, 4 Viertelphasen)
//   jahrmarkt:ballonwagen.offen.v<n>     s.open > 0, Ballon n (nächste Farbe 0-4) oben
// Entenangeln 56×22 (drawEnten; Enten ziehen mit S.time im Kreis)
//   jahrmarkt:entenangeln, .offen        Standbild ohne / mit Wellen (s.open)
//   jahrmarkt:entenangeln.becken, .becken.offen   Becken ohne Enten (Teil)
//   jahrmarkt:entenangeln.ente           eine Ente (Teil, unten links (x+3+pos, y+13-bob), 1 HD-px Rand)
// Dosenwerfen 32×34 (drawDosen): jahrmarkt:dosenwerfen (stehen), jahrmarkt:dosenwerfen.offen (purzeln)
// Lampions 40×46 (drawLampions; s.on, Laternen wiegen sin(S.time*0.8+i))
//   jahrmarkt:lampions                   Standbild aus
//   jahrmarkt:lampions.aus.<0-3>, jahrmarkt:lampions.an.<0-3>   Wiegen (Tags …aus / …an)
//   jahrmarkt:lampions.licht             leuchtende Laternen (licht-Hook)
// Torbogen 40×48 (drawTor): jahrmarkt:torbogen, .offen.<0|1> (Wimpel flattern), .licht (Lämpchen)
// Wegweiser 12×28 (drawWeiser): jahrmarkt:wegweiser · Bank 26×10 (drawBank): jahrmarkt:bank
// Preise (drawWindrad/Stern/Teddy/Flummi, s.open = Antippen):
//   jahrmarkt:windrad_ding, .offen.<0|1> · jahrmarkt:stern_ding, .offen.<0|1> · jahrmarkt:teddy_ding
//   jahrmarkt:flummi_ding, .offen.<0-5> (Hüpfen 0,2,3,3,3,2 logische px)
// Posen-Overlays (20-buden.js poses): pose.jahrmarkt:gondel.over.v<0|1> (Korbfront Platz 0 rot / 1 lila, Pivot F),
//   pose.jahrmarkt:scooter.over.v<0|1> (Wagenfront Platz 0 rot nach rechts / 1 blau nach links, Pivot F),
//   pose.jahrmarkt:angeln.over.<0|1> und pose.jahrmarkt:angeln.over.links.<0|1> (Rute, Pivot = F.handR, wippt)
//   reiten, werfen, naschen, ballon_tanzen, spielen, schenken, kaufen, sitzen: ohne Bild (nur Arme/Gesicht)
// Hand-Dinge (00-pack.js items, Pivot = Handpunkt, „griff“): item.jahrmarkt:watte_rosa|_blau|_gelb,
//   item.jahrmarkt:ballon_rot|_gelb|_blau|_gruen|_lila (auch für davonfliegende Ballons, Hook „ballons“),
//   item.jahrmarkt:windrad, item.jahrmarkt:kuschelstern, item.jahrmarkt:mini_teddy, item.jahrmarkt:flummi
// Symbole: icon.jahrmarkt:ballon (Ring „Ballon schenken“), ui.ort.jahrmarkt (Ortssymbol aus 10-ort.js ICON)
// Partikel: p.jahrmarkt:watte (+ .blau, .gelb für p.color), p.jahrmarkt:softball (+ .rot .blau .gelb .gruen
//   .orange .lila = Dosenfarben), p.jahrmarkt:tropfen, p.jahrmarkt:muenze
// Album-Sticker (STICKER, album.registriere): sticker.jahrmarkt:ente, sticker.jahrmarkt:riesenrad (+ .grau)
// Ferne Ballons (backdropDyn): jahrmarkt:fernballon.<0-2> (blass: rot, gelb, lila; Pivot = (x, y) aus backdropDyn)
// Ohne eigenes Bild: species, charLayers, looks, faces (das Pack hat keine).
import { Sprite, RAMPS, hd, rampOf, lum } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { contactSheet } from '../../../../tools/pixel/lib.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const T = RAMPS;
// Weiß gestrichen (C.white = cream[3]), ohne reines Weiß in der Fläche
const WEISS = [T.cream[0], T.cream[2], T.cream[3], T.cream[3], T.cream[4]];
// Zuckerwatte: [Umriss, Schatten, Grund, Licht] (rosa #f7b6d2, blau #a8d8f0, gelb #fbe7a1)
const WATTE = [
  [T.pink[1], T.pink[2], T.pink[3], T.pink[4]],
  [T.glass[0], T.glass[1], T.glass[2], T.glass[3]],
  [T.yellow[1], T.yellow[2], T.yellow[3], T.yellow[4]],
];
const BALLON = [T.red, T.yellow, T.blue, T.green, T.lilac];
const GONDEL = [T.red, T.yellow, T.teal, T.lilac, T.orange, T.green];
const WAGEN = [T.red, T.blue, T.green];
const DOSE = [T.red, T.blue, T.yellow, T.green, T.orange, T.lilac];
const LAMPION = [T.red, T.yellow, T.pink, T.teal, T.orange];
const WIMPEL = [T.red, T.yellow, T.blue, T.green, T.pink, T.lilac];
const GUMMI = [T.lilac[0], T.lavender[0], T.lavender[1], T.lavender[2], T.lavender[3]];

// ---------------------------------------------------------------- Helfer
const oval = (p, x, y, w, h, c) => p.ellipse(x + (w - 1) / 2, y + (h - 1) / 2, (w - 1) / 2, (h - 1) / 2, c);
const shOval = (p, x, y, w, h, ramp, o) => p.shadeEllipse(x + (w - 1) / 2, y + (h - 1) / 2, (w - 1) / 2, (h - 1) / 2, ramp, o);

/** Jede Rampenfarbe einen Ton dunkler (hintere Karussellfiguren, hinterer Wagen). */
function dunkler(s) {
  const o = s.clone();
  o.px = o.px.map((c) => {
    if (!c) return c;
    const r = rampOf(c);
    if (!r) return c;
    return r[Math.max(0, r.indexOf(c) - 1)];
  });
  return o;
}
/** Graue Fassung (Album-Sticker noch nicht gefunden): Helligkeit auf die Stahl-Rampe. */
function grau(s) {
  const o = s.clone();
  const st = [T.steel[0], T.steel[1], T.steel[2], T.steel[3], T.cream[3]];
  o.px = o.px.map((c) => {
    if (!c) return c;
    const l = lum(c);
    return st[l > 0.9 ? 4 : l > 0.72 ? 3 : l > 0.5 ? 2 : l > 0.32 ? 1 : 0];
  });
  return o;
}
/** Kleines Lämpchen 2×2 (aus: tagsüber). */
function birne(p, x, y) {
  p.set(x, y, T.lamp[4]).set(x + 1, y, T.lamp[3]).set(x, y + 1, T.lamp[2]).set(x + 1, y + 1, T.lamp[1]);
}
/** Leuchtendes Lämpchen für Licht-Frames: heller Kern mit kleinem Kreuz. */
function lichtBirne(p, x, y) {
  p.rect(x, y, 2, 2, T.fire[4]);
  for (const [dx, dy] of [[0, -1], [1, -1], [-1, 0], [2, 0], [-1, 1], [2, 1], [0, 2], [1, 2]]) {
    if (p.get(x + dx, y + dy) === null) p.set(x + dx, y + dy, T.lamp[2]);
  }
}
/** Dreieckswimpel, Breite w, Höhe h, ab (x, y); flat = flattert (Spitze nach rechts versetzt). */
function wimpel(s, x, y, w, h, ramp, flat) {
  s.part((p) => {
    const tip = x + (w >> 1) + (flat ? 2 : 0) - 0.5;
    p.poly([[x, y], [x + w, y], [tip + 1, y + h - (flat ? 1 : 0)], [tip, y + h - (flat ? 1 : 0)]], ramp[2]);
    p.rect(x, y, w, 1, ramp[3]);
    p.set(x + 1, y + 1, ramp[4]);
    p.rimShade(ramp[2], ramp[1], { dx: 1, dy: 0 });
  }, ramp);
}

// ---------------------------------------------------------------- Karussell 56×72
const KCX = 56;                                  // Dachmitte (logisch 28)

function zeltStufe(p, y0, y1, hTop, hBot, n) {
  for (let y = y0; y <= y1; y++) {
    const t = y1 === y0 ? 1 : (y - y0) / (y1 - y0);
    const half = Math.round(hTop + (hBot - hTop) * t);
    for (let x = KCX - half; x < KCX + half; x++) {
      const u = (x + 0.5 - KCX) / half;
      const k = Math.min(n - 1, Math.floor(((u + 1) / 2) * n));
      const ramp = k % 2 ? WEISS : T.red;
      let tone = 2;
      if (y === y0) tone = 3;
      else if (y === y1 || u > 0.7) tone = 1;
      else if (u < -0.78) tone = 3;
      p.set(x, y, ramp[tone]);
    }
  }
}

function stange() {
  const s = new Sprite(2, 84);
  s.rect(0, 0, 1, 84, T.yellow[2]).rect(1, 0, 1, 84, T.yellow[1]);
  for (let y = 3; y < 84; y += 8) s.set(0, y, T.yellow[3]);
  return s;
}

function karussellLeer() {
  const s = hd(56, 72);
  // Spitze mit Fähnchen
  s.rect(56, 0, 1, 26, T.yellow[2]).rect(57, 0, 1, 26, T.yellow[1]);
  s.part((p) => {
    p.poly([[58, 1], [72, 3], [76, 6], [69, 7], [58, 10]], T.red[2]);
    p.rect(60, 3, 6, 1, T.red[3]).rect(61, 4, 3, 2, T.cream[3]);
  }, T.red);
  // Geschwungene Messingbögen und Spiegel hinter den Pferden.
  for (const x of [30, 82]) {
    s.box(x - 12, 46, 24, 86, T.red, { r: 5 });
    s.box(x - 10, 52, 20, 74, T.yellow, { r: 5 });
    s.box(x - 8, 56, 16, 66, T.glass, { r: 5 });
    for (const y of [81, 87]) {
      s.line(x - 6, y, x + 5, y - 11, T.glass[3]);
      s.line(x - 6, y + 1, x + 5, y - 10, T.glass[3]);
    }
    birne(s, x - 1, 53);
    birne(s, x - 1, 123);
  }
  // Säule (Messing mit Drehstreifen)
  s.part((p) => {
    p.rect(55, 46, 4, 87, T.yellow[2]);
    for (let y = 46; y < 133; y++) {
      if ((y >> 2) % 3 === 0) p.set(55 + ((y >> 1) % 4), y, T.yellow[3]);
    }
    p.rect(55, 46, 1, 87, T.yellow[4]).rect(58, 46, 1, 87, T.yellow[1]);
  }, T.yellow);
  // Dach in drei Stufen
  s.part((p) => zeltStufe(p, 13, 22, 5, 17, 5), T.red);
  s.part((p) => zeltStufe(p, 23, 32, 18, 35, 9), T.red);
  s.part((p) => zeltStufe(p, 33, 44, 36, 55, 13), T.red);
  // Volant: Bögen abwechselnd rot und weiß, Lämpchen an den Spitzen
  for (let i = 0; i < 6; i++) {
    const x0 = 8 + i * 16, ramp = i % 2 ? WEISS : T.red;
    s.part((p) => {
      p.rect(x0, 46, 12, 1, ramp[i % 2 ? 2 : 1]);      // rot: RED_D, weiß: C.white
      p.rect(x0 + 2, 47, 8, 1, ramp[1]);
      p.set(x0 + 1, 46, ramp[2]);                         // Lichtpunkt links
    }, i % 2 ? T.cream : T.red);
    birne(s, 14 + i * 16, 48);
  }
  // Plattform
  s.part((p) => {
    p.rect(3, 133, 106, 10, T.wood[2]);
    p.rect(3, 133, 106, 3, T.wood[3]);
    p.rect(4, 133, 67, 1, T.wood[4]);
    for (let x = 14; x < 100; x += 18) p.set(x, 134, T.wood[2]).set(x, 135, T.wood[2]);
    p.rect(3, 136, 106, 1, T.wood[1]);
    p.rect(3, 142, 106, 1, T.wood[1]);
    p.rect(108, 136, 1, 7, T.wood[1]);
  }, T.wood);
  for (let i = 0; i < 3; i++) {
    const ramp = i === 1 ? T.blue : T.yellow;
    s.part((p) => {
      p.rrect(21 + i * 32, 138, 10, 4, ramp[2], 1);
      p.rect(22 + i * 32, 138, 8, 1, ramp[3]);
      p.set(22 + i * 32, 138, ramp[4]);
      p.rect(22 + i * 32, 141, 8, 1, ramp[1]);
    }, ramp);
  }
  return s;
}

/** Karussellpferd 32×28, Pivot (16,10) = (sx, by). Schaut nach rechts. */
function pferd(ramp, mane) {
  const s = new Sprite(32, 28);
  const b = ramp[2];
  s.part((p) => {
    oval(p, 7, 11, 18, 8, b);                                   // Rumpf
    p.poly([[18, 13], [21, 5], [26, 5], [25, 15]], b);          // Hals
    p.rrect(22, 3, 7, 6, b, 2);                                 // Kopf
    p.rrect(25, 5, 5, 5, b, 1);                                 // Maul
    p.rect(23, 1, 2, 3, b);                                     // Ohr
    p.rect(9, 17, 3, 7, b);                                     // Hinterbein
    p.poly([[20, 16], [23, 16], [26, 20], [24, 22]], b);        // Vorderbein, angewinkelt
    p.rect(13, 17, 3, 5, b);
    p.shadeShape(b, ramp, { depth: 2, highlight: 1 });
    p.eye(26, 5, { w: 2, h: 2 });
    p.set(29, 8, ramp[0]);                                      // Nüster
    p.set(27, 8, 'cheek');
  }, ramp);
  s.part((p) => {                                               // Mähne
    p.thickLine(22.5, 2.5, 19.5, 11, 1, mane[2]);
    p.rect(25, 2, 2, 2, mane[2]);
    p.shadeShape(mane[2], mane, { depth: 1, highlight: 1 });
  }, mane);
  s.part((p) => {                                               // Schweif
    p.thickLine(6, 12, 3.5, 18, 1, mane[2]);
    p.shadeShape(mane[2], mane, { depth: 1, highlight: 1 });
  }, mane);
  s.part((p) => {                                               // Sattel mit Decke
    p.rrect(12, 9, 8, 4, T.red[2], 1);
    p.rect(13, 9, 6, 1, T.red[3]);
    p.rect(13, 13, 6, 2, T.red[1]);
  }, T.red);
  s.part((p) => { p.rect(9, 23, 3, 2, T.yellow[2]); p.rect(13, 21, 3, 2, T.yellow[2]); p.rect(24, 21, 2, 2, T.yellow[2]); }, T.yellow);
  return s;
}

/** Karussellauto 32×28, Pivot (16,10) = (sx, by-1). Schaut nach rechts. */
function auto(ramp) {
  const s = new Sprite(32, 28);
  const b = ramp[2];
  s.part((p) => {
    p.rrect(5, 16, 22, 7, b, 2);                               // Wanne
    p.rrect(10, 12, 13, 6, b, 2);                              // Kabine
    p.shadeShape(b, ramp, { depth: 2, highlight: 1 });
    p.rect(17, 13, 5, 3, T.glass[2]);                          // Scheibe
    p.set(17, 13, T.glass[4]).set(18, 13, T.glass[3]);
    p.rect(6, 19, 20, 1, ramp[3]);                             // Zierleiste
    p.rect(25, 17, 2, 2, T.lamp[2]).set(25, 17, T.lamp[4]);    // Scheinwerfer
  }, ramp);
  for (const wx of [6, 20]) {
    s.part((p) => {
      oval(p, wx, 22, 6, 5, T.charcoal[2]);
      p.set(wx + 2, 23, T.charcoal[4]).set(wx + 3, 24, T.steel[3]).set(wx + 2, 24, T.steel[2]);
    }, T.charcoal);
  }
  return s;
}

// Weißes Pferd: Grund = C.white; eigene Rampe ohne reines Weiß in der Fläche
const PFERD_WEISS = [T.cream[0], T.cream[1], T.cream[3], T.cream[3], T.cream[4]];
// KARU aus 20-buden.js: 0 weißes Pferd (Mähne gold), 1 türkises Auto, 2 hellblaues Pferd (Mähne rosa)
const KARU = [() => pferd(PFERD_WEISS, T.yellow), () => auto(T.teal), () => pferd(T.sky, T.pink)];

function karussellLicht() {
  const s = hd(56, 72);
  for (let i = 0; i < 6; i++) lichtBirne(s, 14 + i * 16, 48);
  for (const x of [29, 81]) for (const y of [53, 123]) lichtBirne(s, x, y);
  return s;
}

function karussell() {
  const s = karussellLeer();
  const fig = (i) => {
    const a = i * 2.0944;
    const sx = 28 + Math.round(Math.sin(a) * 19);
    const hinten = Math.cos(a) < 0;
    s.blit(stange(), sx * 2, 48);
    const f = hinten ? dunkler(KARU[i]()).flipX() : KARU[i]();
    s.blit(f, sx * 2 - 16, 112 - 10);
  };
  fig(1); fig(2); fig(0);
  return s;
}

// ---------------------------------------------------------------- Riesenrad 68×86
const RCX = 69, RCY = 65;                         // Nabenmitte in HD (Pixelgrenze)

function riesenradGestell() {
  const s = hd(68, 86);
  s.part((p) => {
    p.poly([[61, 65], [68, 65], [31, 166], [24, 166]], T.wood[1]);
    p.poly([[70, 65], [77, 65], [114, 166], [107, 166]], T.wood[1]);
    p.rect(41, 126, 56, 4, T.wood[1]);
    p.shadeShape(T.wood[1], T.wood, { depth: 1, highlight: 1 });
  }, T.wood);
  s.box(18, 162, 102, 10, T.blue, { light: 2 });
  s.rect(20, 169, 98, 1, T.blue[1]);
  for (let x = 26; x < 115; x += 12) s.set(x, 166, T.blue[3]).set(x + 1, 166, T.blue[3]);
  return s;
}

function riesenradRad(st) {
  const s = hd(68, 86);
  // Speichen (doppelt: Lichtkante oben links)
  for (let g = 0; g < 6; g++) {
    const a = (((st + g * 8) % 48) / 48) * Math.PI * 2;
    const c = Math.cos(a), sn = Math.sin(a);
    const x0 = RCX - 0.5 + c * 5, y0 = RCY - 0.5 + sn * 5, x1 = RCX - 0.5 + c * 54, y1 = RCY - 0.5 + sn * 54;
    const nx = Math.abs(sn) > Math.abs(c) ? -1 : 0, ny = nx ? 0 : -1;
    s.line(x0 + nx, y0 + ny, x1 + nx, y1 + ny, T.steel[3]);
    s.line(x0, y0, x1, y1, T.steel[2]);
  }
  // Innenring (dünn) und Kranz
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const dx = x + 0.5 - RCX, dy = y + 0.5 - RCY, d = Math.hypot(dx, dy);
      const licht = (-dx - dy) / (d || 1) > 0.35;
      if (d >= 53 && d < 57.5) {
        s.set(x, y, d >= 56 ? T.pink[0] : d < 54 ? T.pink[1] : licht ? T.pink[3] : T.pink[2]);
      } else if (d >= 34 && d < 35.5) {
        s.set(x, y, licht ? T.pink[2] : T.pink[1]);
      }
    }
  }
  // Nabe
  s.part((p) => {
    p.shadeEllipse(RCX - 0.5, RCY - 0.5, 4.5, 4.5, T.yellow);
    p.rect(RCX - 1, RCY - 1, 2, 2, T.yellow[1]);
  }, T.yellow);
  return s;
}

/** Korb 22×18, Pivot (10, 0) = Aufhängung (gx, gy). */
function korb(ramp, mitBuegel = true) {
  const s = new Sprite(22, mitBuegel ? 18 : 12);
  const oy = mitBuegel ? 6 : 0;
  if (mitBuegel) s.rect(10, 0, 1, 6, T.steel[2]).rect(11, 0, 1, 6, T.steel[1]);
  s.part((p) => {
    p.rrect(1, oy + 1, 20, 10, ramp[2], 2);
    p.rect(2, oy + 1, 18, 2, ramp[3]);
    p.rect(2, oy + 1, 3, 1, ramp[4]);
    p.rect(2, oy + 9, 18, 1, ramp[1]);
    p.rect(19, oy + 3, 1, 7, ramp[1]);
    p.rect(2, oy + 3, 18, 1, ramp[1]);                         // Kante unter dem Rand
    for (let x = 5; x < 18; x += 4) p.set(x, oy + 6, ramp[3]);  // Zierpunkte
  }, ramp);
  return s;
}

function riesenradLicht() {
  const s = hd(68, 86);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    lichtBirne(s, 2 * (34 + Math.round(Math.cos(a) * 28)), 2 * (32 + Math.round(Math.sin(a) * 28)));
  }
  s.rect(68, 64, 2, 2, T.yellow[4]);
  return s;
}

function riesenrad() {
  const s = riesenradGestell();
  s.blit(riesenradRad(0));
  for (let g = 0; g < 6; g++) {
    const a = ((g * 8) / 48) * Math.PI * 2;
    const gx = 34 + Math.round(Math.cos(a) * 28), gy = 32 + Math.round(Math.sin(a) * 28);
    s.blit(korb(GONDEL[g]), 2 * gx - 10, 2 * gy);
  }
  return s;
}

// ---------------------------------------------------------------- Autoscooter 76×52
function scooterBahn(flatPhase) {
  const s = hd(76, 52);
  // Masten
  for (const x of [2, 146]) {
    s.part((p) => { p.rect(x + 1, 20, 2, 72, T.steel[1]); p.rect(x + 1, 20, 1, 72, T.steel[2]); }, T.steel);
  }
  // Boden (Bahn) mit Gummikante
  s.part((p) => {
    p.rect(1, 93, 150, 10, T.lavender[2]);
    p.rect(1, 93, 150, 3, T.lavender[3]);
    p.rect(2, 93, 99, 1, T.lavender[4]);
    p.rect(1, 96, 150, 1, T.lavender[1]);
    p.rect(1, 102, 150, 1, T.lavender[1]);
    p.rect(150, 96, 1, 7, T.lavender[1]);
  }, T.lavender);
  for (let i = 0; i < 6; i++) {
    s.part((p) => {
      p.rrect(9 + i * 24, 98, 10, 4, T.yellow[2], 1);
      p.rect(10 + i * 24, 98, 8, 1, T.yellow[3]);
      p.rect(10 + i * 24, 101, 8, 1, T.yellow[1]);
    }, T.yellow);
  }
  // Rennbahn unter der Überdachung.
  s.rect(7, 86, 138, 7, T.lavender[3]);
  for (let i = 0; i < 17; i++) s.rect(8 + i * 8, 88, 4, 1, T.cream[4]);
  // Dach mit Zielflaggen und Blitz
  for (const x of [24, 104]) {
    s.box(x, 6, 24, 10, T.blue);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
      s.rect(x + 2 + i * 2, 8 + j * 2, 2, 2, (i + j) % 2 ? T.cream[4] : T.blue[0]);
    }
  }
  s.box(47, 3, 58, 18, T.blue, { r: 4 });
  s.box(52, 6, 48, 10, T.red, { r: 3 });
  for (const x of [56, 61, 89, 94]) birne(s, x, 9);
  s.box(0, 14, 152, 8, T.blue, { light: 2 });
  s.rect(1, 20, 150, 1, T.blue[1]);
  for (let i = 0; i < 4; i++) birne(s, 22 + i * 36, 16);
  s.part(p => {
    p.poly([[77, 1], [85, 1], [78, 9], [85, 9], [68, 23], [73, 13], [66, 13]], T.yellow[2]);
    p.line(77, 2, 68, 12, T.yellow[4]);
    p.line(81, 10, 71, 19, T.yellow[3]);
  }, T.yellow);
  // Wimpel
  for (let i = 0; i < 6; i++) {
    const flat = flatPhase == null ? 0 : (i + flatPhase) % 2;
    wimpel(s, 14 + i * 22, 22, 10, 8, WIMPEL[i], flat);
  }
  return s;
}

/** Wagen 28×72 (14×36 logisch ab y+10): Stromstange, Lehne, runde Wanne, Lichtaugen, Gummiring. */
function wagen(i) {
  const s = new Sprite(28, 72);
  const ramp = WAGEN[i];
  const by = i === 2 ? 52 : 58;
  s.rect(14, 0, 1, by + 1, T.steel[3]).rect(15, 0, 1, by + 1, T.steel[2]);
  s.part((p) => { p.rrect(2, by - 7, 7, 9, ramp[1], 2); p.rect(3, by - 6, 2, 1, ramp[2]); }, ramp);   // Lehne
  s.part((p) => {
    p.rrect(1, by + 1, 26, 9, ramp[2], 3);
    p.rect(3, by + 1, 22, 2, ramp[3]);
    p.rect(4, by + 1, 4, 1, ramp[4]);
    p.rect(2, by + 7, 24, 2, ramp[1]);
    p.rect(9, by + 4, 9, 2, ramp[0]);                         // Sitzöffnung
    p.rect(9, by + 4, 9, 1, ramp[1]);
  }, ramp);
  for (const ex of [20, 24]) {                                   // freundliche Lichtaugen
    s.rect(ex - 1, by + 5, 2, 2, T.lamp[2]).set(ex - 1, by + 5, T.lamp[4]);
  }
  s.part((p) => {                                                // Gummiring
    p.rrect(1, by + 10, 26, 3, GUMMI[2], 1);
    p.rect(2, by + 10, 24, 1, GUMMI[3]);
  }, GUMMI);
  return i === 1 ? s.flipX() : i === 2 ? dunkler(s) : s;
}

function wagenFront(i) {             // Pose-Overlay 28×14, Pivot (14, 6) = F
  const s = new Sprite(28, 14);
  const ramp = WAGEN[i];
  s.part((p) => {
    p.rrect(1, 1, 26, 9, ramp[2], 3);
    p.rect(3, 1, 22, 2, ramp[3]);
    p.rect(4, 1, 4, 1, ramp[4]);
    p.rect(2, 7, 24, 2, ramp[1]);
  }, ramp);
  for (const ex of [20, 24]) s.rect(ex - 1, 5, 2, 2, T.lamp[2]).set(ex - 1, 5, T.lamp[4]);
  s.part((p) => { p.rrect(1, 10, 26, 3, GUMMI[2], 1); p.rect(2, 10, 24, 1, GUMMI[3]); }, GUMMI);
  return i === 1 ? s.flipX() : s;
}

function scooterLicht() {
  const s = hd(76, 52);
  for (let i = 0; i < 4; i++) lichtBirne(s, 22 + i * 36, 16);
  for (const x of [56, 61, 89, 94]) lichtBirne(s, x, 9);
  return s;
}

const wagenX = (i) => (i === 0 ? 4 : i === 1 ? 58 : 22);
function autoscooter() {
  const s = scooterBahn(null);
  for (const i of [2, 0, 1]) s.blit(wagen(i), 2 * wagenX(i), 20);
  return s;
}

// ---------------------------------------------------------------- Zuckerwatte 30×34
function wolke(p, x, y, w, h, tones) {
  const b = tones[2];
  oval(p, x, y + Math.round(h * 0.3), Math.round(w * 0.6), Math.round(h * 0.7), b);
  oval(p, x + Math.round(w * 0.4), y + Math.round(h * 0.3), w - Math.round(w * 0.4), Math.round(h * 0.7), b);
  oval(p, x + Math.round(w * 0.18), y, Math.round(w * 0.62), Math.round(h * 0.7), b);
  p.shadeShape(b, [tones[0], tones[1], tones[2], tones[3], tones[3]], { depth: 1, highlight: 1 });
}

function zuckerwatte(v, an, flusen) {
  const s = hd(30, 34);
  const W = WATTE[v];
  // Schild oben: Wolke am Stiel
  s.rect(28, 6, 2, 3, T.cream[2]);
  s.part((p) => wolke(p, 23, 0, 13, 7, WATTE[0]), WATTE[0][0]);
  // Pfosten
  for (const x of [2, 54]) s.part((p) => { p.rect(x + 1, 18, 2, 26, T.wood[1]); p.set(x + 1, 18, T.wood[2]); }, T.wood);
  // Markise
  s.part((p) => {
    p.rect(1, 9, 58, 8, T.pink[2]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 16, 9, 8, 8, WEISS[2]);
    p.rect(1, 9, 58, 1, T.pink[3]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 16, 9, 8, 1, T.cream[4]);
    p.rect(1, 16, 58, 1, T.pink[1]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 16, 16, 8, 1, T.cream[2]);
  }, T.pink);
  for (let i = 0; i < 5; i++) {
    const c = i % 2 ? T.pink[1] : T.pink[2];              // PINK_D / PINK im Wechsel
    s.part((p) => {
      p.rect(2 + i * 12, 18, 8, 1, c);
      p.rect(3 + i * 12, 19, 6, 1, c);
      p.rect(5 + i * 12, 20, 2, 1, c);
    }, T.pink);
  }
  // Maschine (Kessel) mit Wolke
  const g = an ? 4 : 0;
  s.part((p) => wolke(p, 12 - g, 25 - g, 12 + 2 * g, 10 + g, W), W[0]);
  s.part((p) => {
    p.rrect(9, 35, 18, 8, T.steel[3], 2);
    p.rect(10, 35, 16, 1, T.cream[3]);
    p.rect(10, 36, 16, 1, T.steel[2]);
    p.rect(10, 41, 16, 1, T.steel[2]);
    p.set(11, 38, T.cream[4]);
  }, T.steel);
  if (an) {
    const k = flusen ? 1 : 0;
    s.rect(10 + k * 14, 32, 2, 2, T.cream[4]);
    s.set(8 + k * 18, 29, W[3]);
  }
  // Ständer mit drei Watte-Stäben
  s.part((p) => { p.rect(35, 40, 18, 3, T.wood[2]); p.rect(35, 40, 18, 1, T.wood[3]); }, T.wood);
  for (let i = 0; i < 3; i++) {
    const sx = 36 + i * 6;
    s.rect(sx + 2, 34, 2, 6, T.cream[2]).set(sx + 2, 34, T.cream[3]);
    s.part((p) => {
      oval(p, sx, 28, 6, 6, WATTE[i][2]);
      p.shadeShape(WATTE[i][2], [WATTE[i][0], WATTE[i][1], WATTE[i][2], WATTE[i][3], WATTE[i][3]], { depth: 1, highlight: 1 });
    }, WATTE[i][0]);
  }
  // Theke
  s.part((p) => {
    p.rect(1, 45, 58, 22, WEISS[2]);
    for (let i = 0; i < 4; i++) p.rect(6 + i * 14, 47, 6, 19, T.pink[2]);
    for (let i = 0; i < 4; i++) p.rect(6 + i * 14, 47, 1, 19, T.pink[3]);
    p.rect(1, 65, 58, 1, T.cream[1]);
    p.rect(58, 45, 1, 21, T.cream[1]);
  }, T.cream);
  s.part((p) => { p.rect(0, 42, 60, 3, T.wood[2]); p.rect(0, 42, 60, 1, T.wood[3]); p.set(1, 42, T.wood[4]); }, T.wood);
  return s;
}

// ---------------------------------------------------------------- Ballonwagen 26×46
const BAL_POS = [5, 4, 12, 1, 19, 4, 2, 11, 9, 9, 16, 11];

/** Ballon: Körper 10×12 ab (x, y), Knoten darunter. */
function ballonKoerper(p, x, y, ramp) {
  shOval(p, x, y, 10, 12, ramp, { bands: 1.15 });
  p.rect(x + 4, y + 12, 2, 1, ramp[1]);
  p.set(x + 2, y + 2, ramp[4]).set(x + 3, y + 2, ramp[4]).set(x + 2, y + 3, ramp[4]);
}

function ballonwagen(dxs, hoch) {
  const s = hd(26, 46);
  // Querholz und Stange
  s.part((p) => {
    p.rect(7, 36, 36, 2, T.wood[1]); p.rect(7, 36, 36, 1, T.wood[2]);
    p.rect(24, 38, 2, 26, T.wood[1]); p.set(24, 38, T.wood[2]);
  }, T.wood);
  // Schnüre, dann Ballons (hinten -> vorn)
  const pos = [];
  for (let i = 0; i < 6; i++) {
    const bx = BAL_POS[i * 2] + dxs[i], by = BAL_POS[i * 2 + 1] - (hoch === i ? 3 : 0);
    pos.push([bx, by]);
    const sx = 2 * bx + 4, top = 2 * by + 12;
    for (let y = top; y < 36; y++) s.set(sx, y, T.steel[2]);
  }
  for (let i = 0; i < 6; i++) {
    const [bx, by] = pos[i];
    s.part((p) => ballonKoerper(p, 2 * bx, 2 * by - 1, BALLON[i % 5]), BALLON[i % 5]);
  }
  // Wagen
  s.part((p) => {
    p.rect(5, 65, 42, 18, T.blue[2]);
    p.rect(5, 65, 42, 2, T.blue[3]);
    p.set(6, 65, T.blue[4]);
    p.rect(5, 70, 42, 4, WEISS[2]);
    p.rect(5, 70, 42, 1, T.cream[4]);
    p.rect(5, 81, 42, 1, T.blue[1]);
    p.rect(46, 67, 1, 15, T.blue[1]);
  }, T.blue);
  s.part((p) => { p.rect(44, 60, 7, 2, T.wood[1]); p.rect(44, 60, 7, 1, T.wood[2]); }, T.wood);   // Griff
  for (const wx of [8, 34]) {
    s.part((p) => {
      shOval(p, wx, 82, 10, 10, T.charcoal);
      oval(p, wx + 3, 85, 4, 4, T.steel[2]);
      p.set(wx + 4, 86, T.steel[3]);
    }, T.charcoal);
  }
  return s;
}
const wippDx = (ph) => Array.from({ length: 6 }, (_, i) => Math.round(Math.sin(ph + i) * 0.8));

// ---------------------------------------------------------------- Entenangeln 56×22
function ente() {                                       // 18×12, Ente bei (1,1), unten links-Pivot (1, 11)
  const s = new Sprite(18, 12);
  const Y = T.yellow;
  s.part((p) => {
    oval(p, 1, 5, 11, 6, Y[2]);                       // Rumpf
    p.rect(1, 5, 2, 2, Y[2]);                         // Schwänzchen
    oval(p, 7, 1, 6, 6, Y[2]);                        // Kopf
    p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
    p.rect(4, 7, 4, 1, Y[1]);                         // Flügel
    p.set(4, 6, Y[3]);
    p.eye(10, 2, { w: 1, h: 2 });
    p.set(10, 2, 'eyeHi'); p.set(10, 3, 'eye');
  }, Y);
  s.part((p) => { p.rect(13, 3, 3, 2, T.orange[2]); p.set(13, 3, T.orange[3]); }, T.orange);
  return s;
}

function entenBecken(offen) {
  const s = hd(56, 22);
  // Angeln (hinter dem Becken)
  s.rect(100, 0, 1, 26, T.wood[2]).rect(101, 0, 1, 26, T.wood[1]);
  s.rect(106, 4, 1, 22, T.wood[2]).rect(107, 4, 1, 22, T.wood[1]);
  s.rect(98, 2, 2, 2, T.steel[3]).set(98, 2, T.cream[4]);
  s.rect(99, 4, 1, 8, T.steel[3]);
  s.part((p) => {
    p.rect(1, 23, 110, 20, T.wood[2]);
    p.rect(1, 23, 110, 2, T.wood[3]);
    p.rect(2, 23, 40, 1, T.wood[4]);
    p.rect(1, 42, 110, 1, T.wood[1]);
    p.rect(110, 25, 1, 17, T.wood[1]);
    p.rect(4, 26, 104, 12, T.water[2]);
    p.rect(4, 26, 104, 1, T.wood[1]);                         // Innenkante
    p.rect(4, 27, 104, 2, T.water[3]);
    p.rect(8, 29, 36, 1, T.water[4]);
    p.rect(60, 32, 20, 1, T.water[3]);
    p.rect(4, 37, 104, 1, T.water[1]);
    if (offen) { p.rect(36, 30, 12, 1, T.water[4]); p.rect(62, 32, 8, 1, T.water[4]); p.rect(38, 31, 8, 1, T.water[3]); }
  }, T.wood);
  for (let i = 0; i < 6; i++) {                            // Bretter vorn, blau/weiß
    const ramp = i % 2 ? T.blue : WEISS;
    s.part((p) => {
      p.rect(7 + i * 18, 38, 8, 3, ramp[2]);
      p.rect(7 + i * 18, 38, 8, 1, ramp[3]);
      p.rect(7 + i * 18, 40, 8, 1, ramp[1]);
    }, i % 2 ? T.blue : T.cream);
  }
  return s;
}

function entenangeln(offen) {
  const s = entenBecken(offen);
  const e = ente();
  for (let i = 0; i < 5; i++) {
    const ex = 3 + i * 10, bob = i % 2;
    s.blit(e, 2 * ex - 1, 2 * (13 - bob) - 11);
  }
  return s;
}

// ---------------------------------------------------------------- Dosenwerfen 32×34
const STEHT = [7, 16, 13, 16, 19, 16, 10, 11, 16, 11, 13, 6];
const LIEGT = [3, 18, 10, 19, 19, 18, 24, 19, 8, 28, 22, 29];

function dose(s, x, y, ramp, liegt) {
  s.part((p) => {
    if (!liegt) {
      p.rect(x + 1, y + 1, 8, 8, ramp[2]);
      p.rect(x + 1, y + 1, 2, 8, ramp[3]);
      p.rect(x + 7, y + 1, 2, 8, ramp[1]);
      p.rect(x + 1, y + 1, 8, 1, T.steel[3]);                 // Deckel
      p.rect(x + 1, y + 3, 8, 2, T.steel[3]);                 // Band
      p.rect(x + 1, y + 4, 8, 1, T.steel[2]);
      p.set(x + 2, y + 3, T.cream[4]);
    } else {
      p.rect(x + 1, y + 1, 10, 6, ramp[2]);
      p.rect(x + 1, y + 1, 10, 2, ramp[3]);
      p.rect(x + 1, y + 5, 10, 2, ramp[1]);
      p.rect(x + 2, y + 1, 2, 6, T.steel[3]);                 // Band
      p.rect(x + 3, y + 1, 1, 6, T.steel[2]);
    }
  }, ramp);
}

function dosenwerfen(um) {
  const s = hd(32, 34);
  s.rect(4, 10, 56, 36, T.teal[4]);                          // Rückwand (hell, ohne Umriss)
  s.rect(4, 10, 56, 2, T.teal[3]);
  for (let x = 12; x < 60; x += 12) s.rect(x, 12, 1, 30, T.teal[3]);
  for (const x of [0, 60]) s.part((p) => { p.rect(x + 1, 10, 2, 57, T.wood[1]); p.rect(x + 1, 10, 1, 57, T.wood[2]); }, T.wood);
  s.part((p) => { p.rect(8, 42, 48, 3, T.wood[1]); p.rect(8, 42, 48, 1, T.wood[2]); }, T.wood);
  const L = um ? LIEGT : STEHT;
  for (let i = 0; i < 6; i++) dose(s, 2 * L[i * 2], 2 * L[i * 2 + 1], DOSE[i], um);
  // Dach
  s.part((p) => {
    p.rect(1, 1, 62, 8, T.teal[2]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 18, 1, 8, 8, WEISS[2]);
    p.rect(1, 1, 62, 1, T.teal[3]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 18, 1, 8, 1, T.cream[4]);
    p.rect(1, 8, 62, 1, T.teal[1]);
    for (let i = 0; i < 3; i++) p.rect(8 + i * 18, 8, 8, 1, T.cream[2]);
  }, T.teal);
  // Theke
  s.part((p) => {
    p.rect(1, 49, 62, 18, T.red[2]);
    p.rect(1, 49, 62, 1, T.red[3]);
    p.rect(1, 56, 62, 2, WEISS[2]);
    p.rect(1, 66, 62, 1, T.red[1]);
    p.rect(62, 49, 1, 18, T.red[1]);
  }, T.red);
  s.part((p) => { p.rect(0, 46, 64, 3, T.wood[2]); p.rect(0, 46, 64, 1, T.wood[3]); p.set(1, 46, T.wood[4]); }, T.wood);
  // Korb mit Stoffbällen
  for (const [bx, r] of [[45, T.pink], [49, T.blue], [53, T.yellow]]) {
    s.part((p) => { shOval(p, bx, 38, 5, 5, r); }, r);
  }
  s.part((p) => {
    p.rect(45, 42, 12, 4, T.birch[2]);
    p.rect(45, 42, 12, 1, T.birch[3]);
    for (let x = 46; x < 57; x += 3) p.set(x, 44, T.birch[1]);
  }, T.birch);
  return s;
}

// ---------------------------------------------------------------- Lampions 40×46
const SAG = [1, 2, 3, 2, 1];

function laterne(p, cx, top, ramp, an) {
  // cx = Mitte (HD), top = Oberkante der Kappe
  p.rect(cx - 2, top, 6, 2, T.walnut[2]);
  const body = an ? [ramp[0], ramp[3], ramp[4], T.lamp[3], T.lamp[4]] : ramp;
  oval(p, cx - 4, top + 2, 10, 10, body[2]);
  p.shadeShape(body[2], body, { depth: 1, highlight: 1 });
  for (const dy of [4, 7, 10]) for (let x = cx - 3; x <= cx + 4; x++) if (p.get(x, top + dy) === body[2]) p.set(x, top + dy, body[1]);
  if (an) { p.rect(cx - 1, top + 5, 4, 4, T.lamp[3]); p.rect(cx, top + 6, 2, 2, T.lamp[4]); }
  else { p.rect(cx - 2, top + 4, 1, 5, ramp[4]); }
  p.rect(cx - 2, top + 12, 6, 2, T.walnut[2]);
  p.set(cx, top + 14, ramp[1]).set(cx + 1, top + 14, ramp[1]).set(cx, top + 15, ramp[1]);
}

function lampions(an, ph) {
  const s = hd(40, 46);
  for (const x of [2, 74]) s.part((p) => { p.rect(x, 8, 4, 84, T.wood[1]); p.rect(x, 8, 1, 84, T.wood[2]); }, T.wood);
  for (const x of [2, 76]) s.part((p) => { shOval(p, x - (x > 40 ? 2 : 0), 3, 5, 5, T.yellow); }, T.yellow);
  // Schnur (Durchhang)
  for (let x = 6; x < 74; x++) {
    const u = (x - 40) / 34;
    s.set(x, Math.round(10 + 5 * (1 - u * u)), T.inkSoft);
  }
  for (let i = 0; i < 5; i++) {
    const sway = ph == null ? 0 : Math.round(Math.sin(ph + i) * 0.6);
    const lx = 6 + i * 7 + sway, ly = 6 + SAG[i];
    s.part((p) => laterne(p, 2 * lx, 2 * ly, LAMPION[i], an), LAMPION[i]);
  }
  return s;
}

function lampionsLicht() {
  const s = hd(40, 46);
  for (let k = 0; k < 5; k++) {
    const r = LAMPION[k];
    const x = 2 * (4 + k * 7), y = 2 * (7 + SAG[k]);
    oval(s, x, y, 10, 10, r[4]);
    oval(s, x + 2, y + 2, 6, 6, T.lamp[3]);
    s.rect(x + 4, y + 4, 2, 2, T.lamp[4]);
  }
  return s;
}

// ---------------------------------------------------------------- Torbogen 40×48
function torbogen(flat) {
  const s = hd(40, 48);
  // Säulen mit schrägen Zuckerstangen-Streifen
  for (const x0 of [0, 68]) {
    s.part((p) => {
      p.rect(x0 + 1, 17, 10, 78, T.red[2]);
      for (let y = 17; y < 95; y++) {
        for (let x = x0 + 1; x < x0 + 11; x++) if (((y - (x - x0) + 200) % 22) < 7) p.set(x, y, WEISS[2]);
      }
      p.rect(x0 + 1, 17, 1, 78, T.red[3]);
      p.rect(x0 + 10, 17, 1, 78, T.red[1]);
      for (let y = 17; y < 95; y++) {
        if (p.get(x0 + 1, y) === WEISS[2]) p.set(x0 + 1, y, T.cream[4]);
        if (p.get(x0 + 10, y) === WEISS[2]) p.set(x0 + 10, y, T.cream[2]);
      }
    }, T.red);
  }
  // Balken
  s.part((p) => {
    p.rect(1, 13, 78, 8, T.yellow[2]);
    p.rect(1, 13, 78, 2, T.yellow[4]);
    p.rect(1, 15, 78, 1, T.yellow[3]);
    p.rect(1, 20, 78, 1, T.yellow[1]);
  }, T.yellow);
  for (let i = 0; i < 5; i++) birne(s, 8 + i * 16, 17);
  // Bildschild mit Karussell (ohne Schrift)
  s.part((p) => {
    p.rect(29, 1, 22, 16, WEISS[2]);
    p.rect(29, 1, 22, 1, T.cream[4]);
    p.rect(29, 16, 22, 1, T.cream[1]);
  }, T.wood);
  s.part((p) => {
    p.poly([[40, 3], [47, 8], [33, 8]], T.red[2]);
    p.rect(33, 7, 15, 2, T.red[2]);
    p.set(37, 7, WEISS[2]).set(38, 7, WEISS[2]).set(42, 7, WEISS[2]).set(43, 7, WEISS[2]);
  }, T.red);
  s.rect(39, 10, 2, 3, T.yellow[1]);
  s.part((p) => { p.rect(33, 13, 15, 2, T.blue[2]); p.rect(33, 13, 15, 1, T.blue[3]); }, T.blue);
  // Wimpel
  for (let i = 0; i < 5; i++) wimpel(s, 14 + i * 12, 22, 8, 6, WIMPEL[i], flat);
  return s;
}

function torLicht() {
  const s = hd(40, 48);
  for (let i = 0; i < 5; i++) lichtBirne(s, 8 + i * 16, 18);
  return s;
}

// ---------------------------------------------------------------- Wegweiser, Bank
function wegweiser() {
  const s = hd(12, 28);
  s.part((p) => { p.rect(10, 19, 4, 37, T.wood[1]); p.rect(10, 19, 1, 37, T.wood[2]); }, T.wood);
  s.part((p) => {
    p.rect(1, 1, 22, 18, WEISS[2]);
    p.rect(1, 1, 22, 1, T.cream[4]);
    p.rect(1, 18, 22, 1, T.cream[1]);
    p.rect(22, 1, 1, 18, T.cream[1]);
  }, T.wood);
  s.part((p) => { p.poly([[9, 3], [15, 7], [3, 7]], T.red[2]); p.rect(3, 6, 13, 2, T.red[2]); p.set(7, 6, WEISS[2]).set(11, 6, WEISS[2]); }, T.red);
  s.rect(8, 9, 2, 6, T.yellow[1]).set(8, 9, T.yellow[2]);
  s.part((p) => { p.rect(4, 15, 11, 1, T.blue[2]); }, T.blue);
  s.part((p) => { oval(p, 17, 4, 4, 5, T.blue[2]); p.set(17, 5, T.blue[4]); }, T.blue);
  s.rect(18, 10, 1, 5, T.steel[2]);
  return s;
}

function bank() {
  const s = hd(26, 10);
  for (const x of [4, 44]) s.part((p) => { p.rect(x, 12, 4, 8, T.wood[1]); p.rect(x, 12, 1, 8, T.wood[2]); }, T.wood);
  for (const x of [7, 44]) s.rect(x, 6, 2, 3, T.wood[1]);
  s.part((p) => {
    p.rect(3, 1, 46, 4, T.red[2]); p.rect(3, 1, 46, 1, T.red[3]); p.set(4, 1, T.red[4]); p.rect(3, 4, 46, 1, T.red[1]);
  }, T.red);
  s.part((p) => {
    p.rect(1, 9, 50, 4, T.red[2]); p.rect(1, 9, 50, 2, T.red[3]); p.set(2, 9, T.red[4]); p.rect(1, 12, 50, 1, T.red[1]);
  }, T.red);
  return s;
}

// ---------------------------------------------------------------- Preise (Dinge) 10×10..12
/** Windrad mit vier Dreiecksflügeln um (cx, cy); q = Farben je Viertel [oben links, oben rechts, unten links, unten rechts]. */
function windradFluegel(s, cx, cy, R, q) {
  const blaetter = [
    [[[cx, cy], [cx, cy - R], [cx + R, cy - R]], q[1]],      // nach oben, liegt oben rechts
    [[[cx, cy], [cx + R, cy], [cx + R, cy + R]], q[3]],      // nach rechts, unten rechts
    [[[cx, cy], [cx, cy + R], [cx - R, cy + R]], q[2]],      // nach unten, unten links
    [[[cx, cy], [cx - R, cy], [cx - R, cy - R]], q[0]],      // nach links, oben links
  ];
  for (const [pts, ramp] of blaetter) {
    s.part((p) => {
      p.poly(pts, ramp[2]);
      p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    }, ramp);
  }
}
function windrad(v) {
  const s = hd(10, 12);
  s.rect(8, 9, 1, 15, T.wood[2]).rect(9, 9, 1, 15, T.wood[1]);
  const q = v ? [T.green, T.red, T.yellow, T.blue] : [T.red, T.blue, T.green, T.yellow];
  windradFluegel(s, 9, 7, 7, q);
  s.rect(8, 6, 2, 2, T.cream[3]).set(8, 6, T.cream[4]);
  return s;
}
function sternForm(p, cx, cy, ro, ri, c) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? ri : ro;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  p.poly(pts, c);
}
function stern(funkel) {
  const s = hd(10, 10);
  s.part((p) => {
    sternForm(p, 10, 10.5, 9.5, 4.6, T.yellow[2]);
    p.shadeShape(T.yellow[2], T.yellow, { depth: 1, highlight: 1 });
    p.eye(7, 8, { w: 1, h: 2 }); p.eye(12, 8, { w: 1, h: 2 });
    p.set(9, 11, T.yellow[0]).set(10, 11, T.yellow[0]);
    p.set(6, 11, 'cheek').set(13, 11, 'cheek');
  }, T.yellow);
  if (funkel) s.sparkle(9, 2, T.cream[4], 1, T.yellow[4]);
  else s.set(9, 3, T.yellow[4]);
  return s;
}
function teddy() {
  const s = hd(10, 11);
  const B = T.walnut;
  s.part((p) => {
    oval(p, 2, 1, 5, 5, B[2]); oval(p, 13, 1, 5, 5, B[2]);          // Ohren
    oval(p, 4, 2, 12, 10, B[2]);                                      // Kopf
    oval(p, 4, 11, 12, 10, B[2]);                                     // Bauch
    p.rect(2, 13, 3, 5, B[2]); p.rect(15, 13, 3, 5, B[2]);            // Ärmchen
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.set(3, 2, B[4]).set(14, 2, B[4]);
    oval(p, 8, 7, 4, 3, B[4]);                                        // Schnauze
    p.set(9, 7, B[0]).set(10, 7, B[0]);
    p.eye(7, 5, { w: 1, h: 2 }); p.eye(12, 5, { w: 1, h: 2 });
    oval(p, 7, 13, 6, 5, B[3]);                                       // Bauchfleck
  }, B);
  return s;
}
function flummi(hop) {
  const s = hd(10, 10);
  if (hop) s.rect(5, 18, 10, 2, T.steel[3]);
  s.part((p) => {
    shOval(p, 3, 6 - 2 * hop, 14, 13, T.lilac);
    p.rect(4, 12 - 2 * hop, 12, 2, T.pink[2]);
    p.rect(4, 12 - 2 * hop, 12, 1, T.pink[3]);
  }, T.lilac);
  s.set(6, 8 - 2 * hop, T.yellow[4]).set(7, 8 - 2 * hop, T.yellow[4]).set(6, 9 - 2 * hop, T.yellow[4]);
  return s;
}

// ---------------------------------------------------------------- Hand-Dinge (Pivot = Handpunkt)
function itemWatte(v) {                       // Ursprung (x-3, y-11) logisch -> 14×24, Hand (6, 22)
  const s = new Sprite(14, 24);
  s.rect(6, 12, 1, 12, T.cream[3]).rect(7, 12, 1, 12, T.cream[2]);
  s.part((p) => wolke(p, 1, 1, 12, 12, WATTE[v]), WATTE[v][0]);
  return s;
}
function itemBallon(i) {                      // Ursprung (x-3, y-20) -> 14×42, Hand (6, 40)
  const s = new Sprite(14, 42);
  for (let y = 15; y < 41; y++) s.set(6 + (y > 22 && y < 30 ? 1 : 0), y, T.steel[2]);
  s.part((p) => ballonKoerper(p, 2, 2, BALLON[i]), BALLON[i]);
  return s;
}
function itemWindrad() {                      // Ursprung (x-3, y-11) -> 14×24, Hand (6, 22)
  const s = new Sprite(14, 24);
  s.rect(6, 8, 1, 16, T.wood[2]).rect(7, 8, 1, 16, T.wood[1]);
  windradFluegel(s, 7, 7, 6, [T.red, T.blue, T.yellow, T.green]);
  s.rect(6, 6, 2, 2, T.cream[3]).set(6, 6, T.cream[4]);
  return s;
}
function itemStern() {                        // Ursprung (x-4, y-10) -> 18×22, Hand (8, 20)
  const s = new Sprite(18, 22);
  s.part((p) => {
    sternForm(p, 9, 9.5, 8.5, 4, T.yellow[2]);
    p.shadeShape(T.yellow[2], T.yellow, { depth: 1, highlight: 1 });
    p.eye(7, 8, { w: 1, h: 2 }); p.eye(11, 8, { w: 1, h: 2 });
  }, T.yellow);
  return s;
}
function itemTeddy() {                        // Ursprung (x-3, y-11) -> 12×24, Hand (6, 22)
  const s = new Sprite(12, 24);
  const B = T.walnut;
  s.part((p) => {
    oval(p, 1, 2, 4, 4, B[2]); oval(p, 7, 2, 4, 4, B[2]);
    oval(p, 2, 3, 8, 7, B[2]);
    oval(p, 2, 9, 8, 8, B[2]);
    p.shadeShape(B[2], B, { depth: 1, highlight: 1 });
    p.eye(4, 5, { w: 1, h: 1 }); p.eye(7, 5, { w: 1, h: 1 });
    p.rect(5, 7, 2, 1, B[4]);
    oval(p, 4, 11, 4, 4, B[3]);
  }, B);
  return s;
}
function itemFlummi() {                       // Ursprung (x-3, y-7) -> 12×16, Hand (6, 14)
  const s = new Sprite(12, 16);
  s.part((p) => {
    shOval(p, 1, 2, 9, 9, T.lilac);
    p.rect(2, 8, 7, 1, T.pink[2]);
  }, T.lilac);
  s.set(3, 4, T.yellow[4]);
  return s;
}

// ---------------------------------------------------------------- Pose-Overlays
function angelRute(wipp) {                    // 16×22, Hand (0, 6); d = +1
  const s = new Sprite(16, 22);
  s.line(0, 5, 5, 4, T.wood[1]).line(6, 3, 11, 2, T.wood[1]).line(12, 1, 15, 0, T.wood[1]);
  s.line(0, 6, 5, 5, T.wood[2]).line(6, 4, 11, 3, T.wood[2]).line(12, 2, 14, 1, T.wood[2]);
  const ly = 2, len = 14 + 2 * wipp;
  for (let y = ly; y < ly + len; y++) s.set(14, y, T.steel[3]);
  s.rect(13, ly + len, 2, 2, T.steel[2]).set(13, ly + len, T.cream[4]);
  return s;
}
function angelRuteLinks(wipp) {               // d = -1: Rute nach links, Hand bei (16, 6) im 18×22-Bild
  const s = new Sprite(18, 22);
  s.line(17, 5, 12, 4, T.wood[1]).line(11, 3, 6, 2, T.wood[1]).line(5, 1, 2, 0, T.wood[1]);
  s.line(17, 6, 12, 5, T.wood[2]).line(11, 4, 6, 3, T.wood[2]).line(5, 2, 3, 1, T.wood[2]);
  const ly = 2, len = 14 + 2 * wipp;
  for (let y = ly; y < ly + len; y++) s.set(2, y, T.steel[3]);
  s.rect(2, ly + len, 2, 2, T.steel[2]).set(2, ly + len, T.cream[4]);
  return s;
}

// ---------------------------------------------------------------- Symbole, Partikel, Sticker
function iconBallon() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    shOval(p, 3, 1, 8, 8, T.red);
    p.set(6, 9, T.red[1]).set(7, 9, T.red[1]);
    p.set(5, 3, T.pink[4]).set(5, 4, T.pink[4]).set(6, 3, T.pink[4]);
  }, T.red);
  s.set(7, 10, T.inkSoft).set(6, 11, T.inkSoft).set(7, 12, T.inkSoft).set(8, 13, T.inkSoft);
  return s;
}
function iconOrt() {
  const s = new Sprite(14, 14);
  s.rect(6, 0, 2, 2, T.yellow[2]);
  s.part((p) => {
    p.poly([[7, 2], [13, 7], [1, 7]], T.red[2]);
    p.rect(1, 6, 12, 2, T.red[2]);
    for (const x of [3, 4, 7, 8, 11]) p.set(x, 6, WEISS[2]).set(x, 7, WEISS[2]);
  }, T.red);
  for (const x of [3, 7, 11]) s.rect(x, 9, 1, 3, T.wood[1]);
  s.part((p) => { p.rect(1, 12, 12, 1, T.blue[2]); }, T.blue);
  return s;
}
function pWatte(v) { const s = new Sprite(4, 4); s.rect(1, 0, 2, 4, WATTE[v][2]).rect(0, 1, 4, 2, WATTE[v][2]).set(1, 1, WATTE[v][3]).set(3, 2, WATTE[v][1]).set(2, 3, WATTE[v][1]); return s; }
function pBall(ramp) {
  const s = new Sprite(6, 6);
  shOval(s, 0, 0, 6, 6, ramp);
  s.set(1, 1, T.cream[4]);
  return s;
}
function pTropfen() { const s = new Sprite(2, 4); s.set(0, 0, T.water[4]).rect(0, 1, 2, 2, T.water[3]).set(1, 3, T.water[2]).set(0, 3, T.water[3]); return s; }
function pMuenze() {
  const s = new Sprite(6, 6);
  oval(s, 0, 0, 6, 6, T.gold[2]);
  s.set(1, 1, T.gold[4]).set(2, 1, T.gold[3]).set(1, 2, T.gold[3]);
  s.set(4, 4, T.gold[1]).set(3, 4, T.gold[1]).set(4, 3, T.gold[1]);
  s.rect(2, 2, 2, 2, T.gold[3]);
  return s;
}
function stickerEnte() {
  const s = new Sprite(26, 24);
  const Y = T.yellow;
  s.part((p) => {
    oval(p, 2, 11, 20, 10, Y[2]);
    p.rect(2, 11, 4, 3, Y[2]);
    oval(p, 12, 3, 10, 10, Y[2]);
    p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
    p.rect(8, 15, 7, 2, Y[1]); p.rect(8, 14, 6, 1, Y[3]);
    p.eye(17, 6, { w: 2, h: 2 });
    p.set(15, 10, 'cheek');
  }, Y);
  s.part((p) => { p.rect(22, 8, 3, 3, T.orange[2]); p.set(22, 8, T.orange[3]); }, T.orange);
  return s;
}
function stickerRad() {
  const s = new Sprite(26, 24);
  s.part((p) => {
    p.poly([[12, 12], [14, 12], [20, 22], [18, 22]], T.wood[1]);
    p.poly([[12, 12], [14, 12], [8, 22], [6, 22]], T.wood[1]);
  }, T.wood);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 26; x++) {
    const d = Math.hypot(x + 0.5 - 13, y + 0.5 - 11);
    if (d >= 8 && d < 10) s.set(x, y, d >= 9 ? T.pink[1] : T.pink[2]);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    s.line(13 + Math.cos(a) * 2, 11 + Math.sin(a) * 2, 13 + Math.cos(a) * 8, 11 + Math.sin(a) * 8, T.steel[2]);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.5;
    const r = [T.red, T.yellow, T.teal, T.lilac, T.orange, T.green][k];
    s.part((p) => p.rect(Math.round(12 + Math.cos(a) * 9), Math.round(11 + Math.sin(a) * 9), 3, 2, r[2]), r);
  }
  s.part((p) => p.rect(12, 10, 2, 2, T.yellow[2]), T.yellow);
  return s;
}
function fernBallon(ramp) {                       // blass, Kulisse: ohne Umriss, 6×16
  const s = new Sprite(6, 16);
  oval(s, 0, 0, 6, 9, ramp[4]);
  s.set(1, 2, T.cream[3]);
  s.set(2, 9, ramp[3]).set(3, 9, ramp[3]);
  for (let y = 10; y < 16; y++) s.set(3, y, T.steel[3]);
  return s;
}

// ---------------------------------------------------------------- Blatt
const J = (k) => 'jahrmarkt:' + k;
// plan/04 §2.3: Frame-Namen tragen den Typ samt Präfix („jahrmarkt:karussell“, Doppelpunkt erlaubt). Die
// Namensprüfung in tools/pixel/sheet.mjs kennt den Doppelpunkt noch nicht: hier mit Platzhalter prüfen lassen
// und danach den echten Namen eintragen (Reihenfolge, Tags und Pivots bleiben unverändert).
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const ph = (n) => (n == null ? n : n.replace(/:/g, '_dp_'));
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    const last = this.items[this.items.length - 1];
    if (opts.tag && this.items.some((i) => i.tag === opts.tag) && (!last || last.tag !== opts.tag)) {
      throw new Error(`Tag "${opts.tag}": Frames müssen direkt hintereinander kommen`);
    }
    super.add(ph(name), sprite, { ...opts, tag: ph(opts.tag) });
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = opts.tag || null;
    return this;
  }
}
const sheet = new Blatt('jahrmarkt');
const add = (name, spr, o) => sheet.add(name, spr, o);
const vorschau = {};
const merk = (gruppe, spr) => (vorschau[gruppe] = vorschau[gruppe] || []).push(spr);

// Karussell
add(J('karussell'), karussell(), { logical: [56, 72] }); merk('gross', karussell());
add(J('karussell.leer'), karussellLeer(), { logical: [56, 72] });
add(J('karussell.stange'), stange(), { pivot: { x: 0, y: 0 } });
for (let i = 0; i < 3; i++) {
  add(J(`karussell.figur.${i}`), KARU[i](), { pivot: { x: 16, y: 10 } }); merk('teile', KARU[i]());
  add(J(`karussell.figur.${i}.hinten`), dunkler(KARU[i]()).flipX(), { pivot: { x: 16, y: 10 } }); merk('teile', dunkler(KARU[i]()).flipX());
}
add(J('karussell.licht'), karussellLicht(), { logical: [56, 72] });
// Riesenrad
add(J('riesenrad'), riesenrad(), { logical: [68, 86] }); merk('gross', riesenrad());
add(J('riesenrad.gestell'), riesenradGestell(), { logical: [68, 86] });
for (let n = 0; n < 8; n++) add(J(`riesenrad.rad.${n}`), riesenradRad(n), { tag: J('riesenrad.rad'), duration: 333, logical: [68, 86] });
for (let g = 0; g < 6; g++) { add(J(`riesenrad.korb.${g}`), korb(GONDEL[g]), { pivot: { x: 10, y: 0 } }); merk('teile', korb(GONDEL[g])); }
add(J('riesenrad.licht'), riesenradLicht(), { logical: [68, 86] });
// Autoscooter
add(J('autoscooter'), autoscooter(), { logical: [76, 52] }); merk('gross', autoscooter());
add(J('autoscooter.bahn'), scooterBahn(null), { logical: [76, 52] });
for (let n = 0; n < 2; n++) add(J(`autoscooter.bahn.offen.${n}`), scooterBahn(n), { tag: J('autoscooter.bahn.offen'), duration: 250, logical: [76, 52] });
for (let i = 0; i < 3; i++) { add(J(`autoscooter.wagen.${i}`), wagen(i)); merk('teile', wagen(i)); }
add(J('autoscooter.licht'), scooterLicht(), { logical: [76, 52] });
// Zuckerwatte
for (let v = 0; v < 3; v++) {
  const base = v ? J(`zuckerwatte.v${v}`) : J('zuckerwatte');
  add(base, zuckerwatte(v, false, false), { logical: [30, 34] }); merk('buden', zuckerwatte(v, false, false));
  for (let n = 0; n < 2; n++) add(`${base}.an.${n}`, zuckerwatte(v, true, n === 1), { tag: `${base}.an`, duration: 167, logical: [30, 34] });
  if (v === 0) merk('buden', zuckerwatte(0, true, false));
}
// Ballonwagen
add(J('ballonwagen'), ballonwagen(wippDx(0), -1), { logical: [26, 46] }); merk('buden', ballonwagen(wippDx(0), -1));
for (let n = 0; n < 4; n++) add(J(`ballonwagen.wippen.${n}`), ballonwagen(wippDx((n * Math.PI) / 2), -1), { tag: J('ballonwagen.wippen'), duration: 1200, logical: [26, 46] });
for (let n = 0; n < 5; n++) add(J(`ballonwagen.offen.v${n}`), ballonwagen(wippDx(0), n), { logical: [26, 46] });
merk('buden', ballonwagen(wippDx(0), 2));
// Entenangeln
add(J('entenangeln'), entenangeln(false), { logical: [56, 22] }); merk('buden', entenangeln(false));
add(J('entenangeln.offen'), entenangeln(true), { logical: [56, 22] });
add(J('entenangeln.becken'), entenBecken(false), { logical: [56, 22] });
add(J('entenangeln.becken.offen'), entenBecken(true), { logical: [56, 22] });
add(J('entenangeln.ente'), ente(), { pivot: { x: 1, y: 11 } }); merk('klein', ente());
// Dosenwerfen
add(J('dosenwerfen'), dosenwerfen(false), { logical: [32, 34] }); merk('buden', dosenwerfen(false));
add(J('dosenwerfen.offen'), dosenwerfen(true), { logical: [32, 34] }); merk('buden', dosenwerfen(true));
// Lampions
add(J('lampions'), lampions(false, null), { logical: [40, 46] }); merk('buden', lampions(false, null)); merk('buden', lampions(true, null));
for (const st of ['aus', 'an']) {
  for (let n = 0; n < 4; n++) add(J(`lampions.${st}.${n}`), lampions(st === 'an', (n * Math.PI) / 2), { tag: J(`lampions.${st}`), duration: 2000, logical: [40, 46] });
}
add(J('lampions.licht'), lampionsLicht(), { logical: [40, 46] });
// Torbogen
add(J('torbogen'), torbogen(0), { logical: [40, 48] }); merk('buden', torbogen(0));
for (let n = 0; n < 2; n++) add(J(`torbogen.offen.${n}`), torbogen(n), { tag: J('torbogen.offen'), duration: 250, logical: [40, 48] });
add(J('torbogen.licht'), torLicht(), { logical: [40, 48] });
// Wegweiser, Bank
add(J('wegweiser'), wegweiser(), { logical: [12, 28] }); merk('klein', wegweiser());
add(J('bank'), bank(), { logical: [26, 10] }); merk('klein', bank());
// Preise
add(J('windrad_ding'), windrad(0), { logical: [10, 12] }); merk('klein', windrad(0));
for (let n = 0; n < 2; n++) add(J(`windrad_ding.offen.${n}`), windrad(n), { tag: J('windrad_ding.offen'), duration: 167, logical: [10, 12] });
add(J('stern_ding'), stern(false), { logical: [10, 10] }); merk('klein', stern(false));
for (let n = 0; n < 2; n++) add(J(`stern_ding.offen.${n}`), stern(n === 1), { tag: J('stern_ding.offen'), duration: 250, logical: [10, 10] });
add(J('teddy_ding'), teddy(), { logical: [10, 11] }); merk('klein', teddy());
add(J('flummi_ding'), flummi(0), { logical: [10, 10] }); merk('klein', flummi(0));
[0, 2, 3, 3, 3, 2].forEach((h, n) => add(J(`flummi_ding.offen.${n}`), flummi(h), { tag: J('flummi_ding.offen'), duration: 65, logical: [10, 10] }));
merk('klein', flummi(3));
// Pose-Overlays
add(`pose.${J('gondel')}.over.v0`, korb(GONDEL[0], false), { pivot: { x: 10, y: 12 } });
add(`pose.${J('gondel')}.over.v1`, korb(GONDEL[3], false), { pivot: { x: 10, y: 12 } });
add(`pose.${J('scooter')}.over.v0`, wagenFront(0), { pivot: { x: 14, y: 6 } }); merk('teile', wagenFront(0));
add(`pose.${J('scooter')}.over.v1`, wagenFront(1), { pivot: { x: 14, y: 6 } }); merk('teile', wagenFront(1));
for (let n = 0; n < 2; n++) add(`pose.${J('angeln')}.over.${n}`, angelRute(n), { tag: `pose.${J('angeln')}.over`, duration: 500, pivot: { x: 0, y: 6 } });
for (let n = 0; n < 2; n++) add(`pose.${J('angeln')}.over.links.${n}`, angelRuteLinks(n), { tag: `pose.${J('angeln')}.over.links`, duration: 500, pivot: { x: 16, y: 6 } });
merk('klein', angelRute(0));
// Hand-Dinge
['rosa', 'blau', 'gelb'].forEach((n, v) => { add(`item.${J('watte_' + n)}`, itemWatte(v), { pivot: { x: 6, y: 22 } }); merk('klein', itemWatte(v)); });
['rot', 'gelb', 'blau', 'gruen', 'lila'].forEach((n, i) => { add(`item.${J('ballon_' + n)}`, itemBallon(i), { pivot: { x: 6, y: 40 } }); merk('klein', itemBallon(i)); });
add(`item.${J('windrad')}`, itemWindrad(), { pivot: { x: 6, y: 22 } }); merk('klein', itemWindrad());
add(`item.${J('kuschelstern')}`, itemStern(), { pivot: { x: 8, y: 20 } }); merk('klein', itemStern());
add(`item.${J('mini_teddy')}`, itemTeddy(), { pivot: { x: 6, y: 22 } }); merk('klein', itemTeddy());
add(`item.${J('flummi')}`, itemFlummi(), { pivot: { x: 6, y: 14 } }); merk('klein', itemFlummi());
// Symbole
add(`icon.${J('ballon')}`, iconBallon()); merk('klein', iconBallon());
add('ui.ort.jahrmarkt', iconOrt()); merk('klein', iconOrt());
// Partikel
add(`p.${J('watte')}`, pWatte(0), { pivot: { x: 0, y: 0 } });
add(`p.${J('watte')}.blau`, pWatte(1), { pivot: { x: 0, y: 0 } });
add(`p.${J('watte')}.gelb`, pWatte(2), { pivot: { x: 0, y: 0 } });
add(`p.${J('softball')}`, pBall(T.pink), { pivot: { x: 2, y: 2 } });
[['rot', T.red], ['blau', T.blue], ['gelb', T.yellow], ['gruen', T.green], ['orange', T.orange], ['lila', T.lilac]]
  .forEach(([n, r]) => add(`p.${J('softball')}.${n}`, pBall(r), { pivot: { x: 2, y: 2 } }));
add(`p.${J('tropfen')}`, pTropfen(), { pivot: { x: 0, y: 0 } });
add(`p.${J('muenze')}`, pMuenze(), { pivot: { x: 2, y: 2 } });
for (const sp of [pWatte(0), pWatte(1), pBall(T.pink), pBall(T.green), pTropfen(), pMuenze()]) merk('partikel', sp);
// Album-Sticker
add(`sticker.${J('ente')}`, stickerEnte(), { pivot: { x: 0, y: 0 } });
add(`sticker.${J('ente')}.grau`, grau(stickerEnte()), { pivot: { x: 0, y: 0 } });
add(`sticker.${J('riesenrad')}`, stickerRad(), { pivot: { x: 0, y: 0 } });
add(`sticker.${J('riesenrad')}.grau`, grau(stickerRad()), { pivot: { x: 0, y: 0 } });
for (const sp of [stickerEnte(), grau(stickerEnte()), stickerRad(), grau(stickerRad())]) merk('partikel', sp);
// Ferne Ballons (backdropDyn)
[T.red, T.yellow, T.lilac].forEach((r, i) => { add(J(`fernballon.${i}`), fernBallon(r), { pivot: { x: 2, y: 2 } }); merk('partikel', fernBallon(r)); });

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const opts = { gross: [3, 4], buden: [3, 8], teile: [5, 8], klein: [6, 10], partikel: [8, 10] };
  for (const [g, list] of Object.entries(vorschau)) {
    const [scale, cols] = opts[g];
    console.log('Vorschau:', contactSheet(join(dir, `jahrmarkt-${g}.png`), list, { scale, cols, night: true }));
  }
}
