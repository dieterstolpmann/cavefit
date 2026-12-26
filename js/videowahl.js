// Videos zum Mitmachen: mitgelieferte (daten/videos.js) und eigene. Was bleibt, entscheidet man selbst.
// Gespeichert werden nur ausgeblendet/wieder gezeigt je Kennung (videoWeg: { id, aus, am }) und eigene Videos (videoEigene).
// „am“ ist der Zeitpunkt in Millisekunden, damit sich Geräte später abgleichen lassen.
// Die Vorschaubilder kommen direkt von YouTube und werden nicht in der App gespeichert.
const VIDEO_WAHL = '@video';   // Wert in folgeWahl: YouTube statt Standard auf „Heute“ (kein Sequenz-Kennzeichen beginnt mit @)
const videoLink = id => 'https://www.youtube.com/watch?v=' + id;

// Nimmt die üblichen Formen an (watch, youtu.be, shorts, live, embed), auch mit Text drumherum
function videoId(eingabe) {
  let x = String(eingabe || '').trim();
  x = (x.match(/https?:\/\/\S+/) || [x])[0];
  if (!/^https?:\/\//i.test(x)) x = 'https://' + x;
  let u;
  try { u = new URL(x); } catch (e) { return ''; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = '';
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com') id = u.pathname === '/watch' ? u.searchParams.get('v') : (u.pathname.match(/^\/(shorts|live|embed)\/([^/]+)/) || [])[2];
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}

const eigeneVideos = () => (S().videoEigene || []).map(v => ({ id: v.id, g: v.g, titel: v.titel, kanal: v.kanal, sek: v.min * 60,
  kurz: '', belastung: [], zonen: [], braucht: '', eigen: true }));
const alleVideos = () => [...VIDEOS.filter(v => !(S().videoEigene || []).some(e => e.id === v.id)), ...eigeneVideos()];
const videoAus = id => (S().videoWeg || []).some(x => x.id === id && x.aus);
const sichtbareVideos = () => alleVideos().filter(v => !videoAus(v.id));
const videoFinden = id => alleVideos().find(v => v.id === id);

// Warum ein Video heute eher nicht passt: Fragebogen, Beschwerden und Befinden. Nur ein Hinweis, nichts wird gesperrt.
// Ein Video lässt sich nicht leichter machen, darum zählen auch „Beeinträchtigt“ und bei Fitness der Muskelkater.
function videoVorsicht(v) {
  const w = befindenHeute();
  const gruende = v.belastung.filter(k => E().belastung && ['schonen', 'beeintr'].includes(E().belastung[k])).map(k => BELASTUNG[k]);
  v.zonen.forEach(z => {
    if (w[z] === 'weh') gruende.push(ZONEN[z] + ' tut weh');
    else if (w[z] === 'kater' && v.g === 0) gruende.push('Muskelkater ' + ZONEN[z]);
    else if ((E().meiden || []).includes(z === 'schultern' ? 'schulter' : z)) gruende.push(ZONEN[z]);
  });
  return gruende;
}

// Vorschlag für heute: das heute zuletzt geöffnete, sonst im täglichen Wechsel Fitness und Yoga/Dehnen
function videoHeute() {
  const alle = sichtbareVideos();
  if (!alle.length) return null;
  const t = S().videoTag;
  const geoeffnet = t && t.datum === heuteISO() && alle.find(v => v.id === t.id);
  if (geoeffnet) return geoeffnet;
  const passend = alle.filter(v => !videoVorsicht(v).length);
  const liste = passend.length ? passend : alle;
  const tag = Math.floor(Date.parse(heuteISO()) / 864e5);
  const haelfte = liste.filter(v => (v.g === 0) === (tag % 2 === 0));
  // fehlt eine Hälfte (z. B. heute kein Fitness-Video passend), täglich der Reihe nach, sonst käme zweimal dasselbe
  if (!haelfte.length || haelfte.length === liste.length) return liste[tag % liste.length];
  return haelfte[Math.floor(tag / 2) % haelfte.length];
}

const videoMinuten = v => Math.max(1, Math.round(v.sek / 60)) + ' Min';
const videoInfo = v => (v.kanal ? sauber(v.kanal) + ' · ' : '') + videoMinuten(v) + (v.braucht ? ' · ' + sauber(v.braucht) : '');
const videoBild = (id, klasse) => '<img class="vbild' + (klasse ? ' ' + klasse : '') + '" src="https://i.ytimg.com/vi/' + id + '/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" width="320" height="180" onerror="this.style.visibility=\'hidden\'">';
const videoAuf = (id, klasse, inhalt, name) => '<a class="' + klasse + '" href="' + videoLink(id) + '" target="_blank" rel="noopener noreferrer" data-a="video-auf" data-arg="' + sauber(id) + '"'
  + (name ? ' aria-label="' + sauber(name) + '"' : '') + '>' + inhalt + '</a>';

// ---------- Als Tagesprogramm ----------
// Auch ein eigener Link aus dem Wochenplan zählt, obwohl Titel und Länge dann unbekannt sind
const videoAngaben = id => videoFinden(id) || (/^[\w-]{11}$/.test(id || '') ? { id, titel: 'Dein YouTube-Video', sek: 0 } : null);
const videoEintrag = (v, datum = heuteISO()) => S().verlauf.find(e => e.datum === datum && e.einheit === ('Video: ' + v.titel).slice(0, 80));
function videoGeschafft(id, datum, stimmung, sekunden) {
  const v = videoAngaben(id);
  if (!v || videoEintrag(v, datum)) return;
  S().verlauf.push({ id: neueKennung(), datum, einheit: ('Video: ' + v.titel).slice(0, 80), sekunden, stimmung, urteil: '', uebungen: [] });
}
function videoZurueck(id) {
  const v = videoAngaben(id), e = v && videoEintrag(v);
  if (e) S().verlauf = S().verlauf.filter(x => x !== e);
}

// ---------- Nach dem Video: fragen, ob es für den Tag zählt ----------
const VIDEO_OFFEN = 'cavefit.videoOffen'; // nur auf diesem Gerät, gehört nicht zu den Daten
let videoWarWeg = false;
function videoMerken(id) {
  try { localStorage.setItem(VIDEO_OFFEN, JSON.stringify({ id, datum: heuteISO(), seit: Date.now() })); } catch (e) { /* dann ohne Nachfrage */ }
  videoWarWeg = false;
}
function videoGemerkt() { try { return JSON.parse(localStorage.getItem(VIDEO_OFFEN)); } catch (e) { return null; } }
function videoVergessen() { try { localStorage.removeItem(VIDEO_OFFEN); } catch (e) { /* egal */ } }
function videoFrage(id, datum = heuteISO()) {
  const v = videoAngaben(id);
  if (!v || lauf || document.querySelector('dialog[open]')) return;
  if (document.getElementById('splash')) return setTimeout(videoNachfragen, 500); // erst das Startbild, dann die Frage
  if (videoEintrag(v, datum)) return videoVergessen();
  const d = document.createElement('dialog');
  d.className = 'namen videofrage';
  d.setAttribute('aria-labelledby', 'video-titel');
  d.innerHTML = '<h2 id="video-titel">Hast du mitgemacht?</h2><p>' + sauber(v.titel) + (v.sek ? ' · ' + videoMinuten(v) : '') + '</p>'
    + (v.sek ? '' : '<p><label>Wie viele Minuten?<input class="eingabe" type="number" inputmode="numeric" min="1" max="240" value="10"></label></p>')
    + '<p>Wie fühlst du dich?</p><div class="wahl" role="group">' + [['frisch', 'Frisch'], ['gut', 'Gut'], ['muede', 'Müde']].map(([w, l]) => '<button type="button" data-w="' + w + '" aria-pressed="false">' + l + '</button>').join('') + '</div>'
    + '<button type="button" class="gross" data-ja>Ja, für ' + (datum === heuteISO() ? 'heute' : 'gestern') + ' eintragen</button>'
    + '<button type="button" class="neben" data-nein>Nein, nicht mitgemacht</button>';
  let stimmung = '';
  d.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => {
    stimmung = stimmung === b.dataset.w ? '' : b.dataset.w;
    d.querySelectorAll('[data-w]').forEach(x => { const an = x.dataset.w === stimmung; x.classList.toggle('an', an); x.setAttribute('aria-pressed', an); });
  }));
  d.querySelector('[data-ja]').addEventListener('click', () => {
    const feld = d.querySelector('input');
    videoGeschafft(v.id, datum, stimmung, v.sek || 60 * Math.min(240, Math.max(1, Math.round(Number(feld.value)) || 10)));
    store.sichern();
    d.close();
    zeichne();
  });
  d.querySelector('[data-nein]').addEventListener('click', () => d.close());
  d.addEventListener('close', () => { videoVergessen(); d.remove(); });
  document.body.appendChild(d);
  d.showModal();
}
// Zurück in der App (oder neu geladen, während das Video lief): nachfragen
function videoNachfragen() {
  const o = videoGemerkt();
  if (!o || !videoWarWeg) return;
  if (Date.now() - o.seit > 24 * 3600e3) return videoVergessen();
  videoFrage(o.id, o.datum);
}
const videoWeggehen = () => { if (videoGemerkt()) videoWarWeg = true; };
document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? videoWeggehen() : videoNachfragen()));
window.addEventListener('blur', videoWeggehen);
window.addEventListener('focus', videoNachfragen);
window.addEventListener('load', () => setTimeout(() => { videoWeggehen(); videoNachfragen(); }, 800));

