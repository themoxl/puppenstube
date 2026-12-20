// HD-Sprites für das Pack „fahrzeuge“ (src/packs/18-fahrzeuge.js), plan/04 H2 Teil 1 (nur Grafik).
// Start: node src/packs/18-fahrzeuge/art-src/fahrzeuge.mjs [--vorschau]  → ../art/fahrzeuge.png + .json
//
// Alle Frames schauen nach rechts (dir > 0); dir < 0 spiegelt die Laufzeit (§5.1). Größe = 2× logisch,
// Anker unten links, sonst steht der Pivot dabei. Farbnamen <f> = Index in FARBEN des Packs:
//   0 rot · 1 blau · 2 gelb · 3 tuerkis · 4 lila · 5 rosa · 6 gruen · 7 orange   (s.farbe)
//
// Frame-Name → Herkunft im Pack-Code
// ---------------------------------------------------------------------------------------------------
// fahrzeuge:garage.tor.<n>          drawGarage, Rolltor tor = n/3 gerundet (0 = zu … 3 = offen;
//                                   dh = 24, 16, 8, 0), Innenraum sichtbar. Tag fahrzeuge:garage.tor.
//                                   88×72 (44×36)
// fahrzeuge:garage.mitauto.<n>      dasselbe mit o._auto: Innenraum nur über dem Autodach (y+12..y+16),
//                                   darunter durchsichtig (das Auto steht dahinter, Garage liegt davor)
// fahrzeuge:garage.licht            night: Lampe im Sturz leuchtet (lightWarm statt greyLight) → glowSprite
// fahrzeuge:auto.<f>                drawAuto/zeichneAuto steht, 80×42 (40×20 + 1 Zeile Luft fürs Wippen),
//                                   Pivot {0,42}
// fahrzeuge:auto.<f>.fahrt.<0-3>    s.tour > 0: Karosserie wippt (bob), Räder drehen (hub). Tag …fahrt
// fahrzeuge:auto.nacht              night: Scheiben glassNight mit warmem Lichtpunkt (Überlage, 80×42;
//                                   bei Fahrt um bob versetzt, vor den Köpfen zeichnen)
// fahrzeuge:auto.kopf.gross|klein   kopf(): Insassen-Kopf im Fenster, 10×10, Pivot {0,0} = logisch
//                                   (hx−2, wy). Haut = RAMPS.skin, Haar = RAMPS.hairBrown (Schlüssel-
//                                   farben wie Figuren, Umfärben nach look.skin/look.hair). Auch im Bus.
// fahrzeuge:auto.schmutz.<1-4>      s.schmutz > 0.25: n = ceil(schmutz·5) Flecken (Stufe = n − 1)
// fahrzeuge:auto.schaum             s.schaum > 0: vier Schaumberge
// fahrzeuge:auto.glanz.<0-1>        s.glanz > 0: Funkeln wechselt alle 0,5 s. Tag fahrzeuge:auto.glanz
// fahrzeuge:auto.licht.aus          Hupen (s.hupT < 0,2 s): Scheinwerfer grau (lichtAus)
// fahrzeuge:haltestelle             drawHalt: Schild mit Bus, Mast, Bänkchen, 20×60 (10×30)
// fahrzeuge:haltestelle.bus         zeichneBus (s.bus > 0) steht, Tür zu, 128×64 (64×32); Laufzeit zeichnet
//                                   bei (x − 27 + off, y − 2) wie heute, Fahrer im Frontfenster eingebaut
// fahrzeuge:haltestelle.bus.offen   Tür offen (b.tuer)
// fahrzeuge:haltestelle.bus.fahrt.<0-3>  b.faehrt: Räder drehen. Tag …bus.fahrt
// fahrzeuge:haltestelle.bus.nacht, …bus.offen.nacht   night: Scheiben glassNight (Überlage, mit Fahrer)
// fahrzeuge:fahrrad.<f>, …<f>.fahrt.<0-3>   drawRad, 32×24 (16×12); s.fahrt: Räder drehen
// fahrzeuge:dreirad.<f>, …<f>.fahrt.<0-3>   drawDreirad, 24×20 (12×10)
// fahrzeuge:roller.<f>              drawRoller, 20×28 (10×14), keine Animation
// fahrzeuge:bobbycar.<f>            drawBobby, 24×20 (12×10), keine Animation
// fahrzeuge:luftpumpe               drawPumpe, 20×24 (10×12)
// fahrzeuge:luftpumpe.gedrueckt     s.open > 0: Griff 3 px tiefer
// fahrzeuge:waschzeug.<0-1>         drawWasch, Blase wechselt (S.time·2). Tag fahrzeuge:waschzeug.
//                                   26×20 (12×10 + 1 px Bürste links), Pivot {2,20}
// fahrzeuge:farbeimer.<f>           drawFarbe, 20×20 (10×10), Farbe = s.farbe
// item.fahrzeuge:schwamm            items[I_SCHWAMM].draw, 10×8, Pivot = Handpunkt {5,5}
// item.fahrzeuge:farbeimer          items[I_FARBE].draw, 10×12, Pivot = Handpunkt {5,5}
// p.fahrzeuge:abgas.<0-1>           particles[PT_ABGAS] (1 = p.t > 0,4, ein Pixel breiter). Tag, beide 6×4. Pivot {0,0}
// p.fahrzeuge:schaum                particles[PT_SCHAUM], Pivot {0,0}
// p.fahrzeuge:tropfen               particles[PT_TROPFEN], Pivot {0,0}
// p.fahrzeuge:luft                  particles[PT_LUFT], Pivot {0,0}
// p.fahrzeuge:farbklecks.<f>        particles[PT_FARBE] (p.color = FARBEN[f]), Pivot {0,0}
// icon.fahrzeuge:auto|bus|spritztour   icons (7×7 → 14×14)
// fahrzeuge:szene.huegel(.nacht)    zeichneSzene: ferne Hügel (64×18 → 128×36), nachts HUEGEL_N
// fahrzeuge:szene.baum              zeichneSzene: naher Baum (10×21 → 20×42)
// fahrzeuge:szene.schild            zeichneSzene: Ziel-Schild (15×29 → 30×58), Ortssymbol zeichnet der Code
//
// Bleibt Code (nicht als Bild): Scheinwerfer-Kegel nachts (render-Hook, globalAlpha), Bildtafel-Kacheln
// (kachelOrt/kachelTour mit Themenfarben und Ortssymbol), Himmel/Wiese/Straße der Fahrt-Szene,
// Abgas-Wölkchen der Szene (nehmen p.fahrzeuge:abgas). Posen haben kein draw/overlay → keine Frames.
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const ID = 'fahrzeuge';
const FARBEN = [
  ['rot', RAMPS.red], ['blau', RAMPS.blue], ['gelb', RAMPS.yellow], ['tuerkis', RAMPS.teal],
  ['lila', RAMPS.lilac], ['rosa', RAMPS.pink], ['gruen', RAMPS.green], ['orange', RAMPS.orange],
];
const TIRE = RAMPS.charcoal, STEEL = RAMPS.steel, WOOD = RAMPS.wood, IN = RAMPS.walnut;

