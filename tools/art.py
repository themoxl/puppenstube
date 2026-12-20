"""Grafik-Bau für HD-Sprites (plan/04 §4): sammeln, prüfen, trimmen, packen, kodieren, Index als JS.

tools/build.py ruft collect(root, chosen) auf (gleiche Pack-Auswahl wie --only/--exclude) und bettet das Ergebnis ein.
Allein aufgerufen (aus dem Projektordner):

  python tools/art.py                         Übersicht: je Pack Frames, Seiten, PNG-Bytes
  python tools/art.py --budget [--only a,b]   Bild-Budgets (§4.3); Exit-Code 1, wenn etwas zu groß ist
  python tools/art.py --pruefen [ordner …]    alle Blätter prüfen (wie pruefe.mjs) und ob jede .aseprite zu
                                              ihrem PNG+JSON passt (meta.quelle); Exit-Code 1 bei Fehlern
  python tools/art.py --sync [ordner …]       aus jeder .aseprite das PNG+JSON daneben neu schreiben
                                              (ohne Ordner: alle Packs und src/core-art; art-sync.cmd ruft das auf)
  python tools/art.py --js datei.js           Index mit data:-URIs in eine Datei (Tests, Fehlersuche)

Ordner = Pack-Ordner (src/packs/NN-id), sein art/-Ordner oder src/core-art.

Ablauf (§4.1): je Pack src/packs/NN-<id>/art/ (Kern-Grafik src/core-art/art/ unter der Id „core“). Je Basisname
gewinnt <name>.aseprite (bzw. .ase) vor <name>.png + <name>.json. Dateien mit _ am Anfang und art-src/ werden
übergangen. Jeder Frame wird auf seinen deckenden Inhalt getrimmt (9-Slice-Frames nicht). Alle Frames außer ort.*
kommen in einen Atlas je Pack (Regal-Packer, nach Höhe absteigend, 1 px Abstand, Breite 1024, höchstens
2048×2048); gleiche Frames liegen nur einmal darin (Alias). ort.<locId>* bekommt je Ort eine eigene Seite (lazy).
Seiten mit ≤ 256 Farben werden indiziert kodiert. Ergebnisse liegen im Zwischenspeicher dist/.art-cache/.

Ausgabe je Pack (Vertrag mit PS.ArtData in src/core/44-sprites.js, §4.1 Punkt 6):
  PS.ArtData.add('<id>', { pages: [...], lazy: [0|1, …], f: { name: [seite, ax, ay, w, h, offX, offY, srcW, srcH,
                 pivotX, pivotY, dauer] }, tags: { tag: [namen] }, nine: { name: [x, y, w, h] }, grip: { name: [x, y] } })
  - ax/ay/w/h: Rechteck des getrimmten Inhalts auf der Seite; offX/offY: Lage dieses Inhalts im Quell-Frame;
    srcW/srcH: sourceSize. Pivot, nine und grip in Quell-Frame-Pixeln (oben links = 0,0). Ohne Anker-Slice
    gilt der Pivot unten links (0, srcH). dauer in ms.
  - tags: Frame-Namen in Abspielreihenfolge (reverse umgedreht, pingpong hin und zurück ausgeschrieben).
  - Slices: Name = Frame- oder Tag-Name -> nur diese Frames (so schreibt tools/pixel/sheet.mjs Pivots); sonst gilt
    ein Slice wie bei Aseprite ab seinem Key-Frame für alle folgenden Frames. „griff“ -> grip, „hit“ nur Info,
    mit center -> nine, sonst mit pivot -> Anker. Ein Pivot an einem item.*-Frame ist zugleich sein Griff.
    Pivot und center zählen wie bei Aseprite relativ zu den Slice-Grenzen (sheet.mjs schreibt Grenzen ab 0,0).
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import aseprite  # noqa: E402
import png  # noqa: E402

ART_VERSION = "3"          # 3: Breite je Seite passend zu den enthaltenen Bildern
ROOT = Path(__file__).resolve().parent.parent
CORE_ID = "core"                       # Id der Kern-Grafik (src/core-art) in PS.ArtData
CORE_ART = ("src", "core-art", "art")
PACK_DIR = re.compile(r"^[0-9][0-9]-([^/]+?)$")
KB = 1024
MB = 1024 * 1024
BUDGET = {
    "pack": 120 * KB,          # Bilder eines Packs ohne Ort
    "ort_pack": 320 * KB,      # Bilder eines Orts-Packs (alle Seiten)
    "ort_bild": 140 * KB,      # ein Ortsbild
    "kern": 350 * KB,          # src/core-art
    "grundhaus": 350 * KB,     # Haus + 30 Typen
    "seite": 2048,             # Atlas-Seite höchstens 2048×2048
    "ort_w": 1560, "ort_h": 528,
    "speicher": 96 * MB,       # alle Seiten dekodiert (RGBA)
    "phase1": 40 * MB,         # Atlanten + ein Ortsbild
}
PAGE_W = 1024
PAGE_MAX = 2048
GAP = 1
NAME_RE = re.compile(r"^[A-Za-z0-9_:+-]+(\.[A-Za-z0-9_:+-]+)*$")
RECOLOR = ("fig.", "tier.", "pose.", "ort.")           # Gruppen, die Schlüsselrampen enthalten dürfen
KEY_MARKERS = {"#c040b8", "#40b8c0", "#c8a040", "#a8c840"}  # grelle Schlüssel-Mitten (Kleidung, Fell), §3.3
ICON_OVERRIDE = "abstimmung"                           # darf icon.<name> anderer Packs überschreiben (§2.3)


class ArtError(Exception):
    """Baufehler in der Grafik (eine oder mehrere Meldungen)."""

    def __init__(self, messages):
        self.messages = [messages] if isinstance(messages, str) else list(messages)
        super().__init__("\n".join(self.messages))


# ---------------------------------------------------------------------------
# Modell
class Frame:
    __slots__ = ("name", "w", "h", "rgba", "duration")

    def __init__(self, name, w, h, rgba, duration=100):
        self.name, self.w, self.h, self.rgba, self.duration = name, w, h, rgba, duration


class Sheet:
    def __init__(self, pack, path):
        self.pack, self.path = pack, Path(path)
        self.frames = []          # [Frame] in Reihenfolge (= Frame-Nummer für Tags und Slices)
        self.tags = []            # [{name, from, to, direction}]
        self.slices = []          # [{name, keys: [{frame, x, y, w, h, center?, pivot?}]}]
        self.errors = []
        self.warnings = []
        self.quelle = None        # meta.quelle (sha1 der .aseprite, aus der das PNG+JSON stammt)

    def where(self):
        return f"{self.pack}: {self.path.name}"


def _dupe_hook(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise ValueError(f"Schlüssel „{k}“ doppelt")
        d[k] = v
    return d


def crop(rgba, aw, x, y, w, h):
    out = bytearray(4 * w * h)
    for r in range(h):
        so = ((y + r) * aw + x) * 4
        out[r * 4 * w:(r + 1) * 4 * w] = rgba[so:so + 4 * w]
    return out


def blit(dst, dw, src, sw, sh, x, y):
    for r in range(sh):
        do = ((y + r) * dw + x) * 4
        dst[do:do + 4 * sw] = src[r * 4 * sw:(r + 1) * 4 * sw]


def load_json_sheet(pack, jpath):
    """<name>.json + PNG -> Sheet (Format- und Grenzfehler stehen in sheet.errors)."""
    jpath = Path(jpath)
    sh = Sheet(pack, jpath)
    try:
        data = json.loads(jpath.read_text(encoding="utf-8"), object_pairs_hook=_dupe_hook)
    except (ValueError, OSError) as e:
        sh.errors.append(f"{sh.where()}: kein gültiges JSON ({e})")
        return sh
    frames, meta = data.get("frames"), data.get("meta")
    if not isinstance(frames, dict) or not isinstance(meta, dict):
        sh.errors.append(f"{sh.where()}: „frames“ (Hash-Format) oder „meta“ fehlt")
        return sh
    sh.quelle = meta.get("quelle")
    image = jpath.with_name(meta.get("image") or jpath.stem + ".png")
    if image.name != jpath.stem + ".png":
        sh.warnings.append(f"{sh.where()}: meta.image „{image.name}“ heißt anders als das Blatt")
    if not image.is_file():
        sh.errors.append(f"{sh.where()}: Bild {image.name} fehlt")
        return sh
    try:
        aw, ah, atlas = png.read(image)
    except (png.PngError, OSError, Exception) as e:  # zlib-Fehler u. a.
        sh.errors.append(f"{sh.where()}: {image.name} nicht lesbar ({e})")
        return sh
    size = meta.get("size") or {}
    if (size.get("w"), size.get("h")) != (aw, ah):
        sh.errors.append(f"{sh.where()}: meta.size {size.get('w')}×{size.get('h')} passt nicht zum PNG {aw}×{ah}")
    for name, fr in frames.items():
        try:
            r = fr["frame"]
            x, y, w, h = int(r["x"]), int(r["y"]), int(r["w"]), int(r["h"])
            src = fr.get("sourceSize") or {"w": w, "h": h}
            sw, shh = int(src["w"]), int(src["h"])
            sss = fr.get("spriteSourceSize") or {"x": 0, "y": 0, "w": w, "h": h}
        except (KeyError, TypeError, ValueError):
            sh.errors.append(f"{sh.where()}: Frame „{name}“ ohne gültiges frame/sourceSize")
            continue
        bad = None
        if fr.get("rotated"):
            bad = f"Frame „{name}“ ist gedreht (rotated muss false sein)"
        elif w <= 0 or h <= 0 or x < 0 or y < 0 or x + w > aw or y + h > ah:
            bad = f"Frame „{name}“ ({x},{y} {w}×{h}) liegt nicht im Bild {aw}×{ah}"
        if bad:
            sh.errors.append(f"{sh.where()}: {bad}")
            # Platzhalter, damit die Frame-Nummern für Tags und Slices stimmen
            sh.frames.append(Frame(name, max(sw, 1), max(shh, 1), bytearray(4 * max(sw, 1) * max(shh, 1))))
            continue
        part = crop(atlas, aw, x, y, w, h)
        if (sw, shh) != (w, h) or sss.get("x", 0) or sss.get("y", 0):
            ox, oy = int(sss.get("x", 0)), int(sss.get("y", 0))
            if ox < 0 or oy < 0 or ox + w > sw or oy + h > shh:
                sh.errors.append(f"{sh.where()}: Frame „{name}“: spriteSourceSize liegt außerhalb von sourceSize")
                continue
            full = bytearray(4 * sw * shh)
            blit(full, sw, part, w, h, ox, oy)
            part, w, h = full, sw, shh
        dur = fr.get("duration", 100)
        sh.frames.append(Frame(name, w, h, part, int(dur) if isinstance(dur, (int, float)) and dur > 0 else 100))
    for t in meta.get("frameTags") or []:
        try:
            sh.tags.append({"name": str(t["name"]), "from": int(t["from"]), "to": int(t["to"]),
                            "direction": t.get("direction", "forward")})
        except (KeyError, TypeError, ValueError):
            sh.errors.append(f"{sh.where()}: frameTag ohne name/from/to")
    for s in meta.get("slices") or []:
        keys = []
        for k in s.get("keys") or []:
            try:
                b = k["bounds"]
                kk = {"frame": int(k.get("frame", 0)), "x": int(b["x"]), "y": int(b["y"]), "w": int(b["w"]), "h": int(b["h"])}
                if "center" in k:
                    c = k["center"]
                    kk["center"] = {"x": int(c["x"]), "y": int(c["y"]), "w": int(c["w"]), "h": int(c["h"])}
                if "pivot" in k:
                    kk["pivot"] = {"x": int(k["pivot"]["x"]), "y": int(k["pivot"]["y"])}
                keys.append(kk)
            except (KeyError, TypeError, ValueError):
                sh.errors.append(f"{sh.where()}: Slice „{s.get('name')}“ hat einen ungültigen Key")
        sh.slices.append({"name": str(s.get("name", "")), "keys": keys})
    return sh


def load_aseprite_sheet(pack, apath):
    apath = Path(apath)
    sh = Sheet(pack, apath)
    try:
        doc = aseprite.read(apath)
        names, _ = doc.named()
        for name, i in names:
            sh.frames.append(Frame(name, doc.w, doc.h, doc.image(i), doc.frames[i].duration or 100))
    except aseprite.AseError as e:
        sh.errors.append(f"{sh.where()}: {e}")
        return sh
    except Exception as e:  # kaputte Datei (struct, zlib)
        sh.errors.append(f"{sh.where()}: Datei nicht lesbar ({type(e).__name__}: {e})")
        return sh
    sh.tags = [t for t in doc.tags if t["to"] > t["from"]]
    sh.slices = [{"name": s["name"], "keys": s["keys"]} for s in doc.slices]
    sh.warnings += [f"{sh.where()}: {w}" for w in doc.warnings]
    sh.quelle = sha1_file(apath)
    return sh


def sha1_file(path):
    return hashlib.sha1(Path(path).read_bytes()).hexdigest()


# ---------------------------------------------------------------------------
# Sammeln
def art_dirs(root, chosen=None):
    """[(packId, art-Ordner)] in Ladereihenfolge: Kern-Grafik zuerst, dann Packs (nur gewählte, wenn chosen)."""
    root = Path(root)
    out = []
    core = root.joinpath(*CORE_ART)
    if core.is_dir():
        out.append((CORE_ID, core))
    pdir = root / "src" / "packs"
    if pdir.is_dir():
        for p in sorted(pdir.iterdir(), key=lambda p: p.name):
            m = PACK_DIR.match(p.name)
            if not m or not p.is_dir() or p.name.startswith("_"):
                continue
            if chosen is not None and m.group(1) not in chosen:
                continue
            if (p / "art").is_dir():
                out.append((m.group(1), p / "art"))
    return out


def sources(art_dir):
    """Quellen eines art/-Ordners: [(basis, art, [dateien])], art = 'aseprite' oder 'json'."""
    art_dir = Path(art_dir)
    files = {p.name: p for p in art_dir.iterdir() if p.is_file() and not p.name.startswith("_")}
    out = {}
    for name, p in files.items():
        low = name.lower()
        if low.endswith((".aseprite", ".ase")):
            base = name.rsplit(".", 1)[0]
            out[base] = ("aseprite", [p])
    for name, p in files.items():
        if name.lower().endswith(".json"):
            base = name[:-5]
            if base in out:
                continue
            out[base] = ("json", [p] + ([files[base + ".png"]] if base + ".png" in files else []))
    return [(b, kind, fl) for b, (kind, fl) in sorted(out.items())]


def load_sheets(pack, art_dir):
    sheets = []
    for base, kind, fl in sources(art_dir):
        sheets.append(load_aseprite_sheet(pack, fl[0]) if kind == "aseprite" else load_json_sheet(pack, fl[0]))
    return sheets


# ---------------------------------------------------------------------------
# Prüfen (gleiche Regeln wie tools/pixel/pruefe.mjs)
_PALETTE = None


def palette(root=ROOT):
    """Alle Farben aus tools/pixel/lib.mjs (PAL, RAMPS) als '#rrggbb'; leer, wenn die Datei fehlt."""
    global _PALETTE
    if _PALETTE is None:
        lib = Path(root) / "tools" / "pixel" / "lib.mjs"
        if not lib.is_file():
            lib = ROOT / "tools" / "pixel" / "lib.mjs"
        text = lib.read_text(encoding="utf-8") if lib.is_file() else ""
        _PALETTE = {m.lower() for m in re.findall(r"#[0-9a-fA-F]{6}(?![0-9a-fA-F])", text)}
    return _PALETTE


def frame_meta(sheet):
    """Slices auflösen -> {frameIndex: {pivot, grip, nine}} (Regeln oben im Dateikopf)."""
    names = [f.name for f in sheet.frames]
    index = {n: i for i, n in enumerate(names)}
    tagged = {t["name"]: range(t["from"], t["to"] + 1) for t in sheet.tags}
    meta = {i: {} for i in range(len(names))}
    specific = set()
    for s in sheet.slices:
        name = s["name"]
        keys = sorted(s["keys"], key=lambda k: k["frame"])
        if not keys:
            continue
        if name in index:
            targets, spec = [index[name]], True
        elif name in tagged:
            targets, spec = list(tagged[name]), True
        else:
            targets, spec = range(len(names)), False
        for i in targets:
            key = None
            for k in keys:
                if k["frame"] <= i:
                    key = k
            if key is None and spec:
                key = keys[0]
            if key is None or key["w"] <= 0 or key["h"] <= 0:
                continue
            m = meta[i]
            if "center" in key:
                c = key["center"]
                m["nine"] = (key["x"] + c["x"], key["y"] + c["y"], c["w"], c["h"])
            if "pivot" in key:
                pv = (key["x"] + key["pivot"]["x"], key["y"] + key["pivot"]["y"])
                if name == "griff":
                    m["grip"] = pv
                elif name == "hit":
                    pass
                elif spec or i not in specific:
                    m["pivot"] = pv
                    if spec:
                        specific.add(i)
                    if names[i].startswith("item.") and (spec or "grip" not in m):
                        m.setdefault("grip", pv)
    return meta


def check_sheet(sheet, root=ROOT):
    """Regeln aus §2/§4.1 Punkt 3 auf ein geladenes Blatt -> (fehler, warnungen)."""
    err, warn = list(sheet.errors), list(sheet.warnings)
    where = sheet.where()
    names = [f.name for f in sheet.frames]
    if not names and not err:
        err.append(f"{where}: keine Frames")
    seen = set()
    pal = palette(root)
    for f in sheet.frames:
        if f.name in seen:
            err.append(f"{where}: Frame „{f.name}“ doppelt")
        seen.add(f.name)
        if not NAME_RE.match(f.name):
            err.append(f"{where}: Frame-Name „{f.name}“ ungültig (Teile aus a-z A-Z 0-9 _ - : + mit Punkten, §2.3)")
        alpha = bytes(f.rgba[3::4])
        half = len(alpha) - alpha.count(0) - alpha.count(255)
        if half:
            err.append(f"{where}: Frame „{f.name}“ hat {half} halbdurchsichtige Pixel (nur Alpha 0 oder 255, §2.5)")
        cols = colours(f.rgba)
        keys = cols & KEY_MARKERS
        if keys and not f.name.startswith(RECOLOR):
            err.append(f"{where}: Frame „{f.name}“ enthält Schlüsselfarben {', '.join(sorted(keys))} "
                       f"(nur in fig./tier./pose./ort.-Frames, §2.5)")
        foreign = sorted(cols - pal - KEY_MARKERS) if pal else []
        if foreign:
            warn.append(f"{where}: Frame „{f.name}“: {len(foreign)} Farben nicht aus der Palette (z. B. {', '.join(foreign[:3])})")
        parts = f.name.split(".")
        if parts[0] == "icon" and len(parts) >= 2:
            want = (28, 28) if parts[-1] == "gross" else (14, 14)
            if (f.w, f.h) != want:
                warn.append(f"{where}: Symbol „{f.name}“ ist {f.w}×{f.h}, erwartet {want[0]}×{want[1]}")
        if parts[0] == "p" and (f.w > 8 or f.h > 8):
            warn.append(f"{where}: Partikel „{f.name}“ ist {f.w}×{f.h} (Plan: höchstens 8×8)")
        if parts[0] == "ort" and len(parts) == 2 or parts[0] == "ort" and len(parts) == 3 and parts[2] == "nacht":
            if f.h != BUDGET["ort_h"] or f.w % 2 or f.w > BUDGET["ort_w"]:
                err.append(f"{where}: Ortsbild „{f.name}“ ist {f.w}×{f.h}, erwartet 2·L.width × {BUDGET['ort_h']} (≤ {BUDGET['ort_w']} breit)")
    # Tags: im Bereich, nicht überlappend, Namen <tag>.<i>, gleich groß
    owner = {}
    tagnames = set()
    for t in sheet.tags:
        n = t["name"]
        if n in tagnames:
            err.append(f"{where}: frameTag „{n}“ doppelt")
        tagnames.add(n)
        if not (0 <= t["from"] <= t["to"] < len(names)):
            err.append(f"{where}: frameTag „{n}“ ({t['from']}–{t['to']}) zeigt auf fehlende Frames")
            continue
        if t.get("direction", "forward") not in ("forward", "reverse", "pingpong", "pingpong_reverse"):
            err.append(f"{where}: frameTag „{n}“: Richtung „{t.get('direction')}“ unbekannt")
        sizes = set()
        for i in range(t["from"], t["to"] + 1):
            if i in owner:
                err.append(f"{where}: frameTags „{owner[i]}“ und „{n}“ überlappen (Frame {names[i]})")
            owner[i] = n
            want = f"{n}.{i - t['from']}"
            if names[i] != want:
                err.append(f"{where}: Frame {i} im frameTag „{n}“ heißt „{names[i]}“, erwartet „{want}“ (lückenlos ab 0)")
            sizes.add((sheet.frames[i].w, sheet.frames[i].h))
        if len(sizes) > 1:
            err.append(f"{where}: Frames von „{n}“ sind nicht gleich groß")
    for i, nm in enumerate(names):
        m = re.match(r"^(.*)\.(\d+)$", nm)
        if m and i not in owner and m.group(1) + ".0" in names and m.group(1) + ".1" in names:
            warn.append(f"{where}: „{nm}“ sieht nach Animation aus, steht aber in keinem frameTag „{m.group(1)}“")
    # Slices
    for s in sheet.slices:
        for k in s["keys"]:
            if not (0 <= k["frame"] < max(1, len(names))):
                err.append(f"{where}: Slice „{s['name']}“: Key auf fehlenden Frame {k['frame']}")
                continue
            if k["w"] < 0 or k["h"] < 0:
                err.append(f"{where}: Slice „{s['name']}“: negative Größe")
            c = k.get("center")
            if c and (c["x"] < 0 or c["y"] < 0 or c["w"] <= 0 or c["h"] <= 0 or c["x"] + c["w"] > k["w"] or c["y"] + c["h"] > k["h"]):
                err.append(f"{where}: Slice „{s['name']}“: 9-Slice-Mitte liegt nicht in den Grenzen")
    meta = frame_meta(sheet)
    for i, f in enumerate(sheet.frames):
        if f.name.startswith("item.") and "grip" not in meta[i]:
            warn.append(f"{where}: Hand-Ding „{f.name}“ ohne Griff (Slice „griff“ oder Pivot)")
    return err, warn


def colours(rgba):
    """Deckende Farben eines Frames als '#rrggbb'."""
    n = len(rgba) // 4
    if not n:
        return set()
    import struct
    words = set(struct.unpack("<%dI" % n, bytes(rgba)))
    return {"#%02x%02x%02x" % (v & 255, (v >> 8) & 255, (v >> 16) & 255) for v in words if v >> 24}


# ---------------------------------------------------------------------------
# Trimmen und Packen
def trim(f):
    """-> (ox, oy, w, h, rgba) des deckenden Inhalts; leerer Frame -> 1×1 durchsichtig."""
    w, h = f.w, f.h
    alpha = bytes(f.rgba[3::4])
    top = bottom = None
    left, right = w, 0
    for y in range(h):
        row = alpha[y * w:(y + 1) * w]
        s = row.lstrip(b"\x00")
        if not s:
            continue
        if top is None:
            top = y
        bottom = y
        left = min(left, w - len(s))
        right = max(right, len(row.rstrip(b"\x00")))
    if top is None:
        return 0, 0, 1, 1, bytearray(4)
    tw, th = right - left, bottom - top + 1
    if (tw, th) == (w, h):
        return 0, 0, w, h, f.rgba
    return left, top, tw, th, crop(f.rgba, w, left, top, tw, th)


def shelf(items, width, gap=GAP):
    """Regal-Packer. items = [(key, w, h)] -> (breite, höhe, {key: (x, y)})."""
    order = sorted(items, key=lambda it: (-it[2], -it[1], it[0]))
    x = y = shelf_h = used_w = 0
    pos = {}
    for key, w, h in order:
        if x > 0 and x + w > width:
            y += shelf_h + gap
            x = shelf_h = 0
        pos[key] = (x, y)
        x += w + gap
        used_w = max(used_w, x - gap)
        shelf_h = max(shelf_h, h)
    return used_w, y + shelf_h, pos


def skyline(items, width, gap=GAP):
    """Skyline-Packer (unten-links): dichter als das Regal, weil niedrige Frames in die Lücken neben hohen rutschen.
    items = [(key, w, h)] -> (breite, höhe, {key: (x, y)}). Deterministisch (Reihenfolge nach Höhe, Breite, Name)."""
    order = sorted(items, key=lambda it: (-it[2], -it[1], it[0]))
    sky = [[0, 0, width]]            # Segmente [x, y, w]: Oberkante je x-Bereich
    pos = {}
    used_w = used_h = 0
    for key, w, h in order:
        ww, hh = w + gap, h + gap
        best = None                  # (y, x, i)
        for i in range(len(sky)):
            x = sky[i][0]
            if x + w > width:
                break
            # höchste Oberkante unter [x, x + ww)
            y, rest, j = 0, ww, i
            while rest > 0 and j < len(sky):
                y = max(y, sky[j][1])
                rest -= sky[j][2] if j > i else sky[j][0] + sky[j][2] - x
                j += 1
            if rest > 0 and x + w > width:
                continue
            if best is None or (y, x) < (best[0], best[1]):
                best = (y, x, i)
        if best is None:             # breiter als die Seite: ganz unten neu anfangen
            y = max(sg[1] for sg in sky)
            best = (y, 0, 0)
            sky = [[0, y, max(width, ww)]]
        y, x, _ = best
        pos[key] = (x, y)
        used_w = max(used_w, x + w)
        used_h = max(used_h, y + h)
        # Skyline aktualisieren: [x, x + ww) liegt jetzt auf y + hh
        new = []
        for sx, sy, sw in sky:
            ex = sx + sw
            if ex <= x or sx >= x + ww:
                new.append([sx, sy, sw])
                continue
            if sx < x:
                new.append([sx, sy, x - sx])
            if ex > x + ww:
                new.append([x + ww, sy, ex - (x + ww)])
        new.append([x, y + hh, ww])
        new.sort()
        merged = []
        for sg in new:
            if merged and merged[-1][1] == sg[1] and merged[-1][0] + merged[-1][2] == sg[0]:
                merged[-1][2] += sg[2]
            else:
                merged.append(sg)
        sky = merged
    return used_w, used_h, pos


def tag_order(sheet, t):
    names = [sheet.frames[i].name for i in range(t["from"], t["to"] + 1)]
    d = t.get("direction", "forward")
    if d == "reverse":
        return names[::-1]
    if d == "pingpong":
        return names + names[-2:0:-1]
    if d == "pingpong_reverse":
        rev = names[::-1]
        return rev + rev[-2:0:-1]
    return names


def build_pack(pid, sheets):
    """Geprüfte Blätter eines Packs -> Pack-Ergebnis (Seiten als PNG-Bytes, Index)."""
    entries = []            # (gruppe, name, frame, meta)
    tags, nine, grip = {}, {}, {}
    for sh in sheets:
        meta = frame_meta(sh)
        for i, f in enumerate(sh.frames):
            parts = f.name.split(".")
            group = "ort." + parts[1] if parts[0] == "ort" and len(parts) > 1 else ""
            # ganzseitige Variante (ort.<id>.<variante>, z. B. Jahreszeit oder Nacht, volle Höhe): eigene Seite,
            # die erst beim Zeichnen dekodiert wird; so bleibt jede Ortsseite ≤ 2·ort_h und im Speicher nur, was zu sehen ist
            if group and len(parts) == 3 and f.h >= BUDGET["ort_h"]:
                group = "ort." + parts[1] + "." + parts[2]
            entries.append((group, f.name, f, meta[i]))
        for t in sh.tags:
            tags[t["name"]] = tag_order(sh, t)
    groups = sorted({e[0] for e in entries}, key=lambda g: (g != "", g))
    pages, index = [], {}
    for g in groups:
        uniq = {}
        placed = []
        for grp, name, f, m in entries:
            if grp != g:
                continue
            if "nine" in m:
                ox, oy, tw, th, data = 0, 0, f.w, f.h, f.rgba
            else:
                ox, oy, tw, th, data = trim(f)
            key = hashlib.sha1(b"%d,%d:" % (tw, th) + bytes(data)).hexdigest()
            uniq.setdefault(key, (tw, th, data))
            placed.append((name, f, m, ox, oy, key))
        widest = max(v[0] for v in uniq.values())
        # Auf kleinen Blättern blieb rechts neben hohen Einzelbildern viel Luft.
        # Auch für die nachgeladenen Ortsseiten zählt die dekodierte Fläche.
        max_w = BUDGET["ort_w"] if g else PAGE_MAX
        max_h = 2 * BUDGET["ort_h"] + GAP if g else PAGE_MAX
        widths = {widest, 256, 384, 512, 768, PAGE_W, 1280, max_w}
        items = [(k, v[0], v[1]) for k, v in uniq.items()]
        candidates = [skyline(items, w) for w in sorted(widths) if widest <= w <= max_w]
        pw, ph, pos = min(candidates or [skyline(items, widest)],
                          key=lambda p: (p[1] > max_h, p[0] * p[1], p[1]))
        if pw > PAGE_MAX or ph > PAGE_MAX:
            what = f"Ort {g[4:]}" if g else "Atlas"
            raise ArtError(f"{pid}: Pack zu groß ({what} bräuchte {pw}×{ph} px, höchstens {PAGE_MAX}×{PAGE_MAX}; "
                           f"Seite 2 gibt es nicht). Frames verkleinern oder auf Teile/Kacheln umstellen.")
        rgba = bytearray(4 * pw * ph)
        for k, (tw, th, data) in uniq.items():
            x, y = pos[k]
            blit(rgba, pw, data, tw, th, x, y)
        pi = len(pages)
        pages.append({"w": pw, "h": ph, "png": png.encode(pw, ph, rgba), "lazy": 1 if g else 0, "ort": g[4:] or None})
        for name, f, m, ox, oy, k in placed:
            tw, th = uniq[k][0], uniq[k][1]
            x, y = pos[k]
            px, py = m.get("pivot", (0, f.h))
            index[name] = [pi, x, y, tw, th, ox, oy, f.w, f.h, px, py, f.duration]
            if "nine" in m:
                nine[name] = list(m["nine"])
            if "grip" in m:
                grip[name] = list(m["grip"])
    return {"id": pid, "pages": pages, "f": index, "tags": tags, "nine": nine, "grip": grip}


# ---------------------------------------------------------------------------
# Zwischenspeicher dist/.art-cache/<sha1>.json + <sha1>-<n>.png
def _tool_hash():
    h = hashlib.sha1(ART_VERSION.encode())
    for name in ("art.py", "png.py", "aseprite.py"):
        h.update((Path(__file__).resolve().parent / name).read_bytes())
    return h.hexdigest()


def cache_key(pid, art_dir):
    h = hashlib.sha1((_tool_hash() + pid).encode())
    for base, kind, fl in sources(art_dir):
        for p in fl:
            h.update(p.name.encode() + b"\0" + p.read_bytes() + b"\0")
    return h.hexdigest()


def cache_load(cdir, key):
    j = cdir / f"{key}.json"
    if not j.is_file():
        return None
    try:
        res = json.loads(j.read_text(encoding="utf-8"))
        for i, pg in enumerate(res["pages"]):
            pg["png"] = (cdir / f"{key}-{i}.png").read_bytes()
        return res
    except (OSError, ValueError, KeyError):
        return None


def cache_store(cdir, key, res):
    cdir.mkdir(parents=True, exist_ok=True)
    for i, pg in enumerate(res["pages"]):
        (cdir / f"{key}-{i}.png").write_bytes(pg["png"])
    light = dict(res, pages=[{k: v for k, v in pg.items() if k != "png"} for pg in res["pages"]])
    (cdir / f"{key}.json").write_text(json.dumps(light, ensure_ascii=False), encoding="utf-8")


def collect(root=ROOT, chosen=None, cache=True, log=None):
    """Alle Grafik der gewählten Packs (und der Kern-Grafik) -> [Pack-Ergebnis] in Ladereihenfolge.
    Wirft ArtError mit allen Fehlern. Warnungen landen in res['warnings'] und gehen an log (falls gegeben)."""
    root = Path(root)
    cdir = root / "dist" / ".art-cache"
    out, errors = [], []
    for pid, adir in art_dirs(root, chosen):
        if not sources(adir):
            continue
        key = cache_key(pid, adir)
        res = cache_load(cdir, key) if cache else None
        if res is None:
            sheets = load_sheets(pid, adir)
            errs, warns = [], []
            for sh in sheets:
                e, w = check_sheet(sh, root)
                errs += e
                warns += w
            if errs:
                errors += errs
                continue
            try:
                res = build_pack(pid, sheets)
            except ArtError as e:
                errors += e.messages
                continue
            res["warnings"] = warns
            if cache:
                cache_store(cdir, key, res)
        res["dir"] = str(adir.relative_to(root).as_posix()) if adir.is_relative_to(root) else str(adir)
        out.append(res)
    # global eindeutige Frame-Namen (Ausnahme: icon.* aus dem Abstimmungs-Pack)
    owner = {}
    for res in out:
        for name in res["f"]:
            if name in owner:
                if res["id"] == ICON_OVERRIDE and name.startswith("icon."):
                    continue
                errors.append(f"Frame „{name}“ gibt es doppelt: {owner[name]} und {res['id']} (Namen sind global eindeutig, §2.3)")
            else:
                owner[name] = res["id"]
    if errors:
        raise ArtError(errors)
    if log:
        for res in out:
            for w in res.get("warnings", []):
                log(f"Warnung Grafik {w}")
    return out


# ---------------------------------------------------------------------------
# Ausgabe
def page_name(pid, i):
    return f"art/{pid}-{i}.png"


def js_index(packs, mode="data"):
    """Index als JS (§4.1 Punkt 6). mode 'data': Seiten als data:-URIs; 'web': Dateien art/<pack>-<n>.png."""
    import base64
    lines = ["(function (A) {", "if (!A || !A.add) return;"]
    for res in packs:
        if mode == "web":
            pages = [page_name(res["id"], i) for i in range(len(res["pages"]))]
        else:
            pages = ["data:image/png;base64," + base64.b64encode(pg["png"]).decode("ascii") for pg in res["pages"]]
        data = {"pages": pages, "lazy": [pg["lazy"] for pg in res["pages"]], "f": res["f"], "tags": res["tags"],
                "nine": res["nine"], "grip": res["grip"]}
        lines.append(f"A.add({json.dumps(res['id'])}, {json.dumps(data, ensure_ascii=False, separators=(',', ':'))});")
    lines.append("})(typeof PS !== 'undefined' ? PS.ArtData : null);")
    return "\n".join(lines) + "\n"


def web_files(packs):
    """[(relativer Pfad in dist/web, Bytes)] der Seiten für die Webfassung."""
    return [(page_name(res["id"], i), pg["png"]) for res in packs for i, pg in enumerate(res["pages"])]


# ---------------------------------------------------------------------------
# Budgets (§4.3)
def budget(packs):
    """-> (zeilen, probleme, infos). zeilen = [(name, bytes, grenze)] für die Größentabelle von build.py,
    probleme = Grenzverletzungen ohne Bytes (Seitengröße, Speicher), infos = Speicherzeilen."""
    rows, problems = [], []
    total = phase1 = 0
    biggest_ort = 0
    for res in packs:
        pid = res["id"]
        size = sum(len(pg["png"]) for pg in res["pages"])
        orts = [pg for pg in res["pages"] if pg["ort"]]
        if pid == CORE_ID:
            limit, label = BUDGET["kern"], "Grafik Kern (src/core-art)"
        elif pid == "grundhaus":
            limit, label = BUDGET["grundhaus"], "Grafik grundhaus"
        elif orts:
            limit, label = BUDGET["ort_pack"], f"Grafik {pid} (Ort)"
        else:
            limit, label = BUDGET["pack"], f"Grafik {pid}"
        rows.append((label, size, limit))
        for pg in res["pages"]:
            dec = pg["w"] * pg["h"] * 4
            total += dec
            if pg["ort"]:
                biggest_ort = max(biggest_ort, dec)
                if len(pg["png"]) > BUDGET["ort_bild"]:
                    rows.append((f"Grafik {pid} Ortsbild {pg['ort']}", len(pg["png"]), BUDGET["ort_bild"]))
                if pg["w"] > BUDGET["ort_w"] or pg["h"] > 2 * BUDGET["ort_h"] + GAP:
                    problems.append(f"{pid}: Ortsseite {pg['ort']} ist {pg['w']}×{pg['h']} (Ortsbild ≤ {BUDGET['ort_w']}×{BUDGET['ort_h']})")
            else:
                phase1 += dec
                if pg["w"] > BUDGET["seite"] or pg["h"] > BUDGET["seite"]:
                    problems.append(f"{pid}: Atlas-Seite {pg['w']}×{pg['h']} (höchstens {BUDGET['seite']}×{BUDGET['seite']})")
    phase1 += biggest_ort
    infos = [("Bildspeicher dekodiert (alle Seiten)", total, BUDGET["speicher"]),
             ("Bildspeicher Phase 1 (Atlanten + größtes Ortsbild)", phase1, BUDGET["phase1"])]
    for name, n, limit in infos:
        if n > limit:
            problems.append(f"{name}: {n / MB:.1f} MB > {limit / MB:.0f} MB")
    return rows, problems, infos


# ---------------------------------------------------------------------------
# .aseprite -> PNG + JSON (art-sync)
def sheet_json_text(json_obj):
    """Wie tools/pixel/sheet.mjs: ein Frame, Tag und Slice je Zeile."""
    one = lambda k, v: f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}"
    lst = lambda a: "[\n" + ",\n".join("   " + json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in a) + "\n  ]" if a else "[]"
    m = json_obj["meta"]
    meta = [one(k, m[k]) for k in ("app", "version", "image", "format", "size", "scale", "quelle")]
    meta += [f'  "frameTags": {lst(m["frameTags"])}', f'  "slices": {lst(m["slices"])}']
    frames = [one(k, v) for k, v in json_obj["frames"].items()]
    return "{\n \"frames\": {\n" + ",\n".join(frames) + "\n },\n \"meta\": {\n" + ",\n".join(meta) + "\n }\n}\n"


def sync_file(apath):
    """Eine .aseprite -> <name>.png + <name>.json daneben. -> (png, json)."""
    apath = Path(apath)
    sh = load_aseprite_sheet("sync", apath)
    if sh.errors:
        raise ArtError(sh.errors)
    w, h, pos = shelf([(f.name, f.w, f.h) for f in sh.frames], max(PAGE_W, max(f.w for f in sh.frames)))
    rgba = bytearray(4 * w * h)
    frames = {}
    for f in sh.frames:
        x, y = pos[f.name]
        blit(rgba, w, f.rgba, f.w, f.h, x, y)
        frames[f.name] = {"frame": {"x": x, "y": y, "w": f.w, "h": f.h}, "rotated": False, "trimmed": False,
                          "spriteSourceSize": {"x": 0, "y": 0, "w": f.w, "h": f.h}, "sourceSize": {"w": f.w, "h": f.h},
                          "duration": f.duration}
    slices = []
    for s in sh.slices:
        keys = []
        for k in s["keys"]:
            kk = {"frame": k["frame"], "bounds": {"x": k["x"], "y": k["y"], "w": k["w"], "h": k["h"]}}
            if "center" in k:
                kk["center"] = k["center"]
            if "pivot" in k:
                kk["pivot"] = k["pivot"]
            keys.append(kk)
        slices.append({"name": s["name"], "color": "#0000ffff", "keys": keys})
    base = apath.name.rsplit(".", 1)[0]
    obj = {"frames": frames, "meta": {"app": "puppenstube tools/art.py --sync", "version": ART_VERSION,
                                      "image": base + ".png", "format": "RGBA8888", "size": {"w": w, "h": h},
                                      "scale": "1", "quelle": sh.quelle, "frameTags": sh.tags, "slices": slices}}
    pp, jp = apath.with_name(base + ".png"), apath.with_name(base + ".json")
    png.write(pp, w, h, rgba)
    jp.write_text(sheet_json_text(obj), encoding="utf-8", newline="\n")
    return pp, jp


def resolve_folders(root, folders):
    """Ordner-Argumente -> [(packId, art-Ordner)]; ohne Argumente alle."""
    root = Path(root)
    if not folders:
        return art_dirs(root)
    out = []
    for f in folders:
        p = Path(f)
        if not p.is_absolute():
            p = (Path.cwd() / p)
        if p.suffix == ".js":
            p = p.with_suffix("")
        if p.name != "art" and (p / "art").is_dir():
            p = p / "art"
        if not p.is_dir():
            raise ArtError(f"{f}: kein art/-Ordner")
        owner = p.parent.name
        m = PACK_DIR.match(owner)
        out.append((m.group(1) if m else (CORE_ID if owner == "core-art" else owner), p))
    return out


def pruefen(root, folders):
    """-> (fehler, warnungen) für die Ordner (Blätter + Abgleich .aseprite ↔ PNG+JSON)."""
    errs, warns = [], []
    for pid, adir in resolve_folders(root, folders):
        for sh in load_sheets(pid, adir):
            e, w = check_sheet(sh, root)
            errs += e
            warns += w
        for a in sorted(adir.iterdir()):
            if a.name.startswith("_") or not a.name.lower().endswith((".aseprite", ".ase")):
                continue
            j = a.with_name(a.name.rsplit(".", 1)[0] + ".json")
            if not j.is_file():
                errs.append(f"{pid}: {a.name} hat kein PNG+JSON daneben (art-sync.cmd ausführen)")
                continue
            try:
                q = json.loads(j.read_text(encoding="utf-8")).get("meta", {}).get("quelle")
            except ValueError:
                q = None
            if q != sha1_file(a):
                errs.append(f"{pid}: {a.name} ist neuer als {j.name} (art-sync.cmd ausführen)")
    return errs, warns


# ---------------------------------------------------------------------------
def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description="Grafik-Bau für HD-Sprites (plan/04 §4)")
    ap.add_argument("ordner", nargs="*", help="Pack-Ordner für --pruefen/--sync (Standard: alle)")
    ap.add_argument("--budget", action="store_true", help="Bild-Budgets prüfen (Exit-Code 1 bei Überschreitung)")
    ap.add_argument("--pruefen", action="store_true", help="Blätter prüfen und .aseprite-Abgleich")
    ap.add_argument("--sync", action="store_true", help=".aseprite -> PNG + JSON neu schreiben")
    ap.add_argument("--only", help="nur diese Packs (Kern-Grafik, Kernpacks und requires kommen dazu)")
    ap.add_argument("--exclude", help="diese Packs weglassen")
    ap.add_argument("--ohne-cache", action="store_true", help="Zwischenspeicher nicht benutzen")
    ap.add_argument("--js", help="Index (data:-URIs) in diese Datei schreiben (Tests, Fehlersuche)")
    ap.add_argument("--root", help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    root = Path(a.root).resolve() if a.root else ROOT
    try:
        if a.sync:
            n = 0
            for pid, adir in resolve_folders(root, a.ordner):
                for f in sorted(adir.iterdir()):
                    if f.name.lower().endswith((".aseprite", ".ase")) and not f.name.startswith("_"):
                        pp, jp = sync_file(f)
                        print(f"{pid}: {f.name} -> {pp.name}, {jp.name}")
                        n += 1
            print(f"{n} Aseprite-Dateien abgeglichen")
            return 0
        if a.pruefen:
            errs, warns = pruefen(root, a.ordner)
            for w in warns:
                print("Warnung " + w)
            for e in errs:
                print("FEHLER " + e, file=sys.stderr)
            print(f"Grafik geprüft: {len(errs)} Fehler, {len(warns)} Warnungen")
            return 1 if errs else 0
        import build
        ids = lambda t: [p.strip() for p in t.split(",") if p.strip()] if t is not None else None
        _, chosen, _ = build.manifest(root, ids(a.only), ids(a.exclude))
        # Projekte ohne Pack-Skripte (Prüfdateien): alle art/-Ordner
        chosen = set(chosen) if chosen or a.only is not None else None
        packs = collect(root, chosen, cache=not a.ohne_cache, log=print)
    except ArtError as e:
        for m in e.messages:
            print("FEHLER " + m, file=sys.stderr)
        return 1
    except Exception as e:  # build.BuildError (unbekanntes Pack) u. a.
        print(f"Fehler: {e}", file=sys.stderr)
        return 2
    if a.js:
        Path(a.js).write_text(js_index(packs, "data"), encoding="utf-8", newline="\n")
    if a.budget:
        rows, problems, infos = budget(packs)
        over = print_budget(rows, problems, infos)
        return 1 if over else 0
    for res in packs:
        size = sum(len(pg["png"]) for pg in res["pages"])
        dims = ", ".join(f"{pg['w']}×{pg['h']}" + (" lazy" if pg["lazy"] else "") for pg in res["pages"])
        print(f"{res['id']:<16} {len(res['f']):5d} Frames  {size / KB:8.1f} KB  Seiten: {dims}")
    return 0


def print_budget(rows, problems, infos):
    """Tabelle ausgeben -> Anzahl Überschreitungen."""
    over = 0
    if rows:
        width = max(len(r[0]) for r in rows)
        print(f"\n{'Grafik'.ljust(width)}   {'Größe':>9}   {'Grenze':>9}")
        for name, n, limit in rows:
            bad = n > limit
            over += bad
            print(f"{name.ljust(width)}   {n / KB:7.1f} KB   {limit / KB:7.0f} KB   {'ZU GROSS' if bad else 'ok'}")
    for name, n, limit in infos:
        print(f"{name}: {n / MB:.1f} MB (Grenze {limit / MB:.0f} MB)")
    for p in problems:
        print("ZU GROSS " + p)
    return over + len(problems)


if __name__ == "__main__":
    sys.exit(main())
