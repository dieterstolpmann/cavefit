// Start und Steuerung: Seiten wechseln, Ereignisse verteilen, Sicherung laden und speichern, Bilder mit Ersatz.
const SEITEN = {
  folge: folgeSeite, videos: videosSeite, aktiv: aktivSeite,
  heute: heuteSeite, uebungen: uebungenSeite, alle: alleSeite, detail: detailSeite, einheit: einheitSeite, eigen: eigenSeite,
  plan: planSeite, apk: apkSeite, befinden: befindenSeite, dehnen: dehnenSeite, verlauf: verlaufSeite, menue: menueSeite, daten: datenSeite,
  hilfe: hilfeSeite, neu: neuSeite, quellen: quellenSeite, ueber: ueberSeite, abgleich: abgleichSeite, firebase: firebaseSeite
};
const HAUPT = ['heute', 'uebungen', 'aktiv', 'verlauf', 'menue'];
const NAMEN = { heute: 'Heute', uebungen: 'Übungen', aktiv: 'Aktivität', verlauf: 'Fortschritt', menue: 'Menü' };
const SYMBOLE = { heute: 'heute', uebungen: 'uebungen', aktiv: 'aktiv', verlauf: 'verlauf', menue: 'menue' };
let ort = { seite: 'heute', arg: undefined };
let stapel = [];
let planTag = heuteTagIndex();
const begrenzt = (v, min, max) => Math.min(max, Math.max(min, v));

function gehe(seite, arg) {
  if (HAUPT.includes(seite)) stapel = [];
  else if (seite !== ort.seite) stapel.push(ort);
  ort = { seite, arg };
  datenMeldung = '';
  loeschStufe = 0;
  window.scrollTo(0, 0);
  zeichne();
}
function zurueck() {
  ort = stapel.pop() || { seite: 'heute' };
  zeichne();
}

// Die ganze Oberfläche neu zeichnen: Kopfzeile, Inhalt und Leiste unten
function zeichne() {
  const [titel, unter, html] = SEITEN[ort.seite](ort.arg);
  document.getElementById('titel').textContent = titel;
  document.getElementById('unter').textContent = unter || '';
  document.getElementById('inhalt').innerHTML = html + appFuss();
  leisteEinpassen();
  const unterseite = !HAUPT.includes(ort.seite);
  const frage = document.getElementById('frage');
  // auf „Heute“ steht das Datum hinter der Überschrift, die Hilfe liegt im Menü
  frage.hidden = ort.seite === 'heute';
  frage.closest('.kopf').classList.toggle('heute', ort.seite === 'heute');
  frage.dataset.a = unterseite ? 'zurueck' : 'frage';
  frage.innerHTML = unterseite ? sym('zurueck') : '?';
  frage.setAttribute('aria-label', unterseite ? 'Zurück' : 'Hilfe');
  const haupt = HAUPT.includes(ort.seite) ? ort.seite : ([...stapel].reverse().find(s => HAUPT.includes(s.seite)) || { seite: 'heute' }).seite;
  document.getElementById('leiste').innerHTML = HAUPT.map(s => '<button type="button" data-a="gehe" data-seite="' + s + '"'
    + (s === haupt ? ' class="an" aria-current="page"' : '') + '>' + sym(SYMBOLE[s]) + '<span>' + NAMEN[s] + '</span></button>').join('');
  document.documentElement.dataset.thema = Geruest.thema();
}

// Einmal eine Einheit mit „Los geht’s“ oder einer Einzelübung
function losStarten(quelle, arg) {
  if (quelle === 'einheit') {
    const e = EINHEITEN[Number(arg)];
    if (e) ablaufStarten(einheitSchritte(e), e.name);
    return;
  }
  wegAlleAnwenden();
  const h = heuteAufbau();
  if (h.art === 'video') { videoMerken(videoId(h.link)); return window.open(h.link, '_blank', 'noopener'); }
  ablaufStarten(h.schritte, h.name);
}
function einzelStarten(id) {
  const u = ueber(id);
  if (u) ablaufStarten(einzelSchritte(id), u.name);
}

// Wochenplan: Schritt für Schritt, mit den Grenzen je Art
function plan_stellen(i, feld, richtung) {
  const x = planEintrag(planTag).liste[i];
  if (!x) return;
  const u = ueber(x.id) || { art: 'zeit' };
  x.wert = planWert(x); x.einheit = u.art;
  const zaehl = u.art === 'zaehlen';
  if (feld === 'wert') x.wert = begrenzt(x.wert + richtung * (zaehl ? 1 : 5), zaehl ? 1 : 5, zaehl ? 100 : 600);
  if (feld === 'pause') x.pause = begrenzt(x.pause + richtung * 5, 0, 120);
  if (feld === 'runden') x.runden = begrenzt(x.runden + richtung, 1, 10);
}

function eigeneLoeschen(id) {
  const e = S().eigene.find(x => x.id === id);
  if (!e) return;
  if (!confirm('Eigene Übung „' + e.name + '“ löschen? Sie wird auch aus allen Wochenplänen entfernt.')) return;
  S().eigene = S().eigene.filter(x => x.id !== id);
  Object.values(S().plan).forEach(p => { p.liste = p.liste.filter(x => x.id !== id); });
  delete S().stufen[id];
  store.sichern();
  zurueck();
}

