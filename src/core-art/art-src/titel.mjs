// Startbildschirm (plan/06 §2, Spur T1): Logo „Puppenstube“ in Pixelschrift, Knopfbilder, Vögel und Funkeln.
// Herkunft: src/core/64-titel.js. Eigenes Blatt ui_titel (sortiert nach ui_spiele, die Seiten davor bleiben gleich).
// Start: node src/core-art/art-src/titel.mjs [--vorschau]
//
// Frames (Sprite-px = 2× logisch)
//   ui.titel.logo.<0..10>   je ein Buchstabe von „Puppenstube“ auf der ganzen Logo-Fläche (der Bau trimmt, die Lage
//                           bleibt): runde, bunte Bubble-Buchstaben mit dunklem Rand, Creme-Kante und Tiefe darunter.
//                           Einzeln, damit die Buchstaben nacheinander hüpfen können. Alle an derselben Ecke zeichnen.
//   ui.titel.spielen        64×64  großer grüner Rundknopf mit Abspiel-Dreieck (Weiterspielen)
//   ui.titel.spielen.klein  40×40  derselbe klein (Gleich losspielen)
//   ui.titel.waehlen        60×48  zwei Häuser (blaues und rotes Dach) = Spiel wählen
//   ui.titel.neu            60×52  Haus mit grünem Plus = Neue Familie
//   ui.titel.neu.gross      92×80  dasselbe groß (erster Start ohne Spiel)
//   ui.titel.vogel.<0|1>    18×10  kleiner Vogel, Flügel oben/unten (Flattern, Tag ui.titel.vogel)
//   ui.titel.herz           14×12  Herzchen am Logo
//   ui.titel.stern.<0|1>    14×14  Funkelstern am Logo (groß/klein, Blinken)
import { Sprite, RAMPS } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

// ---------------------------------------------------------------------------
// Logo: Buchstaben als Formen um Mittellinien (Kapseln und Ellipsenbögen), Strichradius R
const R = 4.6;
const B = 28;              // Grundlinie (Mittellinie unten) relativ zur x-Höhe oben (0)
const ASC = -15, DESC = B + 13;
const OUT = '#5b2f57';     // dunkler, warmer Pflaumenrand
const EDGE = '#fffaf2';    // Creme-Kante außen (Aufkleber)
const DEPTH = ['#c46b8e', '#9c4d74'];   // Tiefe unter den Buchstaben (rosa → dunkler)

const cap = (ax, ay, bx, by) => ({ k: 'c', ax, ay, bx, by });
// Bogen um (cx, cy) mit Halbachsen rx, ry, Winkel in Grad (y nach unten: 0 rechts, 90 unten, 180 links, 270 oben)
const arc = (cx, cy, rx, ry, a0, a1) => ({ k: 'a', cx, cy, rx, ry, a0, a1 });

// Buchstaben: w = Breite der Mittellinien, s = Formen
const GLYPH = {
  P: { w: 21, s: [cap(0, ASC, 0, B), cap(0, ASC, 10, ASC), cap(0, 9, 10, 9), arc(10, (ASC + 9) / 2, 11, 12, -90, 90)] },
  u: { w: 19, s: [cap(0, 0, 0, B - 10), arc(9.5, B - 10, 9.5, 10, 0, 180), cap(19, 0, 19, B)] },
  p: { w: 21, s: [cap(0, 0, 0, DESC), arc(10.5, B / 2, 10.5, B / 2, 0, 360)] },
  e: { w: 22, s: [cap(0, B / 2, 21, B / 2), arc(11, B / 2, 11, B / 2, 55, 360)] },
  n: { w: 19, s: [cap(0, 0, 0, B), arc(9.5, 10, 9.5, 10, 180, 360), cap(19, 10, 19, B)] },
  s: { w: 19, s: [arc(9.5, 7, 9.5, 7, 90, 335), arc(9.5, B - 7, 9.5, 7, -90, 155)] },
  t: { w: 15, s: [cap(5, ASC + 4, 5, B - 8), arc(13, B - 8, 8, 8, 90, 180), cap(-1, 2, 14, 2)] },
  b: { w: 21, s: [cap(0, ASC, 0, B), arc(10.5, B / 2, 10.5, B / 2, 0, 360)] },
};
const WORD = 'Puppenstube';
const COLORS = [RAMPS.coral, RAMPS.orange, RAMPS.yellow, RAMPS.green, RAMPS.teal, RAMPS.blue, RAMPS.lilac, RAMPS.pink,
  RAMPS.red, RAMPS.orange, RAMPS.yellow];
