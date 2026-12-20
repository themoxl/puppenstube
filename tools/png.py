"""PNG lesen und schreiben ohne Abhängigkeiten (nur zlib und struct), für tools/art.py (plan/04 §4.1).

Lesen:     decode(data) -> (w, h, rgba)   Farbtyp 0, 2, 3, 4, 6 mit 8 Bit, alle fünf Filter, ohne Interlace.
           read(path)   -> (w, h, rgba)   rgba = bytearray, 4 Byte je Pixel, Zeile für Zeile.
Schreiben: encode(w, h, rgba) -> bytes    ≤ 256 Farben: indiziert (Farbtyp 3 + tRNS), sonst RGBA (Farbtyp 6).
           zlib Stufe 9, Filter je Zeile mit der kleinsten Summe der Beträge (None, Sub, Up, Average, Paeth);
           ist dieselbe Seite ganz ohne Filter kleiner (häufig bei Pixel-Art), gewinnt das.
           Voll durchsichtige Pixel werden zu (0, 0, 0, 0) zusammengefasst.
           header(data) -> (w, h, farbtyp)   nur den Kopf lesen.

Die Filter laufen als SWAR-Rechnung auf großen Ganzzahlen (ganze Zeile auf einmal), darum bleibt reines Python
auch bei Ortsbildern (1560×528) schnell genug.
"""
import struct
import zlib

SIG = b"\x89PNG\r\n\x1a\n"


class PngError(Exception):
    pass


# ---------------------------------------------------------------------------
# Byteweise Rechnung auf ganzen Zeilen (jede 8-Bit-Spur für sich, ohne Übertrag)
def _masks(n):
    return int.from_bytes(b"\x80" * n, "big"), int.from_bytes(b"\x7f" * n, "big"), int.from_bytes(b"\xfe" * n, "big")


def _add(x, y, n):
    """(x + y) mod 256 je Byte; x, y Bytefolgen gleicher Länge n."""
    if not n:
        return b""
    hi, lo, _ = _masks(n)
    a, b = int.from_bytes(x, "big"), int.from_bytes(y, "big")
    return (((a & lo) + (b & lo)) ^ ((a ^ b) & hi)).to_bytes(n, "big")


def _sub(x, y, n):
    """(x − y) mod 256 je Byte."""
    if not n:
        return b""
    hi, lo, _ = _masks(n)
    a, b = int.from_bytes(x, "big"), int.from_bytes(y, "big")
    return (((a | hi) - (b & lo)) ^ ((a ^ ~b) & hi)).to_bytes(n, "big")


def _avg(x, y, n):
    """floor((x + y) / 2) je Byte."""
    if not n:
        return b""
    _, _, fe = _masks(n)
    a, b = int.from_bytes(x, "big"), int.from_bytes(y, "big")
    return ((a & b) + (((a ^ b) & fe) >> 1)).to_bytes(n, "big")


def _paeth(a, b, c):
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    return b if pb <= pc else c


# ---------------------------------------------------------------------------
# Lesen
def chunks(data):
    if data[:8] != SIG:
        raise PngError("kein PNG (Signatur fehlt)")
    pos = 8
    while pos + 8 <= len(data):
        n, kind = struct.unpack(">I4s", data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + n]
        if len(body) != n:
            raise PngError("PNG abgeschnitten")
        yield kind, body
        pos += 12 + n
        if kind == b"IEND":
            return


def header(data):
    """(w, h, farbtyp) aus dem IHDR, ohne Pixel zu lesen."""
    for kind, body in chunks(data):
        if kind == b"IHDR":
            w, h, depth, ctype = struct.unpack(">IIBB", body[:10])
            return w, h, ctype
        break
    raise PngError("IHDR fehlt")


