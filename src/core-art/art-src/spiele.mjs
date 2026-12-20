// Spielauswahl (plan/05 §2, §6 Spur S2): Bildkarten der Spiele, Plus-Häuschen, Haken, Zurück, Häuser-Symbol.
// Herkunft: src/core/63-spielauswahl.js (Karten, Platzhalter-Haus) und der HUD-Knopf „Häuser“ in 60-ui.js.
// Eigenes Blatt ui_spiele (sortiert nach ui.json, damit die Seiten des Kern-Atlas im Prüfstand gleich bleiben).
// Start: node src/core-art/art-src/spiele.mjs [--vorschau]
//
// Frames (Sprite-px = 2× logisch)
//   ui.spiele.haeuser         14×14  Knopfsymbol: zwei kleine Häuser (rotes und blaues Dach)
//   ui.spiele.karte(.aktiv)   24×24  9-Slice: Bildkarte creme bzw. gold (zuletzt gespielt)
//   ui.spiele.haus            56×48  Platzhalter ohne Vorschaubild: Häuschen mit rotem Dach
//   ui.spiele.plus            64×56  leeres Häuschen (gestrichelt) mit großem grünem Plus
//   ui.spiele.haken           48×48  großer grüner Haken auf rundem Knopf
//   ui.spiele.zurueck         48×48  runder Knopf mit Pfeil zurück
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Sprite, RAMPS } from '../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../tools/pixel/sheet.mjs';

const INK = 'ink';

// Häuschen (w×h): Wand, Dach als Dreieck, Tür, Fenster; ramps = { wall, roof }
function haeuschen(s, x, y, w, h, roof, wall, { door = true, win = true } = {}) {
  const rh = Math.round(h * 0.45), cx = x + w / 2;
  s.part((p) => {
    p.rect(x + 1, y + rh - 1, w - 2, h - rh + 1, wall[2]);
    p.shadeShape(wall[2], wall, { depth: 1, highlight: 1 });
    if (door) p.rect(Math.round(cx - w * 0.12), y + h - Math.round(h * 0.32), Math.max(2, Math.round(w * 0.24)), Math.round(h * 0.32), 'wood2');
    if (win) {
      const ws = Math.max(2, Math.round(w * 0.18)), wy = y + rh + Math.round((h - rh) * 0.18);
      p.rect(x + Math.round(w * 0.14), wy, ws, ws, 'glass').rect(x + w - Math.round(w * 0.14) - ws, wy, ws, ws, 'glass');
      p.set(x + Math.round(w * 0.14), wy, 'white').set(x + w - Math.round(w * 0.14) - ws, wy, 'white');
    }
  }, wall);
  s.part((p) => {
    p.poly([[cx, y], [x + w + 1, y + rh], [x - 1, y + rh]], roof[2]);
    p.shadeShape(roof[2], roof, { depth: 1, highlight: 1 });
  }, roof);
}

function haeuser() {
  const s = new Sprite(14, 14);
  haeuschen(s, 0, 3, 8, 10, RAMPS.blue, RAMPS.sand, { win: false });
  haeuschen(s, 5, 1, 9, 13, RAMPS.roof, RAMPS.sand, { win: false });
  return s;
}

// Bildkarte: ink-Rand (rund), Fläche mit Lichtkante oben links und Schattenkante unten (9-Slice, Mitte 8×8)
function karte(face, light, low, edge) {
  const s = new Sprite(24, 24);
  s.rrect(0, 0, 24, 24, INK, 4);
  s.rrect(1, 1, 22, 22, face, 3);
  s.rect(4, 1, 16, 1, light).rect(1, 4, 1, 16, light);
  s.rect(3, 21, 18, 1, low).rect(22, 4, 1, 16, low).rect(3, 22, 18, 1, edge);
  return s;
}

function platzhalter() {
  const s = new Sprite(56, 48);
  s.part((p) => p.rect(40, 6, 6, 12, 'brick2'), RAMPS.brick);              // Schornstein
  haeuschen(s, 6, 4, 44, 42, RAMPS.roof, RAMPS.sand);
  s.ellipse(9, 44, 5, 3, 'green3').ellipse(48, 44, 6, 3, 'green3');         // Büsche
  s.outline(INK);
  return s;
}