const JITTER = [0, -2, 1, -1, 2, 0, -2, 1, -1, 2, 0];   // fröhlich hüpfende Grundlinie
const GAP = 2.5;
const PAD = 8;             // Platz für Rand, Kante und Tiefe

// Abstand eines Punkts zur Mittellinie einer Form
function dist(sh, x, y) {
  if (sh.k === 'c') {
    const vx = sh.bx - sh.ax, vy = sh.by - sh.ay, l2 = vx * vx + vy * vy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - sh.ax) * vx + (y - sh.ay) * vy) / l2)) : 0;
    return Math.hypot(x - sh.ax - t * vx, y - sh.ay - t * vy);
  }
  const dx = x - sh.cx, dy = y - sh.cy;
  let a = (Math.atan2(dy / sh.ry, dx / sh.rx) * 180) / Math.PI;
  const inA = (v) => { for (const o of [-360, 0, 360]) if (v + o >= sh.a0 && v + o <= sh.a1) return true; return false; };
  const len = Math.hypot(dx, dy), q = Math.hypot(dx / sh.rx, dy / sh.ry);
  if (inA(a)) return q ? Math.abs(len - len / q) : Math.min(sh.rx, sh.ry);
  // außerhalb des Bogens: runde Enden
  const end = (deg) => { const r = (deg * Math.PI) / 180; return Math.hypot(x - sh.cx - sh.rx * Math.cos(r), y - sh.cy - sh.ry * Math.sin(r)); };
  return Math.min(end(sh.a0), end(sh.a1));
}

function layoutWord() {
  let x = PAD + R, items = [];
  for (let i = 0; i < WORD.length; i++) {
    const gl = GLYPH[WORD[i]];
    items.push({ gl, x, y: PAD + R - ASC + JITTER[i] });
    x += gl.w + 2 * R + GAP;
  }
  return { items, w: Math.ceil(x - GAP - R + PAD), h: Math.ceil(PAD + R - ASC + DESC + R + PAD + 2) };
}

// ein Buchstabe auf der ganzen Logo-Fläche
function letter(i, L) {
  const it = L.items[i], ramp = COLORS[i % COLORS.length];
  const g = new Sprite(L.w, L.h);
  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      let d = Infinity;
      for (const sh of it.gl.s) d = Math.min(d, dist(sh, x + 0.5 - it.x, y + 0.5 - it.y));
      if (d <= R) g.set(x, y, ramp[2]);
    }
  }
  // Volumen: Licht oben links, Schatten unten rechts, dazu ein Glanzpunkt je Buchstabe oben links
  g.shadeShape(ramp[2], ramp, { depth: 2, highlight: 2 });
  g.outline(OUT).outline(OUT);
  const body = g.clone();
  g.outline(EDGE).outline(EDGE);
  // Tiefe: der Buchstabe als Fläche 1–4 px tiefer (unten dunkler), darüber der Buchstabe
  const out = new Sprite(L.w, L.h);
  for (let k = 4; k >= 1; k--) {
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (g.get(x, y) !== null && y + k < L.h) out.set(x, y + k, k > 2 ? DEPTH[1] : DEPTH[0]);
  }
  out.blit(g);
  // Glanz: kleines weißes Oval auf dem obersten Strich links
  let gx = -1, gy = -1;
  for (let y = 0; y < L.h && gx < 0; y++) for (let x = 0; x < L.w; x++) if (body.get(x, y) === g.get(x, y) && body.get(x, y) !== null && body.get(x, y) !== OUT && isFill(body.get(x, y), ramp)) { gx = x; gy = y; break; }
  if (gx >= 0) { out.set(gx + 1, gy + 2, 'white').set(gx + 2, gy + 2, 'white').set(gx + 1, gy + 3, 'white'); }
  return out;
}
const isFill = (c, ramp) => ramp.slice(1).map((x) => x.toLowerCase()).includes(String(c).toLowerCase());

