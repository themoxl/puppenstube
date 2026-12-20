// HD-Objektblatt des Packs „Ausflug“ (plan/04, H2 Teil 1): alle Typen, Zustände, Teile, Hand-Dinge,
// Pose-Overlays, Symbole, Partikel und Sticker. Die Ortskulisse (ort.ausflug) zeichnet ort-*.mjs.
// Start: node src/packs/23-ausflug/art-src/ausflug.mjs [--vorschau]  -> art/ausflug.png + .json
//
// Maßstab 2× (1 logischer px = 2 Sprite-px). Ohne Pivot gilt unten links = (x, y+h) des Typs.
// Ragt ein Bild über das Typ-Rechteck hinaus, steht der Pivot dabei (Sprite-px, der auf (x, y+h) fällt).
// Teile (Ente, Fisch, Frosch, Schlitten …) zeichnet die Laufzeit an berechneten Stellen; ihr Pivot ist
// der Bezugspunkt der alten Zeichenfunktion (in Klammern).
//
// Frame-Name                                      Herkunft (Datei: Funktion, Zustand)
// ausflug:heimweg, .winter                         10-dinge zeichneHeimweg (jz winter: Schnee)          16×30
// ausflug:hang                                     zeichneHang, nicht Winter: Grasbüschel              116×64, Pivot (0,128)
// ausflug:hang.winter                              Winter: Kufenspur + Schlitten unten geparkt
// ausflug:hang.winter.leer                         Winter, s.nutzer (Fahrt): nur Spur, Schlitten als Teil
// ausflug:hang.schlitten                           schlitten(sx, sy) während der Fahrt; Pivot = (sx, sy)
// ausflug:hang.schneeball.0-3                      s.ball, ballArt 0: wächst beim Rollen (d 3..6); Pivot (bx, by)
// ausflug:hang.ball.0-1 (Tag)                      ballArt 1: rot-weißer Ball dreht sich (ph)
// ausflug:hang.blaetter.0-1 (Tag)                  ballArt 2: Blätter purzeln (ph)
// ausflug:spielwiese.schneemann.0-4                Winter: s.stufe 0 (Schneehügel) … 4 (fertig)      28×26, Pivot (0,66) für alle
// ausflug:spielwiese.schneemann.huepfen.0-3 (Tag)  stufe 4 + s.wirbel: Hut hüpft (hop 0,1,2,1)
// ausflug:spielwiese.laub.0-3                      Herbst: s.laub 0 (verstreut) … 3 (hoher Haufen)
// ausflug:spielwiese.wirbel.0-3 (Tag)              Herbst, s.wirbel: Blätter wirbeln (Overlay, nur Blätter)
// ausflug:spielwiese.fruehling.0-3                 Frühling: Blumenwiese, s.farbe 0-3
// ausflug:spielwiese.sommer.0-3                    Sommer: höhere Blumen, s.farbe 0-3
// ausflug:spielwiese.falter.<gelb|rosa|blau>.0-1   Schmetterling (s.falter, Render-Hook natur); Pivot = Körper (bx, by)
// ausflug:picknick.<apfel|brot|beeren|kuchen>      zeichnePicknick, s.snack 0-3                         42×12, Pivot (0,30)
// ausflug:picknick.winter.0-1 (Tag)                Winter: blaue Decke, Kakao, Dampf (ph)
// ausflug:drachenkiste.<farbe>[.leer][.winter]     zeichneKiste: s.farbe 0-3 (rot blau gelb lila), Drachen schaut heraus
//                                                  bzw. .leer (s.flieg > 0, Drachen fliegt als Teil), Schnee im Winter  14×16
// ausflug:drache.<farbe>                           drache(cx, top, col): fliegender Drachen (Kiste, Pose); Pivot = (cx, top)
// pose.ausflug:drachen.over.0-3                    Pose drachen overlay: derselbe Drachen je Farbe (Schnur bleibt Code)
// ausflug:drachen_ding.<farbe>                     zeichneDrachenDing: liegender Drachen mit Schnurrolle 16×10
// ausflug:bank, .winter                            zeichneBank (28×11), Pivot (0,40)
// ausflug:bank[.winter].hoernchen.0-2              s.hoernchen: Eichhörnchen schaut heraus (up 1, 3, 5)
// ausflug:laterne.<an|aus|aus.nacht>[.winter]      zeichneLaterne: s.on, night, Schnee                   10×30
// ausflug:schein.laterne.<aussen|weit|mitte|nah|kern>  Render-Hook leuchten: runder Laternenschein (Radius 13 … 4,7
//                                                  logisch, Rand gedithert, Pivot Mitte), Code legt sie mit Alpha übereinander
// ausflug:steg, .winter                            20-teich zeichneSteg (52×12), Pfosten im Wasser, Pivot (0,24)
// ausflug:fisch.0-3                                fisch(x, y, col, froh): Goldfisch, Blau, Grün, Rosa; Pivot (x, y)
// ausflug:teich.0-3 (Tag)                          zeichneTeich: Wasser, Schilf, Glitzern (106×14), Pivot (4,28)
// ausflug:teich.winter                             zugefroren: Eis, Schilf mit Schnee
// ausflug:teich.welle.0-3                          s.welle: Wellenring wird größer; Pivot = Mitte (x+46, y0+4)
// ausflug:ente, .futter, .eis                      ente(x, y, dir, futter) nach rechts (dir<0 = gespiegelt); Pivot (x, y)
// ausflug:kueken, .nick                            kueken(x, y, dir, nick); Pivot (x, y)
// ausflug:seerosen, .links, .rechts, .winter       zeichneSeerosen: ohne Frosch (er springt), Frosch links/rechts, Winter  40×10, Pivot (0,20)
// ausflug:frosch, .sprung                          frosch(x, y, springt); Pivot (x, y)
// fig.beine.<b>.ausflug:sitz.<art>                Pose picknick, charLayer sitzbeine: Schneidersitz (hose|rock|haut|stiefel)
//                                                  statt der Sitzbeine des Kerns; Pivot = (F.bx, F.legTop)
// pose.ausflug:angeln.over.0-1                     zeichneAngel: Rute (0 = auswerfen, 1 = Schnur zum Schwimmer); Pivot = F.handR
// ausflug:schwimmer                                Schwimmer rot-weiß; Pivot = Schnurende (bx, by-2)
// item.ausflug:drachen[.blau|.gelb|.lila]          items drachen (Code: immer rot; Farben aus itemData.farbe); Pivot = Hand
// item.ausflug:strauss                             items strauss (Blumenstrauß); Pivot = Hand
// icon.ausflug:<huegel|schneeball|schlitten|drachen|fisch>   ICONS (7×7) -> 14×14
// p.ausflug:schnee, p.ausflug:blatt.0-2, p.ausflug:tropfen, p.ausflug:krume, p.ausflug:bluete.0-3
//                                                  particles (blatt nach seed: rot orange gelb; bluete: rosa gelb lila rot)
// p.ausflug:gluehwurm                              Render-Hook leuchten: Glühwürmchen
// sticker.ausflug:<fisch0-3|schneemann>[.grau]     Album-Sticker (16×16) bunt und grau
// Bleiben Code: Alpha des Laternenscheins, Drachenschnur, Angelschnur senkrecht, fallendes Laub
// (p.ausflug:blatt), Hügel/Boden/Jahreszeiten-Kulisse (Orts-Agent).
import { Sprite, RAMPS, KEY, hd, contactSheet } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ID = 'ausflug';
const N = (k) => `${ID}:${k}`;

// ------------------------------------------------------------------ Rampen (nur PAL/RAMPS-Töne)
const WOOD = RAMPS.wood, WAL = RAMPS.walnut, BIR = RAMPS.birch, STEEL = RAMPS.steel, GLASS = RAMPS.glass;
const LAMP = RAMPS.lamp, NIGHT = RAMPS.night, LEAF = RAMPS.leaf, GRASS = RAMPS.grass;
const RED = RAMPS.red, BLUE = RAMPS.blue, YEL = RAMPS.yellow, LIL = RAMPS.lilac, PINK = RAMPS.pink;
const ORA = RAMPS.orange, TEAL = RAMPS.teal, GREEN = RAMPS.green, CREAM = RAMPS.cream, ROOF = RAMPS.roof;
const POR = RAMPS.porcelain, CHAR = RAMPS.charcoal;
// Schnee: Grund hellblau-weiß, Schatten lavendelgrau
const SNOW = ['#8e8aa6', '#d3d3e2', '#e2f6ff', '#fffaf2', '#ffffff'];
// Ente: weiß
const DUCK = ['#8e8aa6', '#d3d3e2', '#fffaf2', '#ffffff', '#ffffff'];
// Wasser: Fläche glass1, Tiefe sky0, Glanz glass3/4
const W_TOP = '#e2f6ff', W_BODY = '#8cc2ee', W_DEEP = '#6aa6dc', W_HI = '#ffffff';
// Eis
const I_BODY = '#e2f6ff', I_DEEP = '#bfe8ff', I_HI = '#fffaf2';
// Laubfarben, Blumen, Drachen, Fische (wie FARBEN in 00-pack.js)
const LAUB = [RED, ORA, YEL];
const BLUMEN = [PINK, YEL, LIL, RED];
const DRACHEN = [RED, BLUE, YEL, LIL];
const DNAME = ['rot', 'blau', 'gelb', 'lila'];
const FISCHE = [ORA, TEAL, GRASS, PINK];
// Eichhörnchen (orange-braun)
const SQ = ['#6a2f36', '#b8664a', '#d48a64', '#ecb58e', '#ffe3b4'];
// Holzbrett des Wegweisers (woodLight als Grund)
const BOARD = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#fff8cf'];
// Kufen (woodDark als Grund)
const KUFE = ['#5e3a3c', '#6e4434', '#a8703f', '#c98b55', '#dfa772'];
// Baumstamm (C.brown/walnut)
const LOG = WAL;

const glatt = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ kleine Bausteine

/** Rauten-Drachen in HD: Spitze oben bei (cx, top) (cx = linke der beiden Mittelspalten). */
function kiteShape(p, cx, top, ramp, { tail = true, h = 15, w = 7 } = {}) {
  const mid = top + Math.round(h * 0.36);
  for (let y = top; y < top + h; y++) {
    const hw = y <= mid ? Math.round(((y - top) / (mid - top)) * w) : Math.round(((top + h - 1 - y) / (top + h - 1 - mid)) * w);
    p.rect(cx - hw, y, 2 * hw + 2, 1, ramp[2]);
  }
  // obere linke Hälfte heller (zwei Stofffelder je Seite)
  for (let y = top; y <= mid; y++) for (let x = cx - w; x <= cx; x++) if (p.get(x, y) === ramp[2]) p.set(x, y, ramp[3]);
  for (let y = mid + 1; y < top + h; y++) for (let x = cx + 1; x <= cx + w + 1; x++) if (p.get(x, y) === ramp[2]) p.set(x, y, ramp[1]);
  // Kreuzstäbe
  for (let y = top + 1; y < top + h - 1; y++) if (p.get(cx, y)) p.set(cx, y, ramp[4]);
  for (let x = cx - w + 1; x <= cx + w; x++) if (p.get(x, mid)) p.set(x, mid, ramp[4]);
  p.set(cx - 2, top + 3, '#ffffff');
  return mid;
}

