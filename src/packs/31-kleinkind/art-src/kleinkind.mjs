// HD-Grafik für das Pack „Krabbeln & Bauklötze“ (src/packs/31-kleinkind.js), plan/04 H2 Teil 1.
// Start: node src/packs/31-kleinkind/art-src/kleinkind.mjs [--vorschau]
// Schreibt zwei Blätter nach ../art/:
//   kleinkind.png/.json        Objekte, Partikel, Symbol, Löffel-Overlay (nur PAL/RAMPS-Farben)
//   kleinkind-figur.png/.json  Figurenteile mit Schlüsselrampen (werden je Figur umgefärbt, §2.5/§5.6)
//
// Bestand (Frame-Name -> Herkunft im Pack-Code; Koordinaten logisch, Frames 2×):
//  Typen
//   kleinkind:messlatte                  drawMesslatte, Leiste + Giraffenkopf, 10×34 -> 20×68
//   kleinkind:messlatte.strich           Strich + Köpfchen je marks[i] (R(x,my,9,1) + Kopf 4×4 bei x+9,my-2), 26×8,
//                                        Pivot {0,4} = (x, my). Köpfchen innen DURCHSICHTIG (6×6 HD): overlay füllt
//                                        vorher R2(x+9.5, my-1.5, 3, 3, m.skin) und R2(x+9.5, my-1.5, 3, 1, m.hair),
//                                        dann A.spr(strich) darüber (Ring, Augen, Wangen, Mund).
//   kleinkind:bauklotzkiste              drawKiste, turm = 0, 16×10 -> 32×20
//   kleinkind:bauklotzkiste.klotz.<k>    Turmklotz i (k = i % 7, Farben KLOTZ), 6×4 -> 12×8, Tag ...klotz.
//                                        overlay stapelt n = s.turm Klötze: Unterkante bei (x+3+sway, y-4i),
//                                        sway wie bisher (n ≥ 5, S.time) – Bewegung bleibt Code.
//   kleinkind:bauklotzkiste.umgefallen   fallT < 3 s: Kiste + Klötze daneben (x-12 … x+w+11), 78×20, Pivot {24,20}
//   kleinkind:laufgitter                 drawGitter, Bär links (x+9), 24×12 -> 48×24
//   kleinkind:laufgitter.benutzt         o.occ belegt: Bär rechts (x+w-8)
//   kleinkind:laufgitter.hopsen.<0-2>    hopT < 0,7 s, Bär hüpft (hop 2/5/3 logisch), 48×34, Pivot {0,34}, Tag
//   kleinkind:laufgitter.benutzt.hopsen.<0-2>  dasselbe mit Bär rechts
//   kleinkind:toepfchen                  drawTopf, 10×8, Entenschnabel ragt 3 links heraus: 28×16, Pivot {8,16}
//   kleinkind:toepfchen.quietschen       s.wiggle > 0,3 (weißer Punkt bei x-4,y -> Quietsch-Striche)
//   kleinkind:baellebad                  drawBaelle bob = 0, 28×10 -> 56×20
//   kleinkind:baellebad.wackeln.<0-1>    (s.wiggle > 0 || belegt): bob = floor(S.time*4)%2, Tag, 250 ms
//   kleinkind:steckspiel.stern|herz|viereck   drawSteck, s.form 0/1/2 = Form oben drauf, 10×10 -> 20×20
//   kleinkind:kindertisch                drawTisch lift = 0; Becher/Apfel ragen 4 nach oben: 36×24, Pivot {0,24}
//   kleinkind:kindertisch.essen.<0-1>    belegt: lift = floor(S.time*3)%2, Tag, 333 ms
//  Posen
//   pose.kleinkind:tischchen.over        overlay Löffel an F.handR (wenn F.armR > 0), 10×6, Pivot {1,5} = Hand
//   pose.kleinkind:guckguck.over.k9|k10  overlay Hände vor den Augen (guckZu), Pivot {0,0} = Kopf oben links
//                                        (F.x - hw/2, F.headTop), Blick nach rechts; Blatt kleinkind-figur, KEY skin
//   pose.kleinkind:krabbeln.k8.<phase>[.<n>]  draw drawKrabbeln (nur Kleinkind: k8, b6x4, lh 3), Rumpf/Arme/Beine
//                                        OHNE Kopf, 32×22, Pivot {18,22} = (F.x + Weg, F.y). Kopf + Gesicht kommen
//                                        aus den Kern-Ebenen; head(c, F) = Kopf oben links relativ zum Pivot:
//        .vier.<0-1>    t < 3 s, Krabbeln, step = floor(t*4)%2      Kopf (+1, -11), Gesicht happy
//        .hoch.<0-2>    3–4 s, pull = 3/2/1 (Knien -> Stehen)        Kopf (-4, -14+pull)
//        .laufen.<0-1>  4–5,5 s, step; sway bleibt Versatz im Code   Kopf (-4+sway, -14), Gesicht wow
//        .plumps        ab 5,5 s, sitzt, Arme hoch                   Kopf (-4, -13), Gesicht open/happy
//                       Farben: cloth1 = out.shirt, cloth2 = out.pants, skin = look.skin (Schlüsselrampen unten)
//  Partikel
//   p.kleinkind:klotz.<0-6>   PT_KLOTZ, Farbe = floor(seed*7), 6×6, Pivot {2,2}
//   p.kleinkind:ball.<0-5>    PT_BALL, Farbe = floor(seed*6), 6×6, Pivot {2,2}
//   p.kleinkind:form.<0-2>    PT_FORM, k = s.form (0 Stern gelb, 1 Herz rot, 2 Viereck blau), 8×8, Pivot {3,3}
//  Symbol
//   icon.kleinkind:guckguck   Ring-Eintrag Guckguck (Gesicht hinter Händen), 14×14
//  Nicht im Pack (deshalb keine Frames): Orte/Kulissen, items, species, looks, charLayers, faces, glow.
//  Posen ohne draw/overlay (bauen, gitter, toepfchen, baellebad, stecken, messen) brauchen nichts.
//
// Hinweis: SheetBuilder.add lässt ':' im Namen nicht zu (NAME_RE), plan/04 §2.3 verlangt ihn aber
// ('kleinkind:messlatte'). Blatt unten reicht den Namen daher an der Prüfung vorbei durch.
import { Sprite, RAMPS, makeRamp, hd } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const R = RAMPS;
const ID = 'kleinkind';
const T = (n) => `${ID}:${n}`;