// ------------------------------------------------------------------ Räder
// Großes Rad 7×7 logisch → 14×14, zwei Radbolzen drehen in 4 Stufen (je 45°).
const BOLZEN = [[[4, 2], [1, 3]], [[4, 4], [1, 1]], [[3, 4], [2, 1]], [[1, 4], [4, 1]]];
function rad(s, x, y, phase = 0, nabe = STEEL) {
  const cx = x + 6.5, cy = y + 6.5;
  s.circle(cx, cy, 6.5, 'ink');
  s.shadeEllipse(cx, cy, 5.5, 5.5, TIRE, { min: 1, bands: 1.3 });
  s.circle(cx, cy, 3, nabe[2]);
  s.shadeEllipse(cx, cy, 3, 3, nabe, { min: 1, bands: 1.4 });
  s.rect(x + 6, y + 6, 2, 2, nabe[3]).set(x + 6, y + 6, nabe[4]);
  for (const [bx, by] of BOLZEN[phase % 4]) s.set(x + 4 + bx, y + 4 + by, nabe[1]);
  return s;
}
// Speichenrad fürs Fahrrad (7×7 → 14×14): Reifen, Felge, innen durchsichtig, Speichenkreuz dreht (22,5°).
const SPEICHEN = [[[0, -3], [3, 0]], [[1, -3], [3, 1]], [[2, -2], [2, 2]], [[3, -1], [1, 3]]];
function radSpeiche(s, x, y, phase = 0) {
  const cx = x + 6.5, cy = y + 6.5;
  s.circle(cx, cy, 6.5, 'ink');
  s.shadeEllipse(cx, cy, 5.5, 5.5, TIRE, { min: 1, bands: 1.3 });
  s.circle(cx, cy, 4.5, 'steel1');
  s.circle(cx, cy, 3.5, null);
  const [[ax, ay], [bx, by]] = SPEICHEN[phase % 4];
  s.line(x + 6 - ax, y + 6 - ay, x + 7 + ax, y + 7 + ay, 'steel2').line(x + 6 - bx, y + 6 - by, x + 7 + bx, y + 7 + by, 'steel2');
  s.rect(x + 6, y + 6, 2, 2, 'steel3').set(x + 6, y + 6, 'steel4');
  return s;
}
// Kleines Rad 4×4 → 8×8, Lichtpunkt der Nabe wandert.
const NABE = [[0, 0], [1, 0], [1, 1], [0, 1]];
function radKlein(s, x, y, phase = 0) {
  s.circle(x + 3.5, y + 3.5, 3.5, 'ink');
  s.circle(x + 3.5, y + 3.5, 2.5, 'charcoal2');
  s.rect(x + 2, y + 1, 3, 1, 'charcoal3').set(x + 1, y + 2, 'charcoal3');
  s.rect(x + 3, y + 3, 2, 2, 'steel2');
  const [nx, ny] = NABE[phase % 4];
  s.set(x + 3 + nx, y + 3 + ny, 'steel4');
  return s;
}
// Dunkler Radkasten: nur über schon gezeichneten Pixeln.
function radkasten(s, cx, cy, r) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (Math.hypot(x - cx, y - cy) <= r && s.get(x, y) !== null) s.set(x, y, 'charcoal1');
    }
  }
}

// ------------------------------------------------------------------ Glas
// Scheibe aus einer Form (fn zeichnet sie in 'glass2'): Schattenzeile oben, zwei schräge Spiegelstreifen.
function scheibe(s, fn, { nacht = false, punkt = null } = {}) {
  const g = new Sprite(s.w, s.h);
  fn(g, 'glass2');
  const b = g.bounds();
  for (let y = b.y0; y <= b.y1; y++) {
    for (let x = b.x0; x <= b.x1; x++) {
      if (g.get(x, y) === null) continue;
      const d = (x - b.x0) + (y - b.y0);
      let c = nacht ? 'glassNight' : 'glass2';
      if (y === b.y0 || g.get(x, y - 1) === null) c = nacht ? 'night1' : 'glass1';
      else if (d === 4 || d === 5) c = nacht ? 'night3' : 'glass4';
      else if (d === 8) c = nacht ? 'night2' : 'glass3';
      else if (y === b.y1) c = nacht ? 'night1' : 'glass3';
      g.set(x, y, c);
    }
  }
  if (punkt) g.set(punkt[0], punkt[1], punkt[2]);
  return s.blit(g);
}

