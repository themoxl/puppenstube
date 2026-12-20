// Einmal-Werkzeug (kein Generator, der Bau übergeht Dateien mit „_“): zeichnet das HEUTIGE Bild jedes Frames
// mit den alten draw-Funktionen des Packs (../*.js, in node:vm mit Schein-PS) in 1× und legt es als Vorlage
// art-src/vorlage.png + vorlage.json (art-src wird nie gebaut) ab (Pivot in 1×-px). Der Generator wohnstile.mjs baut daraus die HD-Fassung.
// Nur nötig, solange die alten draw-Funktionen noch da sind (bis H3); danach bleibt die Vorlage als Quelle liegen.
// Start: node src/packs/56-wohnstile/art-src/_erfassen.mjs
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { Blatt } from './_gemeinsam.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const PACK = join(HIER, '..');
const KERN = join(HIER, '..', '..', '..', 'core', '00-basis.js');

// ---- Schein-PS: nur was draw/glow/overlay/particles/render der Wohnstile brauchen
const M = 12;                                   // Rand um den Typ (Überhang)
let cur = null, ox = 0, oy = 0;
const g = { globalAlpha: 1 };
const ctx = { console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync(KERN, 'utf8'), ctx, { filename: '00-basis.js' });
const PS = ctx.PS;
const R = (x, y, w, h, c) => { if (g.globalAlpha >= 1 && cur) cur.rect(Math.round(x + ox), Math.round(y + oy), w, h, c.toLowerCase()); };
const P = (x, y, c) => R(x, y, 1, 1, c);
PS.Art = { R, P, box: (x, y, w, h, fill, ink) => { R(x, y, w, h, ink || PS.C.ink); R(x + 1, y + 1, w - 2, h - 2, fill); }, g: () => g };
PS.Z = { WALL_OBJ: 30, NIGHT: 70 };
PS.Render = {};
PS.emit = () => {};
PS.Loc = { locId: () => 'zuhause', of: () => ({ objRect: () => ({ x: 0, y: 0 }), floorY: () => 100 }) };
PS.Sim = { sfx() {}, puff() {} };
const defs = {};
PS.Packs = {
  register(d) { defs[d.id] = d; },
  def: (id) => defs[id],
  addTo(id, part) { defs[id].types = Object.assign(defs[id].types || {}, part.types); },
};
for (const f of readdirSync(PACK).filter((n) => n.endsWith('.js')).sort()) {
  vm.runInContext(readFileSync(join(PACK, f), 'utf8'), ctx, { filename: f });
}
const D = defs.wohnstile, T = D.types;

// ---- Zeichnen in eine große 1×-Fläche (Typ-Ursprung bei M, M)
function flaeche(w, h) { cur = new Sprite(w + 2 * M, h + 2 * M); ox = M; oy = M; return cur; }
function typBild(id, s, { S = { time: 0 }, night = false, glow = false } = {}) {
  const t = T[id];
  flaeche(t.w, t.h);
  const st = Object.assign({ on: false, open: 0, wiggle: 0, variant: 0 }, s);
  (glow ? t.glow : t.draw).call(t, 0, 0, t.w, t.h, st, S, { type: id, state: st }, night);
  return cur;
}

// Frames je Typ: [name, Zustand, Optionen]; alle Frames eines Typs bekommen denselben Ausschnitt
const K = (n) => 'wohnstile:' + n;
const plan = [];
const typ = (n, list) => plan.push({ id: K(n), list });
const anim = (stamm, n, fn) => Array.from({ length: n }, (_, i) => [`${stamm}.${i}`, ...fn(i)]);
const zeit = (f, i) => ({ S: { time: (i + 0.5) / f } });   // Mitte des i-ten Takts bei f Schritten/s