function plus() {
  const s = new Sprite(64, 56);
  // leeres Häuschen: nur gestrichelte Kontur in Creme
  const dash = (x0, y0, x1, y1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) if (i % 6 < 4) s.rect(Math.round(x0 + ((x1 - x0) * i) / n) - 1, Math.round(y0 + ((y1 - y0) * i) / n) - 1, 3, 3, 'cream3');
  };
  dash(32, 2, 60, 24); dash(32, 2, 4, 24); dash(8, 22, 8, 52); dash(56, 22, 56, 52); dash(8, 52, 56, 52);
  // großes Plus auf grünem Kreis
  s.part((p) => {
    p.circle(32, 34, 15, 'green2');
    p.shadeEllipse(32, 34, 15, 15, RAMPS.green);
    p.rect(29, 24, 6, 20, 'cream4').rect(22, 31, 20, 6, 'cream4');
    p.rect(29, 24, 6, 1, 'white').rect(22, 31, 7, 1, 'white');
  }, RAMPS.green[0], { shadow: [1, 2] });
  return s;
}

function rund(ramp, fn) {
  const s = new Sprite(48, 48);
  s.part((p) => {
    p.circle(24, 24, 22, ramp[2]);
    p.shadeEllipse(24, 24, 22, 22, ramp);
    p.ellipse(16, 13, 6, 3, ramp[4]);
  }, INK);
  s.part(fn, null);
  return s;
}

function haken() {
  return rund(RAMPS.green, (p) => {
    p.thickLine(13, 25, 21, 33, 3, 'cream4');
    p.thickLine(21, 33, 35, 15, 3, 'cream4');
    p.outline(RAMPS.green[0]);
  });
}

function zurueck() {
  return rund(RAMPS.cream, (p) => {
    p.poly([[10, 24], [23, 11], [23, 19], [37, 19], [37, 29], [23, 29], [23, 37]], 'coral2');
    p.shadeShape('coral2', RAMPS.coral, { depth: 1, highlight: 1 });
    p.outline(RAMPS.coral[0]);
  });
}

export function build() {
  const sheet = new SheetBuilder('ui_spiele');
  sheet.add('ui.spiele.haeuser', haeuser());
  sheet.add('ui.spiele.karte', karte('cream3', 'cream4', 'cream2', 'stone2'));
  sheet.add('ui.spiele.karte.aktiv', karte('yellow3', 'yellow4', 'yellow2', 'yellow1'));
  sheet.add('ui.spiele.haus', platzhalter());
  sheet.add('ui.spiele.plus', plus());
  sheet.add('ui.spiele.haken', haken());
  sheet.add('ui.spiele.zurueck', zurueck());
  return sheet;
}

// 9-Slices (Slice mit center) in die geschriebene JSON eintragen (wie addNine in ui.mjs; ui.mjs nicht importieren,
// es schreibt beim Laden sein eigenes Blatt)
function addNine(file, nine) {
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const names = Object.keys(j.frames);
  j.meta.slices = (j.meta.slices || []).filter((s) => !nine[s.name]);
  for (const [name, c] of Object.entries(nine)) {
    const f = j.frames[name].sourceSize;
    j.meta.slices.push({ name, color: '#00ff00ff', keys: [{ frame: names.indexOf(name), bounds: { x: 0, y: 0, w: f.w, h: f.h }, center: c }] });
  }
  const frames = names.map((n) => ` ${JSON.stringify(n)}: ${JSON.stringify(j.frames[n])}`).join(',\n');
  const meta = JSON.stringify(j.meta, null, 1).replace(/\n/g, '\n ');
  writeFileSync(file, `{\n "frames": {\n${frames}\n },\n "meta": ${meta}\n}\n`);
}

const NINE = { 'ui.spiele.karte': { x: 8, y: 8, w: 8, h: 8 }, 'ui.spiele.karte.aktiv': { x: 8, y: 8, w: 8, h: 8 } };

const sheet = build();
sheet.write(artDir(import.meta.url));
addNine(join(artDir(import.meta.url), 'ui_spiele.json'), NINE);
if (process.argv.includes('--vorschau')) sheet.preview(undefined, { scale: 6, cols: 4 });
