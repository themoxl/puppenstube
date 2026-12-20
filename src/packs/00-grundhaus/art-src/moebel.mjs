// Objektblatt des Kernpacks 'grundhaus' (plan/04 §2.2, H2 Teil 1): alle Möbel aus 10-moebel.js in HD (2×),
// Posen-Bilder aus 20-posen.js und das Ortssymbol aus 30-haus.js. Den Hintergrund 'ort.zuhause' (Haus,
// Tapeten, Treppe, Türen, Rauch) zeichnet ort-zuhause.mjs, nicht diese Datei.
// Start: node src/packs/00-grundhaus/art-src/moebel.mjs [--vorschau]   -> art/moebel.png + art/moebel.json
//
// Frame-Name -> Herkunft (Typ w×h logisch; Zustände wie in der heutigen draw; "Pivot" = Anker-Slice, wo das
// Bild über das logische Rechteck hinausragt: Pivot-Pixel liegt auf (x, y+h) des Typs)
//   fridge.zu / fridge.offen          fridge 16×30, s.open > 0 (Tür links offen, Pivot x 14)
//   stove.aus / stove.an.0-2 (Tag)    stove 18×17, s.on, Dampf b = floor(S.time*6) % 3 (Topf oben, Pivot y 46)
//   table                             table 40×12 mit zwei Hockern und Obstschale (Pivot y 34)
//   sofa                              sofa 36×17 (wie beispiel.mjs)
//   tv.aus / tv.an.0-7 (Tag)          tv 22×24, s.on: Himmel wechselt je 0,5 s, Ball hüpft (8 × 250 ms)
//   toybox.zu / toybox.offen          toybox 16×11, s.open > 0 (Deckel auf, Spielzeug schaut raus, Pivot)
//   toybox.voll                       toybox 16×11 zu, aber etwas liegt in der Spielzeugkiste (S.kiste, plan/07 §1.4):
//                                     Deckel liegt 4 px höher obenauf, Klotz, Teddy und Ball schauen heraus (Pivot)
//   radio.aus / radio.an.0-3 (Tag)    radio 14×18, s.on: Wippen (bump) und Note (Pivot y 44)
//   bookshelf                         bookshelf 22×34
//   lamp.aus / lamp.an                lamp 9×28, s.on (Schein bleibt Code: glow)
//   plant                             plant 10×16
//   coatrack                          coatrack 12×30
//   bed_double                        bed_double 44×16 (Kopfteil ragt 6 nach oben, Pivot y 44)
//   bed_kid                           bed_kid 30×15 (Kopfteil ragt 4 nach oben, Pivot y 38)
//   wardrobe.zu / wardrobe.offen      wardrobe 22×36, s.open > 0 (Türen links/rechts je 5 hinaus, Pivot x 10)
//   easel.bild0-4                     easel 16×26, Bild k = floor(s.v * 5)
//   rockinghorse, rockinghorse.schaukeln.0-3 (Tag)   rockinghorse 20×16, wippt bei s.wiggle oder besetzt
//   minihouse.aus / minihouse.an.0-1 (Tag)           minihouse 14×14, s.on (Fenster hell, Funkeln blinkt)
//   tub.aus / tub.an.0-3 (Tag)        tub 34×14, s.on oder besetzt: Wasser + wandernder Schaum (Pivot y 40)
//   toilet                            toilet 11×16
//   sink.zu / sink.offen              sink 14×20, s.open > 0: Wasser läuft (Pivot y 44)
//   swing                             swing 30×42 in Ruhe (Gestell, Ketten, Sitz)
//   swing.gestell + swing.sitz        für overlay: Gestell ohne Ketten/Sitz; Sitz 12×2 (Pivot = Sitzmitte oben,
//                                     liegt auf (o._seatX, o._seatY)); Ketten zeichnet der Code (R2)
//   sandbox                           sandbox 32×8 mit Eimer und Schaufel (Pivot y 26)
//   tree, tree.wackeln.0-3 (Tag)      tree 40×76, Krone wiegt/wackelt (±1 HD-px, Pivot x 2)
//   bush                              bush 20×12
//   flowers, flowers.wackeln.0-1 (Tag) flowers 16×9, s.wiggle
//   mailbox.zu / mailbox.offen        mailbox 8×20, s.open > 0 (Klappe links, Fahne rechts, Pivot x 6)
//   window.offen / window.offen.nacht / window.zu   window 20×18 (Wand), Vorhang zu = s.on; nachts
//                                     Nachtglas mit Sternen (zu deckt das Glas ganz, daher ohne .nacht)
//                                     Pivot (4, 40): Stange, Vorhänge und Brett ragen 2 hinaus
//   picture.motiv0-2                  picture 14×11, Motiv k = o.id.length % 3 (Wiese, Apfel, Meer)
//   mirror                            mirror 10×12
//   ceilinglamp.aus / ceilinglamp.an  ceilinglamp 10×7, s.on
// Posen (20-posen.js), Namen nach plan/04 §6.2/§6.4, Pivot = Fußpunkt bzw. Bezugspunkt der heutigen overlay:
//   pose.lie.k8/k9/k10                Bettdecke der Pose lie (18 × (hh-2)); Kopf kommt aus den Kern-Ebenen.
//   pose.lie.k8/k9/k10.kurz           dasselbe mit 10 langer Decke (hinterer Platz im Doppelbett, use.lie.blanket)
//                                     Pivot = Fußpunkt (F.x, F.y). Farbe = Schlüsselrampe cloth1 (Magenta-Marker
//                                     #c040b8, §3.3), heller Teil der Rampe = heute blanket(shirt).
//   pose.bath.k8/k9/k10               Schultern über dem Wannenrand (8×3, Haut = Rampe skin, Vorlage #f6d0b1),
//                                     Pivot = Fußpunkt (F.x, F.y)
//   pose.eat.over, pose.sit_eat.over  Apfel in der Hand, Pivot auf (F.bx + F.bw, F.bodyTop)
//   pose.paint.over                   Pinsel, Pivot auf (F.bx + F.bw + 1, F.bodyTop + dy)
//   pose.wash.over                    Schaum + Zahnbürste, Pivot auf (F.x + 2, F.headTop + F.hh)
//   pose.read.over                    Buch, Pivot auf (F.x, F.bodyTop)
// Symbole:
//   ui.ort.zuhause                    Ortssymbol (ZUHAUSE.icon, 7×7 -> 14×14)
//   icon.kiste                        Reiter der Bildtafel 'kern:kiste' (Spielzeugkiste mit Ball, 14×14)
// Nicht in diesem Blatt: items, species, particles, faces, looks, charLayers (hat grundhaus nicht; die
// Partikel heart/note/star/... sind Kernpartikel), ort.zuhause und Türen (ort-zuhause.mjs).
import { Sprite, RAMPS, C, makeRamp } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

// ------------------------------------------------------------------ Rampen [Umriss, Schatten, Grund, Licht, Glanz]
const RP = RAMPS;
const WOOD = RP.wood;
const WD = [RP.wood[0], RP.walnut[1], RP.wood[1], RP.wood[2], RP.wood[3]];          // C.woodDark als Grund
const CREAM = RP.cream, PORC = RP.porcelain, STEEL = RP.steel, CHAR = RP.charcoal;
const FRIDGE = [RP.porcelain[0], C.tileDark, C.tile, '#ffffff', '#ffffff'];
const WALL = [RP.birch[0], RP.birch[2], C.wallOut, RP.birch[4], RP.cream[3]];
const SHADE_OFF = [RP.skinTan[0], RP.skinTan[1], RP.skinTan[3], RP.skinTan[4], RP.cream[3]];
const LAMP_ON = [RP.lamp[0], RP.lamp[1], RP.lamp[2], RP.lamp[3], RP.lamp[4]];
const BLANKET = [RP.blue[0], RP.blue[2], RP.blue[3], RP.blue[4], RP.cream[3]];
const KEY_CLOTH1 = makeRamp('#c040b8');   // Schlüsselrampe Kleidung (Vorlage, wird umgefärbt)
const KEY_SKIN = RP.skin;                 // Schlüssel Haut: Grundton #f6d0b1 = Hautton 2

// ------------------------------------------------------------------ Helfer
/** Leinwand für Typ w×h (logisch) mit Überstand ov {l,r,t,b} (logisch). ox/oy = Lage des Typ-Rechtecks. */
function canvas(w, h, ov = {}) {
  const l = ov.l || 0, r = ov.r || 0, t = ov.t || 0, b = ov.b || 0;
  const s = new Sprite(2 * (w + l + r), 2 * (h + t + b));
  s.ox = 2 * l; s.oy = 2 * t; s.lw = w; s.lh = h;
  s.pv = l || r || t || b ? { x: 2 * l, y: 2 * (t + h) } : null;
  return s;
}
/** Dünnes Holz/Metall (2 px, ohne Umriss): links Licht, rechts Schatten, unten Umrisston. */
function stick(s, x, y, h, ramp, w = 2) {
  s.rect(x, y, w, h, ramp[2]).rect(x, y, 1, h, ramp[3]).rect(x + w - 1, y, 1, h, ramp[1]);
  s.rect(x, y + h - 1, w, 1, ramp[0]);
  return s;
}
/** Waagerechte Leiste (h px, ohne Umriss): oben Licht, unten Schatten. */
function bar(s, x, y, w, h, ramp) {
  s.rect(x, y, w, h, ramp[2]).rect(x, y, w, 1, ramp[3]).rect(x, y + h - 1, w, 1, ramp[1]);
  return s;
}
/** Runder Tupfen 3×3 (Kreuzform) mit Licht oben. */
function dot3(s, x, y, ramp) {
  s.rect(x + 1, y, 1, 3, ramp[2]).rect(x, y + 1, 3, 1, ramp[2]).set(x + 1, y, ramp[3]).set(x + 1, y + 1, ramp[3]);
  return s;
}
/** Kleine Kugel (Obst, Ball) mit Umriss der eigenen Rampe. */
function ball(s, cx, cy, r, ramp, leaf = null) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, r, r, ramp);
    p.set(Math.round(cx - r / 2), Math.round(cy - r / 2), ramp[4]);
  }, ramp);
  if (leaf) s.rect(Math.round(cx), Math.round(cy - r - 2), 2, 2, leaf[2]).set(Math.round(cx) + 1, Math.round(cy - r - 2), leaf[3]);
  return s;
}
/** Spalten scheren (Wippen): rechte Seite hebt sich bei slope > 0; danach wieder auf den Boden stellen. */
function rock(src, slope, cx) {
  const out = new Sprite(src.w, src.h);
  const b0 = src.bounds();
  for (let x = 0; x < src.w; x++) {
    const dy = Math.round((x - cx) * -slope);
    for (let y = 0; y < src.h; y++) { const c = src.get(x, y); if (c) out.set(x, y + dy, c); }
  }
  const b1 = out.bounds();
  return out.shift(0, b0.y1 - b1.y1);
}

