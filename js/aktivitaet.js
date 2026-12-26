// Aktivitäten draußen: Spaziergang, Wanderung, Radtour. Starten, beenden, eintragen, ansehen.
// Die laufende Tour liegt nur auf diesem Gerät (übersteht das Schließen der App), der fertige Eintrag im Verlauf.
// Die Weglinie bleibt ebenfalls auf dem Gerät; in die Sicherungsdatei geht sie mit. Aufzeichnen: js/tour.js.
const TOUREN = {
  spazieren: { name: 'Spaziergang', minuten: [20, 30, 45, 60], ziel: 30, kmh: 4, nach: 'sitzen' },
  wandern: { name: 'Wanderung', minuten: [60, 90, 150, 240], ziel: 90, kmh: 4, nach: 'wandern', hm: true },
  rad: { name: 'Radtour', minuten: [30, 45, 90, 150], ziel: 45, kmh: 15, kmhE: 18, nach: 'rad', hm: true }
};
// Spontanes, das nicht auf Strecke geht; „Etwas anderes“ bekommt einen eigenen Namen
const SPONTAN = ['Gartenarbeit', 'Schwimmen', 'Tanzen', 'Treppensteigen', 'Hausarbeit', 'Holz und Handwerk', 'Schnee räumen', 'Yoga oder Kurs', 'Ballspiel', 'Physiotherapie'];
const DAUER_TIPPS = [10, 20, 30, 45, 60, 90, 120];
const ANSTRENGUNG = { leicht: 'Leicht', mittel: 'Mittel', stark: 'Anstrengend' };
const STUETZE = { wenig: 'Wenig', mittel: 'Mittel', viel: 'Viel' };
const TOUR_OFFEN = 'cavefit.tourOffen', TOUR_WEGE = 'cavefit.wege';

const tourWahl = () => S().tour || (S().tour = { ziel: {}, rad: 'bio' });
const tourZiel = art => (tourWahl().ziel || {})[art] || TOUREN[art].ziel;
const tourName = t => (t.art === 'sonst' ? t.name || 'Aktivität' : t.art === 'rad' && t.rad === 'e' ? 'E-Bike-Tour' : TOUREN[t.art].name);
const tourKennung = t => 'tour-' + (t.art === 'rad' ? (t.rad === 'e' ? 'ebike' : 'rad') : t.art);
const tourBild = (t, klasse) => (t.art === 'sonst' ? '<span class="klein eigen-kachel art-alltag">' + sym('aktiv', 22) + '</span>' : figurBild({ id: tourKennung(t), name: tourName(t) }, klasse || 'klein'));
const kmText = km => km.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' km';
const minText = min => (min < 60 ? min + ' Min' : Math.floor(min / 60) + ' Std' + (min % 60 ? ' ' + (min % 60) + ' Min' : ''));
const uhrText = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : String(Math.floor(s / 60))) + ':' + String(s % 60).padStart(2, '0'); };
// Körperstellen, die nach einer Tour Erholung brauchen (ein kurzer, leichter Spaziergang zählt nicht)
const tourZonen = e => (e.tour.art === 'sonst' ? (e.tour.anstrengung === 'stark' ? ['ruecken', 'schultern', 'oberschenkel'] : []) : e.tour.anstrengung === 'leicht' && e.sekunden < 3600 ? [] : e.tour.anstrengung || e.sekunden >= 3600 ? ['knie', 'oberschenkel', 'waden', 'huefte'] : []);

