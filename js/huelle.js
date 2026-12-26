// Verbindung zur Android-App. Die App ist eine Hülle um diese Seite und bringt die Funktionen mit, die ein Browser nicht kann:
// Aufzeichnen bei gesperrtem Handy, Erinnerungen, Datei speichern, Bildschirm anlassen, Vorlesen.
// Im Browser ist huelleDa() falsch und alles hier bleibt ohne Wirkung.
const huelleDa = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.nativePromise);
const huelle = (methode, daten) => window.Capacitor.nativePromise('CaveFit', methode, daten || {});
const huelleStill = (methode, daten) => huelle(methode, daten).catch(e => console.warn('App-Funktion ' + methode, e));
const APK_DATEI = 'https://github.com/dieterstolpmann/cavefit/releases/latest/download/CAVEfit.apk';
const apkVersion = () => (/CAVEfit-Android\/([\d.]+)/.exec(navigator.userAgent) || [])[1] || '';
const apkAngebot = () => huelleDa() || /Android/i.test(navigator.userAgent);
// Fußzeile und Startbild: im Browser nur die Seitenversion, in der App zusätzlich die Fassung der App („App 1.0“)
const versionText = () => 'v' + MARKE.version + (apkVersion() ? ' · App ' + apkVersion() : '');

// Gibt es eine neuere Android-App? Ihre Nummer steht im GitHub-Release „android-<Nummer>“. Gefragt wird nur in der App
// und höchstens einmal am Tag; ohne Netz passiert nichts.
const APK_PRUEFUNG = 'cavefit.apkPruefung'; // nur für dieses Gerät: { geprueft, neu, spaeter }
const APK_TAG = 24 * 3600 * 1000;
function apkLesen() { try { return JSON.parse(localStorage.getItem(APK_PRUEFUNG)) || {}; } catch (f) { return {}; } }
function apkMerken(teil) { try { localStorage.setItem(APK_PRUEFUNG, JSON.stringify(Object.assign(apkLesen(), teil))); } catch (f) { /* Speicher voll */ } }
// ist a neuer als b? „1.10“ ist neuer als „1.9“
function apkNeuer(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
// die neuere Nummer, sonst ''
function apkNeu() {
  const neu = apkLesen().neu;
  return huelleDa() && apkVersion() && neu && apkNeuer(neu, apkVersion()) ? neu : '';
}
async function apkPruefen() {
  if (!huelleDa() || Date.now() - (apkLesen().geprueft || 0) < APK_TAG) return;
  try {
    const antwort = await fetch('https://api.github.com/repos/dieterstolpmann/cavefit/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
    if (!antwort.ok) return;
    const nummer = (/^android-(\d+(?:\.\d+)?)$/.exec((await antwort.json()).tag_name) || [])[1] || '';
    apkMerken({ geprueft: Date.now(), neu: nummer });
    if (apkNeu() && (ort.seite === 'heute' || ort.seite === 'menue')) zeichne();
  } catch (f) { /* ohne Netz: später wieder */ }
}
// Hinweis auf „Heute“, mit „Später“ drei Tage Ruhe
function apkHinweis() {
  if (!apkNeu() || Date.now() < (apkLesen().spaeter || 0)) return '';
  return karte(zeile('apk', 'laden', 'Neue Fassung der App: ' + apkNeu(), 'Hier antippen zum Laden')
    + '<div class="text"><button type="button" class="neben" data-a="apk-spaeter">Später erinnern</button></div>');
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-a="apk-spaeter"]')) return;
  apkMerken({ spaeter: Date.now() + 3 * APK_TAG });
  zeichne();
});
window.addEventListener('load', apkPruefen);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') apkPruefen(); });

