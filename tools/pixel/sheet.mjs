// SheetBuilder: Sprites zu einem Sprite-Sheet packen (PNG + Aseprite-JSON im "hash"-Format).
// Regalpackung (Shelf), 1 px Abstand. Reihenfolge der Frames im JSON = Reihenfolge von add().
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve as resolvePath, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { Sprite, writePNG, contactSheet } from './lib.mjs';

// wie pruefe.mjs und tools/art.py: Typ-Ids mit Präfix (kochen:topf, plan/04 §2.3) und '+' sind erlaubt
const NAME_RE = /^[A-Za-z0-9_:+-]+(\.[A-Za-z0-9_:+-]+)*$/;
const GAP = 1;

/** Gültiges JSON mit einem Frame, Tag und Slice je Zeile (lesbar, diff-freundlich). */
function stringifySheet(json) {
  const one = (k, v) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`;
  const list = (a) => (a.length ? `[\n${a.map((x) => `   ${JSON.stringify(x)}`).join(',\n')}\n  ]` : '[]');
  const m = json.meta;
  const meta = [
    one('app', m.app), one('version', m.version), one('image', m.image), one('format', m.format),
    one('size', m.size), one('scale', m.scale),
    `  "frameTags": ${list(m.frameTags)}`, `  "slices": ${list(m.slices)}`,
  ];
  const frames = Object.entries(json.frames).map(([k, v]) => one(k, v));
  return `{\n "frames": {\n${frames.join(',\n')}\n },\n "meta": {\n${meta.join(',\n')}\n }\n}\n`;
}

/** Ordner art/ neben dem art-src/ des Generators: artDir(import.meta.url) -> .../NN-id/art */
export function artDir(metaUrl) {
  return resolvePath(dirname(fileURLToPath(metaUrl)), '..', 'art');
}

export class SheetBuilder {
  /** sheetName = Dateiname ohne Endung (z. B. 'moebel' -> moebel.png + moebel.json). */
  constructor(sheetName) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(sheetName)) throw new Error(`Sheet-Name "${sheetName}": nur a-z 0-9 _ -`);
    this.name = sheetName;
    this.items = [];
  }

  /**
   * Frame hinzufügen.
   *   name   '<typeId>', '<typeId>.<state>', '<typeId>.<state>.<n>', 'ort.<locId>', 'icon.<name>', 'p.<name>'
   *   sprite Sprite (HD-Pixel, Typ w×h -> genau 2w×2h)
   *   opts.tag      Animations-Tag; Frames mit demselben Tag müssen direkt hintereinander kommen
   *   opts.pivot    {x, y} in HD-px relativ zur Frame-Ecke oben links (Standard: unten links {x:0, y:h},
   *                 wird dann nicht als Slice geschrieben)
   *   opts.duration ms (Standard 100)
   *   opts.logical  [w, h] logische Typgröße; prüft, dass das Sprite genau 2w×2h ist
   */
  add(name, sprite, { tag = null, pivot = null, duration = 100, logical = null } = {}) {
    if (!NAME_RE.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    if (!(sprite instanceof Sprite)) throw new Error(`Frame "${name}": kein Sprite`);
    if (logical && (sprite.w !== 2 * logical[0] || sprite.h !== 2 * logical[1])) {
      throw new Error(`Frame "${name}": ${sprite.w}×${sprite.h} statt ${2 * logical[0]}×${2 * logical[1]} (2× ${logical[0]}×${logical[1]})`);
    }
    if (tag) {
      const last = this.items[this.items.length - 1];
      if (this.items.some((i) => i.tag === tag) && (!last || last.tag !== tag)) {
        throw new Error(`Tag "${tag}": Frames müssen direkt hintereinander hinzugefügt werden`);
      }
    }
    this.items.push({ name, sprite, tag, pivot, duration });
    return this;
  }

  /** Positionen berechnen (Regalpackung nach Höhe absteigend). -> { w, h, pos: Map name -> {x,y} } */
  pack() {
    if (!this.items.length) throw new Error(`Sheet "${this.name}" ist leer`);
    const area = this.items.reduce((a, i) => a + (i.sprite.w + GAP) * (i.sprite.h + GAP), 0);
    const maxW = Math.max(...this.items.map((i) => i.sprite.w));
    const width = Math.max(maxW, Math.ceil(Math.sqrt(area) * 1.15));
    const order = [...this.items].sort((a, b) => b.sprite.h - a.sprite.h || b.sprite.w - a.sprite.w);
    const pos = new Map();
    let x = 0, y = 0, shelfH = 0, usedW = 0;
    for (const it of order) {
      if (x > 0 && x + it.sprite.w > width) { y += shelfH + GAP; x = 0; shelfH = 0; }
      pos.set(it.name, { x, y });
      x += it.sprite.w + GAP;
      usedW = Math.max(usedW, x - GAP);
      shelfH = Math.max(shelfH, it.sprite.h);
    }
    return { w: usedW, h: y + shelfH, pos };
  }

  /** Aseprite-JSON und Atlas-Sprite bauen, ohne zu schreiben. -> { json, atlas } */
  build() {
    const { w, h, pos } = this.pack();
    const atlas = new Sprite(w, h);
    const frames = {};
    const frameTags = [];
    const slices = [];
    this.items.forEach((it, idx) => {
      const p = pos.get(it.name);
      atlas.blit(it.sprite, p.x, p.y);
      const sw = it.sprite.w, sh = it.sprite.h;
      frames[it.name] = {
        frame: { x: p.x, y: p.y, w: sw, h: sh },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: sw, h: sh },
        sourceSize: { w: sw, h: sh },
        duration: it.duration,
      };
      if (it.tag) {
        const t = frameTags.find((f) => f.name === it.tag);
        if (t) t.to = idx;
        else frameTags.push({ name: it.tag, from: idx, to: idx, direction: 'forward' });
      }
      if (it.pivot) {
        slices.push({
          name: it.name,
          color: '#0000ffff',
          keys: [{ frame: idx, bounds: { x: 0, y: 0, w: sw, h: sh }, pivot: { x: it.pivot.x, y: it.pivot.y } }],
        });
      }
    });
    const json = {
      frames,
      meta: {
        app: 'puppenstube tools/pixel',
        version: '1.0',
        image: `${this.name}.png`,
        format: 'RGBA8888',
        size: { w, h },
        scale: '1',
        frameTags,
        slices,
      },
    };
    return { json, atlas };
  }

  /** <dir>/<sheet>.png und <dir>/<sheet>.json schreiben. -> { png, json, size } */
  write(dir) {
    const { json, atlas } = this.build();
    mkdirSync(dir, { recursive: true });
    const png = join(dir, `${this.name}.png`);
    const jf = join(dir, `${this.name}.json`);
    writePNG(png, atlas.w, atlas.h, atlas.px);
    writeFileSync(jf, stringifySheet(json));
    console.log(`${png}  ${atlas.w}×${atlas.h}, ${this.items.length} Frames`);
    return { png, json: jf, size: json.meta.size };
  }

  /**
   * Prüfbogen (vergrößert, auf Tapete mit Boden, mit Nachtfassung) – NICHT nach art/.
   * Standard: <tmp>/puppenstube-pixel/<sheet>.png. -> Pfad (mit Read ansehen)
   */
  preview(file = join(tmpdir(), 'puppenstube-pixel', `${this.name}.png`), { scale = 4, cols = 4, night = true } = {}) {
    const out = contactSheet(file, this.items.map((i) => i.sprite), { scale, cols: night ? cols * 2 : cols, night });
    console.log(`Vorschau: ${out}`);
    return out;
  }
}

/**
 * Sheet zurücklesen (Pfad zu .json oder .png). -> { meta, frames, tags, atlas }
 *   frames: Map name -> { x, y, w, h, duration, pivot:{x,y}, sprite }
 *   tags:   Map tag -> [frameName, ...]
 */
export function readSheet(path) {
  const jf = path.endsWith('.png') ? path.slice(0, -4) + '.json' : path;
  if (!existsSync(jf)) throw new Error(`${jf} fehlt`);
  const json = JSON.parse(readFileSync(jf, 'utf8'));
  const atlas = Sprite.fromPNG(join(dirname(jf), json.meta.image || basename(jf, '.json') + '.png'));
  const names = Object.keys(json.frames);
  const pivots = new Map();
  for (const s of json.meta.slices || []) {
    for (const k of s.keys || []) pivots.set(names[k.frame] ?? s.name, k.pivot);
  }
  const frames = new Map();
  names.forEach((name) => {
    const f = json.frames[name].frame;
    frames.set(name, {
      x: f.x, y: f.y, w: f.w, h: f.h,
      duration: json.frames[name].duration,
      pivot: pivots.get(name) || { x: 0, y: f.h },
      sprite: atlas.crop(f.x, f.y, f.w, f.h),
    });
  });
  const tags = new Map();
  for (const t of json.meta.frameTags || []) tags.set(t.name, names.slice(t.from, t.to + 1));
  return { meta: json.meta, frames, tags, atlas };
}