// ---------- Ereignisse ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const d = b.dataset;
  // Nach der Einheit: Übungen anpassen, ignorieren, Favorit, ohne die Seite darunter neu zu zeichnen
  if (lauf && lauf.fertig && ablaufEl().contains(b) && ['schwer', 'ignorieren', 'fav'].includes(d.a)) return nachBewerten(d);
  switch (d.a) {
    case 'gehe': return gehe(d.seite, d.arg);
    case 'zurueck': return zurueck();
    case 'info': return uebungFenster(d.arg);
    case 'frage': return gehe('hilfe');
    case 'pruefen': return pruefStarten();
    case 'los': return losStarten(d.quelle, d.arg);
    case 'einzel': return einzelStarten(d.arg);
    case 'heute-weg': return wegFrage(d.arg);
    case 'weg-zurueck': return wegZurueck(d.arg);
    case 'heute-zurueck': delete S().heuteWeg; break;
    case 'ignorieren': E().ignoriert = ignoriert(d.arg) ? E().ignoriert.filter(x => x !== d.arg) : [...(E().ignoriert || []), d.arg]; break;
    case 'zahnrad': {
      zahnradOffen = zahnradOffen === d.arg ? '' : d.arg;
      zeichne();
      const w = document.getElementById('werte');
      if (w) w.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    case 'folge-dazu': return folgeFenster(d.arg);
    case 'folge-neu': { const f = folgeAnlegen(''); store.sichern(); return gehe('folge', f.id); }
    case 'folge-wahl': S().folgeWahl = d.arg; break;
    // nicht sofort neu zeichnen: ein entfernter Link würde sich nicht mehr öffnen
    case 'video-auf': videoMerken(d.arg); S().videoTag = { datum: heuteISO(), id: d.arg }; store.sichern(); setTimeout(zeichne, 400); return;
    case 'video-geschafft': return videoFrage(d.arg);
    case 'video-zurueck': videoZurueck(d.arg); break;
    case 'video-filter': videoFilter = Number(d.arg); return zeichne();
    case 'video-aus': videoAusblenden(d.arg); break;
    case 'video-ein': videoEinblenden(d.arg); break;
    case 'video-loeschen': if (!videoLoeschen(d.arg)) return; break;
    case 'folge-heute': S().folgeWahl = S().folgeWahl === d.arg ? '' : d.arg; break;
    case 'folge-los': { const f = folgeVon(d.arg); if (f) ablaufStarten(folgeSchritte(f), f.name); return; }
    case 'folge-raus': { const f = folgeVon(ort.arg); if (f) f.liste = f.liste.filter(x => x !== d.arg); break; }
    case 'folge-weg': {
      const f = folgeVon(d.arg);
      if (!f || !confirm('Die Sequenz „' + f.name + '“ löschen?')) return;
      S().folgen = folgen().filter(x => x !== f);
      if (S().folgeWahl === f.id) S().folgeWahl = '';
      store.sichern();
      return zurueck();
    }
    case 'einstellen': zahnradOffen = d.arg; return gehe('detail', d.arg);
    case 'schwer': schwieriger(d.arg, Number(d.d)); break;
    case 'werte-weg': delete S().anpassung[d.arg]; delete S().stufen[d.arg]; break;
    case 'artwahl': artSetzen(d.feld, d.wert); break;
    case 'zahnvar': zahnradVariante = d.wert; return zeichne();
    case 'fav': E().favoriten = favorit(d.arg) ? E().favoriten.filter(x => x !== d.arg) : [...(E().favoriten || []), d.arg]; break;
    case 'belastung': E().belastung = Object.assign({}, E().belastung, { [d.feld]: d.wert }); break;
    case 'alles-gut': S().befinden = { datum: heuteISO(), werte: {} }; break;
    case 'werte-alle': return werteAlleZuruecksetzen();
    case 'werte-zurueck': return werteAlleZurueck();
    case 'ablauf-info': return ablaufDetails(d.arg);
    case 'halt': if (lauf && !lauf.fertig) { lauf.halt = !lauf.halt; autoWiederSperren(); stand(); } return;
    case 'ueberspringen': if (lauf && !lauf.fertig) naechste(false); return;
    case 'fertig': if (lauf && !lauf.fertig) naechste(true); return;
    case 'tipp': if (lauf && !lauf.fertig) zaehle(1); return;
    case 'minus': if (lauf && !lauf.fertig) zaehle(-1); return;
    case 'alle': if (lauf && !lauf.fertig) alleGeschafft(); return;
    case 'zaehlart': return zaehlArtWaehlen(d.wert);
    case 'autostart': if (lauf && !lauf.fertig) autoStarten(); return;
    case 'abbrechen':
      if (lauf && !lauf.fertig && confirm('Einheit abbrechen? Nichts wird gespeichert.')) ablaufStoppen();
      return;
    case 'stimmung': if (lauf) { lauf.stimmung = d.wert; fertigZeigen(); } return;
    case 'urteil': if (lauf) { lauf.urteil = d.wert; fertigZeigen(); } return;
    case 'speichern': return ablaufSpeichern();
    case 'eigen-weg': return eigeneLoeschen(d.arg);
    case 'abgleich-einrichten': return abgleichEinrichten();
    case 'abgleich-anmelden': return abgleichAnmelden();
    case 'abgleich-neu-anmelden': return abgleichNeuAnmelden();
    case 'abgleich-einschalten': return abgleichEinschalten();
    case 'abgleich-abbrechen': return abgleichAbbrechen();
    case 'abgleich-aus': return abgleichAus();
    case 'abgleich-jetzt': return abgleichJetzt();
    case 'abgleich-hinweis-weg': abgleich.hinweisWeg(); return zeichne();
    case 'speicher-weg': speicherHinweisWeg(); return zeichne();
    case 'loesch-stufe': loeschStufe = Number(d.arg); return zeichne();
    case 'loesch-nur': return alleLoeschen(false);
    case 'loesch-netz': return alleLoeschen(true);
    case 'daten-sichern': return datenSichern();
    case 'testmodus-an': return testmodus.anschalten();
    case 'testmodus-aus': return testmodus.ausschalten();
    case 'testmodus-neu': return testNeuKopieren();
    case 'daten-laden': return document.getElementById('datei').click();
    case 'name-weg': return nameLoeschen();
    case 'stat-reset': return statistikZuruecksetzen();
    case 'stat-wieder': return statistikWiederherstellen();
    case 'darstellung': Geruest.setzeDarstellung(d.wert); return zeichne();
    case 'dehnnach': dehnNach = d.wert; return zeichne();
    case 'plantag': planTag = Number(d.wert); return zeichne();
    case 'planart': planEintrag(planTag).art = d.wert; break;
    case 'plan-neu': {
      const p = planEintrag(planTag);
      if (p.liste.length < 4) {
        const id = ignoriert('plank') ? UEBUNGEN.find(u => !ignoriert(u.id)).id : 'plank', u = ueber(id);
        p.liste.push({ id, wert: vorgabe(u), einheit: u.art, pause: E().satzpause, runden: 2 });
      }
      break;
    }
    case 'plan-weg': planEintrag(planTag).liste.splice(Number(d.i), 1); break;
    case 'st': plan_stellen(Number(d.i), d.feld, Number(d.d)); break;
    case 'set': if (d.feld === 'dauer') delete S().einmal; E()[d.feld] = isNaN(Number(d.wert)) || d.wert === '' ? d.wert : Number(d.wert); break;
    case 'trainingstag': {
      const i = Number(d.wert), l = E().trainingstage;
      E().trainingstage = l.includes(i) ? l.filter(x => x !== i) : [...l, i].sort();
      break;
    }
    case 'meiden': {
      const m = d.wert, l = E().meiden;
      E().meiden = l.includes(m) ? l.filter(x => x !== m) : [...l, m];
      break;
    }
    case 'zone': {
      const bef = S().befinden;
      if (!bef.werte) bef.werte = {};
      if (d.wert) bef.werte[d.feld] = d.wert; else delete bef.werte[d.feld];
      break;
    }
    default: return;
  }
  store.sichern();
  zeichne();
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('input[data-key]')) {
    E()[t.dataset.key] = t.checked;
    store.sichern();
    // Beim Einschalten eines Tons gleich vorspielen
    const k = Object.keys(KLAENGE).find(n => KLAENGE[n].e === t.dataset.key);
    if (k && t.checked) klang(k);
    return;
  }
  if (t.matches('select[data-plan-ue]')) {
    const x = planEintrag(planTag).liste[Number(t.dataset.planUe)];
    if (x) { const u = ueber(t.value); x.id = t.value; x.wert = vorgabe(u); x.einheit = u.art; }
    store.sichern(); return zeichne();
  }
  if (t.id === 'lautstaerke') { E().lautstaerke = Number(t.value); store.sichern(); klang('ende'); return zeichne(); }
  if (t.id === 'taktStandard') { E().takt = taktRunden(Number(t.value)); store.sichern(); return zeichne(); }
  if (t.id === 'videoNeuLink') return videoInfoHolen(t);
  if (t.id === 'trainingsziel') { E().trainingsziel = t.value; store.sichern(); return zeichne(); }
  if (t.id === 'videoLink') { planEintrag(planTag).video = t.value.trim(); store.sichern(); return zeichne(); }
  if (t.id === 'folgeName') {
    const f = folgeVon(t.dataset.id);
    if (f && t.value.trim()) { f.name = t.value.trim().slice(0, 40); store.sichern(); }
    return zeichne();
  }
  if (t.id === 'folgeNeu') {
    const f = folgeVon(t.dataset.id);
    if (f && t.value && !f.liste.includes(t.value)) { f.liste.push(t.value); store.sichern(); }
    return zeichne();
  }
  if (t.matches('input[data-wertfeld]')) {
    const id = t.dataset.id, f = t.dataset.wertfeld, [min, max] = WERTFELDER[f], v = t.dataset.var;
    const a = Object.assign({}, anp(id)), zahl = Math.round(Number(t.value));
    const ziel = v ? Object.assign({}, (a.v || {})[v]) : a;
    if (t.value === '' || !isFinite(zahl)) delete ziel[f]; else ziel[f] = klemme(zahl, min, max);
    if (v) { a.v = Object.assign({}, a.v, { [v]: ziel }); }
    // Wert verwerfen, wenn die Übung ihre Art wechselt, passiert hier nicht; Sätze oder Wert je Variante bleiben
    (S().anpassung || (S().anpassung = {}))[id] = a;
    store.sichern(); return zeichne();
  }
  if (t.id === 'heuteDauer') {
    S().einmal = { datum: heuteISO(), minuten: Number(t.value) };
    store.sichern(); return zeichne();
  }
  if (t.id === 'dauerFrei') {
    const m = Math.round(Number(t.value));
    if (t.value !== '' && isFinite(m)) { E().dauer = begrenzt(m, DAUER_MIN, DAUER_MAX); delete S().einmal; store.sichern(); }
    return zeichne();
  }
  if (t.id === 'datei') return dateiLaden(t.files && t.files[0]);
});

