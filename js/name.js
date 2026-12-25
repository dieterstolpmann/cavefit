// Namensabfrage: einmal beim ersten Start, nach dem Startbild. Überspringen oder Esc: wird nicht erneut gefragt.
// Der Name bleibt nur auf diesem Gerät. Ändern und löschen im Menü unter „Dein Name“.
function nachStartbild() { if (!E().nameGefragt) namenDialog(); }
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
  });
  d.showModal();
}
// Der Name, so wie er in Texten steht (vorher durch sauber() schicken, wenn er in HTML landet)
const nameVon = () => E().name || '';