function tourOffen() {
  try { const t = JSON.parse(localStorage.getItem(TOUR_OFFEN)); return t && TOUREN[t.art] ? t : null; } catch (e) { return null; }
}
function tourMerken(t) {
  try { if (t) localStorage.setItem(TOUR_OFFEN, JSON.stringify(t)); else localStorage.removeItem(TOUR_OFFEN); } catch (e) { speicherFehler(); }
}
const tourDauerMs = t => (t.pausiert || Date.now()) - t.start - (t.pause || 0);
function wege() { try { return JSON.parse(localStorage.getItem(TOUR_WEGE)) || {}; } catch (e) { return {}; } }
// Höchstens 300 Punkte je Tour und die 100 neuesten Touren, der Speicher wird mit anderen Apps geteilt
function wegSichern(id, punkte) {
  if (!punkte || punkte.length < 2) return;
  const schritt = Math.ceil(punkte.length / 300), duenn = [];
  for (let i = 0; i < punkte.length; i += schritt) {
    const teil = punkte.slice(i, i + schritt);
    duenn.push([teil[0][0], teil[0][1], teil.some(p => p[2]) ? 1 : 0]);
  }
  duenn.push(punkte[punkte.length - 1]);
  const alle = wege();
  alle[id] = duenn;
  const ids = Object.keys(alle);
  ids.slice(0, Math.max(0, ids.length - 100)).forEach(k => delete alle[k]);
  try { localStorage.setItem(TOUR_WEGE, JSON.stringify(alle)); } catch (e) { /* dann ohne Weglinie */ }
}
// Weglinien aus einer geladenen Sicherung zu den vorhandenen dazunehmen
function wegeDazu(neu) {
  if (!neu || !Object.keys(neu).length) return;
  try { localStorage.setItem(TOUR_WEGE, JSON.stringify(Object.assign(wege(), neu))); } catch (e) { speicherFehler(); }
}
// Die Weglinie ohne Kartenhintergrund: so geht nichts an einen Kartendienst
function wegBild(punkte) {
  if (!punkte || punkte.length < 2) return '';
  const k = Math.cos(punkte[0][0] * Math.PI / 180);
  const x = punkte.map(p => p[1] * k), y = punkte.map(p => -p[0]);
  const links = Math.min(...x), oben = Math.min(...y), breit = Math.max(...x) - links, hoch = Math.max(...y) - oben;
  const mass = Math.min(280 / (breit || 1e-9), 180 / (hoch || 1e-9));
  const xy = punkte.map((p, i) => [(10 + (280 - breit * mass) / 2 + (x[i] - links) * mass).toFixed(1), (10 + (180 - hoch * mass) / 2 + (y[i] - oben) * mass).toFixed(1)]);
  let linie = '', luecken = '';
  xy.forEach((p, i) => {
    linie += (i && !punkte[i][2] ? 'L' : 'M') + p.join(' ');
    if (i && punkte[i][2]) luecken += 'M' + xy[i - 1].join(' ') + 'L' + p.join(' ');
  });
  const punkt = (p, klasse) => '<circle class="' + klasse + '" cx="' + p[0] + '" cy="' + p[1] + '" r="6"/>';
  return '<svg class="wegbild" viewBox="0 0 300 200" role="img" aria-label="Dein Weg als Linie, ohne Karte"><path class="linie" d="' + linie + '"/>'
    + (luecken ? '<path class="luecke" d="' + luecken + '"/>' : '') + punkt(xy[0], 'start') + punkt(xy[xy.length - 1], 'ende') + '</svg>';
}

// Kurzfassung eines Eintrags: Zeit, Strecke, Schnitt
function tourKurz(e) {
  const t = e.tour, min = Math.max(1, Math.round(e.sekunden / 60));
  return minText(min) + (t.km ? ' · ' + kmText(t.km) : '') + (t.km && e.sekunden >= 60 ? ' · ' + (t.km / (e.sekunden / 3600)).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' km/h' : '') + (t.hm ? ' · ' + t.hm + ' Höhenmeter' : '');
}
const tourEintraege = () => S().verlauf.filter(e => e.tour);

// ---------- Seite „Aktivität“ ----------
let tourFertig = ''; // gerade gespeicherter Eintrag, für die Rückmeldung oben

