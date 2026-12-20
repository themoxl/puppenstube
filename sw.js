// Puppenstube – Offline-Speicher. Der Name ändert sich mit jedem Bau, alte Stände werden gelöscht.
const CACHE = 'puppenstube-0056ebe4b685';
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./art/core-0.png", "./art/grundhaus-0.png", "./art/grundhaus-1.png", "./art/katze-0.png", "./art/kochen-0.png", "./art/haushalt-0.png", "./art/musik-0.png", "./art/verkleiden-0.png", "./art/basteln-0.png", "./art/wasserspass-0.png", "./art/sternenhimmel-0.png", "./art/baumhaus-0.png", "./art/baumhaus-1.png", "./art/fahrzeuge-0.png", "./art/kegeln-0.png", "./art/haustiere-0.png", "./art/wetter-0.png", "./art/garten-0.png", "./art/ausflug-0.png", "./art/ausflug-1.png", "./art/ausflug-2.png", "./art/ausflug-3.png", "./art/ausflug-4.png", "./art/zauber-0.png", "./art/wald-0.png", "./art/wald-1.png", "./art/wald-2.png", "./art/wald-3.png", "./art/wald-4.png", "./art/spielzeug-0.png", "./art/sport-0.png", "./art/krabbeltiere-0.png", "./art/wachsen-0.png", "./art/kleinkind-0.png", "./art/freunde-0.png", "./art/grosseltern-0.png", "./art/grosseltern-1.png", "./art/berufe-0.png", "./art/gefuehle-0.png", "./art/miteinander-0.png", "./art/charakter-0.png", "./art/spielplatz-0.png", "./art/spielplatz-1.png", "./art/ausbau-0.png", "./art/ausbau-1.png", "./art/ausbau-2.png", "./art/ausbau-3.png", "./art/ausbau-4.png", "./art/nachbarn-0.png", "./art/nachbarn-1.png", "./art/stadt-0.png", "./art/stadt-1.png", "./art/stadt-2.png", "./art/kita-0.png", "./art/kita-1.png", "./art/strand-0.png", "./art/strand-1.png", "./art/bauernhof-0.png", "./art/bauernhof-1.png", "./art/zoo-0.png", "./art/zoo-1.png", "./art/jahrmarkt-0.png", "./art/jahrmarkt-1.png", "./art/buecherei-0.png", "./art/buecherei-1.png", "./art/einrichten-0.png", "./art/familien-editor-0.png", "./art/besuch-0.png", "./art/album-0.png", "./art/uhr-0.png", "./art/geld-0.png", "./art/wohnstile-0.png", "./art/post-0.png", "./art/party-0.png", "./art/feste-0.png", "./art/buehne-0.png", "./art/schwimmbad-0.png", "./art/schwimmbad-1.png", "./art/baustelle-0.png", "./art/baustelle-1.png", "./art/bahnhof-0.png", "./art/bahnhof-1.png", "./art/schloss-0.png", "./art/schloss-1.png", "./art/traeume-0.png", "./art/eiswagen-0.png", "./art/musik-ruhig-0.png", "./art/schnupfen-0.png", "./art/freizeitorte-0.png"];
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