function kiteTail(s, x0, y0, n = 3) {
  // gewellte Schnur mit Schleifen (rosa, orange, rosa)
  const cols = [PINK, ORA, PINK];
  let x = x0, y = y0;
  for (let i = 0; i < n; i++) {
    const dx = i % 2 ? -1 : 1;
    s.set(x, y, STEEL[1]); s.set(x + dx, y + 1, STEEL[1]);
    x += dx; y += 2;
    const c = cols[i % 3];
    s.rect(x - 3, y, 3, 3, c[2]).rect(x + 1, y, 3, 3, c[2]).set(x, y + 1, c[1]);
    s.set(x - 3, y, c[3]).set(x + 1, y, c[3]).set(x - 1, y + 2, c[1]).set(x + 3, y + 2, c[1]).set(x - 3, y + 2, null).set(x + 3, y, null);
    y += 3;
  }
}

/** Fisch 8×4 logisch, schaut nach links, froh (Lächeln). Pivot (2,2) = (x, y) des Codes. */
function fischSprite(ramp) {
  const s = new Sprite(20, 12);
  s.part((p) => {
    // Schwanzflosse (gegabelt)
    p.rect(14, 4, 2, 4, ramp[2]);
    p.rect(16, 2, 2, 3, ramp[2]).rect(16, 7, 2, 3, ramp[2]);
    p.set(17, 1, ramp[2]); p.set(17, 10, ramp[2]);
  }, ramp);
  s.part((p) => {
    p.rrect(2, 2, 13, 8, ramp[2], 3);
    p.rect(7, 1, 4, 1, ramp[2]);                       // Rückenflosse
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.rect(8, 7, 3, 1, ramp[3]);                       // Bauchschimmer
  }, ramp);
  s.eye(4, 4, { w: 2, h: 2 });
  s.set(3, 7, 'eye').set(4, 8, 'eye');                 // Lächeln
  s.set(9, 4, '#ffffff');                              // Schuppen-Glanz (statt P(x+3, y+1) white)
  s.set(10, 5, ramp[4]);
  s.set(12, 5, ramp[1]).set(12, 6, ramp[1]);           // Kiemenbogen
  return s;
}

/** Frosch von vorn; Pivot (12,14) = (x, y) des Codes. */
function froschSprite(springt) {
  const s = new Sprite(26, 18);
  if (springt) {
    s.part((p) => { p.rect(2, 13, 5, 3, GREEN[2]); p.rect(19, 13, 5, 3, GREEN[2]); p.rect(2, 13, 5, 1, GREEN[3]); p.rect(19, 13, 5, 1, GREEN[3]); }, GREEN);
  }
  s.part((p) => {
    p.rrect(6, 7, 14, 9, GREEN[2], 3);
    p.circle(9.5, 6.5, 2.8, GREEN[2]); p.circle(16.5, 6.5, 2.8, GREEN[2]);
    p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 });
    p.rrect(9, 11, 8, 4, GREEN[4], 1);                 // heller Bauch
    p.rect(9, 11, 8, 1, GREEN[3]);
    if (!springt) { p.rect(6, 14, 3, 2, GREEN[1]); p.rect(17, 14, 3, 2, GREEN[1]); }   // Füßchen
  }, GREEN);
  // Augen mit Glanz
  s.rect(8, 5, 3, 3, '#fffaf2').rect(15, 5, 3, 3, '#fffaf2');
  s.eye(9, 5, { w: 2, h: 2 }); s.eye(16, 5, { w: 2, h: 2 });
  s.set(9, 5, '#ffffff'); s.set(16, 5, '#ffffff');
  // Lächeln und Wangen
  s.set(10, 10, GREEN[0]).rect(11, 11, 4, 1, GREEN[0]).set(15, 10, GREEN[0]);
  s.set(8, 9, 'cheek'); s.set(17, 9, 'cheek');
  return s;
}

/** Ente nach rechts; Pivot (10,16) = (x, y) des Codes (Wasserlinie bzw. Eis). */
function enteSprite(futter, eis) {
  const s = new Sprite(28, 20);
  if (eis) s.part((p) => { p.rect(6, 16, 4, 2, ORA[2]); p.rect(12, 16, 4, 2, ORA[2]); p.rect(6, 16, 4, 1, ORA[3]); }, ORA);
  s.part((p) => {
    p.rrect(2, 8, 17, 8, DUCK[2], 3);
    p.rect(1, 6, 3, 4, DUCK[2]);                        // Schwänzchen
    p.shadeShape(DUCK[2], DUCK, { depth: 1, highlight: 0 });
    p.rect(1, 6, 2, 1, DUCK[3]);
  }, DUCK);
  // Flügel
  s.rect(6, 10, 7, 1, DUCK[1]).rect(5, 11, 8, 2, DUCK[1]).rect(6, 13, 6, 1, DUCK[0]).set(13, 12, DUCK[0]).set(4, 12, DUCK[1]);
  s.rect(7, 11, 4, 1, DUCK[2]);
  const ky = futter ? 6 : 2;
  s.part((p) => {
    p.circle(17.5, ky + 3.5, 3.8, DUCK[2]);
    p.shadeShape(DUCK[2], DUCK, { depth: 1, highlight: 0 });
  }, DUCK);
  s.part((p) => { p.rect(22, ky + 4, 4, 2, ORA[2]); p.rect(22, ky + 4, 3, 1, ORA[3]); }, ORA);
  s.eye(19, ky + 2, { w: 2, h: 2 });
  s.set(18, ky + 5, 'cheek');
  return s;
}

/** Küken; Pivot (6,10) = (x, y). */
function kuekenSprite(nick) {
  const s = new Sprite(16, 12);
  const o = nick ? 2 : 0;
  s.part((p) => { p.rrect(2, 5, 9, 5, YEL[2], 2); p.rect(1, 5, 2, 2, YEL[2]); p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 }); }, YEL);
  s.part((p) => { p.circle(9.5, 3.5 + o, 2.6, YEL[2]); p.shadeShape(YEL[2], YEL, { depth: 1, highlight: 1 }); }, YEL);
  s.part((p) => p.rect(12, 3 + o, 2, 2, ORA[2]), ORA);
  s.set(10, 2 + o, 'eye').set(10, 3 + o, 'eye');
  s.rect(4, 7, 3, 1, YEL[1]);
  return s;
}

/** Schlitten (14×6 logisch); Pivot (3,1) = (sx, sy) des Codes. */
function schlittenSprite() {
  const s = new Sprite(34, 16);
  const ox = 3, oy = 1;
  s.part((p) => {
    for (const sx of [ox + 3, ox + 13, ox + 23]) p.rect(sx, oy + 6, 2, 4, KUFE[2]);
    p.rect(ox, oy + 9, 28, 2, KUFE[2]); p.rect(ox, oy + 9, 28, 1, KUFE[3]);
    p.rect(ox - 2, oy + 7, 2, 3, KUFE[2]); p.rect(ox - 3, oy + 4, 2, 4, KUFE[2]); p.set(ox - 3, oy + 4, KUFE[3]);
  }, KUFE);
  s.part((p) => {
    p.rect(ox, oy + 1, 28, 5, RED[2]);
    p.rect(ox, oy + 1, 28, 2, RED[3]); p.rect(ox + 1, oy + 1, 25, 1, RED[4]);
    p.rect(ox, oy + 5, 28, 1, RED[1]); p.rect(ox + 27, oy + 1, 1, 5, RED[1]);
    for (const lx of [ox + 7, ox + 14, ox + 21]) p.rect(lx, oy + 1, 1, 5, RED[1]);
  }, RED);
  return s;
}

/** Fliegender Drachen 7×10 logisch; Pivot (8,1) = (cx, top). */
function dracheSprite(ramp) {
  const s = new Sprite(18, 32);
  s.part((p) => kiteShape(p, 8, 1, ramp), ramp);
  kiteTail(s, 8, 16, 3);
  return s;
}

// ------------------------------------------------------------------ Typen

function heimweg(winter) {
  const s = hd(16, 30);
  s.part((p) => { p.rect(14, 20, 4, 40, KUFE[2]); p.rect(14, 20, 1, 40, KUFE[3]); p.rect(17, 20, 1, 40, KUFE[1]); }, KUFE);
  s.part((p) => {
    p.rect(1, 3, 30, 18, BOARD[2]);
    p.shadeShape(BOARD[2], BOARD, { depth: 1, highlight: 1 });
    p.rect(2, 11, 28, 1, BOARD[1]).rect(2, 12, 28, 1, BOARD[3]);           // Brettfuge
    for (const [nx, ny] of [[3, 5], [28, 5], [3, 18], [28, 18]]) p.set(nx, ny, WOOD[1]);
    p.set(20, 7, BOARD[1]).set(21, 7, BOARD[1]).set(8, 16, BOARD[1]).set(9, 16, BOARD[1]);   // Maserung
  }, BOARD);
  // Häuschen
  s.part((p) => {
    p.rect(17, 11, 9, 7, CREAM[2]);
    p.rect(17, 11, 9, 1, CREAM[1]); p.rect(25, 11, 1, 7, CREAM[1]);
    p.rect(20, 13, 3, 5, WOOD[1]); p.set(20, 13, WOOD[2]);
  }, CREAM);
  s.part((p) => {
    p.poly([[21.5, 5], [28.5, 11.5], [14.5, 11.5]], ROOF[2]);
    p.shadeShape(ROOF[2], ROOF, { depth: 1, highlight: 1 });
  }, ROOF);
  // Pfeil nach links (nach Hause)
  s.part((p) => {
    p.poly([[3, 12], [8.5, 6.5], [8.5, 17.5]], RED[2]);
    p.rect(8, 10, 6, 4, RED[2]);
    p.rect(8, 10, 6, 1, RED[3]); p.set(6, 10, RED[3]); p.set(7, 9, RED[3]);
    p.rect(8, 13, 6, 1, RED[1]);
  }, RED);
  if (winter) {
    s.part((p) => {
      p.rrect(0, 0, 32, 5, SNOW[2], 2);
      p.rect(2, 0, 26, 1, SNOW[3]);
      p.rect(4, 5, 4, 1, SNOW[2]).rect(22, 5, 5, 1, SNOW[2]);
      p.rect(1, 4, 30, 1, SNOW[1]);
    }, null);
  }
  return s;
}

// Hang-Kurve (wie HANG_DY in 00-pack.js), logisch und in HD
const HANG_W = 116, HANG_H = 64;
const HANG_DY = [];
for (let dx = 0; dx <= HANG_W; dx++) HANG_DY.push(Math.round(2 + (HANG_H - 2) * glatt(clamp((dx - 6) / (HANG_W - 10), 0, 1))));
const hangRel = (p) => { const dx = Math.round(6 + clamp(p, 0, 1) * (HANG_W - 10)); return { x: dx, y: HANG_DY[dx] }; };
const kurveHD = (x) => 2 * (2 + (HANG_H - 2) * glatt(clamp((x / 2 - 6) / (HANG_W - 10), 0, 1)));

