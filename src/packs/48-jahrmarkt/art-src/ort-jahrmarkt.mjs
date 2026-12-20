// Ortsbild „Jahrmarkt“ (plan/04 §7): HD-Nachbau von backdrop() aus 10-ort.js.
// Start: node src/packs/48-jahrmarkt/art-src/ort-jahrmarkt.mjs [--vorschau]
//
// Bestand (Frame -> Herkunft in src/packs/48-jahrmarkt/10-ort.js):
//   ort.jahrmarkt             1080×528 (2·L.width 540 × 2·PS.MAX_H 264), Anker oben links = logisch (0, -48),
//                             d. h. Sprite-px (sx, sy) = logisch (sx/2, sy/2 - 48). Inhalt = backdrop() statisch:
//                             ferne Hügel HUEGEL [60/140, 270/150, 470/130] ab y 140, fünf blasse Zelte ZELTE
//                             (x 40 rot, 150 blau, 330 gelb, 430 türkis, 520 blau; Dach ab y 146, Wand 167–190,
//                             vier Streifen je Wand), Wimpelkette y 136 (Wimpel alle 15 px ab x 6, Farben WIMPEL),
//                             Hecke y 179–190 (Buckel alle 22 px), Festwiese ab BODEN 190: Grasrand 190,
//                             Sägemehlweg 191–201, Gras 202–207 mit Büscheln und Blüten (24 Stellen, jede 3. blüht),
//                             dunkles Gras ab 208. Himmel bleibt durchsichtig (L.sky). Kein Umriss (Kulisse).
//                             Laufweg levels[0]: floorY 190, walk [6, 534]; keine Räume, Treppen, Hotspots, Türen.
//                             Themenflächen: Wiese = RAMPS.grass (Mitte = C.grass = A.theme('gras')),
//                             Hecke = RAMPS.leaf (Mitte = C.grassDark = A.theme('laubDunkel')), Hügel = grass4/3,
//                             Baumgruppen = leaf4 + grass4 – der Kern kann je Rampe umfärben (§5.6).
//   ort.jahrmarkt.ballon.rot  8×20, Pivot (3, 3) = logischer Punkt (x, y) aus backdropDyn() (ferner Ballon i = 0)
//   ort.jahrmarkt.ballon.gelb dito, i = 1 (FERN_B[1])
//   ort.jahrmarkt.ballon.lila dito, i = 2 (FERN_B[2]); Bewegung (Steigen, Schaukeln) bleibt Code
//   (ui.ort.jahrmarkt steht nur im Objektblatt jahrmarkt.json: Frame-Namen sind je Pack eindeutig, und ein Blatt
//   nur aus ort.*-Frames lädt der Kern erst in Phase 2 nach, das Ortssymbol braucht die Leiste aber sofort.)
// Nicht als Bild: Nacht (Abdunkeln macht der Kern; die Lichter zeichnet der Hook licht() an den Objekten),
// davonfliegende Ballons (Hook ballons(), Farbe je Hand-Ding), Objekte des Packs (eigenes Blatt 'jahrmarkt').
import { Sprite, RAMPS } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const BREITE = 540, MAX_H = 264, TOP = 48, BODEN = 190;
const W = 2 * BREITE, H = 2 * MAX_H;
const X = (lx) => 2 * lx;               // logisch -> Sprite-px
const Y = (ly) => 2 * (ly + TOP);

// kleiner fester Zufall, damit jedes Bauen dasselbe Bild ergibt
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRASS = RAMPS.grass, LEAF = RAMPS.leaf, BIRCH = RAMPS.birch;

// ---------------------------------------------------------------- ferne Hügel
// Hügel nur aus der Gras-Rampe (heute mix(gras, weiß)), Baumkronen aus der Laub-Rampe: so trifft die
// Jahreszeit-Umfärbung (Rampe -> Themenrampe, §5.6) alles Grüne richtig
const HUEGEL = [[60, 140], [270, 150], [470, 130]];   // [Mitte x, Breite] logisch wie heute
const TREES = [[-0.42, 2], [0.18, 3]];                // [Lage auf dem Hügel (Anteil von w), Kronen]

