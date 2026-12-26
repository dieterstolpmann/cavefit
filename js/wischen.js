// Auf der Seite einer Übung zur nächsten oder vorherigen wechseln: nach links oder rechts wischen, am PC die Pfeiltasten.
// Reihenfolge wie unter „Alle Übungen“, Ignoriertes wird ausgelassen. Nur, wenn man aus dieser Liste (oder von den
// eigenen Übungen) kommt. Es entsteht keine neue Ebene: „Zurück“ führt wie vorher direkt zur Liste.
(function () {
  const reihe = () => [...new Set([
    ...GRUPPEN.flatMap((g, i) => alleUebungen().filter(u => u.g === i)),
    ...S().eigene.map(e => ueber(e.id))
  ].map(u => u.id))].filter(id => !ignoriert(id));

  const moeglich = () => ort.seite === 'detail' && !lauf && !document.querySelector('dialog[open]')
    && ['alle', 'eigen'].includes((stapel[stapel.length - 1] || {}).seite);

  function blaettern(richtung) {
    if (!moeglich()) return;
    const liste = reihe(), i = liste.indexOf(ort.arg);
    if (i < 0 || !liste[i + richtung]) return;
    gehe('detail', liste[i + richtung]);
  }

  // Felder, Regler und der Ziehgriff behalten ihre eigene Bedienung
  const TABU = 'input, select, textarea, label, .griff, .wahl, .leiste, [contenteditable]';
  let start = null;
  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    start = e.touches.length === 1 && !e.target.closest(TABU) ? { x: t.clientX, y: t.clientY, wann: Date.now() } : null;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!start) return;
    const t = e.changedTouches[0], x = t.clientX - start.x, y = t.clientY - start.y, dauer = Date.now() - start.wann;
    start = null;
    if (window.visualViewport && window.visualViewport.scale > 1.05) return; // vergrößert: Wischen verschiebt das Bild
    if (dauer < 800 && Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) blaettern(x < 0 ? 1 : -1);
  }, { passive: true });

  document.addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest(TABU)) return;
    blaettern(e.key === 'ArrowRight' ? 1 : -1);
  });
})();