function tourLaeuftKarte(t) {
  const seit = new Date(t.start).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return karte('<div class="heute tour-laeuft">' + tourBild(t, 'muster') + '<h2>' + tourName(t) + (t.pausiert ? ' pausiert' : ' läuft') + '</h2>'
    + '<p class="tourzahl"><b data-tour="zeit">' + uhrText(tourDauerMs(t)) + '</b>' + (t.weg ? '<b data-tour="km">' + kmText((t.m || 0) / 1000) + '</b>' : '') + '</p>'
    + '<p>Seit ' + seit + ' Uhr · Ziel ' + minText(t.ziel) + (t.weg ? '<br><small data-tour="ortung">' + tourOrtung(t) + '</small>' : '') + '</p>'
    + '<button type="button" class="gross" data-a="tour-ende">Beenden und eintragen</button>'
    + (t.weg && !huelleDa() ? '<button type="button" class="neben" data-a="tour-schirm">Bildschirm abdunkeln (für die Tasche)</button>' : '')
    + '<button type="button" class="neben" data-a="tour-pause">' + (t.pausiert ? 'Weiter' : 'Pause') + '</button>'
    + '<button type="button" class="neben" data-a="tour-verwerfen">Verwerfen</button></div>')
    + (t.weg ? karte(text(huelleDa() ? '<p><small>Du kannst das Handy sperren und einstecken, die Aufzeichnung läuft weiter.</small></p>'
      : '<p><small>Aufgezeichnet wird nur, solange die App vorne offen und der Bildschirm an ist. Sperrst du das Handy oder wechselst du die App, fehlt das Stück; die Strecke dort wird als Luftlinie gezählt.</small></p>')) : '');
}
function tourStartKarte(art) {
  const d = TOUREN[art], ziel = tourZiel(art), rad = tourWahl().rad === 'e' ? 'e' : 'bio';
  const t = { art, rad };
  const km = Math.round(ziel / 60 * (art === 'rad' && rad === 'e' ? d.kmhE : d.kmh));
  return karte('<div class="breit"><div class="k">' + tourBild(t) + '<span class="m"><b>' + tourName(t) + '</b><small>Ziel: ' + minText(ziel) + ', etwa ' + km + ' km</small></span></div>'
    + knopfReihe('tour-ziel', art, d.minuten.map(m => [m, m < 60 ? m + ' Min' : (m / 60).toLocaleString('de-DE') + ' Std']), ziel)
    + (art === 'rad' ? '<div class="tour-rad">' + knopfReihe('tour-rad', '', [['bio', 'Fahrrad'], ['e', 'E-Bike']], rad) + '</div>' : '')
    + '<button type="button" class="gross" data-a="tour-start" data-arg="' + art + '">' + tourName(t) + ' starten</button>'
    + (huelleDa() || navigator.geolocation ? '<button type="button" class="neben" data-a="tour-start" data-arg="' + art + '" data-weg="1">Starten und Weg aufzeichnen</button>' : '') + '</div>');
}
function tourErgebnisKarte() {
  const e = tourEintraege().find(x => x.id === tourFertig);
  tourFertig = '';
  if (!e) return '';
  const d = TOUREN[e.tour.art] || { nach: 'training' };
  return karte('<div class="text"><p role="status"><b>✓ Gespeichert: ' + sauber(e.einheit) + '</b><br>' + tourKurz(e)
    + (e.tour.ziel && e.sekunden >= e.tour.ziel * 60 ? '<br><b>Ziel erreicht.</b>' : '') + '</p>' + wegBild(wege()[e.id])
    + '<button type="button" class="neben" data-a="tour-dehnen" data-arg="' + d.nach + '">Passend dehnen</button></div>');
}
function tourZeile(e) {
  return '<button type="button" class="zeile" data-a="tour-eintrag" data-arg="' + sauber(e.id) + '" aria-haspopup="dialog">' + tourBild(e.tour)
    + '<span class="m"><b>' + deutschDatum(e.datum) + ' · ' + sauber(e.einheit) + '</b><small>' + tourKurz(e) + '</small></span>' + sym('pfeil', 18) + '</button>';
}
function aktivSeite() {
  const t = tourOffen(), alle = tourEintraege();
  const woche = wocheTage(0), diese = alle.filter(e => woche.includes(e.datum));
  const km = diese.reduce((s, e) => s + (e.tour.km || 0), 0);
  return ['Aktivität', 'Draußen unterwegs',
    tourErgebnisKarte()
    + (t ? tourLaeuftKarte(t) : Object.keys(TOUREN).map(tourStartKarte).join(''))
    + '<button type="button" class="neben" data-a="eintragen">Nachträglich oder etwas anderes eintragen</button>'
    + (alle.length ? ab('Zuletzt draußen und im Alltag') + karte(text('<p>Diese Woche: ' + diese.length + '-mal' + (km ? ', ' + kmText(km) : '') + '.</p>')
      + alle.slice(-10).reverse().map(tourZeile).join('')) : '')];
}
// Hinweis auf „Heute“, solange eine Tour läuft
function tourHinweis() {
  const t = tourOffen();
  return t ? karte(zeile('aktiv', 'aktiv', tourName(t) + (t.pausiert ? ' pausiert' : ' läuft'), 'Ansehen und beenden')) : '';
}

