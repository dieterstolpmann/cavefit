// Hält die App selbst offline bereit. Netz geht immer vor, der Speicher ist nur der Ersatz.
const LAGER = 'cavefit-006';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'THIRD-PARTY-NOTICES.txt',
  'css/geruest.css', 'css/app.css',
  'js/marke.js', 'js/geruest.js', 'js/store.js', 'js/regeln.js', 'js/name.js', 'js/verlauf.js', 'js/ablauf.js', 'js/seiten.js', 'js/app.js', 'js/splash.js',
  'daten/uebungen.js', 'daten/einheiten.js',
  'img/icon-192.png', 'img/icon-512.png', 'img/icon-maskable-512.png',
  // BILDER-ANFANG (scripts/bilder_uebernehmen.py schreibt diese Liste neu)
  'img/uebungen/armkreisen-frau.jpg',
  'img/uebungen/atmen-frau.jpg',
  'img/uebungen/ausfallschritt-frau.jpg',
  'img/uebungen/baum-frau.jpg',
  'img/uebungen/beinheben-frau.jpg',
  'img/uebungen/beinheben-seit-frau.jpg',
  'img/uebungen/boxen-frau.jpg',
  'img/uebungen/bruecke-frau.jpg',
  'img/uebungen/crunch-frau.jpg',
  'img/uebungen/dehn-brust-frau.jpg',
  'img/uebungen/dehn-hinten-frau.jpg',
  'img/uebungen/dehn-huefte-frau.jpg',
  'img/uebungen/dehn-po-frau.jpg',
  'img/uebungen/dehn-ruecken-frau.jpg',
  'img/uebungen/dehn-schulter-frau.jpg',
  'img/uebungen/dehn-seite-frau.jpg',
  'img/uebungen/dehn-vorne-frau.jpg',
  'img/uebungen/dehn-waden-frau.jpg',
  'img/uebungen/dips-frau.jpg',
  'img/uebungen/hampelmann-frau.jpg',
  'img/uebungen/hund-frau.jpg',
  'img/uebungen/kaefer-frau.jpg',
  'img/uebungen/katze-frau.jpg',
  'img/uebungen/katze-mann.jpg',
  'img/uebungen/kind-frau.jpg',
  'img/uebungen/kniebeuge-frau.jpg',
  'img/uebungen/kniebeuge-frau2.jpg',
  'img/uebungen/kniebeuge-mann.jpg',
  'img/uebungen/kniebeuge-mann2.jpg',
  'img/uebungen/liegestuetz-frau.jpg',
  'img/uebungen/marschieren-frau.jpg',
  'img/uebungen/nacken-frau.jpg',
  'img/uebungen/plank-frau.jpg',
  'img/uebungen/plank-saege-frau.jpg',
  'img/uebungen/seitstuetz-frau.jpg',
  'img/uebungen/situps-frau.jpg',
  'img/uebungen/superman-frau.jpg',
  'img/uebungen/treppe-frau.jpg',
  'img/uebungen/vierfuessler-frau.jpg',
  'img/uebungen/wadenheben-frau.jpg',
  'img/uebungen/wandsitzen-frau.jpg',
  // BILDER-ENDE
];

self.addEventListener('install', e => {
  self.skipWaiting();
  // 'reload': beim Update nie alte Dateien aus dem Browser-Zwischenspeicher übernehmen.
  e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))));
});
// Nur eigene alte Speicher löschen: auf derselben Adresse liegen auch andere Apps.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(namen => Promise.all(namen.filter(n => n.startsWith('cavefit-') && n !== LAGER).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' })
    .then(antwort => {
      if (antwort.status === 200) {
        const kopie = antwort.clone();
        caches.open(LAGER).then(c => c.put(url.pathname, kopie));
      }
      return antwort;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
