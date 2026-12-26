// Auswertung des Verlaufs: Minuten, Tage, Wochen und Übungswerte. Keine Mahnungen, keine Abwertung bei Pausen.

// Die sieben Tage (Montag bis Sonntag) der Woche, die um so viele Wochen zurückliegt (0 = diese Woche)
function wocheTage(zurueck) {
  const heute = new Date(), tagImWoche = (heute.getDay() + 6) % 7;
  const montag = heuteISO(new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - tagImWoche - 7 * zurueck));
  return [0, 1, 2, 3, 4, 5, 6].map(i => tagVersetzt(montag, i));
}
// Minuten je Tag, aus allen gespeicherten Einheiten
function minutenJeTag() {
  const m = {};
  S().verlauf.forEach(e => { m[e.datum] = (m[e.datum] || 0) + (e.sekunden || 0) / 60; });
  return m;
}
// Wie viele verschiedene Tage in dieser Woche eine Einheit haben
function tageMitEinheit(zurueck, minuten = minutenJeTag()) {
  return wocheTage(zurueck).filter(d => minuten[d] > 0);
}
function minutenDerWoche(zurueck, minuten = minutenJeTag()) {
  return Math.round(wocheTage(zurueck).reduce((s, d) => s + (minuten[d] || 0), 0));
}
// Wochen in Folge, in denen das Wochenziel erreicht wurde. Die laufende Woche bricht die Reihe nicht, solange sie noch läuft.
function wochenInFolge(minuten = minutenJeTag()) {
  const ziel = E().ziel;
  let n = tageMitEinheit(0, minuten).length >= ziel ? 1 : 0;
  for (let k = 1; k < 520; k++) {
    if (tageMitEinheit(k, minuten).length >= ziel) n++;
    else break;
  }
  return n;
}
// Übungen mit ihren gespeicherten Werten, die neueste zuerst. Sekunden und Wiederholungen getrennt
// (einh: 's' oder 'z'; alte Einträge richten sich nach der heutigen Art der Übung)
function uebungsVerlauf() {
  const werte = {};
  S().verlauf.forEach(e => (e.uebungen || []).forEach(u => {
    const u0 = ueber(u.id);
    if (!u0) return;
    const einh = u.einh || (u0.art === 'zaehlen' ? 'z' : 's');
    const k = u.id + '|' + einh;
    (werte[k] = werte[k] || []).push({ datum: e.datum, wert: u.wert });
  }));
  return Object.keys(werte)
    .map(k => { const [id, einh] = k.split('|'); return { id, einh, werte: werte[k].slice(-6), letzte: werte[k][werte[k].length - 1].datum }; })
    .sort((a, b) => (a.letzte < b.letzte ? 1 : -1));
}
// Stimmung in den letzten 30 Tagen
function stimmungZaehlen() {
  const grenze = tagVersetzt(heuteISO(), -30), z = { frisch: 0, gut: 0, muede: 0 };
  S().verlauf.forEach(e => { if (e.datum >= grenze && z[e.stimmung] !== undefined) z[e.stimmung]++; });
  return z;
}
