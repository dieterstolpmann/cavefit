// Die Seiten: jede Funktion liefert [Titel, Unterzeile, HTML]. Die Ereignisse hängen in app.js (data-a).
const EIGENE_SYM = {
  heute: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  uebungen: '<circle cx="12" cy="4.5" r="2"/><path d="M5 7l5 3v5l-3 6M19 7l-5 3v5l3 6M10 10h4"/>',
  verlauf: '<path d="M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M9 15l2 2 4-4"/>',
  menue: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  kalender: '<path d="M5 5h14v15H5zM5 9h14M9 3v4M15 3v4"/>',
  herz: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  dehnen: '<path d="M12 3v6M8 21l4-8 4 8M5 12l7-3 7 3"/>',
  zu: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  kreis: '<circle cx="12" cy="12" r="9"/>',
  video: '<path d="M3 6h18v12H3zM10 9l5 3-5 3z"/>',
  laden: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>',
  aktiv: '<circle cx="14" cy="4.5" r="2"/><path d="M8 12l2-4 3-1 2 4 3 1.5M13 7l-2 7 3 3 1 4M11 14l-4 7"/>'
};
function svgZeichen(pfad, g) {
  const n = g || 22;
  return '<svg viewBox="0 0 24 24" width="' + n + '" height="' + n + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pfad + '</svg>';
}
function sym(name, g) { return EIGENE_SYM[name] ? svgZeichen(EIGENE_SYM[name], g) : Geruest.symbol(name, g); }

const sauber = x => String(x).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const karte = x => '<div class="karte">' + x + '</div>';
const ab = x => '<h3 class="ab">' + x + '</h3>';
const text = x => '<div class="text">' + x + '</div>';
const fuss = x => '<p class="fuss">' + x + '</p>';
const appFuss = () => '<p class="fuss einzeile">2026 by Dieter Stolpmann with Claude Code · ' + versionText() + '</p>';
// Zeile, die zu einer Seite führt
const zeile = (seite, icon, titel, unter, arg) => '<button type="button" class="zeile" data-a="gehe" data-seite="' + seite + '"'
  + (arg !== undefined ? ' data-arg="' + sauber(arg) + '"' : '') + '>' + sym(icon) + '<span class="m"><b>' + titel + '</b>'
  + (unter ? '<small>' + unter + '</small>' : '') + '</span>' + sym('pfeil', 18) + '</button>';
// Auswahl mit Knöpfen; aktuell = Wert, der gerade gilt
const knopfReihe = (aktion, feld, werte, aktuell) => '<div class="wahl" role="group">' + werte.map(([w, l]) =>
  '<button type="button" data-a="' + aktion + '"' + (feld ? ' data-feld="' + feld + '"' : '') + ' data-wert="' + w + '" aria-pressed="' + (String(aktuell) === String(w)) + '"'
  + (String(aktuell) === String(w) ? ' class="an"' : '') + '>' + l + '</button>').join('') + '</div>';
const auswahl = (titel, unter, aktion, feld, werte) => '<div class="breit"><div class="k"><span class="m"><b>' + titel + '</b>'
  + (unter ? '<small>' + unter + '</small>' : '') + '</span></div>' + knopfReihe(aktion, feld, werte, E()[feld]) + '</div>';
const schalter = (feld, titel, unter) => '<label class="zeile"><span class="m"><b>' + titel + '</b><small>' + unter + '</small></span>'
  + '<input type="checkbox" class="schalter" data-key="' + feld + '"' + (E()[feld] ? ' checked' : '') + '></label>';
const texte = liste => liste.map(([titel, inhalt]) => ab(titel) + karte(text('<p>' + inhalt + '</p>'))).join('');

// Bild einer Übung, mit Ersatz: Figur 2 nimmt Figur 1, fehlt auch das, steht „Bild folgt“ (siehe app.js)
function figurBild(u, klasse) {
  const f = E().figur;
  return '<img class="' + (klasse || 'muster') + '" loading="lazy" src="img/uebungen/' + u.id + '-' + f + '.jpg" data-bild="' + u.id + '" data-figur="' + f
    + '" alt="' + sauber(u.name + ', ' + FIGUREN[f]) + '">';
}
function uebungZeile(u, unter) {
  const bild = u.eigen ? '<span class="klein eigen-kachel">' + sym('stern', 20) + '</span>' : figurBild(u, 'klein');
  return '<button type="button" class="zeile" data-a="gehe" data-seite="detail" data-arg="' + sauber(u.id) + '">' + bild
    + '<span class="m"><b>' + sauber(u.name) + '</b><small>' + sauber(unter !== undefined ? unter : u.artText) + '</small></span>' + sym('pfeil', 18) + '</button>';
}

const ignorierKnopf = id => '<button type="button" class="neben" data-a="ignorieren" data-arg="' + sauber(id) + '">'
  + (ignoriert(id) ? 'Wieder verwenden' : 'Diese Übung ignorieren') + '</button>';

// Abfolge einer Übung mit den eigenen Werten, dazu einfacher / schwieriger und das Zahnrad zum Festlegen
let zahnradOffen = '';
const SYM_ZAHNRAD = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>';
const SYM_PLUS = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const SYM_START = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
// Hinter dem Zahnrad: eigene Werte und das Ignorieren
// Zahnrad: die Werte je Trainingszeit (Kurz, Mittel, Lang), Art der Übung, eigene Werte und Ignorieren
let zahnradVariante = '';
function zahnradTeil(u) {
  if (zahnradOffen !== u.id) return '';
  const v = zahnradVariante || variante(E().dauer);
  const g = grundwerte(u, v), w = werteVon(u, g, true);
  const feld = (name, titel, wert, mitVariante) => '<label class="zeile"><span class="m"><b>' + titel + '</b></span><input class="eingabe kurz" type="number" inputmode="numeric" data-wertfeld="' + name
    + '" data-id="' + sauber(u.id) + '"' + (mitVariante ? ' data-var="' + v + '"' : '') + ' min="' + WERTFELDER[name][0] + '" max="' + WERTFELDER[name][1] + '" value="' + wert + '"></label>';
  const varWahl = '<div class="breit"><div class="k"><span class="m"><b>Werte für</b><small>Je nach Trainingszeit: ' + VARIANTEN[v] + '</small></span></div>'
    + knopfReihe('zahnvar', '', [['kurz', 'Kurz'], ['mittel', 'Mittel'], ['lang', 'Lang']], v) + '</div>';
  const artZeile = ['zeit', 'halten', 'zaehlen'].includes(basisArt(u.id))
    ? '<div class="breit"><div class="k"><span class="m"><b>Zählt in</b><small>Aktiv-Zeit oder Wiederholungen</small></span></div>'
      + knopfReihe('artwahl', u.id, [['zeit', 'Aktiv-Zeit'], ['zaehlen', 'Wiederholungen']], u.art === 'zaehlen' ? 'zaehlen' : 'zeit') + '</div>' : '';
  const a = anp(u.id);
  return '<div id="werte">' + ab('Eigene Werte') + karte(varWahl + artZeile + vorschauBalken(schritteVon(g))
    + feld('saetze', 'Sätze', w.saetze, true) + feld('vor', 'Vorbereitung (s)', w.vor)
    + feld('wert', u.art === 'zaehlen' ? 'Wiederholungen' : 'Übungszeit (s)', w.wert, true)
    + (w.saetze > 1 ? feld('pause', 'Pause (s)', w.pause) : '') + feld('ende', 'Erholung am Ende (s)', w.ende))
    + '<p><small>Eigene Werte gelten in jeder Einheit. Sätze und Wiederholungen gelten für die gewählte Trainingszeit.</small></p>'
    + '<button type="button" class="neben" data-a="werte-weg" data-arg="' + sauber(u.id) + '"' + (Object.keys(a).length ? '' : ' disabled') + '>Zurück auf die Vorgabe</button>'
    + ignorierKnopf(u.id) + '</div>';
}
// Abfolge einer Übung, dazu einfacher / schwieriger
// Abfolge einer Übung mit den Werten der gewählten Variante, dazu einfacher / schwieriger und das Zahnrad
function abfolge(u) {
  const v = zahnradVariante || variante(E().dauer);
  const x = grundwerte(u, v), a = anp(u.id), n = schritteZahl(u.id);
  const einheit = u.art === 'zaehlen' ? ' Wdh.' : ' s';
  const schritte = schritteVon(x), offen = zahnradOffen === u.id;
  const zeilen = schritte.map(s => {
    const [phase, name, menge] = s.typ === 'bereit' ? ['bereit', 'Vorbereiten', s.dur + ' s']
      : s.typ === 'pause' ? [s.ende ? 'erholung' : 'ruhe', s.umsetzen ? 'Seite wechseln' : s.ende ? 'Erholung am Ende' : 'Pause', s.dur + ' s']
      : s.teil ? ['aktiv', (s.teil === 1 ? 'Erste' : 'Zweite') + ' Seite' + (s.n > 1 ? ' (Satz ' + s.nr + ')' : ''), s.wert + einheit]
      : ['aktiv', s.n > 1 ? 'Satz ' + s.nr : 'Üben', s.wert + einheit];
    return '<li class="' + phase + '"><span>' + name + '</span><b>' + menge + '</b></li>';
  }).join('');
  return '<div class="abzeile">' + ab('Abfolge') + '<button type="button" class="rund" data-a="zahnrad" data-arg="' + sauber(u.id) + '" aria-expanded="' + offen + '" aria-label="Werte festlegen oder ignorieren" title="Werte festlegen oder ignorieren">' + SYM_ZAHNRAD + '</button></div>'
    + karte(vorschauBalken(schritte) + '<ul class="abfolge">' + zeilen + '</ul>')
    + zahnradTeil(u)
    + '<div class="reihe" style="margin-top:10px"><button type="button" class="neben" data-a="schwer" data-d="-1" data-arg="' + sauber(u.id) + '">− Einfacher</button>'
    + '<button type="button" class="neben" data-a="schwer" data-d="1" data-arg="' + sauber(u.id) + '">+ Schwieriger</button></div>'
    + '<p><small>Gilt ab dem nächsten Mal' + (a.wert === undefined && n ? ', gerade ' + Math.abs(n) + (Math.abs(n) === 1 ? ' Stufe ' : ' Stufen ') + (n > 0 ? 'schwieriger' : 'einfacher') : '') + '. In Programmen können die Ausgangswerte etwas abweichen.'
    + (leichtGrund(u) ? ' Heute etwas leichter, wegen Muskelkater oder deiner Angaben.' : '') + '</small></p>';
}

// Weglassen: erst nachfragen, dann 5 Sekunden durchgestrichen stehen lassen (mit ↻ zurücknehmbar)
const streichen = {};
function wegFrage(id) {
  const u = ueber(id);
  if (!u) return;
  const d = document.createElement('dialog');
  d.className = 'namen';
  d.setAttribute('aria-labelledby', 'weg-titel');
  d.innerHTML = '<h2 id="weg-titel">Übung weglassen?</h2><p>' + sauber(u.name) + '</p>'
    + '<button type="button" class="gross" data-wie="heute">Nur heute</button>'
    + '<button type="button" class="neben" data-wie="immer">Dauerhaft ignorieren</button>'
    + '<button type="button" class="neben" data-wie="">Abbrechen</button>';
  d.querySelectorAll('[data-wie]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.wie && !streichen[id]) {
      streichen[id] = { immer: b.dataset.wie === 'immer', uhr: setTimeout(() => wegAnwenden(id), 5000) };
    }
    d.close();
    zeichne();
  }));
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
}
function wegAnwenden(id) {
  const w = streichen[id];
  if (!w) return;
  clearTimeout(w.uhr);
  delete streichen[id];
  if (w.immer) { if (!ignoriert(id)) E().ignoriert = [...(E().ignoriert || []), id]; }
  else S().heuteWeg = { datum: heuteISO(), ids: [...heuteWeg(), id] };
  store.sichern();
  if (ort.seite === 'heute') zeichne();
}
const wegAlleAnwenden = () => Object.keys(streichen).forEach(wegAnwenden);
function wegZurueck(id) {
  if (streichen[id]) clearTimeout(streichen[id].uhr);
  delete streichen[id];
  zeichne();
}
// Wird die App vorher verlassen, gilt die Wahl trotzdem
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') wegAlleAnwenden(); });
window.addEventListener('pagehide', wegAlleAnwenden);