// ---------------------------------------------------------------------------
// Knöpfe und Kleinkram

function spielen(n) {
  const s = new Sprite(n, n), c = n / 2, r = n / 2 - 2;
  s.part((p) => {
    p.circle(c, c, r, 'green2');
    p.shadeEllipse(c, c, r, r, RAMPS.green);
    p.ellipse(c - r * 0.35, c - r * 0.5, r * 0.3, r * 0.14, 'green4');
  }, RAMPS.green[0], { shadow: [0, 2] });
  s.part((p) => {
    const a = n * 0.38, b = n * 0.72, h = n * 0.2;
    p.poly([[a, c - h * 1.25], [b, c], [a, c + h * 1.25]], 'cream3');
    p.shadeShape('cream3', RAMPS.cream, { depth: 1, highlight: 1 });
  }, RAMPS.green[0]);
  return s;
}

// Häuschen (w×h): Wand, Dach als Dreieck, Tür, Fenster (wie spiele.mjs, dort nicht importierbar)
function haeuschen(s, x, y, w, h, roof, wall, { door = true, win = true } = {}) {
  const rh = Math.round(h * 0.45), cx = x + w / 2;
  s.part((p) => {
    p.rect(x + 1, y + rh - 1, w - 2, h - rh + 1, wall[2]);
    p.shadeShape(wall[2], wall, { depth: 1, highlight: 1 });
    if (door) {
      const dw = Math.max(3, Math.round(w * 0.24)), dh = Math.round(h * 0.32);
      p.rect(Math.round(cx - dw / 2), y + h - dh, dw, dh, 'wood2');
      p.set(Math.round(cx + dw / 2) - 2, y + h - Math.round(dh / 2), 'yellow3');
    }
    if (win) {
      const ws = Math.max(3, Math.round(w * 0.18)), wy = y + rh + Math.round((h - rh) * 0.16);
      for (const wx of [x + Math.round(w * 0.12), x + w - Math.round(w * 0.12) - ws]) {
        p.rect(wx, wy, ws, ws, 'glass').set(wx, wy, 'white').set(wx + 1, wy, 'white');
        p.rect(wx - 1, wy + ws, ws + 2, 1, 'pink2');      // Blumenkasten
      }
    }
  }, wall);
  s.part((p) => {
    p.poly([[cx, y], [x + w + 2, y + rh], [x - 2, y + rh]], roof[2]);
    p.shadeShape(roof[2], roof, { depth: 1, highlight: 1 });
  }, roof);
}

function waehlen() {
  const s = new Sprite(60, 48);
  haeuschen(s, 4, 6, 28, 34, RAMPS.blue, RAMPS.sand);
  haeuschen(s, 26, 12, 30, 34, RAMPS.roof, RAMPS.cream);
  s.part((p) => p.ellipse(30, 46, 28, 2, 'green3'), null);
  return s;
}