// ------------------------------------------------------------------ Familienauto 40×20 → 80×42
const AH = 42;                                  // 2 px Luft oben fürs Wippen
const KOPF_X = [23, 14, 20, 11];
function autoFenster(s, Y, nacht) {
  scheibe(s, (g, c) => g.rrect(22, Y + 6, 14, 10, c, 2).rect(22, Y + 8, 2, 8, c),
    { nacht, punkt: nacht ? [26, Y + 9, 'lamp2'] : [23, Y + 7, 'glint'] });
  scheibe(s, (g, c) => g.poly([[38, Y + 6], [51, Y + 6], [56, Y + 16], [38, Y + 16]], c),
    { nacht, punkt: nacht ? [48, Y + 11, 'white'] : [39, Y + 7, 'glint'] });
}
function auto(R, { bob = 0, phase = 0 } = {}) {
  const s = new Sprite(80, AH);
  const Y = 2 - bob * 2;
  s.part((p) => {
    p.poly([[19, Y + 4], [22, Y + 1], [53, Y + 1], [55, Y + 3], [60, Y + 18], [19, Y + 18]], R[2]);
    p.rrect(1, Y + 17, 78, 16, R[2], 3);
    p.shadeShape(R[2], R, { depth: 2, highlight: 1 });
    p.rect(22, Y + 2, 30, 1, R[3]).rect(24, Y + 1, 8, 1, R[4]);            // Dachkante im Licht
    p.rect(3, Y + 18, 16, 1, R[3]).rect(59, Y + 18, 18, 1, R[3]);         // Kofferraum, Motorhaube
    p.rect(63, Y + 18, 6, 1, R[4]).rect(5, Y + 18, 4, 1, R[4]);
    p.rect(2, Y + 30, 76, 2, R[1]);                                       // Schweller im Schatten
    p.rect(37, Y + 18, 1, 12, R[1]);                                      // Türfuge
    p.rect(40, Y + 21, 4, 1, R[3]).rect(40, Y + 22, 4, 1, R[0]);          // Griff
    p.rect(19, Y + 17, 1, 1, R[1]);
    // Fensterrahmen (Schattenkante) und Scheiben
    p.rrect(21, Y + 5, 16, 12, R[1], 2);
    p.poly([[37, Y + 5], [52, Y + 5], [57, Y + 17], [37, Y + 17]], R[1]);
    p.rect(36, Y + 5, 2, 12, R[2]);                                       // B-Säule
    autoFenster(p, Y, false);
    // Scheinwerfer und Rücklicht
    p.rrect(72, Y + 20, 6, 4, 'lamp2', 1).rect(72, Y + 20, 5, 1, 'lamp3').set(73, Y + 21, 'lamp4');
    p.rect(73, Y + 23, 4, 1, 'lamp1');
    p.rect(1, Y + 20, 3, 4, 'red1').rect(1, Y + 20, 2, 2, 'red3');
  }, 'ink');
  radkasten(s, 16.5, AH - 7.5, 8.5);
  radkasten(s, 62.5, AH - 7.5, 8.5);
  rad(s, 10, AH - 14, phase);
  rad(s, 56, AH - 14, phase);
  for (const bx of [0, 74]) {                                             // Stoßstangen
    s.part((p) => p.rrect(bx, Y + 28, 6, 4, 'steel2', 1).rect(bx + 1, Y + 28, 4, 1, 'steel4')
      .rect(bx, Y + 31, 6, 1, 'steel1'), 'steel0');
  }
  return s;
}
function autoNacht() {
  const s = new Sprite(80, AH);
  autoFenster(s, 2, true);
  return s;
}
function kopf(klein) {
  const s = new Sprite(10, 10);
  if (klein) {                                  // Kind: 4×4 ab wy+1
    s.part((p) => {
      p.rrect(1, 3, 6, 6, 'skin2', 1).rect(1, 3, 2, 1, 'skin3');
      p.rect(1, 2, 6, 2, 'hairBrown2').set(1, 4, 'hairBrown2').set(2, 2, 'hairBrown3');
      p.eye(4, 5, { w: 2, h: 2 }).set(6, 7, 'cheek');
    }, 'skin0');
  } else {                                      // Erwachsene: 5×5
    s.part((p) => {
      p.rrect(1, 2, 8, 7, 'skin2', 1).rect(1, 4, 1, 4, 'skin3');
      p.rrect(1, 1, 8, 3, 'hairBrown2', 1).rect(1, 3, 2, 2, 'hairBrown2').rect(2, 1, 3, 1, 'hairBrown3');
      p.rect(6, 4, 3, 1, 'hairBrown1');
      p.eye(6, 5, { w: 2, h: 2 }).set(8, 7, 'cheek');
    }, 'skin0');
  }
  return s;
}
const DRECK = [[4, 13], [12, 12], [30, 14], [34, 11], [24, 13]];
function schmutz(n) {
  const s = new Sprite(80, AH);
  for (let i = 0; i < n; i++) {
    const x = DRECK[i][0] * 2, y = DRECK[i][1] * 2 + 2;
    s.rect(x, y, 4, 3, 'soil2').rect(x - 1, y + 1, 6, 1, 'soil2').set(x + 4, y, 'soil2');
    s.set(x, y, 'soil3').set(x + 1, y, 'soil3').set(x + 3, y + 2, 'soil1').set(x + 4, y + 1, 'soil1');
    s.set(x + 6, y - 1, 'soil2').set(x - 2, y + 3, 'soil2').set(x + 2, y + 3, 'soil1');
  }
  return s;
}
const SCHAUM = [[3, 10], [12, 9], [22, 10], [31, 11]];
function schaum() {
  const s = new Sprite(80, AH);
  for (const [lx, ly] of SCHAUM) {
    const x = lx * 2, y = ly * 2 + 2;
    s.part((p) => {
      p.ellipse(x + 3, y + 3, 3, 2.5, 'white').ellipse(x + 7, y + 2.5, 3, 3, 'white').ellipse(x + 6, y + 5, 4, 1.5, 'white');
      p.rect(x + 2, y + 5, 7, 1, 'sky3').set(x + 9, y + 3, 'sky3');
      p.set(x + 5, y + 1, 'glint');
    }, 'glass1');
    s.set(x + 9, y - 3, 'glass1').set(x + 8, y - 2, 'glass1').set(x + 10, y - 2, 'glass1').set(x + 9, y - 1, 'glass1')
      .set(x + 9, y - 2, 'white');                                          // Bläschen darüber
  }
  return s;
}
function glanz(g) {
  const s = new Sprite(80, AH);
  const a = g ? [6, 10] : [31, 10], b = g ? [22, 2] : [14, 2];
  s.sparkle(a[0] * 2 + 1, a[1] * 2 + 3, 'glint', 2, 'lamp4');
  s.sparkle(b[0] * 2 + 1, b[1] * 2 + 3, 'glint', 1, 'lamp4');
  return s;
}
function lichtAus() {
  const s = new Sprite(80, AH);
  s.rrect(72, 22, 6, 4, 'steel3', 1).rect(72, 22, 5, 1, 'steel4').rect(73, 25, 4, 1, 'steel2');
  return s;
}