function huegel(s) {
  const base = GRASS[4], shade = GRASS[3];
  for (const [cx, w] of HUEGEL) {
    const c2 = X(cx);
    const y0 = Y(139), y1 = Y(BODEN);
    const half = (sy) => {
      const t = Math.min(1, Math.max(0, (sy / 2 - TOP - 139) / 31));
      return w * Math.pow(t, 0.55);                  // Sprite-px; oben rund, unten volle Breite w (= 2·w/2)
    };
    for (let sy = y0; sy < y1; sy++) {
      const hw = half(sy + 0.5);
      if (hw < 1) continue;
      for (let sx = Math.round(c2 - hw); sx < Math.round(c2 + hw); sx++) {
        // Licht von oben links: rechte Flanke im Schatten, Grenze folgt der Wölbung, Übergang 2 px gerastert
        const u = (sx + 0.5 - c2) / hw;
        const edge = 0.5 + 0.14 * Math.max(0, 1 - (sy - y0) / 40);
        let c = base;
        if (u > edge + 0.04) c = shade;
        else if (u > edge && (sx + sy) % 2 === 0) c = shade;
        s.set(sx, sy, c);
      }
    }
    // ferne Baumgruppen hinter der Hecke (blass, ohne Umriss): runde Kronen, Stämme verdeckt
    const crown = LEAF[4], lit = GRASS[4];
    for (const [u, n] of TREES) {
      const bx = Math.round(c2 + u * w);
      for (let k = 0; k < n; k++) {
        const tx = bx + k * 9, ty = Y(178) - (k % 2) * 3, rr = 6 - (k % 2);
        if (tx < -6 || tx > W + 6) continue;
        s.circle(tx, ty, rr, crown);
        s.ellipse(tx - 2, ty - rr + 2, 2.5, 1.5, lit);
      }
    }
  }
}

// ---------------------------------------------------------------- Zelte
// Rampen je Zeltfarbe: [Schatten, Grund, Licht], dazu die Fähnchenfarbe (kräftiger, damit sie vor dem
// Himmel steht). Weiß: warm im Licht, kühl (lavendel) im Schatten.
const ZELT = [
  { c: ['coral3', 'coral4', 'cream3'], f: ['coral3', 'coral4'] },      // 0 rot  (heute mix(C.red, weiß, .62))
  { c: ['blue3', 'blue4', 'glass3'], f: ['blue3', 'blue4'] },          // 1 blau
  { c: ['sand2', 'yellow3', 'yellow4'], f: ['yellow3', 'yellow4'] },   // 2 gelb
  { c: ['teal3', 'teal4', 'water4'], f: ['teal3', 'teal4'] },          // 3 türkis
];
const WEISS = ['lavender3', 'cream3', 'cream3'];
const ZELTE = [[40, 0], [150, 1], [330, 2], [430, 3], [520, 1]];

function zelt(colIdx) {
  const T = ZELT[colIdx].c, FL = ZELT[colIdx].f;
  const s = new Sprite(84, 92);                  // Unterkante = Boden (y 190), Mitte x 42 = logisch zx
  const cx = 42, apex = 14, base = 46;           // Dachspitze y 151, Dachfuß/Wand y 167
  const HW = 38;                                 // Dach 76 breit (Wand 72, kleiner Überstand)
  const hwAt = (y) => 2 + (HW - 2) * Math.pow((y - apex) / (base - apex), 1.3);
  const tone = (isCol, u) => {
    const r = isCol ? T : WEISS;
    if (u > 0.3) return r[0];
    if (u < -0.82) return r[2];
    return r[1];
  };
  // Mast und Fähnchen (Mast links der Mitte wie heute: x zx-1)
  s.rect(cx - 2, 2, 2, apex - 1, 'steel3').rect(cx - 2, 2, 1, apex - 1, 'cream3');
  s.poly([[cx, 3], [cx + 10, 5], [cx, 8]], FL[0]);
  s.rect(cx, 3, 6, 1, FL[1]);
  // Dach: Kegel mit 8 Bahnen (gebogene Seiten), Licht oben links
  for (let y = apex; y < base; y++) {
    const hw = hwAt(y + 0.5);
    for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) {
      const u = (x + 0.5 - cx) / hw;
      const k = Math.min(7, Math.max(0, Math.floor(((u + 1) / 2) * 8)));
      s.set(x, y, tone(k % 2 === 0, u));
    }
  }
  // Knauf auf der Spitze
  s.rect(cx - 2, apex - 3, 4, 3, T[1]).set(cx - 2, apex - 3, T[2]).set(cx + 1, apex - 1, T[0]);
  // Wand mit vier Farbstreifen (heute zx-15+9k, 4 breit -> Sprite 8 breit)
  const wl = cx - 36;
  for (let y = base; y < 92; y++) {
    for (let x = wl; x < wl + 72; x++) {
      const o = x - cx;
      const isCol = [-30, -12, 6, 24].some((a) => o >= a && o < a + 8);
      const u = (x + 0.5 - cx) / 36;
      let c = tone(isCol, u);
      if (y >= 90) c = (isCol ? T : WEISS)[0];                       // Fuß im Schatten
      s.set(x, y, c);
    }
  }
  // Schatten unter dem Dachrand
  for (let x = wl; x < wl + 72; x++) {
    const o = x - cx;
    const isCol = [-30, -12, 6, 24].some((a) => o >= a && o < a + 8);
    s.set(x, base + 3, (isCol ? T : WEISS)[0]);
  }
  // Volant: Bogenkante unter dem Dach, Farben passend zu den Dachbahnen
  const n = 8, bw = (2 * HW) / n;
  for (let k = 0; k < n; k++) {
    const x0 = cx - HW + k * bw, mx = x0 + bw / 2;
    for (let x = Math.floor(x0); x < Math.ceil(x0 + bw); x++) {
      const d = Math.abs(x + 0.5 - mx) / (bw / 2);
      const depth = Math.round(4 * Math.sqrt(Math.max(0, 1 - d * d)));
      const u = (x + 0.5 - cx) / HW;
      for (let y = base; y < base + depth; y++) s.set(x, y, tone(k % 2 === 0, u));
      if (depth > 0) s.set(x, base + depth, (k % 2 === 0 ? T : WEISS)[0]);
    }
  }
  return s;
}