document.addEventListener('submit', e => {
  if (e.target.id === 'nameForm') {
    e.preventDefault();
    const name = saubererName(e.target.elements.name.value);
    E().name = name;
    E().nameGefragt = true;
    store.sichern();
    datenMeldung = name ? 'Dein Name ist gespeichert.' : 'Der Name ist leer und wurde entfernt.';
    return zeichne();
  }
  if (e.target.id === 'videoForm') {
    e.preventDefault();
    if (videoHinzufuegen(e.target)) { store.sichern(); zeichne(); window.scrollTo(0, 0); }
    return;
  }
  if (e.target.id !== 'eigenForm') return;
  e.preventDefault();
  const f = e.target.elements, name = f.name.value.trim();
  if (!name) return;
  const art = f.art.value;
  S().eigene.push({ id: 'eig-' + Date.now().toString(36), name: name.slice(0, 60), art,
    artText: { zeit: 'Zeit', halten: 'Halten', zaehlen: 'Zähler' }[art] || 'Zeit', notiz: f.notiz.value.trim().slice(0, 200) });
  store.sichern();
  zeichne();
});

// Statistik: Zurücksetzen legt den Verlauf ins Archiv (nichts geht verloren), Wiederherstellen führt ihn zurück
function nameLoeschen() {
  if (!confirm('Deinen Namen auf diesem Gerät löschen? Die App fragt dann nicht erneut nach.')) return;
  E().name = '';
  store.sichern();
  datenMeldung = 'Der Name wurde gelöscht.';
  zeichne();
}
function statistikZuruecksetzen() {
  const n = S().verlauf.length;
  if (!n) return;
  if (!confirm('Die Statistik zurücksetzen? Dabei verschwinden ' + n + ' Einheit' + (n === 1 ? '' : 'en')
    + ' mit Haken, Gefühl und Bewertungen aus der Anzeige. Plan, Einstellungen, Name und eigene Übungen bleiben. '
    + 'Der bisherige Stand wird auf diesem Gerät aufbewahrt und lässt sich wiederherstellen. Wirklich zurücksetzen?')) {
    datenMeldung = 'Nichts wurde zurückgesetzt.';
    return zeichne();
  }
  S().archiv = verlaufZusammen(S().archiv, S().verlauf);
  S().verlauf = [];
  store.sichern();
  datenMeldung = 'Die Statistik ist zurückgesetzt. Der alte Stand bleibt aufbewahrt und lässt sich wiederherstellen.';
  zeichne();
}
function statistikWiederherstellen() {
  const n = S().archiv.length;
  if (!n) return;
  S().verlauf = verlaufZusammen(S().archiv, S().verlauf);
  S().archiv = [];
  store.sichern();
  datenMeldung = n + ' Einheit' + (n === 1 ? '' : 'en') + ' wiederhergestellt. Neue Einträge seit dem Zurücksetzen sind erhalten geblieben.';
  zeichne();
}