// ------------------------------------------------------------------ Küche, Essen
function fridge(open) {
  const s = canvas(16, 30, open ? { l: 7 } : {});
  const X = s.ox;
  // Füße
  for (const fx of [X + 4, X + 24]) s.rect(fx, 56, 4, 4, CHAR[2]).rect(fx, 56, 4, 1, CHAR[3]).rect(fx, 59, 4, 1, CHAR[0]);
  s.box(X, 0, 32, 57, FRIDGE, { r: 2 });
  // Fuge zwischen Gefrierfach und Kühlteil
  s.rect(X + 1, 21, 30, 1, C.tileDark).rect(X + 1, 22, 30, 1, FRIDGE[0]).rect(X + 1, 23, 30, 1, '#ffffff');
  if (!open) {
    stick(s, X + 24, 7, 11, STEEL);           // Griffe
    stick(s, X + 24, 28, 16, STEEL);
    dot3(s, X + 7, 9, RP.red);                // Magnete
    dot3(s, X + 11, 33, RP.yellow);
    dot3(s, X + 7, 40, RP.blue);
    s.rect(X + 4, 3, 1, 6, '#ffffff');        // Glanzstreifen
    return s;
  }
  stick(s, X + 24, 7, 11, STEEL);
  // Innenraum
  s.rect(X + 2, 24, 28, 31, CREAM[3]).rect(X + 2, 24, 28, 2, CREAM[1]).rect(X + 2, 26, 1, 29, CREAM[2]).rect(X + 29, 26, 1, 29, CREAM[2]);
  s.rect(X + 3, 25, 4, 1, RP.lamp[2]);                                  // Lämpchen
  bar(s, X + 3, 36, 26, 2, [STEEL[0], STEEL[2], STEEL[3], '#ffffff', '#ffffff']);   // Glasboden
  ball(s, X + 8.5, 31.5, 3, RP.red, RP.green);                          // Apfel
  s.box(X + 16, 27, 7, 9, RP.orange, { r: 1 });                         // Saft
  s.rect(X + 18, 25, 3, 2, RP.red[2]);
  s.part((p) => p.ellipse(X + 10, 43, 4, 3, RP.green[2]).shadeShape(RP.green[2], RP.green), RP.green);   // Salat
  s.part((p) => p.poly([[X + 17, 46], [X + 25, 46], [X + 25, 41]], RP.yellow[2]).set(X + 22, 45, RP.yellow[1]).set(X + 24, 43, RP.yellow[1]), RP.yellow); // Käse
  s.box(X + 4, 48, 24, 7, [RP.glass[0], RP.glass[1], RP.glass[2], RP.glass[3], '#ffffff']);   // Gemüsefach
  s.rect(X + 8, 50, 3, 2, RP.orange[2]).rect(X + 18, 50, 4, 2, RP.green[3]);
  // offene Tür (links)
  const DOOR = [RP.porcelain[0], C.tileDark, RP.glass[3], '#ffffff', '#ffffff'];
  s.box(0, 22, 15, 35, DOOR, { r: 1 });
  bar(s, 2, 34, 11, 2, [STEEL[0], STEEL[2], STEEL[3], '#ffffff', '#ffffff']);
  bar(s, 2, 47, 11, 2, [STEEL[0], STEEL[2], STEEL[3], '#ffffff', '#ffffff']);
  s.box(4, 26, 5, 8, CREAM, { r: 1 }); s.rect(5, 25, 3, 1, RP.blue[2]);          // Milch
  s.box(7, 40, 5, 7, RP.yellow, { r: 1 }); s.rect(8, 39, 3, 1, RP.red[2]);       // Saftflasche
  return s;
}

function stove(on, f = 0) {
  const s = canvas(18, 17, { t: 6 });
  const Y = s.oy;
  s.box(0, Y + 6, 36, 28, CREAM, { r: 1 });
  bar(s, 1, Y + 7, 34, 3, [STEEL[0], STEEL[1], STEEL[2], STEEL[3], '#ffffff']);   // Kochfeldkante
  for (const kx of [9, 23]) s.part((p) => p.rect(kx, Y + 11, 4, 3, RP.red[2]).set(kx, Y + 11, RP.red[3]).set(kx + 1, Y + 11, RP.red[4]), RP.red);
  // Backofen
  s.box(5, Y + 16, 26, 14, [CHAR[0], CHAR[1], CHAR[1], CHAR[2], CHAR[3]], { r: 1 });
  if (on) {
    s.rect(7, Y + 18, 22, 10, RP.orange[2]).rect(7, Y + 18, 22, 2, RP.orange[3]).rect(7, Y + 26, 22, 2, RP.orange[1]);
    s.rect(10, Y + 24, 16, 2, RP.fire[3]).rect(13, Y + 22, 10, 2, RP.fire[4]);
  } else {
    s.rect(7, Y + 18, 22, 10, CHAR[3]).rect(7, Y + 18, 22, 1, CHAR[4]).set(9, Y + 20, CHAR[4]).set(10, Y + 19, CHAR[4]);
  }
  stick(s, 8, Y + 14, 1, STEEL, 20);         // Ofengriff
  // Topf
  s.box(8, Y - 5, 20, 13, RP.blue, { r: 2 });
  s.rect(10, Y - 1, 16, 1, RP.blue[1]);
  for (const hx of [5, 28]) s.rect(hx, Y - 3, 3, 2, STEEL[1]);
  bar(s, 6, Y - 7, 24, 3, [RP.blue[0], RP.blue[1], RP.blue[3], RP.blue[4], '#ffffff']);  // Deckelrand
  s.rect(16, Y - 9, 4, 2, RP.blue[0]).rect(17, Y - 9, 2, 1, RP.blue[3]);              // Deckelknopf
  if (on) {
    const b = f % 3;
    for (const [px, py] of [[12 + 2 * b, Y - 12], [21 - 2 * b, Y - 12 + (b === 1 ? 0 : 2) - 2]]) {
      s.rect(px, py, 2, 2, CREAM[3]).set(px + 1, py - 1, '#ffffff');
    }
  }
  return s;
}

function table() {
  const s = canvas(40, 12, { t: 5 });
  const Y = s.oy;
  for (const sx of [8, 72]) {                // Hocker
    s.box(sx - 7, Y + 9, 15, 5, WD, { r: 1 });
    stick(s, sx - 4, Y + 14, 10, WD); stick(s, sx + 3, Y + 14, 10, WD);
  }
  stick(s, 20, Y + 6, 18, WD, 3); stick(s, 57, Y + 6, 18, WD, 3);   // Tischbeine
  s.rect(18, Y + 6, 44, 2, WD[1]);                                    // Zarge
  s.box(14, Y - 1, 52, 7, WOOD, { r: 1 });                            // Platte
  s.rect(16, Y, 48, 1, WOOD[4]);
  // Obstschale
  ball(s, 36, Y - 6, 2.5, RP.red, RP.green);
  ball(s, 44, Y - 6, 2.5, RP.green);
  s.part((p) => p.ellipse(40.5, Y - 8, 3, 2, RP.yellow[2]).shadeShape(RP.yellow[2], RP.yellow), RP.yellow);
  s.part((p) => {
    p.rect(31, Y - 5, 19, 3, PORC[3]).rect(33, Y - 2, 15, 1, PORC[2]);
    p.rect(31, Y - 5, 19, 1, '#ffffff').rect(46, Y - 4, 4, 2, PORC[1]).rect(36, Y - 2, 12, 1, PORC[1]);
  }, PORC);
  return s;
}

