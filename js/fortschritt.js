// Seite „Fortschritt“: Kalender mit dem ganzen Verlauf, Bewegung in Minuten, Bestwerte, Meilensteine.
// Freundlich gehalten: keine Mahnungen, keine Abwertung bei Pausen.
let kalMonat = '', kalTag = '';
const GEFUEHL = { frisch: 'Frisch', gut: 'Gut', muede: 'Müde' };
const kalArt = e => (e.tour ? (e.tour.art === 'sonst' ? 'alltag' : 'draussen') : 'uebung');
const minutenVon = e => Math.max(1, Math.round(e.sekunden / 60));
const monatName = m => { const [j, mo] = m.split('-').map(Number); return new Date(j, mo - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }); };
const monatVersetzt = (m, um) => { const [j, mo] = m.split('-').map(Number); return heuteISO(new Date(j, mo - 1 + um, 1)).slice(0, 7); };

function verlaufZeile(e) {
  const bild = e.tour ? tourBild(e.tour) : '<span class="klein eigen-kachel art-' + kalArt(e) + '">' + sym('verlauf', 20) + '</span>';
  const unter = e.tour ? tourKurz(e) : minutenVon(e) + ' Min';
  return '<button type="button" class="zeile" data-a="eintrag" data-arg="' + sauber(e.id) + '" aria-haspopup="dialog">' + bild + '<span class="m"><b>' + deutschDatum(e.datum) + ' · ' + sauber(e.einheit)
    + '</b><small>' + unter + (e.stimmung ? ' · ' + GEFUEHL[e.stimmung] : '') + '</small></span>' + sym('pfeil', 18) + '</button>';
}
function kalender() {
  const jetzt = heuteISO().slice(0, 7), monat = kalMonat || jetzt;
  const [j, m] = monat.split('-').map(Number);
  const vorne = (new Date(j, m - 1, 1).getDay() + 6) % 7, tage = new Date(j, m, 0).getDate();
  const imMonat = S().verlauf.filter(e => e.datum.startsWith(monat));
  const je = {};
  imMonat.forEach(e => (je[e.datum] || (je[e.datum] = new Set())).add(kalArt(e)));
  let felder = WKURZ.map(n => '<span class="kopftag">' + n + '</span>').join('') + '<span></span>'.repeat(vorne);
  for (let t = 1; t <= tage; t++) {
    const iso = monat + '-' + pad(t), arten = je[iso];
    felder += '<button type="button" data-a="kal-tag" data-arg="' + iso + '" class="' + (arten ? 'hat' : '') + (iso === heuteISO() ? ' jetzt' : '') + (iso === kalTag ? ' an' : '') + '"'
      + ' aria-pressed="' + (iso === kalTag) + '" aria-label="' + deutschDatum(iso) + (arten ? ', Einträge vorhanden' : '') + '">' + t
      + '<i>' + (arten ? [...arten].map(a => '<u class="art-' + a + '"></u>').join('') : '') + '</i></button>';
  }
  const pfeil = (um, name, zeichen, aus) => '<button type="button" class="rund" data-a="kal-monat" data-arg="' + um + '" aria-label="' + name + '"' + (aus ? ' disabled' : '') + '>' + zeichen + '</button>';
  const minuten = Math.round(imMonat.reduce((s, e) => s + e.sekunden, 0) / 60), km = imMonat.reduce((s, e) => s + ((e.tour && e.tour.km) || 0), 0);
  const zeigen = (kalTag ? imMonat.filter(e => e.datum === kalTag) : imMonat).slice().reverse();
  return karte('<div class="kalender"><div class="kalkopf">' + pfeil(-1, 'Voriger Monat', '‹') + '<b>' + monatName(monat) + '</b>' + pfeil(1, 'Nächster Monat', '›', monat >= jetzt) + '</div>'
    + '<div class="kalraster">' + felder + '</div>'
    + '<p class="legende"><span><u class="art-uebung"></u>Übungen</span><span><u class="art-draussen"></u>Draußen</span><span><u class="art-alltag"></u>Alltag</span></p></div>'
    + text('<p><b>' + (n => (n === 1 ? '1 Tag' : n + ' Tage'))(new Set(imMonat.map(e => e.datum)).size) + '</b> in Bewegung, ' + minText(minuten) + (km ? ', ' + kmText(km) : '') + '</p>'))
    + (kalTag ? ab(deutschDatum(kalTag)) : ab('Alle Einträge'))
    + karte(zeigen.length ? zeigen.map(verlaufZeile).join('') : text('<p>' + (kalTag ? 'An diesem Tag ist nichts eingetragen.' : 'In diesem Monat ist noch nichts eingetragen.') + '</p>'))
    + (kalTag ? '<button type="button" class="neben" data-a="kal-tag" data-arg="' + kalTag + '">Ganzen Monat zeigen</button>' : '');
}