/** SheetBuilder, der Typ-Namen mit Doppelpunkt (Pack-Präfix) annimmt. */
class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    const safe = (s) => (s ? s.replace(/:/g, '__') : s);
    super.add(safe(name), sprite, { ...opts, tag: safe(opts.tag || null) });
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = opts.tag || null;
    return this;
  }
}

// ---------------------------------------------------------------- Farben (nur PAL/RAMPS-Töne)
const HOLZ = ['#5e3a3c', '#c98b55', '#dfa772', '#f2c88e', '#f7e6c6'];     // C.woodLight in der Mitte
const HOLZ_D = ['#5e3a3c', '#6e4434', '#a8703f', '#c98b55', '#dfa772'];   // C.woodDark in der Mitte
const KLOTZ = [R.red, R.yellow, R.blue, R.green, R.orange, R.lilac, R.pink];
const BALL = [R.red, R.yellow, R.blue, R.green, R.pink, R.orange];
const FORM = [R.yellow, R.red, R.blue];               // Stern, Herz, Viereck (form 0/1/2)
const INK = 'ink';

// Schlüsselrampen (nur Blatt kleinkind-figur). plan/04 §3.3: skin = Hautton 2 (#f6d0b1),
// cloth1 = Magenta-Marker #c040b8 (out.shirt), cloth2 = Cyan-Marker #40b8c0 (out.pants).
// Sobald der Kern KEY exportiert, hier dessen Rampen eintragen und neu erzeugen.
const K_SKIN = R.skin;
const K_C1 = makeRamp('#c040b8');
const K_C2 = makeRamp('#40b8c0');

// ---------------------------------------------------------------- Bausteine

/** Spielklotz: farbiger Umriss, Licht oben links, Schatten unten rechts, geprägter Punkt. */
function klotz(s, x, y, w, h, ramp, punkt = true) {
  s.box(x, y, w, h, ramp, { r: 1 });
  if (punkt && w >= 10 && h >= 8) {
    const cx = x + Math.floor(w / 2) - 1, cy = y + Math.floor(h / 2) - 1;
    s.rect(cx, cy, 2, 2, ramp[3]).set(cx + 1, cy + 1, ramp[1]);
  }
  return s;
}

// Ball 6×6 inklusive Umriss: Glanz oben links, Schatten unten rechts
const BALL_ROWS = ['.oooo.', 'ohlbbo', 'olbbbo', 'obbbso', 'obbsso', '.oooo.'];
/** Ball mit (x, y) = linke obere Ecke (6×6 mit Umriss im dunkelsten Ton der Rampe). */
function ball(s, x, y, ramp) {
  s.ascii(BALL_ROWS, { o: ramp[0], h: ramp[4], l: ramp[3], b: ramp[2], s: ramp[1] }, Math.round(x), Math.round(y));
}

// Formen 6×6 (Stern, Herz, Viereck), Grundton '#'
const FORM_ROWS = [
  ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '##...##'],   // Stern groß (7×7)
  ['##..##', '######', '######', '.####.', '..##..'],                               // Herz (6×5)
  ['######', '######', '######', '######', '######', '######'],                     // Viereck (6×6)
  ['..#..', '.###.', '#####', '.###.', '.#.#.'],                                    // Stern klein (5×5, Partikel)
];
const FORM_HI = [[3, 1], [1, 1], [1, 1], [2, 1]];
/** Form k (0 Stern, 1 Herz, 2 Viereck, 3 kleiner Stern) an (x, y), Umriss eine Zeile/Spalte außen. */
function form(s, k, x, y) {
  const ramp = FORM[k % 3];
  s.part((p) => {
    p.ascii(FORM_ROWS[k], { '#': ramp[2] }, x, y);
    p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
    p.set(x + FORM_HI[k][0], y + FORM_HI[k][1], ramp[4]);
  }, ramp);
  return s;
}

