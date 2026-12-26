// Weg aufzeichnen und der abgedunkelte Bildschirm für die Tasche. Der Standort bleibt auf diesem Gerät.
// Im Browser läuft das nur, solange die App vorne offen ist. In der Android-App zeichnet ein Dienst auch bei gesperrtem
// Handy auf; die Seite holt sich die Punkte ab (dienstStarten, huellePunkteHolen).
let ortungStop = null, tourSperre = null, ortGuete = '', tourUhr = 0, verstecktSeit = 0;

function ortungStarten(da, fehler) {
  if (!navigator.geolocation) { fehler({ code: 2 }); return () => {}; }
  const nummer = navigator.geolocation.watchPosition(da, fehler, { enableHighAccuracy: true, maximumAge: 0 });
  return () => navigator.geolocation.clearWatch(nummer);
}
async function standortErlaubt() {
  try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch (e) { return false; }
}
// Entfernung zweier Punkte [Breite, Länge] in Metern
function meterZwischen(a, b) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function punktNehmen(pos) {
  const t = tourOffen();
  if (!t || !t.weg || t.pausiert) return;
  delete t.verboten;
  punktDazu(t, pos.coords, Date.now());
  tourMerken(t);
  tourTakt();
}
// Eine Position in die laufende Tour einrechnen (jetzt = wann sie gemessen wurde)
function punktDazu(t, c, jetzt) {
  ortGuete = c.accuracy <= 20 ? 'gut' : c.accuracy <= 40 ? 'mäßig' : 'schwach';
  t.zuletztDa = jetzt;
  if (c.accuracy > 40) return; // zu ungenau, das würde Strecke dazuerfinden
  const hier = [Math.round(c.latitude * 1e5) / 1e5, Math.round(c.longitude * 1e5) / 1e5];
  const vorher = t.punkte[t.punkte.length - 1];
  if (!vorher) t.punkte.push([hier[0], hier[1], 0]);
  else {
    const m = meterZwischen(vorher, hier), dt = Math.max(1, (jetzt - (t.punktAm || jetzt)) / 1000);
    // Wackeln im Stand zählt nicht, unmögliche Sprünge auch nicht
    if (m < Math.max(10, c.accuracy / 2) || (!t.neu && m / dt > 30)) return;
    // nach einer Pause zählt der Weg dazwischen nicht, nach einer Unterbrechung nur als Luftlinie
    if (!t.neu) { t.m += m; if (m / dt > .4 && !t.riss) t.bewegt += dt; }
    t.punkte.push([hier[0], hier[1], t.neu || t.riss ? 1 : 0]);
  }
  t.neu = false;
  t.riss = false;
  t.punktAm = jetzt;
  // Höhe: GPS schwankt stark, deshalb erst ab 8 m Unterschied
  if (typeof c.altitude === 'number' && !(c.altitudeAccuracy > 25)) {
    if (typeof t.hoehe !== 'number') t.hoehe = c.altitude;
    else if (c.altitude - t.hoehe >= 8) { t.hoch += c.altitude - t.hoehe; t.hoehe = c.altitude; }
    else if (t.hoehe - c.altitude >= 8) t.hoehe = c.altitude;
  }
}

// ---------- Android-App: Aufzeichnung durch den Dienst ----------
let dienstUhr = 0, holtGerade = null;
async function dienstStarten() {
  const t = tourOffen();
  if (!t || !t.weg) return;
  try {
    await huelle(t.dienst ? 'tourWeiter' : 'tourStart', { titel: tourName(t) });
    const n = tourOffen();
    if (!n || n.start !== t.start) return void huelleStill('tourLeeren'); // inzwischen verworfen
    n.dienst = true;
    delete n.verboten;
    tourMerken(n);
    if (n.pausiert) huelleStill('tourPause');
  } catch (e) {
    const n = tourOffen();
    if (!n) return;
    n.verboten = true;
    tourMerken(n);
    console.warn('Aufzeichnung', e);
  }
  tourTakt();
}
function huellePunkteHolen() {
  return holtGerade || (holtGerade = punkteHolen().finally(() => { holtGerade = null; }));
}
async function punkteHolen() {
  for (;;) {
    let t = tourOffen();
    if (!t || !t.weg || !t.dienst) return;
    const a = await huelle('tourPunkte', { ab: t.nr || 0 }), punkte = a.punkte || [];
    t = tourOffen();
    if (!t || !t.weg) return;
    punkte.forEach(q => {
      if (q.n <= (t.nr || 0)) return;
      t.nr = q.n;
      punktDazu(t, { latitude: q.lat, longitude: q.lon, accuracy: q.genau, altitude: q.hoehe, altitudeAccuracy: q.hoeheGenau }, q.t);
    });
    tourMerken(t);
    if (punkte.length < 5000) {
      if (!a.laeuft && !t.pausiert && !t.verboten) dienstStarten(); // vom System beendet: wieder aufnehmen
      return;
    }
  }
}
function ortungFehler(f) {
  const t = tourOffen();
  if (!t) return;
  if (f && f.code === 1) { t.verboten = true; tourMerken(t); aufzeichnungAus(); }
  else ortGuete = '';
  tourTakt();
}
function tourOrtung(t) {
  if (t.verboten) return 'Standort nicht erlaubt, nur die Zeit läuft. Erlauben kannst du ihn in den Einstellungen ' + (huelleDa() ? 'des Handys unter „Apps“.' : 'des Browsers.');
  if (t.pausiert) return 'Aufzeichnung angehalten';
  const luecke = t.luecke >= 60000 ? ' · ' + Math.round(t.luecke / 60000) + ' Min unterbrochen' : '';
  return (ortGuete ? 'GPS ' + ortGuete : 'GPS sucht …') + luecke;
}