function hang(mode) {             // 'gras' | 'winter' | 'leer'
  const s = new Sprite(232, 130);
  if (mode === 'gras') {
    for (let i = 0; i < 4; i++) {
      const p = hangRel(0.2 + i * 0.22), x = 2 * p.x, y = 2 * p.y + 6;
      // Büschel: drei Halme, dunkel-mittel-hell
      s.rect(x, y - 3, 1, 3, LEAF[1]).rect(x + 1, y - 5, 1, 5, LEAF[1]).rect(x + 2, y - 2, 1, 2, GRASS[1]);
      s.rect(x - 1, y - 1, 1, 1, GRASS[1]).set(x + 1, y - 5, GRASS[3]);
      const q = { x: x + 5, y: y + 3 };
      s.rect(q.x, q.y - 2, 1, 2, LEAF[1]).rect(q.x + 1, q.y - 3, 1, 3, GRASS[1]).set(q.x + 2, q.y - 1, LEAF[1]);
    }
    return s;
  }
  // Kufenspur: zwei Rillen entlang der Kurve, oben eine Lichtkante
  for (let x = 14; x <= 222; x++) {
    const y = Math.round(kurveHD(x));
    s.set(x, y + 3, SNOW[1]); s.set(x, y + 2, SNOW[3]);
    s.set(x, y + 6, SNOW[1]);
    if (x % 2) { s.set(x, y + 4, SNOW[1]); s.set(x, y + 7, SNOW[1]); }
  }
  if (mode === 'winter') s.blit(schlittenSprite(), 2 * 100 - 3, 2 * 59 - 1);
  return s;
}

function schneeball(d) {
  const s = new Sprite(16, 16);
  s.part((p) => p.shadeEllipse(7.5, 14.5 - d, d - 0.4, d - 0.4, SNOW, { bands: 1.2 }), SNOW);
  s.set(Math.round(7.5 - d * 0.4), Math.round(14.5 - d * 1.4), '#ffffff');
  return s;
}

function strandball(ph) {
  const s = new Sprite(14, 14);
  const a = ph ? CREAM : RED, b = ph ? RED : CREAM;
  s.part((p) => {
    p.circle(6.5, 6.5, 5.3, a[2]);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (p.get(x, y) && Math.abs(x - y * 0.4 - 3.9) < 1.6) p.set(x, y, b[2]);
    p.rimShade(a[2], a[1], { depth: 1 }); p.rimShade(b[2], b[1], { depth: 1 });
    p.set(4, 3, '#ffffff').set(3, 4, a[3]);
  }, RED);
  return s;
}

function blattForm(s, x, y, ramp, flip = false) {
  // kleines Blatt 4×3 (Spitze nach rechts bzw. links)
  if (!flip) s.rect(x, y + 1, 4, 1, ramp[2]).rect(x + 1, y, 2, 1, ramp[3]).rect(x + 1, y + 2, 2, 1, ramp[1]).set(x + 4, y + 1, ramp[1]);
  else s.rect(x, y + 1, 4, 1, ramp[2]).rect(x + 1, y, 2, 1, ramp[3]).rect(x + 1, y + 2, 2, 1, ramp[1]).set(x - 1, y + 1, ramp[1]);
}

function blaetter(ph) {
  const s = new Sprite(16, 12);
  blattForm(s, 2, 4 - 2 * ph, LAUB[0]);
  blattForm(s, 9, 6 + 2 * ph, LAUB[1], true);
  blattForm(s, 5, 9, LAUB[2]);
  return s;
}

// --- Spielwiese: alle Frames 56×68, Pivot (0,66); logisches y -> 2y + 14
const WY = (ly) => 2 * ly + 14;

function kugel(s, cx, cy, r) {
  s.part((p) => {
    p.shadeEllipse(cx, cy, r, r, SNOW, { bands: 1.3 });
  }, SNOW);
}

function schneemann(stufe, hop = 0) {
  const s = new Sprite(56, 68);
  if (stufe <= 0) {
    s.part((p) => {
      p.ellipse(27.5, 65, 18, 6, SNOW[2]);
      p.rect(0, 66, 56, 2, null);
      p.shadeShape(SNOW[2], SNOW, { depth: 1, highlight: 1 });
      p.rect(17, 60, 10, 1, SNOW[3]).set(22, 59, '#ffffff');
      p.rect(28, 63, 3, 1, SNOW[1]).rect(36, 62, 2, 1, SNOW[1]);
    }, SNOW);
    // Schaufelspuren / Handabdrücke
    s.set(14, 63, SNOW[1]).set(40, 64, SNOW[1]);
    return s;
  }
  // Schatten am Boden
  s.rect(6, 64, 44, 2, SNOW[1]).rect(10, 63, 36, 1, SNOW[1]);
  kugel(s, 27.5, 55.5, 11.3);
  if (stufe >= 4) {
    // Arme (Zweige) hinter dem Bauch
    s.part((p) => {
      p.thickLine(19, 37, 8, 27, 0.6, WAL[2]); p.thickLine(11, 30, 9, 25, 0.5, WAL[2]);
      p.thickLine(36, 37, 47, 27, 0.6, WAL[2]); p.thickLine(44, 30, 46, 25, 0.5, WAL[2]);
    }, WAL);
  }
  if (stufe >= 2) {
    kugel(s, 27.5, 36.5, 8.6);
    if (stufe >= 4) for (const by of [36, 41]) s.rect(27, by, 2, 2, CHAR[2]).set(27, by, CHAR[4]);
  }
  if (stufe >= 3) {
    kugel(s, 27.5, 22.5, 6.8);
    // Gesicht: Kohle-Augen mit Glanz, Lächeln
    s.eye(24, 19, { w: 2, h: 2, c: CHAR[2] }); s.eye(30, 19, { w: 2, h: 2, c: CHAR[2] });
    s.set(23, 25, CHAR[3]).set(24, 26, CHAR[3]).set(26, 27, CHAR[3]).set(28, 27, CHAR[3]).set(30, 26, CHAR[3]).set(31, 25, CHAR[3]);
    if (stufe >= 4) {
      s.part((p) => { p.rect(28, 23, 6, 2, ORA[2]); p.rect(34, 24, 2, 1, ORA[2]); p.rect(28, 23, 5, 1, ORA[3]); }, ORA);   // Möhre
      // Schal
      s.part((p) => {
        p.rrect(19, 28, 18, 5, RED[2], 1);
        p.rect(32, 31, 5, 7, RED[2]);
        p.rect(20, 28, 16, 1, RED[3]); p.rect(32, 31, 1, 7, RED[3]);
        p.rect(23, 29, 2, 3, RED[4]).rect(28, 29, 2, 3, RED[4]);
        p.rect(32, 35, 5, 1, RED[4]);
        p.rect(33, 38, 1, 1, RED[2]).rect(35, 38, 1, 1, RED[2]);
      }, RED);
      // Hut
      const hy = -2 * hop;
      s.part((p) => {
        p.rect(19, 14 + hy, 18, 3, LIL[1]);
        p.rect(23, 6 + hy, 10, 9, LIL[1]);
        p.rect(23, 6 + hy, 10, 1, LIL[2]); p.rect(23, 7 + hy, 1, 7, LIL[2]); p.rect(19, 14 + hy, 18, 1, LIL[2]);
        p.rect(24, 11 + hy, 9, 2, RED[2]); p.rect(24, 11 + hy, 9, 1, RED[3]);
        p.set(24, 6 + hy, LIL[3]);
      }, LIL);
    } else {
      s.rect(27, 23, 2, 2, CHAR[3]);
    }
  }
  return s;
}

function laubhaufen(n) {
  const s = new Sprite(56, 68);
  if (n <= 0) {
    for (let i = 0; i < 6; i++) blattForm(s, 3 + 8 * i + 2 * (i % 2), 62 - 2 * (i % 2), LAUB[i % 3], i % 2 === 1);
    return s;
  }
  const bw = 2 * (10 + n * 5), hh = 2 * (5 + 2 * (n - 1)), rx = bw / 2;
  const innen = (x, y) => ((x - 27.5) / rx) ** 2 + ((y - 66) / hh) ** 2 <= 1 && y < 66;
  // Haufen aus einzelnen Blättern, Reihe für Reihe von unten (fest verteilt, kein Zufall)
  s.part((p) => {
    p.ellipse(27.5, 66, rx - 1, hh - 1, ORA[1]);
    p.rect(0, 66, 56, 2, null);
    let i = 0;
    for (let y = 64, row = 0; y > 66 - hh - 2; y -= 3, row++) {
      for (let x = 27.5 - rx + (row % 2) * 2.5; x < 27.5 + rx; x += 5) {
        const jx = Math.round(x + ((i * 7) % 3) - 1), jy = y + ((i * 5) % 3) - 1;
        i++;
        if (!innen(jx, jy + 1)) continue;
        const r = LAUB[(i * 5 + row) % 3];
        p.ellipse(jx, jy, 2.6, 1.6, r[2]);
        p.set(jx - 1, jy - 1, r[3]).set(jx - 2, jy, r[3]);
        p.set(jx + 1, jy + 1, r[1]).set(jx + 2, jy, r[1]);
        if (i % 4 === 0) p.set(jx + 3, jy - 1, WAL[2]);              // Stielchen
      }
    }
    // runde Silhouette: was über den Haufen hinausragt, abschneiden (einzelne Blattspitzen bleiben)
    for (let y = 0; y < 68; y++) for (let x = 0; x < 56; x++) {
      const d = ((x - 27.5) / (rx + 0.5)) ** 2 + ((y - 66) / (hh + 0.5)) ** 2;
      if (d > 1 && !(d < 1.25 && (x * 3 + y) % 7 === 0)) p.set(x, y, null);
    }
  }, ORA);
  // ein Blatt ganz oben
  blattForm(s, 25, 66 - hh - 3, LAUB[0]);
  return s;
}

function wirbel(k) {
  const s = new Sprite(56, 68);
  const kk = (k + 0.5) / 4, t = kk * 1.2;
  for (let i = 0; i < 6; i++) {
    const lx = 4 + i * 4 + Math.sin(t * 6 + i) * 3;
    const ly = 26 - 8 - Math.sin(kk * Math.PI) * (10 + (i % 3) * 4);
    blattForm(s, Math.round(2 * lx), Math.round(WY(ly)), LAUB[i % 3], (i + k) % 2 === 1);
  }
  return s;
}