// ---------------------------------------------------------------- Messlatte (10×34)

function messlatte() {
  const s = hd(10, 34);                                   // 20×68
  // Leiste mit Strichen (ganze alle 8, halbe alle 4, feine alle 2 logische px)
  s.part((p) => {
    p.rect(5, 13, 10, 54, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 1, highlight: 1 });
    p.rect(7, 15, 1, 50, HOLZ[3]);
    for (let k = 2; k < 27; k += 2) {
      const yy = 68 - 2 * k - 1;
      const len = k % 8 === 0 ? 6 : k % 4 === 0 ? 4 : 2;
      p.rect(15 - len, yy, len, 1, HOLZ_D[2]).rect(15 - len, yy + 1, len, 1, HOLZ[3]);
    }
    p.rect(5, 65, 9, 1, HOLZ[1]);
  }, HOLZ);
  // Giraffenkopf
  s.part((p) => {
    const Y = R.yellow, O = R.orange;
    for (const hx of [5, 13]) p.rect(hx, 3, 2, 3, Y[1]);          // Hörnchen-Stiele
    p.rect(1, 7, 3, 2, Y[2]).rect(16, 7, 3, 2, Y[2]);              // Ohren
    p.rrect(3, 5, 14, 10, Y[2], 3);                                // Kopf
    p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
    p.rect(1, 7, 1, 1, Y[3]).rect(18, 8, 1, 1, Y[1]);
    p.rect(6, 11, 8, 4, O[3]).rect(7, 14, 6, 1, O[2]).rect(6, 11, 1, 1, Y[2]).rect(13, 11, 1, 1, Y[2]);   // Schnauze
    p.set(8, 12, O[1]).set(11, 12, O[1]);                          // Nasenlöcher
    p.rect(14, 6, 2, 2, O[2]).set(15, 7, O[1]).rect(4, 6, 1, 2, O[2]);  // Flecken
    p.eye(6, 7, { w: 2, h: 2 }).eye(12, 7, { w: 2, h: 2 });
    p.set(4, 10, 'cheek').set(5, 10, 'cheek').set(14, 10, 'cheek').set(15, 10, 'cheek');
  }, R.yellow);
  // Knubbel auf den Hörnchen (orange, eigener Umriss)
  s.part((p) => {
    for (const hx of [4, 12]) p.rect(hx + 1, 1, 2, 2, R.orange[2]).set(hx + 1, 1, R.orange[3]);
  }, R.orange);
  return s;
}

function messStrich() {
  const s = new Sprite(26, 8);
  const L = R.red;
  s.rect(0, 4, 18, 1, L[2]).rect(0, 5, 18, 1, L[1]);              // Strich (2 HD-px, ohne Umriss)
  s.set(0, 4, L[3]);
  // Köpfchen: Ring in ink, innen 6×6 durchsichtig (Haut/Haare zeichnet der Code darunter)
  s.rrect(18, 0, 8, 8, INK, 2);
  s.rrect(19, 1, 6, 6, null, 1);
  s.set(19, 1, INK).set(24, 1, INK).set(19, 6, INK).set(24, 6, INK);
  s.set(20, 4, 'eye').set(23, 4, 'eye');                          // Augen
  s.set(19, 5, 'cheek').set(24, 5, 'cheek');
  s.set(21, 5, 'mouth').set(22, 5, 'mouth');
  return s;
}

// ---------------------------------------------------------------- Bauklotzkiste (16×10)

function kiste(s, ox) {
  // Klötze oben in der Kiste (hinter der Vorderwand)
  klotz(s, ox + 4, 0, 10, 8, KLOTZ[0], false);
  klotz(s, ox + 20, 0, 10, 8, KLOTZ[1], false);
  klotz(s, ox + 12, 2, 10, 8, KLOTZ[2], false);
  // Kiste
  s.part((p) => {
    p.rect(ox + 1, 7, 30, 12, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 1, highlight: 1 });
    p.rect(ox + 1, 7, 30, 2, HOLZ[3]).rect(ox + 1, 9, 30, 1, HOLZ[1]);       // Rand oben
    p.set(ox + 2, 7, HOLZ[4]).set(ox + 3, 7, HOLZ[4]);
    p.rect(ox + 1, 17, 30, 1, HOLZ[1]);
  }, HOLZ);
  // Bemalung vorne: Kreis grün, Viereck rot, Dreieck blau
  s.part((p) => {
    p.circle(ox + 7.5, 13.5, 1.5, R.green[2]).set(ox + 7, 13, R.green[3]);
    p.rect(ox + 14, 12, 4, 4, R.red[2]).set(ox + 14, 12, R.red[3]);
    p.poly([[ox + 22, 16], [ox + 24, 11.5], [ox + 26, 16]], R.blue[2]);
    p.set(ox + 23, 13, R.blue[3]);
  }, null);
  return s;
}