// ------------------------------------------------------------------ Garage 44×36 → 88×72
function garage(n, { mitAuto = false, licht = false } = {}) {
  const s = new Sprite(88, 72);
  if (licht) {
    s.rrect(38, 14, 12, 4, 'lamp2', 1).rect(39, 14, 10, 1, 'lamp4').rect(39, 17, 10, 1, 'lamp1');
    return s;
  }
  const dh = [24, 16, 8, 0][n];
  // Innenraum (Rückwand mit Brettern, Regal mit Dosen, Reifen an der Wand, Boden)
  s.rect(4, 24, 80, 48, IN[1]);
  for (let x = 12; x < 84; x += 12) s.rect(x, 24, 1, 46, IN[0]);
  s.rect(4, 24, 80, 2, IN[0]);
  if (!mitAuto) {
    s.rect(12, 38, 20, 2, IN[2]).rect(12, 38, 20, 1, IN[3]);
    s.part((p) => p.rect(15, 33, 4, 5, 'teal2').rect(15, 33, 4, 1, 'teal3').rect(18, 34, 1, 4, 'teal1'), 'teal0');
    s.part((p) => p.rect(22, 34, 5, 4, 'yellow2').rect(22, 34, 5, 1, 'yellow3').rect(26, 35, 1, 3, 'yellow1'), 'yellow0');
    s.circle(66.5, 33.5, 5.5, 'charcoal0').circle(66.5, 33.5, 4.5, 'charcoal2');
    s.rect(63, 29, 3, 1, 'charcoal4').set(62, 30, 'charcoal3');
    s.circle(66.5, 33.5, 2, IN[0]);
  }
  s.rect(4, 68, 80, 4, IN[2]).rect(4, 68, 80, 1, IN[3]).rect(4, 71, 80, 1, IN[1]);
  if (mitAuto) s.rect(4, 32, 80, 40, null);
  // Rolltor
  if (dh > 0) {
    const bot = 24 + 2 * dh;
    for (let y = 24; y < bot; y++) {
      const k = (y - 24) % 6;
      s.rect(4, y, 80, 1, ['steel4', 'steel3', 'steel3', 'steel3', 'steel2', 'steel1'][k]);
    }
    s.rect(4, 24, 80, 1, 'steel2');
    s.rect(82, 24, 2, bot - 24, 'steel2');
    s.rect(4, bot - 2, 80, 1, 'steel1').rect(4, bot - 1, 80, 1, 'ink');
    if (dh > 6) s.rect(38, 2 * dh + 18, 12, 2, 'steel1').rect(38, 2 * dh + 19, 12, 1, 'steel0');
  } else {
    s.rect(4, 24, 80, 1, 'steel1').rect(4, 25, 80, 1, 'steel0');
  }
  // Pfosten
  s.rect(0, 12, 1, 60, 'ink').rect(1, 12, 1, 60, 'wood3').rect(2, 12, 1, 60, 'wood2').rect(3, 12, 1, 60, 'wood1');
  s.rect(84, 12, 1, 60, 'wood3').rect(85, 12, 1, 60, 'wood2').rect(86, 12, 1, 60, 'wood1').rect(87, 12, 1, 60, 'ink');
  // Sturz aus Holz mit Lampe
  s.rect(4, 12, 80, 10, WOOD[2]).rect(4, 12, 80, 1, WOOD[3]).rect(4, 16, 80, 1, WOOD[1]).rect(4, 17, 80, 1, WOOD[3]);
  s.rect(4, 21, 80, 1, WOOD[1]).rect(4, 22, 80, 1, WOOD[0]).rect(0, 23, 88, 1, 'ink');
  for (const [x, y] of [[10, 14], [26, 19], [58, 14], [72, 19]]) s.rect(x, y, 5, 1, WOOD[1]);
  s.part((p) => {
    p.rrect(38, 14, 12, 4, 'steel3', 1).rect(39, 14, 10, 1, 'steel4').rect(39, 17, 10, 1, 'steel2');
  }, 'steel0');
  s.rect(43, 12, 2, 1, 'steel1');
  // Dachkante mit Ziegelbögen
  s.part((p) => {
    p.rect(1, 1, 86, 10, 'coral1');
    p.rect(1, 1, 86, 2, 'coral2').rect(3, 1, 20, 1, 'coral3');
    for (let x = 1; x < 87; x += 8) {
      p.rect(x, 3, 1, 6, 'coral0');
      p.rect(x + 1, 8, 6, 1, 'coral0').rect(x + 2, 9, 4, 1, 'coral0');
      p.rect(x + 1, 3, 2, 1, 'coral2');
    }
    p.rect(1, 10, 86, 1, 'roof1');
  }, 'ink');
  return s;
}

// ------------------------------------------------------------------ Bus 64×32 → 128×64
const Y_ = RAMPS.yellow;
function busFenster(s, offen, nacht) {
  for (let i = 0; i < 4; i++) {
    const x = 8 + i * 20;
    scheibe(s, (g, c) => g.rrect(x, 10, 16, 14, c, 1), { nacht, punkt: nacht && i === 1 ? [x + 3, 13, 'lamp2'] : null });
  }
  scheibe(s, (g, c) => g.rrect(114, 8, 12, 18, c, 1), { nacht });
  if (!offen) {
    scheibe(s, (g, c) => g.rect(95, 14, 4, 12, c), { nacht });
    scheibe(s, (g, c) => g.rect(101, 14, 4, 12, c), { nacht });
  }
  // Fahrer (Mütze, Gesicht, Jacke) sitzt hinter der Frontscheibe
  s.part((p) => {
    p.rect(116, 22, 9, 4, 'blue2').rect(116, 22, 9, 1, 'blue3');
    p.rrect(116, 15, 8, 7, 'skinTan2', 1).rect(116, 16, 1, 4, 'skinTan3');
    p.eye(121, 17, { w: 2, h: 2 }).set(123, 20, 'cheek');
    p.rrect(116, 11, 8, 5, 'blue2', 1).rect(117, 11, 5, 1, 'blue3').rect(122, 15, 4, 1, 'blue1');
  }, 'skinTan0');
  // Rahmen der Frontscheibe wieder darüber
  s.rect(126, 8, 1, 18, Y_[1]);
}
function bus({ offen = false, phase = 0 } = {}) {
  const s = new Sprite(128, 64);
  s.part((p) => {
    p.rrect(1, 1, 126, 53, Y_[2], 3);
    p.shadeShape(Y_[2], Y_, { depth: 2, highlight: 1 });
    p.rect(4, 2, 118, 2, Y_[3]).rect(8, 2, 14, 1, Y_[4]);
    p.rect(1, 36, 126, 4, 'orange2').rect(1, 36, 126, 1, 'orange3').rect(1, 39, 126, 1, 'orange1');
    p.rect(1, 50, 126, 3, Y_[1]).rect(1, 47, 126, 1, Y_[3]);
    for (let i = 0; i < 4; i++) p.rrect(7 + i * 20, 9, 18, 16, Y_[1], 1);
    p.rrect(113, 7, 14, 20, Y_[1], 1);
    // Tür
    p.rect(92, 10, 16, 44, 'ink');
    if (offen) {
      p.rect(93, 11, 14, 43, IN[1]).rect(93, 11, 14, 2, IN[0]);
      p.rect(95, 14, 2, 30, 'steel3').rect(96, 14, 1, 30, 'steel2');
      p.rect(93, 46, 14, 2, 'steel2').rect(93, 46, 14, 1, 'steel3').rect(93, 50, 14, 4, IN[0]);
    } else {
      p.rect(93, 11, 14, 42, Y_[1]).rect(93, 11, 14, 1, Y_[2]).rect(99, 11, 2, 42, Y_[0]);
      p.rect(94, 30, 4, 1, Y_[2]).rect(102, 30, 4, 1, Y_[2]);
    }
    busFenster(p, offen, false);
    p.rrect(121, 38, 5, 6, 'lamp2', 1).rect(121, 38, 4, 1, 'lamp4').rect(122, 43, 3, 1, 'lamp1');
    p.rect(2, 38, 2, 6, 'red2').set(2, 38, 'red3');
  }, 'ink');
  radkasten(s, 24.5, 56.5, 8.5);
  radkasten(s, 100.5, 56.5, 8.5);
  rad(s, 18, 50, phase);
  rad(s, 94, 50, phase);
  for (const bx of [0, 120]) {
    s.part((p) => p.rrect(bx, 49, 8, 4, 'steel2', 1).rect(bx + 1, 49, 6, 1, 'steel4').rect(bx, 52, 8, 1, 'steel1'), 'steel0');
  }
  return s;
}
function busNacht(offen) {
  const s = new Sprite(128, 64);
  busFenster(s, offen, true);
  return s;
}