// Sofa: dieselbe Zeichnung wie das Muster beispiel.mjs (Stilvorlage), ohne Schlagschatten (nur Palettenfarben)
function sofa() {
  const s = canvas(36, 17);
  const SOFA = RP.coral, LEG = RP.walnut;
  for (const lx of [7, 61]) s.part((p) => p.rect(lx, 29, 4, 5, LEG[2]).rect(lx, 29, 1, 5, LEG[3]).rect(lx + 3, 29, 1, 5, LEG[1]).rect(lx + 1, 33, 2, 1, LEG[1]), LEG);
  s.part((p) => {
    for (const [x0, w] of [[3, 33], [36, 33]]) {
      p.rrect(x0, 2, w, 20, SOFA[2], 3);
      p.shadeShape(SOFA[2], SOFA, { depth: 2, highlight: 1 });
      p.rect(x0 + 3, 3, w - 9, 1, SOFA[4]);
      p.dither(x0 + 2, 17, w - 4, 3, SOFA[1], { only: SOFA[2] });
      for (const bx of [x0 + 9, x0 + w - 10]) p.set(bx, 10, SOFA[1]).set(bx, 11, SOFA[3]);
    }
  }, SOFA);
  s.part((p) => p.rect(8, 23, 56, 7, SOFA[1]).rect(8, 23, 56, 1, SOFA[2]).rect(8, 29, 56, 1, SOFA[0]), SOFA);
  for (const x0 of [11, 36]) {
    s.part((p) => {
      p.rrect(x0, 16, 25, 8, SOFA[3], 2);
      p.rect(x0 + 1, 16, 23, 2, SOFA[4]).rect(x0 + 1, 18, 23, 1, SOFA[3]).rect(x0 + 1, 19, 23, 4, SOFA[2]);
      p.rect(x0 + 1, 22, 23, 1, SOFA[1]).rect(x0 + 23, 18, 1, 4, SOFA[1]).rect(x0 + 3, 20, 19, 1, SOFA[3]);
    }, SOFA);
  }
  for (const [x, y, ramp, motif] of [[14, 7, RP.yellow, 'plain'], [46, 7, RP.teal, 'dots']]) {
    s.part((p) => {
      p.rrect(x, y, 12, 11, ramp[2], 2);
      p.shadeShape(ramp[2], ramp, { depth: 2, highlight: 1 });
      p.rect(x + 3, y + 2, 3, 1, ramp[4]).set(x + 2, y + 3, ramp[4]);
      if (motif === 'dots') p.pattern(x + 3, y + 4, 7, 5, ramp[3], { kind: 'dots', step: 3, only: ramp[2] });
      p.rect(x + 5, y + 5, 2, 1, ramp[1]).rect(x + 5, y + 6, 2, 1, ramp[3]);
    }, ramp);
  }
  for (const [ax, flip] of [[0, false], [58, true]]) {
    s.part((p) => {
      p.rect(ax + 1, 16, 12, 13, SOFA[2]);
      p.ellipse(ax + 6.5, 15, 6, 4, SOFA[2]);
      p.shadeShape(SOFA[2], SOFA, { depth: 2, highlight: 1 });
      p.rect(ax + 4, 12, 5, 1, SOFA[4]).rect(ax + 3, 13, 2, 1, SOFA[4]);
      p.rect(ax + 3, 18, 8, 1, SOFA[1]).rect(ax + 2, 27, 10, 1, SOFA[1]);
      if (flip) p.rect(ax + 1, 17, 1, 11, SOFA[3]);
    }, SOFA);
  }
  return s;
}

// ------------------------------------------------------------------ Wohnen, Spielen
const TV_SKY = [RP.sky[1], RP.gold[3], RP.green[3], RP.pink[3]];
function tv(on, f = 0) {
  const s = canvas(22, 24);
  s.box(2, 27, 40, 21, WOOD, { r: 1 });                           // Schränkchen
  s.rect(6, 34, 32, 1, WOOD[0]).rect(6, 35, 32, 1, WOOD[3]);
  s.rect(20, 39, 4, 2, RP.gold[2]).set(20, 39, RP.gold[3]);
  stick(s, 6, 44, 4, WD); stick(s, 36, 44, 4, WD);
  s.box(0, 0, 44, 28, [CHAR[0], CHAR[1], CHAR[2], CHAR[3], CHAR[4]], { r: 2 });   // Gehäuse
  if (on) {
    const sky = TV_SKY[Math.floor(f / 2) % 4];
    s.rect(4, 4, 36, 18, sky);
    s.rect(28, 7, 6, 2, '#ffffff').rect(26, 9, 10, 2, '#ffffff');   // Wölkchen
    s.rect(4, 19, 36, 3, RP.green[2]).rect(4, 19, 36, 1, RP.green[3]);
    const t = f * 0.25;
    const bx = 3 + Math.abs(((t * 14) % 28) - 14), by = 9 - Math.abs(Math.sin(t * 5)) * 5;
    const cx = Math.round(bx * 2) + 3, cy = Math.min(Math.round(by * 2) + 3, 16);
    s.rect(cx - 2, cy - 3, 4, 6, RP.red[2]).rect(cx - 3, cy - 2, 6, 4, RP.red[2]);
    s.rect(cx - 2, cy - 2, 2, 1, RP.red[4]).rect(cx + 1, cy + 1, 2, 2, RP.red[1]);
    s.set(5, 5, '#ffffff');
  } else {
    s.rect(4, 4, 36, 18, CHAR[1]);
    s.rect(7, 6, 4, 1, CHAR[3]).rect(7, 7, 1, 3, CHAR[3]).rect(9, 8, 1, 1, CHAR[3]);   // Spiegelung
  }
  s.rect(36, 24, 2, 2, on ? RP.green[3] : RP.red[2]);                        // Lämpchen
  return s;
}

function toybox(open) {
  const s = canvas(16, 11, open ? { t: 6, l: 1 } : {});
  const X = s.ox, Y = s.oy;
  if (open) {
    ball(s, X + 8, Y + 2, 3, RP.red);                                        // Ball
    s.box(X + 14, Y - 3, 8, 8, RP.yellow, { r: 1 });                          // Klotz
    s.set(X + 17, Y, RP.yellow[1]).set(X + 18, Y + 1, RP.yellow[1]);
    s.part((p) => p.rect(X + 24, Y - 1, 3, 6, RP.green[2]).rect(X + 23, Y - 3, 5, 3, RP.green[2]).shadeShape(RP.green[2], RP.green), RP.green);  // Figürchen
  }
  s.box(X, Y + 4, 32, 18, RP.blue, { r: 1 });
  s.rect(X + 4, Y + 9, 24, 2, RP.blue[3]).rect(X + 4, Y + 11, 24, 1, RP.blue[1]);
  // Stern und Herz
  s.part((p) => p.ascii(['..y..', '.yyy.', 'yyyyy', '.y.y.'], { y: RP.yellow[2] }, X + 8, Y + 14).set(X + 10, Y + 14, RP.yellow[4]), RP.yellow);
  s.part((p) => p.ascii(['rr.rr', 'rrrrr', '.rrr.', '..r..'], { r: RP.red[2] }, X + 18, Y + 14).set(X + 18, Y + 14, RP.red[4]), RP.red);
  if (open) s.box(0, 0, 5, Y + 6, [RP.blue[0], RP.blue[1], RP.blue[1], RP.blue[2], RP.blue[3]], { r: 1 });   // Deckel hochgeklappt
  else s.box(X, Y, 32, 6, [RP.blue[0], RP.blue[1], RP.blue[1], RP.blue[2], RP.blue[3]], { r: 1 });
  return s;
}

// Etwas liegt in der Kiste (plan/07): so voll, dass der Deckel obenauf liegt (gerade, 8 px angehoben); im Spalt schauen
// Klotz, Teddy und Ball heraus, das Figürchen und ein Teddy-Ohr ragen über den Deckel
function toyboxFull() {
  const s = canvas(16, 11, { t: 8 });
  const X = s.ox, Y = s.oy;
  const LID = [RP.blue[0], RP.blue[1], RP.blue[1], RP.blue[2], RP.blue[3]];
  // Häufchen (hinter dem Deckel)
  s.part((p) => p.rect(X + 24, Y - 10, 3, 8, RP.green[2]).rect(X + 23, Y - 12, 5, 3, RP.green[2]).shadeShape(RP.green[2], RP.green), RP.green);
  s.box(X + 3, Y - 2, 8, 7, RP.yellow, { r: 1 });
  s.set(X + 6, Y + 0, RP.yellow[1]).set(X + 7, Y + 1, RP.yellow[1]);
  s.part((p) => {
    p.ellipse(X + 16, Y + 1, 5, 4, RP.walnut[2]);
    p.circle(X + 11, Y - 7, 2, RP.walnut[2]).rect(X + 10, Y - 6, 3, 6, RP.walnut[2]);
    p.shadeShape(RP.walnut[2], RP.walnut);
    p.set(X + 14, Y + 0, RP.walnut[0]).set(X + 18, Y + 0, RP.walnut[0]).rect(X + 15, Y + 2, 3, 1, RP.walnut[0]);
  }, RP.walnut);
  ball(s, X + 25, Y + 1, 3, RP.red);
  // Kiste wie toybox.zu
  s.box(X, Y + 4, 32, 18, RP.blue, { r: 1 });
  s.rect(X + 4, Y + 9, 24, 2, RP.blue[3]).rect(X + 4, Y + 11, 24, 1, RP.blue[1]);
  s.part((p) => p.ascii(['..y..', '.yyy.', 'yyyyy', '.y.y.'], { y: RP.yellow[2] }, X + 8, Y + 14).set(X + 10, Y + 14, RP.yellow[4]), RP.yellow);
  s.part((p) => p.ascii(['rr.rr', 'rrrrr', '.rrr.', '..r..'], { r: RP.red[2] }, X + 18, Y + 14).set(X + 18, Y + 14, RP.red[4]), RP.red);
  // Deckel obenauf (wie zu, 8 px höher)
  s.box(X, Y - 8, 32, 6, LID, { r: 1 });
  return s;
}

function iconKiste() {
  const s = new Sprite(14, 14);
  ball(s, 7, 4, 2.5, RP.red);
  s.box(1, 6, 12, 7, RP.blue, { r: 1 });
  s.rect(3, 9, 8, 1, RP.blue[3]);
  s.set(5, 11, RP.yellow[2]).set(8, 11, RP.yellow[2]);
  return s;
}