// Längste Reihe von Wochen mit erreichtem Wochenziel
function besteReihe(minuten) {
  const wochen = new Map();
  Object.keys(minuten).forEach(d => {
    const [j, m, t] = d.split('-').map(Number), tag = new Date(j, m - 1, t);
    const montag = heuteISO(new Date(j, m - 1, t - (tag.getDay() + 6) % 7));
    wochen.set(montag, (wochen.get(montag) || 0) + 1);
  });
  let beste = 0, reihe = 0, vorher = '';
  [...wochen.keys()].sort().forEach(w => {
    if (wochen.get(w) < E().ziel) return;
    reihe = vorher && tagVersetzt(vorher, 7) === w ? reihe + 1 : 1;
    vorher = w;
    beste = Math.max(beste, reihe);
  });
  return beste;
}
function bestwerte(minuten) {
  const zeilen = [];
  const dazu = (was, wert, wann) => zeilen.push('<div class="zeile">' + sym('stern') + '<span class="m"><b>' + wert + '</b><small>' + was + (wann ? ' · ' + deutschDatum(wann) : '') + '</small></span></div>');
  const groesste = (liste, mass) => liste.reduce((a, e) => (mass(e) > (a ? mass(a) : 0) ? e : a), null);
  const weit = groesste(S().verlauf, e => (e.tour && e.tour.km) || 0);
  if (weit) dazu('Weiteste Tour, ' + sauber(weit.einheit), kmText(weit.tour.km), weit.datum);
  const lang = groesste(S().verlauf, e => e.sekunden);
  if (lang) dazu('Längste Zeit am Stück, ' + sauber(lang.einheit), minText(minutenVon(lang)), lang.datum);
  const tag = Object.keys(minuten).sort((a, b) => minuten[b] - minuten[a])[0];
  if (tag) dazu('Aktivster Tag', minText(Math.max(1, Math.round(minuten[tag]))), tag);
  const reihe = besteReihe(minuten);
  if (reihe > 1) dazu('Beste Reihe mit erreichtem Wochenziel', reihe + ' Wochen in Folge');
  const meiste = {};
  S().verlauf.forEach(e => (e.uebungen || []).forEach(u => {
    const ue = ueber(u.id);
    if (ue && (u.einh || (ue.art === 'zaehlen' ? 'z' : 's')) === 'z' && (!meiste[u.id] || u.wert > meiste[u.id].wert)) meiste[u.id] = { wert: u.wert, datum: e.datum };
  }));
  Object.entries(meiste).sort((a, b) => b[1].wert - a[1].wert).slice(0, 3)
    .forEach(([id, x]) => dazu(sauber(ueber(id).name) + ', meiste in einem Durchgang', x.wert + ' Wiederholungen', x.datum));
  return zeilen.join('');
}
// Meilensteine: erreichte Marke und wie weit es zur nächsten ist
const MARKEN = [
  { name: 'Einheiten', marken: [1, 10, 25, 50, 100, 250, 500, 1000], wert: v => v.length, text: n => (n === 1 ? '1 Eintrag' : n + ' Einträge') },
  { name: 'Aktive Tage', marken: [3, 10, 30, 60, 100, 200, 365], wert: v => new Set(v.map(e => e.datum)).size, text: n => n + ' Tage' },
  { name: 'Zeit in Bewegung', marken: [1, 5, 10, 25, 50, 100, 250], wert: v => v.reduce((s, e) => s + e.sekunden, 0) / 3600, text: n => (n === 1 ? '1 Stunde' : n + ' Stunden') },
  { name: 'Strecke draußen', marken: [5, 25, 50, 100, 250, 500, 1000], wert: v => v.reduce((s, e) => s + ((e.tour && e.tour.km) || 0), 0), text: n => n + ' km' }
];
function meilensteine() {
  return MARKEN.map(m => {
    const hat = m.wert(S().verlauf), erreicht = m.marken.filter(x => hat >= x).pop(), naechste = m.marken.find(x => x > hat);
    return '<div class="marke"><div><b>' + m.name + '</b><small>' + (erreicht ? '★ ' + m.text(erreicht) + ' geschafft' : 'Noch auf dem Weg zur ersten Marke') + '</small></div>'
      + (naechste ? '<progress max="' + naechste + '" value="' + hat + '" aria-label="' + m.name + ' bis ' + m.text(naechste) + '"></progress><small>Als Nächstes: ' + m.text(naechste) + '</small>' : '') + '</div>';
  }).join('');
}

