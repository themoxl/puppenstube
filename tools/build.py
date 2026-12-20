"""Baut das Spiel.

- dist/puppenstube.html: eine einzige Datei mit allem drin (Skripte, App-Symbol).
  Läuft ohne Server und ohne Internet in jedem aktuellen Browser.
- dist/web/: dieselbe Seite zum Hochladen auf einen beliebigen statischen Webspeicher
  (z. B. GitHub Pages), dazu App-Beschreibung und Service Worker. Vom Home-Bildschirm
  gestartet läuft sie dann bildschirmfüllend und auch offline.
- index.html: ungebündelt mit <script src>-Tags, zum Entwickeln (auch per file://).
- Grafik (plan/04 §4): tools/art.py sammelt src/core-art/art und src/packs/NN-<id>/art der gewählten Packs, packt
  je Pack einen Atlas (+ je Ort eine Seite) und fügt den Index PS.ArtData.add(…) vor src/boot/*.js ein:
  in dist/puppenstube.html und --out als data:-URIs, für index.html als dist/art-dev.js (ebenfalls data:-URIs,
  damit Umfärben auch unter file:// geht), in dist/web/ als Dateien art/<pack>-<n>.png, die sw.js mitspeichert.

Quelle ist src/shell.html: <!--SCRIPTS--> wird durch die Skripte ersetzt, <!--ICONS--> durch das
App-Symbol. dist/ und index.html sind erzeugt und nicht in Git.

Welche Skripte, in welcher Reihenfolge (Erkennungsregel, plan/02-architektur.md §3; dieselbe Regel
setzt test/helpers/harness.js um, ein Kerntest vergleicht beide):
  1. src/core/*.js
  2. src/packs/NN-<id>.js und src/packs/NN-<id>/**/*.js (NN = zwei Ziffern; Ordner rekursiv);
     Datei- und Ordnernamen mit _ am Anfang werden übersprungen (z. B. die Vorlage)
  3. src/boot/*.js
jeweils nach dem Pfad sortiert (ASCII). Die Kernpacks grundhaus und katze sind immer dabei.

Aufruf aus dem Projektordner:
  python tools/build.py                           alles bauen
  python tools/build.py --out dist/smoke.html     nur diese Einzeldatei (z. B. für den Smoke-Test)
  python tools/build.py --only a,b                nur diese Packs (+ Kernpacks + ihre requires)
  python tools/build.py --exclude x               alle Packs außer x (Kernpacks bleiben)
  python tools/build.py --print-manifest          nur die Skriptliste ausgeben, nichts bauen
  python tools/build.py --budget                  Größentabelle (02 §8, Bilder 04 §4.3); Exit-Code 1, wenn etwas zu groß ist
  python tools/build.py --roh                     dist/ ohne Entschlacken (Fehlersuche: Zeilen wie im Quelltext)

Entschlacken (Kernpflege, Entscheidung 1): In dist/ fehlen ganze Kommentarzeilen (nach trim() mit // am Anfang),
Blockkommentare, die allein auf ihren Zeilen stehen (/* … */, /** … */), Leerzeilen sowie Einrückung und Leerraum
am Zeilenende. Code wird nie umgeschrieben. Eine Datei mit mehrzeiligen Template-Strings (ungerade Zahl von `
in einer Zeile) bleibt unverändert. index.html (Entwicklung) lädt die Quellen wie sie sind.
Exit-Code 1: Grafikfehler (tools/art.py) oder Budget überschritten. Exit-Code 2: Aufruf falsch (z. B. unbekanntes Pack).
"""
import argparse
import base64
import hashlib
import json
import re
import struct
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import art  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "shell.html"
DEV = ROOT / "index.html"
OUT = ROOT / "dist" / "puppenstube.html"
WEB = ROOT / "dist" / "web"
ART_DEV = ROOT / "dist" / "art-dev.js"