function radio(on, f = 0) {
  const s = canvas(14, 18, { t: 4 });
  const Y = s.oy;
  const bump = on ? f % 2 : 0, note = on && f >= 2;
  stick(s, 4, Y + 20, 16, WD); stick(s, 22, Y + 20, 16, WD);              // Tischchen
  s.box(0, Y + 15, 28, 6, WD, { r: 1 });
  const by = Y - 2 * bump;
  stick(s, 18, by - 7, 9, STEEL); s.rect(17, by - 8, 3, 2, STEEL[3]);     // Antenne
  s.box(2, by + 1, 24, 15, RP.orange, { r: 2 });
  s.part((p) => {                                                          // Lautsprecher
    p.ellipse(9.5, by + 8.5, 3.5, 3.5, RP.walnut[2]);
    p.set(8, by + 7, RP.walnut[1]).set(10, by + 7, RP.walnut[1]).set(9, by + 9, RP.walnut[1]).set(11, by + 9, RP.walnut[1]).set(8, by + 10, RP.walnut[1]);
  }, RP.walnut);
  s.rect(15, by + 5, 7, 3, CREAM[2]).rect(15, by + 5, 7, 1, CREAM[3]).rect(18, by + 5, 1, 3, RP.red[2]);   // Skala
  s.rect(16, by + 10, 3, 3, RP.walnut[1]).set(16, by + 10, RP.walnut[3]);                                    // Knopf
  s.rect(20, by + 10, 3, 3, RP.walnut[1]).set(20, by + 10, RP.walnut[3]);
  if (note) s.ascii(['.ll', '.l.', 'll.', 'll.'], { l: RP.lilac[1] }, 23, Y - 6);
  return s;
}

const BOOKS = [RP.red, RP.blue, RP.green, RP.yellow, RP.lilac, RP.teal, RP.orange];
function bookshelf() {
  const s = canvas(22, 34);
  s.box(0, 0, 44, 68, WOOD, { r: 1 });
  s.rect(4, 3, 36, 62, WOOD[1]).rect(4, 3, 36, 1, WOOD[0]);                 // Rückwand
  for (let i = 0; i < 3; i++) {
    const sy = 4 + i * 20;
    for (let b = 0; b < 5; b++) {
      const off = (b + i) % 2, col = BOOKS[(b * 3 + i * 2) % BOOKS.length];
      const bx = 6 + b * 6, by = sy + 2 + 2 * off, bh = 14 - 2 * off;
      s.rect(bx, by, 5, bh, col[2]).rect(bx, by, 1, bh, col[3]).rect(bx + 4, by, 1, bh, col[1]).rect(bx, by, 5, 1, col[0]);
      s.rect(bx + 1, by + 3, 3, 1, col[4]).rect(bx + 1, by + bh - 4, 3, 1, col[1]);
    }
    if (i !== 1) s.rect(36, sy + 12, 3, 4, RP.lilac[2]).set(36, sy + 12, RP.lilac[3]);   // Figürchen
    bar(s, 3, sy + 16, 38, 4, [WOOD[0], WOOD[1], WOOD[2], WOOD[3], WOOD[4]]);
    s.rect(3, sy + 16, 38, 1, WOOD[4]);
  }
  return s;
}

function lamp(on) {
  const s = canvas(9, 28);
  stick(s, 8, 15, 37, STEEL);
  s.part((p) => p.rrect(4, 52, 10, 3, STEEL[2], 1).rect(5, 52, 8, 1, STEEL[3]), STEEL);
  const R = on ? LAMP_ON : SHADE_OFF;
  s.part((p) => {
    p.poly([[4, 1], [14, 1], [17, 14], [1, 14]], R[2]);
    p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    p.rect(6, 3, 1, 9, R[3]).rect(5, 13, 8, 1, R[1]);
  }, on ? RP.lamp : SHADE_OFF);
  if (on) s.rect(6, 15, 6, 1, RP.lamp[3]).rect(7, 16, 4, 1, RP.lamp[4]);
  return s;
}

function plant() {
  const s = canvas(10, 16);
  stick(s, 9, 6, 13, [RP.leaf[0], RP.leaf[1], RP.leaf[2], RP.leaf[3], RP.leaf[4]]);
  const leaf = (pts, ramp, vein) => s.part((p) => {
    p.poly(pts, ramp[2]);
    p.shadeShape(ramp[2], ramp, { depth: 1 });
    p.line(vein[0], vein[1], vein[2], vein[3], ramp[1]);
  }, ramp);
  leaf([[0, 9], [5, 6], [10, 8], [6, 12]], RP.grass, [2, 9, 8, 9]);
  leaf([[10, 6], [15, 2], [20, 3], [15, 8]], RP.grass, [12, 6, 18, 4]);
  leaf([[9, 14], [14, 10], [20, 12], [14, 16]], RP.leaf, [11, 14, 18, 12]);
  leaf([[5, 4], [8, 0], [11, 3], [9, 7]], RP.green, [7, 4, 10, 2]);
  s.part((p) => {
    p.poly([[4, 21], [16, 21], [14, 31], [6, 31]], RP.brick[2]);
    p.shadeShape(RP.brick[2], RP.brick, { depth: 1 });
    p.rect(3, 18, 14, 4, RP.brick[3]).rect(3, 18, 14, 1, RP.brick[4]).rect(3, 21, 14, 1, RP.brick[1]);
  }, RP.brick);
  return s;
}

function coatrack() {
  const s = canvas(12, 30);
  stick(s, 11, 4, 54, WD);
  s.box(4, 55, 16, 5, WD, { r: 1 });
  bar(s, 2, 4, 20, 2, WD);
  s.part((p) => {                                       // Jacke
    p.rrect(1, 6, 9, 21, RP.red[2], 1);
    p.shadeShape(RP.red[2], RP.red, { depth: 1 });
    p.rect(2, 25, 7, 2, RP.red[1]).rect(5, 8, 1, 16, RP.red[1]);
    p.set(7, 12, RP.gold[2]).set(7, 17, RP.gold[2]);
  }, RP.red);
  s.part((p) => {                                       // Schal/Mantel
    p.rrect(14, 9, 8, 13, RP.yellow[2], 1);
    p.shadeShape(RP.yellow[2], RP.yellow, { depth: 1 });
    p.rect(15, 13, 6, 1, RP.yellow[1]).rect(15, 17, 6, 1, RP.yellow[1]);
  }, RP.yellow);
  s.part((p) => {                                       // Mütze mit Bommel
    p.ellipse(18.5, 6, 4.5, 3, RP.blue[2]);
    p.shadeShape(RP.blue[2], RP.blue, { depth: 1 });
    p.rect(14, 7, 10, 2, RP.blue[1]).rect(14, 7, 10, 1, RP.blue[3]);
    p.rect(17, 1, 3, 2, CREAM[3]).set(17, 1, '#ffffff');
  }, RP.blue);
  return s;
}

// ------------------------------------------------------------------ Schlafen
function bedDouble() {
  const s = canvas(44, 16, { t: 6 });
  const Y = s.oy;
  stick(s, 12, Y + 22, 10, WD, 4); stick(s, 74, Y + 22, 10, WD, 4);
  s.box(10, Y + 16, 72, 9, WD, { r: 1 });                                   // Rahmen
  s.box(10, Y + 11, 72, 7, CREAM, { r: 1 });                                // Matratze
  s.part((p) => p.rrect(46, Y + 5, 14, 8, CREAM[3], 2).rect(47, Y + 5, 10, 1, '#ffffff'), CREAM);   // Kissen hinten
  s.part((p) => {                                                           // Decke
    p.rrect(26, Y + 9, 56, 11, BLANKET[2], 2);
    p.shadeShape(BLANKET[2], BLANKET, { depth: 1 });
    p.rect(27, Y + 10, 54, 2, BLANKET[4]).rect(27, Y + 12, 54, 1, BLANKET[1]);
    for (let i = 30; i < 80; i += 10) p.rect(i, Y + 14, 3, 3, BLANKET[3]).set(i, Y + 14, BLANKET[4]);
    p.rect(27, Y + 18, 54, 1, BLANKET[1]);
  }, BLANKET);
  s.part((p) => {                                                           // Kissen vorn
    p.rrect(14, Y + 5, 15, 9, CREAM[3], 2);
    p.rect(15, Y + 5, 12, 1, '#ffffff').rect(15, Y + 12, 13, 1, CREAM[1]).rect(20, Y + 8, 3, 1, CREAM[1]);
  }, CREAM);
  s.box(0, 0, 12, Y + 32, WOOD, { r: 3 });                                  // Kopfteil
  s.rect(3, 4, 6, 1, WOOD[1]).rect(3, 4 + 12, 6, 1, WOOD[1]).rect(3, 5, 6, 1, WOOD[3]).rect(3, 17, 6, 1, WOOD[3]);
  s.box(80, Y + 4, 8, 28, WOOD, { r: 2 });                                  // Fußteil
  return s;
}

function bedKid() {
  const s = canvas(30, 15, { t: 4 });
  const Y = s.oy;
  const PK = RP.pink, PKD = [RP.pink[0], RP.pink[0], RP.pink[1], RP.pink[2], RP.pink[3]];
  stick(s, 10, Y + 20, 10, PKD, 4); stick(s, 46, Y + 20, 10, PKD, 4);
  s.box(8, Y + 16, 44, 7, PKD, { r: 1 });
  s.box(8, Y + 11, 44, 7, CREAM, { r: 1 });
  s.part((p) => {                                                           // Decke gelb mit Tupfen
    p.rrect(22, Y + 9, 30, 10, RP.gold[3], 2);
    p.shadeShape(RP.gold[3], [RP.gold[0], RP.gold[1], RP.gold[2], RP.gold[3], RP.gold[4]], { depth: 1 });
    p.rect(23, Y + 10, 28, 1, RP.gold[4]);
    for (let i = 26; i < 50; i += 8) p.rect(i, Y + 13, 2, 2, RP.orange[2]);
  }, RP.gold);
  s.part((p) => p.rrect(12, Y + 5, 13, 9, CREAM[3], 2).rect(13, Y + 5, 10, 1, '#ffffff').rect(13, Y + 12, 11, 1, CREAM[1]), CREAM);
  // Teddy
  s.part((p) => {
    p.circle(42.5, Y + 5, 4, RP.walnut[3]);
    p.circle(39, Y + 1, 1.6, RP.walnut[3]); p.circle(46, Y + 1, 1.6, RP.walnut[3]);
    p.shadeShape(RP.walnut[3], RP.walnut, { depth: 1 });
    p.rect(41, Y + 6, 3, 2, RP.birch[3]).set(42, Y + 6, RP.walnut[0]);
    p.set(40, Y + 4, C.ink).set(44, Y + 4, C.ink);
  }, RP.walnut);
  s.box(0, 0, 10, Y + 30, PK, { r: 3 });                                    // Kopfteil
  s.part((p) => p.ascii(['w.w', 'www', '.w.'], { w: '#ffffff' }, 3, 6), null);   // Herzchen
  s.box(52, Y + 2, 8, 28, PK, { r: 2 });
  return s;
}