def unfilter(raw, w, h, bpp):
    """Filter rückgängig machen -> bytes (stride·h)."""
    stride = w * bpp
    out = bytearray(stride * h)
    prev = bytes(stride)
    pos = 0
    for y in range(h):
        f = raw[pos]
        line = raw[pos + 1:pos + 1 + stride]
        pos += 1 + stride
        if len(line) != stride:
            raise PngError("Bilddaten zu kurz")
        if f == 0:
            cur = bytes(line)
        elif f == 2:
            cur = _add(line, prev, stride)
        elif f == 1:
            cur = bytearray(line)
            for i in range(bpp, stride):
                cur[i] = (cur[i] + cur[i - bpp]) & 255
        elif f == 3:
            cur = bytearray(line)
            for i in range(stride):
                left = cur[i - bpp] if i >= bpp else 0
                cur[i] = (cur[i] + ((left + prev[i]) >> 1)) & 255
        elif f == 4:
            cur = bytearray(line)
            for i in range(stride):
                if i >= bpp:
                    cur[i] = (cur[i] + _paeth(cur[i - bpp], prev[i], prev[i - bpp])) & 255
                else:
                    cur[i] = (cur[i] + prev[i]) & 255
        else:
            raise PngError(f"unbekannter Filter {f} in Zeile {y}")
        out[y * stride:(y + 1) * stride] = cur
        prev = cur
    return out


def decode(data):
    """PNG-Bytes -> (w, h, rgba bytearray)."""
    ihdr = plte = trns = None
    idat = []
    for kind, body in chunks(data):
        if kind == b"IHDR":
            ihdr = struct.unpack(">IIBBBBB", body)
        elif kind == b"PLTE":
            plte = body
        elif kind == b"tRNS":
            trns = body
        elif kind == b"IDAT":
            idat.append(body)
    if not ihdr:
        raise PngError("IHDR fehlt")
    w, h, depth, ctype, _comp, _filt, interlace = ihdr
    if depth != 8:
        raise PngError(f"nur 8 Bit je Kanal unterstützt (hier {depth})")
    if interlace:
        raise PngError("Interlace wird nicht unterstützt")
    bpp = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(ctype)
    if not bpp:
        raise PngError(f"Farbtyp {ctype} nicht unterstützt")
    if ctype == 3 and plte is None:
        raise PngError("Palette (PLTE) fehlt")
    img = unfilter(zlib.decompress(b"".join(idat)), w, h, bpp)
    n = w * h
    rgba = bytearray(4 * n)
    if ctype == 6:
        rgba[:] = img
    elif ctype == 2:
        rgba[0::4], rgba[1::4], rgba[2::4] = img[0::3], img[1::3], img[2::3]
        rgba[3::4] = b"\xff" * n
        if trns and len(trns) >= 6:
            key = bytes((trns[1], trns[3], trns[5]))
            for i in range(n):
                if img[3 * i:3 * i + 3] == key:
                    rgba[4 * i + 3] = 0
    elif ctype == 0:
        rgba[0::4] = rgba[1::4] = rgba[2::4] = img
        rgba[3::4] = b"\xff" * n
        if trns and len(trns) >= 2:
            rgba[3::4] = bytes(0 if v == trns[1] else 255 for v in img)
    elif ctype == 4:
        rgba[0::4] = rgba[1::4] = rgba[2::4] = img[0::2]
        rgba[3::4] = img[1::2]
    else:
        lut = []
        for k in range(256):
            if 3 * k + 2 < len(plte):
                a = trns[k] if trns and k < len(trns) else 255
                lut.append(bytes((plte[3 * k], plte[3 * k + 1], plte[3 * k + 2], a)))
            else:
                lut.append(b"\x00\x00\x00\xff")
        rgba[:] = b"".join(lut[i] for i in img)
    return w, h, rgba


def read(path):
    with open(path, "rb") as f:
        return decode(f.read())


# ---------------------------------------------------------------------------
# Schreiben
ABS = bytes(min(b, 256 - b) for b in range(256))   # Betrag eines Bytes als vorzeichenbehaftete Zahl