CORE_PACKS = ("grundhaus", "katze")          # immer dabei, auch mit --only/--exclude
PACK_NAME = re.compile(r"^[0-9][0-9]-([^/]+?)(\.js)?$")
REQUIRES = re.compile(r"\brequires\s*:\s*\[([^\]]*)\]")
PACK_ID = re.compile(r"['\"]([a-z][a-z0-9-]*)['\"]")
# Orts-Pack: locations: [ { … } ], locations: NAME oder { locations } (z. B. addTo(…, { locations }) in Ordner-Packs)
LOCATIONS = re.compile(r"\blocations\s*:\s*(\[\s*\{|[A-Za-z_])|\{\s*locations\s*[,}]")
KB = 1024
# 02 §8 Größenbudget. Kern seit R-Ende 600 KB; Kernpflege (Entscheidungen 1 und 2): Pack 90 KB, Orts-Pack 130 KB
# (Quelltext). dist/puppenstube.html mit HD-Sprites (04 §4.3) höchstens 8 MB, Warnung ab 7 MB.
# Die Bild-Budgets (Pack 120 KB, Orts-Pack 320 KB, Kern 350 KB …) stehen in tools/art.py (BUDGET).
# HD-Mischbetrieb (hd-kern bis H3): alter Zeichenweg und Sprite-Weg stehen nebeneinander im Kern, darum befristet
# 640 KB. In H3 (Aufräumen, plan/04 §10) fällt der alte Zeichencode weg; danach wieder 600 KB.
# Mehrere Spiele (plan/05 §6): Speicher, Spielverwaltung, Spielauswahl und der Eltern-Abschnitt „Spiele“ kommen in den
# Kern (627 KB vorher), darum 700 KB. Die Nachbesserung nach der QA (hd-3: zweiter Tab, localStorage-Rückfall,
# Speicher voll, Doppeltipp-Schutz, Farbe je Spiel) brauchte weitere 6 KB: 720 KB (Entscheidung offen, s. README).
# Startbildschirm und Familie gründen (plan/06 §4): 760 KB; der Ausbau der alten Zeichenfunktionen (plan/04 §10) senkt es.
# Spielzeugkiste (plan/07 §1, neue Kerndatei 52-kiste.js): 780 KB.
# Landkarte statt Ortsleiste (plan/09: großer Knopf, Köpfe je Ort, Schick-Modus, Eltern-Einstellung): 790 KB.
# Möbel-Schloss (Wunsch der Eltern: Knopf, Sperre je Spiel, Figur aus dem Möbel ziehen): 800 KB.
# Welle B5 Aufsicht (kein Kind allein unterwegs, Abholen, Notschlafplatz, Nachtruhe, Türen frei): 820 KB.
# final-1 (Welle A + B zusammengeführt: B4 Babys in 22-leben/25-dinge, Möbel-Schloss-Rest, Notschlaf-Liegepose): 830 KB.
# Lebendige Puppenstube (plan/10: Bedienung, Nahansicht, Speicherhärtung, Elternmenü, Zugänglichkeit): 860 KB.
# hd-7: 900 KB. Lebensgeschichte (plan/11): gemeinsame Haushaltsschnittstelle, Spielmodus und Speichervertrag.
# 910 KB Quelltext statt 900 KB; die Laufzeit-, Bild- und Gesamt-HTML-Grenzen ändern sich nicht.
# HD-10: gemeinsame Reisebedienung und Rueckmeldungen (plan/13): 5 KB mehr Kern, sonst gleiche Grenzen.
# hd-10-Nacharbeit: Eltern-Einstellung „Beschriftungen für Erwachsene“ (Wörter der Reise-Tafeln nur für Eltern, für das
# Kind Bildzeilen aus Köpfen und Ortsbildern, plan/03 §5): 920 KB (912,5 → 916,8 KB).
# hd-11 Personenleiste (Wunsch der Eltern: Köpfe aller, die da sind, mit Tun und Ort; antippen, dann ein Ding = hingehen
# und benutzen, auch von einem anderen Ort aus; Eltern-Schalter): 935 KB (916,8 → 933,2 KB).
# hd-11 (Personenleiste + hd-8-Logik zusammen): 940 KB (935,1 KB).
BUDGET = {"dist": 8 * 1024 * KB, "dist_warn": 7 * 1024 * KB, "kern": 940 * KB, "pack": 90 * KB, "ort": 130 * KB}
# Einzelne Packs über 90 KB (höchstens 100 KB, Entscheidung der Eltern für final-1). Toter Rückfall-Code war nicht
# zu finden: die alten Zeichenfunktionen sind der Rückfall beim Laden ohne Bild und werden von Tests benutzt (H3).
#   familien-editor: Alterstabelle ALTER (G2), Bart-Reiter mit 5 Stilen (B3), letzte Große zieht nicht aus (B5)
#   besuch: Übernachten bei Oma und bei uns (B2), Gäste passend zum Alter (B6), Bart-Stile (B3)
#   wachsen (hd-8, 89,8 KB vorher): Aufsicht bei vollem Haus (Bewohner kommen immer heim, festgehaltene Große)
PACK_GRENZE = {"familien-editor": 100 * KB, "besuch": 92 * KB, "wachsen": 92 * KB}