const BLUMEN_POS = [[2, 4], [6, 6], [10, 3], [14, 7], [18, 4], [22, 6], [25, 3]];
function blume(s, cx, cy, ramp) {
  s.part((p) => {
    p.rect(cx - 3, cy - 1, 7, 3, ramp[2]);
    p.rect(cx - 1, cy - 3, 3, 7, ramp[2]);
    p.rect(cx - 2, cy - 2, 5, 5, ramp[2]);
    p.set(cx - 2, cy - 2, ramp[3]).set(cx - 1, cy - 3, ramp[3]).set(cx - 3, cy - 1, ramp[3]);
    p.set(cx + 2, cy + 2, ramp[1]).set(cx + 1, cy + 3, ramp[1]).set(cx + 3, cy + 1, ramp[1]);
  }, ramp);
  const mid = ramp === YEL ? ORA : YEL;
  s.rect(cx, cy, 2, 2, mid[2]).set(cx, cy, mid[3]);
}

function blumenwiese(farbe, sommer) {
  const s = new Sprite(56, 68);
  // Grasbüschel am Boden
  for (let x = 2; x < 54; x++) {
    s.set(x, 65, (x % 3) ? GRASS[1] : LEAF[1]);
    if (x % 4 === 1) s.set(x, 64, GRASS[2]);
    if (x % 6 === 3) s.set(x, 63, LEAF[2]).set(x, 64, LEAF[1]);
  }
  for (let i = 0; i < BLUMEN_POS.length; i++) {
    const fx = BLUMEN_POS[i][0], hgt = BLUMEN_POS[i][1] + (sommer ? 2 : 0), fy = 26 - hgt - 2;
    const x = 2 * fx, top = WY(fy);
    s.rect(x, top + 2, 2, 66 - top - 3, LEAF[2]).rect(x + 1, top + 2, 1, 66 - top - 3, LEAF[1]);
    const ly = top + Math.round((66 - top) * 0.55);
    if (i % 2) s.rect(x + 2, ly, 2, 1, LEAF[3]).set(x + 3, ly - 1, LEAF[3]); else s.rect(x - 2, ly, 2, 1, LEAF[3]).set(x - 3, ly - 1, LEAF[3]);
    blume(s, x, top, BLUMEN[(farbe + i) % 4]);
  }
  return s;
}

function falter(ramp, offen) {
  const s = new Sprite(14, 12);
  s.part((p) => {
    if (offen) {
      p.rect(1, 2, 5, 4, ramp[2]).rect(8, 2, 5, 4, ramp[2]);
      p.rect(3, 6, 3, 3, ramp[2]).rect(8, 6, 3, 3, ramp[2]);
      p.rect(1, 2, 2, 2, ramp[3]).rect(11, 2, 2, 2, ramp[3]);
      p.set(4, 7, ramp[1]).set(9, 7, ramp[1]);
    } else {
      p.rect(4, 0, 2, 6, ramp[2]).rect(8, 0, 2, 6, ramp[2]);
      p.set(4, 0, ramp[3]).set(8, 0, ramp[3]);
    }
  }, ramp);
  s.rect(6, 3, 2, 5, WAL[1]).set(6, 3, WAL[3]);
  s.set(5, 2, WAL[1]).set(8, 2, WAL[1]);                 // Fühler
  return s;
}

// --- Picknick 84×30, Pivot (0,30); logisches y -> 2y + 6
const PY = (ly) => 2 * ly + 6;
function picknick(snack, winter, ph = 0) {
  const s = new Sprite(84, 30);
  const A = winter ? BLUE : RED, B = winter ? ['#2f3f78', '#8dc2ef', '#cde6fb', '#fffaf2', '#ffffff'] : CREAM;
  // Decke (Karo): Spalten 12 px, Querstreifen in der Mitte
  for (let x = 0; x < 84; x++) {
    const col = Math.floor(x / 12) % 2 ? B : A;
    s.rect(x, 24, 1, 6, col[2]);
    s.set(x, 24, col[3]);
    s.rect(x, 26, 1, 2, col === A ? A[1] : (winter ? B[1] : PINK[3]));
    s.set(x, 29, col[1]);
  }
  s.set(0, 24, A[2]).set(83, 24, A[2]);
  // Korb mit Henkel
  s.part((p) => {
    p.rect(58, 2, 16, 2, WOOD[2]); p.rect(58, 2, 2, 9, WOOD[2]); p.rect(72, 2, 2, 9, WOOD[2]);
    p.set(58, 2, null).set(73, 2, null);
    p.rect(59, 2, 14, 1, WOOD[3]);
  }, WOOD);
  s.part((p) => {
    p.rect(55, 11, 22, 13, WOOD[3]);
    for (let x = 57; x < 76; x += 4) p.rect(x, 14, 2, 9, WOOD[2]);
    for (let y = 16; y < 23; y += 3) for (let x = 56; x < 76; x += 4) p.rect(x + ((y / 3) % 2 ? 2 : 0), y, 2, 1, WOOD[2]);
    p.rect(55, 11, 22, 3, WOOD[4]); p.rect(55, 13, 22, 1, WOOD[2]);       // Deckel
    p.rect(55, 22, 22, 2, WOOD[1]); p.rect(75, 14, 2, 8, WOOD[1]);
    p.set(66, 12, WOOD[1]).set(65, 12, WOOD[1]);                         // Verschluss
  }, WOOD);
  if (winter) s.part((p) => { p.rrect(54, 9, 24, 4, SNOW[2], 1); p.rect(56, 9, 18, 1, SNOW[3]); p.rect(57, 13, 3, 1, SNOW[2]); }, SNOW);
  // Teller
  s.part((p) => { p.rect(26, 22, 18, 2, POR[3]); p.rect(28, 21, 14, 1, POR[2]); p.rect(26, 23, 18, 1, POR[1]); }, POR);
  if (winter) {
    // Thermoskanne und Becher mit Kakao, Dampf
    s.part((p) => {
      p.rrect(14, 8, 8, 16, BLUE[2], 1);
      p.rect(15, 8, 2, 15, BLUE[3]); p.rect(20, 9, 1, 14, BLUE[1]);
      p.rect(14, 13, 8, 2, CREAM[3]);
      p.rect(16, 6, 4, 2, STEEL[2]); p.rect(16, 6, 2, 1, STEEL[3]);
    }, BLUE);
    s.part((p) => {
      p.rect(29, 15, 7, 7, POR[3]); p.rect(35, 15, 1, 7, POR[1]); p.rect(29, 21, 7, 1, POR[1]);
      p.rect(36, 16, 2, 1, POR[2]).rect(37, 17, 1, 3, POR[2]).rect(36, 19, 1, 1, POR[2]);
      p.rect(30, 15, 5, 2, WAL[2]); p.set(30, 15, WAL[3]);
    }, POR);
    s.set(31 + 2 * ph, 12, CREAM[3]).set(32 + 2 * ph, 11, CREAM[3]).set(33 - 2 * ph, 8, CREAM[3]).set(32 - 2 * ph, 7, CREAM[3]);
    return s;
  }
  if (snack === 0) {          // Apfel
    s.part((p) => p.shadeEllipse(32.5, 18.5, 3.4, 3.2, RED, { bands: 1.1 }), RED);
    s.rect(32, 13, 1, 2, WAL[2]).rect(33, 13, 2, 1, GREEN[2]).set(34, 12, GREEN[3]);
    s.set(31, 17, '#ffffff');
  } else if (snack === 1) {   // Brot
    s.part((p) => {
      p.rrect(28, 15, 13, 7, WOOD[3], 2);
      p.rect(29, 15, 11, 2, WOOD[2]); p.rect(30, 15, 4, 1, WOOD[4]);
      p.rect(31, 16, 1, 1, WOOD[1]).rect(35, 16, 1, 1, WOOD[1]).rect(38, 17, 1, 1, WOOD[1]);
      p.rect(29, 20, 11, 1, WOOD[2]);
    }, WOOD);
    s.rect(33, 18, 2, 1, GREEN[2]).set(34, 17, GREEN[3]);
  } else if (snack === 2) {   // Beeren
    const beeren = [[30, 19, LIL], [34, 19, RED], [38, 19, LIL], [32, 16, LIL], [36, 16, LIL]];
    for (const [bx, by, r] of beeren) s.part((p) => { p.rect(bx, by, 3, 3, r[2]); p.set(bx, by, r[3]); p.set(bx + 2, by + 2, r[1]); }, r);
    s.rect(34, 14, 2, 1, GREEN[2]);
  } else {                    // Kuchen
    s.part((p) => {
      p.rect(28, 15, 13, 7, PINK[2]);
      p.rect(28, 15, 13, 2, CREAM[3]); p.set(30, 17, CREAM[3]).set(35, 17, CREAM[3]).set(38, 17, CREAM[3]);
      p.rect(28, 19, 13, 1, CREAM[2]);
      p.rect(39, 17, 2, 5, PINK[1]); p.rect(28, 21, 13, 1, PINK[1]);
    }, PINK);
    s.part((p) => { p.rect(33, 11, 4, 4, RED[2]); p.set(33, 11, RED[4]); }, RED);
    s.set(35, 10, GREEN[1]);
  }
  return s;
}

// --- Drachenkiste 28×32
function kiste(farbe, leer, winter) {
  const s = hd(14, 16), K = DRACHEN[farbe];
  s.part((p) => { p.rect(4, 24, 4, 8, KUFE[2]); p.rect(20, 24, 4, 8, KUFE[2]); p.rect(4, 24, 1, 8, KUFE[3]); p.rect(20, 24, 1, 8, KUFE[3]); }, KUFE);
  if (!leer) s.part((p) => kiteShape(p, 13, 2, K, { h: 14, w: 6 }), K);
  s.part((p) => {
    p.rect(1, 9, 26, 14, WOOD[2]);
    p.shadeShape(WOOD[2], WOOD, { depth: 1, highlight: 1 });
    p.rect(1, 9, 26, 2, WOOD[3]); p.set(2, 9, WOOD[4]);
    p.rect(1, 15, 26, 1, WOOD[1]); p.rect(1, 16, 26, 1, WOOD[3]);         // Deckelfuge
    p.rect(12, 13, 4, 3, STEEL[2]); p.set(12, 13, STEEL[3]);              // Schloss
  }, WOOD);
  // Drachen-Abzeichen links und rechts in der Drachenfarbe
  for (const ax of [5, 21]) s.part((p) => { p.rect(ax, 18, 2, 4, K[2]); p.rect(ax - 1, 19, 4, 2, K[2]); p.set(ax, 18, K[3]); p.set(ax - 1, 19, K[3]); }, K);
  if (winter) s.part((p) => { p.rrect(0, 6, 28, 4, SNOW[2], 1); p.rect(2, 6, 22, 1, SNOW[3]); p.rect(4, 10, 3, 1, SNOW[2]).rect(19, 10, 4, 1, SNOW[2]); }, SNOW);
  return s;
}