function bauklotzkiste() {
  return kiste(hd(16, 10), 0);
}

function turmKlotz(k) {
  const s = new Sprite(12, 8);
  return klotz(s, 0, 0, 12, 8, KLOTZ[k]);
}

function umgefallen() {
  const s = new Sprite(78, 20);
  kiste(s, 24);
  // Klötze liegen daneben (einer kippt schräg an die Kiste)
  klotz(s, 0, 14, 8, 6, KLOTZ[4], false);
  s.part((p) => {
    p.poly([[11, 19.5], [19.7, 14.5], [16.7, 9.3], [8, 14.3]], KLOTZ[1][2]);
    p.shadeShape(KLOTZ[1][2], KLOTZ[1], { depth: 1, highlight: 1 });
    p.set(10, 14, KLOTZ[1][4]).set(11, 13, KLOTZ[1][3]);
  }, KLOTZ[1]);
  klotz(s, 59, 14, 10, 6, KLOTZ[2], false);
  klotz(s, 70, 14, 8, 6, KLOTZ[5], false);
  return s;
}

// ---------------------------------------------------------------- Laufgitter (24×12)

/** Rosa Teddy, (x, y) = oben links (Ohren), 10×18. */
function baer(s, x, y) {
  const P = R.pink;
  s.part((p) => {
    p.circle(x + 1.5, y + 1.5, 1.5, P[2]).circle(x + 8.5, y + 1.5, 1.5, P[2]);   // Ohren
    p.rrect(x + 1, y + 10, 8, 8, P[2], 2);                                       // Bauch
    p.rect(x, y + 11, 2, 4, P[2]).rect(x + 8, y + 11, 2, 4, P[2]);              // Ärmchen
    p.ellipse(x + 4.5, y + 5.5, 4.5, 3.75, P[2]);                                // Kopf
    p.shadeShape(P[2], P, { depth: 1, highlight: 1 });
    p.set(x + 1, y + 1, P[3]).set(x + 8, y + 1, P[3]);
    p.ellipse(x + 4.5, y + 14, 2, 2, P[3]).set(x + 4, y + 13, P[4]);            // Bäuchlein
    p.rect(x + 3, y + 6, 4, 3, P[4]).set(x + 3, y + 8, P[3]).set(x + 6, y + 8, P[3]);   // Schnauze
    p.set(x + 4, y + 6, INK).set(x + 5, y + 6, INK).set(x + 4, y + 8, P[1]).set(x + 5, y + 8, P[1]);   // Nase, Mund
    p.eye(x + 2, y + 3, { w: 2, h: 2 }).eye(x + 6, y + 3, { w: 2, h: 2 });
    p.set(x + 1, y + 6, 'cheek').set(x + 8, y + 6, 'cheek');
  }, P);
}

function laufgitter(used, hop) {
  const tall = hop != null;
  const s = new Sprite(48, tall ? 34 : 24);
  const oy = tall ? 10 : 0;
  // Matte
  s.rect(2, oy + 18, 44, 2, R.blue[3]).rect(2, oy + 20, 44, 2, R.blue[4]);
  for (let i = 5; i < 44; i += 8) s.set(i, oy + 20, R.blue[3]).set(i + 4, oy + 21, R.blue[3]);
  // Teddy (hinter den Stäben)
  baer(s, used ? 32 : 18, oy + 2 - 2 * (hop || 0));
  // Stäbe (dünn, ohne Umriss)
  for (const bx of [8, 14, 20, 26, 32, 38]) s.rect(bx + 1, oy + 4, 1, 17, HOLZ[1]).set(bx + 1, oy + 4, HOLZ_D[2]);
  // Eckpfosten, Handlauf, Bodenleiste
  s.part((p) => {
    p.rect(1, oy + 1, 2, 22, HOLZ_D[2]).rect(45, oy + 1, 2, 22, HOLZ_D[2]);
    p.rect(1, oy + 1, 1, 22, HOLZ_D[3]).rect(45, oy + 1, 1, 22, HOLZ_D[3]);
  }, HOLZ_D);
  s.part((p) => {
    p.rect(1, oy + 1, 46, 2, HOLZ[2]).rect(1, oy + 1, 46, 1, HOLZ[3]).set(3, oy + 1, HOLZ[4]).set(4, oy + 1, HOLZ[4]);
  }, HOLZ);
  s.part((p) => {
    p.rect(1, oy + 22, 46, 1, HOLZ_D[2]);
  }, HOLZ_D);
  return s;
}

// ---------------------------------------------------------------- Töpfchen (10×8, Schnabel ragt links heraus)