// ------------------------------------------------------------------ Haltestelle 10×30 → 20×60
function haltestelle() {
  const s = new Sprite(20, 60);
  s.part((p) => p.rect(3, 43, 14, 2, WOOD[2]).rect(3, 43, 14, 1, WOOD[3]).set(4, 43, WOOD[4]), 'ink');
  for (const lx of [4, 14]) s.rect(lx, 46, 1, 14, WOOD[2]).rect(lx + 1, 46, 1, 14, WOOD[1]);
  s.rect(8, 14, 1, 46, 'steel3').rect(9, 14, 2, 46, 'steel2').rect(11, 14, 1, 46, 'steel1');
  s.rect(8, 59, 4, 1, 'steel0');
  s.part((p) => {
    p.rrect(1, 1, 18, 14, 'green2', 2);
    p.shadeShape('green2', RAMPS.green, { depth: 1, highlight: 1 });
    p.rrect(3, 3, 14, 10, 'green3', 1);
    p.rrect(4, 4, 12, 6, Y_[2], 1).rect(5, 4, 10, 1, Y_[3]).rect(4, 9, 12, 1, Y_[1]);
    p.rect(6, 5, 2, 2, 'glass2').rect(9, 5, 2, 2, 'glass2').rect(12, 5, 2, 2, 'glass2');
    p.rect(6, 10, 2, 2, 'charcoal2').rect(12, 10, 2, 2, 'charcoal2');
    p.set(3, 2, 'green4');
  }, 'ink');
  return s;
}

// ------------------------------------------------------------------ Kinderfahrzeuge
function fahrrad(R, phase = 0) {
  const s = new Sprite(32, 24);
  radSpeiche(s, 0, 10, phase);
  radSpeiche(s, 18, 10, phase);
  const t = (x0, y0, x1, y1, c1, c2) => { s.line(x0, y0, x1, y1, c1); s.line(x0, y0 + 1, x1, y1 + 1, c2); };
  t(7, 16, 14, 16, R[1], R[0]);                                  // Kettenstrebe
  t(12, 8, 22, 8, R[3], R[2]);                                   // Oberrohr
  t(21, 9, 14, 16, R[2], R[1]);                                  // Unterrohr
  s.rect(10, 5, 1, 12, R[3]).rect(11, 5, 1, 12, R[1]);           // Sattelrohr
  s.line(10, 7, 7, 15, R[1]);                                    // Sitzstrebe
  s.rect(22, 3, 1, 8, R[3]).rect(23, 3, 1, 8, R[1]);             // Steuerrohr
  s.line(23, 11, 25, 16, R[2]).line(22, 11, 24, 16, R[1]);       // Gabel
  s.circle(14.5, 17.5, 2, 'steel2').set(14, 17, 'steel4');       // Kettenblatt
  s.rect(15, 19, 1, 2, 'charcoal2').rect(13, 21, 5, 1, 'charcoal3');
  s.rect(6, 2, 8, 2, 'charcoal2').rect(6, 2, 7, 1, 'charcoal3').set(7, 2, 'charcoal4').rect(8, 4, 4, 1, 'charcoal1');
  s.rect(10, 4, 2, 1, 'steel1');
  s.line(20, 0, 26, 1, 'charcoal3').line(20, 1, 26, 2, 'charcoal1');   // Lenker
  s.rect(22, 2, 2, 1, 'steel1');
  s.rect(19, 0, 2, 2, R[2]);
  s.rect(26, 3, 2, 2, Y_[2]).set(26, 3, Y_[4]);                  // Lampe
  return s;
}
function dreirad(R, phase = 0) {
  const s = new Sprite(24, 20);
  rad(s, 10, 6, phase, R);
  radKlein(s, 0, 12, phase);
  s.rect(16, 2, 1, 10, R[3]).rect(17, 2, 1, 10, R[1]);          // Gabel bis zur Nabe
  s.part((p) => p.rrect(4, 12, 12, 4, R[2], 1).rect(5, 12, 10, 1, R[3]).set(5, 12, R[4]).rect(5, 15, 10, 1, R[1]), R[0]);
  s.rect(6, 8, 1, 4, R[3]).rect(7, 8, 1, 4, R[1]);              // Sattelstütze
  s.rect(2, 6, 8, 2, 'charcoal2').rect(2, 6, 7, 1, 'charcoal3').set(3, 6, 'charcoal4');
  s.rect(14, 0, 8, 2, 'charcoal2').rect(14, 0, 7, 1, 'charcoal3');   // Lenker
  s.rect(14, 0, 2, 2, R[2]);
  s.rect(20, 2, 2, 2, Y_[2]).set(20, 2, Y_[4]);                  // Klingel
  const k = [[19, 14], [18, 15], [15, 15], [15, 10]][phase % 4];   // Kurbel mit Pedal dreht mit
  s.line(16.5, 12.5, k[0], k[1], 'steel1');
  s.rect(k[0] - 1, k[1], 3, 1, 'charcoal3');
  return s;
}
function roller(R) {
  const s = new Sprite(20, 28);
  radKlein(s, 0, 20, 0);
  radKlein(s, 12, 20, 1);
  s.rect(16, 2, 1, 18, 'steel3').rect(17, 2, 1, 18, 'steel1');
  s.part((p) => p.rect(1, 19, 16, 2, R[2]).rect(1, 19, 16, 1, R[3]).set(2, 19, R[4]).rect(14, 18, 3, 1, R[2]), 'ink');
  s.rect(12, 0, 8, 2, 'charcoal2').rect(12, 0, 8, 1, 'charcoal3');
  s.rect(12, 2, 2, 2, R[2]).set(12, 2, R[3]).rect(18, 2, 2, 2, R[2]).set(18, 2, R[3]);
  return s;
}
function bobbycar(R) {
  const s = new Sprite(24, 20);
  s.rect(16, 0, 1, 6, 'steel3').rect(17, 0, 1, 6, 'steel1');
  s.part((p) => {
    p.rrect(1, 6, 22, 8, R[2], 2);
    p.rrect(1, 3, 4, 5, R[2], 1);                                // Rückenlehne
    p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
    p.rect(5, 6, 8, 2, R[1]).rect(5, 8, 8, 1, R[0]);            // Sitzmulde
    p.rect(14, 6, 8, 1, R[3]).set(15, 6, R[4]);
    p.rrect(20, 8, 2, 2, 'lamp2', 0).set(20, 8, 'lamp4');
  }, 'ink');
  s.rect(13, 0, 8, 2, 'charcoal2').rect(14, 0, 6, 1, 'charcoal3');
  radKlein(s, 2, 12, 0);
  radKlein(s, 14, 12, 0);
  return s;
}

