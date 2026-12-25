// Ablauf im Vollbild: führt die Schritte aus (Vorlauf, Übung, Pause) mit Zeituhr oder Zähler, dann Abschluss.
let lauf = null;
let tonKontext = null;
let wachSperre = null;

function ablaufEl() { return document.getElementById('ablauf'); }

function piep() {
  if (!E().ton) return;
  try {
    tonKontext = tonKontext || new (window.AudioContext || window.webkitAudioContext)();
    const o = tonKontext.createOscillator(), g = tonKontext.createGain();
    o.frequency.value = 660; g.gain.value = 0.12;
    o.connect(g); g.connect(tonKontext.destination);
    o.start(); o.stop(tonKontext.currentTime + 0.18);
  } catch (e) { /* ohne Ton weiter */ }
}
// Bildschirm anlassen, solange der Ablauf läuft (wenn der Browser das kann)
async function wachHalten() {
  if (!E().wach || !('wakeLock' in navigator)) return;
  try { wachSperre = await navigator.wakeLock.request('screen'); } catch (e) { /* nicht erlaubt: egal */ }
}
function wachLoesen() {
  if (wachSperre) wachSperre.release().catch(() => {});
  wachSperre = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && lauf && !lauf.fertig) wachHalten();
});

// Startet einen Ablauf aus Schritten. titel landet im Verlauf.
function ablaufStarten(schritte, titel) {
  ablaufStoppen();
  if (!schritte.length) return;
  lauf = { schritte, titel, i: 0, s: 0, zahl: 0, halt: false, fertig: false, gezaehlt: 0, ergebnis: {}, stimmung: '', urteil: '' };
  lauf.uhr = setInterval(tick, 1000);
  ablaufEl().hidden = false;
  wachHalten();
  schrittBeginnt();
}
function ablaufStoppen() {
  if (lauf) clearInterval(lauf.uhr);
  lauf = null;
  const el = ablaufEl();
  if (el) { el.hidden = true; el.innerHTML = ''; }
  wachLoesen();
}

function schrittBeginnt() {
  lauf.s = 0; lauf.zahl = 0;
  if (lauf.i >= lauf.schritte.length) return fertigZeigen();
  piep();
  ablaufZeichnen();
}
// Ein Schritt ist vorbei. erledigt = false heißt überspringen (zählt nicht).
function naechste(erledigt) {
  const st = lauf.schritte[lauf.i];
  if (erledigt && st.typ === 'uebung') {
    const wert = st.art === 'zaehlen' ? lauf.zahl : st.wert;
    if (wert > 0) lauf.ergebnis[st.id] = Math.max(lauf.ergebnis[st.id] || 0, wert);
  }
  if (erledigt) lauf.gezaehlt += st.dur;
  lauf.i++;
  schrittBeginnt();
}
function zaehle(d) {
  const st = lauf.schritte[lauf.i];
  if (!st || lauf.halt || st.art !== 'zaehlen') return;
  lauf.zahl = Math.max(0, lauf.zahl + d);
  if (lauf.zahl >= st.wert) return naechste(true);
  stand();
}
function tick() {
  if (!lauf || lauf.halt || lauf.fertig) return;
  const st = lauf.schritte[lauf.i];
  if (!st) return;
  if (st.typ === 'uebung' && st.art === 'zaehlen') {
    // Takt: alle 3 Sekunden eine Wiederholung zählen
    if (E().zaehlweise === 'takt') { lauf.s++; if (lauf.s % 3 === 0) { piep(); zaehle(1); } }
    return;
  }
  lauf.s++;
  if (st.typ === 'uebung' && st.art === 'intervall' && (lauf.s % 30 === 0 || lauf.s % 30 === 20)) piep();
  if (st.typ === 'uebung' && st.seiten && lauf.s === Math.floor(st.wert / 2)) piep();
  if (lauf.s >= st.dur) return naechste(true);
  stand();
}

// Was gerade angezeigt wird: Zahl, Fortschritt des Rings und Hinweis
function anzeige() {
  const st = lauf.schritte[lauf.i];
  if (st.typ === 'bereit') return { zahl: st.dur - lauf.s, teil: lauf.s / st.dur, hinweis: 'Mach dich bereit' };
  if (st.typ === 'pause') return { zahl: st.dur - lauf.s, teil: lauf.s / st.dur, hinweis: 'Kurz ausruhen' };
  if (st.art === 'zaehlen') {
    let hinweis = E().zaehlweise === 'takt' ? 'Im Takt zählen' : 'In den Kreis tippen';
    if (st.seiten && lauf.zahl >= st.wert / 2) hinweis = 'Seite wechseln';
    return { zahl: lauf.zahl, teil: lauf.zahl / st.wert, hinweis: 'von ' + st.wert + ' · ' + hinweis };
  }
  if (st.art === 'intervall') {
    const x = lauf.s % 30, an = x < 20;
    return { zahl: an ? 20 - x : 30 - x, teil: an ? x / 20 : (x - 20) / 10, hinweis: an ? 'Bewegen' : 'Erholen' };
  }
  if (st.art === 'atem') {
    const x = lauf.s % 10, ein = x < 4;
    return { zahl: ein ? 4 - x : 10 - x, teil: ein ? x / 4 : (x - 4) / 6, hinweis: ein ? 'Einatmen' : 'Ausatmen' };
  }
  let hinweis = st.art === 'halten' ? 'Ruhig halten' : '';
  if (st.seiten) hinweis = lauf.s < st.dur / 2 ? 'Erste Seite' : 'Seite wechseln';
  return { zahl: st.dur - lauf.s, teil: lauf.s / st.dur, hinweis };
}
// Nur Zahl, Ring und Hinweis aktualisieren, damit die Knöpfe beim Tippen stehen bleiben
function stand() {
  const st = lauf.schritte[lauf.i], a = anzeige();
  const rest = document.getElementById('rest');
  if (!rest) return;
  rest.textContent = a.zahl;
  document.getElementById('ring').style.setProperty('--teil', Math.min(1, Math.max(0, a.teil)));
  document.getElementById('hinweis').textContent = a.hinweis;
  const halt = document.getElementById('halt');
  if (halt) halt.textContent = lauf.halt ? 'Weiter' : 'Anhalten';
  const zaehlPlatz = document.getElementById('ring');
  if (zaehlPlatz && st.typ === 'uebung' && st.art === 'zaehlen') zaehlPlatz.setAttribute('aria-label', 'Wiederholung zählen');
}