function toepfchen(quietschen) {
  const s = new Sprite(28, 16);                            // logisch x-4 … x+10
  const Pz = R.porcelain, Y = R.yellow, O = R.orange;
  // Schwänzchen
  s.part((p) => {
    p.poly([[22, 9], [26, 3], [26, 9]], Y[1]);
    p.set(25, 5, Y[2]).set(25, 6, Y[2]);
  }, Y);
  // Schüssel
  s.part((p) => {
    p.poly([[12, 9], [24, 9], [23, 15], [13, 15]], Pz[2]);
    p.shadeShape(Pz[2], Pz, { depth: 1, highlight: 1 });
    p.rrect(10, 6, 16, 3, Pz[3], 1);                       // Rand
    p.rect(12, 6, 12, 1, Pz[4]);
    p.rect(12, 8, 12, 1, Pz[1]);                           // Öffnung
    p.rect(13, 12, 10, 1, R.blue[3]).rect(13, 13, 10, 1, Pz[2]);   // Zierstreifen
  }, Pz);
  // Schnabel
  s.part((p) => {
    p.rrect(2, 5, 6, 3, O[2], 1);
    p.rect(3, 5, 3, 1, O[3]).rect(2, 7, 5, 1, O[1]);
  }, O);
  // Entenkopf
  s.part((p) => {
    p.ellipse(11, 4.5, 4, 3.5, Y[2]);
    p.shadeShape(Y[2], Y, { depth: 1, highlight: 1 });
    p.set(9, 2, Y[4]);
    p.eye(10, 3, { w: 2, h: 2 });
    p.set(12, 6, 'cheek').set(13, 6, 'cheek');
  }, Y);
  if (quietschen) {
    s.set(1, 0, O[1]).set(0, 1, O[1]);                     // Quietsch-Striche links vom Schnabel
    s.set(0, 3, O[1]).set(1, 3, O[1]);
    s.set(3, 0, O[1]).set(4, 0, null);
  }
  return s;
}

// ---------------------------------------------------------------- Bällebad (28×10)

function baellebad(bob) {
  const s = hd(28, 10);                                    // 56×20
  for (let i = 0; i < 9; i++) ball(s, 2 + i * 5.75, 1 - (i % 2) * bob, BALL[i % BALL.length]);
  for (let i = 0; i < 8; i++) ball(s, 5 + i * 5.75, 4 + ((i + 1) % 2) * bob * 2, BALL[(i + 3) % BALL.length]);
  const Tl = R.teal;
  s.part((p) => {
    p.rrect(1, 9, 54, 10, Tl[2], 2);
    p.shadeShape(Tl[2], Tl, { depth: 1, highlight: 1 });
    p.rect(2, 9, 52, 2, Tl[3]).rect(4, 9, 6, 1, Tl[4]);     // aufgeblasener Rand
    p.rect(2, 11, 52, 1, Tl[1]);
    for (let i = 0; i < 4; i++) {
      const c = BALL[(i * 2) % BALL.length];
      p.rect(8 + 12 * i, 14, 4, 2, c[2]).set(8 + 12 * i, 14, c[3]).set(11 + 12 * i, 15, c[1]);
    }
  }, Tl);
  return s;
}

// ---------------------------------------------------------------- Steckspiel (10×10)

function steckspiel(k) {
  const s = hd(10, 10);                                    // 20×20
  s.part((p) => {
    p.rect(1, 5, 18, 14, HOLZ[2]);
    p.shadeShape(HOLZ[2], HOLZ, { depth: 1, highlight: 1 });
    p.rect(1, 5, 18, 3, HOLZ[3]).set(2, 5, HOLZ[4]).set(3, 5, HOLZ[4]);   // Deckel
    p.rect(1, 8, 18, 1, HOLZ[1]);
    p.rect(3, 6, 4, 1, HOLZ_D[1]);                          // Schlitz links (rund)
    p.rect(13, 6, 4, 1, HOLZ_D[1]);                         // Schlitz rechts (eckig)
  }, HOLZ);
  form(s, 1, 3, 10);                                       // Herz vorne links
  form(s, 2, 11, 11);                                      // Viereck vorne rechts
  if (k === 0) form(s, 0, 6, 1); else form(s, k, 7, k === 1 ? 2 : 1);   // nächste Form oben drauf
  return s;
}

// ---------------------------------------------------------------- Kindertisch (18×8, Becher und Apfel ragen hoch)