// ------------------------------------------------------------------ Kleinkram
function luftpumpe(gedrueckt) {
  const s = new Sprite(20, 24);
  const U = gedrueckt ? 6 : 0;
  s.rect(9, 2 + U, 1, 7, 'steel3').rect(10, 2 + U, 1, 7, 'steel1');                 // Kolbenstange
  s.part((p) => {
    p.rect(7, 9, 6, 13, 'red2');
    p.rect(7, 9, 1, 13, 'red3').rect(8, 9, 1, 13, 'red4').rect(11, 9, 1, 13, 'red1').rect(12, 9, 1, 13, 'red1');
    p.rect(7, 9, 6, 2, 'steel2').rect(7, 9, 6, 1, 'steel3');
    p.rect(8, 13, 4, 4, 'porcelain1').rect(9, 14, 2, 2, 'porcelain3').set(10, 14, 'red1');
  }, 'ink');
  s.part((p) => p.rect(3, 1 + U, 14, 3, 'charcoal3').rect(3, 1 + U, 13, 1, 'charcoal4').rect(4, 3 + U, 13, 1, 'charcoal2'), 'ink');
  s.part((p) => p.rect(2, 22, 16, 1, 'charcoal3').rect(2, 23, 16, 1, 'charcoal2').set(3, 22, 'charcoal4'), 'ink');
  s.rect(13, 19, 4, 2, 'charcoal2').rect(13, 19, 4, 1, 'charcoal3');                 // Schlauch
  s.rect(17, 15, 2, 6, 'charcoal2').rect(17, 15, 1, 6, 'charcoal3').rect(17, 14, 2, 1, 'steel2');
  return s;
}
function waschzeug(f) {
  const s = new Sprite(26, 20);
  s.part((p) => p.line(4, 13, 7, 10, 'green1').line(5, 13, 8, 10, 'green2').rrect(0, 13, 6, 3, 'green2', 1)
    .rect(1, 13, 4, 1, 'green3').set(1, 13, 'green4'), 'green0');
  s.rect(1, 17, 1, 2, 'cream1').rect(3, 17, 1, 2, 'cream1').rect(5, 17, 1, 2, 'cream1');   // Borsten
  s.part((p) => {
    p.poly([[5, 9], [23, 9], [22, 19], [6, 19]], 'blue2');
    p.shadeShape('blue2', RAMPS.blue, { depth: 1, highlight: 1 });
    p.rect(5, 9, 18, 1, 'blue3').set(6, 9, 'blue4');
    p.rect(6, 13, 16, 2, 'blue3').rect(7, 13, 3, 1, 'blue4');
    p.rect(5, 7, 18, 2, 'water3').rect(6, 7, 6, 1, 'water4');
  }, 'ink');
  s.part((p) => p.ellipse(7, 6.5, 2.5, 1.5, 'white').ellipse(20, 6, 2.5, 2, 'white').set(19, 5, 'glint'), 'glass1');
  s.part((p) => {
    p.rrect(9, 2, 9, 5, 'yellow2', 1).rect(10, 2, 7, 1, 'yellow3').set(10, 2, 'fire4');
    p.set(12, 4, 'yellow1').set(15, 3, 'yellow1').set(14, 5, 'yellow1').rect(16, 5, 2, 1, 'orange2');
  }, 'yellow0');
  const [bx, by] = f ? [21, 2] : [19, 0];
  s.set(bx + 1, by, 'glass1').set(bx, by + 1, 'glass1').set(bx + 2, by + 1, 'glass1').set(bx + 1, by + 2, 'glass1')
    .set(bx + 1, by + 1, 'white');
  return s;
}
function farbeimer(R) {
  const s = new Sprite(20, 20);
  s.rect(5, 0, 10, 1, 'steel1').rect(3, 1, 2, 1, 'steel1').rect(15, 1, 2, 1, 'steel1');
  s.rect(2, 2, 1, 3, 'steel1').rect(17, 2, 1, 3, 'steel1');
  s.part((p) => {
    p.rect(3, 5, 14, 14, 'steel3');
    p.rect(3, 5, 1, 14, 'steel4').rect(15, 5, 2, 14, 'steel2').rect(16, 6, 1, 13, 'steel1');
    p.rect(3, 5, 14, 1, 'steel2').rect(3, 18, 14, 1, 'steel1');
    p.rect(4, 6, 12, 2, R[2]).rect(4, 6, 12, 1, R[3]).set(5, 6, R[4]);         // Farbe am Rand
    p.rect(6, 8, 2, 2, R[2]).set(7, 9, R[1]);                                    // Tropfen
    p.rect(3, 11, 14, 5, R[2]).rect(3, 11, 14, 1, R[3]).rect(3, 15, 14, 1, R[1]).rect(15, 12, 2, 3, R[1]);
    p.rect(4, 12, 2, 1, R[4]);
  }, 'ink');
  return s;
}
function schwammItem() {
  const s = new Sprite(10, 8);
  s.part((p) => {
    p.rrect(1, 1, 8, 6, 'yellow2', 1).rect(2, 1, 6, 1, 'yellow3').set(2, 1, 'fire4');
    p.set(3, 3, 'yellow1').set(6, 2, 'yellow1').set(4, 5, 'yellow1').rect(7, 5, 2, 1, 'orange2');
  }, 'yellow0');
  return s;
}
function eimerItem() {
  const s = new Sprite(10, 12);
  s.rect(3, 1, 4, 1, 'steel1').set(2, 2, 'steel1').set(7, 2, 'steel1');
  s.part((p) => {
    p.rect(2, 4, 6, 7, 'steel3').rect(2, 4, 1, 7, 'steel4').rect(7, 4, 1, 7, 'steel1');
    p.rect(2, 4, 6, 2, 'blue2').rect(2, 4, 6, 1, 'blue3');
  }, 'ink');
  return s;
}