// Schloss
typ('himmelbett', [['', {}], ['.an', { on: true }]]);
typ('schlossschrank', [['', {}], ['.offen', { open: 1 }]]);
typ('festtafel', [['', {}], ['.wackeln', { wiggle: 1 }]]);
typ('thron', [['', {}]]);
typ('kronleuchter', [['.aus', {}], ['.an', { on: true }]]);
typ('wandbehang', [0, 1, 2, 3].map((v) => [`.v${v}`, { variant: v }]));
// Wald
typ('baumstammbett', [['', {}]]);
typ('hoehlenregal', [['', {}], ['.offen', { open: 1 }]]);
typ('baumstumpftisch', [['', {}], ...anim('.wackeln', 2, (i) => [{ wiggle: 1 }, zeit(8, i)])]);
typ('moosbank', [['', {}]]);
typ('blattlampe', [['.aus', {}], ['.an', { on: true }]]);
typ('vogelhaus', [['', {}], ['.offen', { open: 1 }]]);
// Meer
typ('muschelbett', [['', {}], ['.offen', { open: 1 }]]);
typ('bootsregal', [['', {}]]);
typ('ankertisch', [['', {}]]);
typ('wellensofa', [['', {}]]);
typ('fischlampe', [['.aus', {}], ['.an', { on: true }]]);
{ // Bullauge: Fisch 6 Plätze (FISCH_X >> 1), Boot 3 Plätze (>> 2), Wal 2 (Wippen); je Tag und Nacht
  const l = [];
  const k = [0, 2, 4, 6, 8, 10];
  for (const nacht of [false, true]) {
    const z = nacht ? '.nacht' : '';
    k.forEach((kk, i) => l.push([`.v0${z}.${i}`, { variant: 0 }, { S: { time: kk / 2 + 0.1 }, night: nacht }]));
    [0, 4, 8].forEach((kk, i) => l.push([`.v1${z}.${i}`, { variant: 1 }, { S: { time: kk / 2 + 0.1 }, night: nacht }]));
    [0, 1].forEach((i) => l.push([`.v2${z}.${i}`, { variant: 2 }, { S: { time: i / 2 + 0.1 }, night: nacht }]));
  }
  typ('bullauge', l);
}
// Weltraum
typ('raketenbett', [['', {}]]);
{
  const l = [];
  for (const [zu, st] of [['.zu', {}], ['.offen', { open: 1 }]]) {
    for (const nacht of [false, true]) {
      for (const i of [0, 1]) l.push([`${zu}${nacht ? '.nacht' : ''}.${i}`, st, { S: { time: i / 1.5 + 0.1 }, night: nacht }]);
    }
  }
  typ('kapselschrank', l);
}
typ('mondtisch', [['', {}]]);
typ('sternensofa', [['', {}]]);
{
  const l = [];
  for (const v of [0, 1, 2]) {
    l.push([`.v${v}.aus`, { variant: v }], [`.v${v}.an`, { variant: v, on: true }], [`.v${v}.an.glanz`, { variant: v, on: true }, { glow: true }]);
  }
  typ('planetenlampe', l);
}
typ('sternenbild', [...anim('', 16, (i) => [{}, { S: { time: (i + 0.5) / 1.5 } }]), ['.glanz', {}, { glow: true }]]);
// Bauernhaus
typ('bauernbett', [['', {}]]);
typ('bauernschrank', [['', {}], ['.offen', { open: 1 }]]);
typ('bauerntisch', [['', {}]]);
typ('kachelofen', [['', {}], ['.warm', { open: 1 }]]);
typ('bauernlampe', [['.aus', {}], ['.an', { on: true }]]);
typ('kuckucksuhr', [...anim('', 6, (i) => [{}, zeit(3, i)]), ...anim('.offen', 6, (i) => [{ open: 1 }, zeit(3, i)])]);
// Bonbon
typ('zuckerwattebett', [['', {}]]);
typ('bonbonregal', [['', {}], ['.offen', { open: 1 }]]);
typ('toertchentisch', [['', {}], ...anim('.wackeln', 2, (i) => [{ wiggle: 1 }, zeit(8, i)])]);
typ('bonbonsofa', [0, 1, 2].map((v) => [`.v${v}`, { variant: v }]));
typ('lutscherlampe', [['.aus', {}], ['.an', { on: true }], ['.an.glanz', { on: true }, { glow: true }]]);
typ('bonbongirlande', [['', {}], ...anim('.wackeln', 2, (i) => [{ wiggle: 1 }, zeit(8, i)])]);

