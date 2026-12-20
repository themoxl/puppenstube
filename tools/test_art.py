"""Tests für den Grafik-Bau (tools/png.py, tools/aseprite.py, tools/art.py, plan/04 §4).

  python tools/test_art.py            alle Tests (unittest, ohne Abhängigkeiten)
  python tools/test_art.py -v

Prüfdateien: test/fixtures/art/ (neu erzeugen mit python test/fixtures/art/erzeugen.py).
"""
import json
import os
import random
import shutil
import struct
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import art  # noqa: E402
import aseprite  # noqa: E402
import png  # noqa: E402

ROOT = HERE.parent
FIX = ROOT / "test" / "fixtures" / "art"
PROJ = FIX / "projekt"


def rgba(c, a=255):
    return bytes((int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), a))


def px(img, w, x, y):
    return bytes(img[(y * w + x) * 4:(y * w + x) * 4 + 4])


def raw_png(w, h, ctype, rows, plte=None, trns=None):
    def chunk(k, d):
        return struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d) & 0xFFFFFFFF)
    body = chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, ctype, 0, 0, 0))
    if plte:
        body += chunk(b"PLTE", plte)
    if trns:
        body += chunk(b"tRNS", trns)
    data = b"".join(b"\x00" + r for r in rows)
    return png.SIG + body + chunk(b"IDAT", zlib.compress(data)) + chunk(b"IEND", b"")