const CLOTHES = [RP.red, RP.green, RP.yellow, RP.lilac, RP.pink];   // PS.OUTFITS[0..4].shirt
function wardrobe(open) {
  const s = canvas(22, 36, open ? { l: 5, r: 5 } : {});
  const X = s.ox;
  stick(s, X + 4, 68, 4, WD, 3); stick(s, X + 37, 68, 4, WD, 3);
  s.box(X, 0, 44, 69, WOOD, { r: 1 });
  s.rect(X + 1, 2, 42, 1, WOOD[3]).rect(X + 1, 3, 42, 1, WOOD[1]);           // Kranz
  s.rect(X + 3, 64, 38, 2, WOOD[1]).rect(X + 3, 63, 38, 1, WOOD[0]);         // Sockel
  if (!open) {
    s.rect(X + 21, 5, 2, 58, WOOD[0]).rect(X + 23, 5, 1, 58, WOOD[3]);
    for (const px of [X + 4, X + 25]) {                                       // Türfüllungen
      s.rect(px, 8, 15, 52, WOOD[1]).rect(px + 1, 9, 14, 51, WOOD[3]).rect(px + 1, 9, 13, 50, WOOD[2]);
    }
    s.rect(X + 17, 34, 2, 3, RP.gold[2]).set(X + 17, 34, RP.gold[4]);
    s.rect(X + 26, 34, 2, 3, RP.gold[2]).set(X + 26, 34, RP.gold[4]);
    return s;
  }
  s.rect(X + 2, 4, 40, 59, RP.walnut[1]).rect(X + 2, 4, 40, 2, RP.walnut[0]);   // Inneres
  bar(s, X + 4, 9, 36, 2, STEEL);                                                // Stange
  CLOTHES.forEach((ramp, i) => {
    const cx = X + 6 + Math.round(i * 6.8);
    s.part((p) => {
      p.rect(cx, 12, 6, 22, ramp[2]).rect(cx - 1, 12, 8, 5, ramp[2]);
      p.rect(cx, 12, 1, 22, ramp[3]).rect(cx + 5, 14, 1, 20, ramp[1]).rect(cx + 2, 12, 2, 1, ramp[1]);
    }, ramp);
    s.rect(cx + 2, 10, 2, 2, STEEL[1]);
  });
  s.rect(X + 6, 50, 32, 10, RP.walnut[0]);
  s.box(X + 8, 54, 9, 6, RP.red, { r: 1 }); s.box(X + 22, 54, 9, 6, RP.blue, { r: 1 });   // Schuhe
  // offene Türen links und rechts
  for (const dx of [0, X + 42]) {
    s.box(dx, 2, 12, 63, [WOOD[0], WOOD[2], WOOD[3], WOOD[4], WOOD[4]], { r: 1 });
    s.rect(dx + 3, 8, 6, 50, WOOD[2]).rect(dx + 3, 8, 6, 1, WOOD[1]);
  }
  return s;
}

// ------------------------------------------------------------------ Kinderzimmer
const PAINT = [RP.red, RP.blue, RP.green, RP.lilac, RP.orange];
function easel(k) {
  const s = canvas(16, 26);
  stick(s, 15, 0, 52, WD);                         // Mittelstange
  s.part((p) => { p.thickLine(6, 20, 3, 50, 0.6, WD[2]); p.line(5, 20, 2, 50, WD[3]); }, null);
  s.part((p) => { p.thickLine(25, 20, 28, 50, 0.6, WD[2]); p.line(26, 20, 29, 50, WD[1]); }, null);
  s.box(0, 4, 32, 27, CREAM, { r: 1 });            // Leinwand
  s.rect(2, 6, 28, 23, '#ffffff').rect(2, 28, 28, 1, CREAM[1]);
  // Bild
  s.part((p) => p.circle(9.5, 11.5, 3.2, RP.yellow[2]).set(8, 10, RP.yellow[4]), null);
  s.part((p) => p.ellipse(16, 27, 15, 6, RP.green[2]).rect(2, 23, 28, 5, RP.green[2]).shadeShape(RP.green[2], RP.green, { depth: 1 }).rect(2, 28, 28, 4, null), null);
  const c = PAINT[k], c2 = PAINT[(k + 2) % 5];
  const bx = 13 + 2 * (k % 3);
  s.part((p) => {                                  // Häuschen bzw. Fleck in Farbe k
    p.rect(bx, 15, 10, 7, c[2]).poly([[bx - 1, 15], [bx + 5, 10], [bx + 11, 15]], c[1]);
    p.rect(bx + 4, 18, 2, 4, c[0]).rect(bx + 1, 16, 2, 2, c[3]);
  }, null);
  s.rect(18, 9, 2, 2, c2[2]).set(18, 9, c2[3]);
  s.rect(2, 4, 1, 1, CREAM[0]);
  bar(s, 3, 30, 26, 3, WD);                        // Ablage
  s.rect(6, 29, 4, 1, RP.blue[2]).rect(20, 29, 3, 1, RP.red[2]);
  return s;
}

function horseBase() {
  // Pferd in Ruhe auf größerer Leinwand (Überstand: links 1, rechts 1, oben 5)
  const s = canvas(20, 16, { l: 1, r: 1, t: 5 });
  const X = s.ox, Y = s.oy;
  const BODY = RP.sand, MANE = RP.orange, ROCK = RP.red;
  s.part((p) => {                                   // Kufe
    p.thickLine(X - 1, Y + 25, X + 8, Y + 29.5, 1, ROCK[1]);
    p.thickLine(X + 8, Y + 29.5, X + 32, Y + 29.5, 1, ROCK[1]);
    p.thickLine(X + 32, Y + 29.5, X + 41, Y + 25, 1, ROCK[1]);
    p.replace(ROCK[1], ROCK[2]);
    p.line(X, Y + 24, X + 8, Y + 28, ROCK[3]).line(X + 8, Y + 28, X + 32, Y + 28, ROCK[3]).line(X + 32, Y + 28, X + 40, Y + 24, ROCK[3]);
    p.line(X + 9, Y + 30, X + 31, Y + 30, ROCK[1]);
  }, ROCK);
  for (const lx of [X + 8, X + 28]) s.part((p) => p.rect(lx, Y + 16, 4, 12, BODY[2]).rect(lx, Y + 16, 1, 12, BODY[3]).rect(lx + 3, Y + 16, 1, 12, BODY[1]).rect(lx, Y + 26, 4, 2, BODY[1]), BODY);
  s.part((p) => {                                   // Schweif
    p.thickLine(X + 6, Y + 10, X + 2, Y + 18, 1.4, MANE[2]);
    p.set(X + 5, Y + 11, MANE[3]).set(X + 4, Y + 13, MANE[3]);
  }, MANE);
  s.part((p) => {                                   // Körper
    p.rrect(X + 5, Y + 7, 30, 12, BODY[2], 3);
    p.shadeShape(BODY[2], BODY, { depth: 2 });
    p.rect(X + 9, Y + 8, 16, 1, BODY[4]);
  }, BODY);
  s.part((p) => {                                   // Mähne (hinter Kopf und Hals)
    p.poly([[X + 27, Y + 10], [X + 29, Y - 3], [X + 34, Y - 7], [X + 36, Y - 4], [X + 32, Y + 2], [X + 31, Y + 10]], MANE[2]);
    p.shadeShape(MANE[2], MANE, { depth: 1 });
    p.rect(X + 29, Y - 1, 1, 6, MANE[3]).set(X + 32, Y - 5, MANE[4]);
  }, MANE);
  s.part((p) => p.poly([[X + 36, Y - 4], [X + 37, Y - 8], [X + 39, Y - 4]], BODY[2]).set(X + 37, Y - 6, RP.pink[3]), BODY);   // Ohr
  s.part((p) => {                                   // Kopf und Hals
    p.poly([[X + 29, Y + 12], [X + 32, Y - 2], [X + 38, Y - 4], [X + 40, Y + 4], [X + 36, Y + 7], [X + 34, Y + 14]], BODY[2]);
    p.rrect(X + 33, Y - 4, 8, 10, BODY[2], 2);
    p.shadeShape(BODY[2], BODY, { depth: 2 });
    p.rect(X + 38, Y + 2, 3, 3, BODY[1]).set(X + 39, Y + 3, BODY[0]);
    p.rect(X + 35, Y - 2, 2, 3, C.ink).set(X + 35, Y - 2, '#ffffff');      // Auge mit Glanz
    p.set(X + 34, Y + 1, RP.pink[2]).set(X + 35, Y + 1, RP.pink[2]);      // Bäckchen
  }, BODY);
  s.part((p) => {                                   // Sattel
    p.rrect(X + 13, Y + 5, 13, 5, RP.red[2], 1);
    p.rect(X + 14, Y + 5, 11, 1, RP.red[3]).rect(X + 14, Y + 9, 11, 1, RP.red[1]);
    p.rect(X + 18, Y + 10, 3, 4, RP.gold[2]);
  }, RP.red);
  return s;
}