// Was heute ansteht, als Zeilen für die Vorschau
function vorschauZeilen(schritte) {
  return schritte.map((b, idx) => {
    if (b.typ !== 'bereit') return '';
    const ues = [];
    for (let j = idx + 1; j < schritte.length && schritte[j].typ !== 'bereit'; j++) if (schritte[j].typ === 'uebung') ues.push(schritte[j]);
    const e = ues[0] || {};
    const menge = (e.n > 1 ? e.n + ' × ' : '') + (e.ganz || e.wert) + (e.art === 'zaehlen' ? ' Wdh.' : ' s');
    const u = ueber(b.id);
    const bild = u.eigen ? '<span class="klein eigen-kachel">' + sym('stern', 20) + '</span>' : figurBild(u, 'klein');
    const weg = streichen[u.id];
    return '<div class="mitx' + (weg ? ' durch' : '') + '"><button type="button" class="zeile" data-a="info" data-arg="' + sauber(u.id) + '" aria-haspopup="dialog">' + bild + '<span class="m"><b>' + sauber(u.name) + '</b><small>'
      + (b.statt ? 'statt ' + sauber(ueber(b.statt) ? ueber(b.statt).name : '') + ', passt zu deinem Befinden · ' : '') + menge + '</small></span></button>'
      + (weg ? '<button type="button" class="weg-x" data-a="weg-zurueck" data-arg="' + sauber(u.id) + '" aria-label="' + sauber(u.name) + ' doch behalten" title="Rückgängig">↻</button></div>'
        : '<button type="button" class="weg-x" data-a="heute-weg" data-arg="' + sauber(u.id) + '" aria-label="' + sauber(u.name) + ' weglassen" title="Weglassen">×</button></div>');
  }).join('');
}

// Dauer nur für heute ändern, neben der Überschrift „Heute dran“
function dauerKopf(h) {
  const jetzt = einmalDauer();
  // Standard: die Dauer aus den Einstellungen, an Tagen mit eigenem Plan dessen Länge
  const standard = h.art === 'plan' ? Math.max(1, Math.round(dauerVon(ohneWeg(planSchritte(h.tag))) / 60)) : E().dauer;
  return '<div class="abzeile">' + ab('Heute dran') + '<select id="heuteDauer" class="eingabe" aria-label="Dauer nur für heute">'
    + '<option value="0">Default (' + standard + ' Min)</option>'
    + DAUER_EINMAL.filter(m => m !== standard || m === jetzt).map(m => '<option value="' + m + '"' + (m === jetzt ? ' selected' : '') + '>Heute ' + m + ' Min</option>').join('') + '</select></div>';
}

// Kleines Fenster mit den Angaben zu einer Übung
function uebungFenster(id) {
  const u = ueber(id);
  if (!u) return;
  const d = document.createElement('dialog');
  d.className = 'namen info';
  d.setAttribute('aria-labelledby', 'info-titel');
  d.innerHTML = '<h2 id="info-titel">' + sauber(u.name) + '</h2>' + (u.eigen ? '' : figurBild(u, 'muster figur'))
    + (u.kurz ? '<p>' + u.kurz + '</p>' : '')
    + (u.achten.length ? '<p><b>Darauf achten</b></p><ul>' + u.achten.map(x => '<li>' + sauber(x) + '</li>').join('') + '</ul>' : '')
    + (u.stufen ? '<p><small>' + ['Leicht', 'Normal', 'Schwer'].map((w, i) => w + ': ' + u.stufen[i]).join(' · ') + '</small></p>' : '')
    + '<button type="button" class="gross">Schließen</button>'
    + (lauf ? '' : '<button type="button" class="neben mit-symbol" data-a="einstellen" data-arg="' + sauber(u.id) + '">' + SYM_ZAHNRAD + ' Ablauf anpassen</button>');
  d.querySelector('button').addEventListener('click', () => d.close());
  // umgeschaltet bzw. geöffnet wird in app.js
  d.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => d.close()));
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
  d.scrollTop = 0;
}

// ---------- Heute ----------
function heuteGeschafft() {
  const heute = S().verlauf.filter(e => e.datum === heuteISO());
  if (!heute.length) return '';
  const minuten = Math.max(1, Math.round(heute.reduce((s, e) => s + e.sekunden, 0) / 60));
  return karte('<button type="button" class="zeile geschafft" data-a="gehe" data-seite="verlauf"><span class="haken">✓</span><span class="m"><b>Heute schon ' + minText(minuten) + ' in Bewegung</b><small>'
    + sauber(heute.map(e => e.einheit).join(', ')) + '</small></span>' + sym('pfeil', 18) + '</button>');
}
const nebenbei = () => karte('<button type="button" class="zeile" data-a="eintragen">' + sym('plus') + '<span class="m"><b>Etwas gemacht? Eintragen</b><small>Gartenarbeit, Schwimmen, eine Übung zwischendurch …</small></span>' + sym('pfeil', 18) + '</button>'
  + zeile('aktiv', 'aktiv', 'Raus an die Luft', 'Spaziergang, Wanderung oder Radtour starten'));
// Neue, leere Android-App: an die Daten aus dem Browser erinnern
const umzugHinweis = () => (huelleDa() && !S().verlauf.length ? karte(zeile('daten', 'daten', 'Schon im Browser genutzt?', 'Hier deine gesicherte Datei laden')) : '');
// Nur im Browser: Wo die Daten liegen. Die Android-App hat einen eigenen Speicher (siehe huelle.js).
const WO_LIEGT = 'Deine Daten liegen in deinem Browser (z. B. Chrome). Beim Löschen der Websitedaten sind sie weg, auch wenn die App auf dem Startbildschirm liegt.';
const SPEICHER_HINWEIS = 'cavefit.speicherhinweis'; // „1“ = nicht mehr zeigen
function speicherHinweisWeg() { try { localStorage.setItem(SPEICHER_HINWEIS, '1'); } catch (e) { speicherFehler(); } }
// Schützt der Abgleich wirklich? Erst nach einem gelungenen Abgleich und ohne offenen Fehler („kein Netz“ zählt nicht)
function abgleichSchuetzt() {
  const s = abgleich.stand();
  return abgleich.an() && !!s.ok && (!s.fehler || s.fehler === 'netz');
}
// Erinnerung auf „Heute“: nur, wenn es etwas zu verlieren gibt und kein Abgleich schützt
function speicherHinweis() {
  let weg = false;
  try { weg = localStorage.getItem(SPEICHER_HINWEIS) === '1'; } catch (e) { /* kein Speicher */ }
  if (huelleDa() || weg || abgleichSchuetzt() || !(S().verlauf.length || S().archiv.length || S().folgen.length)) return '';
  return '<div class="karte speicher-hinweis">' + text('<p>' + WO_LIEGT + (abgleich.an()
    ? ' Der Geräte-Abgleich ist eingeschaltet, hat aber nicht geklappt. Sieh im Menü unter „Geräte-Abgleich“ nach.'
    : ' Eine Sicherungsdatei oder der Geräte-Abgleich schützt dich davor.') + '</p>')
    + '<div class="knoepfe"><button type="button" class="neben" data-a="gehe" data-seite="daten">Daten sichern</button>'
    + '<button type="button" class="neben" data-a="speicher-weg">Nicht mehr zeigen</button></div></div>';
}
function heuteSeite() {
  const h = heuteAufbau(), tag = heuteTagIndex();
  const minuten = Math.max(1, Math.round(dauerVon(h.schritte || []) / 60));
  const uebungsTeil = () => '<h2>' + sauber(h.titel) + '</h2>'
    + '<p>Etwa ' + minuten + ' Minuten, mit Vorlauf und Pausen.' + (einmalDauer() && h.art !== 'folge' ? ' Nur heute geändert.' : '') + '</p>'
    + '<button type="button" class="gross" data-a="los" data-quelle="heute">Los geht’s</button>'
    + '<button type="button" class="neben" data-a="gehe" data-seite="uebungen">Andere Einheit wählen</button>';
  // eigene Liste gewählt: Zahnrad zum Bearbeiten und Löschen
  const zahnrad = h.art === 'folge' ? '<button type="button" class="rund heute-zahnrad" data-a="gehe" data-seite="folge" data-arg="' + sauber(S().folgeWahl) + '" aria-label="' + sauber(h.titel) + ' bearbeiten oder löschen" title="Bearbeiten oder löschen">' + SYM_ZAHNRAD + '</button>' : '';
  const hero = karte('<div class="heute' + (zahnrad ? ' mit-zahnrad' : '') + '">' + zahnrad
    + (nameVon() ? '<p class="gruss">Hallo, ' + sauber(nameVon()) + '!</p>' : '')
    + (h.art === 'video' ? videoHero(h) : uebungsTeil())
    + '</div>');
  const weg = heuteWeg().length;
  const vorschau = h.art === 'video' ? '' : (h.art === 'folge' ? ab('Heute dran') : dauerKopf(h)) + karte(vorschauZeilen(h.schritte) || text('<p>Heute ist nichts übrig.</p>'))
    + (weg ? '<button type="button" class="neben" data-a="heute-zurueck">' + weg + ' weggelassen · zurückholen</button>' : '');
  const belegt = minutenJeTag(), tage = wocheTage(0);
  const trainiert = tageMitEinheit(0, belegt).length;
  const woche = karte('<div class="woche">' + tage.map((d, i) => '<span class="tag"><span class="punkt'
    + (belegt[d] > 0 ? ' ja' : '') + (d === heuteISO() ? ' jetzt' : '') + (E().trainingstage.includes(i) && !(belegt[d] > 0) ? ' trainingstag' : '')
    + '">' + (belegt[d] > 0 ? '✓' : '') + '</span>' + WKURZ[i] + '</span>').join('') + '</div>'
    + text('<p>Geschafft: ' + trainiert + ' von ' + E().ziel + ' Tagen. Gestrichelt sind deine Trainingstage.</p><p><small>Jeder Tag zählt. Ein ausgelassener Tag ist kein Problem.</small></p>'));
  const w = befindenHeute(), info = Object.entries(w).filter(x => x[1]).map(([z, v]) => ZONEN[z] + (v === 'weh' ? ' tut weh' : ': Muskelkater'));
  const stand = info.length && S().befinden.datum && S().befinden.datum !== heuteISO() ? ' (Stand vom ' + deutschDatum(S().befinden.datum) + ')' : '';
  // Trainingsziel: wie viele passende Übungen bleiben nach den Einschränkungen übrig
  const zielOn = h.art !== 'video' && E().trainingsziel && E().trainingsziel !== 'keins';
  const zielAnzahl = zielOn ? alleUebungen().filter(u => zielPasst(u) && !blockiert(u.id)).length : 0;
  const ziel = zielOn ? karte(text('<p><b>Ziel: ' + ZIELE[E().trainingsziel] + '.</b>' + (zielAnzahl < 3 ? (zielAnzahl === 1 ? ' Wegen deiner Angaben bleibt dafür nur eine Übung übrig.' : ' Wegen deiner Angaben bleiben dafür nur ' + zielAnzahl + ' Übungen übrig.') : ' Passende Übungen kommen öfter dran.') + '</p>')) : '';
  return ['Heute', WTAGE[tag] + ', ' + deutschDatum(heuteISO()),
    ab('Befinden') + karte('<div class="mitx">' + zeile('befinden', 'herz', 'Wie geht’s dir heute?', (info.length ? info.join(' · ') + stand : 'Muskelkater oder Schmerzen angeben'))
      + '<button type="button" class="chip-gut" data-a="alles-gut">Alles gut</button></div>')
    + apkHinweis() + umzugHinweis()
    + tourHinweis()
    + heuteGeschafft()
    + folgeWahlLeiste()
    + ziel
    + hero
    + nebenbei()
    + speicherHinweis()
    + vorschau
    + ab('Diese Woche') + woche
    + ab('Mehr') + karte(videoZugang() + zeile('plan', 'kalender', 'Mein Wochenplan', planText()) + zeile('dehnen', 'dehnen', 'Dehnen', 'Nach Radtour, Wanderung, langem Sitzen'))];
}