// ---------- Starten, Pause, Verwerfen ----------
function tourStarten(art, mitWeg) {
  if (tourOffen()) return;
  const t = { art, rad: art === 'rad' ? (tourWahl().rad === 'e' ? 'e' : 'bio') : undefined, ziel: tourZiel(art), start: Date.now(), pausiert: 0, pause: 0 };
  if (mitWeg) Object.assign(t, { weg: true, punkte: [], m: 0, bewegt: 0, hoch: 0, luecke: 0, zuletztDa: Date.now() });
  tourMerken(t);
  window.scrollTo(0, 0);
  zeichne();
  if (mitWeg) {
    aufzeichnungLaufen();
    if (!huelleDa()) standortErlaubt().then(ja => { if (ja) tourSchirm(); });
  }
}
async function tourPause() {
  // erst die schon gemessenen Punkte abholen, sonst zählten sie nach der Pause nicht richtig
  const vorher = tourOffen();
  if (vorher && !vorher.pausiert && vorher.weg && huelleDa()) await huellePunkteHolen().catch(() => {});
  const t = tourOffen();
  if (!t) return;
  if (t.pausiert) { t.pause += Date.now() - t.pausiert; t.pausiert = 0; t.zuletztDa = Date.now(); t.neu = true; }
  else t.pausiert = Date.now();
  tourMerken(t);
  if (t.weg) { if (t.pausiert) aufzeichnungAus(); else aufzeichnungLaufen(); }
  zeichne();
  tourTakt();
}
function tourEnde() {
  tourSchirmZu();
  aufzeichnungAus(true);
  tourMerken(null);
}
function tourVerwerfen() {
  if (!confirm('Diese Tour verwerfen? Nichts wird gespeichert.')) return;
  tourEnde();
  zeichne();
}

