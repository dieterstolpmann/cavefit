// Hält die App selbst offline bereit. Netz geht immer vor, der Speicher ist nur der Ersatz.
const LAGER = 'cavefit-051';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'THIRD-PARTY-NOTICES.txt', 'firebase-regeln-vorlage.txt',
  'css/geruest.css', 'css/app.css', 'css/gross.css',
  'js/marke.js', 'js/testmodus.js', 'js/geruest.js', 'js/store.js', 'js/regeln.js', 'js/name.js', 'js/verlauf.js', 'js/ablauf.js', 'js/zaehlen.js', 'js/seiten.js', 'js/folgen.js', 'js/videowahl.js', 'js/wischen.js', 'js/pruefen.js', 'js/huelle.js', 'js/aktivitaet.js', 'js/tour.js', 'js/eintragen.js', 'js/fortschritt.js', 'js/erinnerung.js', 'js/sync.js', 'js/app.js', 'js/meldung.js', 'js/zurueck.js', 'js/splash.js',
  'daten/uebungen.js', 'daten/einheiten.js', 'daten/videos.js',
  'img/icon-192.png', 'img/icon-512.png', 'img/icon-maskable-512.png',
  'img/icon-web-192.png', 'img/icon-web-512.png', 'img/icon-web-maskable-512.png',
];