function drachenDing(farbe) {
  const s = hd(16, 10), K = DRACHEN[farbe];
  // flach liegende Raute
  s.part((p) => {
    for (let y = 8; y <= 17; y++) {
      const hw = y <= 12 ? Math.round((y - 8) * 2.2) : Math.round((17 - y) * 1.8);
      p.rect(11 - hw, y, 2 * hw + 1, 1, K[2]);
    }
    for (let y = 8; y <= 12; y++) for (let x = 0; x <= 11; x++) if (p.get(x, y) === K[2]) p.set(x, y, K[3]);
    p.rect(3, 12, 17, 1, K[4]); p.rect(11, 9, 1, 8, K[4]);
  }, K);
  // Schwanz
  for (const [tx, ty, r] of [[22, 13, PINK], [25, 15, ORA], [28, 13, PINK]]) {
    s.rect(tx - 1, ty, 3, 1, STEEL[1]);
    s.rect(tx, ty - 1, 2, 3, r[2]).set(tx, ty - 1, r[3]);
  }
  // Schnurrolle
  s.part((p) => {
    p.rect(22, 5, 8, 2, BIR[2]); p.rect(22, 11, 8, 2, BIR[2]);
    p.rect(23, 7, 6, 4, CREAM[3]); p.rect(23, 8, 6, 1, CREAM[2]); p.set(25, 7, '#ffffff');
    p.rect(22, 5, 8, 1, BIR[3]);
  }, BIR);
  return s;
}

// --- Bank 56×40, Pivot (0,40); logisches y -> 2y + 18
function eichhoernchen(t, up) {
  const o = -2 * up;
  const s = new Sprite(56, 40);
  s.part((p) => {                                       // buschiger Schwanz (rechts, eingerollt)
    p.ellipse(52, 18 + o, 4, 7, SQ[2]);
    p.ellipse(51, 12 + o, 3.5, 3, SQ[2]);
    p.shadeShape(SQ[2], SQ, { depth: 1, highlight: 1 });
    p.set(50, 12 + o, SQ[4]).set(52, 18 + o, SQ[3]);
  }, SQ);
  s.part((p) => {
    p.ellipse(46, 21 + o, 5, 5.5, SQ[2]);
    p.rect(43, 14 + o, 2, 3, SQ[2]); p.rect(47, 15 + o, 2, 2, SQ[2]);    // Öhrchen
    p.shadeShape(SQ[2], SQ, { depth: 1, highlight: 1 });
    p.rect(42, 21 + o, 4, 3, SQ[4]);                                    // helle Backe
    p.set(43, 15 + o, SQ[4]);
  }, SQ);
  s.eye(43, 18 + o, { w: 2, h: 2 });
  s.set(41, 21 + o, SQ[0]);                                             // Näschen
  s.set(45, 22 + o, 'cheek');
  t.blit(s, -3, 0);
}

function bank(winter, up = null) {
  const s = new Sprite(56, 40);
  if (up !== null) eichhoernchen(s, up);
  // Stümpfe
  for (const lx of [4, 40]) {
    s.part((p) => {
      p.rect(lx, 28, 12, 12, LOG[2]);
      p.rect(lx, 28, 2, 12, LOG[3]); p.rect(lx + 10, 28, 2, 12, LOG[1]);
      p.rect(lx + 4, 31, 1, 6, LOG[1]).rect(lx + 7, 33, 1, 5, LOG[1]);
    }, LOG);
  }
  // Stamm
  s.part((p) => {
    p.rect(1, 19, 54, 10, LOG[2]);
    p.rect(1, 19, 54, 2, LOG[3]); p.rect(1, 21, 54, 1, LOG[4]);
    p.rect(1, 27, 54, 2, LOG[1]);
    for (let i = 0; i < 4; i++) p.rect(16 + 11 * i, 24, 6, 1, LOG[1]).rect(19 + 11 * i, 25, 4, 1, LOG[1]);
    p.set(54, 19, null).set(54, 28, null);
  }, LOG);
  // Schnittfläche mit Jahresringen (links)
  s.part((p) => {
    p.ellipse(4, 24, 3.5, 4.5, WOOD[3]);
    p.ellipse(4, 24, 2, 3, WOOD[2]); p.ellipse(4, 24, 0.8, 1.5, WOOD[3]);
    p.set(2, 21, WOOD[4]);
  }, WOOD);
  if (winter) {
    s.part((p) => {
      p.rrect(2, 15, 52, 5, SNOW[2], 2);
      p.rrect(6, 13, 38, 3, SNOW[2], 1);
      p.rect(8, 13, 30, 1, SNOW[3]); p.rect(4, 16, 6, 1, SNOW[3]);
      p.rect(3, 19, 50, 1, SNOW[1]);
      p.rect(10, 20, 3, 1, SNOW[2]).rect(30, 20, 4, 1, SNOW[2]);
    }, SNOW);
  }
  return s;
}

// --- Laterne 20×60
function laterne(mode, winter) {        // mode 'an' | 'aus' | 'nacht'
  const s = hd(10, 30);
  s.part((p) => { p.rect(8, 21, 4, 34, STEEL[1]); p.rect(8, 21, 1, 34, STEEL[2]); p.rect(11, 21, 1, 34, STEEL[0]); }, STEEL);
  s.part((p) => { p.rrect(4, 54, 12, 6, STEEL[1], 1); p.rect(5, 54, 10, 1, STEEL[2]); p.rect(6, 57, 8, 1, STEEL[2]); }, STEEL);
  // Gehäuse
  s.part((p) => {
    p.rect(4, 19, 12, 2, STEEL[1]); p.rect(6, 21, 8, 1, STEEL[1]);
    p.rect(3, 7, 14, 12, STEEL[1]);
    const g = mode === 'an' ? LAMP : mode === 'nacht' ? ['#141838', '#232a5a', '#2b3566', '#4a5296', '#6a6fb6'] : GLASS;
    p.rect(4, 8, 5, 10, g[2]); p.rect(11, 8, 5, 10, g[2]);
    if (mode === 'an') {
      p.rect(5, 9, 3, 8, g[3]); p.rect(12, 9, 3, 8, g[3]);
      p.rect(6, 11, 2, 4, g[4]); p.rect(12, 11, 2, 4, g[4]);
      p.rect(9, 10, 2, 6, LAMP[4]); p.rect(9, 12, 2, 2, '#ffffff');
    } else {
      p.set(5, 9, g[4]).set(6, 10, g[3]).set(5, 10, g[3]); p.set(12, 9, g[4]).set(13, 10, g[3]).set(12, 10, g[3]);
      p.rect(4, 17, 5, 1, g[1]); p.rect(11, 17, 5, 1, g[1]);
      p.rect(9, 10, 2, 6, STEEL[2]);
    }
    p.rect(3, 7, 1, 12, STEEL[2]);
  }, STEEL);
  // Dach
  s.part((p) => {
    p.poly([[1, 6.5], [19, 6.5], [15, 2], [5, 2]], STEEL[1]);
    p.rect(1, 5, 18, 2, STEEL[1]);
    p.rect(5, 3, 8, 1, STEEL[2]); p.rect(3, 5, 6, 1, STEEL[2]);
    p.rect(8, 0, 4, 2, STEEL[1]); p.set(8, 0, STEEL[2]);
  }, STEEL);
  if (winter) {
    s.part((p) => { p.rrect(3, 1, 14, 4, SNOW[2], 1); p.rect(5, 1, 8, 1, SNOW[3]); p.rect(2, 4, 16, 1, SNOW[2]); p.rect(4, 5, 3, 1, SNOW[2]); }, null);
    s.rect(8, 0, 4, 1, SNOW[3]);
  }
  return s;
}

// --- Steg 104×64, Pivot (0,24)
function steg(winter) {
  const s = new Sprite(104, 64);
  const pfosten = (x, y, h) => s.part((p) => {
    p.rect(x, y, 4, h, WAL[2]); p.rect(x, y, 1, h, WAL[3]); p.rect(x + 3, y, 1, h, WAL[1]);
    if (h > 12) { p.rect(x, y + 8, 4, h - 8, WAL[1]); p.rect(x, y + 8, 1, h - 8, WAL[2]); }   // unter Wasser dunkler
  }, WAL);
  pfosten(12, 24, 10);
  pfosten(76, 24, 40);
  pfosten(96, 24, 40);
  // Poller mit Seil
  s.part((p) => {
    p.rect(98, 6, 4, 12, WAL[2]); p.rect(98, 6, 1, 12, WAL[3]); p.rect(101, 6, 1, 12, WAL[1]);
    p.rect(96, 4, 8, 3, WAL[2]); p.rect(96, 4, 8, 1, WAL[3]);
  }, WAL);
  s.rect(98, 10, 4, 2, BIR[3]).set(101, 11, BIR[1]).set(98, 10, BIR[4]);
  // Bohlen
  s.part((p) => {
    p.rect(1, 19, 102, 6, WOOD[2]);
    p.rect(1, 19, 102, 2, WOOD[3]); p.rect(1, 24, 102, 1, WOOD[1]);
    for (let i = 0; i < 6; i++) { const x = 12 + 18 * i; p.rect(x, 19, 1, 6, WOOD[1]); p.rect(x + 1, 19, 1, 2, WOOD[4]); p.set(x + 3, 22, WOOD[1]).set(x - 3, 22, WOOD[1]); }
  }, WOOD);
  if (winter) {
    s.part((p) => {
      p.rrect(2, 15, 100, 4, SNOW[2], 1);
      p.rect(4, 15, 30, 1, SNOW[3]).rect(50, 15, 26, 1, SNOW[3]);
      p.rect(20, 14, 12, 1, SNOW[2]).rect(60, 14, 8, 1, SNOW[2]);
      p.rect(96, 1, 8, 3, SNOW[2]); p.rect(97, 1, 5, 1, SNOW[3]);
    }, SNOW);
  }
  return s;
}

// --- Teich 220×80, Pivot (4,28): logisch (lx, ly) -> (2lx + 4, 2ly)
const TX = (lx) => 2 * lx + 4;
function schilf(s, lx, winter) {
  const st = winter ? BIR : LEAF, kol = WAL;
  const x = TX(lx), y0 = 2 * (14 + 2);
  const halme = [[0, 7, -1], [4, 10, 0], [8, 7, 1]];
  for (const [dx, hh, lean] of halme) {
    const top = y0 - 2 * hh;
    for (let y = top; y < y0 + 6; y++) {
      const xx = x + dx + (y < top + 6 ? lean : 0);
      s.set(xx, y, st[2]); s.set(xx + 1, y, st[1]);
    }
    s.set(x + dx + lean, top, st[3]);
  }
  // Blätter
  s.rect(x - 2, y0 - 4, 2, 1, st[2]).set(x - 3, y0 - 5, st[3]);
  s.rect(x + 10, y0 - 6, 2, 1, st[2]).set(x + 12, y0 - 7, st[3]);
  // Kolben
  for (const [dx, ky] of [[0, 2 * (14 + 2 - 10)], [4, 2 * (14 + 2 - 13)]]) {
    s.part((p) => { p.rrect(x + dx - 1, ky, 4, 7, kol[2], 1); p.rect(x + dx - 1, ky + 1, 1, 5, kol[3]); }, kol);
    s.set(x + dx + (dx ? 0 : -1), ky - 1, st[2]);
    if (winter) s.rect(x + dx - 1, ky - 1, 4, 2, SNOW[3]).set(x + dx, ky - 1, '#ffffff');
  }
}