// ---------- Eintragen und Bearbeiten ----------
function tourFormular(vor) {
  if (document.querySelector('dialog[open]')) return;
  const d = document.createElement('dialog');
  d.className = 'namen tourform';
  d.setAttribute('aria-labelledby', 'tour-titel');
  const bekannt = vor.art === 'sonst' && SPONTAN.includes(vor.name);
  const artWert = vor.wahl || (vor.art === 'sonst' ? (bekannt ? 's:' + vor.name : 'frei') : vor.art === 'rad' && vor.rad === 'e' ? 'ebike' : vor.art || 'spazieren');
  const arten = [['spazieren', 'Spaziergang'], ['wandern', 'Wanderung'], ['rad', 'Radtour'], ['ebike', 'E-Bike-Tour'], ...SPONTAN.map(n => ['s:' + n, n]), ['frei', 'Etwas anderes']];
  const wahl = (name, werte, an) => '<div class="wahl" role="group" aria-label="' + name + '">' + Object.entries(werte).map(([w, l]) =>
    '<button type="button" data-w="' + w + '" aria-pressed="' + (w === an) + '"' + (w === an ? ' class="an"' : '') + '>' + l + '</button>').join('') + '</div>';
  d.innerHTML = '<h2 id="tour-titel">' + vor.titel + '</h2><form novalidate>'
    + (vor.hinweis ? '<p class="vorsicht">' + vor.hinweis + '</p>' : '')
    + '<label>Aktivität<select class="eingabe" name="art">' + arten.map(([w, l]) => '<option value="' + sauber(w) + '"' + (w === artWert ? ' selected' : '') + '>' + sauber(l) + '</option>').join('') + '</select></label>'
    + '<label data-nur="frei">Was war es?<input class="eingabe" name="eigenname" maxlength="30" value="' + sauber(vor.art === 'sonst' && !bekannt ? vor.name : '') + '" placeholder="zum Beispiel Kegeln"></label>'
    + (vor.mitDatum ? '<label>Datum<input class="eingabe" type="date" name="datum" value="' + vor.datum + '" max="' + heuteISO() + '"></label>' : '')
    + '<label>Wie lange (Minuten)<input class="eingabe" type="number" inputmode="numeric" name="min" min="1" max="1440" value="' + (vor.min || '') + '"></label>'
    + '<div class="tipps" role="group" aria-label="Minuten antippen">' + DAUER_TIPPS.map(m => '<button type="button" data-min="' + m + '">' + m + '</button>').join('') + '</div>'
    + '<label>Wie weit (km)<input class="eingabe" type="text" inputmode="decimal" name="km" maxlength="7" value="' + (vor.km ? String(vor.km).replace('.', ',') : '') + '" placeholder="freiwillig"></label>'
    + '<label data-nur="hm">Höhenmeter' + (vor.hmGeschaetzt ? ' (vom GPS, ungenau)' : '') + '<input class="eingabe" type="number" inputmode="numeric" name="hm" min="0" max="10000" value="' + (vor.hm || '') + '" placeholder="freiwillig"></label>'
    + '<label data-nur="ebike">Unterstützung vom Motor<select class="eingabe" name="stuetze"><option value="">keine Angabe</option>' + Object.entries(STUETZE)
      .map(([w, l]) => '<option value="' + w + '"' + (w === vor.stuetze ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>'
    + '<p>Wie anstrengend war es?</p>' + wahl('Anstrengung', ANSTRENGUNG, vor.anstrengung)
    + '<p>Wie fühlst du dich?</p>' + wahl('Gefühl', { frisch: 'Frisch', gut: 'Gut', muede: 'Müde' }, vor.stimmung)
    + '<label>Notiz<input class="eingabe" name="notiz" maxlength="200" value="' + sauber(vor.notiz || '') + '" placeholder="Wohin, mit wem …"></label>'
    + '<p class="vorsicht" role="alert" hidden></p>'
    + '<button type="submit" class="gross">Speichern</button><button type="button" class="neben" data-nein>Abbrechen</button></form>';
  const form = d.querySelector('form'), f = form.elements;
  const zeigen = () => d.querySelectorAll('[data-nur]').forEach(l => {
    const w = f.art.value;
    l.hidden = l.dataset.nur === 'ebike' ? w !== 'ebike' : l.dataset.nur === 'frei' ? w !== 'frei' : !['wandern', 'rad', 'ebike'].includes(w);
  });
  d.querySelector('.tipps').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (b) f.min.value = b.dataset.min; });
  f.art.addEventListener('change', zeigen);
  zeigen();
  d.querySelectorAll('.wahl').forEach(gruppe => gruppe.addEventListener('click', e => {
    const b = e.target.closest('[data-w]');
    if (!b) return;
    const an = !b.classList.contains('an');
    gruppe.querySelectorAll('[data-w]').forEach(x => { x.classList.toggle('an', x === b && an); x.setAttribute('aria-pressed', x === b && an); });
  }));
  const gewaehlt = name => (d.querySelector('[aria-label="' + name + '"] .an') || { dataset: { w: '' } }).dataset.w;
  form.addEventListener('submit', e => {
    e.preventDefault();
    e.stopPropagation();
    const min = Math.round(Number(f.min.value)), roh = f.km.value.trim().replace(',', '.'), km = roh ? Number(roh) : 0;
    const datum = f.datum ? f.datum.value : vor.datum;
    const fehler = !(min >= 1 && min <= 1440) ? 'Bitte trag ein, wie viele Minuten es waren.'
      : !(km >= 0 && km <= 1000) ? 'Die Strecke bitte als Zahl, zum Beispiel 6,5.'
        : !/^\d{4}-\d{2}-\d{2}$/.test(datum) || datum > heuteISO() ? 'Bitte wähle ein Datum bis heute.' : '';
    const hinweis = d.querySelector('[role="alert"]');
    hinweis.textContent = fehler;
    hinweis.hidden = !fehler;
    if (fehler) return;
    const wahl = f.art.value, frei = wahl === 'frei', sonst = frei || wahl.startsWith('s:');
    const art = sonst ? 'sonst' : wahl === 'ebike' ? 'rad' : wahl, rad = art === 'rad' ? (wahl === 'ebike' ? 'e' : 'bio') : undefined;
    const name = sonst ? (frei ? saubererName(f.eigenname.value) || 'Etwas anderes' : wahl.slice(2)) : undefined;
    const hm = art === 'wandern' || art === 'rad' ? Math.max(0, Math.min(10000, Math.round(Number(f.hm.value)) || 0)) : 0;
    const tour = { art, name, rad, km: Math.round(km * 100) / 100 || undefined, hm: hm || undefined, stuetze: rad === 'e' ? f.stuetze.value || undefined : undefined,
      anstrengung: gewaehlt('Anstrengung') || undefined, notiz: f.notiz.value.trim().slice(0, 200) || undefined, ziel: vor.ziel || undefined };
    // unveränderte Minuten behalten die genaue Zeit
    const sekunden = vor.sekunden && min === vor.min ? vor.sekunden : min * 60;
    const eintrag = { id: vor.id || neueKennung(), datum, einheit: tourName(tour), sekunden, stimmung: gewaehlt('Gefühl'), urteil: '', uebungen: [], tour };
    S().verlauf = verlaufZusammen(S().verlauf.filter(x => x.id !== eintrag.id), [eintrag]);
    // beim Beenden einer laufenden Tour keine „Rückgängig“-Meldung: sie würde die Aufzeichnung verwerfen
    if (vor.fertig) window.ohneMeldung = true;
    store.sichern();
    d.close();
    if (vor.fertig) vor.fertig(eintrag);
    if (vor.id || vor.bleiben) return void zeichne();
    tourFertig = eintrag.id;
    if (ort.seite === 'aktiv') zeichne(); else gehe('aktiv');
    window.scrollTo(0, 0);
  });
  d.querySelector('[data-nein]').addEventListener('click', () => d.close());
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
  d.scrollTop = 0;
}
// Laufende Tour beenden: Zeit und Strecke sind vorausgefüllt, „Abbrechen“ lässt die Tour weiterlaufen
const zuLange = t => tourDauerMs(t) > Math.max(5 * 3600e3, 3 * t.ziel * 60e3);
async function tourBeenden() {
  if (tourOffen() && tourOffen().weg && huelleDa()) await huellePunkteHolen().catch(() => {});
  const t = tourOffen();
  if (!t) return;
  let sekunden = Math.min(86400, Math.max(1, Math.round(tourDauerMs(t) / 1000))), hinweis = '';
  if (zuLange(t)) {
    hinweis = 'Die Tour läuft seit dem ' + deutschDatum(heuteISO(new Date(t.start))) + '. Wie lange warst du wirklich unterwegs?';
    // mit Aufzeichnung zählt die letzte Bewegung, sonst das Ziel als Vorschlag
    sekunden = t.weg && t.punktAm > t.start ? Math.max(60, Math.round((t.punktAm - t.start - (t.pause || 0)) / 1000)) : t.ziel * 60;
  }
  tourFormular({ titel: tourName(t) + ' beenden', art: t.art, rad: t.rad, hinweis, datum: heuteISO(new Date(t.start)), min: Math.max(1, Math.round(sekunden / 60)), sekunden, ziel: t.ziel,
    km: t.weg && t.m >= 50 ? Math.round(t.m / 10) / 100 : 0, hm: t.weg && t.art !== 'spazieren' ? Math.round((t.hoch || 0) / 10) * 10 : 0, hmGeschaetzt: t.weg,
    fertig: e => { wegSichern(e.id, (tourOffen() || t).punkte); tourEnde(); } });
}