function minihouse(on, blink = false) {
  const s = canvas(14, 14);
  s.box(2, 10, 24, 18, WALL, { r: 0 });
  s.part((p) => {
    p.poly([[0, 13], [14, 0], [28, 13]], RP.roof[2]);
    p.shadeShape(RP.roof[2], RP.roof, { depth: 1 });
    p.rect(4, 11, 20, 1, RP.roof[1]);
    for (let y = 5; y < 12; y += 3) p.rect(14 - (y - 1) + 2, y, 2 * (y - 1) - 3, 1, RP.roof[1]);
  }, RP.roof);
  const GL = on ? [RP.yellow[0], RP.yellow[1], RP.yellow[3], RP.yellow[4], '#ffffff'] : [RP.glass[0], RP.glass[1], RP.glass[1], RP.glass[2], '#ffffff'];
  for (const wx of [5, 17]) {
    s.box(wx, 14, 7, 7, [WD[0], GL[2], GL[2], GL[3], GL[4]], { r: 0 });
    s.rect(wx + 3, 15, 1, 5, WD[1]).rect(wx + 1, 17, 5, 1, WD[1]);
  }
  s.box(11, 20, 6, 8, WD, { r: 1 });
  s.set(15, 24, RP.gold[2]);
  if (on && blink) s.sparkle(14, 3, RP.yellow[4], 2, RP.yellow[2]);
  return s;
}

// ------------------------------------------------------------------ Bad
function tub(on, f = 0) {
  const s = canvas(34, 14, { t: 6 });
  const Y = s.oy;
  for (const fx of [6, 56]) s.part((p) => p.rrect(fx, Y + 22, 7, 6, RP.gold[2], 1).rect(fx + 1, Y + 22, 5, 1, RP.gold[3]).set(fx + 1, Y + 23, RP.gold[4]), RP.gold);
  // Wasserhahn
  s.part((p) => {
    p.rect(62, 1, 4, 18, STEEL[2]).rect(62, 1, 1, 18, STEEL[3]).rect(65, 1, 1, 18, STEEL[1]);
    p.rect(55, 0, 10, 4, STEEL[2]).rect(55, 0, 10, 1, STEEL[3]).rect(55, 3, 10, 1, STEEL[1]);
    p.rect(55, 4, 3, 2, STEEL[1]);
  }, STEEL);
  if (on) {
    s.rect(4, Y + 1, 60, 5, RP.water[3]).rect(4, Y + 1, 60, 1, RP.water[4]);
    for (let i = 0; i < 6; i++) {
      const bx = 4 + 2 * ((i * 9 + f * 2) % 52), by = Y - 3 - 2 * (i % 2);
      s.part((p) => {
        p.ellipse(bx + 4, by + 3, 4, 2.6, '#ffffff');
        p.set(bx + 2, by + 2, RP.glass[3]).rect(bx + 3, by + 5, 4, 1, RP.glass[3]);
      }, RP.glass[1]);
    }
  }
  s.part((p) => {                                   // Wanne
    p.rrect(0, Y + 4, 68, 20, PORC[2], 4);
    p.shadeShape(PORC[2], PORC, { depth: 2 });
    p.rect(2, Y + 4, 64, 2, '#ffffff').rect(2, Y + 6, 64, 2, C.tileDark);
    p.rect(5, Y + 9, 1, 8, '#ffffff');
  }, PORC);
  // Entchen
  const dx = 12, dy = Y - 4;
  s.part((p) => {
    p.ellipse(dx + 4, dy + 4, 4.5, 3, RP.yellow[2]);
    p.circle(dx + 2.5, dy, 2.5, RP.yellow[2]);
    p.shadeShape(RP.yellow[2], RP.yellow, { depth: 1 });
    p.set(dx + 2, dy - 1, C.ink).set(dx + 1, dy - 1, RP.yellow[4]);
  }, RP.yellow);
  s.part((p) => p.rect(dx - 2, dy, 2, 2, RP.orange[2]), RP.orange);
  return s;
}

function toilet() {
  const s = canvas(11, 16);
  s.part((p) => {                                   // Sockel
    p.rect(6, 21, 10, 11, PORC[2]).rect(6, 21, 1, 11, '#ffffff').rect(14, 21, 2, 11, PORC[1]);
    p.rect(5, 30, 12, 2, PORC[1]);
  }, PORC);
  s.box(0, 0, 11, 17, PORC, { r: 2 });               // Spülkasten
  s.rect(4, 3, 4, 2, STEEL[2]).set(4, 3, STEEL[3]);
  s.part((p) => {                                   // Becken
    p.rrect(2, 15, 20, 8, PORC[2], 2);
    p.shadeShape(PORC[2], PORC, { depth: 2 });
    p.rect(3, 15, 18, 2, RP.lavender[3]).rect(3, 16, 18, 1, RP.lavender[2]);   // Deckelrand
  }, PORC);
  return s;
}

function sink(open) {
  const s = canvas(14, 20, { t: 2 });
  const Y = s.oy;
  s.part((p) => p.rect(11, Y + 13, 6, 26, PORC[2]).rect(11, Y + 13, 1, 26, '#ffffff').rect(15, Y + 13, 2, 26, PORC[1]).rect(9, Y + 37, 10, 2, PORC[1]), PORC);
  // Hahn
  s.part((p) => p.rect(12, Y - 4, 4, 9, STEEL[2]).rect(12, Y - 4, 1, 9, STEEL[3]).rect(12, Y - 4, 9, 3, STEEL[2]).rect(12, Y - 4, 9, 1, STEEL[3]).rect(18, Y - 2, 3, 1, STEEL[1]), STEEL);
  if (open) s.rect(18, Y - 1, 2, 7, RP.water[2]).rect(18, Y - 1, 1, 7, RP.water[3]).rect(17, Y + 5, 4, 1, RP.water[3]);
  s.part((p) => {                                   // Becken
    p.rrect(0, Y + 4, 28, 10, PORC[2], 3);
    p.rect(0, Y + 4, 28, 3, PORC[2]);
    p.shadeShape(PORC[2], PORC, { depth: 2 });
    p.rect(2, Y + 4, 24, 1, '#ffffff');
  }, PORC);
  // Zahnbecher mit Zahnbürste
  s.part((p) => p.line(4, Y - 4, 6, Y + 1, RP.green[2]).set(3, Y - 4, RP.blue[2]).set(3, Y - 3, RP.blue[2]), null);
  s.part((p) => p.poly([[2, Y - 1], [8, Y - 1], [7, Y + 4], [3, Y + 4]], RP.pink[2]).rect(2, Y - 1, 6, 1, RP.pink[3]).rect(3, Y, 1, 4, RP.pink[3]).rect(6, Y, 1, 4, RP.pink[1]), RP.pink);
  return s;
}

// ------------------------------------------------------------------ Garten
function swingFrame(s) {
  s.part((p) => {
    p.thickLine(3, 3, 17, 82, 1, WD[2]);
    p.thickLine(57, 3, 43, 82, 1, WD[2]);
    p.line(2, 4, 16, 82, WD[3]).line(56, 4, 42, 82, WD[3]);
  }, WD);
  s.box(0, 0, 60, 6, WOOD, { r: 1 });
  s.rect(21, 4, 3, 2, STEEL[1]).rect(37, 4, 3, 2, STEEL[1]);
  return s;
}
function chains(s, x0, x1, y0, y1) {
  for (const [a, b] of [[x0, x1], [x0 + 16, x1 + 16]]) {
    for (let y = y0; y < y1; y++) {
      const x = Math.round(a + (b - a) * (y - y0) / (y1 - y0));
      s.set(x, y, y % 4 < 2 ? STEEL[1] : STEEL[2]);
    }
  }
  return s;
}
function swingSeat(s, x, y) {
  return s.part((p) => p.rrect(x, y, 24, 5, RP.red[2], 1).rect(x + 1, y, 22, 1, RP.red[4]).rect(x + 1, y + 1, 22, 1, RP.red[3]).rect(x + 1, y + 4, 22, 1, RP.red[1]), RP.red);
}
function swing(kind) {
  if (kind === 'sitz') { const s = new Sprite(28, 7); return swingSeat(s, 2, 1); }
  const s = canvas(30, 42);
  swingFrame(s);
  if (kind === 'ganz') { chains(s, 22, 22, 6, 56); swingSeat(s, 18, 56); }
  return s;
}

function sandbox() {
  const s = canvas(32, 8, { t: 5 });
  const Y = s.oy;
  s.part((p) => {                                   // Sand mit Hügeln
    p.rect(4, Y + 4, 56, 7, RP.sand[2]);
    p.ellipse(15, Y + 4, 6, 3, RP.sand[2]); p.ellipse(44, Y + 3, 5, 4, RP.sand[2]);
    p.shadeShape(RP.sand[2], RP.sand, { depth: 1 });
    p.set(20, Y + 6, RP.sand[1]).set(30, Y + 7, RP.sand[1]).set(50, Y + 6, RP.sand[1]);
  }, RP.sand);
  s.box(0, Y + 8, 64, 8, WOOD, { r: 1 });
  s.rect(3, Y + 11, 58, 1, WOOD[1]);
  // Eimer
  s.part((p) => {
    p.poly([[45, Y - 6], [54, Y - 6], [53, Y + 3], [46, Y + 3]], RP.red[2]);
    p.shadeShape(RP.red[2], RP.red, { depth: 1 });
    p.rect(45, Y - 6, 9, 2, RP.red[1]).rect(46, Y - 6, 7, 1, RP.red[3]);
  }, RP.red);
  s.line(45, Y - 7, 49, Y - 10, STEEL[1]).line(50, Y - 10, 54, Y - 7, STEEL[1]);
  // Schaufel
  stick(s, 8, Y - 6, 12, RP.blue);
  s.part((p) => p.rect(6, Y - 10, 6, 4, RP.blue[2]).rect(6, Y - 10, 6, 1, RP.blue[3]), RP.blue);
  return s;
}

