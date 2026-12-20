// Generator: alle HD-Frames des Packs „wohnstile“ -> art/wohnstile.png + wohnstile.json.
// Start: node src/packs/56-wohnstile/art-src/wohnstile.mjs [--vorschau] [--farben]
// Quelle: art-src/vorlage.png/.json (das heutige 1×-Bild jedes Frames, erzeugt mit _erfassen.mjs aus den alten
// draw-Funktionen). Jeder Frame wird per _hd.mjs zum HD-Nachbau (2×, Rampen, farbige 1-px-Umrisse, Licht oben
// links, Glanz, Augenlicht) und danach mit den Feinheiten unten (FEIN) nachgezeichnet.
//
// Bestand (Frame-Name -> Herkunft). Alle Typen 'wohnstile:<name>', Größe = 2× Typ (+ Überhang mit Slice-Pivot,
// Pivot = Sprite-Pixel auf (x, y+h) des Typs). Lichtschein (globalAlpha, W.schein, Kronleuchter-Schein) bleibt Code.
//  Schloss (10-schloss.js)
//   himmelbett 44×34            '' (s.on=false, Vorhänge offen) | .an (s.on, Vorhänge zu)
//   schlossschrank 24×38        '' | .offen (s.open>0, Türen außen, Kleider)
//   festtafel 40×12             '' | .wackeln (s.wiggle>0: Pokal glänzt)
//   thron 18×26                 ''
//   kronleuchter 16×10 Decke    .aus | .an (s.on)
//   wandbehang 14×20 Wand       .v0–.v3 (o.state.variant: Lila/Krone, Rot/Herz, Blau/Stern, Türkis/Blume)
//  Wald (20-wald.js)
//   baumstammbett 34×18         ''
//   hoehlenregal 22×34          '' | .offen (Vogel auf dem Dach)
//   baumstumpftisch 40×12       '' | .wackeln.0–1 (Tag, Pilzhocker hüpft, S.time·8)
//   moosbank 34×14              ''
//   blattlampe 12×26            .aus | .an
//   vogelhaus 12×16 Wand        '' | .offen (Vogel schaut heraus)
//  Meer (30-meer.js)
//   muschelbett 34×22           '' | .offen (Perle größer)
//   bootsregal 24×30            ''
//   ankertisch 40×12            ''
//   wellensofa 36×17            ''
//   fischlampe 12×26            .aus | .an
//   bullauge 16×16 Wand         .v0.0–5 (Fisch, FISCH_X>>1, S.time·2) | .v1.0–2 (Boot, >>2) | .v2.0–1 (Wal wippt)
//                               je auch .v<n>.nacht.<k> (Nachtglas mit Sternen; Tags .v<n> und .v<n>.nacht)
//  Weltraum (40-weltraum.js)
//   raketenbett 38×22           ''
//   kapselschrank 22×36         .zu.0–1 | .zu.nacht.0–1 | .offen.0–1 | .offen.nacht.0–1 (Antennenlicht blinkt S.time·1,5;
//                               nachts Bullauge dunkel mit Stern)
//   mondtisch 40×12             ''
//   sternensofa 36×18           ''
//   planetenlampe 14×26         .v<0-2>.aus | .v<n>.an | .v<n>.an.glanz (glow, für glowSprite)
//   sternenbild 26×20 Wand      .0–15 (Rakete kreist, BAHN, S.time·1,5) | .glanz (glow: Sterne, Mond)
//                               Sternschnuppe (s.open) bleibt Code-Overlay (3 Punkte, R2)
//  Bauernhaus (50-bauernhaus.js)
//   bauernbett 44×20            ''
//   bauernschrank 22×36         '' | .offen
//   bauerntisch 40×12           ''
//   kachelofen 30×28            '' | .warm (s.open>0, Kacheln warm)
//   bauernlampe 10×26           .aus | .an
//   kuckucksuhr 14×20 Wand      .0–5 (Pendel PENDEL, S.time·3) | .offen.0–5 (Kuckuck draußen)
//  Bonbon (60-bonbon.js)
//   zuckerwattebett 34×18       ''
//   bonbonregal 22×32           '' | .offen (Deckel gehoben)
//   toertchentisch 40×12        '' | .wackeln.0–1 (Kirsche hüpft)
//   bonbonsofa 36×17            .v0–.v2 (Rosa, Minze, Zitrone)
//   lutscherlampe 12×28         .aus | .an | .an.glanz (glow)
//   bonbongirlande 30×8 Wand    '' | .wackeln.0–1 (Bonbons hüpfen)
//  Pack (00-pack.js)
//   pose.wohnstile:spiel_<stil>.over.<k8|k9|k10>  Hüte der Rollenspiel-Posen (HUETE, Pivot = linke obere Kopfecke
//                               hx(F), F.headTop); spiel_bonbon: .over (Lutscher, Pivot = F.handR)
//   p.wohnstile:bonbon.<0-3>.<0-1>  Partikel, 4 Farben (BONBON nach p.seed) × 2 Takte (t·6), Pivot = Partikelpunkt
//   p.wohnstile:falter.<0 gelb|1 rosa>.<0-1>  Partikel Schmetterling, Flügel auf/ab
//   p.wohnstile:perle            Partikel Perle
//   wohnstile:wimpel.<stil>      Render-Haken „wimpel“ (komplettes Stilzimmer), Pivot = (x0+3, y0+1) des Zimmers
//  Keine icons, items, species, looks, faces, charLayers, Orte im Pack.
import { RAMPS } from '../../../../tools/pixel/lib.mjs';
import { readSheet, artDir } from '../../../../tools/pixel/sheet.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Blatt } from './_gemeinsam.mjs';
import { hdNachbau, einrasten, tonName } from './_hd.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const V = readSheet(join(HIER, 'vorlage.json'));

