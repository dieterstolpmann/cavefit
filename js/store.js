// Alle Daten bleiben auf diesem Gerät (Browser-Speicher, Schlüssel „cavefit.daten“). Kein Konto, nichts wird hochgeladen.
// Verlaufseinträge bekommen eine Kennung (id): neue zufällig, alte aus Datum, Einheit, Werten und Reihenfolge (ohne Zufall),
// damit dieselbe Einheit nach Sicherung und Wiederherstellung nicht doppelt auftaucht.
function neueKennung() { return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function verlaufKennungen(liste) {
  const zaehl = {};
  return liste.map(e => {
    if (e.id) return e;
    const schluessel = [e.datum, e.einheit, e.sekunden, e.stimmung, e.urteil].join('|');
    zaehl[schluessel] = (zaehl[schluessel] || 0) + 1;
    return Object.assign({}, e, { id: 'alt-' + schluessel + '#' + zaehl[schluessel] });
  });
}
// Zwei Verlaufslisten zusammenführen: ohne Dubletten (nach id), nach Datum sortiert, gleiche Tage in ihrer Reihenfolge
function verlaufZusammen(a, b) {
  const gesehen = new Set(), liste = [];
  [...a, ...b].forEach(e => { if (!gesehen.has(e.id)) { gesehen.add(e.id); liste.push(e); } });
  return liste.sort((x, y) => (x.datum < y.datum ? -1 : x.datum > y.datum ? 1 : 0));
}
// Lässt sich nicht speichern (voll oder gesperrt), muss das zu sehen sein, sonst gehen Einträge still verloren
function speicherFehler() {
  if (document.getElementById('speicherfehler') || !document.body) return;
  const kasten = document.createElement('div');
  kasten.id = 'speicherfehler';
  kasten.className = 'speicherfehler';
  kasten.setAttribute('role', 'alert');
  kasten.textContent = 'Speichern geht gerade nicht (Speicher voll oder gesperrt). Sichere deine Daten: Menü, „Daten sichern und laden“. Tippen schließt den Hinweis.';
  kasten.addEventListener('click', () => kasten.remove());
  document.body.appendChild(kasten);
}
// Name: ohne Steuerzeichen, höchstens 30 Zeichen
function saubererName(x) { return String(x).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 30); }

(function () {
  const SCHLUESSEL = 'cavefit.daten';
  const vorgabe = () => ({
    einstellungen: { dauer: 10, ziel: 3, trainingstage: [0, 2, 4], pause: 10, satzpause: 10, erholung: 10, zaehlweise: 'tippen', aufwaermen: true,
      ton: true, tonLos: true, tonPause: true, tonEnde: true, tonZaehl: true, ansage: false, feuerwerk: true, wach: true, startbild: true, youtube: true, figur: 'frau', meiden: [], ignoriert: [], name: '', nameGefragt: false,
      lautstaerke: 60, trainingsziel: 'keins', maxUebungen: 5, belastung: { knien: 'ok', springen: 'ok', haende: 'ok', fuss: 'ok', einbein: 'ok', hocke: 'ok' }, belastungGefragt: false, favoriten: [] },
    verlauf: [],    // { id, datum, einheit, sekunden, stimmung, urteil, uebungen: [{ id, wert }] }
    archiv: [],     // Verlauf aus der Zeit vor dem Zurücksetzen (wiederherstellbar), gleiche Form wie verlauf
    plan: {},       // Tag 0 (Montag) bis 6 (Sonntag): { art: 'ue' | 'video', video, liste: [{ id, wert, pause, runden }] }
    eigene: [],     // { id, name, art, artText, notiz }
    befinden: { datum: '', werte: {} },
    anpassung: {},  // je Übung: { n, saetze, vor, wert, pause, ende }
    folgen: [],     // eigene Sequenzen: { id, name, liste: [Übungs-id] }
    folgeWahl: '',  // Sequenz für „Heute“, leer = Standard, „@video“ = YouTube
    videoWeg: [],   // ausgeblendete oder wieder gezeigte Videos: { id, aus, am }
    videoEigene: [], // selbst hinzugefügte Videos: { id, g, titel, kanal, min, am }
    videoTag: null, // zuletzt geöffnetes Video: { datum, id }
    stufen: {},     // Übungs-id: 0 leicht, 1 normal, 2 schwer
    tour: { ziel: {}, rad: 'bio' }, // Aktivität: Zielminuten je Art, Fahrrad oder E-Bike
    werteSnap: null // Stand vor „Alle Werte auf Standard“ (zum Rückgängigmachen): { anpassung, stufen, einmal, einst }
  });
  let daten = vorgabe();
  try {
    const gespeichert = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (gespeichert && typeof gespeichert === 'object') {
      daten = Object.assign(vorgabe(), gespeichert);
      daten.einstellungen = Object.assign(vorgabe().einstellungen, gespeichert.einstellungen || {});
    }
  } catch (e) { /* kein Speicher oder beschädigt: mit Vorgaben starten */ }
  daten.verlauf = verlaufKennungen(Array.isArray(daten.verlauf) ? daten.verlauf : []);
  daten.archiv = verlaufKennungen(Array.isArray(daten.archiv) ? daten.archiv : []);

  window.store = {
    daten,
    sichern() {
      try { localStorage.setItem(SCHLUESSEL, JSON.stringify(store.daten)); } catch (e) { speicherFehler(); }
    },
    vorgabe
  };
})();