class PngTests(unittest.TestCase):
    def test_swar_matches_bytewise(self):
        rnd = random.Random(4)
        for n in (1, 3, 17, 64):
            a = bytes(rnd.randrange(256) for _ in range(n))
            b = bytes(rnd.randrange(256) for _ in range(n))
            self.assertEqual(png._add(a, b, n), bytes((x + y) & 255 for x, y in zip(a, b)))
            self.assertEqual(png._sub(a, b, n), bytes((x - y) & 255 for x, y in zip(a, b)))
            self.assertEqual(png._avg(a, b, n), bytes((x + y) >> 1 for x, y in zip(a, b)))

    def test_roundtrip_every_filter_indexed_and_rgba(self):
        rnd = random.Random(7)
        w, h = 23, 9
        cols = [rgba("#e5534b"), rgba("#5aa845"), rgba("#3f73b0"), b"\x00\x00\x00\x00"]
        img = bytearray(b"".join(rnd.choice(cols) for _ in range(w * h)))
        for indexed in (True, False):
            for f in (None, 0, 1, 2, 3, 4):
                data = png.encode(w, h, img, filter_type=f, indexed=indexed)
                self.assertEqual(png.header(data), (w, h, 3 if indexed else 6))
                self.assertEqual(png.decode(data), (w, h, img), (indexed, f))

    def test_more_than_256_colours_falls_back_to_rgba(self):
        w, h = 20, 15
        img = bytearray(b"".join(bytes((i % 256, i // 256, 7, 255)) for i in range(w * h)))
        data = png.encode(w, h, img)
        self.assertEqual(png.header(data)[2], 6)
        self.assertEqual(png.decode(data)[2], img)
        with self.assertRaises(png.PngError):
            png.encode(w, h, img, indexed=True)

    def test_transparent_pixels_collapse_and_trns_is_short(self):
        img = bytearray(rgba("#e5534b") + bytes((9, 9, 9, 0)) + bytes((1, 2, 3, 0)) + rgba("#5aa845"))
        data = png.encode(2, 2, img)
        chunks = dict(png.chunks(data))
        self.assertEqual(len(chunks[b"PLTE"]), 9)          # 3 Farben: durchsichtig + 2
        self.assertEqual(chunks[b"tRNS"], b"\x00")
        self.assertEqual(png.decode(data)[2][4:8], b"\x00\x00\x00\x00")

    def test_decode_other_colour_types(self):
        rgb = raw_png(2, 1, 2, [bytes((10, 20, 30, 40, 50, 60))], trns=struct.pack(">HHH", 40, 50, 60))
        self.assertEqual(png.decode(rgb)[2], bytearray((10, 20, 30, 255, 40, 50, 60, 0)))
        grey = raw_png(2, 1, 0, [bytes((5, 200))])
        self.assertEqual(png.decode(grey)[2], bytearray((5, 5, 5, 255, 200, 200, 200, 255)))
        ga = raw_png(1, 1, 4, [bytes((70, 128))])
        self.assertEqual(png.decode(ga)[2], bytearray((70, 70, 70, 128)))
        pal = raw_png(2, 1, 3, [bytes((1, 0))], plte=bytes((1, 2, 3, 4, 5, 6)), trns=b"\x00")
        self.assertEqual(png.decode(pal)[2], bytearray((4, 5, 6, 255, 1, 2, 3, 0)))
        with self.assertRaises(png.PngError):
            png.decode(b"kein png")


class AsepriteTests(unittest.TestCase):
    def setUp(self):
        self.doc = aseprite.read(PROJ / "src" / "packs" / "30-puppen" / "art" / "puppe.aseprite")

    def test_header_layers_and_groups(self):
        d = self.doc
        self.assertEqual((d.w, d.h, d.depth, len(d.frames)), (16, 16, 32, 3))
        names = [l.name for l in d.layers]
        self.assertEqual(names, ["hinten", "gruppe", "koerper", "gruppe-aus", "kind-sichtbar", "_skizze", "versteckt", "vorn"])
        self.assertIs(d.layers[2].parent, d.layers[1])
        self.assertIs(d.layers[4].parent, d.layers[3])
        self.assertIsNone(d.layers[7].parent)
        self.assertEqual([f.duration for f in d.frames], [100, 150, 150])

    def test_frame0_flattened(self):
        img = self.doc.image(0)
        A, B, E = rgba("#e5534b"), rgba("#5aa845"), rgba("#a27ad8")
        self.assertEqual(px(img, 16, 2, 2), A)            # hinten
        self.assertEqual(px(img, 16, 4, 4), B)            # koerper (Gruppe sichtbar) liegt über hinten
        self.assertEqual(px(img, 16, 0, 0), b"\0\0\0\0")   # _skizze und versteckt fehlen
        self.assertEqual(px(img, 16, 0, 12), b"\0\0\0\0")  # Kind einer unsichtbaren Gruppe fehlt
        self.assertEqual(px(img, 16, 10, 10), E)
        self.assertEqual(px(img, 16, 12, 12), b"\0\0\0\0")  # Alpha 100 -> weg
        self.assertEqual(px(img, 16, 13, 12), E)           # Alpha 200 -> deckend
        alphas = set(img[3::4])
        self.assertLessEqual(alphas, {0, 255})

    def test_linked_cels_and_z_index(self):
        A, B, E = rgba("#e5534b"), rgba("#5aa845"), rgba("#a27ad8")
        f1 = self.doc.image(1)
        self.assertEqual(px(f1, 16, 2, 2), A)              # verknüpft mit Frame 0
        self.assertEqual(px(f1, 16, 10, 10), E)
        self.assertEqual(px(f1, 16, 9, 9), B)
        f2 = self.doc.image(2)
        self.assertEqual(px(f2, 16, 3, 3), A)              # z = -2: koerper unter hinten
        self.assertEqual(px(f2, 16, 6, 6), B)
        self.assertEqual(px(f2, 16, 0, 15), E)             # Cel ragt links und unten hinaus
        self.assertEqual(px(f2, 16, 10, 10), b"\0\0\0\0")   # vorn in Frame 2 nicht verknüpft

    def test_tags_and_slices(self):
        names, tags = self.doc.named()
        self.assertEqual(names, [("ui.knopf", 0), ("puppe.lauf.0", 1), ("puppe.lauf.1", 2)])
        self.assertEqual(tags["puppe.lauf"]["direction"], "pingpong")
        s = {x["name"]: x for x in self.doc.slices}
        self.assertEqual(s["ui.knopf"]["keys"][0]["center"], {"x": 4, "y": 4, "w": 6, "h": 6})
        self.assertEqual(s["anchor"]["keys"][0]["pivot"], {"x": 8, "y": 15})

    def write(self, **kw):
        base = dict(w=4, h=4, layers=[{"name": "a"}],
                    frames=[{"cels": [{"layer": 0, "x": 0, "y": 0, "w": 1, "h": 1, "rgba": rgba("#e5534b")}]}] * 2,
                    tags=[{"name": "x", "from": 0, "to": 1}])
        base.update(kw)
        return aseprite.read(aseprite.write(None, **base))

    def test_errors(self):
        with self.assertRaisesRegex(aseprite.AseError, "ohne Tag"):
            self.write(tags=[{"name": "x", "from": 0, "to": 0}]).named()
        with self.assertRaisesRegex(aseprite.AseError, "überlappen"):
            self.write(tags=[{"name": "x", "from": 0, "to": 1}, {"name": "y", "from": 1, "to": 1}]).named()
        doc = self.write()
        doc.frames[0].cels[0].kind = 3
        with self.assertRaisesRegex(aseprite.AseError, "Tilemaps"):
            doc.image(0)
        with self.assertRaisesRegex(aseprite.AseError, "Magic"):
            aseprite.read(bytes(200))

    def test_indexed_and_grey(self):
        pal = [(0, 0, 0, 0), (229, 83, 75, 255), (90, 168, 69, 255)]
        d = self.write(depth=8, palette=pal, transparent=0,
                       frames=[{"cels": [{"layer": 0, "x": 0, "y": 0, "w": 3, "h": 1, "rgba": bytes((1, 0, 2))}]}] * 2)
        img = d.image(0)
        self.assertEqual(img[:12], bytearray(rgba("#e5534b") + b"\0\0\0\0" + rgba("#5aa845")))
        g = self.write(depth=16, frames=[{"cels": [{"layer": 0, "x": 1, "y": 1, "w": 1, "h": 1, "rgba": bytes((80, 255))}]}] * 2)
        self.assertEqual(px(g.image(0), 4, 1, 1), bytes((80, 80, 80, 255)))

    def test_blend_mode_warns(self):
        d = self.write(layers=[{"name": "mal", "blend": 1}])
        d.image(0)
        self.assertTrue(any("Mischmodus" in w for w in d.warnings))

    def test_speed_large_file(self):
        import time
        W, H = 1120, 528
        layers = [{"name": f"e{i}"} for i in range(10)]
        rnd = random.Random(2)
        cels = []
        for i in range(10):
            row = bytearray()
            for x in range(W):
                row += rgba("#7cc95a") if (x // 7 + i) % 3 else b"\0\0\0\0"
            cels.append({"layer": i, "x": 0, "y": 0, "w": W, "h": H, "rgba": bytes(row) * H})
        data = aseprite.write(None, W, H, layers, [{"cels": cels}], [{"name": "ort.x", "from": 0, "to": 0}])
        t = time.time()
        aseprite.read(data).image(0)
        self.assertLess(time.time() - t, 2.0)   # Ziel 0,5 s (§4.2); Spielraum für langsame Rechner


class SheetTests(unittest.TestCase):
    def test_fixture_sheets_are_clean(self):
        for pid, d in art.art_dirs(PROJ):
            for sh in art.load_sheets(pid, d):
                err, _ = art.check_sheet(sh, ROOT)
                self.assertEqual(err, [], sh.where())

    def test_broken_sheet_reports_every_rule(self):
        sh = art.load_json_sheet("kaputt", FIX / "kaputt" / "art" / "kaputt.json")
        err, _ = art.check_sheet(sh, ROOT)
        text = "\n".join(err)
        for want in ("liegt nicht im Bild", "halbdurchsichtige", "ungültig", "Schlüsselfarben", "überlappen",
                     "erwartet „zwei.0“", "nicht gleich groß"):
            self.assertIn(want, text)

    def test_frame_meta_rules(self):
        sh = art.load_json_sheet("kochen", PROJ / "src" / "packs" / "10-kochen" / "art" / "kochen.json")
        meta = art.frame_meta(sh)
        names = [f.name for f in sh.frames]
        self.assertEqual(meta[names.index("kochen:dunst")], {"pivot": (2, 18)})
        self.assertEqual(meta[names.index("item.kochen:loeffel")], {"pivot": (4, 10), "grip": (4, 10)})
        self.assertEqual(meta[names.index("kochen:topf")], {})   # Slice eines anderen Frames gilt nicht weiter


class CollectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix="ps-art-"))
        shutil.copytree(PROJ, cls.tmp / "p")
        cls.root = cls.tmp / "p"
        cls.packs = art.collect(cls.root, cache=False)
        cls.by = {p["id"]: p for p in cls.packs}

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def frame_pixels(self, pid, name):
        """Frame aus der kodierten Seite zurückholen (Quellgröße, mit Versatz)."""
        res = self.by[pid]
        page, ax, ay, w, h, ox, oy, sw, sh = res["f"][name][:9]
        pw, ph, img = png.decode(res["pages"][page]["png"])
        out = bytearray(4 * sw * sh)
        art.blit(out, sw, art.crop(img, pw, ax, ay, w, h), w, h, ox, oy)
        return out

    def test_order_and_ids(self):
        self.assertEqual([p["id"] for p in self.packs], [art.CORE_ID, "kochen", "wald", "puppen"])

    def test_every_frame_roundtrips_through_the_atlas(self):
        for pid, d in art.art_dirs(self.root):
            for sh in art.load_sheets(pid, d):
                for f in sh.frames:
                    self.assertEqual(self.frame_pixels(pid, f.name), f.rgba, f"{pid} {f.name}")

    def test_trim_alias_pivot_duration(self):
        f = self.by["kochen"]["f"]
        topf = f["kochen:topf"]
        self.assertEqual(topf[3:11], [20, 10, 0, 6, 20, 16, 0, 16])   # getrimmt: 20×10 ab y=6, Anker unten links
        self.assertEqual(f["kochen:topf.aus"][:5], topf[:5])           # Alias: gleicher Platz im Atlas
        self.assertEqual(f["kochen:dunst"][9:11], [2, 18])
        self.assertEqual(f["kochen:topf.an.1"][11], 120)
        self.assertEqual(f["kochen:leer"][3:5], [1, 1])
        self.assertEqual(self.by["kochen"]["grip"], {"item.kochen:loeffel": [4, 10]})
        self.assertEqual(self.by["kochen"]["tags"], {"kochen:topf.an": ["kochen:topf.an.0", "kochen:topf.an.1", "kochen:topf.an.2"]})

    def test_nine_slice_untrimmed_and_aseprite_slices(self):
        core = self.by[art.CORE_ID]
        self.assertEqual(core["f"]["ui.panel"][3:9], [12, 12, 0, 0, 12, 12])
        self.assertEqual(core["nine"], {"ui.panel": [4, 4, 4, 4]})
        p = self.by["puppen"]
        self.assertEqual(p["nine"], {"ui.knopf": [5, 5, 6, 6]})        # Grenzen (1,1) + Mitte (4,4)
        self.assertEqual(p["f"]["ui.knopf"][9:11], [0, 16])            # anchor gilt erst ab Frame 1
        self.assertEqual(p["f"]["puppe.lauf.1"][9:11], [8, 15])
        self.assertEqual(p["tags"]["puppe.lauf"], ["puppe.lauf.0", "puppe.lauf.1"])

    def test_location_page(self):
        w = self.by["wald"]
        self.assertEqual([pg["lazy"] for pg in w["pages"]], [1])
        self.assertEqual(w["pages"][0]["ort"], "wald")
        self.assertEqual(w["f"]["ort.wald"][7:9], [80, 528])
        self.assertEqual(w["f"]["ort.wald.baum"][9:11], [10, 31])

    def test_js_index(self):
        js = art.js_index(self.packs)
        self.assertTrue(js.startswith("(function (A) {"))
        self.assertIn('A.add("kochen", {"pages":["data:image/png;base64,', js)
        web = art.js_index(self.packs, "web")
        self.assertIn('"pages":["art/kochen-0.png"]', web)
        self.assertEqual([r for r, _ in art.web_files(self.packs)][:2], ["art/core-0.png", "art/kochen-0.png"])

    def test_budget_rows(self):
        rows, problems, infos = art.budget(self.packs)
        labels = [r[0] for r in rows]
        self.assertIn("Grafik Kern (src/core-art)", labels)
        self.assertIn("Grafik wald (Ort)", labels)
        self.assertEqual(dict((r[0], r[2]) for r in rows)["Grafik kochen"], 120 * 1024)
        self.assertEqual(problems, [])
        self.assertEqual(len(infos), 2)

    def test_cache_and_selection(self):
        a = art.collect(self.root, {"kochen"})
        self.assertEqual([p["id"] for p in a], [art.CORE_ID, "kochen"])
        self.assertTrue(list((self.root / "dist" / ".art-cache").glob("*.json")))
        b = art.collect(self.root, {"kochen"})
        self.assertEqual(a[1]["f"], b[1]["f"])
        self.assertEqual(a[1]["pages"][0]["png"], b[1]["pages"][0]["png"])


class PackerTests(unittest.TestCase):
    def test_skyline_no_overlap_inside_width_and_denser_than_shelf(self):
        import random
        rnd = random.Random(7)
        items = [("f%03d" % i, rnd.randint(4, 120), rnd.choice([rnd.randint(4, 30), rnd.randint(30, 140)])) for i in range(300)]
        w, h, pos = art.skyline(items, 1024)
        self.assertLessEqual(w, 1024)
        rects = [(pos[k][0], pos[k][1], fw, fh) for k, fw, fh in items]
        for x, y, fw, fh in rects:
            self.assertTrue(x >= 0 and y >= 0 and x + fw <= w and y + fh <= h)
        # keine Überlappung (mit 1 px Abstand), Gitter-Prüfung über ein Belegungsfeld
        grid = bytearray(w * h)
        for x, y, fw, fh in rects:
            for yy in range(y, y + fh):
                row = grid[yy * w + x: yy * w + x + fw]
                self.assertEqual(row.count(1), 0, "Überlappung bei %d,%d" % (x, yy))
                grid[yy * w + x: yy * w + x + fw] = bytes([1]) * fw
        sw, sh, _ = art.shelf(items, 1024)
        self.assertLess(w * h, sw * sh, "Skyline nicht dichter als das Regal")
        self.assertEqual(art.skyline(items, 1024), (w, h, pos), "deterministisch")

    def test_location_variant_gets_own_page(self):
        tmp = Path(tempfile.mkdtemp(prefix="ps-art-"))
        try:
            d = tmp / "src" / "packs" / "30-ort" / "art"
            d.mkdir(parents=True)
            H = art.BUDGET["ort_h"]
            frames = [("ort.wiese", 40, H), ("ort.wiese.herbst", 40, H), ("ort.wiese.falter.0", 6, 4), ("x:ding", 4, 4)]
            w, h, pos = art.shelf(frames, 4096)
            img = bytearray(4 * w * h)
            fr = {}
            for i, (n, fw, fh) in enumerate(frames):
                x, y = pos[n]
                art.blit(img, w, bytes((90, 140 + i, 60, 255)) * (fw * fh), fw, fh, x, y)
                fr[n] = {"frame": {"x": x, "y": y, "w": fw, "h": fh}, "sourceSize": {"w": fw, "h": fh}, "duration": 100}
            png.write(d / "ort.png", w, h, img)
            (d / "ort.json").write_text(json.dumps({"frames": fr, "meta": {"image": "ort.png", "size": {"w": w, "h": h},
                                                                         "frameTags": [], "slices": []}}), encoding="utf-8")
            res = [r for r in art.collect(tmp, None, cache=False, log=lambda *a, **k: None) if r["id"] == "ort"][0]
            orts = sorted(pg["ort"] for pg in res["pages"] if pg["ort"])
            self.assertEqual(orts, ["wiese", "wiese.herbst"])
            self.assertTrue(all(pg["lazy"] for pg in res["pages"] if pg["ort"]))
            page = {n: res["f"][n][0] for n in res["f"]}
            self.assertEqual(page["ort.wiese"], page["ort.wiese.falter.0"])
            self.assertNotEqual(page["ort.wiese"], page["ort.wiese.herbst"])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


class ErrorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="ps-art-"))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def pack(self, folder, name, frames):
        d = self.tmp / "src" / "packs" / folder / "art"
        d.mkdir(parents=True, exist_ok=True)
        w, h, pos = art.shelf([(n, fw, fh) for n, fw, fh in frames], 4096)
        img = bytearray(4 * w * h)
        fr = {}
        for i, (n, fw, fh) in enumerate(frames):
            x, y = pos[n]
            art.blit(img, w, bytes((200, 40 + i, 60, 255)) * (fw * fh), fw, fh, x, y)
            fr[n] = {"frame": {"x": x, "y": y, "w": fw, "h": fh}, "sourceSize": {"w": fw, "h": fh}, "duration": 100}
        png.write(d / f"{name}.png", w, h, img)
        (d / f"{name}.json").write_text(json.dumps({"frames": fr, "meta": {"image": f"{name}.png", "size": {"w": w, "h": h},
                                                                           "frameTags": [], "slices": []}}), encoding="utf-8")

    def test_duplicate_names_across_packs(self):
        self.pack("10-a", "a", [("x:ding", 4, 4), ("icon.herz", 14, 14)])
        self.pack("20-b", "b", [("x:ding", 4, 4)])
        self.pack("99-abstimmung", "c", [("icon.herz", 14, 14)])
        with self.assertRaises(art.ArtError) as e:
            art.collect(self.tmp, cache=False)
        self.assertEqual(len(e.exception.messages), 1)
        self.assertIn("„x:ding“ gibt es doppelt", e.exception.messages[0])

    def test_pack_too_big(self):
        self.pack("10-gross", "g", [(f"g{i}", 1100, 1100) for i in range(4)])
        with self.assertRaisesRegex(art.ArtError, "Pack zu groß"):
            art.collect(self.tmp, cache=False)

    def test_broken_sheet_stops_collect(self):
        d = self.tmp / "src" / "packs" / "10-k" / "art"
        d.mkdir(parents=True)
        shutil.copy(FIX / "kaputt" / "art" / "kaputt.json", d)
        shutil.copy(FIX / "kaputt" / "art" / "kaputt.png", d)
        with self.assertRaises(art.ArtError) as e:
            art.collect(self.tmp, cache=False)
        self.assertGreaterEqual(len(e.exception.messages), 5)

    def test_underscore_and_art_src_are_skipped(self):
        self.pack("10-a", "a", [("a:ding", 4, 4)])
        self.pack("10-a", "_entwurf", [("a:ding", 4, 4)])
        res = art.collect(self.tmp, cache=False)
        self.assertEqual(list(res[0]["f"]), ["a:ding"])


class SyncTests(unittest.TestCase):
    def test_sync_and_pruefen(self):
        tmp = Path(tempfile.mkdtemp(prefix="ps-art-"))
        try:
            d = tmp / "src" / "packs" / "30-puppen" / "art"
            shutil.copytree(PROJ / "src" / "packs" / "30-puppen" / "art", d)
            self.assertEqual(art.pruefen(tmp, [str(d)])[0], [])
            old = (d / "puppe.json").read_text(encoding="utf-8")
            data = bytearray((d / "puppe.aseprite").read_bytes())
            struct.pack_into("<H", data, 128 + 8, 250)            # neue Fassung: Dauer von Frame 0 (Kopf +8)
            (d / "puppe.aseprite").write_bytes(bytes(data))
            errs = art.pruefen(tmp, [str(d)])[0]
            self.assertTrue(any("neuer als puppe.json" in e for e in errs), errs)
            art.sync_file(d / "puppe.aseprite")
            self.assertEqual(art.pruefen(tmp, [str(d)])[0], [])
            self.assertNotEqual(old, (d / "puppe.json").read_text(encoding="utf-8"))
            self.assertIn('"duration":250', (d / "puppe.json").read_text(encoding="utf-8"))
            # die .aseprite gewinnt im Bau gegen PNG+JSON
            self.assertEqual(art.sources(d)[0][1], "aseprite")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


class RepoTests(unittest.TestCase):
    def test_repo_art_is_clean(self):
        errs, _ = art.pruefen(ROOT, [])
        self.assertEqual(errs, [])

    def test_no_js_under_art_folders(self):
        bad = [p for p in (ROOT / "src").rglob("*.js") if {"art", "art-src"} & set(p.relative_to(ROOT).parts)]
        self.assertEqual(bad, [])


if __name__ == "__main__":
    unittest.main()
