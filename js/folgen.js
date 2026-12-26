// Eigene Sequenzen: Übungen selbst zusammenstellen, Reihenfolge ändern, für „Heute“ wählen.
// Jede Übung läuft mit ihren eigenen Werten (Abfolge auf der Detailseite).
const folgen = () => S().folgen || (S().folgen = []);
const folgeVon = id => folgen().find(f => f.id === id);
const folgeUebungen = f => f.liste.map(ueber).filter(Boolean);

function folgeSchritte(f) {
  const ids = folgeUebungen(f).map(u => u.id).filter(id => !ignoriert(id));
  if (!ids.length) return [];
  // Aufwärmen und Ausklingen nur ergänzen, wenn die Sequenz sie nicht selbst enthält
  return mitRahmen(ersetzen(ids.map(id => grundwerte(ueber(id)))));
}
const folgeInfo = f => {
  const n = folgeUebungen(f).length, s = folgeSchritte(f);
  return n + (n === 1 ? ' Übung' : ' Übungen') + (s.length ? ', etwa ' + Math.max(1, Math.round(dauerVon(s) / 60)) + ' Minuten' : '');
};
function folgeAnlegen(name, uebungId) {
  const f = { id: 'f' + neueKennung(), name: String(name || '').trim().slice(0, 40) || 'Sequenz ' + (folgen().length + 1), liste: uebungId ? [uebungId] : [] };
  folgen().push(f);
  return f;
}

// Auf der Startseite: womit soll „Heute“ laufen?
function folgeWahlLeiste() {
  const mitVideo = E().youtube && sichtbareVideos().length > 0;
  if (!folgen().length && !mitVideo) return '';
  const jetzt = (mitVideo && S().folgeWahl === VIDEO_WAHL) || folgeVon(S().folgeWahl) ? S().folgeWahl : '';
  // Standard (stellt die App selbst zusammen) und YouTube stehen immer vorn und haben eigene Farben, der Rest lässt sich ziehen
  const knopf = (f, art) => '<button type="button" data-a="folge-wahl" data-arg="' + sauber(f.id) + '" aria-pressed="' + (f.id === jetzt) + '" class="' + art + (f.id === jetzt ? ' an' : '') + '"'
    + (art ? '' : ' data-sort title="Ziehen zum Umsortieren"') + '>' + sauber(f.name) + '</button>';
  return '<div class="wahlrolle"><div class="chips wahlchips" role="group" aria-label="Was ist heute dran">' + knopf({ id: '', name: 'Standard' }, 'standard')
    + (mitVideo ? knopf({ id: VIDEO_WAHL, name: 'YouTube' }, 'youtube') : '') + folgen().map(f => knopf(f, '')).join('') + '</div></div>';
}

