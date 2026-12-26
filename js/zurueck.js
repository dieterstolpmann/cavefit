// Zurück-Geste und Zurück-Taste: erst eine Ebene in der App zurück, die App schließt sich nur von „Heute“ aus.
// Für jede Ebene liegt ein Eintrag im Browser-Verlauf; angelegt wird er beim Antippen (sonst übergeht Chrome ihn).
function zurueckTiefe() {
  const unter = !HAUPT.includes(ort.seite);
  const haupt = unter ? (stapel[0] || { seite: 'heute' }).seite : ort.seite;
  return (document.querySelector('dialog[open]') ? 1 : 0) + (lauf ? 1 : 0) + (tourSchirmEl ? 1 : 0)
    + (unter ? Math.max(1, stapel.length) : 0) + (haupt !== 'heute' ? 1 : 0);
}
const verlaufStand = () => (history.state && history.state.n) || 0;
function zurueckMerken() {
  for (let n = verlaufStand(); n < zurueckTiefe(); n++) history.pushState({ n: n + 1 }, '');
}
function einenSchrittZurueck() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) return dialog.close();
  if (tourSchirmEl) return tourSchirmZu(); // die Aufzeichnung läuft weiter
  if (lauf && lauf.pruefen) { ablaufStoppen(); return zeichne(); }
  if (taschenOffen()) return; // in der Hosentasche darf eine Zurück-Geste nichts auslösen
  if (lauf) {
    const frage = lauf.fertig ? 'Ohne Speichern schließen?' : 'Einheit abbrechen? Nichts wird gespeichert.';
    if (confirm(frage)) { ablaufStoppen(); zeichne(); }
    return;
  }
  if (!HAUPT.includes(ort.seite)) return zurueck();
  gehe('heute');
}

window.addEventListener('popstate', () => {
  if (!zurueckTiefe()) {
    // Übrig gebliebene Einträge überspringen, damit ein Wisch auf „Heute“ die App wirklich verlässt
    history.back();
    return;
  }
  einenSchrittZurueck();
  zurueckMerken();
});
// Nach den übrigen Klick-Behandlungen (diese Datei wird nach app.js geladen)
document.addEventListener('click', () => zurueckMerken());
