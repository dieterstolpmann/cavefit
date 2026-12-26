// Verbindung zur Android-App. Die App ist eine Hülle um diese Seite und bringt die Funktionen mit, die ein Browser nicht kann:
// Aufzeichnen bei gesperrtem Handy, Erinnerungen, Datei speichern, Bildschirm anlassen, Vorlesen.
// Im Browser ist huelleDa() falsch und alles hier bleibt ohne Wirkung.
const huelleDa = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.nativePromise);
const huelle = (methode, daten) => window.Capacitor.nativePromise('CaveFit', methode, daten || {});
const huelleStill = (methode, daten) => huelle(methode, daten).catch(e => console.warn('App-Funktion ' + methode, e));
const APK_DATEI = 'https://github.com/dieterstolpmann/cavefit/releases/latest/download/CAVEfit.apk';
const apkVersion = () => (/CAVEfit-Android\/([\d.]+)/.exec(navigator.userAgent) || [])[1] || '';
const apkAngebot = () => huelleDa() || /Android/i.test(navigator.userAgent);

function apkZeile() {
  if (!apkAngebot()) return '';
  return karte(zeile('apk', 'laden', huelleDa() ? 'Deine Android-App' : 'Android-App installieren',
    huelleDa() ? (apkVersion() ? 'Version ' + apkVersion() + ', neue' : 'Neue') + ' Fassung laden' : 'Mit Erinnerungen und Aufzeichnung bei gesperrtem Handy'));
}
function apkSeite() {
  const laden = '<div class="knoepfe"><a class="gross knopflink" href="' + APK_DATEI + '" target="_blank" rel="noopener">' + (huelleDa() ? 'Neueste Fassung laden' : 'App herunterladen') + '</a></div>';
  if (huelleDa()) {
    return ['Android-App', apkVersion() ? 'Version ' + apkVersion() : 'Installiert', karte(text('<p>Neue Übungen, Bilder und die Oberfläche kommen von selbst, dafür musst du nichts tun.</p>'
      + '<p>Eine neue Fassung der App brauchst du nur, wenn es neue Android-Funktionen gibt.</p>')) + laden];
  }
  return ['Android-App', 'Für Android-Handys', karte(text('<p><b>Die App kann zusätzlich:</b></p><ul><li>an deine Trainingstage erinnern</li><li>Touren auch bei gesperrtem Handy aufzeichnen</li></ul>'))
    + ab('So geht es') + karte(text('<ol><li><b>Zuerst deine Daten sichern</b> (Menü, „Daten sichern und laden“). Die App fängt leer an.</li>'
      + '<li>„App herunterladen“ antippen und die Datei <b>CAVEfit.apk</b> öffnen.</li>'
      + '<li>Android fragt, ob dein Browser Apps installieren darf: einmal erlauben. Meldet Play Protect eine unbekannte App, wähle „Trotzdem installieren“.</li>'
      + '<li>In der App unter „Daten sichern und laden“ die gesicherte Datei laden.</li></ol>')) + laden
    + karte(text('<p><small>Die App kommt nicht aus dem Play Store, sondern direkt von der Seite dieses Projekts auf GitHub.</small></p>'))];
}