function crown(dx) {
  const c = new Sprite(84, 80);
  const LF = RP.leaf, GR = RP.grass;
  c.part((p) => {
    for (const [cx, cy, rx, ry] of [[42, 46, 30, 22], [42, 26, 26, 20], [19, 46, 14, 14], [65, 46, 14, 14], [42, 14, 18, 12]]) p.ellipse(cx + dx, cy, rx, ry, LF[2]);
    p.shadeShape(LF[2], LF, { depth: 3, highlight: 0 });
    for (const [cx, cy, rx, ry] of [[36, 22, 20, 14], [22, 40, 12, 9], [48, 38, 16, 10]]) p.ellipse(cx + dx, cy, rx, ry, GR[2]);
    for (const [cx, cy, rx, ry] of [[34, 16, 12, 7], [20, 34, 7, 5], [44, 32, 7, 4]]) p.ellipse(cx + dx, cy, rx, ry, GR[3]);
    for (const [cx, cy] of [[28, 12], [16, 31], [40, 29], [54, 22]]) p.rect(cx + dx, cy, 3, 1, GR[4]);
    for (const [cx, cy] of [[30, 60], [52, 56], [62, 40], [14, 54]]) p.rect(cx + dx, cy, 4, 1, LF[1]).rect(cx + dx + 1, cy - 1, 2, 1, LF[1]);
  }, LF);
  for (const [ax, ay] of [[22, 42], [54, 30], [62, 54], [34, 58]]) ball(c, ax + dx, ay, 2.6, RP.red);
  return c;
}
function tree(dx = 0) {
  const s = canvas(40, 76, { l: 1, r: 1 });
  const X = s.ox;
  const TR = RP.soil;
  s.part((p) => {                                   // Stamm mit Wurzeln und Ast
    p.rect(X + 32, 60, 18, 90, TR[2]);
    p.poly([[X + 26, 152], [X + 32, 140], [X + 50, 140], [X + 56, 152]], TR[2]);
    p.poly([[X + 48, 92], [X + 60, 86], [X + 62, 90], [X + 50, 98]], TR[2]);
    p.shadeShape(TR[2], TR, { depth: 2 });
    p.rect(X + 34, 60, 4, 86, WOOD[1]).rect(X + 35, 60, 1, 84, WOOD[2]);
    for (const [bx, by] of [[X + 42, 104], [X + 40, 122], [X + 44, 132], [X + 41, 84]]) p.rect(bx, by, 1, 5, TR[1]).rect(bx + 1, by + 5, 1, 2, TR[1]);
  }, TR);
  s.blit(crown(dx), X - 2, 0);
  return s;
}

function bush() {
  const s = canvas(20, 12);
  s.part((p) => {
    p.ellipse(20, 14, 16, 9.5, RP.leaf[2]); p.ellipse(9, 16, 8, 7, RP.leaf[2]); p.ellipse(31, 16, 8, 7, RP.leaf[2]);
    p.rect(2, 16, 36, 7, RP.leaf[2]);
    p.shadeShape(RP.leaf[2], RP.leaf, { depth: 2, highlight: 0 });
    p.ellipse(17, 11, 10, 5, RP.grass[2]); p.ellipse(15, 9, 5, 2.5, RP.grass[3]);
    p.rect(12, 7, 3, 1, RP.grass[4]);
  }, RP.leaf);
  for (const [fx, fy] of [[9, 13], [24, 8], [30, 17], [16, 19]]) {
    s.ascii(['.p.', 'pyp', '.p.'], { p: RP.pink[2], y: RP.yellow[3] }, fx, fy);
    s.set(fx + 1, fy, RP.pink[3]);
  }
  return s;
}

const FLOWER = [RP.red, RP.yellow, RP.lilac, RP.pink];
function flowers(sway = 0) {
  const s = canvas(16, 9);
  for (let i = 0; i < 4; i++) {
    const fx = 2 + i * 8, fy = i % 2 ? 4 : 0;
    const sw = sway ? (i % 2 ? -sway : sway) : 0;
    s.part((p) => {
      p.rect(fx + 2, fy + 6, 2, 18 - fy - 6, RP.leaf[2]).rect(fx + 2, fy + 6, 1, 18 - fy - 6, RP.leaf[3]);
      p.rect(fx + 4, 13, 2, 2, RP.leaf[3]).rect(fx, 11 + (i % 2) * 2, 2, 2, RP.leaf[3]);
    }, null);
    const c = FLOWER[i], mid = c === RP.yellow ? RP.orange : RP.yellow;
    s.part((p) => {
      p.ascii(['.cc.', 'cccc', 'cccc', '.cc.'], { c: c[2] }, fx + 1 + sw, fy);
      p.set(fx + 1 + sw, fy + 1, c[3]).set(fx + 2 + sw, fy, c[4]).set(fx + 4 + sw, fy + 2, c[1]);
      p.rect(fx + 2 + sw, fy + 1, 2, 2, mid[2]).set(fx + 2 + sw, fy + 1, mid[3]);
    }, c);
  }
  return s;
}

function mailbox(open) {
  const s = canvas(8, 20, { l: 3, r: 3 });
  const X = s.ox;
  stick(s, X + 6, 15, 25, WD, 4);
  s.rect(X + 4, 38, 8, 2, RP.leaf[2]).rect(X + 3, 37, 2, 2, RP.leaf[3]);
  // Fahne
  stick(s, X + 16, 2, 10, RP.red);
  s.part((p) => p.rect(X + 18, 2, 4, 4, RP.red[2]).rect(X + 18, 2, 4, 1, RP.red[3]), RP.red);
  s.part((p) => {
    p.rrect(X + 1, 2, 15, 14, RP.blue[2], 3);
    p.rect(X + 1, 8, 15, 8, RP.blue[2]);
    p.shadeShape(RP.blue[2], RP.blue, { depth: 1 });
    p.rect(X + 3, 4, 10, 2, RP.blue[3]).set(X + 4, 3, RP.blue[4]);
    p.rect(X + 4, 10, 8, 1, RP.blue[0]);
  }, RP.blue);
  if (open) {
    s.box(1, 4, 7, 10, [RP.blue[0], RP.blue[1], RP.blue[1], RP.blue[2], RP.blue[3]], { r: 1 });
    s.part((p) => p.rect(X + 2, 1, 8, 5, CREAM[3]).line(X + 2, 1, X + 6, 4, CREAM[1]).line(X + 9, 1, X + 6, 4, CREAM[1]), CREAM);
  }
  return s;
}

// ------------------------------------------------------------------ Wand
function windowSprite(curtainsClosed, night) {
  const s = canvas(20, 18, { l: 2, r: 2, t: 2, b: 2 });
  const X = s.ox, Y = s.oy;
  const FR = [CREAM[0], CREAM[1], CREAM[3], '#ffffff', '#ffffff'];
  s.box(X, Y, 40, 36, FR, { r: 0 });
  const G = night ? RP.night : RP.glass;
  s.rect(X + 2, Y + 2, 36, 32, night ? G[2] : G[2]);
  s.rect(X + 2, Y + 2, 36, 2, night ? G[1] : G[1]);
  if (night) {
    for (const [sx, sy] of [[X + 10, Y + 8], [X + 28, Y + 14], [X + 8, Y + 24]]) s.rect(sx, sy, 2, 2, RP.yellow[4]);
    s.set(X + 31, Y + 25, RP.yellow[3]);
  } else {
    s.rect(X + 6, Y + 6, 2, 2, '#ffffff').rect(X + 8, Y + 8, 2, 2, '#ffffff').rect(X + 26, Y + 22, 2, 2, RP.glass[3]);
    s.rect(X + 24, Y + 8, 6, 2, '#ffffff').rect(X + 22, Y + 10, 10, 2, RP.glass[3]);   // Wölkchen
  }
  s.rect(X + 19, Y + 2, 2, 32, FR[2]).rect(X + 20, Y + 2, 1, 32, FR[1]);
  s.rect(X + 2, Y + 17, 36, 2, FR[2]).rect(X + 2, Y + 18, 36, 1, FR[1]);
  s.box(X - 2, Y + 35, 44, 5, FR, { r: 1 });       // Fensterbrett
  // Vorhänge
  const cw = curtainsClosed ? 20 : 6;
  for (const [cx, w] of [[X - 2, cw + 2], [X + 40 - cw, cw + 2]]) {
    s.part((p) => {
      p.rect(cx + 1, Y - 1, w - 2, 37, RP.pink[2]);
      for (let x = cx + 3; x < cx + w - 2; x += 4) p.rect(x, Y, 1, 35, RP.pink[1]).rect(x + 1, Y, 1, 35, RP.pink[3]);
      p.rect(cx + 1, Y + 34, w - 2, 2, RP.pink[3]);
    }, RP.pink);
  }
  s.box(0, 0, 48, 4, WD, { r: 1 });                 // Stange
  s.rect(0, 0, 3, 4, WOOD[3]).rect(45, 0, 3, 4, WOOD[1]);
  return s;
}

function picture(k) {
  const s = canvas(14, 11);
  s.box(0, 0, 28, 22, WD, { r: 0 });
  s.rect(2, 2, 24, 18, WD[3]).rect(3, 3, 22, 16, CREAM[3]);
  if (k === 0) {
    s.rect(3, 13, 22, 6, RP.green[2]).rect(3, 13, 22, 1, RP.green[3]).ellipse(9, 14, 6, 2, RP.green[3]);
    s.part((p) => p.circle(8.5, 7.5, 2.6, RP.yellow[2]).set(7, 6, RP.yellow[4]), null);
    s.rect(16, 8, 6, 2, RP.blue[3]).rect(17, 7, 3, 1, RP.blue[3]);
  } else if (k === 1) {
    s.part((p) => {
      p.ellipse(11, 11, 3.2, 4, RP.red[2]); p.ellipse(16, 11, 3.2, 4, RP.red[2]);
      p.shadeShape(RP.red[2], RP.red, { depth: 1 });
      p.set(10, 9, RP.red[4]).set(9, 10, RP.red[4]);
    }, RP.red);
    s.rect(13, 5, 1, 3, RP.walnut[2]).rect(14, 5, 3, 2, RP.green[2]).set(16, 5, RP.green[3]);
  } else {
    s.rect(3, 3, 22, 5, RP.lilac[2]).rect(3, 8, 22, 5, RP.blue[2]).rect(3, 13, 22, 6, RP.teal[2]);
    s.rect(3, 8, 22, 1, RP.blue[3]).rect(3, 13, 22, 1, RP.teal[3]);
    s.part((p) => p.circle(18.5, 7.5, 2.5, RP.yellow[3]).rect(15, 8, 8, 2, null), null);
    s.rect(6, 16, 4, 1, RP.teal[4]).rect(16, 17, 5, 1, RP.teal[4]);
  }
  return s;
}