function teich(k, winter) {
  const s = new Sprite(220, 80);
  if (winter) {
    s.rect(0, 30, 220, 50, I_BODY);
    s.rect(0, 30, 220, 2, I_HI);
    s.ditherEllipse(110, 86, 98, 33, I_DEEP, { only: I_BODY });         // tiefe Mulde, weicher Rand
    s.ellipse(110, 86, 95, 31, I_DEEP);
    // Eis-Glanz (ruhig)
    for (const [gx, gy, gl] of [[40, 38, 8], [96, 44, 6], [150, 36, 10], [70, 62, 6], [170, 66, 8]]) {
      s.rect(gx, gy, gl, 1, I_HI).rect(gx + 2, gy + 1, gl - 4, 1, I_HI);
    }
    s.sparkle(118, 40, '#ffffff', 1);
    // Schnee am Rand
    s.rect(0, 30, 14, 3, SNOW[3]).rect(0, 33, 8, 2, SNOW[2]).rect(206, 30, 14, 3, SNOW[3]).rect(212, 33, 8, 2, SNOW[2]);
  } else {
    s.rect(0, 30, 220, 50, W_BODY);
    s.rect(0, 30, 220, 2, W_TOP);
    s.rect(0, 32, 220, 1, GLASS[3]);
    s.ditherEllipse(110, 86, 98, 33, W_DEEP, { only: W_BODY });         // tiefe Mulde, weicher Rand
    s.ellipse(110, 86, 95, 31, W_DEEP);
    // Glitzern: drei Bänder, je Frame wandern und funkeln
    const len = [[8, 4, 6, 2], [4, 8, 2, 6], [6, 2, 8, 4]];
    for (let i = 0; i < 3; i++) {
      const gx = 36 + ((i * 62 + k * 4) % 150), gy = 2 * (14 + 4 + i * 3);
      const l = len[i][k % 4];
      s.rect(gx, gy, l + 2, 1, W_TOP);
      s.rect(gx + 2, gy - 1, Math.max(1, l - 2), 1, l >= 6 ? W_HI : W_TOP);
    }
    for (const [gx, gy] of [[60, 64], [130, 70], [176, 60]]) s.rect(gx + ((k % 2) * 2), gy, 4, 1, GLASS[1]);
  }
  schilf(s, 1, winter);
  schilf(s, 106 - 7, winter);
  return s;
}

function welle(i) {
  const r = [3, 6, 10, 14][i];
  const s = new Sprite(64, 12);
  const cx = 31.5, cy = 5.5, rx = 2 * r, ry = Math.max(1.5, r * 0.35 + 1);
  s.ellipse(cx, cy, rx, ry, W_TOP);
  s.ellipse(cx, cy, rx - 2, ry - 1.2, null);
  // hintere Hälfte heller, vordere Glanz
  for (let x = 0; x < 64; x++) for (let y = 0; y < 12; y++) if (s.get(x, y) && y > cy) s.set(x, y, W_HI);
  return s;
}

// --- Seerosen 80×28, Pivot (0,20)
function seerosen(frosch, winter) {
  const s = new Sprite(80, 28);
  const R = winter ? ['#24553e', '#7cc95a', '#b4e68a', '#d2f29a', '#fffaf2'] : LEAF;
  for (const lx of [2, 24]) {
    const cx = 2 * lx + 12;
    s.part((p) => {
      p.ellipse(cx - 0.5, 23, 12, 3.2, R[2]);
      p.shadeShape(R[2], R, { depth: 1, highlight: 1 });
      p.rect(cx - 6, 21, 8, 1, R[3]);
      p.rect(cx - 2, 23, 1, 2, R[1]).rect(cx + 4, 22, 1, 2, R[1]);   // Adern
      p.rect(cx, 24, 2, 3, null); p.set(cx - 1, 25, null).set(cx + 2, 25, null).set(cx + 2, 26, null).set(cx - 1, 26, null);  // Kerbe
    }, R);
    if (winter) s.part((p) => { p.rrect(cx - 8, 18, 16, 4, SNOW[2], 1); p.rect(cx - 6, 18, 9, 1, SNOW[3]); }, SNOW);
  }
  if (winter) return s;
  // Seerose (rosa) auf dem rechten Blatt
  s.part((p) => {
    p.poly([[57, 20], [59, 14], [61, 18], [63, 12], [65, 18], [67, 14], [69, 20]], PINK[2]);
    p.rect(57, 19, 13, 2, PINK[2]);
    p.set(59, 15, PINK[3]).set(63, 13, PINK[4]).set(63, 14, PINK[3]).set(67, 15, PINK[3]);
    p.rect(58, 20, 11, 1, PINK[1]);
  }, PINK);
  s.rect(62, 17, 3, 2, YEL[2]).set(62, 17, YEL[4]);
  if (frosch === 'links') s.blit(froschSprite(false), 2 * 8 - 12, 20 - 14);
  if (frosch === 'rechts') s.blit(froschSprite(false), 2 * 30 - 12, 20 - 14);
  return s;
}

// --- Angelrute (Pose angeln) 36×28, Pivot (2,24) = F.handR
function rute(phase) {
  const s = new Sprite(36, 28);
  s.part((p) => {
    p.thickLine(4, 24, 23, 5, 0.6, KUFE[2]);
    p.line(4, 23, 22, 5, KUFE[3]);
    p.rect(2, 23, 4, 4, BIR[3]); p.set(2, 23, BIR[4]);                 // Korkgriff an der Hand
  }, KUFE);
  s.part((p) => { p.circle(9, 21, 2, STEEL[2]); p.set(8, 20, STEEL[4]); }, STEEL);   // Rolle
  if (phase === 0) s.rect(24, 2, 6, 1, STEEL[2]).set(30, 1, STEEL[2]);
  else s.rect(24, 4, 9, 1, STEEL[2]);
  return s;
}

function schwimmer() {
  const s = new Sprite(10, 12);
  s.part((p) => {
    p.circle(4.5, 7, 3, CREAM[3]);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) if (p.get(x, y)) p.set(x, y, RED[2]);
    p.set(3, 5, RED[4]);
    p.rect(4, 1, 1, 3, RED[2]);
  }, RED);
  return s;
}

// --- Hand-Dinge
function itemDrachen(ramp) {
  // Code: Raute x-1..x+3, y-6..y-3, Stab x+1 y-2..y-1, Schwanz (x+3,y-1),(x+4,y). Pivot (4,14) = Hand (x, y)
  const s = new Sprite(18, 18);
  s.part((p) => kiteShape(p, 6, 1, ramp, { h: 9, w: 4 }), ramp);
  s.part((p) => p.rect(6, 10, 2, 5, KUFE[2]).set(6, 10, KUFE[3]), KUFE);
  s.rect(9, 11, 2, 2, PINK[2]).set(9, 11, PINK[3]).rect(12, 13, 2, 2, ORA[2]).set(12, 13, ORA[3]);
  s.set(8, 10, STEEL[1]).set(11, 12, STEEL[1]);
  return s;
}

function itemStrauss() {
  // Code: Stiele x, x+2 (y-3..y), Blüten y-5..y-4, Papier y. Pivot (6,14) = Hand (x, y)
  const s = new Sprite(18, 20);
  s.part((p) => { p.rect(5, 8, 2, 6, LEAF[2]); p.rect(9, 8, 2, 6, LEAF[2]); p.rect(7, 9, 2, 5, LEAF[1]); p.rect(3, 9, 2, 2, LEAF[3]).rect(11, 9, 2, 2, LEAF[3]); }, LEAF);
  const kopf = (cx, cy, r) => s.part((p) => {
    p.rect(cx - 2, cy - 1, 5, 3, r[2]).rect(cx - 1, cy - 2, 3, 5, r[2]);
    p.set(cx - 1, cy - 1, r[3]).set(cx - 2, cy - 1, r[3]);
  }, r);
  kopf(4, 6, PINK); kopf(13, 6, LIL); kopf(8, 3, YEL);
  s.set(4, 6, YEL[2]).set(13, 6, YEL[2]).set(8, 3, ORA[2]);
  // Papiermanschette mit Schleife
  s.part((p) => {
    p.poly([[2, 11], [15, 11], [11, 19], [6, 19]], CREAM[3]);
    p.rect(3, 11, 11, 1, CREAM[4]); p.rect(11, 12, 2, 6, CREAM[1]);
  }, CREAM);
  s.part((p) => { p.rect(6, 14, 6, 2, PINK[2]); p.rect(6, 14, 6, 1, PINK[3]); }, PINK);
  return s;
}

// --- Sitzen auf der Decke: Schneidersitz von vorn (charLayer ausflug:sitzbeine, z 'beine', Pose picknick)
// Deckt die kurzen Sitzbeine des Kerns (fig.bein.4.*, 4 logisch ab F.legTop) ganz zu: Knie breit außen, Unterschenkel
// darunter zur Mitte, Fußsohlen aneinander. Breite bw + 4, Höhe 4 logisch; Zeile 0 liegt unter dem Rumpf.
// Pivot (OX + 4, 1) = (F.bx, F.legTop). art: hose (cloth2, Schuhe), rock (Kleid cloth1 über den Knien, Haut, Söckchen),
// haut (Badesachen: Haut, barfuß), stiefel (Regen: Hose cloth2, Stiefel cloth1). Umgefärbt wie die Kern-Beine.
const SITZ_ARTEN = ['hose', 'rock', 'haut', 'stiefel'];
function sitzBeine(bw, art) {
  const W = 2 * bw + 8, OX = 1, cx = W / 2;
  const s = new Sprite(W + 2, 11);
  const BEIN = art === 'hose' || art === 'stiefel' ? KEY.cloth2 : KEY.skin;
  const FUSS = art === 'stiefel' ? KEY.cloth1 : art === 'haut' ? KEY.skin : WAL;
  // Umriss je Zeile [von, bis] (ohne OX): oben schmal unter dem Rumpf, Knie außen, unten breit genug für die Kern-Beine
  const REIHEN = [[3, W - 4], [1, W - 2], [0, W - 1], [0, W - 1], [0, W - 1], [0, W - 1], [0, W - 1], [1, W - 2], [2, W - 3]];
  const flaeche = (p, col, bis = REIHEN.length) => REIHEN.slice(0, bis).forEach(([a, b], r) => p.rect(OX + a, r, b - a + 1, 1, col));
  s.part((p) => {
    flaeche(p, BEIN[2]);
    p.shadeShape(BEIN[2], BEIN, { depth: 1, highlight: 1 });
    // Knie (hell, rund), Naht zwischen den Oberschenkeln, Falte zwischen Ober- und Unterschenkel zur Mitte hin
    p.rect(OX + 1, 2, 2, 2, BEIN[3]).set(OX + 1, 2, BEIN[4]).set(OX + 3, 2, BEIN[3]);
    p.rect(OX + W - 3, 2, 2, 2, BEIN[3]).set(OX + W - 4, 2, BEIN[3]);
    p.rect(OX + cx - 1, 2, 2, 2, BEIN[1]);
    if (art !== 'rock') {
      p.rect(OX + 1, 5, cx - 6, 1, BEIN[1]).set(OX + cx - 5, 6, BEIN[1]);
      p.rect(OX + cx + 5, 5, cx - 6, 1, BEIN[1]).set(OX + cx + 4, 6, BEIN[1]);
    }
  }, BEIN);
  if (art === 'rock') {
    // Kleid liegt rund über den Knien (Saum dunkler, Falten hell wie fig.rumpf.*.dress); darunter Haut und Söckchen
    s.part((p) => {
      flaeche(p, KEY.cloth1[2], 4);
      p.rect(OX, 4, W, 1, KEY.cloth1[2]);
      p.shadeShape(KEY.cloth1[2], KEY.cloth1, { depth: 1, highlight: 1 });
      p.rect(OX, 4, W, 1, KEY.cloth1[1]);
      for (let x = 2; x < W - 2; x += 3) p.set(OX + x, 3, KEY.cloth1[3]);
    }, KEY.cloth1);
  }
  // Füße mit den Sohlen aneinander in der Mitte (links und rechts je 5 breit, 4 hoch)
  s.part((p) => {
    const hoch = art === 'stiefel' ? 5 : 4, y0 = 9 - hoch;
    for (const x0 of [cx - 5, cx]) {
      p.rrect(OX + x0, y0, 5, hoch, FUSS[2], 1);
      p.rect(OX + x0 + 1, y0, 3, 1, FUSS[3]);
      p.rect(OX + x0, 8, 5, 1, FUSS[1]);
    }
    p.rect(OX + cx, y0 + 1, 1, hoch - 1, FUSS[1]);                                   // Spalt zwischen den Sohlen
    if (art === 'haut') for (const x of [cx - 4, cx - 2, cx + 1, cx + 3]) p.set(OX + x, y0, FUSS[4]);   // Zehen
  }, FUSS);
  if (art === 'rock') s.rect(OX + cx - 4, 5, 3, 1, CREAM[3]).rect(OX + cx + 1, 5, 3, 1, CREAM[3]);   // Söckchen
  return s;
}

