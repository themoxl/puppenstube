"""Leser für .aseprite/.ase-Dateien ohne Abhängigkeiten (plan/04 §4.2), nach aseprite/docs/ase-file-specs.md.

  doc = read(pfad_oder_bytes)
  doc.w, doc.h, doc.depth            Leinwand und Farbtiefe (32 RGBA, 16 Graustufe, 8 indiziert)
  doc.layers                         [Layer(name, flags, kind, level, blend, opacity, parent)]
  doc.frames                         [Frame(duration, cels)]
  doc.tags                           [{name, from, to, direction}]
  doc.slices                         [{name, flags, keys: [{frame, x, y, w, h, center?, pivot?}]}]
  doc.warnings                       Hinweise (z. B. Mischmodus nicht „normal“)
  doc.image(i) -> bytearray          Frame i zusammengefügt (RGBA, w·h·4; Alpha hart 0/255)
  doc.named() -> [(name, i)], tags   Frame-Namen aus Tags (1 Frame: Tag-Name, n Frames: <tag>.<i> + frameTag)

Zusammenfügen: sichtbare normale Ebenen von unten nach oben (Elterngruppen müssen sichtbar sein; Ebenen und
Gruppen mit _ am Anfang, Referenzebenen und Gruppen selbst zählen nicht). Deckkraft = Ebene × Cel / 255 (dazu
Gruppen, wenn der Dateikopf das erlaubt). Mischmodus „normal“ (source-over); andere Modi -> Warnung, gerechnet
wie „normal“. Ergebnis-Alpha < 128 -> durchsichtig, sonst voll deckend. Verknüpfte Cels (Typ 1) teilen Bild und
Lage mit dem Cel, auf das sie zeigen. Tilemaps (Cel-Typ 3) sind ein Fehler.
"""
import re
import struct
import zlib

MAGIC = 0xA5E0
FRAME_MAGIC = 0xF1FA
DIRECTIONS = {0: "forward", 1: "reverse", 2: "pingpong", 3: "pingpong_reverse"}
BLEND_NAMES = {0: "normal", 1: "multiply", 2: "screen", 3: "overlay", 4: "darken", 5: "lighten", 6: "color dodge",
               7: "color burn", 8: "hard light", 9: "soft light", 10: "difference", 11: "exclusion", 12: "hue",
               13: "saturation", 14: "color", 15: "luminosity", 16: "addition", 17: "subtract", 18: "divide"}
HARD = bytes(0 if a < 128 else 255 for a in range(256))
HALF = re.compile(rb"[\x01-\xfe]")


class AseError(Exception):
    pass


class Layer:
    def __init__(self, index, name, flags, kind, level, blend, opacity):
        self.index, self.name, self.flags, self.kind, self.level = index, name, flags, kind, level
        self.blend, self.opacity, self.parent = blend, opacity, None

    @property
    def visible(self):
        return bool(self.flags & 1)

    def chain(self):
        l = self
        while l is not None:
            yield l
            l = l.parent

    def __repr__(self):
        return f"Layer({self.name!r}, kind={self.kind}, level={self.level})"


class Cel:
    __slots__ = ("layer", "x", "y", "opacity", "kind", "z", "w", "h", "rgba", "link")

    def __init__(self, layer, x, y, opacity, kind, z):
        self.layer, self.x, self.y, self.opacity, self.kind, self.z = layer, x, y, opacity, kind, z
        self.w = self.h = 0
        self.rgba = None
        self.link = None


class Frame:
    def __init__(self, duration):
        self.duration = duration
        self.cels = []


class Reader:
    def __init__(self, data, pos=0):
        self.d, self.p = data, pos

    def take(self, fmt):
        v = struct.unpack_from("<" + fmt, self.d, self.p)
        self.p += struct.calcsize("<" + fmt)
        return v if len(v) > 1 else v[0]

    def string(self):
        n = self.take("H")
        s = self.d[self.p:self.p + n].decode("utf-8", "replace")
        self.p += n
        return s


