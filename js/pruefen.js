// Debug: alle Übungen Zustand für Zustand durchklicken, um Texte und Bilder zu prüfen.
// Zeigt die echten Bildschirme aus ablauf.js, ohne Uhr, Töne und Verlauf.
let pruefStelle = { ue: 0, z: 0 }, pruefFigur = '';

function pruefSchritte(u) {
  const w = werteVon(u, grundwerte(u)); // dieselben Werte wie beim Einzelstart
  const satz = nr => ({ typ: 'uebung', id: u.id, art: u.art, seiten: u.seiten, wert: w.wert, dur: schaetzung(u.art, w.wert), nr, n: Math.max(2, w.saetze) });
  return [{ typ: 'bereit', id: u.id, dur: w.vor }, satz(1), { typ: 'pause', id: u.id, dur: w.pause || 10 }, satz(2), { typ: 'pause', id: u.id, dur: w.ende || 10, ende: true }];
}
// Die Zustände einer Übung: Name, Nummer des Schritts, Stand darin (Sekunden oder Wiederholungen)
function pruefZustaende(u) {
  const st = pruefSchritte(u)[1], menge = st.art === 'zaehlen' ? st.wert : st.dur;
  return [['Erklärung'], ['Gleich', 0, 0], [u.seiten ? 'Erste Seite' : st.art === 'atem' ? 'Einatmen' : 'Übung', 1, 1],
    ...(u.seiten ? [['Zweite Seite', 1, Math.ceil(menge / 2)]] : []),
    ...(st.art === 'atem' ? [['Ausatmen', 1, 5]] : []),
    ['Pause', 2, 0], ['Erholung', 4, 0]];
}

function pruefStarten() {
  ablaufStoppen();
  pruefFigur = pruefFigur || E().figur;
  pruefZeigen();
}

function pruefZeigen() {
  const u = UEBUNGEN[pruefStelle.ue], zustaende = pruefZustaende(u), [name, i, stand_] = zustaende[pruefStelle.z];
  const el = ablaufEl(), echt = E().figur;
  lauf = { pruefen: true, schritte: pruefSchritte(u), titel: '', i: i || 0, s: 0, zahl: 0, halt: false, fertig: false, gezaehlt: 0, ergebnis: {}, einh: {}, einzeln: {}, stimmung: '', urteil: '' };
  el.hidden = false;
  E().figur = pruefFigur; // nur zum Zeichnen, die Einstellung bleibt
  if (name === 'Erklärung') {
    delete el.dataset.phase;
    delete el.dataset.atem;
    el.innerHTML = '<div class="ablauf-kopf"><span></span><button type="button" class="rund zu" data-a="abbrechen">' + sym('zu') + '</button></div>'
      + '<div class="ablauf-mitte pruef-text"><h2>' + sauber(u.name) + '</h2>' + figurBild(u, 'muster figur ablauf-bild')
      + '<p>' + sauber(u.kurz) + '</p><p><b>Darauf achten</b></p><ul>' + u.achten.map(x => '<li>' + sauber(x) + '</li>').join('') + '</ul>'
      + '<p><small>' + sauber(u.artText) + (u.stufen ? '<br>' + ['Leicht', 'Normal', 'Schwer'].map((w, n) => w + ': ' + sauber(u.stufen[n])).join(' · ') : '') + '</small></p></div>'
      + '<div class="unten"></div>';
  } else {
    const st = lauf.schritte[lauf.i];
    if (st.art === 'zaehlen') lauf.zahl = stand_;
    else lauf.s = stand_;
    ablaufZeichnen();
    stand();
  }
  E().figur = echt;
  // bei den Pausen dazu, welche Haltung dem Pausenbild zugeordnet ist
  const haltung = name === 'Pause' || name === 'Erholung' ? ' (' + HALTUNGSNAMEN[haltungVon(u.id)] + ')' : '';
  el.querySelector('.ablauf-kopf span').textContent = 'Debug · Übung ' + (pruefStelle.ue + 1) + ' von ' + UEBUNGEN.length + ' · ' + name + haltung;
  el.querySelector('.zu').setAttribute('aria-label', 'Debug beenden');
  const knopf = (was, text) => '<button type="button" class="neben" data-p="' + was + '">' + text + '</button>';
  const pfeil = (was, zeichen, name) => '<button type="button" class="pruefpfeil ' + was + '" data-p="' + was + '" aria-label="' + name + '" title="' + name + '">' + zeichen + '</button>';
  el.insertAdjacentHTML('beforeend', pfeil('zurueck', '‹', 'Einen Zustand zurück') + pfeil('weiter', '›', 'Einen Zustand weiter'));
  el.querySelector('.unten').innerHTML = '<div class="pruefreihe">' + knopf('davor', '« Übung') + knopf('figur', sauber(FIGUREN[pruefFigur])) + knopf('danach', 'Übung »') + '</div>';
}

function pruefTun(was) {
  const anzahl = UEBUNGEN.length, p = pruefStelle;
  if (was === 'zu') { ablaufStoppen(); return zeichne(); }
  if (was === 'figur') { const alle = Object.keys(FIGUREN); pruefFigur = alle[(alle.indexOf(pruefFigur) + 1) % alle.length]; }
  if (was === 'danach' || was === 'davor') { p.ue = (p.ue + (was === 'danach' ? 1 : anzahl - 1)) % anzahl; p.z = 0; }
  if (was === 'weiter' && ++p.z >= pruefZustaende(UEBUNGEN[p.ue]).length) { p.ue = (p.ue + 1) % anzahl; p.z = 0; }
  if (was === 'zurueck' && --p.z < 0) { p.ue = (p.ue + anzahl - 1) % anzahl; p.z = pruefZustaende(UEBUNGEN[p.ue]).length - 1; }
  pruefZeigen();
}

// Jeder Klick auf den Bildschirm geht einen Zustand weiter; die übliche Bedienung des Ablaufs ist dabei aus.
document.addEventListener('click', e => {
  if (!lauf || !lauf.pruefen || !ablaufEl().contains(e.target)) return;
  e.preventDefault();
  e.stopPropagation();
  const b = e.target.closest('[data-p]');
  pruefTun(b ? b.dataset.p : e.target.closest('.zu') ? 'zu' : 'weiter');
}, true);
document.addEventListener('keydown', e => {
  if (!lauf || !lauf.pruefen) return;
  const was = { ArrowRight: 'weiter', ' ': 'weiter', Enter: 'weiter', ArrowLeft: 'zurueck', Escape: 'zu' }[e.key];
  if (!was) return;
  e.preventDefault();
  pruefTun(was);
});
document.addEventListener('keyup', e => { if (lauf && lauf.pruefen && (e.key === ' ' || e.key === 'Enter')) e.preventDefault(); });