// --- Symbole 14×14
function icon(name) {
  const s = new Sprite(14, 14);
  if (name === 'huegel') {
    s.part((p) => { p.circle(10.5, 3, 2.3, YEL[2]); p.set(10, 2, YEL[4]); }, YEL);
    s.part((p) => { p.ellipse(5, 14, 6, 9.5, GREEN[2]); p.rect(0, 13, 14, 1, null); p.shadeShape(GREEN[2], GREEN, { depth: 1, highlight: 1 }); }, GREEN);
    s.part((p) => { p.rect(9, 10, 5, 3, BLUE[2]); p.rect(10, 10, 4, 1, BLUE[3]); }, BLUE);
  } else if (name === 'schneeball') {
    s.part((p) => p.shadeEllipse(6.5, 6.5, 5.6, 5.6, SNOW, { bands: 1.2 }), SNOW);
    s.set(4, 3, '#ffffff').set(8, 9, SNOW[1]).set(5, 8, SNOW[1]);
  } else if (name === 'schlitten') {
    s.part((p) => { p.rect(2, 3, 10, 5, RED[2]); p.rect(2, 3, 10, 1, RED[4]); p.rect(2, 6, 10, 2, RED[1]); }, RED);
    s.part((p) => { p.rect(3, 9, 1, 2, KUFE[2]); p.rect(10, 9, 1, 2, KUFE[2]); p.rect(1, 11, 12, 1, KUFE[2]); p.set(0, 10, KUFE[2]); }, KUFE);
  } else if (name === 'drachen') {
    s.part((p) => {
      for (let y = 1; y <= 9; y++) { const hw = y <= 4 ? y - 1 : 9 - y; p.rect(6 - hw, y, 2 * hw + 2, 1, y <= 4 ? RED[2] : YEL[2]); }
      p.rect(4, 4, 6, 1, YEL[4]);
    }, RED);
    s.set(8, 11, PINK[2]).set(9, 12, PINK[2]).set(10, 11, ORA[2]).set(7, 10, STEEL[1]);
  } else if (name === 'fisch') {
    s.part((p) => { p.rrect(1, 4, 9, 6, ORA[2], 2); p.rect(10, 5, 2, 4, ORA[2]); p.rect(12, 3, 1, 3, ORA[2]).rect(12, 8, 1, 3, ORA[2]); p.shadeShape(ORA[2], ORA, { depth: 1, highlight: 1 }); }, ORA);
    s.set(3, 5, 'eye').set(3, 6, 'eye').set(5, 5, '#ffffff').set(3, 8, 'eye');
  }
  return s;
}

// --- Partikel
function partikel(name, v = 0) {
  if (name === 'schnee') {
    const s = new Sprite(5, 5);
    s.rect(1, 0, 3, 5, SNOW[2]).rect(0, 1, 5, 3, SNOW[2]).set(1, 1, '#ffffff').set(3, 3, SNOW[1]);
    return s;
  }
  if (name === 'blatt') { const s = new Sprite(6, 4); blattForm(s, 1, 0, LAUB[v]); return s; }
  if (name === 'tropfen') {
    const s = new Sprite(4, 6);
    s.rect(1, 0, 2, 1, GLASS[3]).rect(0, 1, 3, 4, GLASS[2]).rect(1, 5, 2, 1, GLASS[1]).set(0, 1, GLASS[4]).set(3, 3, GLASS[1]);
    return s;
  }
  if (name === 'krume') { const s = new Sprite(3, 3); s.rect(0, 0, 2, 2, WOOD[3]).set(1, 1, WOOD[2]).set(2, 2, WOOD[1]); return s; }
  if (name === 'bluete') {
    const r = BLUMEN[v], s = new Sprite(5, 5);
    s.rect(1, 0, 3, 5, r[2]).rect(0, 1, 5, 3, r[2]).rect(2, 2, 1, 1, r === YEL ? ORA[2] : YEL[2]).set(1, 1, r[3]).set(3, 2, '#fffaf2');
    return s;
  }
  if (name === 'gluehwurm') {
    const s = new Sprite(5, 5);
    s.rect(2, 0, 1, 5, LAMP[2]).rect(0, 2, 5, 1, LAMP[2]).rect(1, 1, 3, 3, LAMP[3]).set(2, 2, '#fffaf2');
    return s;
  }
  throw new Error(name);
}

// --- Album-Sticker 32×32
function stickerFisch(i, grau) {
  const r = grau ? STEEL : FISCHE[i];
  const s = new Sprite(32, 32);
  s.part((p) => {
    p.rect(22, 9, 6, 14, r[2]); p.rect(26, 7, 3, 4, r[2]).rect(26, 21, 3, 4, r[2]);
    p.rect(22, 9, 6, 2, r[3]);
  }, r);
  s.part((p) => {
    p.rrect(4, 10, 21, 13, r[2], 4);
    p.rect(11, 7, 8, 3, r[2]);
    p.shadeShape(r[2], r, { depth: 2, highlight: 1 });
    p.rect(13, 18, 6, 2, r[3]);
    p.rect(18, 12, 1, 8, r[1]).rect(19, 13, 1, 6, r[1]);
  }, r);
  s.rect(7, 13, 3, 3, grau ? STEEL[0] : 'eye').set(7, 13, '#ffffff');
  s.set(6, 18, grau ? STEEL[0] : 'eye').rect(7, 19, 2, 1, grau ? STEEL[0] : 'eye');
  s.set(14, 13, '#ffffff').set(15, 14, r[4]);
  return s;
}

function stickerSchneemann(grau) {
  const r = grau ? STEEL : SNOW;
  const s = new Sprite(32, 32);
  s.part((p) => p.shadeEllipse(15.5, 23, 9.5, 7.8, r, { bands: 1.3 }), r);
  s.part((p) => p.shadeEllipse(15.5, 12, 6.5, 6, r, { bands: 1.3 }), r);
  const hut = grau ? STEEL : CHAR;
  s.part((p) => { p.rect(9, 5, 14, 2, hut[2]); p.rect(11, 0, 10, 6, hut[2]); p.rect(11, 0, 10, 1, hut[3]); p.rect(11, 3, 10, 2, grau ? STEEL[1] : RED[2]); }, hut);
  s.eye(12, 10, { w: 2, h: 2, c: grau ? STEEL[0] : CHAR[2] }); s.eye(18, 10, { w: 2, h: 2, c: grau ? STEEL[0] : CHAR[2] });
  s.part((p) => { p.rect(16, 13, 5, 2, grau ? STEEL[1] : ORA[2]); }, grau ? STEEL : ORA);
  for (const by of [21, 25]) s.rect(15, by, 2, 2, grau ? STEEL[0] : CHAR[2]);
  return s;
}

// ------------------------------------------------------------------ Lichtschein (HD-Fix glow)
// Nachts legt der Render-Hook leuchten fünf ovale Scheiben (außen → Kern, 100 … 36 % des Radius) mit steigendem
// globalAlpha übereinander: ein runder, zur Mitte hin hellerer Schein statt harter Rechtecke. Jede Scheibe ist voll
// deckend, ihr Rand gedithert (Bayer 4×4, nach außen dünner), Pivot = Mitte. rx, ry = äußere Halbachsen logisch.
const SCHEIN_STUFEN = [['aussen', 1, 2.5, 2], ['weit', 0.84, 2.5, 2], ['mitte', 0.68, 2, 2], ['nah', 0.52, 2, 3], ['kern', 0.36, 2, 3]];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
function scheinScheibe(rx, ry, weich, c) {
  const s = new Sprite(2 * rx, 2 * ry), mx = rx - 0.5, my = ry - 0.5;
  for (let y = 0; y < 2 * ry; y++) {
    for (let x = 0; x < 2 * rx; x++) {
      const dx = x - mx, dy = y - my, d = Math.hypot(dx / rx, dy / ry);
      if (d >= 1) continue;
      const k = d > 0 ? (Math.hypot(dx, dy) * (1 / d - 1)) / weich : 1;   // px bis zum Rand längs des Strahls
      if (k >= 1 || k > (BAYER[y & 3][x & 3] + 0.5) / 16) s.set(x, y, c);
    }
  }
  return s;
}
function schein(form, rx, ry) {
  for (const [st, f, weich, ton] of SCHEIN_STUFEN) {
    const hx = Math.round(2 * rx * f), hy = Math.round(2 * ry * f);
    add('i', N(`schein.${form}.${st}`), scheinScheibe(hx, hy, weich, LAMP[ton]), { pivot: { x: hx, y: hy } });
  }
}