function ablaufZeichnen() {
  const st = lauf.schritte[lauf.i], el = ablaufEl();
  const K = lauf.schritte.filter(s => s.typ === 'bereit').length;
  const k = lauf.schritte.slice(0, lauf.i + 1).filter(s => s.typ === 'bereit').length;
  const ue = st.typ === 'pause' || !ueber(st.id) ? null : ueber(st.id);
  const zeigeBild = ue && !ue.eigen && (st.typ === 'uebung' || st.typ === 'bereit');
  const bereit = st.typ === 'bereit';
  const name = ue ? ue.name : '';
  const zaehlen = st.typ === 'uebung' && st.art === 'zaehlen';
  const a = anzeige();
  const kreis = zaehlen
    ? '<button type="button" class="ring" id="ring" data-a="tipp" aria-label="Wiederholung zählen" style="--teil:' + Math.min(1, a.teil) + '"><span id="rest">' + a.zahl + '</span></button>'
    : '<div class="ring" id="ring" style="--teil:' + Math.min(1, a.teil) + '"><span id="rest">' + a.zahl + '</span></div>';
  const kopfText = k ? 'Übung ' + k + ' von ' + K + (st.typ === 'uebung' && st.n > 1 ? ' · Durchgang ' + st.nr + ' von ' + st.n : '') : '';
  let titel = name;
  if (bereit) titel = 'Gleich: ' + name;
  if (st.typ === 'pause') titel = 'Pause';
  el.innerHTML = '<div class="ablauf-kopf"><span>' + kopfText + '</span>'
    + '<button type="button" class="rund zu" data-a="abbrechen" aria-label="Einheit abbrechen">' + sym('zu') + '</button></div>'
    + '<div class="ablauf-mitte">'
    + (zeigeBild ? figurBild(ue, 'muster figur ablauf-bild') : '')
    + kreis
    + '<h2>' + titel + '</h2>'
    + '<p id="hinweis" aria-live="polite">' + a.hinweis + '</p>'
    + (st.statt && bereit ? '<p><small>Statt ' + sauber(ueber(st.statt) ? ueber(st.statt).name : '') + ', passt zu deinem Befinden.</small></p>' : '')
    + '</div>'
    + '<div class="unten">'
    + (zaehlen ? '<div class="reihe"><button type="button" class="neben" data-a="minus">−1</button><button type="button" class="neben" data-a="fertig">Fertig</button></div>' : '')
    + '<div class="reihe"><button type="button" class="neben" id="halt" data-a="halt">' + (lauf.halt ? 'Weiter' : 'Anhalten') + '</button>'
    + '<button type="button" class="neben" data-a="ueberspringen">Überspringen</button></div>'
    + '</div>';
}

function fertigZeigen() {
  lauf.fertig = true;
  clearInterval(lauf.uhr);
  wachLoesen();
  const min = Math.max(1, Math.round(lauf.gezaehlt / 60));
  const wahl = (feld, werte) => '<div class="wahl ablauf-wahl" role="group">' + werte.map(([w, l]) =>
    '<button type="button" data-a="' + feld + '" data-wert="' + w + '"' + (lauf[feld] === w ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>').join('') + '</div>';
  ablaufEl().innerHTML = '<div class="ablauf-kopf"><span></span><span></span></div>'
    + '<div class="ablauf-mitte"><div class="ring" style="--teil:1"><span>✓</span></div>'
    + '<h2>' + (nameVon() ? 'Geschafft, ' + sauber(nameVon()) + '!' : 'Geschafft!') + '</h2><p>Etwa ' + min + ' Minuten. Wie fühlst du dich?</p>'
    + wahl('stimmung', [['frisch', 'Frisch'], ['gut', 'Gut'], ['muede', 'Müde']])
    + '<p>Wie war die Einheit?</p>'
    + wahl('urteil', [['leicht', 'Zu leicht'], ['passt', 'Passt'], ['schwer', 'Zu schwer']])
    + '<p><small>Bei „Zu leicht“ wird es beim nächsten Mal etwas mehr, bei „Zu schwer“ etwas weniger.</small></p></div>'
    + '<div class="unten"><button type="button" class="gross" data-a="speichern">Speichern</button></div>';
}

function ablaufSpeichern() {
  if (!lauf) return;
  if (lauf.gezaehlt > 0) {
    S().verlauf.push({
      id: neueKennung(), datum: heuteISO(), einheit: lauf.titel, sekunden: Math.round(lauf.gezaehlt),
      stimmung: lauf.stimmung, urteil: lauf.urteil,
      uebungen: Object.keys(lauf.ergebnis).map(id => ({ id, wert: lauf.ergebnis[id] }))
    });
  }
  if (lauf.urteil) stufenAnpassen(Object.keys(lauf.ergebnis), lauf.urteil);
  store.sichern();
  ablaufStoppen();
  zeichne();
}
