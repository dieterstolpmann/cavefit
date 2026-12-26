// Namensabfrage: einmal beim ersten Start, nach dem Startbild. Überspringen oder Esc: wird nicht erneut gefragt.
// Der Name bleibt nur auf diesem Gerät. Ändern und löschen im Menü unter „Dein Name“.
// Reihenfolge beim Start: erst der Name, dann der kurze Fragebogen zu Einschränkungen
function nachStartbild() {
  if (!E().nameGefragt) namenDialog();
  else if (!E().belastungGefragt) fragebogenDialog();
}
function namenDialog() {
  const d = document.createElement('dialog');
  d.className = 'namen';
  d.setAttribute('aria-labelledby', 'namen-titel');
  d.innerHTML = '<form method="dialog" class="namen-form">'
    + '<h2 id="namen-titel">Wie darf ich dich nennen?</h2>'
    + '<p>Dann spreche ich dich ab und zu persönlich an. Der Name bleibt nur auf diesem Gerät, und du kannst ihn später im Menü ändern oder löschen.</p>'
    + '<label>Dein Vorname<input class="eingabe" name="name" maxlength="30" autocomplete="given-name"></label>'
    + '<div class="knoepfe"><button type="submit" class="gross" value="speichern">Speichern</button>'
    + '<button type="button" class="neben" value="ueberspringen">Überspringen</button></div>'
    + '</form>';
  document.body.appendChild(d);
  const form = d.querySelector('form');
  d.querySelector('button[value="ueberspringen"]').addEventListener('click', () => d.close());
  form.addEventListener('submit', e => {
    const name = saubererName(form.elements.name.value);
    e.preventDefault();
    if (name) E().name = name;
    d.close();
  });
  // Jedes Schließen (Speichern, Überspringen, Esc) gilt als gefragt
  d.addEventListener('close', () => {
    E().nameGefragt = true;
    store.sichern();
    d.remove();
    zeichne();
    nachStartbild();
  });
  d.showModal();
}
// Kurzer Fragebogen zu Einschränkungen: je Haltung ok, beeinträchtigt oder schonen. Überspringen und Esc gelten als gefragt.
function fragebogenDialog() {
  const d = document.createElement('dialog');
  d.className = 'namen fragebogen';
  d.setAttribute('aria-labelledby', 'fb-titel');
  const werte = Object.assign({}, E().belastung);
  const optionen = [['ok', 'OK'], ['beeintr', 'Beeinträchtigt'], ['schonen', 'Schonen']];
  const zeile = (k) => '<div class="breit" data-k="' + k + '"><div class="k"><span class="m"><b>' + BELASTUNG[k] + '</b></span></div>'
    + '<div class="wahl" role="group" aria-label="' + BELASTUNG[k] + '">' + optionen.map(([w, l]) => '<button type="button" data-belast="' + k + '" data-wert="' + w + '"'
    + (werte[k] === w ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>').join('') + '</div></div>';
  d.innerHTML = '<form method="dialog" class="namen-form"><h2 id="fb-titel">Gibt es Einschränkungen?</h2>'
    + '<p>Dann schlägt die App keine Übungen vor, die dir nicht guttun. „Schonen“ lässt sie aus, „Beeinträchtigt“ macht sie leichter. Das ersetzt keinen ärztlichen Rat.</p>'
    + Object.keys(BELASTUNG).map(zeile).join('')
    + '<div class="knoepfe"><button type="button" class="gross" data-fb="speichern">Speichern</button>'
    + '<button type="button" class="neben" data-fb="ueberspringen">Überspringen</button></div></form>';
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-belast]');
    if (b) {
      werte[b.dataset.belast] = b.dataset.wert;
      b.parentNode.querySelectorAll('button').forEach(x => { const an = x === b; x.classList.toggle('an', an); x.setAttribute('aria-pressed', an); });
      return;
    }
    const f = e.target.closest('[data-fb]');
    if (!f) return;
    e.preventDefault();
    if (f.dataset.fb === 'speichern') E().belastung = Object.assign({}, werte);
    E().belastungGefragt = true;
    store.sichern();
    d.close();
  });
  d.addEventListener('close', () => {
    E().belastungGefragt = true;
    store.sichern();
    d.remove();
    zeichne();
  });
  document.body.appendChild(d);
  d.showModal();
}
// Der Name, so wie er in Texten steht (vorher durch sauber() schicken, wenn er in HTML landet)
const nameVon = () => E().name || '';
