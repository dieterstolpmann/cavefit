// Startbild: geht nach 2 Sekunden weg; solange ein Finger (oder die Maus) gedrückt ist, bleibt es stehen.
// ?splash=aus überspringt es (für Tests), ?splash=an erzwingt es. Ausgeschaltet in den Einstellungen: ebenfalls weg.
(function () {
  const el = document.getElementById('splash');
  const q = location.search;
  if (!E().startbild || q.includes('splash=aus') || (navigator.webdriver && !q.includes('splash=an'))) {
    el.remove();
    nachStartbild();
    return;
  }
  el.innerHTML = '<div class="o"><h2>CAVEfit</h2><p class="spruch">Aktiv, beweglich, entspannt – direkt zu Hause.</p>'
    + '<p class="bed"><b>C</b>lever, <b>A</b>ktiv, <b>V</b>ital &amp; <b>E</b>ntspannt</p></div>'
    + '<img src="img/icon-512.png" alt="" draggable="false">'
    + '<div class="u"><p class="zweck">Ein paar Mal pro Woche ein bisschen Bewegung: kurze, sanfte Einheiten ohne Studio und fast ohne Geräte.</p>'
    + '<div class="hold" aria-hidden="true"><svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">'
    + '<path d="M6 24C6 13 14 5 24 5s18 8 18 19"/><path d="M11 24c0-8 5-14 13-14s13 6 13 14c0 6-1 10-3 14"/><path d="M16 38c1-3 2-6 2-10 0-4 2-7 6-7s6 3 6 7c0 5-1 9-3 13"/><path d="M22 44c1-3 2-6 2-10"/></svg><span>Hold</span></div>'
    + '<p class="f">Version ' + MARKE.version + '<br>2026 by Dieter Stolpmann with Claude Code</p></div>';

  let uhr;
  const halten = () => clearTimeout(uhr);
  function ausblenden() {
    clearTimeout(uhr);
    removeEventListener('pointerdown', halten);
    removeEventListener('pointerup', ausblenden);
    removeEventListener('pointercancel', ausblenden);
    el.classList.add('weg');
    setTimeout(() => { el.remove(); nachStartbild(); }, 500);
  }
  addEventListener('pointerdown', halten);
  addEventListener('pointerup', ausblenden);
  addEventListener('pointercancel', ausblenden);
  uhr = setTimeout(ausblenden, 2000);
})();