function mirror() {
  const s = canvas(10, 12);
  s.box(0, 0, 20, 24, RP.walnut, { r: 3 });
  s.part((p) => {
    p.rrect(2, 2, 16, 20, RP.sky[3], 2);
    p.rect(13, 14, 4, 7, RP.sky[2]).rect(9, 18, 8, 3, RP.sky[2]);
    p.rect(4, 4, 3, 1, '#ffffff').rect(4, 5, 1, 4, '#ffffff').rect(6, 6, 1, 2, '#ffffff');
  }, null);
  s.sparkle(14, 7, '#ffffff', 1);
  return s;
}

function ceilinglamp(on) {
  const s = canvas(10, 7);
  stick(s, 8, 0, 6, STEEL, 4);
  const R = on ? LAMP_ON : [RP.lavender[0], RP.lavender[1], RP.lavender[3], RP.lavender[4], '#ffffff'];
  s.part((p) => {
    p.poly([[5, 6], [15, 6], [19, 12], [1, 12]], R[2]);
    p.shadeShape(R[2], R, { depth: 1 });
    p.rect(6, 7, 4, 1, R[4]);
  }, on ? RP.lamp : RP.lavender);
  s.rect(7, 12, 6, 2, on ? RP.lamp[4] : RP.lavender[2]).rect(8, 13, 4, 1, on ? '#ffffff' : RP.lavender[1]);
  return s;
}

// ------------------------------------------------------------------ Posen
const HEAD = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };   // Kopf w×h logisch (plan/04 §6.1)
// len = Deckenlänge logisch: 18 (pose.lie.<k>) oder 10 (pose.lie.<k>.kurz, hinterer Platz im Doppelbett)
function poseLie(k, len = 18) {
  const [hw, hh] = HEAD[k];
  const W = 2 * (hw + 1 + len), H = 2 * (hh - 2), L = 2 * len;
  const s = new Sprite(W, H);
  const x0 = 2 * (hw + 1), K = KEY_CLOTH1;
  s.part((p) => {
    p.rrect(x0, 1, L, H - 1, K[3], 2);
    p.rect(x0 + 1, 1, L - 2, 2, K[4]);
    p.rect(x0 + 1, H - 2, L - 2, 1, K[2]).rect(x0 + L - 2, 3, 1, H - 4, K[2]);
    for (let i = x0 + 6; i < x0 + L - 4; i += 9) p.rect(i, 5, 3, 2, K[4]);
  }, K);
  return { s, pivot: { x: 16, y: 2 * (hh - 4) } };
}
function poseBath() {
  const s = new Sprite(16, 28);
  s.part((p) => {
    p.rrect(1, 1, 14, 6, KEY_SKIN[2], 2);
    p.shadeShape(KEY_SKIN[2], KEY_SKIN, { depth: 1 });
  }, KEY_SKIN);
  return { s, pivot: { x: 8, y: 28 } };
}
function overEat() {
  const s = new Sprite(8, 14);
  ball(s, 3.5, 8.5, 2.6, RP.red);
  s.rect(3, 2, 2, 2, RP.green[2]).set(4, 2, RP.green[3]).rect(3, 4, 1, 2, RP.walnut[2]);
  return { s, pivot: { x: 1, y: 14 } };
}
function overPaint() {
  const s = new Sprite(4, 12);
  s.rect(1, 2, 2, 2, RP.blue[2]).set(1, 2, RP.blue[3]).rect(1, 4, 2, 1, STEEL[2]);
  stick(s, 1, 5, 7, WD);
  return { s, pivot: { x: 1, y: 2 } };
}
function overWash() {
  const s = new Sprite(12, 4);
  s.rect(0, 0, 3, 3, '#ffffff').set(2, 2, RP.glass[3]);
  s.rect(2, 1, 8, 2, RP.blue[2]).rect(2, 1, 8, 1, RP.blue[3]).rect(8, 0, 2, 1, '#ffffff');
  return { s, pivot: { x: 0, y: 4 } };
}
function overRead() {
  const s = new Sprite(18, 12);
  s.part((p) => {
    p.rect(1, 1, 16, 10, RP.red[2]);
    p.rect(1, 1, 16, 1, RP.red[3]).rect(1, 10, 16, 1, RP.red[1]);
    p.rect(8, 1, 2, 10, CREAM[3]).rect(8, 1, 1, 10, '#ffffff');
    p.rect(3, 4, 3, 2, RP.yellow[2]).rect(12, 4, 3, 2, RP.yellow[2]);
  }, RP.red);
  return { s, pivot: { x: 9, y: 0 } };
}
function iconHome() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.poly([[1, 7], [7, 1], [13, 7]], RP.roof[2]).rect(1, 6, 12, 2, RP.roof[2]);
    p.rect(6, 2, 2, 1, RP.roof[3]).rect(4, 4, 2, 1, RP.roof[3]);
  }, RP.roof);
  s.part((p) => {
    p.rect(3, 8, 8, 5, C.wallOut).rect(3, 8, 8, 1, RP.birch[1]);
    p.rect(6, 9, 2, 4, RP.red[2]);
  }, RP.birch);
  return s;
}

// ------------------------------------------------------------------ Blatt
const sheet = new SheetBuilder('moebel');
function add(name, s, opts = {}) {
  sheet.add(name, s, { pivot: s.pv || null, logical: s.pv ? null : (s.lw ? [s.lw, s.lh] : null), ...opts });
}
function anim(tag, frames, duration) {
  frames.forEach((s, n) => add(`${tag}.${n}`, s, { tag, duration }));
}

add('fridge.zu', fridge(false));
add('fridge.offen', fridge(true));
add('stove.aus', stove(false));
anim('stove.an', [0, 1, 2].map((f) => stove(true, f)), 170);
add('table', table());
add('sofa', sofa());
add('tv.aus', tv(false));
anim('tv.an', [0, 1, 2, 3, 4, 5, 6, 7].map((f) => tv(true, f)), 250);
add('toybox.zu', toybox(false));
add('toybox.offen', toybox(true));
add('toybox.voll', toyboxFull());
add('radio.aus', radio(false));
anim('radio.an', [0, 1, 2, 3].map((f) => radio(true, f)), 225);
add('bookshelf', bookshelf());
add('lamp.aus', lamp(false));
add('lamp.an', lamp(true));
add('plant', plant());
add('coatrack', coatrack());
add('bed_double', bedDouble());
add('bed_kid', bedKid());
add('wardrobe.zu', wardrobe(false));
add('wardrobe.offen', wardrobe(true));
for (let k = 0; k < 5; k++) add(`easel.bild${k}`, easel(k));
{
  const base = horseBase();
  const cx = base.ox + 20;
  const mk = (slope) => Object.assign(rock(base, slope, cx), { pv: base.pv });
  add('rockinghorse', mk(0));
  anim('rockinghorse.schaukeln', [0.07, 0, -0.07, 0].map(mk), 260);
}
add('minihouse.aus', minihouse(false));
anim('minihouse.an', [minihouse(true, false), minihouse(true, true)], 333);
add('tub.aus', tub(false));
anim('tub.an', [0, 1, 2, 3].map((f) => tub(true, f)), 500);
add('toilet', toilet());
add('sink.zu', sink(false));
add('sink.offen', sink(true));
add('swing', swing('ganz'));
add('swing.gestell', swing('gestell'));
sheet.add('swing.sitz', swing('sitz'), { pivot: { x: 14, y: 1 } });
add('sandbox', sandbox());
add('tree', tree(0));
anim('tree.wackeln', [2, 0, -2, 0].map((d) => tree(d)), 120);
add('bush', bush());
add('flowers', flowers(0));
anim('flowers.wackeln', [flowers(1), flowers(-1)], 90);
add('mailbox.zu', mailbox(false));
add('mailbox.offen', mailbox(true));
add('window.offen', windowSprite(false, false));
add('window.offen.nacht', windowSprite(false, true));
add('window.zu', windowSprite(true, false));
for (let k = 0; k < 3; k++) add(`picture.motiv${k}`, picture(k));
add('mirror', mirror());
add('ceilinglamp.aus', ceilinglamp(false));
add('ceilinglamp.an', ceilinglamp(true));
for (const k of ['k8', 'k9', 'k10']) { const { s, pivot } = poseLie(k); sheet.add(`pose.lie.${k}`, s, { pivot }); }
for (const k of ['k8', 'k9', 'k10']) { const { s, pivot } = poseLie(k, 10); sheet.add(`pose.lie.${k}.kurz`, s, { pivot }); }
for (const k of ['k8', 'k9', 'k10']) { const { s, pivot } = poseBath(); sheet.add(`pose.bath.${k}`, s, { pivot }); }
for (const [name, fn] of [['eat', overEat], ['sit_eat', overEat], ['paint', overPaint], ['wash', overWash], ['read', overRead]]) {
  const { s, pivot } = fn();
  sheet.add(`pose.${name}.over`, s, { pivot });
}
sheet.add('ui.ort.zuhause', iconHome());
sheet.add('icon.kiste', iconKiste());

sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 3, cols: 5 });