// ---------------------------------------------------------------- Wimpelkette
const WIMPEL = [['coral4', 'coral3'], ['yellow4', 'yellow3'], ['blue3', 'blue2'], ['green4', 'green3'], ['pink4', 'pink3']];
const WIMPEL_FORM = ['########', '########', '.######.', '.######.', '..####..', '..####..', '...##...'];

function wimpelkette(s) {
  const sy = Y(136) + 1;
  // Schnur: zwischen zwei Wimpeln hängt sie 1 px durch (heute gerade, 1 logischer px)
  for (let x = 0; x < W; x++) {
    const m = (x - 12 + 30 * 100) % 30;                 // Wimpelabstand 15 logisch = 30 Sprite-px
    s.set(x, sy + (m > 9 && m < 21 ? 1 : 0), 'steel3');
  }
  for (let x = 6, i = 0; x < BREITE; x += 15, i++) {
    const [hi, lo] = WIMPEL[i % WIMPEL.length];
    WIMPEL_FORM.forEach((row, j) => {
      for (let k = 0; k < 8; k++) if (row[k] === '#') s.set(X(x) + k, sy + 1 + j, k < 4 ? hi : lo);
    });
  }
}

// ---------------------------------------------------------------- Hecke
function hecke(s) {
  const r = rng(182);
  const top = Y(182), bot = Y(BODEN);           // 460 … 476
  s.rect(0, top, W, bot - top, LEAF[2]);
  // große Buckel (heute alle 22 px, 14 breit) und kleine Polster dazwischen
  for (let x = 0; x < BREITE + 22; x += 22) {
    const bx = X(x + 3) + 14;
    s.ellipse(bx, top + 2, 14, 7, LEAF[2]);
    s.ellipse(bx + 22, top + 1, 8, 3, LEAF[2]);
  }
  // Licht oben links auf jedem Buckel, dazwischen leise Blattbögen
  for (let x = 0; x < BREITE + 22; x += 22) {
    const bx = X(x + 3) + 14;
    s.ellipse(bx - 3, top - 1, 9, 3, LEAF[3]);
    s.ellipse(bx - 5, top - 3, 4, 1, LEAF[4]);
    s.ellipse(bx + 20, top, 5, 1, LEAF[3]);
  }
  // Blattbögen (kleine dunkle Kerben) als Laubstruktur
  for (let y = top + 5; y < bot - 3; y += 4) {
    for (let x = ((y / 4) % 2) * 5; x < W; x += 10) {
      const jx = x + Math.floor(r() * 4), jy = y + Math.floor(r() * 2);
      if (s.get(jx, jy) !== LEAF[2]) continue;
      s.set(jx, jy, LEAF[1]).set(jx + 1, jy + 1, LEAF[1]).set(jx + 2, jy, LEAF[1]);
      if (y < top + 9 && r() < 0.5) s.set(jx + 1, jy - 1, LEAF[3]);
    }
  }
  // Fuß der Hecke im Schatten
  s.rect(0, bot - 2, W, 2, LEAF[1]);
  for (let x = 0; x < W; x += 3 + Math.floor(r() * 4)) s.set(x, bot - 3, LEAF[1]);
}

// ---------------------------------------------------------------- Festwiese und Sägemehlweg
const BLUETE = [['pink2', 'pink4'], ['yellow2', 'orange3'], ['cream3', 'yellow3'], ['lilac2', 'lilac4']];

