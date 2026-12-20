"""Erzeugt die Grafik-Prüfdateien für tools/test_art.py und test/core/art-bau.test.js (plan/04 §10 H1-A).

  python test/fixtures/art/erzeugen.py

projekt/  Mini-Projekt mit Kern-Grafik und drei Packs:
  src/core-art/art/ui.*          ui.panel (9-Slice, durchsichtiger Rand), icon.herz 14×14
  src/packs/10-kochen/art/kochen.*   kochen:topf (Rand zum Trimmen), kochen:topf.aus (gleich -> Alias),
                                 kochen:topf.an.0–2 (frameTag), kochen:dunst (Anker-Pivot), item.kochen:loeffel
                                 (Griff), kochen:leer (ganz durchsichtig)
  src/packs/20-wald/art/ort-wald.*   ort.wald 80×528 (L.width 40), ort.wald.baum (Teil mit Anker)
  src/packs/30-puppen/art/puppe.aseprite (+ puppe.png/json aus --sync)
      8 Ebenen: hinten, gruppe > koerper, gruppe-aus (unsichtbar) > kind-sichtbar, _skizze, versteckt, vorn;
      3 Frames: Tag ui.knopf (1 Frame, 9-Slice), Tag puppe.lauf (2 Frames, pingpong, Slice anchor ab Frame 1),
      verknüpfte Cels (hinten, vorn), z-Index in Frame 2, halbdurchsichtige Pixel (Alpha 100 -> weg, 200 -> deckend)
kaputt/art/kaputt.*  Blatt mit Fehlern (Alpha 128, Name, Frame außerhalb, überlappende Tags, Schlüsselfarbe)
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent.parent / "tools"))
import aseprite  # noqa: E402
import art  # noqa: E402
import png  # noqa: E402

# Farben aus tools/pixel/lib.mjs (RAMPS)
RED = ["#8a2c45", "#bf414c", "#e5534b", "#f57f66", "#ffb38e"]
STEEL = ["#454760", "#6f6f7c", "#a3a3ad", "#d6d6de", "#fffaf2"]
CREAM = ["#9a8478", "#e2d2c0", "#f6ead8", "#fffaf2", "#ffffff"]
GRASS = ["#2f6a45", "#5aa845", "#7cc95a", "#9fdc7a", "#d2f29a"]
WOOD = ["#5e3a3c", "#a8703f", "#c98b55", "#dfa772", "#f2c88e"]
PINK = ["#9e4373", "#cf6c9c", "#f49ac1", "#ffbfd8", "#ffe2ee"]


def rgb(hexc, a=255):
    return bytes((int(hexc[1:3], 16), int(hexc[3:5], 16), int(hexc[5:7], 16), a))


class Img:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = bytearray(4 * w * h)

    def rect(self, x, y, w, h, c, a=255):
        for j in range(y, y + h):
            for i in range(x, x + w):
                if 0 <= i < self.w and 0 <= j < self.h:
                    self.px[(j * self.w + i) * 4:(j * self.w + i) * 4 + 4] = rgb(c, a)
        return self


def sheet(dirpath, name, frames, tags=(), slices=()):
    """Blatt wie tools/pixel/sheet.mjs: Regalpackung, ein Frame je Zeile im JSON."""
    dirpath.mkdir(parents=True, exist_ok=True)
    w, h, pos = art.shelf([(n, im.w, im.h) for n, im, _ in frames], max(64, max(im.w for _, im, _ in frames)))
    atlas = bytearray(4 * w * h)
    fr = {}
    for n, im, dur in frames:
        x, y = pos[n]
        art.blit(atlas, w, im.px, im.w, im.h, x, y)
        fr[n] = {"frame": {"x": x, "y": y, "w": im.w, "h": im.h}, "rotated": False, "trimmed": False,
                 "spriteSourceSize": {"x": 0, "y": 0, "w": im.w, "h": im.h}, "sourceSize": {"w": im.w, "h": im.h},
                 "duration": dur}
    png.write(dirpath / f"{name}.png", w, h, atlas, indexed=False)
    obj = {"frames": fr, "meta": {"app": "puppenstube test/fixtures/art/erzeugen.py", "version": "1", "image": f"{name}.png",
                                  "format": "RGBA8888", "size": {"w": w, "h": h}, "scale": "1", "quelle": None,
                                  "frameTags": list(tags), "slices": list(slices)}}
    text = art.sheet_json_text(obj).replace('  "quelle": null,\n', "")
    (dirpath / f"{name}.json").write_text(text, encoding="utf-8", newline="\n")


def key(frame, w, h, pivot=None, center=None, x=0, y=0):
    k = {"frame": frame, "bounds": {"x": x, "y": y, "w": w, "h": h}}
    if center:
        k["center"] = center
    if pivot:
        k["pivot"] = pivot
    return k


def topf(dampf=None):
    im = Img(20, 16).rect(2, 6, 16, 10, RED[0]).rect(3, 7, 14, 8, RED[2]).rect(4, 8, 4, 1, RED[4])
    im.rect(0, 9, 2, 2, STEEL[1]).rect(18, 9, 2, 2, STEEL[1])
    if dampf is not None:
        im.rect(dampf, 1, 2, 2, CREAM[3])
    return im


def projekt():
    root = HERE / "projekt"
    ui = Img(12, 12).rect(1, 1, 10, 10, CREAM[0]).rect(2, 2, 8, 8, CREAM[2])
    herz = Img(14, 14).rect(2, 3, 4, 4, PINK[2]).rect(8, 3, 4, 4, PINK[2]).rect(3, 6, 8, 4, PINK[2]).rect(5, 10, 4, 2, PINK[1])
    sheet(root / "src" / "core-art" / "art", "ui", [("ui.panel", ui, 100), ("icon.herz", herz, 100)],
          slices=[{"name": "ui.panel", "color": "#0000ffff", "keys": [key(0, 12, 12, center={"x": 4, "y": 4, "w": 4, "h": 4})]}])
    dunst = Img(24, 20).rect(2, 0, 20, 14, STEEL[0]).rect(3, 1, 18, 12, STEEL[2]).rect(10, 14, 4, 6, STEEL[1])
    loeffel = Img(8, 12).rect(3, 0, 2, 8, WOOD[2]).rect(2, 8, 4, 4, WOOD[1])
    sheet(root / "src" / "packs" / "10-kochen" / "art", "kochen", [
        ("kochen:topf", topf(), 100), ("kochen:topf.aus", topf(), 100),
        ("kochen:topf.an.0", topf(4), 120), ("kochen:topf.an.1", topf(8), 120), ("kochen:topf.an.2", topf(12), 120),
        ("kochen:dunst", dunst, 100), ("item.kochen:loeffel", loeffel, 100), ("kochen:leer", Img(10, 10), 100),
    ], tags=[{"name": "kochen:topf.an", "from": 2, "to": 4, "direction": "forward"}],
        slices=[{"name": "kochen:dunst", "color": "#0000ffff", "keys": [key(5, 24, 20, pivot={"x": 2, "y": 18})]},
                {"name": "item.kochen:loeffel", "color": "#0000ffff", "keys": [key(6, 8, 12, pivot={"x": 4, "y": 10})]}])
    wald = Img(80, 528).rect(0, 440, 80, 88, GRASS[2]).rect(0, 440, 80, 2, GRASS[3]).rect(10, 380, 12, 60, WOOD[1])
    baum = Img(20, 30).rect(6, 10, 8, 20, WOOD[1]).rect(0, 0, 20, 12, GRASS[1])
    sheet(root / "src" / "packs" / "20-wald" / "art", "ort-wald", [("ort.wald", wald, 100), ("ort.wald.baum", baum, 100)],
          slices=[{"name": "ort.wald.baum", "color": "#0000ffff", "keys": [key(1, 20, 30, pivot={"x": 10, "y": 31})]}])
    puppe(root / "src" / "packs" / "30-puppen" / "art")


A, B, C, D, E = "#e5534b", "#5aa845", "#f7d354", "#3f73b0", "#a27ad8"


def block(w, h, c, a=255):
    return bytes(rgb(c, a)) * (w * h)


def puppe(dirpath):
    dirpath.mkdir(parents=True, exist_ok=True)
    layers = [
        {"name": "hinten"}, {"name": "gruppe", "kind": 1}, {"name": "koerper", "level": 1},
        {"name": "gruppe-aus", "kind": 1, "visible": False}, {"name": "kind-sichtbar", "level": 1},
        {"name": "_skizze"}, {"name": "versteckt", "visible": False}, {"name": "vorn"},
    ]
    vorn = bytearray(block(4, 3, E))
    vorn[(2 * 4 + 2) * 4 + 3] = 100       # (12,12) Alpha 100 -> fällt weg
    vorn[(2 * 4 + 3) * 4 + 3] = 200       # (13,12) Alpha 200 -> deckend
    frames = [
        {"duration": 100, "cels": [
            {"layer": 0, "x": 2, "y": 2, "w": 4, "h": 4, "rgba": block(4, 4, A)},
            {"layer": 2, "x": 4, "y": 4, "w": 4, "h": 4, "rgba": block(4, 4, B), "raw": True},
            {"layer": 4, "x": 0, "y": 12, "w": 2, "h": 2, "rgba": block(2, 2, D)},
            {"layer": 5, "x": 0, "y": 0, "w": 16, "h": 16, "rgba": block(16, 16, C)},
            {"layer": 6, "x": 0, "y": 0, "w": 2, "h": 2, "rgba": block(2, 2, D)},
            {"layer": 7, "x": 10, "y": 10, "w": 4, "h": 3, "rgba": bytes(vorn)},
        ]},
        {"duration": 150, "cels": [
            {"layer": 0, "link": 0},
            {"layer": 2, "x": 6, "y": 6, "w": 4, "h": 4, "rgba": block(4, 4, B)},
            {"layer": 7, "link": 0},
        ]},
        {"duration": 150, "cels": [
            {"layer": 0, "link": 1},                                         # Kette: 2 -> 1 -> 0
            {"layer": 2, "x": 3, "y": 3, "w": 4, "h": 4, "rgba": block(4, 4, B), "z": -2},  # unter „hinten“
            {"layer": 7, "x": -2, "y": 14, "w": 4, "h": 4, "rgba": block(4, 4, E)},       # ragt über den Rand
        ]},
    ]
    tags = [{"name": "ui.knopf", "from": 0, "to": 0}, {"name": "puppe.lauf", "from": 1, "to": 2, "direction": "pingpong"}]
    slices = [
        {"name": "ui.knopf", "keys": [{"frame": 0, "x": 1, "y": 1, "w": 14, "h": 14, "center": {"x": 4, "y": 4, "w": 6, "h": 6}}]},
        {"name": "anchor", "keys": [{"frame": 1, "x": 0, "y": 0, "w": 16, "h": 16, "pivot": {"x": 8, "y": 15}}]},
        {"name": "hit", "keys": [{"frame": 0, "x": 2, "y": 2, "w": 8, "h": 8, "pivot": {"x": 0, "y": 0}}]},
    ]
    aseprite.write(dirpath / "puppe.aseprite", 16, 16, layers, frames, tags, slices)
    art.sync_file(dirpath / "puppe.aseprite")


def kaputt():
    d = HERE / "kaputt" / "art"
    halb = Img(8, 8).rect(0, 0, 8, 8, RED[2]).rect(1, 1, 2, 2, RED[2], a=128)
    marker = Img(8, 8).rect(0, 0, 8, 8, "#c040b8")
    sheet(d, "kaputt", [("gut", Img(8, 8).rect(0, 0, 8, 8, RED[2]), 100), ("halb", halb, 100), ("Böse Name", Img(4, 4).rect(0, 0, 4, 4, RED[2]), 100),
                        ("anim.0", Img(8, 8).rect(0, 0, 8, 8, RED[1]), 100), ("anim.1", Img(6, 8).rect(0, 0, 6, 8, RED[1]), 100),
                        ("schrank", marker, 100)],
          tags=[{"name": "anim", "from": 3, "to": 4, "direction": "forward"}, {"name": "zwei", "from": 4, "to": 5, "direction": "forward"}])
    j = d / "kaputt.json"
    obj = json.loads(j.read_text(encoding="utf-8"))
    obj["frames"]["gut"]["frame"]["x"] = obj["meta"]["size"]["w"] - 2   # ragt aus dem Bild
    j.write_text(art.sheet_json_text(dict(obj, meta=dict(obj["meta"], quelle=None))).replace('  "quelle": null,\n', ""),
                 encoding="utf-8", newline="\n")


if __name__ == "__main__":
    projekt()
    kaputt()
    print("Prüfdateien geschrieben:", HERE)