def _filtered(rows, bpp, force=None):
    """Zeilen filtern; je Zeile der Filter mit der kleinsten Betragssumme (oder force)."""
    out = bytearray()
    stride = len(rows[0]) if rows else 0
    zero = bytes(stride)
    prev = zero
    for row in rows:
        left = bytes(bpp) + row[:-bpp] if stride > bpp else bytes(stride)
        cand = {}
        if force in (None, 0):
            cand[0] = row
        if force in (None, 1):
            cand[1] = _sub(row, left, stride)
        if force in (None, 2):
            cand[2] = _sub(row, prev, stride)
        if force in (None, 3):
            cand[3] = _sub(row, _avg(left, prev, stride), stride)
        if force in (None, 4):
            upleft = bytes(bpp) + prev[:-bpp] if stride > bpp else bytes(stride)
            pr = bytes(_paeth(a, b, c) for a, b, c in zip(left, prev, upleft))
            cand[4] = _sub(row, pr, stride)
        best = min(cand, key=lambda k: (sum(cand[k].translate(ABS)), k)) if len(cand) > 1 else next(iter(cand))
        out.append(best)
        out += cand[best]
        prev = row
    return bytes(out)


def _chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


def palette_of(rgba):
    """Farbliste (RGBA-Tupel als 4-Byte-bytes), durchsichtig zuerst; None bei mehr als 256 Farben."""
    n = len(rgba) // 4
    words = struct.unpack("<%dI" % n, bytes(rgba)) if n else ()
    seen = set(words)
    cols = set()
    for v in seen:
        cols.add(0 if (v >> 24) == 0 else v)
        if len(cols) > 256:
            return None
    # durchsichtig und halbdurchsichtig vorn (kurzes tRNS), dann nach Wert (stabile Ausgabe)
    return sorted(cols, key=lambda v: ((v >> 24) == 255, v))


def encode(w, h, rgba, filter_type=None, indexed=None):
    """RGBA -> PNG-Bytes. indexed=None: automatisch (≤ 256 Farben), True/False erzwingt (Tests)."""
    if len(rgba) != 4 * w * h:
        raise PngError(f"RGBA-Daten passen nicht zu {w}×{h}")
    pal = palette_of(rgba) if indexed is not False else None
    if indexed is True and pal is None:
        raise PngError("mehr als 256 Farben, indiziert geht nicht")
    if pal is not None:
        lut = {v: i for i, v in enumerate(pal)}
        words = struct.unpack("<%dI" % (w * h), bytes(rgba)) if w * h else ()
        idx = bytes(lut[0 if (v >> 24) == 0 else v] for v in words)
        rows = [idx[y * w:(y + 1) * w] for y in range(h)]
        plte = b"".join(struct.pack("<I", v)[:3] for v in pal)
        alphas = [v >> 24 for v in pal]
        ntr = 0
        for i, a in enumerate(alphas):
            if a != 255:
                ntr = i + 1
        ihdr = struct.pack(">IIBBBBB", w, h, 8, 3, 0, 0, 0)
        body = _chunk(b"IHDR", ihdr) + _chunk(b"PLTE", plte)
        if ntr:
            body += _chunk(b"tRNS", bytes(alphas[:ntr]))
        bpp = 1
    else:
        data = bytearray(rgba)
        # voll durchsichtig -> 0,0,0,0 (packt besser)
        for i in range(3, len(data), 4):
            if data[i] == 0:
                data[i - 3:i] = b"\x00\x00\x00"
        rows = [bytes(data[y * 4 * w:(y + 1) * 4 * w]) for y in range(h)]
        ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
        body = _chunk(b"IHDR", ihdr)
        bpp = 4
    if filter_type is None:
        # Filter je Zeile mit kleinster Summe; bei Pixel-Art ist "ohne Filter" oft kleiner -> beide, das kleinere
        idat = min((zlib.compress(_filtered(rows, bpp, f), 9) for f in (None, 0)), key=len)
    else:
        idat = zlib.compress(_filtered(rows, bpp, filter_type), 9)
    return SIG + body + _chunk(b"IDAT", idat) + _chunk(b"IEND", b"")


def write(path, w, h, rgba, **kw):
    data = encode(w, h, rgba, **kw)
    with open(path, "wb") as f:
        f.write(data)
    return len(data)