// Alles zu YouTube lässt sich im Menü ausblenden
const videoZugang = () => (E().youtube ? zeile('videos', 'video', 'Videos zum Mitmachen', 'Aussuchen, ausblenden, eigene hinzufügen') : '');
const planText = () => 'Tage, Übungen, Zeiten' + (E().youtube ? ' oder Video' : '');

// ---------- Übungen ----------
function uebungenSeite() {
  return ['Übungen', 'Nachschlagen, Programme, eigene',
    ab('Nachschlagen') + karte(zeile('alle', 'uebungen', 'Alle Übungen', 'Mit Erklärung und worauf du achten musst') + zeile('eigen', 'plus', 'Eigene Übung anlegen', 'Name, Art und Notiz') + videoZugang())
    + folgenBlock()
    + ab('Programme mit fester Dauer') + karte(EINHEITEN.map((e, i) => zeile('einheit', 'stern', e.name, e.minuten + ' Minuten · ' + e.text, i)).join(''))
    + ab('Dein Plan') + karte(zeile('plan', 'kalender', 'Mein Wochenplan', planText()) + zeile('befinden', 'herz', 'Wie geht’s dir heute?', 'Muskelkater oder Schmerzen angeben') + zeile('dehnen', 'dehnen', 'Dehnen', 'Nach Radtour, Wanderung, langem Sitzen'))];
}
function alleSeite() {
  const gruppen = GRUPPEN.map((g, i) => ab(g) + karte(alleUebungen().filter(u => u.g === i && !ignoriert(u.id)).map(u => uebungZeile(u)).join(''))).join('');
  const meine = S().eigene.filter(e => !ignoriert(e.id));
  const eigene = meine.length ? ab('Eigene Übungen') + karte(meine.map(e => uebungZeile(ueber(e.id))).join('')) : '';
  const aus = (E().ignoriert || []).map(ueber).filter(Boolean);
  const liste = aus.length ? ab('Ignoriert') + karte(aus.map(u => uebungZeile(u, 'Antippen, um sie wieder zu verwenden')).join('')) : '';
  return ['Alle Übungen', 'Antippen für Erklärung', gruppen + eigene + liste];
}
function detailSeite(id) {
  const u = ueber(id);
  if (!u) return ['Übung', '', karte(text('<p>Diese Übung gibt es nicht mehr.</p>'))];
  const meiden = u.meiden.map(m => BESCHWERDEN[m]).join(', ');
  const heuteLieber = !ignoriert(id) && blockiert(id);
  const aus = ignoriert(id);
  const knopf = (klasse, aktion, name, inhalt, mehr) => '<button type="button" class="rund ' + klasse + '" data-a="' + aktion + '" data-arg="' + sauber(id) + '" aria-label="' + name + '" title="' + name + '"' + (mehr || '') + '>' + inhalt + '</button>';
  const leiste = aus ? '' : knopf('links', 'folge-dazu', 'Zu einer Sequenz hinzufügen', SYM_PLUS) + knopf('rechts', 'einzel', 'Einzeln starten', SYM_START);
  const bild = '<div class="bildkopf' + (u.eigen ? ' ohnebild' : '') + '">' + (u.eigen ? '' : figurBild(u, 'muster figur')) + leiste + '</div>';
  const kopf = karte(text(bild + (aus ? '<p><b>Diese Übung ist ignoriert</b> und kommt in keiner Einheit vor.</p><p><button type="button" class="neben" data-a="ignorieren" data-arg="' + sauber(id) + '">Wieder verwenden</button></p>' : '') + (u.kurz ? '<p>' + u.kurz + '</p>' : '')
    + (heuteLieber ? '<p><b>Heute lieber auslassen.</b> Passt nicht zu deinem Befinden oder zu deinen Einschränkungen. Beim Einzelstart wird eine passende Übung gezeigt.</p>' : '')));
  const achten = u.achten.length ? ab('Darauf achten') + karte(text('<ul class="text">' + u.achten.map(x => '<li>' + sauber(x) + '</li>').join('') + '</ul>')) : '';
  const stufen = u.stufen ? ab('Drei Stufen') + karte(text(['Leicht', 'Normal', 'Schwer'].map((w, i) => '<p><b>' + w + ':</b> ' + u.stufen[i] + '</p>').join(''))) : '';
  const belast = belastungVon(id).map(k => BELASTUNG[k]);
  const angaben = karte(text('<p><b>Art:</b> ' + sauber(u.artText) + '</p>'
    + (meiden ? '<p><b>Vorsicht bei Beschwerden:</b> ' + meiden + '</p>' : '')
    + (belast.length ? '<p><b>Belastet:</b> ' + belast.join(', ') + '</p>' : '')
    + (u.nach ? '<p><b>Gut nach:</b> ' + u.nach.map(n => NACH[n]).join(', ') + '</p>' : '')));
  const favKnopf = '<button type="button" class="neben" data-a="fav" data-arg="' + sauber(id) + '">' + (favorit(id) ? 'Favorit entfernen' : 'Als Favorit merken') + '</button>';
  const knoepfe = '<div class="knoepfe">' + favKnopf + (u.eigen ? '<button type="button" class="neben" data-a="eigen-weg" data-arg="' + sauber(id) + '">Eigene Übung löschen</button>' : '') + '</div>';
  return [u.name, u.eigen ? 'Eigene Übung' : GRUPPEN[u.g], kopf + abfolge(u) + achten + stufen + angaben + knoepfe];
}
function einheitSeite(i) {
  const e = EINHEITEN[i];
  if (!e) return ['Programm', '', karte(text('<p>Dieses Programm gibt es nicht.</p>'))];
  const v = variante(e.minuten);
  const liste = e.liste.map(x => {
    const u = ueber(x[0]), z = zeileVon(u, v, u.art === basisArt(x[0]) ? x[1] : undefined);
    return uebungZeile(u, (z.runden > 1 ? z.runden + ' × ' : '') + z.wert + (u.art === 'zaehlen' ? ' Wdh.' : ' s'));
  }).join('');
  return [e.name, e.minuten + ' Minuten', karte(text('<p>' + e.text + '</p><p><small>Die App füllt die Zeit: erst Sätze, dann weitere Übungen. Passt eine Übung nicht mehr hinein, kommt sie nicht dran. Für diese Dauer: ' + VARIANTEN[v] + '.</small></p>'))
    + ab('Übungen in diesem Programm') + karte(liste)
    + '<div class="knoepfe"><button type="button" class="gross" data-a="los" data-quelle="einheit" data-arg="' + i + '">Los geht’s</button></div>'];
}
function eigenSeite() {
  const form = karte('<form id="eigenForm" class="text">'
    + '<p><label>Name der Übung<input class="eingabe" name="name" required maxlength="60"></label></p>'
    + '<p><label>Art<select class="eingabe" name="art"><option value="zeit">Zeit</option><option value="halten">Halten</option><option value="zaehlen">Zähler</option></select></label></p>'
    + '<p><label>Worauf achten (freiwillig)<input class="eingabe" name="notiz" maxlength="200"></label></p>'
    + '<button type="submit" class="gross">Speichern</button></form>');
  const liste = S().eigene.length ? ab('Deine eigenen Übungen') + karte(S().eigene.map(e => uebungZeile(ueber(e.id))).join('')) : '';
  return ['Eigene Übung', 'Name, Art und Notiz', form + liste];
}