function tourFenster(id) {
  const e = tourEintraege().find(x => x.id === id);
  if (!e || document.querySelector('dialog[open]')) return;
  const t = e.tour, d = document.createElement('dialog');
  d.className = 'namen info';
  d.setAttribute('aria-labelledby', 'tour-info');
  const angaben = [t.anstrengung ? ANSTRENGUNG[t.anstrengung] : '', e.stimmung ? { frisch: 'Frisch', gut: 'Gut', muede: 'Müde' }[e.stimmung] : '', t.stuetze ? 'Motor: ' + STUETZE[t.stuetze].toLowerCase() : ''].filter(Boolean).join(' · ');
  d.innerHTML = '<h2 id="tour-info">' + sauber(e.einheit) + '</h2><p>' + deutschDatum(e.datum) + '<br>' + tourKurz(e) + (angaben ? '<br>' + angaben : '') + '</p>'
    + (t.notiz ? '<p>' + sauber(t.notiz) + '</p>' : '') + wegBild(wege()[e.id])
    + '<button type="button" class="gross" data-zu>Schließen</button><button type="button" class="neben" data-aendern>Bearbeiten</button><button type="button" class="neben" data-loeschen>Löschen</button>';
  d.querySelector('[data-zu]').addEventListener('click', () => d.close());
  d.querySelector('[data-aendern]').addEventListener('click', () => {
    d.close();
    d.remove();
    tourFormular({ titel: 'Eintrag bearbeiten', id: e.id, art: t.art, name: t.name, rad: t.rad, datum: e.datum, mitDatum: true, min: Math.max(1, Math.round(e.sekunden / 60)), sekunden: e.sekunden,
      km: t.km, hm: t.hm, stuetze: t.stuetze, anstrengung: t.anstrengung, stimmung: e.stimmung, notiz: t.notiz, ziel: t.ziel });
  });
  d.querySelector('[data-loeschen]').addEventListener('click', ev => {
    ev.stopPropagation();
    if (!confirm('Diesen Eintrag aus dem Verlauf löschen?')) return;
    d.close();
    S().verlauf = S().verlauf.filter(x => x.id !== e.id);
    store.sichern();
    zeichne();
  });
  d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
  d.scrollTop = 0;
}