class Document:
    def __init__(self):
        self.w = self.h = self.depth = 0
        self.flags = 0
        self.transparent = 0
        self.palette = [(0, 0, 0, 255)] * 256
        self.layers = []
        self.frames = []
        self.tags = []
        self.slices = []
        self.warnings = []

    # ------------------------------------------------------------------ Pixel
    def _pixels(self, raw, w, h, where):
        n = w * h
        if self.depth == 32:
            if len(raw) < 4 * n:
                raise AseError(f"{where}: Bilddaten zu kurz")
            return bytearray(raw[:4 * n])
        out = bytearray(4 * n)
        if self.depth == 16:
            if len(raw) < 2 * n:
                raise AseError(f"{where}: Bilddaten zu kurz")
            v = raw[0:2 * n:2]
            out[0::4] = out[1::4] = out[2::4] = v
            out[3::4] = raw[1:2 * n:2]
            return out
        if self.depth == 8:
            if len(raw) < n:
                raise AseError(f"{where}: Bilddaten zu kurz")
            lut = [bytes(c) for c in self.palette]
            lut[self.transparent] = b"\x00\x00\x00\x00"
            return bytearray(b"".join(lut[i] for i in raw[:n]))
        raise AseError(f"Farbtiefe {self.depth} nicht unterstützt")

    # ------------------------------------------------------------------ Zusammenfügen
    def _layer_alpha(self, layer):
        if not self.flags & 1:
            return 255
        a = layer.opacity
        if self.flags & 2:
            for g in list(layer.chain())[1:]:
                a = a * g.opacity // 255
        return a

    def _usable(self, layer):
        if layer.kind != 0 or layer.flags & 64:          # nur Bildebenen, keine Referenzebenen
            return False
        for l in layer.chain():
            if not l.visible or l.name.startswith("_"):
                return False
        return True

    def image(self, index):
        """Frame index zusammengefügt -> bytearray RGBA (w·h·4), Alpha hart 0/255."""
        W, H = self.w, self.h
        out = bytearray(4 * W * H)
        frame = self.frames[index]
        cels = []
        for cel in frame.cels:
            layer = self.layers[cel.layer] if cel.layer < len(self.layers) else None
            if layer is None:
                raise AseError(f"Frame {index}: Cel auf unbekannter Ebene {cel.layer}")
            src = cel
            if cel.kind == 1:
                src = self._linked(cel, index)
            if src.kind == 3:
                raise AseError(f"Ebene „{layer.name}“: Tilemaps nicht unterstützt")
            if not self._usable(layer) or src.rgba is None:
                continue
            if layer.blend != 0:
                msg = f"Ebene „{layer.name}“: Mischmodus {BLEND_NAMES.get(layer.blend, layer.blend)} wird wie „normal“ gerechnet"
                if msg not in self.warnings:
                    self.warnings.append(msg)
            cels.append((cel.layer + cel.z, cel.z, src, self._layer_alpha(layer)))
        cels.sort(key=lambda c: (c[0], c[1]))
        for _, _, src, la in cels:
            self._blit(out, src, src.opacity * la // 255)
        # Ergebnis hart machen: Alpha < 128 -> 0 (Farbe weg), sonst 255
        alpha = bytes(out[3::4]).translate(HARD)
        out[3::4] = alpha
        mask = bytearray(len(out))
        for k in range(4):
            mask[k::4] = alpha
        n = len(out)
        if n:
            out[:] = (int.from_bytes(out, "big") & int.from_bytes(mask, "big")).to_bytes(n, "big")
        return out

    def _linked(self, cel, index):
        seen = set()
        cur = cel
        while cur.kind == 1:
            if cur.link in seen:
                raise AseError(f"Frame {index}: verknüpfte Cels im Kreis")
            seen.add(cur.link)
            if cur.link >= len(self.frames):
                raise AseError(f"Frame {index}: Verknüpfung auf fehlenden Frame {cur.link}")
            nxt = next((c for c in self.frames[cur.link].cels if c.layer == cel.layer), None)
            if nxt is None:
                raise AseError(f"Frame {index}: verknüpfter Cel in Frame {cur.link} fehlt")
            cur = nxt
        return cur

    def _blit(self, out, cel, opacity):
        W, H = self.w, self.h
        x0, y0 = max(cel.x, 0), max(cel.y, 0)
        x1, y1 = min(cel.x + cel.w, W), min(cel.y + cel.h, H)
        if x1 <= x0 or y1 <= y0 or opacity <= 0:
            return
        span = (x1 - x0) * 4
        src = cel.rgba
        for y in range(y0, y1):
            so = ((y - cel.y) * cel.w + (x0 - cel.x)) * 4
            do = (y * W + x0) * 4
            s = bytes(src[so:so + span])
            a = s[3::4]
            if opacity == 255 and not HALF.search(a):
                if not a.strip(b"\x00"):
                    continue                                 # Zeile ganz durchsichtig
                if not a.strip(b"\xff"):
                    out[do:do + span] = s                    # Zeile ganz deckend
                    continue
                mask = bytearray(span)                       # harte Maske: deckende Pixel ersetzen
                for k in range(4):
                    mask[k::4] = a
                m = int.from_bytes(mask, "big")
                d = int.from_bytes(out[do:do + span], "big")
                out[do:do + span] = ((d & ~m) | (int.from_bytes(s, "big") & m)).to_bytes(span, "big")
                continue
            for i in range(0, span, 4):                     # weiche Pixel: source-over, ganzzahlig gerundet
                sa = s[i + 3] * opacity // 255 if opacity != 255 else s[i + 3]
                if sa == 0:
                    continue
                if sa == 255:
                    out[do + i:do + i + 4] = s[i:i + 4]
                    continue
                da = out[do + i + 3]
                ra = sa + da * (255 - sa) // 255
                if ra == 0:
                    continue
                for k in range(3):
                    out[do + i + k] = (s[i + k] * sa + out[do + i + k] * da * (255 - sa) // 255 + ra // 2) // ra
                out[do + i + 3] = ra

    # ------------------------------------------------------------------ Namen
    def named(self):
        """Frame-Namen nach §4.2 -> ([(name, frameIndex)], {tag: [namen]}). Fehler bei Lücken/Überlappung."""
        owner = [None] * len(self.frames)
        for t in self.tags:
            if not (0 <= t["from"] <= t["to"] < len(self.frames)):
                raise AseError(f"Tag „{t['name']}“: Frames {t['from']}–{t['to']} gibt es nicht")
            for i in range(t["from"], t["to"] + 1):
                if owner[i] is not None:
                    raise AseError(f"Tags „{owner[i]['name']}“ und „{t['name']}“ überlappen (Frame {i})")
                owner[i] = t
        missing = [i for i, o in enumerate(owner) if o is None]
        if missing:
            raise AseError("Frame " + ", ".join(str(i) for i in missing) + " ohne Tag: Name fehlt (jeder Frame braucht einen Tag)")
        names, tags = [], {}
        for t in self.tags:
            n = t["to"] - t["from"] + 1
            if n == 1:
                names.append((t["name"], t["from"]))
            else:
                lst = [f"{t['name']}.{i}" for i in range(n)]
                names += [(nm, t["from"] + i) for i, nm in enumerate(lst)]
                tags[t["name"]] = t
        names.sort(key=lambda e: e[1])
        return names, tags


# ---------------------------------------------------------------------------
def read(src):
    """Pfad oder Bytes -> Document."""
    if isinstance(src, (bytes, bytearray)):
        data = bytes(src)
    else:
        with open(src, "rb") as f:
            data = f.read()
    if len(data) < 128:
        raise AseError("Datei zu kurz für einen Aseprite-Kopf")
    r = Reader(data)
    _size, magic, nframes, w, h, depth, flags = r.take("IHHHHHI")
    if magic != MAGIC:
        raise AseError("keine Aseprite-Datei (Magic 0xA5E0 fehlt)")
    r.take("H")                                    # Geschwindigkeit (veraltet)
    r.take("II")
    transparent = r.take("B")
    r.p += 3
    ncolors = r.take("H")
    doc = Document()
    doc.w, doc.h, doc.depth, doc.flags, doc.transparent = w, h, depth, flags, transparent
    if depth not in (8, 16, 32):
        raise AseError(f"Farbtiefe {depth} nicht unterstützt")
    pos = 128
    for fi in range(nframes):
        if pos + 16 > len(data):
            raise AseError(f"Frame {fi}: Datei abgeschnitten")
        fsize, fmagic, old, dur, _res, new = struct.unpack_from("<IHHH2sI", data, pos)
        if fmagic != FRAME_MAGIC:
            raise AseError(f"Frame {fi}: Magic 0xF1FA fehlt")
        count = new if new else old
        frame = Frame(dur)
        doc.frames.append(frame)
        cpos = pos + 16
        end = pos + fsize
        for _ in range(count):
            if cpos + 6 > end:
                raise AseError(f"Frame {fi}: Chunk abgeschnitten")
            csize, ctype = struct.unpack_from("<IH", data, cpos)
            if csize < 6:
                raise AseError(f"Frame {fi}: Chunk-Größe {csize} ungültig")
            body = data[cpos + 6:cpos + csize]
            if ctype == 0x2004:
                _layer(doc, body)
            elif ctype == 0x2005:
                frame.cels.append(_cel(doc, body, fi))
            elif ctype == 0x2019:
                _palette(doc, body)
            elif ctype in (0x0004, 0x0011):
                _old_palette(doc, body, six_bit=ctype == 0x0011)   # zählt nur ohne neue Palette (0x2019)
            elif ctype == 0x2018:
                _tags(doc, body)
            elif ctype == 0x2022:
                _slice(doc, body)
            # 0x2006 Cel-Extra, 0x2007 Farbprofil, 0x2008 externe Dateien, 0x2016 Maske, 0x2017 Pfad,
            # 0x2020 Benutzerdaten, 0x2023 Tileset: übersprungen
            cpos += csize
        pos = end
    _link_layers(doc)
    return doc


def _layer(doc, body):
    r = Reader(body)
    flags, kind, level, _dw, _dh, blend, opacity = r.take("HHHHHHB")
    r.p += 3
    name = r.string()
    doc.layers.append(Layer(len(doc.layers), name, flags, kind, level, blend, opacity))


def _link_layers(doc):
    stack = []
    for l in doc.layers:
        while stack and stack[-1].level >= l.level:
            stack.pop()
        l.parent = stack[-1] if stack and stack[-1].kind == 1 and stack[-1].level == l.level - 1 else None
        if l.kind == 1:
            stack.append(l)


def _cel(doc, body, fi):
    r = Reader(body)
    layer, x, y, opacity, kind, z = r.take("HhhBHh")
    r.p += 5
    cel = Cel(layer, x, y, opacity, kind, z)
    name = doc.layers[layer].name if layer < len(doc.layers) else str(layer)
    where = f"Frame {fi}, Ebene „{name}“"
    if kind == 0:
        cel.w, cel.h = r.take("HH")
        cel.rgba = doc._pixels(body[r.p:], cel.w, cel.h, where)
    elif kind == 1:
        cel.link = r.take("H")
    elif kind == 2:
        cel.w, cel.h = r.take("HH")
        try:
            raw = zlib.decompress(body[r.p:])
        except zlib.error as e:
            raise AseError(f"{where}: Bilddaten kaputt ({e})")
        cel.rgba = doc._pixels(raw, cel.w, cel.h, where)
    elif kind == 3:
        pass                                           # Tilemap: Fehler beim Zusammenfügen, falls sichtbar
    else:
        raise AseError(f"{where}: unbekannter Cel-Typ {kind}")
    return cel


def _palette(doc, body):
    r = Reader(body)
    size, first, last = r.take("III")
    r.p += 8
    pal = list(doc.palette) + [(0, 0, 0, 255)] * max(0, size - len(doc.palette))
    for i in range(first, last + 1):
        fl = r.take("H")
        rgba = r.take("BBBB")
        if fl & 1:
            r.string()
        if i < len(pal):
            pal[i] = tuple(rgba)
    doc.palette = pal[:max(256, size)]
    doc.new_palette = True


def _old_palette(doc, body, six_bit):
    if getattr(doc, "new_palette", False):
        return
    r = Reader(body)
    packets = r.take("H")
    idx = 0
    pal = list(doc.palette)
    for _ in range(packets):
        skip, n = r.take("BB")
        idx += skip
        n = n or 256
        for _ in range(n):
            c = r.take("BBB")
            if six_bit:
                c = tuple(v * 255 // 63 for v in c)
            if idx < len(pal):
                pal[idx] = (c[0], c[1], c[2], 255)
            idx += 1
    doc.palette = pal


def _tags(doc, body):
    r = Reader(body)
    n = r.take("H")
    r.p += 8
    for _ in range(n):
        a, b, d, _rep = r.take("HHBH")
        r.p += 6 + 3 + 1
        name = r.string()
        doc.tags.append({"name": name, "from": a, "to": b, "direction": DIRECTIONS.get(d, "forward")})


def _slice(doc, body):
    r = Reader(body)
    n, flags, _res = r.take("III")
    name = r.string()
    keys = []
    for _ in range(n):
        frame, x, y, w, h = r.take("IiiII")
        k = {"frame": frame, "x": x, "y": y, "w": w, "h": h}
        if flags & 1:
            cx, cy, cw, ch = r.take("iiII")
            k["center"] = {"x": cx, "y": cy, "w": cw, "h": ch}
        if flags & 2:
            px, py = r.take("ii")
            k["pivot"] = {"x": px, "y": py}
        keys.append(k)
    s = {"name": name, "flags": flags, "keys": keys}
    doc.slices.append(s)
    return s


# ---------------------------------------------------------------------------
# Schreiben (nur für Testdateien: kleine, gültige .aseprite mit Ebenen, Gruppen, Tags, Slices)
def write(path, w, h, layers, frames, tags=(), slices=(), depth=32, palette=None, transparent=0):
    """layers: [{name, kind=0|1, level=0, visible=True, opacity=255, blend=0}]
    frames: [{duration, cels: [{layer, x, y, w, h, rgba | link, opacity=255, z=0, raw=False}]}]
    tags: [{name, from, to, direction}]; slices: [{name, keys: [{frame, x, y, w, h, center?, pivot?}]}]"""
    def string(s):
        b = s.encode("utf-8")
        return struct.pack("<H", len(b)) + b

    def chunk(kind, body):
        return struct.pack("<IH", len(body) + 6, kind) + body

    out = []
    for fi, fr in enumerate(frames):
        chunks = []
        if fi == 0:
            pal = list(palette or [(0, 0, 0, 255)])
            chunks.append(chunk(0x2019, struct.pack("<III", len(pal), 0, len(pal) - 1) + bytes(8) +
                                b"".join(struct.pack("<HBBBB", 0, *c) for c in pal)))
            for l in layers:
                flags = (1 if l.get("visible", True) else 0) | 2
                chunks.append(chunk(0x2004, struct.pack("<HHHHHHB", flags, l.get("kind", 0), l.get("level", 0), 0, 0,
                                                        l.get("blend", 0), l.get("opacity", 255)) + bytes(3) + string(l["name"])))
            if tags:
                body = struct.pack("<H", len(tags)) + bytes(8)
                rev = {v: k for k, v in DIRECTIONS.items()}
                for t in tags:
                    body += struct.pack("<HHBH", t["from"], t["to"], rev.get(t.get("direction", "forward"), 0), 0)
                    body += bytes(6) + bytes(3) + b"\x00" + string(t["name"])
                chunks.append(chunk(0x2018, body))
        for c in fr["cels"]:
            head = struct.pack("<HhhBHh", c["layer"], c.get("x", 0), c.get("y", 0), c.get("opacity", 255),
                               1 if "link" in c else (0 if c.get("raw") else 2), c.get("z", 0)) + bytes(5)
            if "link" in c:
                body = head + struct.pack("<H", c["link"])
            elif c.get("raw"):
                body = head + struct.pack("<HH", c["w"], c["h"]) + bytes(c["rgba"])
            else:
                body = head + struct.pack("<HH", c["w"], c["h"]) + zlib.compress(bytes(c["rgba"]))
            chunks.append(chunk(0x2005, body))
        if fi == 0:
            for s in slices:
                flags = (1 if any("center" in k for k in s["keys"]) else 0) | (2 if any("pivot" in k for k in s["keys"]) else 0)
                body = struct.pack("<III", len(s["keys"]), flags, 0) + string(s["name"])
                for k in s["keys"]:
                    body += struct.pack("<IiiII", k["frame"], k["x"], k["y"], k["w"], k["h"])
                    if flags & 1:
                        c = k.get("center", {"x": 0, "y": 0, "w": 0, "h": 0})
                        body += struct.pack("<iiII", c["x"], c["y"], c["w"], c["h"])
                    if flags & 2:
                        p = k.get("pivot", {"x": 0, "y": 0})
                        body += struct.pack("<ii", p["x"], p["y"])
                chunks.append(chunk(0x2022, body))
        body = b"".join(chunks)
        out.append(struct.pack("<IHHH2sI", 16 + len(body), FRAME_MAGIC, min(len(chunks), 0xFFFF),
                               fr.get("duration", 100), b"\0\0", len(chunks)) + body)
    frames_bytes = b"".join(out)
    head = struct.pack("<IHHHHHIHIIB3sHBBhhHH", 128 + len(frames_bytes), MAGIC, len(frames), w, h, depth, 1, 100, 0, 0,
                       transparent, b"\0\0\0", len(palette or ()), 1, 1, 0, 0, 16, 16)
    head += bytes(128 - len(head))
    data = head + frames_bytes
    if path:
        with open(path, "wb") as f:
            f.write(data)
    return data