// ---------- Auswahl auf „Heute“: höchstens zwei Zeilen, dann seitlich schieben ----------
let rollStand = 0; // wie weit seitlich geschoben, bleibt beim Neuzeichnen erhalten
function leisteEinpassen() {
  const rolle = document.querySelector('.wahlrolle');
  if (!rolle) return;
  const innen = rolle.firstElementChild, knoepfe = [...innen.children];
  const zeilen = () => new Set(knoepfe.map(k => k.offsetTop)).size;
  innen.style.width = '';
  if (zeilen() > 2) {
    const gesamt = knoepfe.reduce((s, k) => s + k.offsetWidth + 8, 0);
    let breit = Math.max(rolle.clientWidth, Math.ceil(gesamt / 2));
    innen.style.width = breit + 'px';
    while (zeilen() > 2 && breit < gesamt) innen.style.width = (breit += 8) + 'px';
  }
  rolle.scrollLeft = rollStand;
}
window.addEventListener('resize', leisteEinpassen);
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('wahlrolle')) rollStand = e.target.scrollLeft; }, true);
// am PC schiebt auch das Mausrad zur Seite
document.addEventListener('wheel', e => {
  const rolle = e.target.closest && e.target.closest('.wahlrolle');
  if (!rolle || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  const vor = rolle.scrollLeft;
  rolle.scrollLeft += e.deltaY;
  if (rolle.scrollLeft !== vor) e.preventDefault(); // am Ende der Leiste scrollt die Seite ganz normal weiter
}, { passive: false });

// Eigene Listen umsortieren: mit der Maus gleich ziehen, mit dem Finger erst kurz halten (sonst wird geschoben)
let zug = null, ohneWahlKlick = 0;
function zugStart() {
  zug.aktiv = true;
  zug.knopf.classList.add('zieht');
}
function zugEnde() {
  if (!zug) return;
  clearTimeout(zug.uhr);
  const { aktiv, bewegt, knopf } = zug;
  zug = null;
  if (!aktiv) return;
  knopf.classList.remove('zieht');
  if (!bewegt) return; // nur etwas länger gehalten, nicht gezogen: das Antippen gilt
  ohneWahlKlick = Date.now() + 400;
  const reihe = [...knopf.parentNode.querySelectorAll('[data-sort]')].map(b => b.dataset.arg);
  S().folgen = reihe.map(folgeVon).filter(Boolean).concat(folgen().filter(f => !reihe.includes(f.id)));
  store.sichern();
  zeichne();
}
document.addEventListener('pointerdown', e => {
  const knopf = e.target.closest('[data-sort]');
  ohneWahlKlick = 0;
  if (!knopf || e.button !== 0) return;
  zug = { knopf, x: e.clientX, y: e.clientY, maus: e.pointerType === 'mouse', aktiv: false, bewegt: false, uhr: 0 };
  if (!zug.maus) zug.uhr = setTimeout(() => { if (zug) zugStart(); }, 350);
});
document.addEventListener('pointermove', e => {
  if (!zug) return;
  if (!zug.bewegt && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) <= 8) return; // Zittern zählt nicht als Ziehen
  zug.bewegt = true;
  if (!zug.aktiv) {
    if (!zug.maus) return zugEnde(); // Finger bewegt sich sofort: es wird geschoben
    zugStart();
  }
  // Der gezogene Knopf bleibt im Dokument stehen, verschoben werden die anderen: so reißt das Ziehen nicht ab.
  const ziel = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-sort]'), knopf = zug.knopf, innen = knopf.parentNode;
  if (ziel && ziel !== knopf) {
    const platz = el => [...innen.children].indexOf(el);
    let n = platz(ziel) - platz(knopf);
    for (; n > 0; n--) innen.insertBefore(knopf.nextElementSibling, knopf);
    for (; n < 0; n++) innen.insertBefore(knopf.previousElementSibling, knopf.nextSibling);
  }
  const rolle = knopf.closest('.wahlrolle'), r = rolle.getBoundingClientRect();
  if (e.clientX > r.right - 30) rolle.scrollLeft += 12;
  else if (e.clientX < r.left + 30) rolle.scrollLeft -= 12;
});
document.addEventListener('pointerup', zugEnde);
document.addEventListener('pointercancel', zugEnde);
document.addEventListener('touchmove', e => { if (zug && zug.aktiv) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-sort]')) e.preventDefault(); });
// nach dem Ziehen nicht zugleich auswählen
document.addEventListener('click', e => {
  if (Date.now() < ohneWahlKlick && e.target.closest('.wahlrolle')) { e.preventDefault(); e.stopPropagation(); }
  ohneWahlKlick = 0;
}, true);
function folgenBlock() {
  return ab('Meine Sequenzen') + (folgen().length ? karte(folgen().map(f => zeile('folge', 'stern', sauber(f.name), folgeInfo(f), f.id)).join('')) : '')
    + '<button type="button" class="neben" data-a="folge-neu">+ Neue Sequenz</button>';
}

function folgeSeite(id) {
  const f = folgeVon(id);
  if (!f) return ['Sequenz', '', karte(text('<p>Diese Sequenz gibt es nicht mehr.</p>'))];
  const liste = folgeUebungen(f);
  const zeilen = liste.map(u => '<div class="folge-zeile" data-id="' + sauber(u.id) + '">'
    + '<button type="button" class="griff" aria-label="' + sauber(u.name) + ' verschieben, auch mit den Pfeiltasten" title="Ziehen zum Verschieben">≡</button>'
    + '<button type="button" class="zeile" data-a="gehe" data-seite="detail" data-arg="' + sauber(u.id) + '">'
    + (u.eigen ? '<span class="klein eigen-kachel">' + sym('stern', 20) + '</span>' : figurBild(u, 'klein'))
    + '<span class="m"><b>' + sauber(u.name) + '</b>' + (ignoriert(u.id) ? '<small>ignoriert, wird ausgelassen</small>' : '') + '</span></button>'
    + '<button type="button" class="weg-x" data-a="folge-raus" data-arg="' + sauber(u.id) + '" aria-label="' + sauber(u.name) + ' entfernen">×</button></div>').join('');
  const wahl = [...UEBUNGEN, ...S().eigene.map(e => ueber(e.id))].filter(u => !ignoriert(u.id) && !f.liste.includes(u.id));
  const heute = S().folgeWahl === f.id;
  return [sauber(f.name), folgeInfo(f),
    karte('<label class="zeile"><span class="m"><b>Name</b></span><input class="eingabe folgename" id="folgeName" data-id="' + sauber(f.id) + '" maxlength="40" value="' + sauber(f.name) + '"></label>')
    + (liste.length ? karte('<div id="folgeListe" data-id="' + sauber(f.id) + '">' + zeilen + '</div>') : karte(text('<p>Noch keine Übung. Füge unten welche hinzu, oder tippe auf der Seite einer Übung auf das Plus.</p>')))
    + '<select class="eingabe" id="folgeNeu" data-id="' + sauber(f.id) + '" aria-label="Übung hinzufügen"><option value="">+ Übung hinzufügen</option>'
    + wahl.map(u => '<option value="' + sauber(u.id) + '">' + sauber(u.name) + '</option>').join('') + '</select>'
    + '<div class="knoepfe">' + (folgeSchritte(f).length ? '<button type="button" class="gross" data-a="folge-los" data-arg="' + sauber(f.id) + '">Los geht’s</button>' : '')
    + '<button type="button" class="neben" data-a="folge-heute" data-arg="' + sauber(f.id) + '">' + (heute ? 'Wieder Standard für „Heute“' : 'Für „Heute“ verwenden') + '</button>'
    + '<button type="button" class="neben" data-a="folge-weg" data-arg="' + sauber(f.id) + '">Sequenz löschen</button></div>'];
}

// Plus auf der Übungsseite: in eine vorhandene oder neue Sequenz legen
function folgeFenster(uebungId) {
  const u = ueber(uebungId);
  if (!u) return;
  const d = document.createElement('dialog');
  d.className = 'namen';
  d.setAttribute('aria-labelledby', 'folge-titel');
  d.innerHTML = '<h2 id="folge-titel">In welche Sequenz?</h2><p>' + sauber(u.name) + '</p>'
    + folgen().map(f => '<button type="button" class="neben" data-folge="' + sauber(f.id) + '"' + (f.liste.includes(u.id) ? ' disabled' : '') + '>'
      + sauber(f.name) + (f.liste.includes(u.id) ? ' (schon drin)' : '') + '</button>').join('')
    + '<form><label>Neue Sequenz<input class="eingabe" name="name" maxlength="40" placeholder="Name, z. B. Morgenrunde"></label><button type="submit" class="neben">Anlegen und hinzufügen</button></form>'
    + '<button type="button" class="gross">Schließen</button>';
  const fertig = f => {
    store.sichern();
    d.innerHTML = '<h2 role="status">✓ In „' + sauber(f.name) + '“</h2>';
    setTimeout(() => { if (d.open) d.close(); zeichne(); }, 900);
  };
  d.querySelectorAll('[data-folge]').forEach(b => b.addEventListener('click', () => {
    const f = folgeVon(b.dataset.folge);
    if (f) { f.liste.push(u.id); fertig(f); }
  }));
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    e.stopPropagation();
    fertig(folgeAnlegen(e.target.elements.name.value, u.id));
  });
  d.querySelector('.gross').addEventListener('click', () => d.close());
  d.addEventListener('close', () => d.remove());
  document.body.appendChild(d);
  d.showModal();
}