// ------------------------------------------------------------------ Blatt bauen
// plan/04 §2.3: Frame-Namen tragen das Pack-Präfix mit Doppelpunkt ('ausflug:hang'). NAME_RE in
// tools/pixel/sheet.mjs kennt ':' noch nicht; dieses Blatt prüft selbst und reicht den Namen am Check vorbei.
const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
class Blatt extends SheetBuilder {
  add(name, sprite, opts) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    super.add(name.replace(/:/g, '_'), sprite, opts);
    this.items[this.items.length - 1].name = name;
    return this;
  }
}
const sheet = new Blatt(ID);
const vorschau = [];              // [gruppe, name, sprite]
const add = (gruppe, name, sprite, opts = {}) => { sheet.add(name, sprite, opts); vorschau.push([gruppe, name, sprite]); };

// Wegweiser
add('a', N('heimweg'), heimweg(false), { logical: [16, 30] });
add('a', N('heimweg.winter'), heimweg(true), { logical: [16, 30] });
// Laterne
for (const w of [false, true]) for (const m of ['an', 'aus', 'nacht']) {
  const name = N('laterne.' + (m === 'nacht' ? 'aus.nacht' : m) + (w ? '.winter' : ''));
  add('a', name, laterne(m, w), { logical: [10, 30] });
}
schein('laterne', 13, 13);         // Laternenschein, Mitte am Glas (x+5, y+6,5)
// Drachenkiste
for (let f = 0; f < 4; f++) for (const leer of [false, true]) for (const w of [false, true]) {
  add('k', N(`drachenkiste.${DNAME[f]}${leer ? '.leer' : ''}${w ? '.winter' : ''}`), kiste(f, leer, w), { logical: [14, 16] });
}
for (let f = 0; f < 4; f++) add('k', N('drache.' + DNAME[f]), dracheSprite(DRACHEN[f]), { pivot: { x: 8, y: 1 } });
for (let f = 0; f < 4; f++) add('k', `pose.${N('drachen')}.over.${f}`, dracheSprite(DRACHEN[f]), { pivot: { x: 8, y: 1 } });
for (let f = 0; f < 4; f++) add('k', N('drachen_ding.' + DNAME[f]), drachenDing(f), { logical: [16, 10] });
// Spielwiese
for (let st = 0; st <= 4; st++) add('w', N('spielwiese.schneemann.' + st), schneemann(st), { pivot: { x: 0, y: 66 } });
[0, 1, 2, 1].forEach((hop, n) => add('w', N('spielwiese.schneemann.huepfen.' + n), schneemann(4, hop),
  { pivot: { x: 0, y: 66 }, tag: N('spielwiese.schneemann.huepfen'), duration: 90 }));
for (let n = 0; n <= 3; n++) add('w', N('spielwiese.laub.' + n), laubhaufen(n), { pivot: { x: 0, y: 66 } });
for (let k = 0; k < 4; k++) add('w', N('spielwiese.wirbel.' + k), wirbel(k), { pivot: { x: 0, y: 66 }, tag: N('spielwiese.wirbel'), duration: 300 });
for (let f = 0; f < 4; f++) add('w', N('spielwiese.fruehling.' + f), blumenwiese(f, false), { pivot: { x: 0, y: 66 } });
for (let f = 0; f < 4; f++) add('w', N('spielwiese.sommer.' + f), blumenwiese(f, true), { pivot: { x: 0, y: 66 } });
for (const [nm, r] of [['gelb', YEL], ['rosa', PINK], ['blau', ['#2f3f78', '#5b9bd5', '#8dc2ef', '#cde6fb', '#fffaf2']]]) {
  for (let n = 0; n < 2; n++) add('t', N(`spielwiese.falter.${nm}.${n}`), falter(r, n === 0), { pivot: { x: 6, y: 4 }, tag: N('spielwiese.falter.' + nm), duration: 125 });
}
// Picknick
['apfel', 'brot', 'beeren', 'kuchen'].forEach((nm, i) => add('p', N('picknick.' + nm), picknick(i, false), { pivot: { x: 0, y: 30 } }));
for (let ph = 0; ph < 2; ph++) add('p', N('picknick.winter.' + ph), picknick(0, true, ph), { pivot: { x: 0, y: 30 }, tag: N('picknick.winter'), duration: 667 });
// Bank
add('b', N('bank'), bank(false), { pivot: { x: 0, y: 40 } });
add('b', N('bank.winter'), bank(true), { pivot: { x: 0, y: 40 } });
[1, 3, 5].forEach((up, n) => add('b', N('bank.hoernchen.' + n), bank(false, up), { pivot: { x: 0, y: 40 } }));
[1, 3, 5].forEach((up, n) => add('b', N('bank.winter.hoernchen.' + n), bank(true, up), { pivot: { x: 0, y: 40 } }));
// Hang
add('h', N('hang'), hang('gras'), { pivot: { x: 0, y: 128 } });
add('h', N('hang.winter'), hang('winter'), { pivot: { x: 0, y: 128 } });
add('h', N('hang.winter.leer'), hang('leer'), { pivot: { x: 0, y: 128 } });
add('t', N('hang.schlitten'), schlittenSprite(), { pivot: { x: 3, y: 1 } });
[3, 4, 5, 6].forEach((d, n) => add('t', N('hang.schneeball.' + n), schneeball(d), { pivot: { x: 8, y: 16 } }));
for (let ph = 0; ph < 2; ph++) add('t', N('hang.ball.' + ph), strandball(ph), { pivot: { x: 6, y: 13 }, tag: N('hang.ball'), duration: 100 });
for (let ph = 0; ph < 2; ph++) add('t', N('hang.blaetter.' + ph), blaetter(ph), { pivot: { x: 8, y: 12 }, tag: N('hang.blaetter'), duration: 125 });
// Steg, Teich, Seerosen
add('s', N('steg'), steg(false), { pivot: { x: 0, y: 24 } });
add('s', N('steg.winter'), steg(true), { pivot: { x: 0, y: 24 } });
for (let k = 0; k < 4; k++) add('q', N('teich.' + k), teich(k, false), { pivot: { x: 4, y: 28 }, tag: N('teich'), duration: 333 });
add('q', N('teich.winter'), teich(0, true), { pivot: { x: 4, y: 28 } });
for (let i = 0; i < 4; i++) add('t', N('teich.welle.' + i), welle(i), { pivot: { x: 31, y: 5 } });
add('s', N('seerosen'), seerosen(null, false), { pivot: { x: 0, y: 20 } });
add('s', N('seerosen.links'), seerosen('links', false), { pivot: { x: 0, y: 20 } });
add('s', N('seerosen.rechts'), seerosen('rechts', false), { pivot: { x: 0, y: 20 } });
add('s', N('seerosen.winter'), seerosen(null, true), { pivot: { x: 0, y: 20 } });
// Tiere und Teile
add('t', N('ente'), enteSprite(false, false), { pivot: { x: 10, y: 16 } });
add('t', N('ente.futter'), enteSprite(true, false), { pivot: { x: 10, y: 16 } });
add('t', N('ente.eis'), enteSprite(false, true), { pivot: { x: 10, y: 16 } });
add('t', N('kueken'), kuekenSprite(false), { pivot: { x: 6, y: 10 } });
add('t', N('kueken.nick'), kuekenSprite(true), { pivot: { x: 6, y: 10 } });
for (let i = 0; i < 4; i++) add('t', N('fisch.' + i), fischSprite(FISCHE[i]), { pivot: { x: 2, y: 2 } });
add('t', N('frosch'), froschSprite(false), { pivot: { x: 12, y: 14 } });
add('t', N('frosch.sprung'), froschSprite(true), { pivot: { x: 12, y: 14 } });
add('t', `pose.${N('angeln')}.over.0`, rute(0), { pivot: { x: 2, y: 24 } });
add('t', `pose.${N('angeln')}.over.1`, rute(1), { pivot: { x: 2, y: 24 } });
add('t', N('schwimmer'), schwimmer(), { pivot: { x: 4, y: 4 } });
// Hand-Dinge
add('t', `item.${N('drachen')}`, itemDrachen(RED), { pivot: { x: 4, y: 14 } });
for (let f = 1; f < 4; f++) add('t', `item.${N('drachen')}.${DNAME[f]}`, itemDrachen(DRACHEN[f]), { pivot: { x: 4, y: 14 } });
add('t', `item.${N('strauss')}`, itemStrauss(), { pivot: { x: 6, y: 14 } });
// Schneidersitz auf der Decke je Rumpfklasse (fig.beine.<b>.ausflug:sitz.<art>, Pivot = (F.bx, F.legTop))
const RUMPF_BW = { b6x3: 6, b6x4: 6, b7x5: 7, b8x7: 8, b8x8: 8 };
for (const [b, bw] of Object.entries(RUMPF_BW)) for (const art of SITZ_ARTEN) {
  add('f', `fig.beine.${b}.${N('sitz')}.${art}`, sitzBeine(bw, art), { pivot: { x: 5, y: 1 } });
}
// Symbole
for (const nm of ['huegel', 'schneeball', 'schlitten', 'drachen', 'fisch']) add('i', `icon.${N(nm)}`, icon(nm));
// Partikel
add('i', `p.${N('schnee')}`, partikel('schnee'), { pivot: { x: 0, y: 0 } });
for (let v = 0; v < 3; v++) add('i', `p.${N('blatt')}.${v}`, partikel('blatt', v), { pivot: { x: 0, y: 0 } });
add('i', `p.${N('tropfen')}`, partikel('tropfen'), { pivot: { x: 0, y: 0 } });
add('i', `p.${N('krume')}`, partikel('krume'), { pivot: { x: 0, y: 0 } });
for (let v = 0; v < 4; v++) add('i', `p.${N('bluete')}.${v}`, partikel('bluete', v), { pivot: { x: 0, y: 0 } });
add('i', `p.${N('gluehwurm')}`, partikel('gluehwurm'), { pivot: { x: 2, y: 2 } });
// Sticker
for (let i = 0; i < 4; i++) {
  add('i', `sticker.${N('fisch' + i)}`, stickerFisch(i, false));
  add('i', `sticker.${N('fisch' + i)}.grau`, stickerFisch(i, true));
}
add('i', `sticker.${N('schneemann')}`, stickerSchneemann(false));
add('i', `sticker.${N('schneemann')}.grau`, stickerSchneemann(true));

sheet.write(artDir(import.meta.url));

if (process.argv.includes('--vorschau')) {
  // Prüfbögen je Gruppe (gleich große Zellen), Tag und Nacht nebeneinander
  const dir = join(tmpdir(), 'puppenstube-pixel');
  const gruppen = [...new Set(vorschau.map((v) => v[0]))];
  const skala = { h: 3, q: 3, s: 4, w: 5, p: 5, b: 5, a: 5, k: 5, t: 6, i: 6 };
  const spalten = { h: 2, q: 2, s: 4, w: 6, p: 3, b: 4, a: 6, k: 8, t: 8, i: 10 };
  for (const g of gruppen) {
    const items = vorschau.filter((v) => v[0] === g).map((v) => v[2]);
    const f = contactSheet(join(dir, `ausflug-${g}.png`), items, { scale: skala[g] || 4, cols: (spalten[g] || 4) * 2, night: true });
    console.log('Vorschau:', f);
  }
}