function neu(w, h) {
  const s = new Sprite(w, h), k = w / 60;
  s.part((p) => p.rect(Math.round(38 * k), Math.round(6 * k), Math.round(6 * k), Math.round(12 * k), 'brick2'), RAMPS.brick);
  haeuschen(s, Math.round(4 * k), Math.round(4 * k), Math.round(40 * k), Math.round(42 * k), RAMPS.roof, RAMPS.sand);
  // großes grünes Plus unten rechts
  const c = { x: Math.round(44 * k), y: Math.round(36 * k) }, r = Math.round(13 * k);
  s.part((p) => {
    p.circle(c.x, c.y, r, 'green2');
    p.shadeEllipse(c.x, c.y, r, r, RAMPS.green);
    const a = Math.max(3, Math.round(r * 0.36)), l = Math.round(r * 0.66);
    p.rect(c.x - Math.floor(a / 2), c.y - l, a, 2 * l + 1, 'cream4').rect(c.x - l, c.y - Math.floor(a / 2), 2 * l + 1, a, 'cream4');
    p.rect(c.x - Math.floor(a / 2), c.y - l, a, 1, 'white');
  }, RAMPS.green[0], { shadow: [1, 1] });
  return s;
}

function vogel(f) {
  const s = new Sprite(18, 10);
  const rows = f === 0
    ? ['k.......k.......', '.kk...kk.kk.....', '...kkk.....kkk..', '....kpkk..kk....', '.....kkkkk......', '........kk......']
    : ['................', '................', '.....kkkk.......', '..kkkpkkkkk.....', '.kk.kkkkk.kk....', 'k.......kk...k..'];
  s.ascii(rows, { k: '#4a5296', p: '#f29b4a' }, 1, 2);
  return s;
}

function herz() {
  const t = new Sprite(14, 12);
  t.part((p) => {
    p.circle(4, 4, 3, 'pink2').circle(9, 4, 3, 'pink2');
    p.poly([[1, 5], [12, 5], [6.5, 11]], 'pink2');
    p.shadeShape('pink2', RAMPS.pink, { depth: 1, highlight: 1 });
    p.set(3, 3, 'white').set(4, 3, 'white');
  }, RAMPS.pink[0]);
  return t;
}

function stern(big) {
  const s = new Sprite(14, 14), c = 7;
  s.part((p) => {
    const a = big ? 6 : 4, b = big ? 2 : 1.5;
    const pts = [];
    for (let i = 0; i < 8; i++) { const r = i % 2 ? b : a, ang = (i * Math.PI) / 4 - Math.PI / 2; pts.push([c + r * Math.cos(ang), c + r * Math.sin(ang)]); }
    p.poly(pts, 'yellow3');
    p.circle(c - 0.5, c - 0.5, big ? 1.5 : 1, 'yellow4');
    p.set(c - 1, c - 1, 'white');
  }, big ? RAMPS.yellow[0] : null);
  return s;
}

export function build() {
  const sheet = new SheetBuilder('ui_titel');
  const L = layoutWord();
  for (let i = 0; i < WORD.length; i++) sheet.add('ui.titel.logo.' + i, letter(i, L));
  sheet.add('ui.titel.spielen', spielen(64));
  sheet.add('ui.titel.spielen.klein', spielen(40));
  sheet.add('ui.titel.waehlen', waehlen());
  sheet.add('ui.titel.neu', neu(60, 52));
  sheet.add('ui.titel.neu.gross', neu(92, 80));
  sheet.add('ui.titel.vogel.0', vogel(0), { tag: 'ui.titel.vogel', duration: 180 });
  sheet.add('ui.titel.vogel.1', vogel(1), { tag: 'ui.titel.vogel', duration: 180 });
  sheet.add('ui.titel.herz', herz());
  sheet.add('ui.titel.stern.0', stern(true));
  sheet.add('ui.titel.stern.1', stern(false));
  return { sheet, L };
}

const { sheet, L } = build();
sheet.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) {
  sheet.preview(undefined, { scale: 3, cols: 3, night: false });
  // ganzes Logo zum Ansehen
  const all = new Sprite(L.w, L.h);
  for (let i = 0; i < WORD.length; i++) all.blit(letter(i, L));
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  all.toPNG(join(tmpdir(), 'puppenstube-pixel', 'ui_titel_logo.png'), 4, '#8fd3ff');
  console.log('Logo', L.w + '×' + L.h, '→', join(tmpdir(), 'puppenstube-pixel', 'ui_titel_logo.png'));
}