// Gibt es eine neuere Android-App? Ihre Nummer steht im GitHub-Release „android-<Nummer>“. Gefragt wird nur in der App
// und höchstens einmal am Tag; ohne Netz passiert nichts.
const APK_PRUEFUNG = 'cavefit.apkPruefung'; // nur für dieses Gerät: { geprueft, neu, spaeter }
const APK_TAG = 24 * 3600 * 1000;
function apkLesen() { try { return JSON.parse(localStorage.getItem(APK_PRUEFUNG)) || {}; } catch (f) { return {}; } }
function apkMerken(teil) { try { localStorage.setItem(APK_PRUEFUNG, JSON.stringify(Object.assign(apkLesen(), teil))); } catch (f) { /* Speicher voll */ } }
// ist a neuer als b? „1.10“ ist neuer als „1.9“
function apkNeuer(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
// die neuere Nummer, sonst ''
function apkNeu() {
  const neu = apkLesen().neu;
  return huelleDa() && apkVersion() && neu && apkNeuer(neu, apkVersion()) ? neu : '';
}
async function apkPruefen() {
  if (!huelleDa() || Date.now() - (apkLesen().geprueft || 0) < APK_TAG) return;
  try {
    const antwort = await fetch('https://api.github.com/repos/dieterstolpmann/cavefit/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
    if (!antwort.ok) return;
    const nummer = (/^android-(\d+(?:\.\d+)?)$/.exec((await antwort.json()).tag_name) || [])[1] || '';
    apkMerken({ geprueft: Date.now(), neu: nummer });
    if (apkNeu() && (ort.seite === 'heute' || ort.seite === 'menue')) zeichne();
  } catch (f) { /* ohne Netz: später wieder */ }
}
// Hinweis auf „Heute“, mit „Später“ drei Tage Ruhe
function apkHinweis() {
  if (!apkNeu() || Date.now() < (apkLesen().spaeter || 0)) return '';
  return karte(zeile('apk', 'laden', 'Neue Fassung der App: ' + apkNeu(), 'Hier antippen zum Laden')
    + '<div class="text"><button type="button" class="neben" data-a="apk-spaeter">Später erinnern</button></div>');
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-a="apk-spaeter"]')) return;
  apkMerken({ spaeter: Date.now() + 3 * APK_TAG });
  zeichne();
});
window.addEventListener('load', apkPruefen);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') apkPruefen(); });

function apkZeile() {
  if (!apkAngebot()) return '';
  return karte(zeile('apk', 'laden', huelleDa() ? 'Deine Android-App' : 'Android-App installieren',
    huelleDa() ? (apkNeu() ? 'Neue Fassung ' + apkNeu() + ' ist da' : (apkVersion() ? 'Version ' + apkVersion() + ', neue' : 'Neue') + ' Fassung laden') : 'Mit Erinnerungen und Aufzeichnung bei gesperrtem Handy'));
}
function apkSeite() {
  const laden = '<div class="knoepfe"><a class="gross knopflink" href="' + APK_DATEI + '" target="_blank" rel="noopener">' + (huelleDa() ? 'Neueste Fassung laden' : 'App herunterladen') + '</a></div>';
  if (huelleDa()) {
    return ['Android-App', apkVersion() ? 'Version ' + apkVersion() : 'Installiert', (apkNeu() ? karte(text('<p><b>Neue Fassung ' + apkNeu() + ' ist da.</b> Antippen, herunterladen und über die alte installieren. Deine Daten bleiben erhalten.</p>')) : '') + karte(text('<p>Neue Übungen, Bilder und die Oberfläche kommen von selbst, dafür musst du nichts tun.</p>'
      + '<p>Eine neue Fassung der App brauchst du nur, wenn es neue Android-Funktionen gibt.</p>')) + laden];
  }
  return ['Android-App', 'Für Android-Handys', karte(text('<p><b>Die App kann zusätzlich:</b></p><ul><li>an deine Trainingstage erinnern</li><li>Touren auch bei gesperrtem Handy aufzeichnen</li></ul>'))
    + ab('So geht es') + karte(text('<ol><li><b>Zuerst deine Daten sichern</b> (Menü, „Daten sichern und laden“). Die App fängt leer an.</li>'
      + '<li>„App herunterladen“ antippen und die Datei <b>CAVEfit.apk</b> öffnen.</li>'
      + '<li>Android fragt, ob dein Browser Apps installieren darf: einmal erlauben. Meldet Play Protect eine unbekannte App, wähle „Trotzdem installieren“.</li>'
      + '<li>In der App unter „Daten sichern und laden“ die gesicherte Datei laden.</li></ol>')) + laden
    + karte(text('<p><small>Die App kommt nicht aus dem Play Store, sondern direkt von der Seite dieses Projekts auf GitHub.</small></p>'))];
}