class BuildError(Exception):
    pass


# ---------------------------------------------------------------------------
# Erkennungsregel
def discover(root):
    """Alle Skripte nach der Erkennungsregel: (core, packs, boot).
    core/boot: Pfade relativ zum Projekt (posix); packs: Liste [(pfad, pack_id)] in Ladereihenfolge."""
    src = root / "src"

    def plain(folder):
        d = src / folder
        if not d.is_dir():
            return []
        return sorted(f"src/{folder}/{p.name}" for p in d.iterdir() if p.is_file() and p.name.endswith(".js"))

    packs = []
    pdir = src / "packs"
    if pdir.is_dir():
        for p in pdir.iterdir():
            m = PACK_NAME.match(p.name)
            if p.name.startswith("_") or not m:
                continue
            if p.is_file() and p.name.endswith(".js"):
                packs.append((f"src/packs/{p.name}", m.group(1)))
            elif p.is_dir() and not m.group(2):
                for f in p.rglob("*.js"):
                    rel = f.relative_to(pdir).as_posix()
                    if f.is_file() and not any(part.startswith("_") for part in rel.split("/")):
                        packs.append((f"src/packs/{rel}", m.group(1)))
        packs.sort(key=lambda e: e[0])
    return plain("core"), packs, plain("boot")


def pack_requires(root, packs, pid):
    out = []
    for path, p in packs:
        if p != pid:
            continue
        code = (root / path).read_text(encoding="utf-8")
        for m in REQUIRES.finditer(code):
            out += [r for r in PACK_ID.findall(m.group(1)) if r not in out]
    return out


def select(root, packs, only=None, exclude=None):
    """Pack-Auswahl: only (Liste oder None = alle) plus Kernpacks und requires; exclude nimmt heraus
    (Kernpacks nie). Unbekannte Packs sind ein Fehler."""
    ids = []
    for _, p in packs:
        if p not in ids:
            ids.append(p)
    for name, lst in (("--only", only), ("--exclude", exclude)):
        unknown = [p for p in (lst or []) if p not in ids]
        if unknown:
            raise BuildError(f"{name}: unbekanntes Pack {', '.join(unknown)} (vorhanden: {', '.join(ids) or 'keine'})")
    if only is None:
        chosen = set(ids)
    else:
        chosen = set()
        todo = [p for p in CORE_PACKS if p in ids] + list(only)
        while todo:
            p = todo.pop()
            if p in chosen:
                continue
            chosen.add(p)
            for r in pack_requires(root, packs, p):
                if r in ids:
                    todo.append(r)
                else:
                    print(f"Hinweis: {p} braucht {r}, das es hier nicht gibt", file=sys.stderr)
    chosen -= set(exclude or []) - set(CORE_PACKS)
    return [p for p in ids if p in chosen]


def manifest(root=ROOT, only=None, exclude=None):
    """Skripte in Ladereihenfolge (Pfade relativ zum Projekt) und die gewählten Packs."""
    core, packs, boot = discover(root)
    chosen = select(root, packs, only, exclude)
    return core + [path for path, p in packs if p in chosen] + boot, chosen, packs