// Inhalt der großen Karte auf „Heute“
function videoHero(h) {
  const id = videoId(h.link), v = h.video || videoFinden(id);
  const vorsicht = v ? videoVorsicht(v) : [];
  return '<h2>' + sauber(h.titel) + '</h2>'
    + (id ? videoAuf(id, 'vlink', videoBild(id, 'gross-bild'), 'Video öffnen') : '')
    + (v ? (h.video ? '' : '<p><b>' + sauber(v.titel) + '</b></p>') + '<p>' + videoInfo(v) + (v.kurz ? '<br>' + sauber(v.kurz) : '') + '</p>' : '<p>Dein eingetragenes YouTube-Video für heute.</p>')
    + (vorsicht.length ? '<p class="vorsicht">Heute lieber vorsichtig: ' + vorsicht.join(', ') + '</p>' : '')
    + '<a class="gross" href="' + sauber(h.link) + '" target="_blank" rel="noopener noreferrer"' + (v || id ? ' data-a="video-auf" data-arg="' + sauber(v ? v.id : id) + '"' : '') + '>Video öffnen</a>'
    + (v || id ? videoKnopf(v || videoAngaben(id)) : '')
    + '<button type="button" class="neben" data-a="gehe" data-seite="videos">Anderes Video wählen</button>';
}

