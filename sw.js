// Hält die App selbst offline bereit. Netz geht immer vor, der Speicher ist nur der Ersatz.
const LAGER = 'cavefit-009';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'THIRD-PARTY-NOTICES.txt',
  'css/geruest.css', 'css/app.css',
  'js/marke.js', 'js/geruest.js', 'js/store.js', 'js/regeln.js', 'js/name.js', 'js/verlauf.js', 'js/ablauf.js', 'js/seiten.js', 'js/app.js', 'js/zurueck.js', 'js/splash.js',
  'daten/uebungen.js', 'daten/einheiten.js',
  'img/icon-192.png', 'img/icon-512.png', 'img/icon-maskable-512.png',
];

// Bilder liegen in einem eigenen Speicher, der Updates überdauert. Neu geladen wird nur, was sich geändert hat.
const BILDLAGER = 'cavefitbilder';
const BILDER = {
  // BILDER-ANFANG (scripts/bilder_uebernehmen.py schreibt diese Liste neu)
  'armkreisen-frau.jpg': '4ca9fa88',
  'atmen-frau.jpg': 'b8c9cc75',
  'ausfallschritt-frau.jpg': '3603024d',
  'baum-frau.jpg': '345320b7',
  'beinheben-frau.jpg': 'e4055102',
  'beinheben-seit-frau.jpg': 'bdcadfca',
  'boxen-frau.jpg': '1f347500',
  'bruecke-frau.jpg': '3748bcbf',
  'crunch-frau.jpg': 'f770c535',
  'dehn-brust-frau.jpg': '12be0a26',
  'dehn-hinten-frau.jpg': 'ea0f624d',
  'dehn-huefte-frau.jpg': 'dfd13c7f',
  'dehn-po-frau.jpg': 'a60ffd30',
  'dehn-ruecken-frau.jpg': 'bb91bf04',
  'dehn-schulter-frau.jpg': 'a7e15987',
  'dehn-seite-frau.jpg': '271a5586',
  'dehn-vorne-frau.jpg': '9a1d8ebd',
  'dehn-waden-frau.jpg': '547fde6b',
  'dips-frau.jpg': '6249dc7d',
  'hampelmann-frau.jpg': '48e87abe',
  'hund-frau.jpg': '54d58801',
  'kaefer-frau.jpg': '5e8cf599',
  'katze-frau.jpg': '5f88a465',
  'katze-mann.jpg': '2ca9cbad',
  'kind-frau.jpg': '99f29e8c',
  'kniebeuge-frau.jpg': '45a45353',
  'kniebeuge-frau2.jpg': 'd6bf56bf',
  'kniebeuge-mann.jpg': '147b5c64',
  'kniebeuge-mann2.jpg': 'b375215d',
  'liegestuetz-frau.jpg': '2cbc6834',
  'marschieren-frau.jpg': 'b71b1b75',
  'nacken-frau.jpg': '29305e6b',
  'plank-frau.jpg': '4de119d3',
  'plank-saege-frau.jpg': '8071165d',
  'seitstuetz-frau.jpg': 'ba4d86d8',
  'situps-frau.jpg': '325b129d',
  'superman-frau.jpg': 'c84229c6',
  'treppe-frau.jpg': '9f2eefc2',
  'vierfuessler-frau.jpg': '8871a935',
  'wadenheben-frau.jpg': 'b6f27144',
  'wandsitzen-frau.jpg': 'ec025992',
  // BILDER-ENDE
};
const BASIS = new URL('./', location).pathname;
const bildSchluessel = name => BASIS + 'img/uebungen/' + name + '?v=' + BILDER[name];

async function bildHolen(lager, name) {
  const antwort = await fetch('img/uebungen/' + name, { cache: 'reload' });
  if (antwort.status === 200) await lager.put(bildSchluessel(name), antwort.clone());
  return antwort;
}
async function bildAusLager(name) {
  const lager = await caches.open(BILDLAGER);
  return (await lager.match(bildSchluessel(name))) || bildHolen(lager, name);
}
async function alleBilderHolen() {
  const lager = await caches.open(BILDLAGER);
  for (const name of Object.keys(BILDER)) {
    // ein einzelner Fehlschlag hält das Update nicht auf, das Bild kommt beim nächsten Ansehen
    if (!(await lager.match(bildSchluessel(name)))) await bildHolen(lager, name).catch(() => {});
  }
}
async function alteBilderLoeschen() {
  const lager = await caches.open(BILDLAGER);
  const aktuell = new Set(Object.keys(BILDER).map(n => new URL(bildSchluessel(n), location).href));
  for (const anfrage of await lager.keys()) if (!aktuell.has(anfrage.url)) await lager.delete(anfrage);
}

self.addEventListener('install', e => {
  self.skipWaiting();
  // 'reload': beim Update nie alte Dateien aus dem Browser-Zwischenspeicher übernehmen.
  e.waitUntil(caches.open(LAGER)
    .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' }))))
    .then(alleBilderHolen));
});
// Nur eigene alte Speicher löschen: auf derselben Adresse liegen auch andere Apps.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(namen => Promise.all(namen.filter(n => n.startsWith('cavefit-') && n !== LAGER).map(n => caches.delete(n))))
  .then(alteBilderLoeschen)
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const bild = url.pathname.startsWith(BASIS + 'img/uebungen/') && url.pathname.split('/').pop();
  if (bild && BILDER[bild]) return e.respondWith(bildAusLager(bild));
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
