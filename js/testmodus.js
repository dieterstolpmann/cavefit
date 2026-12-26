// Testmodus: eine Kopie der echten Daten zum Ausprobieren, ähnlich wie im CAVEplanner.
// Ist der Schalter „cavefit-testmodus“ auf „1“, schreibt CAVEfit alle Schlüssel „cavefit.*“ nach „cavefit-test.*“.
// Die echten Daten werden dann nicht angefasst. Der Schalter liegt bewusst außerhalb von „cavefit.*“.
// Diese Datei muss vor allen anderen Skripten geladen werden, damit auch Geruest und Store umgelenkt werden.
(function () {
  const SCHALTER = 'cavefit-testmodus', PRE = 'cavefit.', TEST = 'cavefit-test.';
  const P = Storage.prototype, lesen = P.getItem, schreiben = P.setItem, loeschen = P.removeItem;
  const an = () => { try { return lesen.call(localStorage, SCHALTER) === '1'; } catch (e) { return false; } };
  const umlenk = k => (typeof k === 'string' && k.startsWith(PRE) && an() ? TEST + k.slice(PRE.length) : k);
  P.getItem = function (k) { return lesen.call(this, umlenk(k)); };
  P.setItem = function (k, v) { return schreiben.call(this, umlenk(k), v); };
  P.removeItem = function (k) { return loeschen.call(this, umlenk(k)); };

  // Alle Schlüssel der Kopie (ohne Abgleich: der bleibt im Testmodus aus)
  const alleSchluessel = () => { const liste = []; for (let i = 0; i < localStorage.length; i++) liste.push(localStorage.key(i)); return liste; };
  const kopieVorhanden = () => alleSchluessel().some(k => k && k.startsWith(TEST));
  // Echte Daten in die Kopie. Die Originalfunktionen lesen die echten Schlüssel, auch wenn der Schalter an ist.
  function kopiere() {
    const liste = alleSchluessel();
    liste.filter(k => k && k.startsWith(TEST)).forEach(k => loeschen.call(localStorage, k));
    liste.filter(k => k && k.startsWith(PRE) && k !== 'cavefit.abgleich')
      .forEach(k => schreiben.call(localStorage, TEST + k.slice(PRE.length), lesen.call(localStorage, k)));
  }
  function neuladen() { location.reload(); }
  // Ein: beim ersten Mal eine frische Kopie, danach bleibt die vorhandene Kopie erhalten
  function anschalten() {
    if (!kopieVorhanden()) kopiere();
    schreiben.call(localStorage, SCHALTER, '1');
    neuladen();
  }
  function ausschalten() {
    loeschen.call(localStorage, SCHALTER);
    neuladen();
  }
  // Neu kopieren: Die Kopie wird aus den echten Daten erneut erzeugt (nach Rückfrage in der Oberfläche)
  function neuKopieren() {
    kopiere();
    neuladen();
  }
  // „Alles löschen“ im Testmodus: nur die Kopie, die echten Daten bleiben
  function testdatenLoeschen() {
    alleSchluessel().filter(k => k && k.startsWith(TEST)).forEach(k => loeschen.call(localStorage, k));
  }

  // Banner oben auf jeder Seite. Während einer Einheit (Vollbild) sind die Knöpfe ausgeblendet.
  function banner() {
    let b = document.getElementById('testbanner');
    if (!an()) { if (b) b.remove(); return; }
    const ablauf = document.getElementById('ablauf');
    const im = ablauf && !ablauf.hidden;
    if (!b) {
      b = document.createElement('div');
      b.id = 'testbanner';
      b.className = 'testbanner';
      b.setAttribute('role', 'status');
      b.innerHTML = '<span><b>Testmodus</b> · Du probierst mit einer Kopie deiner Daten. Deine echten Daten bleiben unberührt.</span>'
        + '<span class="testknopfe"><button type="button" data-a="testmodus-neu">Neu kopieren</button><button type="button" data-a="testmodus-aus">Beenden</button></span>';
      const spalte = document.querySelector('.spalte');
      if (spalte) spalte.insertBefore(b, spalte.firstChild);
    }
    const knoepfe = b.querySelector('.testknopfe');
    if (knoepfe) knoepfe.hidden = im;
  }
  // Der Ablauf (Einheit) öffnet und schließt sich über das hidden-Attribut: dann Banner neu prüfen
  document.addEventListener('DOMContentLoaded', () => {
    banner();
    const ablauf = document.getElementById('ablauf');
    if (ablauf) new MutationObserver(banner).observe(ablauf, { attributes: true, attributeFilter: ['hidden'] });
  });

  // Nur für Prüfungen: liest einen echten Schlüssel, auch wenn der Testmodus an ist
  const echtesLesen = k => lesen.call(localStorage, k);
  window.testmodus = { an, anschalten, ausschalten, neuKopieren, testdatenLoeschen, banner, kopieVorhanden, echtesLesen };
})();