// Bildschirm anlassen, solange aufgezeichnet wird
async function tourWachHalten() {
  try {
    if (tourSperre || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    tourSperre = await navigator.wakeLock.request('screen');
    tourSperre.addEventListener('release', () => { tourSperre = null; });
    if (!ortungStop) tourWachLos();
  } catch (e) { tourSperre = null; }
}
function tourWachLos() { if (tourSperre) tourSperre.release().catch(() => {}); tourSperre = null; }

function aufzeichnungLaufen() {
  const t = tourOffen();
  if (!t || !t.weg || t.pausiert) return;
  if (huelleDa()) {
    if (dienstUhr) return;
    dienstStarten();
    dienstUhr = setInterval(() => { if (document.visibilityState === 'visible') huellePunkteHolen().then(tourTakt).catch(() => {}); }, 2000);
    return;
  }
  if (!ortungStop) ortungStop = ortungStarten(punktNehmen, ortungFehler);
  tourWachHalten();
}
// fertig = die Tour ist zu Ende, sonst nur angehalten
function aufzeichnungAus(fertig) {
  if (huelleDa()) {
    clearInterval(dienstUhr);
    dienstUhr = 0;
    huelleStill(fertig ? 'tourLeeren' : 'tourPause');
    ortGuete = '';
    return;
  }
  if (ortungStop) ortungStop();
  ortungStop = null;
  ortGuete = '';
  tourWachLos();
}
// Die App war weg (gesperrt, andere App, geschlossen): merken, dass ein Stück fehlt
function tourUnterbrochen(seit) {
  const t = tourOffen();
  if (huelleDa() || !t || !t.weg || t.pausiert || !seit || Date.now() - seit < 20000) return;
  t.luecke = (t.luecke || 0) + Date.now() - seit;
  t.riss = true;
  tourMerken(t);
}

// ---------- Abgedunkelter Bildschirm ----------
let tourSchirmEl = null, tourHalteUhr = 0, zeigeUhr = 0;
function tourSchirm() {
  const t = tourOffen();
  if (!t || tourSchirmEl) return;
  tourSchirmEl = document.createElement('div');
  tourSchirmEl.className = 'tourschirm';
  tourSchirmEl.innerHTML = '<p class="art">' + tourName(t) + '</p><b data-tour="zeit"></b><b data-tour="km"></b><p data-tour="ortung"></p>'
    + '<p class="hinweis">Berührungen werden ignoriert. Zum Bedienen lange drücken.</p>'
    + '<div class="knoepfe" hidden><button type="button" data-a="tour-pause"></button><button type="button" data-a="tour-ende">Beenden</button><button type="button" data-a="tour-schirm-zu">Zurück zur App</button></div>';
  const bedienen = () => {
    const k = tourSchirmEl.querySelector('.knoepfe');
    k.hidden = false;
    clearTimeout(zeigeUhr);
    zeigeUhr = setTimeout(() => { k.hidden = true; }, 8000);
  };
  const los = () => clearTimeout(tourHalteUhr);
  tourSchirmEl.addEventListener('pointerdown', () => { los(); tourHalteUhr = setTimeout(bedienen, 1200); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(art => tourSchirmEl.addEventListener(art, los));
  tourSchirmEl.addEventListener('contextmenu', e => e.preventDefault());
  document.body.appendChild(tourSchirmEl);
  if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  tourTakt();
}
function tourSchirmZu() {
  if (!tourSchirmEl) return;
  clearTimeout(tourHalteUhr);
  clearTimeout(zeigeUhr);
  tourSchirmEl.remove();
  tourSchirmEl = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

// Jede Sekunde nur die Zahlen erneuern, nicht die ganze Seite
function tourTakt() {
  const t = tourOffen();
  if (!t) return tourSchirmZu();
  const werte = { zeit: uhrText(tourDauerMs(t)), km: t.weg ? kmText((t.m || 0) / 1000) : '', ortung: t.weg ? tourOrtung(t) : '' };
  document.querySelectorAll('[data-tour]').forEach(el => { if (el.textContent !== werte[el.dataset.tour]) el.textContent = werte[el.dataset.tour]; });
  const pause = tourSchirmEl && tourSchirmEl.querySelector('[data-a="tour-pause"]');
  if (pause) pause.textContent = t.pausiert ? 'Weiter' : 'Pause';
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { verstecktSeit = Date.now(); return; }
  tourUnterbrochen(verstecktSeit);
  verstecktSeit = 0;
  if (ortungStop) tourWachHalten(); // die Sperre fällt beim Verlassen weg
  if (dienstUhr) huellePunkteHolen().then(tourTakt).catch(() => {});
  tourTakt();
});
window.addEventListener('pagehide', () => { const t = tourOffen(); if (t && t.weg) { t.zuletztDa = Date.now(); tourMerken(t); } });
// Nach dem Neuladen mitten in einer Aufzeichnung: weiter aufzeichnen
window.addEventListener('load', () => {
  const t = tourOffen();
  if (t && t.weg && !t.pausiert) { tourUnterbrochen(t.zuletztDa); aufzeichnungLaufen(); }
});
tourUhr = setInterval(() => { if (tourSchirmEl || document.querySelector('[data-tour]')) tourTakt(); }, 1000);
