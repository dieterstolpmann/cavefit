// Eigene Sequenzen: Übungen selbst zusammenstellen, Reihenfolge ändern, für „Heute“ wählen.
// Jede Übung läuft mit ihren eigenen Werten (Abfolge auf der Detailseite).
const folgen = () => S().folgen || (S().folgen = []);
const folgeVon = id => folgen().find(f => f.id === id);
const folgeUebungen = f => f.liste.map(ueber).filter(Boolean);

function folgeSchritte(f) {
  const ids = folgeUebungen(f).map(u => u.id).filter(id => !ignoriert(id));
  if (!ids.length) return [];
  const schritte = ersetzen(ids.map(id => grundwerte(ueber(id)))).flatMap(schritteVon);
  if (!E().aufwaermen) return schritte;
  // Aufwärmen und Ausklingen nur ergänzen, wenn die Sequenz sie nicht selbst enthält
  const fest = id => (schritte.some(s => s.id === id) ? [] : ersetzen([{ id, wert: 60, pause: 0, runden: 1, fest: true }]).flatMap(schritteVon));
  return [].concat(fest('marschieren'), schritte, fest('atmen'));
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
  if (!folgen().length) return '';
  const jetzt = folgeVon(S().folgeWahl) ? S().folgeWahl : '';
  return '<div class="chips" role="group" aria-label="Was ist heute dran">' + [{ id: '', name: 'Standard' }, ...folgen()].map(f =>
    '<button type="button" data-a="folge-wahl" data-arg="' + sauber(f.id) + '" aria-pressed="' + (f.id === jetzt) + '"' + (f.id === jetzt ? ' class="an"' : '') + '>' + sauber(f.name) + '</button>').join('') + '</div>';
}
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