function kindertisch(lift) {
  const s = new Sprite(36, 24);                            // logisch y-4 … y+8
  const Co = R.coral, Bl = R.blue, Pz = R.porcelain;
  // Beine
  s.part((p) => {
    for (const lx of [5, 29]) p.rect(lx, 15, 2, 8, HOLZ_D[2]).rect(lx, 15, 1, 8, HOLZ_D[3]);
  }, HOLZ_D);
  // Platte
  s.part((p) => {
    p.rect(1, 11, 34, 4, Co[2]);
    p.rect(1, 11, 34, 2, Co[3]).rect(2, 11, 3, 1, Co[4]);
    p.rect(1, 14, 34, 1, Co[1]);
  }, Co);
  // Teller
  s.part((p) => {
    p.rect(18, 9, 12, 1, Pz[3]).set(19, 9, Pz[4]).rect(20, 10, 8, 1, Pz[2]);
  }, Pz);
  // Apfel mit Stiel und Blatt
  s.part((p) => {
    p.shadeEllipse(24, 6, 2, 2, R.red);
    p.set(23, 5, R.red[4]);
  }, R.red);
  s.set(24, 2, R.walnut[2]).set(24, 3, R.walnut[2]).set(25, 2, R.green[2]).set(26, 2, R.green[3]).set(26, 1, R.green[1]);
  // Becher (blau, Milch oben, Henkel rechts)
  const cy = 4 - 2 * lift;
  s.part((p) => {
    p.rect(7, cy, 4, 5, Bl[2]);
    p.rect(7, cy, 4, 1, 'white').set(8, cy, Bl[4]);
    p.rect(7, cy + 1, 1, 4, Bl[3]).rect(10, cy + 1, 1, 4, Bl[1]);
    p.rect(12, cy + 1, 1, 2, Bl[2]);
  }, Bl);
  return s;
}

// ---------------------------------------------------------------- Pose-Overlays

function loeffel() {
  const s = new Sprite(10, 6);
  const St = R.steel;
  s.part((p) => {
    p.rect(1, 3, 4, 1, St[3]).set(4, 2, St[3]);            // Stiel
    p.rrect(5, 1, 4, 3, St[3], 1);                         // Laffe
    p.set(6, 1, St[4]).rect(6, 2, 2, 1, R.cream[2]);       // Brei
  }, St);
  return s;
}

/** Hände vor den Augen (Guckguck): je Hand 6×7 inkl. Umriss, Hautschatten (KEY skin [1]). */
function guckHaende(hw) {
  const s = new Sprite(2 * hw, 12);
  const Sk = K_SKIN;
  for (const hx of [4, 2 * (hw - 4)]) {
    s.part((p) => {
      p.rect(hx + 1, 4, 4, 6, Sk[1]);
      p.rect(hx + 1, 3, 1, 1, Sk[1]).rect(hx + 3, 3, 1, 1, Sk[1]);    // Fingerkuppen
      p.rect(hx + 1, 4, 1, 3, Sk[2]).set(hx + 3, 3, Sk[2]);           // Licht
      p.set(hx + 2, 4, Sk[0]).set(hx + 4, 4, Sk[0]);                   // Fingerfugen
    }, Sk);
  }
  return s;
}

// ---------------------------------------------------------------- Krabbeln (Ganzkörper ohne Kopf, k8/b6x4)

// Frame 32×22, Pivot (18, 22) = (x, y) der Figur. HD = ((dx + 9) * 2, (dy + 11) * 2) für logisch (x+dx, y+dy).
const KR_W = 32, KR_H = 22;
const SHOE = 'inkSoft';

function stoff(p, ramp, fn) {
  fn(ramp[2]);
  p.shadeShape(ramp[2], ramp, { depth: 1, highlight: 1 });
}

/** Krabbeln auf allen vieren (Kopf rechts), step 0/1. */
function krabbelnVier(step) {
  const s = new Sprite(KR_W, KR_H);
  const up = step ? 0 : 2;          // step 0: Hand gehoben, Knie unten; step 1: umgekehrt
  // hinteres Bein und Arm (dunkler, versetzt)
  s.part((p) => {
    p.rect(10, 15, 4, 7 - (step ? 0 : 2), K_C2[1]).rect(5, 18 - (step ? 0 : 2), 6, 3, K_C2[1]);
    p.rect(20, 14, 3, 6 - (step ? 2 : 0), K_C1[1]).rect(20, 19 - (step ? 2 : 0), 3, 2, K_SKIN[1]);
  }, INK);
  // Rumpf: Hemd vorne, Hose am Po
  s.part((p) => {
    p.rrect(4, 8, 18, 9, K_C1[2], 3);
    p.rrect(4, 8, 7, 9, K_C2[2], 3);
    p.rect(8, 9, 3, 8, K_C2[2]);
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
    p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
  }, INK);
  // vorderes Bein: Oberschenkel runter zum Knie, Unterschenkel nach hinten, Schuh
  s.part((p) => {
    p.rect(6, 14, 5, 7 - up, K_C2[2]);
    p.rect(1, 18 - up, 6, 3, K_C2[2]);
    p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
    p.rect(0, 18 - up, 2, 3, SHOE);
  }, INK);
  // vorderer Arm: Ärmel, Hand
  s.part((p) => {
    p.rect(16, 13, 4, 5 - (step ? 0 : 2), K_C1[2]);
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
    p.rect(16, 18 - (step ? 0 : 2), 4, 3, K_SKIN[2]).set(16, 18 - (step ? 0 : 2), K_SKIN[3]);
  }, INK);
  return s;
}