# ---------------------------------------------------------------------------
# Entschlacken für dist/ (Entscheidung 1): nur ganze Zeilen und Leerraum am Rand, nie Code
def slim(code):
    lines = code.split("\n")
    if any(line.count("`") % 2 or line.endswith("\\") for line in lines):
        return code                                    # mehrzeiliger String: Zeilen nicht anfassen
    out = []
    block = False
    for line in lines:
        t = line.strip()
        if block:
            if "*/" in t:
                block = False
                if not t.endswith("*/") or t.count("*/") != 1:
                    return code                        # Code hinter dem Kommentarende: lieber unverändert
            continue
        if not t or t.startswith("//"):
            continue
        if t.startswith("/*") and "*/" not in t[2:]:
            block = True
            continue
        if t.startswith("/*") and t.endswith("*/") and t.count("*/") == 1 and t.count("/*") == 1:
            continue
        out.append(t)
    if block:
        return code
    return "\n".join(out)


def id_list(text):
    return [p.strip() for p in (text or "").split(",") if p.strip()] if text is not None else None


# ---------------------------------------------------------------------------
# Größenbudget
def budget_rows(root, files, packs, chosen, html_bytes, out):
    size = lambda rel: len((root / rel).read_bytes())
    kern = [f for f in files if f.startswith(("src/core/", "src/boot/"))]
    rows = [("Kern (src/core, src/boot, shell.html)", sum(size(f) for f in kern) + size("src/shell.html"), BUDGET["kern"])]
    for pid in chosen:
        paths = [path for path, p in packs if p == pid]
        code = "".join((root / path).read_text(encoding="utf-8") for path in paths)
        limit = BUDGET["ort"] if LOCATIONS.search(code) else PACK_GRENZE.get(pid, BUDGET["pack"])
        rows.append((f"Pack {pid}" + (" (Ort)" if limit == BUDGET["ort"] else ""), sum(size(p) for p in paths), limit))
    rows.append((out.name, html_bytes, BUDGET["dist"]))
    return rows


def print_budget(rows):
    width = max(len(r[0]) for r in rows)
    print(f"\n{'Teil'.ljust(width)}   {'Größe':>9}   {'Grenze':>9}")
    over = 0
    for name, n, limit in rows:
        bad = n > limit
        over += bad
        print(f"{name.ljust(width)}   {n / KB:7.1f} KB   {limit / KB:7.0f} KB   {'ZU GROSS' if bad else 'ok'}")
    return over

# App-Symbol: kleines Puppenhaus, 16×16 Pixel
ICON = [
    "................",
    ".......rr.......",
    "......rrrr......",
    ".....rrrrrr..cc.",
    "....rrrrrrrr.cc.",
    "...rrrrrrrrrrcc.",
    "..rrrrrrrrrrrr..",
    ".rrrrrrrrrrrrrr.",
    "..wwwwwwwwwwww..",
    "..wbbwwwwwwbbw..",
    "..wbbwwwwwwbbw..",
    "..wwwwwddwwwww..",
    "..wpwwwddwwwgw..",
    "..wwwwwddwwwww..",
    "gggggggggggggggg",
    "gggggggggggggggg",
]
PAL = {
    ".": (42, 36, 64, 255),
    "r": (217, 84, 77, 255),
    "c": (184, 102, 74, 255),
    "w": (241, 217, 181, 255),
    "b": (191, 232, 255, 255),
    "d": (192, 80, 77, 255),
    "p": (244, 154, 193, 255),
    "g": (124, 201, 90, 255),
}


def png(size):
    return "data:image/png;base64," + base64.b64encode(png_bytes(size)).decode("ascii")


def png_bytes(size):
    scale = size // 16
    pad = (size - 16 * scale) // 2
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            ix, iy = (x - pad) // scale, (y - pad) // scale
            ch = ICON[iy][ix] if 0 <= ix < 16 and 0 <= iy < 16 else "."
            row.extend(PAL[ch])
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(kind, data):
        c = struct.pack(">I", len(data)) + kind + data
        return c + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


