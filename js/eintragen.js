// Spontanes festhalten, damit nichts verloren geht: erst antippen, was es war, dann Dauer. Auch einzelne Übungen zwischendurch.
// Dazu die Kurzbefehle vom App-Symbol („Etwas eintragen“, „Aktivität“).
function eintragenFenster() {
  if (document.querySelector('dialog[open]') || lauf) return;
  const d = document.createElement('dialog');
  d.className = 'namen eintragen';
  d.setAttribute('aria-labelledby', 'eintragen-titel');
  const knopf = (art, inhalt) => '<button type="button" data-art="' + sauber(art) + '">' + inhalt + '</button>';
  d.innerHTML = '<h2 id="eintragen-titel">Was hast du gemacht?</h2>'
    + '<div class="artwahl">' + knopf('uebung', '<b>Eine Übung zwischendurch</b>')
    + [['spazieren', 'Spaziergang'], ['wandern', 'Wanderung'], ['rad', 'Radtour'], ['ebike', 'E-Bike'], ...SPONTAN.map(n => ['s:' + n, n]), ['frei', 'Etwas anderes']]
      .map(([w, l]) => knopf(w, sauber(l))).join('') + '</div>'
    + '<button type="button" class="neben" data-zu>Abbrechen</button>';
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-zu]')) return d.close();
    const b = e.target.closest('[data-art]');
    if (!b) return;
    d.close();
    d.remove();
    const wahl = b.dataset.art;
    if (wahl === 'uebung') uebungEintragen();
    else tourFormular({ titel: 'Eintragen', wahl, datum: heuteISO(), mitDatum: true, bleiben: true });
  });
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
  d.scrollTop = 0;
}

function uebungEintragen() {
  const d = document.createElement('dialog');
  d.className = 'namen tourform';
  d.setAttribute('aria-labelledby', 'kurz-titel');
  const nutzbar = alleUebungen().filter(u => !ignoriert(u.id));
  const lieb = nutzbar.filter(u => favorit(u.id));
  const option = u => '<option value="' + sauber(u.id) + '">' + sauber(u.name) + '</option>';
  const gruppen = (lieb.length ? '<optgroup label="Favoriten">' + lieb.map(option).join('') + '</optgroup>' : '')
    + GRUPPEN.map((g, i) => '<optgroup label="' + g + '">' + nutzbar.filter(u => u.g === i && !u.eigen).map(option).join('') + '</optgroup>').join('')
    + (nutzbar.some(u => u.eigen) ? '<optgroup label="Eigene Übungen">' + nutzbar.filter(u => u.eigen).map(option).join('') + '</optgroup>' : '');
  d.innerHTML = '<h2 id="kurz-titel">Übung zwischendurch</h2><form novalidate>'
    + '<label>Übung<select class="eingabe" name="id">' + gruppen + '</select></label>'
    + '<label><span data-menge></span><input class="eingabe" type="number" inputmode="numeric" name="wert" min="1" max="1000"></label>'
    + '<label>Wie oft (Durchgänge)<input class="eingabe" type="number" inputmode="numeric" name="runden" min="1" max="20" value="1"></label>'
    + '<label>Datum<input class="eingabe" type="date" name="datum" value="' + heuteISO() + '" max="' + heuteISO() + '"></label>'
    + '<p class="vorsicht" role="alert" hidden></p>'
    + '<button type="submit" class="gross">Speichern</button><button type="button" class="neben" data-nein>Abbrechen</button></form>';
  const form = d.querySelector('form'), f = form.elements;
  const vorschlag = () => {
    const u = ueber(f.id.value);
    d.querySelector('[data-menge]').textContent = u.art === 'zaehlen' ? 'Wiederholungen' : 'Sekunden';
    f.wert.value = vorgabe(u);
  };
  f.id.addEventListener('change', vorschlag);
  vorschlag();
  form.addEventListener('submit', e => {
    e.preventDefault();
    e.stopPropagation();
    const u = ueber(f.id.value), wert = Math.round(Number(f.wert.value)), runden = Math.round(Number(f.runden.value)), datum = f.datum.value;
    const fehler = !(wert >= 1 && wert <= 1000) ? 'Bitte trag eine Zahl ab 1 ein.' : !(runden >= 1 && runden <= 20) ? 'Durchgänge: 1 bis 20.'
      : !/^\d{4}-\d{2}-\d{2}$/.test(datum) || datum > heuteISO() ? 'Bitte wähle ein Datum bis heute.' : '';
    const hinweis = d.querySelector('[role="alert"]');
    hinweis.textContent = fehler;
    hinweis.hidden = !fehler;
    if (fehler) return;
    const einh = u.art === 'zaehlen' ? 'z' : 's';
    S().verlauf = verlaufZusammen(S().verlauf, [{ id: neueKennung(), datum, einheit: ('Zwischendurch: ' + u.name).slice(0, 80), sekunden: Math.max(1, runden * (einh === 'z' ? wert * 3 : wert)),
      stimmung: '', urteil: '', uebungen: [{ id: u.id, wert, einh }] }]);
    store.sichern();
    d.close();
    zeichne();
  });
  d.querySelector('[data-nein]').addEventListener('click', () => d.close());
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
  d.scrollTop = 0;
}

// Von außen gestartet: ?start=eintragen oder ?start=aktiv (Web), in der Android-App über die Brücke
function startziel(wohin) {
  if (wohin !== 'eintragen' && wohin !== 'aktiv') return;
  if (document.getElementById('splash')) return void setTimeout(() => startziel(wohin), 400);
  if (lauf) return;
  if (wohin === 'aktiv') gehe('aktiv');
  else eintragenFenster();
  zurueckMerken();
}
function huelleStartziel() {
  if (huelleDa()) huelle('info').then(a => startziel(a && a.start)).catch(() => {});
}
window.addEventListener('load', () => {
  const wohin = new URLSearchParams(location.search).get('start');
  if (wohin) {
    history.replaceState(history.state, '', location.pathname);
    startziel(wohin);
  }
  huelleStartziel();
  // Installiert soll der Speicher nicht einfach geräumt werden, wenn das Gerät Platz braucht
  if (navigator.storage && navigator.storage.persist && (huelleDa() || matchMedia('(display-mode: standalone)').matches)) navigator.storage.persist().catch(() => {});
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') huelleStartziel(); });
document.addEventListener('click', e => { if (e.target.closest('[data-a="eintragen"]')) eintragenFenster(); });