// Aktiv-Zeit oder Wiederholungen je Übung (im Zahnrad); gewechselt verwirft die Werte, sonst kämen 60 s als 60 Wdh.
function artSetzen(id, art) {
  const basis = basisArt(id);
  if (!ART_WAHL.includes(basis) || !['zeit', 'zaehlen'].includes(art)) return;
  const a = Object.assign({}, anp(id));
  delete a.wert;
  if (a.v) a.v = Object.fromEntries(Object.entries(a.v).map(([k, x]) => { const y = Object.assign({}, x); delete y.wert; return [k, y]; }));
  const gleich = (art === 'zaehlen' && basis === 'zaehlen') || (art === 'zeit' && basis !== 'zaehlen');
  if (gleich) delete a.art; else a.art = art;
  (S().anpassung || (S().anpassung = {}))[id] = a;
}
// „Alle Werte auf Standard“: Übungswerte und Zeitvorgaben zurück, mit Rückgängig (Schnappschuss)
const WERTE_EINST = ['dauer', 'pause', 'satzpause', 'erholung', 'maxUebungen'];
function werteAlleZuruecksetzen() {
  const e = E(), v = store.vorgabe().einstellungen;
  const vorher = { anpassung: S().anpassung || {}, stufen: S().stufen || {}, einmal: S().einmal, einst: {} };
  WERTE_EINST.forEach(k => { vorher.einst[k] = e[k]; });
  const hat = Object.keys(vorher.anpassung).length || Object.keys(vorher.stufen).length || vorher.einmal
    || WERTE_EINST.some(k => e[k] !== v[k]);
  if (!hat) { datenMeldung = 'Alles steht schon auf Standard. Nichts zu tun.'; return zeichne(); }
  if (!confirm('Alle Werte auf Standard setzen? Zurückgesetzt werden: die eigenen Werte je Übung (Sätze, Zeiten, Wiederholungen, Art), Einfacher und Schwieriger, Vorbereitung, Pause, Erholung, Dauer und Übungen je Einheit sowie die Dauer nur für heute. Bleiben: Verlauf, Plan, Sequenzen, Name, Befinden, Favoriten, Ignoriertes und Einschränkungen. Mit „Rückgängig“ kommen die bisherigen Werte zurück. Wirklich zurücksetzen?')) {
    datenMeldung = 'Nichts wurde zurückgesetzt.';
    return zeichne();
  }
  S().werteSnap = vorher;
  S().anpassung = {}; S().stufen = {}; delete S().einmal;
  WERTE_EINST.forEach(k => { e[k] = v[k]; });
  store.sichern();
  datenMeldung = 'Die Werte sind auf Standard. „Rückgängig“ holt die bisherigen zurück.';
  zeichne();
}
function werteAlleZurueck() {
  const s = S().werteSnap;
  if (!s) return;
  S().anpassung = s.anpassung || {};
  S().stufen = s.stufen || {};
  if (s.einmal) S().einmal = s.einmal; else delete S().einmal;
  Object.assign(E(), s.einst || {});
  S().werteSnap = null;
  store.sichern();
  datenMeldung = 'Die vorherigen Werte sind wieder da.';
  zeichne();
}

// Bilder: Figur 2 nimmt die Figur 1, fehlt auch die, steht „Bild folgt“ (bei Touren ein Symbol)
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.bild) return;
  const figur = img.dataset.figur, basis = figur.replace(/2$/, '');
  if (figur !== basis && !img.dataset.ersatz) {
    img.dataset.ersatz = '1';
    img.src = 'img/uebungen/' + img.dataset.bild + '-' + basis + '.jpg';
    return;
  }
  const platz = document.createElement('span');
  platz.className = img.className + ' ohne';
  // Touren haben ein Strichsymbol, solange ihre Zeichnung fehlt
  if (img.dataset.bild.startsWith('tour-')) platz.innerHTML = sym('aktiv', 28);
  else platz.textContent = 'Bild folgt';
  img.replaceWith(platz);
}, true);