function wiese(s) {
  const r = rng(190);
  const g0 = Y(BODEN);                           // 476
  // Grasrand unter der Hecke
  s.rect(0, g0, W, 2, GRASS[2]).rect(0, g0, W, 1, GRASS[3]);
  // Weg 191–201 (Sprite 478–501)
  const p0 = Y(191), p1 = Y(202);
  s.rect(0, p0, W, p1 - p0, BIRCH[4]);
  s.rect(0, p0, W, 1, 'cream2');
  s.rect(0, p1 - 3, W, 2, BIRCH[3]);
  s.rect(0, p1 - 1, W, 1, BIRCH[2]);
  // Sägemehl: kleine Späne, wenige dunkle Körner, ein paar helle Flecken
  for (let i = 0; i < 230; i++) {
    const x = Math.floor(r() * W), y = p0 + 2 + Math.floor(r() * (p1 - p0 - 6));
    const k = r();
    if (k < 0.62) s.rect(x, y, 2, 1, BIRCH[3]);
    else if (k < 0.82) s.set(x, y, BIRCH[2]);
    else s.rect(x, y, 2, 1, 'cream3');
  }
  // Wiese 202–216
  const w0 = Y(202), w1 = Y(208);
  s.rect(0, w0, W, H - w0, GRASS[2]);
  s.rect(0, w1, W, H - w1, GRASS[1]);
  // Grashalme greifen über den Wegrand
  for (let x = 2; x < W; x += 9 + Math.floor(r() * 14)) {
    const h = 2 + Math.floor(r() * 3);
    s.rect(x, w0 - h, 1, h, GRASS[2]).set(x, w0 - h, GRASS[3]);
    if (r() < 0.6) s.rect(x + 2, w0 - h + 1, 1, h - 1, GRASS[2]);
  }
  // gezackte Kante zum dunklen Gras
  for (let x = 0; x < W; x++) {
    const up = (x * 7 + Math.floor(x / 5)) % 6;
    if (up < 2) s.rect(x, w1 - 1 - up, 1, 1 + up, GRASS[1]);
  }
  // heutige Büschel (24 Stellen) und Blüten an jeder dritten
  for (let i = 0; i < 24; i++) {
    const x = 9 + i * 22, y = 204 + (i * 5) % 6;
    const sx = X(x), sy = Y(y);
    // Büschel: drei Halme, mittlerer am längsten
    s.rect(sx + 1, sy - 2, 1, 4, GRASS[3]).rect(sx - 1, sy, 1, 2, GRASS[3]).rect(sx + 3, sy - 1, 1, 3, GRASS[3]);
    s.set(sx + 1, sy - 3, GRASS[4]);
    if (i % 3 === 0) {
      const [pc, cc] = BLUETE[i % BLUETE.length];
      const fx = X(x + 5) + 1, fy = Y(y - 2);
      s.rect(fx, fy + 2, 1, 3, GRASS[1]);                          // Stiel
      s.rect(fx - 1, fy, 3, 1, pc).rect(fx, fy - 1, 1, 3, pc);      // vier Blütenblätter
      s.set(fx - 1, fy - 1, pc).set(fx + 1, fy + 1, pc);
      s.set(fx, fy, cc);                                            // Mitte
    }
  }
  // ein paar zusätzliche helle Halme und Kleeblätter, sparsam
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(r() * W), y = w0 + 3 + Math.floor(r() * (H - w0 - 5));
    const dark = y >= w1;
    if (s.get(x, y) !== (dark ? GRASS[1] : GRASS[2])) continue;
    s.rect(x, y, 1, 2, dark ? GRASS[2] : GRASS[3]);
  }
}

function ortsbild() {
  const s = new Sprite(W, H);
  huegel(s);
  for (const [zx, ci] of ZELTE) {
    const z = zelt(ci);
    s.blit(z, X(zx) - 42, Y(BODEN) - z.h);
  }
  wimpelkette(s);
  hecke(s);
  wiese(s);
  return s;
}

// ---------------------------------------------------------------- ferne Ballons (Teile für backdropDyn)
const FERN = [['ballon.rot', 'coral'], ['ballon.gelb', 'yellow'], ['ballon.lila', 'lavender']];

function fernBallon(ramp) {
  const R = RAMPS[ramp];
  const s = new Sprite(8, 20);
  // Pivot (3, 3) = logisch (x, y); Körper heute x-1…x+1, y-1…y+3 -> Sprite 1…6, 1…10
  s.ellipse(3.5, 5, 2.6, 4, R[2]);
  s.rect(2, 9, 3, 1, R[2]);
  s.set(5, 6, R[1]).set(5, 7, R[1]).set(4, 8, R[1]).set(5, 5, R[1]);
  s.set(2, 3, R[4]).set(2, 4, R[4]).set(3, 2, R[3]);
  s.rect(3, 10, 2, 1, R[1]);                    // Knoten
  // Schnur (heute x, y+4…y+7) leicht geschwungen
  for (let y = 11; y < 20; y++) s.set(y % 6 < 3 ? 3 : 4, y, 'steel3');
  return s;
}

const sheet = new SheetBuilder('ort-jahrmarkt');
sheet.add('ort.jahrmarkt', ortsbild(), { logical: [BREITE, MAX_H] });
for (const [name, ramp] of FERN) sheet.add(`ort.jahrmarkt.${name}`, fernBallon(ramp), { pivot: { x: 3, y: 3 } });
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) sheet.preview();