// Quellfarben, die beim Einrasten in eine bestimmte Rampe sollen (sonst nächster Ton)
const ZWANG = {
  '#c8a94a': 'yellow1', '#bfa047': 'yellow1', '#bd9245': 'yellow1',      // Gold dunkel (GOLD_D, STERN_D)
  '#f5bf51': 'gold2', '#fff3b0': 'lamp3', '#e4e3e5': 'porcelain2',         // Messing, Lichtgelb, Silber hell
  '#656a9a': 'night4', '#4a617e': 'night3', '#5179a2': 'blue1',           // Weltraum-Blau, Raum
  '#d15f75': 'red2', '#a44f5f': 'red1', '#e195a1': 'red3',                // Samt (ROT im Schloss)
  '#e8645c': 'red2', '#7ca174': 'leaf2', '#6e9f98': 'teal1', '#8ca782': 'green1',
  '#bb7940': 'wood1', '#aa7d4c': 'wood1', '#bfa364': 'sand1', '#c0a968': 'sand1', '#c7b07f': 'sand1',
  '#f2d27a': 'sand2', '#f7c6b0': 'coral4',                                  // Stroh, Muschel
};

// Animationstakt in ms je Frame-Präfix (aus den alten draw-Funktionen: S.time·f -> 1000/f)
const TAKT = {
  'wohnstile:baumstumpftisch.wackeln': 125, 'wohnstile:toertchentisch.wackeln': 125, 'wohnstile:bonbongirlande.wackeln': 125,
  'wohnstile:bullauge.v0': 1000, 'wohnstile:bullauge.v1': 2000, 'wohnstile:bullauge.v2': 500,
  'wohnstile:kapselschrank': 667, 'wohnstile:sternenbild.': 667, 'wohnstile:kuckucksuhr': 333,
  'p.wohnstile:bonbon': 167, 'p.wohnstile:falter': 167,
};

// Feinheiten je Frame-Präfix: fn(s, name) auf dem HD-Sprite (Koordinaten in HD-px des Frames)
const FEIN = [];

const blatt = new Blatt('wohnstile');
const farben = new Map();
for (const [name, f] of V.frames) {
  for (const c of f.sprite.colours()) farben.set(c.slice(0, 7), (farben.get(c.slice(0, 7)) || 0) + 1);
  const s = hdNachbau(f.sprite, { zwang: ZWANG, augen: !name.startsWith('p.') });
  for (const [pre, fn] of FEIN) if (name.startsWith(pre)) fn(s, name);
  const tag = [...V.tags].find(([, list]) => list.includes(name));
  const takt = Object.entries(TAKT).find(([pre]) => name.startsWith(pre));
  const opts = { duration: takt ? takt[1] : f.duration, tag: tag ? tag[0] : null };
  const piv = { x: 2 * f.pivot.x, y: 2 * f.pivot.y };
  // Typ-Frames immer mit Anker-Slice: Überhang nur oben/rechts (Tische mit Hockern und Pokal, Kronleuchter) hat den
  // Pivot unten links wie ohne Slice, ist aber größer als 2w×2h (Vertragspunkt 11 verlangt dann den Slice).
  if (piv.x !== 0 || piv.y !== s.h || name.startsWith('wohnstile:')) opts.pivot = piv;
  blatt.add(name, s, opts);
}
if (process.argv.includes('--farben')) {
  for (const [c, n] of [...farben].sort((a, b) => b[1] - a[1])) console.log(c, '->', tonName(einrasten(c, ZWANG).hex), n);
}
const r = blatt.write(artDir(import.meta.url));
if (process.argv.includes('--vorschau')) blatt.preview(undefined, { scale: 3, cols: 6 });