// ------------------------------------------------------------------ Partikel (Pivot oben links)
function abgas(n) {
  const s = new Sprite(6, 4);                    // beide Frames gleich groß (Tag, Vertrag 14); 0 bleibt links
  s.rect(1, 0, 2, 4, 'porcelain2').rect(0, 1, 4, 2, 'porcelain2').set(1, 0, 'porcelain3').rect(2, 3, 2, 1, 'porcelain1');
  if (n) s.rect(4, 0, 2, 2, 'porcelain2').set(5, 1, 'porcelain1');
  return s;
}
function schaumP() {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 4, 'white').rect(0, 1, 4, 2, 'white').set(1, 1, 'glint').rect(2, 2, 2, 1, 'sky3').set(2, 3, 'sky3');
  return s;
}
function tropfen() {
  const s = new Sprite(3, 5);
  s.set(1, 0, 'water3').set(1, 1, 'water2').rect(0, 2, 3, 2, 'water2').set(0, 2, 'water4').set(2, 3, 'water1').set(1, 4, 'water1');
  return s;
}
function luft() {
  const s = new Sprite(4, 2);
  s.rect(0, 0, 2, 2, 'white').rect(2, 0, 2, 2, 'sky3').set(0, 0, 'glint');
  return s;
}
function klecks(R) {
  const s = new Sprite(4, 4);
  s.rect(1, 0, 2, 4, R[2]).rect(0, 1, 4, 2, R[2]).set(1, 1, R[4]).set(1, 0, R[3]).rect(2, 3, 1, 1, R[1]).set(3, 2, R[1]);
  return s;
}

// ------------------------------------------------------------------ Symbole 7×7 → 14×14
function iconAuto() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(4, 3, 6, 5, 'red2', 1).rrect(1, 6, 12, 4, 'red2', 1);
    p.rect(2, 6, 3, 1, 'red3').rect(9, 6, 3, 1, 'red3').rect(5, 3, 4, 1, 'red3').rect(1, 9, 12, 1, 'red1');
    p.rect(5, 4, 2, 2, 'glass2').rect(8, 4, 1, 2, 'glass2').set(5, 4, 'glass4');
  }, 'ink');
  for (const x of [2, 8]) s.rect(x, 10, 4, 3, 'ink').rect(x + 1, 10, 2, 2, 'charcoal3').set(x + 1, 10, 'steel3');
  return s;
}
function iconBus() {
  const s = new Sprite(14, 14);
  s.part((p) => {
    p.rrect(1, 2, 12, 8, 'yellow2', 1).rect(2, 2, 10, 1, 'yellow3').rect(1, 8, 12, 1, 'orange2').rect(1, 9, 12, 1, 'yellow1');
    for (const x of [2, 5, 8]) p.rect(x, 4, 2, 3, 'glass2').set(x, 4, 'glass4');
    p.rect(11, 4, 2, 3, 'glass2');
  }, 'ink');
  for (const x of [2, 8]) s.rect(x, 10, 4, 3, 'ink').rect(x + 1, 10, 2, 2, 'charcoal3').set(x + 1, 10, 'steel3');
  return s;
}
function iconTour() {
  const s = new Sprite(14, 14);
  for (const [x, y] of [[6, 0], [7, 0], [10, 1], [12, 3], [13, 6], [13, 7], [12, 10], [10, 12], [6, 13], [7, 13], [3, 12], [1, 10], [0, 6], [0, 7], [1, 3], [3, 1]]) {
    s.set(x, y, 'green2');
  }
  s.set(10, 1, 'green1').set(11, 1, 'green1').set(10, 0, 'green1');
  s.part((p) => {
    p.poly([[3, 7], [7, 3], [11, 7]], 'roof2').rect(6, 4, 2, 1, 'roof3');
    p.rect(4, 7, 6, 4, 'wallOut').rect(4, 7, 6, 1, 'wallOutDark').rect(6, 8, 2, 3, 'wood1');
  }, 'ink');
  return s;
}

// ------------------------------------------------------------------ Fahrt-Szene
function huegel(nacht) {
  const s = new Sprite(128, 36);
  const [a, b, c] = nacht ? ['teal0', 'green0', 'teal1'] : ['green3', 'green2', 'green4'];
  s.rrect(0, 20, 128, 16, a, 2).rrect(20, 8, 88, 14, a, 3).rrect(44, 0, 40, 10, a, 3);
  s.rect(46, 1, 20, 1, c).rect(22, 9, 18, 1, c).rect(2, 21, 14, 1, c);
  s.dither(0, 32, 128, 2, b, { only: a }).rect(0, 34, 128, 2, b);
  return s;
}
function baum() {
  const s = new Sprite(20, 42);
  s.rect(8, 22, 4, 20, WOOD[1]).rect(8, 22, 1, 20, WOOD[2]).rect(11, 22, 1, 20, WOOD[0]);
  s.part((p) => {
    p.ellipse(10, 12, 9.5, 9, 'green2').ellipse(10, 3, 5, 3, 'green2');
    p.shadeEllipse(10, 11, 9, 9, RAMPS.green, { min: 1 });
    p.rect(5, 6, 3, 1, 'green4').set(15, 15, 'green1');
  }, 'green0');
  return s;
}
function schild() {
  const s = new Sprite(30, 58);
  s.rect(12, 30, 2, 28, 'steel2').rect(14, 30, 2, 28, 'steel1');
  s.part((p) => p.rect(1, 1, 28, 28, 'cream3').rect(1, 1, 28, 1, 'white').rect(1, 27, 28, 2, 'cream1').rect(27, 1, 2, 28, 'cream1'), 'ink');
  return s;
}