const videoKnopf = v => videoEintrag(v)
  ? '<p role="status">✓ Für heute eingetragen</p><button type="button" class="neben" data-a="video-zurueck" data-arg="' + sauber(v.id) + '">Eintrag zurücknehmen</button>'
  : '<button type="button" class="neben" data-a="video-geschafft" data-arg="' + sauber(v.id) + '">Geschafft, für heute eintragen</button>';

// ---------- Seite „Videos“ ----------
let videoFilter = -1;   // -1 = alle, sonst Gruppe
let videoMeldung = '';
function videoZeile(v) {
  const vorsicht = videoVorsicht(v);
  // beim heute geöffneten Video lässt sich die Einheit gleich hier eintragen
  const t = S().videoTag, heute = t && t.datum === heuteISO() && t.id === v.id;
  return '<div><div class="mitx">' + videoAuf(v.id, 'zeile video', videoBild(v.id) + '<span class="m"><b>' + sauber(v.titel) + '</b><small>' + videoInfo(v) + '</small>'
    + (v.kurz ? '<small>' + sauber(v.kurz) + '</small>' : '') + (v.eigen ? '<small>Selbst hinzugefügt, Belastung nicht bekannt</small>' : '')
    + (vorsicht.length ? '<small class="vorsicht">Heute lieber vorsichtig: ' + vorsicht.join(', ') + '</small>' : '') + '</span>')
    + '<button type="button" class="weg-x" data-a="video-aus" data-arg="' + sauber(v.id) + '" aria-label="' + sauber(v.titel) + ' ausblenden" title="Ausblenden">×</button></div>'
    + (heute ? '<div class="video-fertig">' + videoKnopf(v) + '</div>' : '') + '</div>';
}
function videosSeite() {
  const meldung = videoMeldung ? karte(text('<p role="status">' + sauber(videoMeldung) + '</p>')) : '';
  videoMeldung = '';
  const chips = '<div class="chips" role="group" aria-label="Welche Videos">' + [[-1, 'Alle'], ...VIDEO_GRUPPEN.map((n, i) => [i, n])].map(([i, n]) =>
    '<button type="button" data-a="video-filter" data-arg="' + i + '" aria-pressed="' + (i === videoFilter) + '"' + (i === videoFilter ? ' class="an"' : '') + '>' + n + '</button>').join('') + '</div>';
  const gruppen = VIDEO_GRUPPEN.map((g, i) => {
    if (videoFilter >= 0 && videoFilter !== i) return '';
    const liste = sichtbareVideos().filter(v => v.g === i).sort((a, b) => !!videoVorsicht(a).length - !!videoVorsicht(b).length);
    return liste.length ? ab(g) + karte(liste.map(videoZeile).join('')) : '';
  }).join('');
  const neu = klapp('video-neu', 'Eigenes Video hinzufügen', 'YouTube-Link einfügen', '<form id="videoForm" class="text">'
    + '<p><label>Link zum Video<input class="eingabe" id="videoNeuLink" name="link" inputmode="url" required maxlength="300" placeholder="https://youtu.be/…"></label><small data-hinweis role="status">In der YouTube-App: Teilen, dann Link kopieren.</small></p>'
    + '<p><label>Worum geht es<input class="eingabe" name="titel" required maxlength="100"></label></p>'
    + '<p><label>Von wem<input class="eingabe" name="kanal" maxlength="60"></label></p>'
    + '<p><label>Länge in Minuten<input class="eingabe" name="min" type="number" inputmode="numeric" required min="1" max="240"></label></p>'
    + '<p><label>Gruppe<select class="eingabe" name="g">' + VIDEO_GRUPPEN.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select></label></p>'
    + '<button type="submit" class="gross">Hinzufügen</button></form>');
  const aus = alleVideos().filter(v => videoAus(v.id));
  const liste = aus.length ? ab('Ausgeblendet') + karte(aus.map(v => '<div class="mitx"><div class="zeile video aus">' + videoBild(v.id) + '<span class="m"><b>' + sauber(v.titel) + '</b><small>' + videoInfo(v) + '</small>'
    + '<button type="button" class="neben" data-a="video-ein" data-arg="' + sauber(v.id) + '">Wieder zeigen</button>'
    + (v.eigen ? '<button type="button" class="neben" data-a="video-loeschen" data-arg="' + sauber(v.id) + '">Löschen</button>' : '') + '</span></div></div>').join('')) : '';
  return ['Videos', 'Zum Mitmachen auf YouTube',
    meldung + karte(text('<p>Antippen öffnet das Video auf YouTube. Mit × blendest du aus, was dir nicht gefällt.</p>')) + neu + chips
    + (gruppen || karte(text('<p>Hier ist gerade kein Video.</p>'))) + liste];
}
function videoSetzen(id, aus) { S().videoWeg = [...(S().videoWeg || []).filter(x => x.id !== id), { id, aus, am: Date.now() }]; }
const videoAusblenden = id => videoSetzen(id, true);
const videoEinblenden = id => { if (videoAus(id)) videoSetzen(id, false); };
function videoLoeschen(id) {
  const v = videoFinden(id);
  if (!v || !v.eigen || !confirm('„' + v.titel + '“ löschen?')) return false;
  S().videoEigene = S().videoEigene.filter(x => x.id !== id);
  videoSetzen(id, true);
  return true;
}