// Bilder liegen in einem eigenen Speicher, der Updates überdauert. Neu geladen wird nur, was sich geändert hat.
const BILDLAGER = 'cavefitbilder';
const BILDER = {
  // BILDER-ANFANG (scripts/bilder_uebernehmen.py schreibt diese Liste neu)
  'armkreisen-frau.jpg': '4ca9fa88',
  'armkreisen-frau2.jpg': 'a1a1eb8b',
  'armkreisen-mann.jpg': '9d662926',
  'armkreisen-mann2.jpg': '8c5250e3',
  'atmen-frau.jpg': 'b8c9cc75',
  'atmen-frau2.jpg': 'a6b93640',
  'atmen-mann.jpg': '3a74d7a5',
  'atmen-mann2.jpg': '17f1d1e5',
  'ausfallschritt-frau.jpg': '3603024d',
  'ausfallschritt-frau2.jpg': 'b3568405',
  'ausfallschritt-mann.jpg': 'caeb436d',
  'ausfallschritt-mann2.jpg': '5cfc3809',
  'baum-frau.jpg': '345320b7',
  'baum-frau2.jpg': '91bc62f9',
  'baum-mann.jpg': 'de7644ff',
  'baum-mann2.jpg': '3ec9760c',
  'beinheben-frau.jpg': 'e4055102',
  'beinheben-frau2.jpg': '8d8f0233',
  'beinheben-mann.jpg': '7a53f8f0',
  'beinheben-mann2.jpg': 'c861b509',
  'beinheben-seit-frau.jpg': 'bdcadfca',
  'beinheben-seit-frau2.jpg': 'e74f5c24',
  'beinheben-seit-mann.jpg': '44d6c2d2',
  'beinheben-seit-mann2.jpg': 'f646feca',
  'boxen-frau.jpg': '1f347500',
  'boxen-frau2.jpg': 'ee508e65',
  'boxen-mann.jpg': '28c74c0e',
  'boxen-mann2.jpg': 'b8c07502',
  'bruecke-frau.jpg': '3748bcbf',
  'bruecke-frau2.jpg': '6191258b',
  'bruecke-mann.jpg': '2d44eb02',
  'bruecke-mann2.jpg': '5ade131c',
  'crunch-frau.jpg': 'f770c535',
  'crunch-frau2.jpg': 'b7b4dd56',
  'crunch-mann.jpg': '2a83301d',
  'crunch-mann2.jpg': '66ade95e',
  'dehn-brust-frau.jpg': '12be0a26',
  'dehn-brust-frau2.jpg': '4beb60bf',
  'dehn-brust-mann.jpg': 'af681e2f',
  'dehn-brust-mann2.jpg': '540314a3',
  'dehn-hinten-frau.jpg': 'ea0f624d',
  'dehn-hinten-frau2.jpg': '8b2fe161',
  'dehn-hinten-mann.jpg': '578b764a',
  'dehn-hinten-mann2.jpg': '3ae2a138',
  'dehn-huefte-frau.jpg': 'dfd13c7f',
  'dehn-huefte-frau2.jpg': 'b00318f2',
  'dehn-huefte-mann.jpg': '7a6a7495',
  'dehn-huefte-mann2.jpg': '1a51f0aa',
  'dehn-po-frau.jpg': 'a60ffd30',
  'dehn-po-frau2.jpg': '497f40fc',
  'dehn-po-mann.jpg': 'b5aaeb39',
  'dehn-po-mann2.jpg': 'e6969292',
  'dehn-ruecken-frau.jpg': 'bb91bf04',
  'dehn-ruecken-frau2.jpg': '803197b5',
  'dehn-ruecken-mann.jpg': 'e0aecd43',
  'dehn-ruecken-mann2.jpg': 'e98f903d',
  'dehn-schulter-frau.jpg': 'a7e15987',
  'dehn-schulter-frau2.jpg': '24aaaa27',
  'dehn-schulter-mann.jpg': '9cc84f21',
  'dehn-schulter-mann2.jpg': '44975844',
  'dehn-seite-frau.jpg': '271a5586',
  'dehn-seite-frau2.jpg': 'ea17c5e4',
  'dehn-seite-mann.jpg': '3719fab3',
  'dehn-seite-mann2.jpg': 'e5ea642d',
  'dehn-vorne-frau.jpg': '9a1d8ebd',
  'dehn-vorne-frau2.jpg': 'e25f96e1',
  'dehn-vorne-mann.jpg': '7c7a5468',
  'dehn-vorne-mann2.jpg': 'aa1b3506',
  'dehn-waden-frau.jpg': '547fde6b',
  'dehn-waden-frau2.jpg': '2f577714',
  'dehn-waden-mann.jpg': '0a41f8b1',
  'dehn-waden-mann2.jpg': '3d5235e5',
  'dips-frau.jpg': '6249dc7d',
  'dips-frau2.jpg': '1a5e44a3',
  'dips-mann.jpg': '90a0a6ec',
  'dips-mann2.jpg': '54b2e241',
  'hampelmann-frau.jpg': '48e87abe',
  'hampelmann-frau2.jpg': '38c1ce19',
  'hampelmann-mann.jpg': 'f2ef3bd8',
  'hampelmann-mann2.jpg': '2a0664ae',
  'hund-frau.jpg': '54d58801',
  'hund-frau2.jpg': 'eeff013d',
  'hund-mann.jpg': '3032403d',
  'hund-mann2.jpg': '5131ff03',
  'kaefer-frau.jpg': '5e8cf599',
  'kaefer-frau2.jpg': '90f2b62d',
  'kaefer-mann.jpg': '0442c26c',
  'kaefer-mann2.jpg': 'b008d9e8',
  'katze-frau.jpg': '5f88a465',
  'katze-frau2.jpg': '5dfe804c',
  'katze-mann.jpg': '2ca9cbad',
  'katze-mann2.jpg': '901cc91d',
  'kind-frau.jpg': '99f29e8c',
  'kind-frau2.jpg': 'ae2927ab',
  'kind-mann.jpg': 'ccbcbdde',
  'kind-mann2.jpg': '98d00b13',
  'kniebeuge-frau.jpg': '45a45353',
  'kniebeuge-frau2.jpg': 'd6bf56bf',
  'kniebeuge-mann.jpg': '147b5c64',
  'kniebeuge-mann2.jpg': 'b375215d',
  'liegestuetz-frau.jpg': '2cbc6834',
  'liegestuetz-frau2.jpg': '8fc4ab5a',
  'liegestuetz-mann.jpg': 'cfc2bdee',
  'liegestuetz-mann2.jpg': '3c442d71',
  'marschieren-frau.jpg': 'b71b1b75',
  'marschieren-frau2.jpg': '111a45fe',
  'marschieren-mann.jpg': '440aa68d',
  'marschieren-mann2.jpg': 'e8f2ac8d',
  'nacken-frau.jpg': '29305e6b',
  'nacken-frau2.jpg': '81484134',
  'nacken-mann.jpg': 'b4cffd48',
  'nacken-mann2.jpg': '3fe470ef',
  'pause-angezogen-frau.jpg': '158806e8',
  'pause-angezogen-frau2.jpg': '8514c39f',
  'pause-angezogen-mann.jpg': 'bcba180a',
  'pause-angezogen-mann2.jpg': '5c024293',
  'pause-frau.jpg': 'c8096e6d',
  'pause-frau2.jpg': 'c191656b',
  'pause-knien-frau.jpg': 'ca7fdfb3',
  'pause-knien-frau2.jpg': 'fb8f4248',
  'pause-knien-mann.jpg': '033fdda6',
  'pause-knien-mann2.jpg': 'fe8cd6dc',
  'pause-liegen-frau.jpg': 'b9747d16',
  'pause-liegen-frau2.jpg': '950d6dfa',
  'pause-liegen-mann.jpg': '8d1cb496',
  'pause-liegen-mann2.jpg': 'db331d03',
  'pause-mann.jpg': '43c2055e',
  'pause-mann2.jpg': '6ac8b98d',
  'pause-sitzen-frau.jpg': '0d7df371',
  'pause-sitzen-frau2.jpg': '98b3c3da',
  'pause-sitzen-mann.jpg': '94aa62cc',
  'pause-sitzen-mann2.jpg': '2a57977c',
  'plank-frau.jpg': '4de119d3',
  'plank-frau2.jpg': 'e770655b',
  'plank-mann.jpg': 'ec1a9f66',
  'plank-mann2.jpg': '5ced8767',
  'plank-saege-frau.jpg': '8071165d',
  'plank-saege-frau2.jpg': 'ec055d50',
  'plank-saege-mann.jpg': '72340856',
  'plank-saege-mann2.jpg': 'e35e9733',
  'seitstuetz-frau.jpg': 'ba4d86d8',
  'seitstuetz-frau2.jpg': '0dce591e',
  'seitstuetz-mann.jpg': '076edd88',
  'seitstuetz-mann2.jpg': 'b9b9dea3',
  'situps-frau.jpg': '325b129d',
  'situps-frau2.jpg': 'b9746997',
  'situps-mann.jpg': '78575856',
  'situps-mann2.jpg': '8b6142bf',
  'superman-frau.jpg': 'c84229c6',
  'superman-frau2.jpg': 'ae40837b',
  'superman-mann.jpg': '6a30ba80',
  'superman-mann2.jpg': '2a21e0d2',
  'tour-ebike-frau.jpg': '11bb3c1e',
  'tour-ebike-frau2.jpg': 'e9f91d26',
  'tour-ebike-mann.jpg': '16963d66',
  'tour-ebike-mann2.jpg': 'cd0940d6',
  'tour-rad-frau.jpg': 'a3d69e5c',
  'tour-rad-frau2.jpg': 'ba7091b9',
  'tour-rad-mann.jpg': '2663874c',
  'tour-rad-mann2.jpg': '518875d9',
  'tour-spazieren-frau.jpg': '7bf221fb',
  'tour-spazieren-frau2.jpg': '846b998f',
  'tour-spazieren-mann.jpg': '1738a3c3',
  'tour-spazieren-mann2.jpg': '1b7dd112',
  'tour-wandern-frau.jpg': 'af1295e5',
  'tour-wandern-frau2.jpg': '6c00a571',
  'tour-wandern-mann.jpg': '89dde944',
  'tour-wandern-mann2.jpg': '9b8aacbb',
  'treppe-frau.jpg': '9f2eefc2',
  'treppe-frau2.jpg': '2ed27d7e',
  'treppe-mann.jpg': '0af401f1',
  'treppe-mann2.jpg': '42752692',
  'vierfuessler-frau.jpg': '8871a935',
  'vierfuessler-frau2.jpg': '1e574c0e',
  'vierfuessler-mann.jpg': '7b9e7f6d',
  'vierfuessler-mann2.jpg': 'cd6acec0',
  'wadenheben-frau.jpg': 'b6f27144',
  'wadenheben-frau2.jpg': '06ff3a11',
  'wadenheben-mann.jpg': '55893483',
  'wadenheben-mann2.jpg': '69bf6c93',
  'wandsitzen-frau.jpg': '5d2c1479',
  'wandsitzen-frau2.jpg': 'b4a162f5',
  'wandsitzen-mann.jpg': 'c19a645f',
  'wandsitzen-mann2.jpg': '0cd971e2',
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
    .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))
      // Die Firebase-Angaben sind optional (eigene Kopie ohne Datei): fehlt sie, bricht die Installation nicht ab
      .then(() => c.add(new Request('js/firebase-config.js', { cache: 'reload' })).catch(() => {})))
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