// Weglinien, deren Eintrag es nicht mehr gibt, beim Start entfernen (nicht sofort beim Löschen, wegen „Rückgängig“)
function wegeAufraeumen() {
  const alle = wege(), da = new Set([...S().verlauf, ...S().archiv].map(e => e.id));
  const weg = Object.keys(alle).filter(id => !da.has(id));
  if (!weg.length) return;
  weg.forEach(id => delete alle[id]);
  try { localStorage.setItem(TOUR_WEGE, JSON.stringify(alle)); } catch (e) { /* bleibt bis zum nächsten Start */ }
}
wegeAufraeumen();

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const d = b.dataset;
  switch (d.a) {
    case 'tour-ziel': tourWahl().ziel = Object.assign({}, tourWahl().ziel, { [d.feld]: Number(d.wert) }); break;
    case 'tour-rad': tourWahl().rad = d.wert; break;
    case 'tour-start': return tourStarten(d.arg, !!d.weg);
    case 'tour-pause': return tourPause();
    case 'tour-ende': return tourBeenden();
    case 'tour-verwerfen': return tourVerwerfen();
    case 'tour-schirm': return tourSchirm();
    case 'tour-schirm-zu': return tourSchirmZu();
    case 'tour-eintrag': return tourFenster(d.arg);
    case 'tour-dehnen': dehnNach = d.arg; return gehe('dehnen');
    default: return;
  }
  store.sichern();
  zeichne();
});