// ------------------------------------------------------------------ Blatt
// SheetBuilder lässt keine ':' im Namen zu, plan/04 §2.3 verlangt aber die Typ-Id samt Präfix:
// mit Platzhalter hinzufügen, dann den echten Namen eintragen (wie in den anderen Packs).
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    super.add(name.replace(/:/g, '__'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sh = new Blatt(ID);
const BL = { x: 0, y: AH };
for (let n = 0; n < 4; n++) sh.add(`${ID}:garage.tor.${n}`, garage(n), { tag: `${ID}:garage.tor`, logical: [44, 36] });
for (let n = 0; n < 4; n++) sh.add(`${ID}:garage.mitauto.${n}`, garage(n, { mitAuto: true }), { tag: `${ID}:garage.mitauto`, logical: [44, 36] });
sh.add(`${ID}:garage.licht`, garage(0, { licht: true }), { logical: [44, 36] });
for (const [name, R] of FARBEN) {
  sh.add(`${ID}:auto.${name}`, auto(R), { pivot: BL });
  for (let k = 0; k < 4; k++) {
    sh.add(`${ID}:auto.${name}.fahrt.${k}`, auto(R, { bob: k % 2, phase: k }), { tag: `${ID}:auto.${name}.fahrt`, duration: 120, pivot: BL });
  }
}
sh.add(`${ID}:auto.nacht`, autoNacht(), { pivot: BL });
sh.add(`${ID}:auto.kopf.gross`, kopf(false), { pivot: { x: 0, y: 0 } });
sh.add(`${ID}:auto.kopf.klein`, kopf(true), { pivot: { x: 0, y: 0 } });
for (let n = 1; n <= 4; n++) sh.add(`${ID}:auto.schmutz.${n}`, schmutz(n + 1), { pivot: BL });
sh.add(`${ID}:auto.schaum`, schaum(), { pivot: BL });
for (let g = 0; g < 2; g++) sh.add(`${ID}:auto.glanz.${g}`, glanz(g), { tag: `${ID}:auto.glanz`, duration: 500, pivot: BL });
sh.add(`${ID}:auto.licht.aus`, lichtAus(), { pivot: BL });
sh.add(`${ID}:haltestelle`, haltestelle(), { logical: [10, 30] });
sh.add(`${ID}:haltestelle.bus`, bus());
sh.add(`${ID}:haltestelle.bus.offen`, bus({ offen: true }));
for (let k = 0; k < 4; k++) sh.add(`${ID}:haltestelle.bus.fahrt.${k}`, bus({ phase: k }), { tag: `${ID}:haltestelle.bus.fahrt`, duration: 120 });
sh.add(`${ID}:haltestelle.bus.nacht`, busNacht(false));
sh.add(`${ID}:haltestelle.bus.offen.nacht`, busNacht(true));
for (const [name, R] of FARBEN) {
  sh.add(`${ID}:fahrrad.${name}`, fahrrad(R), { logical: [16, 12] });
  for (let k = 0; k < 4; k++) sh.add(`${ID}:fahrrad.${name}.fahrt.${k}`, fahrrad(R, k), { tag: `${ID}:fahrrad.${name}.fahrt`, duration: 120, logical: [16, 12] });
}
for (const [name, R] of FARBEN) {
  sh.add(`${ID}:dreirad.${name}`, dreirad(R), { logical: [12, 10] });
  for (let k = 0; k < 4; k++) sh.add(`${ID}:dreirad.${name}.fahrt.${k}`, dreirad(R, k), { tag: `${ID}:dreirad.${name}.fahrt`, duration: 120, logical: [12, 10] });
}
for (const [name, R] of FARBEN) sh.add(`${ID}:roller.${name}`, roller(R), { logical: [10, 14] });
for (const [name, R] of FARBEN) sh.add(`${ID}:bobbycar.${name}`, bobbycar(R), { logical: [12, 10] });
sh.add(`${ID}:luftpumpe`, luftpumpe(false), { logical: [10, 12] });
sh.add(`${ID}:luftpumpe.gedrueckt`, luftpumpe(true), { logical: [10, 12] });
for (let f = 0; f < 2; f++) sh.add(`${ID}:waschzeug.${f}`, waschzeug(f), { tag: `${ID}:waschzeug`, duration: 500, pivot: { x: 2, y: 20 } });
for (const [name, R] of FARBEN) sh.add(`${ID}:farbeimer.${name}`, farbeimer(R), { logical: [10, 10] });
sh.add(`item.${ID}:schwamm`, schwammItem(), { pivot: { x: 5, y: 5 } });
sh.add(`item.${ID}:farbeimer`, eimerItem(), { pivot: { x: 5, y: 5 } });
const OL = { x: 0, y: 0 };
for (let n = 0; n < 2; n++) sh.add(`p.${ID}:abgas.${n}`, abgas(n), { tag: `p.${ID}:abgas`, duration: 400, pivot: OL });
sh.add(`p.${ID}:schaum`, schaumP(), { pivot: OL });
sh.add(`p.${ID}:tropfen`, tropfen(), { pivot: OL });
sh.add(`p.${ID}:luft`, luft(), { pivot: OL });
for (const [name, R] of FARBEN) sh.add(`p.${ID}:farbklecks.${name}`, klecks(R), { pivot: OL });
sh.add(`icon.${ID}:auto`, iconAuto());
sh.add(`icon.${ID}:bus`, iconBus());
sh.add(`icon.${ID}:spritztour`, iconTour());
sh.add(`${ID}:szene.huegel`, huegel(false));
sh.add(`${ID}:szene.huegel.nacht`, huegel(true));
sh.add(`${ID}:szene.baum`, baum());
sh.add(`${ID}:szene.schild`, schild());

sh.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sh.preview();