SW = """// Puppenstube – Offline-Speicher. Der Name ändert sich mit jedem Bau, alte Stände werden gelöscht.
const CACHE = 'puppenstube-%(hash)s';
const FILES = %(files)s;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('puppenstube-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
"""

REGISTER = """<script>
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>"""


def build_web(html, art_files=()):
    """dist/web/: Seite, App-Beschreibung, Symbole, Grafik-Seiten art/<pack>-<n>.png und Service Worker."""
    WEB.mkdir(parents=True, exist_ok=True)
    art_dir = WEB / "art"
    if art_dir.is_dir():
        for old in art_dir.glob("*.png"):
            old.unlink()
    for rel, data in art_files:
        (WEB / rel).parent.mkdir(parents=True, exist_ok=True)
        (WEB / rel).write_bytes(data)
    page = html.replace("</title>", '</title>\n<link rel="manifest" href="manifest.webmanifest">', 1)
    page = page.replace("</body>", REGISTER + "\n</body>", 1)
    (WEB / "index.html").write_text(page, encoding="utf-8", newline="\n")
    (WEB / "icon-192.png").write_bytes(png_bytes(192))
    (WEB / "icon-512.png").write_bytes(png_bytes(512))
    manifest = {
        "name": "Puppenstube",
        "short_name": "Puppenstube",
        "lang": "de",
        "start_url": "./",
        "scope": "./",
        "display": "fullscreen",
        "orientation": "landscape",
        "background_color": "#2a2440",
        "theme_color": "#2a2440",
        "icons": [
            {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        ],
    }
    (WEB / "manifest.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    h = hashlib.sha256(page.encode("utf-8"))
    for rel, data in art_files:
        h.update(rel.encode("utf-8") + data)           # neue Bilder -> neuer Cache-Name
    digest = h.hexdigest()[:12]
    files = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"]
    files += ["./" + rel for rel, _ in art_files]
    (WEB / "sw.js").write_text(SW % {"hash": digest, "files": json.dumps(files)}, encoding="utf-8", newline="\n")
    (WEB / ".nojekyll").write_text("", encoding="utf-8")
    return digest


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    ap = argparse.ArgumentParser(description="Baut das Spiel (dist/, index.html).")
    ap.add_argument("--out", help="nur die Einzeldatei an diesen Ort schreiben (ohne dist/web/ und index.html)")
    ap.add_argument("--testspiel", action="store_true", help="Einzeldatei mit eigener Testfamilie und getrennten Spielständen")
    ap.add_argument("--only", help="nur diese Packs, Komma-Liste (Kernpacks und requires kommen dazu)")
    ap.add_argument("--exclude", help="diese Packs weglassen, Komma-Liste (Kernpacks bleiben)")
    ap.add_argument("--print-manifest", action="store_true", help="Skriptliste ausgeben (eine Zeile je Datei), nichts bauen")
    ap.add_argument("--budget", action="store_true", help="Größentabelle ausgeben, Exit-Code 1 bei Überschreitung")
    ap.add_argument("--roh", action="store_true", help="dist/ nicht entschlacken (Kommentare und Einrückung bleiben)")
    ap.add_argument("--root", help=argparse.SUPPRESS)   # anderer Projektordner, nur für Tests der Erkennungsregel
    args = ap.parse_args()
    if args.testspiel and not args.out:
        ap.error("--testspiel benötigt einen eigenen Dateinamen mit --out")
    root = Path(args.root).resolve() if args.root else ROOT

    try:
        files, chosen, packs = manifest(root, id_list(args.only), id_list(args.exclude))
    except BuildError as e:
        print(f"Fehler: {e}", file=sys.stderr)
        return 2
    if args.print_manifest:
        sys.stdout.write("".join(f + "\n" for f in files))
        return 0
    if args.root:
        print("--root geht nur zusammen mit --print-manifest", file=sys.stderr)
        return 2

    out = Path(args.out).resolve() if args.out else OUT
    shell = SRC.read_text(encoding="utf-8")
    if "<!--SCRIPTS-->" not in shell:
        print("src/shell.html enthält kein <!--SCRIPTS-->", file=sys.stderr)
        return 2
    # Grafik (04 §4): Index PS.ArtData.add(…) vor src/boot/*.js
    try:
        art_packs = art.collect(ROOT, set(chosen), log=lambda m: print(m, file=sys.stderr))
    except art.ArtError as e:
        for m in e.messages:
            print("FEHLER Grafik " + m, file=sys.stderr)
        print(f"Grafikfehler: {len(e.messages)} (Bau abgebrochen; Einzelheiten: python tools/art.py --pruefen)",
              file=sys.stderr)
        return 1
    split = next((i for i, f in enumerate(files) if f.startswith("src/boot/")), len(files))
    before, boot = files[:split], files[split:]
    if not args.out:
        # Entwicklungsfassung: Skripte bleiben verlinkt (Pfade relativ zum Projektordner), Grafik als data:-URIs
        note = "<!-- erzeugt von tools/build.py aus src/shell.html: dort ändern -->"
        dev_art = []
        if art_packs:
            ART_DEV.parent.mkdir(parents=True, exist_ok=True)
            ART_DEV.write_text("/* erzeugt von tools/build.py (tools/art.py) */\n" + art.js_index(art_packs, "data"),
                               encoding="utf-8", newline="\n")
            dev_art = ["dist/art-dev.js"]
        tags = "\n".join(f'<script src="{f}"></script>' for f in before + dev_art + boot)
        DEV.write_text(shell.replace("<!--ICONS-->", note).replace("<!--SCRIPTS-->", tags), encoding="utf-8", newline="\n")

    def inline(rel):
        code = (ROOT / rel).read_text(encoding="utf-8")
        if not args.roh:
            code = slim(code)
        code = code.replace("</script", "<\\/script")
        return f"<script>\n/* {rel} */\n{code}\n</script>"

    def art_inline(mode):
        if not art_packs:
            return []
        return [f"<script>\n/* Grafik (tools/art.py) */\n{art.js_index(art_packs, mode)}</script>"]

    icons = (
        f'<link rel="icon" type="image/png" href="{png(32)}">\n'
        f'<link rel="apple-touch-icon" href="{png(176)}">'
    )
    scripts_before = [inline(f) for f in before]
    if args.testspiel:
        shell = shell.replace("<title>Puppenstube</title>", "<title>Puppenstube · Lebendige Spielwelten</title>")
        scripts_before.insert(0, "<script>globalThis.PS = { testspiel: true };</script>")
    scripts_boot = [inline(f) for f in boot]

    def page(mode):
        body = "\n".join(scripts_before + art_inline(mode) + scripts_boot)
        return shell.replace("<!--SCRIPTS-->", body).replace("<!--ICONS-->", icons)

    html = page("data")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    nframes = sum(len(p["f"]) for p in art_packs)
    print(f"{out}  ({out.stat().st_size / 1024:.0f} KB, {len(files)} Skripte eingebettet, {nframes} Grafik-Frames, "
          f"Packs: {', '.join(chosen) or 'keine'})")
    if not args.out:
        digest = build_web(page("web"), art.web_files(art_packs))
        print(f"{WEB}  (Webfassung mit Offline-Speicher, Stand {digest})")
        print(f"{DEV}  (Entwicklungsfassung, Skripte verlinkt)")
    if args.budget:
        size = out.stat().st_size
        rows = budget_rows(ROOT, files, packs, chosen, size, out)
        over = print_budget(rows)
        if BUDGET["dist_warn"] < size <= BUDGET["dist"]:
            print(f"Warnung: {out.name} ist größer als {BUDGET['dist_warn'] // (1024 * KB)} MB "
                  f"(Grenze {BUDGET['dist'] // (1024 * KB)} MB)")
        art_rows, problems, infos = art.budget(art_packs)
        over += art.print_budget(art_rows, problems, infos)
        if over:
            print("\nBUDGET ÜBERSCHRITTEN (plan/02-architektur.md §8, plan/04-sprites-hd.md §4.3)", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