// Titel und Kanal bei YouTube erfragen; die Länge verrät diese Abfrage nicht. Schreibt nur in die Felder, zeichnet nicht neu.
async function videoInfoHolen(feld) {
  const form = feld.form, hinweis = form.querySelector('[data-hinweis]'), id = videoId(feld.value);
  if (!id) { hinweis.textContent = feld.value.trim() ? 'Das sieht nicht nach einem YouTube-Link aus.' : ''; return; }
  hinweis.textContent = 'Titel wird geholt …';
  try {
    const antwort = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(videoLink(id)), { referrerPolicy: 'no-referrer' });
    if (!antwort.ok) throw new Error(String(antwort.status));
    const j = await antwort.json();
    if (videoId(feld.value) !== id) return;
    [['titel', j.title, 100], ['kanal', j.author_name, 60]].forEach(([name, wert, max]) => {
      const f = form.elements[name];
      // nur leere oder von der App gefüllte Felder überschreiben
      if (wert && (!f.value || f.value === f.dataset.auto)) { f.value = String(wert).slice(0, max); f.dataset.auto = f.value; }
    });
    hinweis.textContent = 'Gefunden. Bitte noch die Länge eintragen.';
  } catch (e) {
    hinweis.textContent = 'Titel nicht gefunden. Trag ihn bitte selbst ein.';
  }
}
function videoHinzufuegen(form) {
  const f = form.elements, id = videoId(f.link.value), min = Math.round(Number(f.min.value));
  if (!id) { form.querySelector('[data-hinweis]').textContent = 'Das sieht nicht nach einem YouTube-Link aus.'; return false; }
  if (videoFinden(id)) {
    videoMeldung = videoAus(id) ? 'Dieses Video war ausgeblendet und ist wieder da.' : 'Dieses Video ist schon in der Liste.';
    videoEinblenden(id);
  } else {
    const titel = f.titel.value.trim();
    if (!titel || !(min >= 1 && min <= 240)) return false;
    (S().videoEigene || (S().videoEigene = [])).push({ id, g: Number(f.g.value) || 0, titel: titel.slice(0, 100), kanal: f.kanal.value.trim().slice(0, 60), min, am: Date.now() });
    videoEinblenden(id);
    videoMeldung = 'Das Video ist hinzugefügt.';
  }
  videoFilter = -1;
  offeneKlappen.delete('video-neu');
  return true;
}