// ---------- Wochenplan ----------
function planEintrag(tag) { return S().plan[tag] || (S().plan[tag] = { art: 'ue', video: '', liste: [] }); }
function planSeite() {
  const tag = planTag, p = planEintrag(tag);
  const tage = '<div class="wahl" role="group" aria-label="Wochentag">' + WKURZ.map((n, i) => '<button type="button" data-a="plantag" data-wert="' + i + '"'
    + (i === tag ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + n + (S().plan[i] && (S().plan[i].liste.length || S().plan[i].video) ? ' •' : '') + '</button>').join('') + '</div>';
  let h = tage + ab(WTAGE[tag]) + (E().youtube ? karte('<div class="breit">' + knopfReihe('planart', '', [['ue', 'Eigene Übungen'], ['video', 'YouTube-Video']], p.art) + '</div>') : '');
  if (p.art === 'video' && !E().youtube) {
    h += karte(text('<p>Für diesen Tag ist ein Video eingetragen. YouTube ist im Menü ausgeblendet, der Eintrag bleibt gespeichert.</p>'));
  } else if (p.art === 'video') {
    h += karte(text('<p><label>Link zum YouTube-Video<input class="eingabe" id="videoLink" type="url" value="' + sauber(p.video) + '" placeholder="https://www.youtube.com/watch?v=…"></label></p>'
      + (videoOk(p.video) ? '<p><a href="' + sauber(p.video) + '" target="_blank" rel="noopener noreferrer">Auf YouTube öffnen</a></p>' : '<p><small>Link einfügen, dann steht das Video an diesem Tag bereit.</small></p>')));
  } else {
    const optionen = (x) => GRUPPEN.map((g, gi) => '<optgroup label="' + g + '">' + UEBUNGEN.filter(u => u.g === gi && (u.id === x.id || !ignoriert(u.id))).map(u =>
      '<option value="' + u.id + '"' + (u.id === x.id ? ' selected' : '') + '>' + sauber(u.name) + '</option>').join('') + '</optgroup>').join('')
      + (S().eigene.length ? '<optgroup label="Eigene Übungen">' + S().eigene.filter(e => e.id === x.id || !ignoriert(e.id)).map(e => '<option value="' + e.id + '"' + (e.id === x.id ? ' selected' : '') + '>' + sauber(e.name) + '</option>').join('') + '</optgroup>' : '');
    const stell = (i, feld, wert, name) => '<div class="stell"><small>' + name + '</small><span>'
      + '<button type="button" class="rund" data-a="st" data-i="' + i + '" data-feld="' + feld + '" data-d="-1" aria-label="' + name + ' weniger">−</button>'
      + '<b>' + wert + '</b><button type="button" class="rund" data-a="st" data-i="' + i + '" data-feld="' + feld + '" data-d="1" aria-label="' + name + ' mehr">+</button></span></div>';
    h += p.liste.map((x, i) => {
      const u = ueber(x.id) || { art: 'zeit' };
      return karte('<div class="text"><p class="kopfz"><select class="eingabe" data-plan-ue="' + i + '" aria-label="Übung">' + optionen(x) + '</select>'
        + '<button type="button" class="rund" data-a="plan-weg" data-i="' + i + '" aria-label="Übung entfernen">×</button></p>'
        + '<div class="stellen">' + stell(i, 'wert', planWert(x), u.art === 'zaehlen' ? 'Wiederholungen' : 'Sekunden')
        + stell(i, 'pause', x.pause, 'Pause (s)') + stell(i, 'runden', x.runden, 'Durchgänge') + '</div></div>');
    }).join('');
    h += p.liste.length < 4 ? '<button type="button" class="neben" data-a="plan-neu">+ Übung hinzufügen (' + p.liste.length + ' von 4)</button>' : '';
    if (p.liste.length) h += fuss('Etwa ' + listeDauerMin(p.liste) + ' Minuten. Mit Vorlauf und Pausen.');
  }
  return ['Mein Wochenplan', 'Je Tag eigene Übungen oder ein Video', h];
}

// ---------- Befinden ----------
function befindenSeite() {
  const w = befindenHeute();
  return ['Wie geht’s dir heute?', 'Bleibt, bis du es änderst oder „Gut“ wählst',
    karte(text('<p>Tippe an, wo etwas ist. Tut etwas weh, lässt die App die Übung aus. Bei Muskelkater macht sie die Übungen leichter.</p>'
      + '<div class="knoepfe"><button type="button" class="gross" data-a="alles-gut">Alles gut</button></div>'))
    + karte(Object.entries(ZONEN).map(([z, n]) => '<div class="koerper"><b>' + n + '</b>' + zonenWahl(z, w) + '</div>').join(''))
    + karte(text('<p><small>Bei starken oder anhaltenden Schmerzen, Schwellung oder nach einem Sturz: nicht üben, sondern ärztlich fragen.</small></p>'))];
}
// Drei Antworten je Körperstelle; „Gut“ ist grün, wenn es gilt
function zonenWahl(z, w) {
  return '<div class="wahl" role="group" aria-label="' + ZONEN[z] + '">' + [['', 'Gut'], ['kater', 'Muskelkater'], ['weh', 'Tut weh']].map(([x, l]) => {
    const an = (w[z] || '') === x;
    return '<button type="button" data-a="zone" data-feld="' + z + '" data-wert="' + x + '" aria-pressed="' + an + '" class="' + (an ? (x ? 'an' : 'an gut') : '') + '">' + l + '</button>';
  }).join('') + '</div>';
}

// ---------- Dehnen ----------
let dehnNach = 'rad';
function dehnenSeite() {
  const liste = alleUebungen().filter(u => u.nach && u.nach.includes(dehnNach) && !ignoriert(u.id))
    .map(u => uebungZeile(u, blockiert(u.id) ? 'Heute lieber auslassen' : '30 Sekunden je Seite')).join('');
  return ['Dehnen', 'Auch einfach zwischendurch',
    '<div class="wahl" role="group" aria-label="Wonach">' + Object.entries(NACH).map(([k, n]) => '<button type="button" data-a="dehnnach" data-wert="' + k + '"'
      + (k === dehnNach ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + n + '</button>').join('') + '</div>'
    + ab('Gut nach: ' + NACH[dehnNach]) + karte(liste)
    + karte(text('<p><small>Sanft dehnen: Es darf ziehen, aber nicht weh tun. Nicht wippen.</small></p>'))];
}

// ---------- Fortschritt ----------
function saeulen(werte, namen, einheit) {
  const max = Math.max(1, ...werte);
  return '<div class="saeulen">' + werte.map((w, i) => '<span class="s" title="' + sauber(namen[i]) + ': ' + Math.round(w) + ' ' + einheit + '"><b>' + (w ? Math.round(w) : '') + '</b><i style="height:' + (w / max * 76) + 'px"></i><small>' + sauber(namen[i]) + '</small></span>').join('') + '</div>';
}
function tabelle(werte, namen, einheit) {
  return '<details><summary>Als Tabelle</summary><table>' + werte.map((w, i) => '<tr><th>' + sauber(namen[i]) + '</th><td>' + Math.round(w) + ' ' + einheit + '</td></tr>').join('') + '</table></details>';
}
function diagramm(titel, werte, namen, einheit, unter) {
  return '<div class="text"><p><b>' + titel + '</b>' + (unter ? '<br><small>' + unter + '</small>' : '') + '</p>' + saeulen(werte, namen, einheit) + tabelle(werte, namen, einheit) + '</div>';
}
// Zurücksetzen und Wiederherstellen der Statistik (Ereignisse in app.js)
function statistikAktionen() {
  const knoepfe = [];
  if (S().verlauf.length) knoepfe.push('<button type="button" class="neben" data-a="stat-reset">Statistik zurücksetzen</button>');
  if (S().archiv.length) knoepfe.push('<button type="button" class="neben" data-a="stat-wieder">Zurückgesetzte Statistik wiederherstellen</button>');
  return knoepfe.length ? '<div class="knoepfe">' + knoepfe.join('') + '</div>' : '';
}
// ---------- Menü ----------
let datenMeldung = '';
// Größere Abschnitte im Menü sind eingeklappt; was offen ist, bleibt beim Neuzeichnen offen
const offeneKlappen = new Set();
document.addEventListener('toggle', e => {
  const k = e.target.dataset && e.target.dataset.klapp;
  if (k) offeneKlappen[e.target.open ? 'add' : 'delete'](k);
}, true);
const klapp = (id, titel, unter, inhalt) => '<details class="klapp" data-klapp="' + id + '"' + (offeneKlappen.has(id) ? ' open' : '') + '><summary><span class="m"><b>'
  + titel + '</b><small>' + unter + '</small></span>' + sym('pfeil', 18) + '</summary>' + karte(inhalt) + '</details>';
function menueSeite() {
  const e = E();
  const figuren = '<div class="breit"><div class="k"><span class="m"><b>Figur auf den Bildern</b><small>Gilt für alle Übungsbilder</small></span></div>'
    + knopfReihe('set', 'figur', Object.entries(FIGUREN), e.figur) + '<div class="proben">'
    + Object.keys(FIGUREN).map(f => '<button type="button" data-a="set" data-feld="figur" data-wert="' + f + '"' + (e.figur === f ? ' class="an"' : '') + ' aria-label="' + FIGUREN[f] + '">'
      + '<img src="img/uebungen/kniebeuge-' + f + '.jpg" alt="" loading="lazy"><span>' + FIGUREN[f] + '</span></button>').join('') + '</div></div>';
  const tage = '<div class="breit"><div class="k"><span class="m"><b>Trainingstage</b><small>Die Tage, an denen du üben willst</small></span></div><div class="wahl">'
    + WKURZ.map((n, i) => '<button type="button" data-a="trainingstag" data-wert="' + i + '" aria-pressed="' + e.trainingstage.includes(i) + '"'
      + (e.trainingstage.includes(i) ? ' class="an"' : '') + '>' + n + '</button>').join('') + '</div></div>';
  const rueck = '<div class="breit"><div class="k"><span class="m"><b>Darauf Rücksicht nehmen</b><small>Die App lässt Übungen für diese Stellen aus</small></span></div><div class="wahl">'
    + Object.entries(BESCHWERDEN).map(([k, n]) => '<button type="button" data-a="meiden" data-wert="' + k + '" aria-pressed="' + e.meiden.includes(k) + '"'
      + (e.meiden.includes(k) ? ' class="an"' : '') + '>' + n + '</button>').join('') + '</div></div>';
  const darst = knopfReihe('darstellung', '', [['standard', 'Standard'], ['hell', 'Hell'], ['dunkel', 'Dunkel']], Geruest.darstellung());
  const ziele = '<div class="breit"><div class="k"><span class="m"><b>Trainingsziel</b><small>Passende Übungen kommen in „Heute“ öfter dran</small></span></div>'
    + '<select id="trainingsziel" class="eingabe" aria-label="Trainingsziel">' + Object.entries(ZIELE).map(([k, n]) => '<option value="' + k + '"' + (e.trainingsziel === k ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div>';
  const einschr = Object.entries(BELASTUNG).map(([k, n]) => '<div class="breit"><div class="k"><span class="m"><b>' + n + '</b></span></div><div class="wahl" role="group" aria-label="' + n + '">'
      + [['ok', 'OK'], ['beeintr', 'Beeinträchtigt'], ['schonen', 'Schonen']].map(([w, l]) => '<button type="button" data-a="belastung" data-feld="' + k + '" data-wert="' + w + '"'
      + (e.belastung[k] === w ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>').join('') + '</div></div>').join('')
    + '<p><small>Ersetzt keinen ärztlichen Rat. Der kurze Fragebogen erscheint beim Start; hier kannst du ihn jederzeit ändern.</small></p>';
  const werte = '<p><small>Setzt alle Übungswerte (Sätze, Zeiten, Wiederholungen, Art, Einfacher und Schwieriger) und die Zeitvorgaben zurück. Verlauf, Plan, Name, Favoriten und Einschränkungen bleiben.</small></p>'
    + '<div class="knoepfe"><button type="button" class="neben" data-a="werte-alle">Alle Werte auf Standard</button>'
    + (S().werteSnap ? '<button type="button" class="neben" data-a="werte-zurueck">Rückgängig: vorherige Werte zurückholen</button>' : '') + '</div>';
  const takt = '<div class="breit"><div class="k"><span class="m"><b>Takt</b><small>' + taktText(taktStandard()) + ' je Wiederholung, je Übung in der Übung änderbar</small></span></div>'
    + '<input type="range" id="taktStandard" min="' + TAKT_MIN + '" max="' + TAKT_MAX + '" step="0.5" value="' + taktStandard() + '" aria-label="Takt in Sekunden je Wiederholung" style="width:100%"></div>';
  const lautstaerke = '<div class="breit"><div class="k"><span class="m"><b>Lautstärke der Töne</b><small>' + (e.lautstaerke ?? 60) + ' %</small></span></div>'
    + '<input type="range" id="lautstaerke" min="0" max="100" step="5" value="' + (e.lautstaerke ?? 60) + '" aria-label="Lautstärke der Töne" style="width:100%"></div>';
  const darstRow = '<div class="breit"><div class="k"><span class="m"><b>Darstellung</b><small>Standard folgt dem Gerät</small></span></div>' + darst.replace('<div class="wahl" role="group">', '<div class="wahl" role="group" aria-label="Darstellung">') + '</div>';
  return ['Menü', 'Einstellungen, Hilfe und Infos',
    (datenMeldung ? karte(text('<p role="status">' + datenMeldung + '</p>')) : '')
    + karte('<div class="appkarte"><img src="img/icon-512.png" alt=""><span><b>CAVEfit</b><small>Aktiv, beweglich, entspannt – direkt zu Hause.</small></span></div>')
    + ab('Dein Name') + karte('<form id="nameForm" class="text"><div class="namezeile"><input class="eingabe" name="name" maxlength="30" value="' + sauber(nameVon())
      + '" placeholder="Vorname" aria-label="Dein Name"><button type="submit" class="neben">Speichern</button>'
      + (nameVon() ? '<button type="button" class="rund" data-a="name-weg" aria-label="Name löschen" title="Name löschen">×</button>' : '')
      + '</div><p><small>Bleibt nur auf diesem Gerät.</small></p></form>')
    + ab('Allgemein') + karte(zeile('hilfe', 'hilfe', 'Hilfe', 'So geht es, Tipps, Gesundheit') + darstRow)
    + erinnerungAbschnitt() + apkZeile()
    + klapp('einstellungen', 'Einstellungen', 'Figur, Dauer, Ziel, Pausen und Töne', figuren
      + auswahl('Dauer der Einheit', 'So lang ist „Heute“', 'set', 'dauer', DAUERN.map(m => [m, m + ' Min']))
      + '<label class="zeile"><span class="m"><b>Eigene Zeit</b><small>' + DAUER_MIN + ' bis ' + DAUER_MAX + ' Minuten</small></span><input id="dauerFrei" class="eingabe kurz" type="number" inputmode="numeric" min="' + DAUER_MIN + '" max="' + DAUER_MAX + '" value="' + e.dauer + '"></label>'
      + auswahl('Wochenziel', 'So oft möchtest du pro Woche üben', 'set', 'ziel', [[3, '3'], [4, '4']])
      + tage
      + ziele
      + auswahl('Übungen im Hauptteil', 'Grundzahl für 10 Minuten; längere Einheiten bekommen mehr', 'set', 'maxUebungen', [[4, '4'], [5, '5'], [6, '6'], [7, '7']])
      + auswahl('Vorbereitung', 'Vor jeder Übung', 'set', 'pause', PAUSEN.map(s => [s, s + ' s']))
      + auswahl('Pause', 'Zwischen den Sätzen, wenn die Übung nichts Eigenes hat', 'set', 'satzpause', PAUSEN.map(s => [s, s + ' s']))
      + auswahl('Erholung', 'Nach jeder Übung, wenn sie nichts Eigenes hat', 'set', 'erholung', [0, ...PAUSEN].map(s => [s, s + ' s']))
      + auswahl('Wiederholungen zählen', 'Vorgabe; Auto zählt mit dem Handy, wo das geht, sonst Tippen', 'set', 'zaehlweise', [['auto', 'Auto'], ['tippen', 'Tippen'], ['takt', 'Takt']])
      + takt
      + auswahl('Seite wechseln', 'Zeit zum Umsetzen bei Übungen mit Seitenwechsel', 'set', 'umsetzen', [[0, 'Keine'], [3, '3 s'], [5, '5 s'], [10, '10 s']])
      + schalter('aufwaermen', 'Aufwärmen und Ausklingen', 'In jeder Einheit, zählt zur Übungszeit')
      + schalter('ton', 'Töne', 'Alle Signale ein oder aus')
      + lautstaerke
      + schalter('tonLos', 'Ton „Los“', 'Die Pause ist vorbei, weiter geht’s')
      + schalter('tonPause', 'Ton „Pause“', 'Ein Satz ist geschafft')
      + schalter('tonEnde', 'Ton „Übung fertig“', 'Am Ende jeder Übung')
      + schalter('tonZaehl', 'Plong beim Zählen', 'Im Takt und beim automatischen Zählen')
      + schalter('ansage', 'Ansagen', 'Nennt Übung, Pause und Seitenwechsel')
      + schalter('feuerwerk', 'Feuerwerk', 'Am Ende einer Einheit')
      + schalter('wach', 'Bildschirm anlassen', 'Während einer Einheit')
      + schalter('startbild', 'Startbild zeigen', 'Beim Öffnen der App')
      + schalter('youtube', 'YouTube-Videos zeigen', 'Aus blendet alles dazu aus, gelöscht wird nichts')
      + rueck)
    + klapp('einschraenkungen', 'Einschränkungen', '„Schonen“ lässt Übungen aus, „Beeinträchtigt“ macht sie leichter', einschr)
    + ab('Übungswerte') + karte(werte)
    + klapp('daten', 'Daten und Info', 'Sichern, Abgleich, Was ist neu, Quellen', zeile('daten', 'daten', 'Daten sichern und laden', 'Verlauf und Einstellungen als Datei')
      + zeile('abgleich', 'daten', 'Geräte-Abgleich', abgleich.an() ? 'Eingeschaltet' : 'Ausgeschaltet, standardmäßig')
      + zeile('neu', 'neu', 'Was ist neu') + zeile('quellen', 'quelle', 'Quellen und Lizenzen') + zeile('ueber', 'info', 'Über die App')
      + '<button type="button" class="zeile" data-a="pruefen">' + sym('info') + '<span class="m"><b>Debug</b><small>Alle Übungen Bild für Bild durchklicken</small></span>' + sym('pfeil', 18) + '</button>')
    + ab('Weitere Apps') + karte('<a class="zeile" href="https://dieterstolpmann.github.io/" target="_blank" rel="noopener">' + sym('stern')
      + '<span class="m"><b>Alle Apps</b><small>Alle Apps der CAVE-Familie auf einer Seite</small></span>' + sym('pfeil', 18) + '</a>')];
}
// Geräte-Abgleich: Seite im Menü. Die Logik steckt in js/sync.js, hier nur Anzeige und Texte.
let abgleichMeldung = '';
let abgleichSchritt = '';      // 'bereit' = Firebase ist geladen, die Anmeldung kann kommen
let abgleichVorschau = null;   // Ergebnis von abgleich.vorschauen(): wird vor dem Einschalten gezeigt
const abgleichFehler = {
  testmodus: 'Im Testmodus ist der Geräte-Abgleich pausiert. Beende den Testmodus, dann geht es.',
  ohneFirebase: 'In dieser Kopie von CAVEfit ist noch kein Firebase eingerichtet. Ohne Sync kannst du CAVEfit ganz normal nutzen. Wie du ein eigenes Firebase einrichtest, steht unter „Eigenes Firebase einrichten“.',
  anmelden: 'Bitte melde dich mit deinem Google-Konto an. Dann geht es weiter.',
  verboten: 'Dieses Konto ist hier nicht freigeschaltet. Ohne Sync kannst du CAVEfit ganz normal nutzen. Für den Sync brauchst du ein eigenes Firebase, siehe „Eigenes Firebase einrichten“. Deine Daten auf diesem Gerät bleiben unberührt.',
  netz: 'Kein Netz, oder Firebase antwortet nicht. Es wird später erneut versucht.',
  voll: 'Das Tageskontingent von Firebase ist aufgebraucht. Morgen geht es weiter.',
  gross: 'Dein Stand ist zu groß für den Abgleich (mehr als 900 KB). Es wurde nichts hochgeladen.',
  unlesbar: 'Der Stand im Netz lässt sich nicht lesen. Er wurde nicht verändert, auf diesem Gerät ist alles wie vorher.',
  kaputt: 'Die gespeicherten Daten auf diesem Gerät sind beschädigt. Der Abgleich bleibt aus, damit nichts überschrieben wird.',
  geloescht: 'Die Kopie im Netz wurde auf einem anderen Gerät gelöscht oder neu angelegt. Der Abgleich ist hier ausgeschaltet, deine Daten bleiben.',
  anmeldung: 'Die Anmeldung hat nicht geklappt. Bitte versuche es noch einmal.',
  appNeu: 'Für die Anmeldung in der Android-App brauchst du die neue App-Version. Bitte installiere sie (Menü, „Deine Android-App“).',
  vorschau: 'Bitte zuerst anmelden und die Vorschau ansehen, dann einschalten.',
  alt: 'Die alte Kopplung über den Vermittler gibt es nicht mehr. Deine Daten auf diesem Gerät sind geblieben. Richte den Abgleich neu ein.'
};
const abgleichText = k => abgleichFehler[k] || 'Das hat nicht geklappt (' + k + '). Es wird später erneut versucht.';
const abgEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function abgleichSeite() {
  const st = abgleich.stand(), an = abgleich.an();
  const zeitpunkt = st.ok ? new Date(st.ok).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '';
  let h = '';
  if (st.hinweis === 'alt') h += karte(text('<p><b>' + abgleichFehler.alt + '</b></p>')) + '<div class="knoepfe"><button type="button" class="neben" data-a="abgleich-hinweis-weg">Verstanden</button></div>';
  if (st.hinweis === 'geloescht') h += karte(text('<p><b>' + abgleichFehler.geloescht + '</b></p>')) + '<div class="knoepfe"><button type="button" class="neben" data-a="abgleich-hinweis-weg">Verstanden</button></div>';
  if (abgleichMeldung) h += karte(text('<p role="status">' + abgleichMeldung + '</p>'));
  if (an) {
    h += karte(text('<p>Eingeschaltet, angemeldet als <b>' + abgEsc(st.mail || 'unbekannt') + '</b>.' + (zeitpunkt ? ' Zuletzt abgeglichen: ' + zeitpunkt + '.' : '') + '</p>'
      + (st.fehler ? '<p><b>' + abgleichText(st.fehler) + (st.fehler === 'anmelden' && st.mail ? ' Bitte wieder mit ' + abgEsc(st.mail) + '.' : '') + '</b></p>' : '')));
    h += '<div class="knoepfe">' + (st.fehler === 'anmelden' ? '<button type="button" class="gross" data-a="abgleich-neu-anmelden">Neu anmelden</button>' : '')
      + '<button type="button" class="gross" data-a="abgleich-jetzt">Jetzt abgleichen</button>'
      + '<button type="button" class="neben" data-a="abgleich-aus">Ausschalten</button></div>';
    h += karte(text('<p><small>Ausschalten meldet dieses Gerät ab. Dein Stand im Konto bleibt, deine Daten auf diesem Gerät auch.</small></p>'));
  } else if (!abgleich.konfiguriert()) {
    h += karte(text('<p>' + abgleichFehler.ohneFirebase + '</p>'))
      + '<div class="knoepfe"><button type="button" class="neben" data-a="gehe" data-seite="firebase">Eigenes Firebase einrichten</button></div>';
  } else if (abgleichVorschau) {
    const v = abgleichVorschau;
    const zahl = z => z.verlauf + ' Verlaufseinträge, ' + z.archiv + ' aufbewahrt';
    h += karte(text('<p>Angemeldet als <b>' + abgEsc(v.mail) + '</b>.</p>'
      + '<p>Auf diesem Gerät: ' + zahl(v.lokal) + '.</p>'
      + '<p>Im Konto: ' + (v.konto ? zahl(v.konto) : 'noch nichts. Dieses Gerät legt den Stand an') + '.</p>'
      + (v.anderes ? '<p><b>Bisher war ein anderes Konto eingerichtet.</b> Bist du sicher, dass dieses Konto zu dir gehört?</p>' : '')
      + (v.konto ? '<p>Beide Stände werden zusammengeführt. Haben beide dieselbe Einstellung geändert, gilt das Konto.</p>' : '')));
    h += '<div class="knoepfe"><button type="button" class="gross" data-a="abgleich-einschalten">' + (v.konto ? 'Einschalten und zusammenführen' : 'Einschalten') + '</button>'
      + '<button type="button" class="neben" data-a="abgleich-abbrechen">Abbrechen</button></div>';
  } else if (abgleichSchritt === 'bereit') {
    h += karte(text('<p>Melde dich mit dem Google-Konto an, das für diesen Sync freigeschaltet ist. Danach siehst du eine Vorschau. Erst nach deiner Bestätigung wird etwas übertragen.</p>'))
      + '<div class="knoepfe"><button type="button" class="gross" data-a="abgleich-anmelden">Mit Google anmelden</button>'
      + '<button type="button" class="neben" data-a="abgleich-abbrechen">Abbrechen</button></div>';
  } else {
    h += karte(text('<p>Der Abgleich läuft über Firebase, einen Dienst von Google. Ein Gerät richtet ihn ein, die anderen melden sich mit demselben Google-Konto an. Ohne Abgleich brauchst du kein Konto.</p>'))
      + '<div class="knoepfe"><button type="button" class="gross" data-a="abgleich-einrichten">Sync einrichten</button></div>';
  }
  h += ab('Was wohin geht') + karte(text('<p>Ist der Abgleich eingeschaltet, geht dein Stand an Firebase (Google) in dem Projekt, das in dieser Kopie der App eingetragen ist. Der Betreiber dieses Projekts kann ihn dort einsehen. Schon die Anmeldung hinterlegt deine E-Mail-Adresse in diesem Projekt, auch wenn das Konto nicht freigeschaltet ist. Es gehen Name, Einstellungen, Einschränkungen, Wochenplan, Verlauf, Befinden und eigene Übungen mit. Gerätesachen wie Töne, Lautstärke, Startbild oder Erinnerungen bleiben auf jedem Gerät, wie es ist.</p>'
    + '<p><small>Jedes Google-Konto sieht nur seinen eigenen Stand, und nur freigeschaltete Konten bekommen überhaupt etwas. Eine gelöschte Einheit bleibt gelöscht, auch wenn das andere Gerät sie noch hat.</small></p>'))
    + zeile('firebase', 'daten', 'Eigenes Firebase einrichten', 'Für alle, die den Sync mit ihrem eigenen Firebase betreiben');
  return ['Geräte-Abgleich', 'Zwischen deinen Geräten', h];
}
// Anleitung: eigenes Firebase einrichten (für Schritt-für-Schritt-Hilfe)
// Regeln zum Kopieren in der Anleitung (gleicher Text wie firebase-regeln-vorlage.txt; prüft Scripts/test_abgleich.mjs)
const FIREBASE_REGELN = "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    // Nur diese Google-Konten dürfen CAVEfit-Daten lesen und schreiben.\n    // Ersetze DEINE-ADRESSE@gmail.com durch die Google-Adresse, mit der du dich anmeldest.\n    // Mehrere Konten: Komma zwischen die Adressen in die Liste schreiben.\n    function erlaubt() {\n      return request.auth != null\n        && request.auth.token.email_verified == true\n        && request.auth.token.email in [\n          'DEINE-ADRESSE@gmail.com'\n        ];\n    }\n    // Jedes Konto kommt nur an seinen eigenen Stand (nutzer/{Konto-Kennung})\n    match /nutzer/{uid} {\n      allow read, write: if erlaubt() && request.auth.uid == uid;\n    }\n  }\n}";
function firebaseSeite() {
  const schritt = (titel, inhalt) => ab(titel) + karte(text('<p>' + inhalt + '</p>'));
  return ['Eigenes Firebase einrichten', 'Schritt für Schritt', [
    schritt('Was du brauchst', 'Ein Google-Konto und etwa eine halbe Stunde. Der kostenlose Firebase-Tarif reicht für den Abgleich. Du musst kein Programmierer sein, aber an einem Computer geht es leichter. Die Menünamen bei GitHub und Google ändern sich gelegentlich.'),
    schritt('1. Eigene Kopie der App', 'Öffne github.com/dieterstolpmann/cavefit (dafür brauchst du ein kostenloses GitHub-Konto) und lege mit „Fork“ eine eigene Kopie an. Schalte unter „Settings“, „Pages“ die Seitenausgabe ein (Quelle: Branch „main“). Deine App ist danach unter deiner Adresse „NAME.github.io/cavefit/“ erreichbar.'),
    schritt('2. Firebase-Projekt anlegen', 'Öffne die Firebase-Konsole (console.firebase.google.com) und lege mit „Projekt erstellen“ ein neues Projekt an, zum Beispiel „meine-cavefit“. Google Analytics kannst du abschalten. Der Standard-Tarif „Spark“ ist kostenlos, verknüpfe das Projekt nicht mit einem Rechnungskonto.'),
    schritt('3. Anmeldung mit Google einschalten', 'In der linken Leiste „Authentication“ öffnen (unter „Sicherheit“, oder oben mit „Nach Produkten suchen“) und starten. Im Reiter „Anmeldemethode“ „Google“ wählen und aktivieren. Als Support-E-Mail deine eigene Adresse wählen. Danach im Reiter „Einstellungen“ unter „Autorisierte Domains“ mit „Domain hinzufügen“ deine Adresse „NAME.github.io“ eintragen.'),
    schritt('4. Datenbank anlegen', 'In der linken Leiste „Datenbanken und Speicher“, dann „Firestore“ öffnen und die Datenbank anlegen. Wähle einen Standort in Europa (zum Beispiel „eur3“). Den Standort kannst du später nicht mehr ändern. Den Modus „Produktionsmodus“ wählen, die Regeln ersetzt du im nächsten Schritt.'),
    schritt('5. Regeln einfügen', 'Auf derselben Seite im Reiter „Regeln“ den bisherigen Text löschen und den Inhalt der Datei „firebase-regeln-vorlage.txt“ aus deiner Kopie einfügen. Dort die Adresse „DEINE-ADRESSE@gmail.com“ durch die Google-Adresse ersetzen, mit der du dich anmeldest. Danach „Veröffentlichen“ tippen.'),
    ab('Regeln zum Kopieren (Schritt 5)') + karte(text('<pre class="regeln" style="white-space:pre-wrap;overflow-x:auto;font-size:.85em">' + abgEsc(FIREBASE_REGELN) + '</pre>')),
    schritt('6. Web-App registrieren', 'Im Projekt links auf „Einstellungen“ (Zahnrad), „Projekteinstellungen“. Unten im Abschnitt zu deinen Apps auf das Web-Symbol tippen (das Zeichen mit den spitzen Klammern). Einen Namen vergeben, „Firebase Hosting“ nicht nötig. Danach zeigt Firebase einen Block mit „const firebaseConfig = { … }“. Diese Werte brauchst du im nächsten Schritt.'),
    schritt('7. Werte in deine Kopie eintragen', 'In deiner Kopie öffnest du die Datei „js/firebase-config.js“ und trägst die Werte aus Schritt 6 ein (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId). Die „webClientId“ lässt du leer oder entfernst sie. Die Werte sind nicht geheim: Geschützt sind deine Daten durch die Google-Anmeldung und die Regeln.'),
    schritt('8. Testen', 'Lade deine App neu, öffne „Daten und Info“, „Geräte-Abgleich“, tippe auf „Sync einrichten“ und melde dich mit deinem Google-Konto an. Die Vorschau zeigt, was zusammengeführt wird. Danach „Einschalten“.'),
    schritt('Hinweise', 'Die Android-App zeigt fest auf die Seite und das Projekt der ursprünglichen App. Mit einer eigenen Kopie nutzt du die Web-App im Browser (oder baust dir selbst eine App). Beim Aktualisieren deiner Kopie („Sync fork“ auf GitHub) bleibt deine Datei „js/firebase-config.js“ erhalten, wenn du sie nicht überschreibst.')
  ].join('')];
}
// Testmodus: Kopie der Daten zum Ausprobieren (Schalter in js/testmodus.js)
function testKarte() {
  const an = !!(window.testmodus && testmodus.an());
  return ab('Testmodus') + karte(text(an
    ? '<p><b>Testmodus ist an.</b> Du probierst mit einer Kopie deiner Daten. Deine echten Daten bleiben unberührt. Sichern und Laden betreffen die Testdaten. Der Geräte-Abgleich ruht, es geht nichts ins Netz. Geplante Erinnerungen bleiben die deiner echten Daten.</p>'
    : '<p>Der Testmodus legt eine Kopie deiner aktuellen Daten an, an der du ausprobieren kannst. Deine echten Daten bleiben unberührt. Im Testmodus ruht der Geräte-Abgleich, es geht nichts ins Netz.</p>'))
    + '<div class="knoepfe">' + (an
      ? '<button type="button" class="gross" data-a="testmodus-aus">Testmodus beenden</button><button type="button" class="neben" data-a="testmodus-neu">Kopie neu anlegen</button>'
      : '<button type="button" class="gross" data-a="testmodus-an">Testmodus einschalten</button>') + '</div>';
}
// Erster Satz auf „Daten sichern und laden“
function datenOrt() {
  if (huelleDa()) return 'Name, Verlauf und Einstellungen werden nur auf diesem Gerät gespeichert.';
  return abgleichSchuetzt()
    ? 'Der Geräte-Abgleich speichert deinen Stand im Netz (Firebase, ein Dienst von Google). Nur in deinem Browser liegen die Weglinien deiner Touren, Geräte-Einstellungen wie Töne und Erinnerungen und die Anmeldung: Beim Löschen der Websitedaten sind sie weg.'
    : WO_LIEGT;
}
function datenSeite() {
  return ['Daten sichern und laden', 'Auf diesem Gerät',
    testKarte() + karte(text('<p>' + datenOrt() + ' Mit „Sichern“ legst du eine Datei an, mit „Laden“ holst du sie wieder zurück (zum Beispiel auf ein neues Handy).</p>'
      + '<p><small>Die Datei enthält keine Konten. Sie enthält deinen Namen, deine Einheiten, die aufbewahrte Statistik und deine Einstellungen.</small></p>'))
    + '<div class="knoepfe"><button type="button" class="gross" data-a="daten-sichern">Daten sichern</button>'
    + '<button type="button" class="neben" data-a="daten-laden">Daten laden</button>'
    + '<input type="file" id="datei" accept="application/json,.json" hidden></div>'
    + (datenMeldung ? karte(text('<p role="status">' + datenMeldung + '</p>')) : '')
    + ab('Endgültig') + loeschKarte()];
}
// „Alles löschen“: erst Sicherung anbieten, dann ausdrücklich nachfragen (kein Rückgängig)
let loeschStufe = 0;
function loeschKarte() {
  const test = !!(window.testmodus && testmodus.an());
  const warnung = test
    ? '<p><b>Alles löschen</b> löscht im Testmodus nur die Testkopie. Deine echten Daten bleiben unberührt. Das lässt sich nicht rückgängig machen.</p>'
    + '<p><small>Gespeicherte Sicherungsdateien bleiben erhalten. Andere Apps auf diesem Gerät bleiben unberührt.</small></p>'
    : '<p><b>Alles löschen</b> setzt CAVEfit auf diesen Stand zurück wie beim ersten Start: Name, Verlauf, Pläne, Einstellungen, Befinden, Touren und Erinnerungen sind dann weg. Das lässt sich nicht rückgängig machen.</p>'
    + '<p><small>Gespeicherte Sicherungsdateien bleiben erhalten. Andere Apps auf diesem Gerät (CAVEcast, CAVEplanner) bleiben unberührt.</small></p>';
  if (loeschStufe === 0) {
    return karte(text(warnung)) + '<div class="knoepfe"><button type="button" class="neben" data-a="loesch-stufe" data-arg="1">Alles löschen …</button></div>';
  }
  if (loeschStufe === 1) {
    return karte(text(warnung + '<p>Willst du die Daten vorher sichern?</p>'))
      + '<div class="knoepfe"><button type="button" class="gross" data-a="daten-sichern">Erst Daten sichern</button>'
      + '<button type="button" class="neben" data-a="loesch-stufe" data-arg="2">Weiter zum Löschen</button>'
      + '<button type="button" class="neben" data-a="loesch-stufe" data-arg="0">Abbrechen</button></div>';
  }
  if (abgleich.an()) {
    return karte(text(warnung + '<p>Der Geräte-Abgleich ist eingeschaltet. Wähle, was mit der Kopie im Netz passiert.</p>'
      + '<p><small>„Nur dieses Gerät“: Die Kopie im Netz und deine anderen Geräte bleiben. „Auch die Kopie im Netz“: Die anderen Geräte behalten ihre Daten, schalten den Abgleich aus und laden nichts wieder hoch.</small></p>'))
      + '<div class="knoepfe"><button type="button" class="gross" data-a="loesch-nur">Nur dieses Gerät löschen</button>'
      + '<button type="button" class="neben" data-a="loesch-netz">Auch die Kopie im Netz löschen</button>'
      + '<button type="button" class="neben" data-a="loesch-stufe" data-arg="0">Abbrechen</button></div>';
  }
  return karte(text(warnung)) + '<div class="knoepfe"><button type="button" class="gross" data-a="loesch-nur">Endgültig alles löschen</button>'
    + '<button type="button" class="neben" data-a="loesch-stufe" data-arg="0">Abbrechen</button></div>';
}
function hilfeSeite() {
  return ['Hilfe', 'So geht es, Tipps, Gesundheit', texte([
    ['So geht es', 'Tippe auf „Los geht’s“. Die App zeigt eine Übung nach der anderen mit Zeituhr. Du kannst jederzeit pausieren, eine Übung überspringen oder die Einheit abbrechen. Mit dem × bei „Heute dran“ lässt du eine Übung nur heute oder dauerhaft weg (5 Sekunden lang mit ↻ rückgängig); auf der Seite einer Übung kannst du über das Zahnrad neben „Abfolge“ eigene Werte eintragen oder sie ignorieren, mit dem Plus in eine eigene Sequenz legen und mit dem Dreieck einzeln starten. Sequenzen wählst du oben auf „Heute“; dort lassen sie sich auch durch Ziehen umsortieren (am Handy kurz halten). Die Reihenfolge der Übungen änderst du auf der Seite der Sequenz durch Ziehen an ≡. Unter „Alle Übungen“ kommst du in einer Übung durch Wischen nach links oder rechts (am PC mit den Pfeiltasten) zur nächsten oder vorherigen. Liegt ein Finger auf dem Display, steht die Übung, bis du loslässt. Tippst du auf Bild oder Titel, hält die App an und zeigt die Erklärung. Töne und Feuerwerk stellst du im Menü ein.'],
    ['Testmodus', 'Unter „Daten und Info“ schaltest du den Testmodus ein. Er arbeitet mit einer Kopie deiner Daten, oben steht dann ein Hinweis. Deine echten Daten bleiben unberührt, Sichern und Laden und „Alles löschen“ betreffen nur die Kopie. Mit „Beenden“ kommst du zu deinen echten Daten zurück, die Kopie bleibt erhalten. „Kopie neu anlegen“ holt die aktuellen echten Daten erneut in die Kopie.'],
    ['Timer und Zähler', 'Jede Übung bringt ihren passenden Timer mit: Zeit, Halten oder Seitenwechsel, Intervall oder Atemtakt. Wiederholungen zählst du durch Tippen, im Takt oder bei manchen Übungen (Kniebeugen, als Versuch auch Sit-ups und Beinheben) automatisch mit dem Handy. Umschalten kannst du direkt in der Übung, das Gerät merkt es sich je Übung. Im Takt stellst du am Balken neben dem Kreis die Sekunden je Wiederholung ein (Finger drauf, hoch oder runter). Bei „Auto“ tippst du zuerst auf „Auto starten“, dann wird der Bildschirm schwarz und gesperrt: Handy einstecken, kurz stillhalten, nach „Los“ üben. Weitere Sätze derselben Übung laufen von selbst. Zum Entsperren 2 Sekunden drücken, „Auto weiter“ sperrt wieder. Mit „Alle … ✓“ hakst du einen Satz auf einmal ab. Bei Übungen mit Seitenwechsel folgt zwischen beiden Seiten eine Pause „Seite wechseln“ mit Countdown (Einstellung im Menü, Standard 5 Sekunden, auch aus). Die Zeit zählt nicht zur Übungszeit.'],
    ['Etwas eintragen', 'Unter „Etwas gemacht? Eintragen“ auf „Heute“ hältst du alles Spontane fest: Gartenarbeit, Schwimmen, Tanzen, eine Tour ohne gestartete Uhr oder eine einzelne Übung zwischendurch. Erst antippen, was es war, dann die Minuten.'],
    ['Fortschritt', 'Der Kalender zeigt, an welchen Tagen du in Bewegung warst. Tippe einen Tag oder einen Eintrag an, um ihn anzusehen oder zu löschen. Darunter stehen Meilensteine, Bestwerte und deine Wochen.'],
    ['Geräte-Abgleich und Alles löschen', 'Unter „Daten und Info“ richtest du den Geräte-Abgleich ein. Er läuft über Firebase, einen Dienst von Google, und braucht ein Google-Konto. Ohne Abgleich brauchst du kein Konto und es geht nichts ins Netz. Beim Einschalten zeigt die App zuerst eine Vorschau, dann wird zusammengeführt. Gelöschte Einheiten kommen nicht zurück. „Alles löschen“ steht unten unter „Daten sichern und laden“: Es setzt CAVEfit auf diesem Gerät zurück, nach einer Sicherung und einer zweiten Nachfrage. Mit „Auch die Kopie im Netz löschen“ werden auch die anderen Geräte abgekoppelt. Wer seine eigene Firebase-Datenbank betreiben will, findet die Anleitung unter „Eigenes Firebase einrichten“.'],    ['Android-App', 'Für Android gibt es CAVEfit auch als App (Menü, „Android-App installieren“). Sie kann an Trainingstage erinnern und Touren auch bei gesperrtem Handy aufzeichnen. Deine Daten ziehst du mit „Daten sichern und laden“ um.'],
    ['Aktivität', 'Unter „Aktivität“ startest du einen Spaziergang, eine Wanderung oder eine Radtour (Fahrrad oder E-Bike) mit einer Zielzeit. Beim Beenden trägst du ein, wie lange und wie weit es war, die Zeit ist schon ausgefüllt. Du kannst auch nachträglich eintragen. Eine Tour zählt für den Tag wie eine Einheit.'],
    ['Weg aufzeichnen', 'Mit „Starten und Weg aufzeichnen“ misst die App Strecke und Weg. '
      + (huelleDa() ? 'Du kannst das Handy dabei sperren und einstecken; die Benachrichtigung zeigt, dass aufgezeichnet wird.'
        : 'Im Browser geht das nur, solange die App vorne offen und der Bildschirm an ist: Dunkle ihn ab, steck das Handy ein und bedien nichts. Lange drücken holt die Knöpfe. Sperrst du das Handy oder wechselst die App, fehlt das Stück.')
      + ' Der Standort bleibt auf diesem Gerät, es wird keine Karte geladen. In die Sicherungsdatei geht die Weglinie mit.'],
    ['Videos', 'Wähle auf „Heute“ oben „YouTube“: Die App schlägt ein Video vor, jeden Tag ein anderes. Unter „Videos zum Mitmachen“ suchst du selbst eines aus, blendest mit × aus, was dir nicht gefällt, und fügst eigene per Link hinzu. Wenn du danach in die App zurückkommst, fragt sie, ob du mitgemacht hast; bei Ja zählt der Tag. Das geht auch später mit „Geschafft, für heute eintragen“. Die Videos sind nicht fachlich geprüft, und die Hinweise „lieber vorsichtig“ können unvollständig sein.'],
    ['PC und Tablet', 'Während der Übung wird alles groß. Leertaste: anhalten und weiter. Eingabetaste: eine Wiederholung zählen. Stehst du weiter weg, stell im Menü „Wiederholungen zählen“ auf „Takt“ und schalte „Ansagen“ ein (die Töne müssen an sein).'],
    ['Wochenplan', 'Im Plan legst du je Tag bis zu vier Übungen fest, mit Sekunden oder Wiederholungen, Pause und Durchgängen. Oder du trägst einen YouTube-Link ein.'],
    ['Befinden', 'Wenn etwas weh tut oder du Muskelkater hast, tippe es unter „Wie geht’s dir heute?“ an. Tut etwas weh, lässt die App die Übung aus. Bei Muskelkater macht sie die Übungen leichter. Das bleibt, bis du es änderst oder „Gut“ wählst; „Alles gut“ setzt alles zurück.'],
    ['Einschränkungen und Ziel', 'Im Menü stellst du ein, was du schonen musst (Knien, Hände, Fuß, einbeiniges Stehen, Hocke). Bei „Schonen“ kommen solche Übungen nicht vor, bei „Beeinträchtigt“ werden sie leichter. Mit dem Trainingsziel (zum Beispiel Armkraft) kommen passende Übungen öfter dran.'],
    ['Lange und kurze Einheiten', 'Je länger die Einheit, desto mehr Übungen, Aufwärmen und Dehnen. Ab 21 Minuten sind die Satzpausen bei Kraft und Kreislauf länger, solange du die Pause im Menü nicht verstellt hast. Mehr als vier Sätze plant die App nicht.'],
    ['Nach der Einheit', 'Unter „Übungen dieser Einheit“ kannst du jede Übung einfacher oder schwieriger machen, ignorieren oder als Favorit merken.'],
    ['Haken und Woche', 'Nach einer Einheit bekommt der Tag einen Haken. Danach fragt die App kurz, wie es dir geht und ob die Einheit zu leicht oder zu schwer war. Verpasste Tage werden nicht angemahnt.'],
    ['Name und Statistik', 'Dein Name steht nur auf diesem Gerät und lässt sich im Menü ändern oder löschen. Die Statistik setzt du unter „Fortschritt“ zurück. Der alte Stand bleibt aufbewahrt und lässt sich wiederherstellen.'],
    ['Aufs Handy legen', 'Android: im Browser-Menü „App installieren“. iPhone: in Safari „Teilen“, dann „Zum Home-Bildschirm“.'],
    ['Auf deinen Körper hören', 'CAVEfit ersetzt keinen ärztlichen Rat. Übe nur, was sich gut anfühlt, und höre bei Schmerz, Schwindel oder Atemnot auf. Bei Beschwerden vorher ärztlich fragen.']]) + zeile('firebase', 'daten', 'Eigenes Firebase einrichten', 'Anleitung für den Sync mit eigenem Firebase')];
}
function neuSeite() {
  return ['Was ist neu', 'Version ' + MARKE.version, karte(text('<p><b>Version 0.23.4</b></p><ul><li>Der Knopf „Auto starten“ ist schlanker.</li></ul><p><b>Version 0.23.3</b></p><ul><li>Das automatische Zählen beginnt nicht mehr von selbst: Erst wenn du „Auto starten“ antippst, wird der Bildschirm schwarz und die Vorbereitung läuft.</li></ul><p><b>Version 0.23.2</b></p><ul><li>Der „Geschafft“-Bildschirm passt jetzt aufs Handy: Die Übungen dieser Einheit sind eingeklappt, „Speichern“ steht immer unten.</li></ul><p><b>Version 0.23.1</b></p><ul><li>Beim automatischen Zählen zeigt der schwarze Bildschirm jetzt die Zeichnung der Übung, und die Schrift ist größer und heller.</li></ul><p><b>Version 0.23.0</b></p><ul><li>Im Browser sagt die App jetzt, wo deine Daten liegen: Beim Löschen der Websitedaten sind sie weg. Unter „Daten sichern und laden“ steht, was du dagegen tun kannst.</li><li>Das Symbol der Web-Version trägt ein „WEB“, so unterscheidest du es von der Android-App.</li></ul>'
    + '<p><b>Version 0.21.0</b></p><ul><li>Geräte-Abgleich jetzt über Firebase (Google-Anmeldung) statt über den Vermittler. Ohne Abgleich brauchst du nichts: kein Konto, kein Code.</li><li>Beim Einschalten zeigt die App vorher eine Vorschau. Deine bisherigen Daten gehen mit und werden zusammengeführt.</li><li>Neu in der Hilfe (und beim Geräte-Abgleich): „Eigenes Firebase einrichten“, für alle, die den Abgleich mit ihrem eigenen Firebase betreiben.</li><li>Für die Anmeldung in der Android-App brauchst du die App-Version 1.1.</li></ul>' + '<p><b>Version 0.20.0</b></p><ul><li>Neu im Menü unter „Daten und Info“: Geräte-Abgleich. Dein Stand (Einstellungen, Verlauf, Wochenplan, Übungen, Befinden) kann zwischen deinen Geräten geteilt werden. Standardmäßig ist er aus.</li><li>Ein Gerät richtet den Abgleich ein, die anderen koppeln sich mit einem Code. Für eine andere Person gibt es einen eigenen Code ohne dein Profil.</li><li>Gelöschte Einheiten kommen nicht zurück.</li><li>Unten auf „Daten sichern und laden“: „Alles löschen“. Es setzt CAVEfit auf diesem Gerät zurück (wie beim ersten Start), nach Sicherung und zweiter Nachfrage. Gespeicherte Sicherungsdateien bleiben erhalten.</li><li>Übungen mit Seitenwechsel: Zwischen den Seiten gibt es eine Pause „Seite wechseln“ (Einstellung „Seite wechseln“ im Menü, Standard 5 Sekunden, auch 0 für das alte Verhalten).</li><li>Neu unter „Daten und Info“: Testmodus. Er legt eine Kopie deiner Daten an, an der du ausprobieren kannst. Deine echten Daten bleiben unberührt, und der Geräte-Abgleich ruht. Oben steht dann ein Hinweis „Testmodus“, mit „Beenden“ und „Kopie neu anlegen“.</li><li>Android-App: Unten steht die Version der Seite und die Version der App („App 1.0“).</li></ul>'
    + '<p><b>Version 0.19.3</b></p><ul><li>Die Schrift hat jetzt die Farbe der jeweiligen Phase: in der „Abfolge“ einer Übung, beim Anpassen (Zahnrad) und in den Einstellungen bei Vorbereitung, Pause und Erholung.</li><li>Android-App: Gibt es eine neue Fassung, sagt die App es auf „Heute“.</li></ul>'
    + '<p><b>Version 0.19.2</b></p><ul><li>Einseitige Dehnübungen haben jetzt in jeder Einheit auf beiden Seiten genug Zeit.</li><li>Eigene Dehnzeiten bitte einmal prüfen: Der Wert gilt für beide Seiten zusammen.</li></ul>'
    + '<p><b>Version 0.19.1</b></p><ul><li>„Fortschritt“: Der Wochenschnitt zählt nur die Wochen, seit du die App nutzt.</li></ul>'
    + '<p><b>Version 0.19.0</b></p><ul><li>„Etwas gemacht? Eintragen“ auf „Heute“: Gartenarbeit, Schwimmen, Tanzen und mehr, oder eine Übung zwischendurch.</li><li>„Heute“ zeigt, was du an dem Tag schon geschafft hast.</li><li>„Fortschritt“ neu: Monatskalender mit allen Einträgen, Meilensteine und Bestwerte.</li><li>CAVEfit als Android-App: Erinnerungen und Aufzeichnung bei gesperrtem Handy (Menü).</li><li>Wird eine Tour vergessen, fragt die App nach der echten Dauer.</li><li>Einseitige Dehnübungen gehen jetzt nacheinander über beide Seiten, mit „Seite wechseln“ und gespiegeltem Bild.</li></ul>'
    + '<p><b>Version 0.18.0</b></p><ul><li>Neuer Hauptpunkt „Aktivität“: Spaziergang, Wanderung und Radtour (Fahrrad oder E-Bike) mit Zielzeit starten und beim Beenden eintragen, wie lange und wie weit.</li><li>Auf Wunsch zeichnet die App den Weg auf, solange sie offen und der Bildschirm an ist. Für die Tasche gibt es einen abgedunkelten Bildschirm.</li><li>Nach einer längeren oder anstrengenden Tour schont die App am nächsten Tag die Beine.</li></ul>'
    + '<p><b>Version 0.17.0</b></p><ul><li>Bei Übungen mit Seitenwechsel dreht sich das Bild auf der zweiten Seite um.</li><li>In der Satzpause bleibt der Name der Übung stehen.</li><li>Eigene Liste auf „Heute“ gewählt: Über das Zahnrad bearbeitest oder löschst du sie.</li><li>Neu in den Einstellungen: YouTube-Videos ganz ausblenden.</li><li>Nach einem YouTube-Video fragt die App, ob du mitgemacht hast, und zählt den Tag.</li><li>„Heute“: Datum direkt hinter der Überschrift, die Hilfe findest du im Menü.</li><li>Jede Änderung wird oben kurz gemeldet und lässt sich mit „Rückgängig“ zurücknehmen.</li><li>Nach der Einheit: Übungsnamen über die ganze Breite, mit × lässt du eine Übung künftig weg (5 Sekunden lang zurücknehmbar).</li><li>Atemübungen: Einatmen ist blau und der Kreis wächst, Ausatmen orange und er wird kleiner.</li><li>Neu im Menü unter „Daten und Info“: „Debug“ zum Durchklicken aller Übungen.</li></ul>'
    + '<p><b>Version 0.16.0</b></p><ul><li>Auswahl auf „Heute“: höchstens zwei Zeilen, danach seitlich schieben.</li><li>Standard ist grün, YouTube rot und steht immer direkt daneben.</li><li>Eigene Listen lassen sich dort durch Ziehen umsortieren (am Handy kurz halten).</li><li>In der Pause passt das Bild zur Haltung (stehen, sitzen, knien oder liegen) und ist etwas blasser.</li></ul>'
    + '<p><b>Version 0.15.0</b></p><ul><li>Videos zum Mitmachen auf YouTube, mit Vorschaubild, Kanal und Länge.</li><li>Auf „Heute“ kannst du „YouTube“ statt des Standards wählen und das Video danach eintragen.</li><li>Videos ausblenden, zurückholen und eigene per Link hinzufügen.</li><li>Unter „Alle Übungen“: In einer Übung nach links oder rechts wischen, um zur nächsten oder vorherigen zu kommen.</li></ul>'
    + '<p><b>Version 0.14.0</b></p><ul><li>Am PC und auf dem Tablet ist die laufende Übung groß dargestellt, aus zwei bis drei Metern lesbar.</li><li>Neu im Menü: „Ansagen“ sagt die nächste Übung, Pause und Seitenwechsel an.</li><li>Am PC: Leertaste hält an und macht weiter, die Eingabetaste zählt.</li><li>Die Versionsnummer steht jetzt am Ende der Fußzeile.</li></ul>'
    + '<p><b>Version 0.13.0</b></p><ul><li>Lange Einheiten sind anders aufgebaut: längeres Aufwärmen, Dehnen am Ende, bei langen Zeiten längere Satzpausen und höchstens vier Sätze.</li><li>Im Menü sind die großen Abschnitte eingeklappt.</li></ul>'
    + '<p><b>Version 0.12.0</b></p><ul><li>Pause und Erholung sind unterschiedlich gefärbt (Erholung in Lila).</li><li>Zahnrad: Werte je Trainingszeit (kurz, mittel, lang), Aktiv-Zeit oder Wiederholungen umschaltbar, „Zurück auf die Vorgabe“ immer sichtbar.</li><li>Menü: „Alle Werte auf Standard“ mit Rückgängig; Lautstärke der Töne.</li><li>Muskelkater macht Übungen leichter statt sie zu sperren; Befinden bleibt, bis du es änderst.</li><li>Kurzer Fragebogen zu Einschränkungen (Knien, Hände, Fuß, Einbein, Hocke) zu Beginn, im Menü änderbar.</li><li>Trainingsziel: Armkraft, Beine, Rumpf, Beweglichkeit, Ausdauer.</li><li>Nach der Einheit: Übungen einfacher, schwieriger, ignorieren oder als Favorit merken.</li><li>Lange Einheiten bekommen eher einen zusätzlichen Satz als eine weitere Übung.</li></ul><p><b>Version 0.11.0</b></p><ul><li>Etwas kompakter: Das große Logo auf „Heute“ ist jetzt dezent im Hintergrund.</li><li>Intervallübungen laufen als richtige Sätze (etwa 2 × 20 s).</li><li>Pause und Erholung sind auf 10 s voreingestellt und in den Einstellungen änderbar.</li></ul>'
    + '<p><b>Version 0.10.0</b></p><ul><li>Balken über der Abfolge; das Zahnrad steht jetzt daneben, das Plus links im Bild.</li><li>Weglassen fragt nach (nur heute oder dauerhaft) und lässt sich 5 Sekunden lang zurücknehmen.</li><li>Die Dauerwahl zeigt „Default“ mit Minuten.</li></ul>'
    + '<p><b>Version 0.9.0</b></p><ul><li>Eigene Sequenzen: Übungen zusammenstellen, durch Ziehen sortieren und oben auf „Heute“ statt des Standards wählen.</li><li>Auf dem Übungsbild: Zahnrad (eigene Werte, ignorieren), Plus (zur Sequenz) und Dreieck (einzeln starten).</li></ul>'
    + '<p><b>Version 0.8.0</b></p><ul><li>Jede Übung zeigt ihre Abfolge; mit „Einfacher“ und „Schwieriger“ passt sie sich an.</li><li>Über das Zahnrad legst du Sätze, Zeiten, Wiederholungen, Pausen und Erholung selbst fest.</li></ul>'
    + '<p><b>Version 0.7.0</b></p><ul><li>„Heute“ stellt jeden Tag eine andere Auswahl zusammen und berücksichtigt, was du an den Vortagen gemacht hast.</li><li>Keine Übung kommt mehr zweimal in einer Einheit vor.</li><li>Angehalten ist blau.</li></ul>'
    + '<p><b>Version 0.6.0</b></p><ul><li>Farben beim Üben: weiß zum Vorbereiten, gelb für Pause und Erholen, grün beim Aktivsein.</li><li>Bei „Heute dran“ lässt das × eine Übung nur heute weg.</li><li>Übungen, die nicht passen, kannst du ignorieren; unter „Alle Übungen“ holst du sie zurück.</li></ul>'
    + '<p><b>Version 0.5.6</b></p><ul><li>Unter dem Kreis zeigt ein Balken alle Teile der Übung.</li><li>Beim Nackenlockern, Armkreisen und bei der Plank-Säge steht die Tätigkeit im Kreis.</li></ul>'
    + '<p><b>Version 0.5.5</b></p><ul><li>Name und Version stehen unten auf jeder Seite und auf dem Startbild.</li></ul>'
    + '<p><b>Version 0.5.4</b></p><ul><li>Finger auf das Display legen: Die Übung steht, bis du loslässt.</li><li>Die Zahl im Kreis steht höher, der Hinweis darf zweizeilig sein.</li></ul>'
    + '<p><b>Version 0.5.3</b></p><ul><li>Der Hinweis im Kreis ist noch größer.</li></ul>'
    + '<p><b>Version 0.5.2</b></p><ul><li>Der Hinweis („Bewegen“, „Erholen“ …) steht groß im Kreis.</li><li>Der Ring wird bis zum Ende voll.</li></ul>'
    + '<p><b>Version 0.5.1</b></p><ul><li>27 neue Übungsbilder für die Figur „Mann 1“.</li></ul>'
    + '<p><b>Version 0.5.0</b></p><ul><li>Beim Üben steht da, wo du bist, etwa „Satz 2 von 3“.</li><li>Bild oder Titel antippen: Pause und Erklärung.</li><li>Pause, Weiter und Überspringen als Symbole.</li><li>Eigene Töne für Los, Pause, Übung fertig und das Zählen; kleines Feuerwerk am Ende. Alles abschaltbar.</li><li>Die Version steht unten auf jeder Seite.</li><li>Namensfeld und „Wie geht’s dir heute?“ sind kompakter.</li></ul>'
    + '<p><b>Version 0.4.1</b></p><ul><li>„Befinden“ steht jetzt ganz oben auf der Startseite.</li></ul>'
    + '<p><b>Version 0.4.0</b></p><ul><li>„Heute dran“ mit Vorschaubildern; antippen zeigt die Erklärung.</li><li>Dauer frei einstellbar, auch nur für heute.</li></ul>'
    + '<p><b>Version 0.3.0</b></p><ul><li>Die Zurück-Geste führt eine Seite zurück, statt die App zu schließen.</li><li>Updates laden nur noch neue Bilder.</li></ul>'
    + '<p><b>Version 0.2.0</b></p><ul>'
    + '<li>Beim ersten Start fragt die App nach deinem Namen und spricht dich damit an passenden Stellen an. Überspringen ist möglich; Ändern und Löschen geht im Menü.</li>'
    + '<li>Fortschritt: Statistik zurücksetzen, mit Sicherheitsabfrage. Der alte Stand bleibt auf dem Gerät und lässt sich wiederherstellen.</li>'
    + '<li>Daten sichern und laden enthalten jetzt Name und die aufbewahrte Statistik.</li></ul>'
    + '<p><b>Version 0.1.0</b></p><ul>'
    + '<li>Erste nutzbare Version: Heute, Übungen, Wochenplan, Befinden, Dehnen und Fortschritt.</li>'
    + '<li>Eigene Übungen, Daten sichern und laden, Startbild und Darstellung Hell oder Dunkel.</li></ul>'))];
}
function quellenSeite() {
  return ['Quellen und Lizenzen', 'Texte, Bilder, Quelltext', texte([
    ['Übungen', 'Die Übungstexte sind eigene Entwürfe und nicht fachlich geprüft. Sie stammen aus keiner fremden Übungsdatenbank.'],
    ['Übungsbilder', 'Die Bilder im Holzschnitt-Stil wurden mit Google Gemini erstellt. Sie stehen nicht unter der MIT-Lizenz des Quelltextes.'],
    ['Videos', 'Die Videos und ihre Vorschaubilder gehören den jeweiligen Kanälen auf YouTube. Sie werden nicht in der App gespeichert und nicht fachlich geprüft.'],
    ['Symbole', 'Die Linien-Symbole sind selbst gezeichnet. App-Bild: wie die Bilder oben, mit Google Gemini erstellt.'],
    ['Technik', 'Web-App. Die einzige fremde Bibliothek ist das Firebase JavaScript SDK von Google (Apache-2.0). Es wird nur für den Geräte-Abgleich geladen, siehe THIRD-PARTY-NOTICES.txt. Der Quelltext steht unter der MIT-Lizenz (Datei LICENSE).'],
    ['Datenschutz', 'Kein Konto, keine Werbung, keine Weitergabe. Name, Verlauf, Stimmung, Einstellungen und die aufbewahrte Statistik bleiben auf diesem Gerät. Nur wenn du den Geräte-Abgleich einschaltest, gehen sie an Firebase (Google) in dem Projekt, das in dieser Kopie der App eingetragen ist, und kommen nur auf deinen eigenen Geräten wieder an. Ohne Abgleich gibt es kein Konto. Ausnahme Videos: Sobald dir Videos angezeigt werden (auf „Heute“ oder auf der Videoseite), kommen die Vorschaubilder von YouTube, also von Google. Beim Öffnen eines Videos und beim Hinzufügen eines eigenen Links wird YouTube ebenfalls gefragt.']])];
}
function ueberSeite() {
  return ['Über die App', 'CAVEfit ' + MARKE.version, karte('<div class="appkarte"><img src="img/icon-512.png" alt=""><span><b>CAVEfit</b><small>Version ' + MARKE.version + '</small></span></div>'
    + '<div class="text"><p>CAVEfit hilft, regelmäßig ein bisschen Sport und Yoga zu Hause zu machen, ohne Druck.</p>'
    + '<p>Bedeutung: <b>C</b>lever, <b>A</b>ktiv, <b>V</b>ital &amp; <b>E</b>ntspannt.</p>'
    + '<p>Eine Web-App der CAVE-Familie. Gemacht mit Claude Code.</p></div>')];
}