const sheet = new Blatt('vorlage');
function zuschnitt(bilder, w, h) {   // gemeinsamer Ausschnitt: Typ-Rechteck ∪ alles Gezeichnete
  let x0 = M, y0 = M, x1 = M + w - 1, y1 = M + h - 1;
  for (const b of bilder) {
    const r = b.bounds();
    if (r.x1 < 0) continue;
    x0 = Math.min(x0, r.x0); y0 = Math.min(y0, r.y0); x1 = Math.max(x1, r.x1); y1 = Math.max(y1, r.y1);
  }
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
for (const { id, list } of plan) {
  const t = T[id];
  const bilder = list.map(([, st, o]) => typBild(id, st, o));
  const z = zuschnitt(bilder, t.w, t.h);
  list.forEach(([suffix, , o], i) => {
    const tag = /\.\d+$/.test(suffix) ? id + suffix.replace(/\.\d+$/, '') : null;
    sheet.add(id + suffix, bilder[i].crop(z.x0, z.y0, z.w, z.h), { pivot: { x: M - z.x0, y: M + t.h - z.y0 }, tag,
      duration: o && o.S ? 100 : 100 });
  });
}

// Posen-Overlays (Hüte): je Kopfklasse k8/k9/k10, Pivot = linke obere Kopfecke (hx, headTop)
const KOEPFE = { k8: [8, 7], k9: [9, 8], k10: [10, 9] };
for (const stil of D.api.STILE) {
  const pose = D.poses[K('spiel_' + stil)];
  const klassen = stil === 'bonbon' ? [['', 10, 9]] : Object.entries(KOEPFE).map(([k, [hw, hh]]) => ['.' + k, hw, hh]);
  for (const [k, hw, hh] of klassen) {
    flaeche(20, 20);
    const F = { x: Math.floor(hw / 2), headTop: 0, hw, hh, handR: { x: 0, y: 0 } };
    pose.overlay({}, {}, F);
    const z = zuschnitt([cur], 1, 1);
    sheet.add(`pose.${K('spiel_' + stil)}.over${k}`, cur.crop(z.x0, z.y0, z.w, z.h), { pivot: { x: M - z.x0, y: M - z.y0 } });
  }
}

// Partikel: Bonbon (4 Farben × 2 Takte), Falter (gelb/rosa × 2), Perle; Pivot = Partikelpunkt
const A2 = { R, P };
const teilchen = (name, p) => {
  flaeche(1, 1);
  D.particles[K(name)](A2, p, 0, 0);
  const z = zuschnitt([cur], 1, 1);
  return { s: cur.crop(z.x0, z.y0, z.w, z.h), pivot: { x: M - z.x0, y: M - z.y0 } };
};
for (let c = 0; c < 4; c++) for (let k = 0; k < 2; k++) {
  const r = teilchen('bonbon', { seed: (c + 0.5) / 4, t: k / 6 + 0.01 });
  sheet.add(`p.${K('bonbon')}.${c}.${k}`, r.s, { pivot: r.pivot, tag: `p.${K('bonbon')}.${c}`, duration: 167 });
}
for (let c = 0; c < 2; c++) for (let k = 0; k < 2; k++) {
  const r = teilchen('falter', { seed: c ? 0.25 : 0.75, t: k / 6 + 0.01 });
  sheet.add(`p.${K('falter')}.${c}.${k}`, r.s, { pivot: r.pivot, tag: `p.${K('falter')}.${c}`, duration: 167 });
}
{ const r = teilchen('perle', { seed: 0, t: 0 }); sheet.add(`p.${K('perle')}`, r.s, { pivot: r.pivot }); }

// Stil-Wimpel (Render-Haken in kompletten Zimmern), Pivot = linke obere Ecke (x0 + 3, y0 + 1)
for (const stil of D.api.STILE) {
  flaeche(10, 10);
  ox = M - 3; oy = M - 1;
  const S = { _wohnstile: [{ stil, loc: 'zuhause', x0: 0, x1: 40, y0: 0 }] };
  D.render.find((r) => r.id === K('wimpel')).draw(A2, S, { loc: 'zuhause', camX: 0, viewW: 400 });
  const z = zuschnitt([cur], 1, 1);
  sheet.add(`${K('wimpel')}.${stil}`, cur.crop(z.x0, z.y0, z.w, z.h), { pivot: { x: M - z.x0, y: M - z.y0 } });
}

sheet.write(HIER);