// ---------- Geräte-Abgleich (Seite im Menü, Logik in js/sync.js) ----------
// Ablauf: einrichten (Firebase laden) → mit Google anmelden → Vorschau → einschalten. Erst dann geht etwas ins Netz.
async function abgleichEinrichten() {
  abgleichMeldung = 'Firebase wird geladen …';
  zeichne();
  const fehler = await abgleich.einrichten();
  abgleichSchritt = fehler ? '' : 'bereit';
  abgleichMeldung = fehler ? abgleichText(fehler) : 'Bereit. Jetzt mit Google anmelden. Erst danach wird etwas übertragen.';
  zeichne();
}
async function abgleichAnmelden() {
  abgleichMeldung = 'Anmeldung …';
  zeichne();
  const fehler = await abgleich.anmelden();
  if (fehler) {
    abgleichMeldung = abgleichText(fehler);
    if (fehler === 'verboten') await abgleich.abmelden();
    zeichne();
    return;
  }
  const v = await abgleich.vorschauen();
  if (v.fehler) {
    abgleichMeldung = abgleichText(v.fehler);
    abgleichVorschau = null;
    if (v.fehler === 'verboten') { await abgleich.abmelden(); abgleichSchritt = 'bereit'; }
  } else {
    abgleichVorschau = v;
    abgleichMeldung = '';
  }
  zeichne();
}
// Sitzung abgelaufen: nur neu anmelden, der Abgleich und seine Stempel bleiben
async function abgleichNeuAnmelden() {
  const fehler = await abgleich.anmelden();
  if (fehler) { abgleichMeldung = abgleichText(fehler); return zeichne(); }
  return abgleichJetzt();
}
async function abgleichEinschalten() {
  abgleichMeldung = 'Der Stand wird zusammengeführt …';
  zeichne();
  const fehler = await abgleich.einschalten();
  abgleichVorschau = null;
  if (fehler === 'verboten') { await abgleich.abmelden(); abgleichSchritt = 'bereit'; }
  if (!fehler) abgleichSchritt = '';
  abgleichMeldung = fehler ? abgleichText(fehler) : 'Eingeschaltet. Dein Stand ist zusammengeführt und abgeglichen.';
  zeichne();
}
async function abgleichAbbrechen() {
  abgleichVorschau = null;
  abgleichSchritt = '';
  await abgleich.abmelden();
  abgleichMeldung = 'Nichts wurde eingeschaltet.';
  zeichne();
}
async function abgleichAus() {
  if (!confirm('Den Abgleich auf diesem Gerät ausschalten? Dieses Gerät meldet sich ab. Der Stand im Konto bleibt erhalten, deine Daten auf diesem Gerät auch.')) return;
  await abgleich.ausschalten();
  abgleichMeldung = 'Der Abgleich ist auf diesem Gerät ausgeschaltet.';
  zeichne();
}
async function abgleichJetzt() {
  abgleichMeldung = 'Abgleich läuft …';
  zeichne();
  await abgleich.abgleiche();
  const fehler = abgleich.stand().fehler;
  abgleichMeldung = fehler ? abgleichText(fehler) : 'Abgeglichen.';
  zeichne();
}

// ---------- Alles löschen (Knopf unten auf „Daten sichern und laden“) ----------
// Löscht alles von CAVEfit auf diesem Gerät, nie fremde Schlüssel (CAVEcast, CAVEplanner …): kein localStorage.clear()
function testNeuKopieren() {
  if (!confirm('Kopie neu anlegen? Die bisherige Testkopie wird durch eine frische Kopie deiner echten Daten ersetzt. Die Testkopie lässt sich dann nicht mehr zurückholen.')) return;
  testmodus.neuKopieren();
}
async function alleLoeschen(mitNetz) {
  // Im Testmodus löscht das nur die Testkopie, die echten Daten bleiben unberührt
  const test = !!testmodus.an();
  if (!confirm(test
    ? 'Wirklich die Testkopie löschen? Deine echten Daten bleiben unberührt. Das lässt sich nicht rückgängig machen.'
    : 'Wirklich ALLES von CAVEfit auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.'
    + (mitNetz ? ' Auch die Kopie im Netz wird gelöscht.' : '') + ' Schon gespeicherte Sicherungsdateien bleiben erhalten.')) return;
  if (!test && mitNetz && abgleich.an()) {
    datenMeldung = 'Die Kopie im Netz wird gelöscht …';
    zeichne();
    const fehler = await abgleich.loeschenImNetz();
    if (fehler) {
      // Ohne Netz nicht still weiterlöschen: die Kopie ist noch da, dann bleibt alles, wie es ist
      loeschStufe = 0;
      datenMeldung = 'Die Kopie im Netz ist noch da (' + abgleichText(fehler) + '). Es wurde nichts gelöscht.';
      return zeichne();
    }
  }
  abgleich.stoppen();
  if (!test) await abgleich.abmelden(); // Anmeldung auf diesem Gerät weg, der Stand im Konto bleibt, bis die Löschmarke gesetzt ist
  store.sperren();
  if (!test && huelleDa()) {
    await erinnerungAnhalten();
    // Android: geplante Erinnerungen abbestellen, die Punktedatei der Tour leeren
    try {
      const offen = ((await meldePlugin('getPending')).notifications || []).filter(n => n.id >= 1000 && n.id < 1000 + ERINNERN_TAGE);
      if (offen.length) await meldePlugin('cancel', { notifications: offen.map(n => ({ id: n.id })) });
    } catch (e) { /* ohne Erinnerungen weiter */ }
    try { await huelle('tourLeeren'); } catch (e) { /* ohne Punktedatei weiter */ }
  }
  // Alle Schlüssel von CAVEfit: echte („cavefit.“), Testkopie („cavefit-test.“) und der Testmodus-Schalter. Fremde Schlüssel nie.
  const schluessel = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (test ? k.startsWith('cavefit-test.') : (k.startsWith('cavefit.') || k.startsWith('cavefit-test.') || k === 'cavefit-testmodus')) schluessel.push(k);
  }
  // Mit „cavefit-test.“ und dem Schalter werden die Schlüssel direkt entfernt (nicht umgelenkt, siehe js/testmodus.js)
  schluessel.forEach(k => localStorage.removeItem(k));
  location.reload();
}