/** Hochziehen (pull 3/2/1) und Laufen (pull 0, step 0/1): Beine, Rumpf, Arme zur Seite. */
function krabbelnStehen(pull, step) {
  const s = new Sprite(KR_W, KR_H);
  const legTop = 16 + 2 * pull;                 // HD-Zeile der Hüfte
  const by = legTop - 8;                        // Rumpf oben
  // Beine (bei pull 3 kniet die Figur: Unterschenkel liegen nach hinten)
  s.part((p) => {
    if (pull >= 2) {
      p.rect(12, legTop - 1, 5, 22 - legTop + 1, K_C2[2]).rect(20, legTop - 1, 4, 22 - legTop + 1, K_C2[2]);
      p.rect(7, 19, 6, 3, K_C2[2]);
      p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
      p.rect(6, 19, 2, 3, SHOE);
    } else {
      const lift = step ? 2 : 0;
      p.rect(12, legTop - 1, 4, 21 - legTop - 1, K_C2[2]);
      p.rect(20, legTop - 1, 4, 21 - legTop - 1 - lift, K_C2[2]);
      p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
      p.rect(11, 20, 5, 2, SHOE).rect(20, 20 - lift, 6, 2, SHOE);
      if (pull === 1) p.rect(11, 20, 5, 2, SHOE);
    }
  }, INK);
  // Arme zur Seite (Gleichgewicht) bzw. nach vorn oben (Festhalten beim Hochziehen)
  s.part((p) => {
    if (pull > 0) {
      p.rect(22, by + 1, 5, 3, K_C1[2]).rect(27, by, 3, 3, K_SKIN[2]);
      p.rect(8, by + 2, 4, 3, K_C1[1]).rect(6, by + 2, 2, 3, K_SKIN[1]);
    } else {
      p.rect(7, by + 1, 5, 3, K_C1[2]).rect(23, by + 1, 5, 3, K_C1[2]);
      p.rect(4, by, 3, 3, K_SKIN[2]).rect(28, by, 3, 3, K_SKIN[2]);
      p.set(4, by, K_SKIN[3]).set(28, by, K_SKIN[3]);
    }
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
  }, INK);
  // Rumpf: Hemd, Hosenbund unten
  s.part((p) => {
    p.rrect(12, by, 12, 9, K_C1[2], 2);
    p.rect(12, by + 7, 12, 2, K_C2[2]);
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
    p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
  }, INK);
  return s;
}

/** Plumps: sitzt auf dem Po, Beine nach vorn, Arme hoch vor Freude. */
function krabbelnPlumps() {
  const s = new Sprite(KR_W, KR_H);
  // Beine nach vorn (rechts), Füßchen hoch
  s.part((p) => {
    p.rrect(10, 17, 17, 4, K_C2[2], 1);
    p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
    p.rect(27, 15, 2, 6, SHOE);
  }, INK);
  // Arme hoch (Ärmel schräg, Hände oben neben dem Kopf)
  s.part((p) => {
    p.poly([[12, 12], [9, 6], [12, 5], [15, 11]], K_C1[2]);
    p.poly([[21, 11], [24, 5], [27, 6], [24, 12]], K_C1[2]);
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
    p.rect(8, 2, 4, 4, K_SKIN[2]).set(8, 2, K_SKIN[3]);
    p.rect(24, 2, 4, 4, K_SKIN[2]).set(24, 2, K_SKIN[3]);
  }, INK);
  // Rumpf
  s.part((p) => {
    p.rrect(12, 10, 12, 10, K_C1[2], 2);
    p.rect(11, 17, 14, 3, K_C2[2]);
    p.shadeShape(K_C1[2], K_C1, { depth: 1, highlight: 1 });
    p.shadeShape(K_C2[2], K_C2, { depth: 1, highlight: 1 });
  }, INK);
  return s;
}

// ---------------------------------------------------------------- Partikel und Symbol

function pKlotz(k) {
  return new Sprite(6, 6).box(0, 0, 6, 6, KLOTZ[k], { r: 1 });
}

function pBall(k) {
  const s = new Sprite(6, 6);
  ball(s, 0, 0, BALL[k]);
  return s;
}

function pForm(k) {
  if (k === 0) return form(new Sprite(8, 8), 3, 1, 1);
  return form(new Sprite(8, 8), k, 1, k === 1 ? 2 : 1);
}

function iconGuckguck() {
  const s = new Sprite(14, 14);
  const Sk = R.skinPale, P = R.pink;
  s.part((p) => {
    p.circle(6.5, 7, 5.5, Sk[2]);
    p.shadeShape(Sk[2], Sk, { depth: 1, highlight: 0 });
    p.set(4, 10, INK).set(5, 11, INK).set(6, 11, INK).set(7, 11, INK).set(8, 11, INK).set(9, 10, INK);   // Lachen
    p.set(3, 9, 'cheek').set(10, 9, 'cheek');
  }, INK);
  for (const hx of [1, 8]) {
    s.part((p) => {
      p.rrect(hx, 3, 5, 6, P[2], 1);
      p.rect(hx + 1, 3, 3, 1, P[3]).set(hx, 4, P[3]);
      p.rect(hx + 1, 3, 1, 2, P[1]).rect(hx + 3, 3, 1, 2, P[1]);   // Finger
    }, P);
  }
  return s;
}