// ---------- Verschieben mit Finger, Maus oder Pfeiltasten ----------
function folgeSpeichernAusListe() {
  const box = document.getElementById('folgeListe'), f = box && folgeVon(box.dataset.id);
  if (!f) return;
  const neu = [...box.children].map(z => z.dataset.id);
  f.liste = neu.concat(f.liste.filter(id => !neu.includes(id)));
  store.sichern();
}
// Die gezogene Zeile bleibt im Dokument stehen, verschoben werden die Nachbarn: so reißt das Ziehen nicht ab.
document.addEventListener('pointerdown', e => {
  const griff = e.target.closest('.griff');
  if (!griff) return;
  e.preventDefault();
  const zeileEl = griff.closest('.folge-zeile'), box = zeileEl.parentNode;
  zeileEl.classList.add('zieht');
  const bewegen = m => {
    const mitte = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
    while (zeileEl.previousElementSibling && m.clientY < mitte(zeileEl.previousElementSibling)) box.insertBefore(zeileEl.previousElementSibling, zeileEl.nextSibling);
    while (zeileEl.nextElementSibling && m.clientY > mitte(zeileEl.nextElementSibling)) box.insertBefore(zeileEl.nextElementSibling, zeileEl);
    if (m.clientY < 80) window.scrollBy(0, -12);
    else if (m.clientY > window.innerHeight - 110) window.scrollBy(0, 12);
  };
  const ende = () => {
    document.removeEventListener('pointermove', bewegen);
    document.removeEventListener('pointerup', ende);
    document.removeEventListener('pointercancel', ende);
    zeileEl.classList.remove('zieht');
    folgeSpeichernAusListe();
  };
  document.addEventListener('pointermove', bewegen);
  document.addEventListener('pointerup', ende);
  document.addEventListener('pointercancel', ende);
});
document.addEventListener('keydown', e => {
  if (!e.target.classList || !e.target.classList.contains('griff') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const z = e.target.closest('.folge-zeile'), nachbar = e.key === 'ArrowUp' ? z.previousElementSibling : z.nextElementSibling;
  if (!nachbar) return;
  z.parentNode.insertBefore(nachbar, e.key === 'ArrowUp' ? z.nextSibling : z);
  folgeSpeichernAusListe();
});