// ---------- Daten sichern und laden ----------
function datenSichern() {
  const inhalt = JSON.stringify({ app: 'cavefit', version: 1, gesichert: new Date().toISOString(), daten: S(), wege: wege() }, null, 2);
  const praefix = testmodus.an() ? 'cavefit-testdaten-' : 'cavefit-';
  if (huelleDa()) {
    return huelle('sicherungSpeichern', { name: praefix + heuteISO() + '.json', inhalt })
      .then(a => { datenMeldung = 'Die Datei liegt unter ' + sauber((a && a.ort) || 'Downloads') + '.'; })
      .catch(() => { datenMeldung = 'Die Datei ließ sich nicht speichern.'; })
      .then(zeichne);
  }
  const url = URL.createObjectURL(new Blob([inhalt], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = praefix + heuteISO() + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  datenMeldung = 'Die Datei ist gespeichert. Sie liegt im Download-Ordner deines Geräts.';
  zeichne();
}
function dateiLaden(datei) {
  if (!datei) return;
  const leser = new FileReader();
  leser.onload = () => {
    const pruefung = datenPruefen(String(leser.result));
    if (!pruefung.ok) { datenMeldung = pruefung.grund; return zeichne(); }
    if (!confirm('Die jetzigen Daten auf diesem Gerät werden durch die Sicherung ersetzt. Weiter?')) {
      datenMeldung = 'Nichts wurde geändert.';
      return zeichne();
    }
    store.daten = pruefung.daten;
    store.sichern();
    wegeDazu(pruefung.wege);
    datenMeldung = 'Die Daten wurden geladen.';
    zeichne();
  };
  leser.readAsText(datei);
}
// Prüft eine Sicherung Feld für Feld und übernimmt nur, was zu CAVEfit passt
function datenPruefen(text) {
  const fehler = grund => ({ ok: false, grund: grund + ' Nichts wurde geändert.' });
  let j;
  try { j = JSON.parse(text); } catch (err) { return fehler('Die Datei ist keine gültige Sicherung (kein JSON).'); }
  const d = j && j.app === 'cavefit' && j.daten && typeof j.daten === 'object' ? j.daten : null;
  if (!d) return fehler('Das ist keine CAVEfit-Sicherung.');
  const zahl = (x, min, max) => typeof x === 'number' && isFinite(x) && x >= min && x <= max;
  const v = store.vorgabe();
  const e = d.einstellungen && typeof d.einstellungen === 'object' ? d.einstellungen : {};
  const einst = v.einstellungen;
  // Fehlen Name oder Archiv (ältere Sicherung), bleibt, was auf diesem Gerät steht
  einst.name = typeof e.name === 'string' ? saubererName(e.name) : S().einstellungen.name;
  einst.nameGefragt = typeof e.nameGefragt === 'boolean' ? e.nameGefragt : S().einstellungen.nameGefragt;
  if (dauerGueltig(e.dauer)) einst.dauer = e.dauer;
  if ([3, 4].includes(e.ziel)) einst.ziel = e.ziel;
  if (PAUSEN.includes(e.pause)) einst.pause = e.pause;
  if (PAUSEN.includes(e.satzpause)) einst.satzpause = e.satzpause;
  if ([0, ...PAUSEN].includes(e.erholung)) einst.erholung = e.erholung;
  if (['tippen', 'takt', 'auto'].includes(e.zaehlweise)) einst.zaehlweise = e.zaehlweise;
  einst.takt = taktGueltig(e.takt) ? e.takt : taktStandard();
  einst.zaehlart = e.zaehlart && typeof e.zaehlart === 'object'
    ? Object.fromEntries(Object.entries(e.zaehlart).filter(([k, w]) => /^[\w-]{1,60}$/.test(k) && ['auto', 'tippen', 'takt'].includes(w)))
    : S().einstellungen.zaehlart || {};
  // Zeit zum Umsetzen bei Seitenwechsel: fehlt sie (ältere Sicherung), gilt der Standard 5 s
  einst.umsetzen = [0, 3, 5, 10].includes(e.umsetzen) ? e.umsetzen : 5;
  if (Object.keys(FIGUREN).includes(e.figur)) einst.figur = e.figur;
  ['aufwaermen', 'ton', 'tonLos', 'tonPause', 'tonEnde', 'tonZaehl', 'ansage', 'feuerwerk', 'wach', 'startbild', 'youtube'].forEach(k => { if (typeof e[k] === 'boolean') einst[k] = e[k]; });
  if (Array.isArray(e.trainingstage)) einst.trainingstage = e.trainingstage.filter(n => Number.isInteger(n) && n >= 0 && n <= 6);
  if (Array.isArray(e.meiden)) einst.meiden = e.meiden.filter(m => Object.keys(BESCHWERDEN).includes(m));
  // Neue Einstellungen: fehlen sie (ältere Sicherung), bleibt, was auf diesem Gerät steht
  if (typeof e.lautstaerke === 'number' && e.lautstaerke >= 0 && e.lautstaerke <= 100) einst.lautstaerke = Math.round(e.lautstaerke);
  else einst.lautstaerke = S().einstellungen.lautstaerke ?? 60;
  if (e.trainingsziel !== undefined) einst.trainingsziel = Object.keys(ZIELE).includes(e.trainingsziel) ? e.trainingsziel : 'keins';
  else einst.trainingsziel = S().einstellungen.trainingsziel || 'keins';
  if ([4, 5, 6, 7].includes(e.maxUebungen)) einst.maxUebungen = e.maxUebungen;
  else einst.maxUebungen = S().einstellungen.maxUebungen || 5;
  if (e.belastung && typeof e.belastung === 'object') {
    Object.keys(BELASTUNG).forEach(k => { einst.belastung[k] = ['ok', 'beeintr', 'schonen'].includes(e.belastung[k]) ? e.belastung[k] : 'ok'; });
  } else einst.belastung = Object.assign({}, S().einstellungen.belastung || einst.belastung);
  einst.belastungGefragt = typeof e.belastungGefragt === 'boolean' ? e.belastungGefragt : !!S().einstellungen.belastungGefragt;
  einst.favoriten = Array.isArray(e.favoriten) ? [...new Set(e.favoriten.filter(x => typeof x === 'string' && x.length <= 60))].slice(0, 200) : (S().einstellungen.favoriten || []).slice();

  const eigene = (Array.isArray(d.eigene) ? d.eigene : []).filter(x => x && typeof x.id === 'string' && x.id.length <= 60
    && typeof x.name === 'string' && ['zeit', 'halten', 'zaehlen'].includes(x.art))
    .map(x => ({ id: x.id, name: x.name.slice(0, 60), art: x.art, artText: String(x.artText || '').slice(0, 20), notiz: String(x.notiz || '').slice(0, 200) }));
  const bekannt = id => UEBUNGEN.some(u => u.id === id) || eigene.some(x => x.id === id);
  if (Array.isArray(e.ignoriert)) einst.ignoriert = e.ignoriert.filter(bekannt);

  const tourPruefen = t => (!t || !(t.art === 'sonst' || Object.keys(TOUREN).includes(t.art)) ? undefined : {
    art: t.art, name: t.art === 'sonst' ? String(t.name || '').slice(0, 40) || 'Aktivität' : undefined, rad: t.art === 'rad' ? (t.rad === 'e' ? 'e' : 'bio') : undefined,
    km: zahl(t.km, 0, 1000) ? t.km : undefined, hm: zahl(t.hm, 0, 10000) ? Math.round(t.hm) : undefined,
    stuetze: Object.keys(STUETZE).includes(t.stuetze) ? t.stuetze : undefined,
    anstrengung: Object.keys(ANSTRENGUNG).includes(t.anstrengung) ? t.anstrengung : undefined,
    notiz: typeof t.notiz === 'string' ? t.notiz.slice(0, 200) : undefined,
    ziel: zahl(t.ziel, 1, 1440) ? Math.round(t.ziel) : undefined });
  const verlaufPruefen = liste => verlaufKennungen((Array.isArray(liste) ? liste : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.datum) && zahl(x.sekunden, 0, 86400))
    .map(x => ({ id: typeof x.id === 'string' && x.id.length <= 200 ? x.id : undefined, datum: x.datum, einheit: String(x.einheit || '').slice(0, 80), sekunden: Math.round(x.sekunden),
      stimmung: ['frisch', 'gut', 'muede', ''].includes(x.stimmung) ? x.stimmung : '',
      urteil: ['leicht', 'passt', 'schwer', ''].includes(x.urteil) ? x.urteil : '',
      tour: tourPruefen(x.tour),
      uebungen: (Array.isArray(x.uebungen) ? x.uebungen : []).filter(u => u && bekannt(u.id) && zahl(u.wert, 0, 100000))
        .map(u => ({ id: u.id, wert: Math.round(u.wert), einh: u.einh === 'z' || u.einh === 's' ? u.einh : undefined })) })));
  const verlauf = verlaufPruefen(d.verlauf);
  const archiv = Array.isArray(d.archiv) ? verlaufPruefen(d.archiv) : S().archiv;

  const plan = {};
  if (d.plan && typeof d.plan === 'object') {
    Object.keys(d.plan).forEach(k => {
      const tag = Number(k), p = d.plan[k] || {};
      if (!Number.isInteger(tag) || tag < 0 || tag > 6) return;
      const liste = (Array.isArray(p.liste) ? p.liste : [])
        .filter(x => x && bekannt(x.id) && zahl(x.wert, 1, 600) && zahl(x.pause, 0, 120) && zahl(x.runden, 1, 10))
        .slice(0, 4).map(x => ({ id: x.id, wert: Math.round(x.wert), pause: Math.round(x.pause), runden: Math.round(x.runden),
          einheit: ['zeit', 'halten', 'zaehlen', 'intervall', 'atem'].includes(x.einheit) ? x.einheit : undefined }));
      plan[tag] = { art: p.art === 'video' ? 'video' : 'ue', video: typeof p.video === 'string' ? p.video.slice(0, 300) : '', liste };
    });
  }

  const b = d.befinden && typeof d.befinden === 'object' ? d.befinden : {};
  const befinden = { datum: typeof b.datum === 'string' ? b.datum : '', werte: {} };
  if (b.werte && typeof b.werte === 'object') {
    Object.keys(b.werte).forEach(z => { if (Object.keys(ZONEN).includes(z) && ['kater', 'weh'].includes(b.werte[z])) befinden.werte[z] = b.werte[z]; });
  }

  const ANPASSUNG_ART = ['zeit', 'halten', 'zaehlen'];
  // Schnappschuss vor „Alle Werte auf Standard“: wird wie gespeichert übernommen (Form wie anpassung/stufen/einmal/einst)
  const ws = d.werteSnap && typeof d.werteSnap === 'object' ? d.werteSnap : null;
  const werteSnap = ws ? {
    anpassung: Object.fromEntries(Object.entries(ws.anpassung || {}).filter(([k, q]) => bekannt(k) && q && typeof q === 'object')),
    stufen: Object.fromEntries(Object.entries(ws.stufen || {}).filter(([k, n]) => bekannt(k) && [0, 1, 2].includes(n))),
    einmal: ws.einmal && dauerGueltig(ws.einmal.minuten) ? ws.einmal : undefined,
    einst: ws.einst && typeof ws.einst === 'object' ? ws.einst : {}
  } : (S().werteSnap || null);
  const stufen = {};
  if (d.stufen && typeof d.stufen === 'object') {
    Object.keys(d.stufen).forEach(k => { if (bekannt(k) && [0, 1, 2].includes(d.stufen[k])) stufen[k] = d.stufen[k]; });
  }
  const anpassung = {};
  if (d.anpassung && typeof d.anpassung === 'object') {
    Object.keys(d.anpassung).forEach(k => {
      const q = d.anpassung[k];
      if (!bekannt(k) || !q || typeof q !== 'object') return;
      const a = {};
      if (Number.isInteger(q.n) && q.n >= N_MIN && q.n <= N_MAX) a.n = q.n;
      Object.entries(WERTFELDER).forEach(([f, [min, max]]) => { if (Number.isInteger(q[f]) && q[f] >= min && q[f] <= max) a[f] = q[f]; });
      if (ANPASSUNG_ART.includes(q.art) && bekannt(k)) a.art = q.art;
      if (taktGueltig(q.takt)) a.takt = q.takt;
      if (q.v && typeof q.v === 'object') {
        a.v = {};
        Object.keys(VARIANTEN).forEach(vn => {
          const x = q.v[vn];
          if (!x || typeof x !== 'object') return;
          const y = {};
          if (Number.isInteger(x.saetze) && x.saetze >= 1 && x.saetze <= 10) y.saetze = x.saetze;
          if (Number.isInteger(x.wert) && x.wert >= 1 && x.wert <= 600) y.wert = x.wert;
          if (Object.keys(y).length) a.v[vn] = y;
        });
      }
      anpassung[k] = a;
    });
  }
  const folgenNeu = (Array.isArray(d.folgen) ? d.folgen : []).filter(f => f && typeof f.id === 'string' && /^[a-z0-9]{2,40}$/.test(f.id) && typeof f.name === 'string' && Array.isArray(f.liste))
    .slice(0, 50).map(f => ({ id: f.id, name: f.name.slice(0, 40), liste: [...new Set(f.liste.filter(bekannt))].slice(0, 40) }));
  const folgeWahl = d.folgeWahl === VIDEO_WAHL || folgenNeu.some(f => f.id === d.folgeWahl) ? d.folgeWahl : '';
  // Videos: fehlen sie (ältere Sicherung), bleibt, was auf diesem Gerät steht
  const videoKennung = x => typeof x === 'string' && /^[\w-]{11}$/.test(x);
  const zeit = x => (zahl(x, 0, 1e14) ? Math.round(x) : 0);
  const videoWeg = Array.isArray(d.videoWeg) ? d.videoWeg.filter(x => x && videoKennung(x.id)).slice(0, 500).map(x => ({ id: x.id, aus: !!x.aus, am: zeit(x.am) })) : (S().videoWeg || []);
  const videoEigene = Array.isArray(d.videoEigene) ? d.videoEigene.filter(x => x && videoKennung(x.id) && typeof x.titel === 'string' && zahl(x.min, 1, 240)).slice(0, 200)
    .map(x => ({ id: x.id, g: [0, 1, 2].includes(x.g) ? x.g : 0, titel: x.titel.slice(0, 100), kanal: String(x.kanal || '').slice(0, 60), min: Math.round(x.min), am: zeit(x.am) })) : (S().videoEigene || []);
  const tz = d.tour && typeof d.tour === 'object' ? d.tour : null;
  const tour = tz ? { rad: tz.rad === 'e' ? 'e' : 'bio', ziel: Object.fromEntries(Object.entries(tz.ziel || {}).filter(([k, m]) => Object.keys(TOUREN).includes(k) && zahl(m, 5, 600))) } : tourWahl();
  // Weglinien: nur zu vorhandenen Einträgen, nur Koordinaten
  const ids = new Set([...verlauf, ...archiv].map(x => x.id));
  const punktOk = p => Array.isArray(p) && zahl(p[0], -90, 90) && zahl(p[1], -180, 180);
  const wegeNeu = Object.fromEntries(Object.entries(j.wege && typeof j.wege === 'object' ? j.wege : {})
    .filter(([k, w]) => ids.has(k) && Array.isArray(w) && w.length > 1 && w.length <= 301 && w.every(punktOk)).slice(-100)
    .map(([k, w]) => [k, w.map(p => [p[0], p[1], p[2] ? 1 : 0])]));
  // Einmal-Dauer und heute ausgeblendete Übungen: nur mit einem gültigen Datum
  const einmal = d.einmal && typeof d.einmal === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(d.einmal.datum) && dauerGueltig(d.einmal.minuten) ? { datum: d.einmal.datum, minuten: d.einmal.minuten } : undefined;
  const heuteWeg = d.heuteWeg && typeof d.heuteWeg === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(d.heuteWeg.datum) && Array.isArray(d.heuteWeg.ids)
    ? { datum: d.heuteWeg.datum, ids: [...new Set(d.heuteWeg.ids.filter(bekannt))] } : undefined;
  return { ok: true, wege: wegeNeu, daten: { tour, einstellungen: einst, verlauf, archiv, plan, eigene, befinden, stufen, anpassung, folgen: folgenNeu, folgeWahl, videoWeg, videoEigene, werteSnap, einmal, heuteWeg } };
}

// ---------- Start ----------
zeichne();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Offline-Betrieb weiter */ });
}