function verlaufSeite() {
  const minuten = minutenJeTag();
  const meldung = datenMeldung ? karte(text('<p role="status">' + datenMeldung + '</p>')) : '';
  const aktion = statistikAktionen();
  const eintragen = '<button type="button" class="neben" data-a="eintragen">Etwas gemacht? Eintragen</button>';
  if (!S().verlauf.length) {
    return ['Fortschritt', 'Noch nichts eingetragen', karte(text('<p>Hier erscheinen dein Kalender und deine Statistik, sobald du etwas eingetragen oder eine Einheit abgeschlossen hast. Vorher gibt es keine Beispieldaten.</p>')) + eintragen + meldung + aktion];
  }
  const acht = [7, 6, 5, 4, 3, 2, 1, 0].map(k => minutenDerWoche(k, minuten));
  const namen8 = [7, 6, 5, 4, 3, 2, 1, 0].map(k => (k === 0 ? 'jetzt' : '−' + k));
  // Schnitt nur über die Wochen seit dem ersten Eintrag (höchstens 8), sonst wirkt der Anfang winzig
  const erster = Object.keys(minuten).sort()[0] || heuteISO();
  const wochen = Math.max(1, [0, 1, 2, 3, 4, 5, 6, 7].filter(k => wocheTage(k)[6] >= erster).length);
  const schnitt = Math.round(acht.reduce((a, b) => a + b, 0) / wochen);
  const kachel = (zahl, was) => '<div class="kachel"><b>' + zahl + '</b><small>' + was + '</small></div>';
  const kacheln = '<div class="kacheln">' + kachel(tageMitEinheit(0, minuten).length + ' <span>von ' + E().ziel + '</span>', 'Tage diese Woche')
    + kachel(minutenDerWoche(0, minuten), 'Minuten diese Woche') + kachel(wochenInFolge(minuten), 'Wochen in Folge dabei')
    + kachel(schnitt, 'Minuten je Woche im Schnitt') + '</div>';
  const woche = wocheTage(0).map(d => minuten[d] || 0);
  const uebungen = uebungsVerlauf().slice(0, 6).map(ue => {
    const einh = ue.einh === 'z' ? 'Wdh.' : 'Sek.';
    const erster = ue.werte[0].wert, letzter = ue.werte[ue.werte.length - 1].wert;
    return diagramm(sauber(ueber(ue.id).name) + (ue.einh === 'z' ? ' (Wiederholungen)' : ''), ue.werte.map(w => w.wert), ue.werte.map(w => deutschDatum(w.datum).slice(0, 5)), einh,
      'Von ' + erster + ' auf ' + letzter + ' ' + einh + ', letzte ' + ue.werte.length + ' Mal');
  }).join('');
  const st = stimmungZaehlen();
  return ['Fortschritt', 'Statistik und Entwicklung',
    meldung + kacheln + eintragen
    + ab('Kalender') + kalender()
    + ab('Meilensteine') + karte(meilensteine())
    + ab('Bestwerte') + karte(bestwerte(minuten))
    + ab('Bewegung in Minuten') + karte(diagramm('Diese Woche', woche, WKURZ, 'Min') + diagramm('Letzte 8 Wochen', acht, namen8, 'Min', '−1 ist die Vorwoche'))
    + (uebungen ? ab('Deine Übungen') + karte(uebungen) : '')
    + ab('Wie du dich gefühlt hast') + karte(text('<p>In den letzten 30 Tagen: Frisch ' + st.frisch + ' · Gut ' + st.gut + ' · Müde ' + st.muede + '</p>'))
    + aktion];
}

// Einen Eintrag ansehen; Touren haben ihr eigenes Fenster mit Bearbeiten
function eintragFenster(id) {
  const e = S().verlauf.find(x => x.id === id);
  if (!e || document.querySelector('dialog[open]')) return;
  if (e.tour) return tourFenster(id);
  const d = document.createElement('dialog');
  d.className = 'namen info';
  d.setAttribute('aria-labelledby', 'eintrag-titel');
  const uebungen = (e.uebungen || []).map(u => {
    const ue = ueber(u.id);
    return ue ? '<li>' + sauber(ue.name) + ': ' + u.wert + ((u.einh || (ue.art === 'zaehlen' ? 'z' : 's')) === 'z' ? ' Wdh.' : ' s') + '</li>' : '';
  }).join('');
  d.innerHTML = '<h2 id="eintrag-titel">' + sauber(e.einheit) + '</h2><p>' + deutschDatum(e.datum) + ' · ' + minText(minutenVon(e)) + (e.stimmung ? ' · ' + GEFUEHL[e.stimmung] : '') + '</p>'
    + (uebungen ? '<ul>' + uebungen + '</ul>' : '')
    + '<button type="button" class="gross" data-zu>Schließen</button><button type="button" class="neben" data-loeschen>Löschen</button>';
  d.querySelector('[data-zu]').addEventListener('click', () => d.close());
  d.querySelector('[data-loeschen]').addEventListener('click', () => {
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

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const { a, arg } = b.dataset;
  if (a === 'eintrag') return eintragFenster(arg);
  if (a === 'kal-monat') { kalMonat = monatVersetzt(kalMonat || heuteISO().slice(0, 7), Number(arg)); kalTag = ''; }
  else if (a === 'kal-tag') kalTag = kalTag === arg ? '' : arg;
  else return;
  const oben = window.scrollY;
  zeichne();
  window.scrollTo(0, oben);
});