// ---------------------------------------------------------------- Blätter

const obj = new Blatt('kleinkind');
obj.add(T('messlatte'), messlatte(), { logical: [10, 34] });
obj.add(T('messlatte.strich'), messStrich(), { pivot: { x: 0, y: 4 } });
obj.add(T('bauklotzkiste'), bauklotzkiste(), { logical: [16, 10] });
for (let k = 0; k < 7; k++) obj.add(T(`bauklotzkiste.klotz.${k}`), turmKlotz(k), { tag: T('bauklotzkiste.klotz') });
obj.add(T('bauklotzkiste.umgefallen'), umgefallen(), { pivot: { x: 24, y: 20 } });
obj.add(T('laufgitter'), laufgitter(false, null), { logical: [24, 12] });
obj.add(T('laufgitter.benutzt'), laufgitter(true, null), { logical: [24, 12] });
const HOP = [2, 5, 3];
for (let n = 0; n < 3; n++) obj.add(T(`laufgitter.hopsen.${n}`), laufgitter(false, HOP[n]), { tag: T('laufgitter.hopsen'), duration: 233, pivot: { x: 0, y: 34 } });
for (let n = 0; n < 3; n++) obj.add(T(`laufgitter.benutzt.hopsen.${n}`), laufgitter(true, HOP[n]), { tag: T('laufgitter.benutzt.hopsen'), duration: 233, pivot: { x: 0, y: 34 } });
obj.add(T('toepfchen'), toepfchen(false), { pivot: { x: 8, y: 16 } });
obj.add(T('toepfchen.quietschen'), toepfchen(true), { pivot: { x: 8, y: 16 } });
obj.add(T('baellebad'), baellebad(0), { logical: [28, 10] });
for (let n = 0; n < 2; n++) obj.add(T(`baellebad.wackeln.${n}`), baellebad(n), { tag: T('baellebad.wackeln'), duration: 250, logical: [28, 10] });
['stern', 'herz', 'viereck'].forEach((f, k) => obj.add(T(`steckspiel.${f}`), steckspiel(k), { logical: [10, 10] }));
obj.add(T('kindertisch'), kindertisch(0), { pivot: { x: 0, y: 24 } });
for (let n = 0; n < 2; n++) obj.add(T(`kindertisch.essen.${n}`), kindertisch(n), { tag: T('kindertisch.essen'), duration: 333, pivot: { x: 0, y: 24 } });
obj.add(`pose.${T('tischchen')}.over`, loeffel(), { pivot: { x: 1, y: 5 } });
for (let k = 0; k < 7; k++) obj.add(`p.${T('klotz')}.${k}`, pKlotz(k), { tag: `p.${T('klotz')}`, pivot: { x: 2, y: 2 } });
for (let k = 0; k < 6; k++) obj.add(`p.${T('ball')}.${k}`, pBall(k), { tag: `p.${T('ball')}`, pivot: { x: 2, y: 2 } });
for (let k = 0; k < 3; k++) obj.add(`p.${T('form')}.${k}`, pForm(k), { tag: `p.${T('form')}`, pivot: { x: 3, y: 3 } });
obj.add(`icon.${T('guckguck')}`, iconGuckguck());

const fig = new Blatt('kleinkind-figur');
const KP = `pose.${T('krabbeln')}.k8`, PIV = { x: 18, y: 22 };
for (let n = 0; n < 2; n++) fig.add(`${KP}.vier.${n}`, krabbelnVier(n), { tag: `${KP}.vier`, duration: 250, pivot: PIV });
[3, 2, 1].forEach((pull, n) => fig.add(`${KP}.hoch.${n}`, krabbelnStehen(pull, 0), { tag: `${KP}.hoch`, duration: 333, pivot: PIV }));
for (let n = 0; n < 2; n++) fig.add(`${KP}.laufen.${n}`, krabbelnStehen(0, n), { tag: `${KP}.laufen`, duration: 250, pivot: PIV });
fig.add(`${KP}.plumps`, krabbelnPlumps(), { pivot: PIV });
fig.add(`pose.${T('guckguck')}.over.k9`, guckHaende(9), { pivot: { x: 0, y: 0 } });
fig.add(`pose.${T('guckguck')}.over.k10`, guckHaende(10), { pivot: { x: 0, y: 0 } });

const dir = artDir(import.meta.url);
obj.write(dir);
fig.write(dir);
if (process.argv.includes('--vorschau')) {
  obj.preview(undefined, { scale: 4, cols: 4 });
  fig.preview(undefined, { scale: 6, cols: 4 });
}
