// Ablauf im Vollbild: führt die Schritte aus (Vorlauf, Übung, Pause) mit Zeituhr oder Zähler, dann Abschluss.
let lauf = null;
let tonKontext = null;
let wachSperre = null;

function ablaufEl() { return document.getElementById('ablauf'); }

// Töne: jedes Signal klingt anders. [Frequenz in Hz, Beginn in s, Dauer in s], Wellenform
const KLAENGE = {
  los: { e: 'tonLos', w: 'sine', t: [[660, 0, .1], [990, .11, .18]] },
  pause: { e: 'tonPause', w: 'sine', t: [[660, 0, .12], [440, .13, .22]] },
  ende: { e: 'tonEnde', w: 'sine', t: [[523, 0, .12], [659, .12, .12], [784, .24, .3]] },
  zaehl: { e: 'tonZaehl', w: 'triangle', t: [[330, 0, .14]] }
};
let tonFrei = 0; // ab wann der nächste Ton beginnen darf, damit sich Signale nicht überlagern
// Muss einmal aus einem Antippen heraus aufgerufen werden, sonst bleibt der Browser stumm.
function tonAn() {
  try {
    tonKontext = tonKontext || new (window.AudioContext || window.webkitAudioContext)();
    if (tonKontext.state === 'suspended') tonKontext.resume();
  } catch (e) { tonKontext = null; /* ohne Ton weiter */ }
}
// Lautstärke der Töne (Menü, 0 bis 100 %): 60 % klingt wie bisher, darüber ist noch Luft
function klangSpitze() { return Math.max(.0001, .16 * (E().lautstaerke ?? 60) / 60); }
function klang(name) {
  const k = KLAENGE[name];
  if (!E().ton || !E()[k.e] || (E().lautstaerke ?? 60) === 0) return;
  tonAn();
  if (!tonKontext) return;
  try {
    const ab = Math.max(tonKontext.currentTime, tonFrei);
    k.t.forEach(([hz, start, dauer]) => {
      const o = tonKontext.createOscillator(), g = tonKontext.createGain(), t = ab + start;
      o.type = k.w;
      o.frequency.value = hz;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(klangSpitze(), t + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t + dauer);
      o.connect(g); g.connect(tonKontext.destination);
      o.start(t); o.stop(t + dauer + .02);
      tonFrei = Math.max(tonFrei, t + dauer + .05);
    });
  } catch (e) { /* ohne Ton weiter */ }
}

// Ansagen (Menü, standardmäßig aus): Die Stimme des Geräts nennt Übung, Pause und Seitenwechsel.
// Sie beginnt erst nach den Signaltönen und verstummt bei Pause, Überspringen und Abbruch.
let ansageUhr = null;
function stille() {
  clearTimeout(ansageUhr);
  if (huelleDa()) { if (E().ansage) huelleStill('sprichStopp'); }
  else if (window.speechSynthesis) window.speechSynthesis.cancel();
}
function ansage(text) {
  const laut = E().lautstaerke ?? 60;
  if (!E().ansage || !E().ton || !laut || !(huelleDa() || window.speechSynthesis)) return;
  stille();
  const warten = tonKontext ? Math.max(0, tonFrei - tonKontext.currentTime) : 0;
  ansageUhr = setTimeout(() => {
    if (huelleDa()) return void huelleStill('sprich', { text });
    const s = new SpeechSynthesisUtterance(text);
    s.lang = 'de-DE';
    s.volume = Math.min(1, laut / 60);
    window.speechSynthesis.speak(s);
  }, warten * 1000 + 80);
}

// Tasten am PC: Leertaste = Pause und Weiter, Eingabetaste = eine Wiederholung zählen.
// Wer einen Knopf mit der Tabulatortaste angewählt hat, bedient ihn wie gewohnt.
let perTab = false;
document.addEventListener('pointerdown', () => { perTab = false; }, true);
function tasteFuerAblauf(e) {
  if (!lauf || lauf.pruefen || lauf.fertig || e.ctrlKey || e.altKey || e.metaKey || (e.key !== ' ' && e.key !== 'Enter')) return false;
  if (document.querySelector('dialog[open]')) return false;
  // nur Knöpfe im Ablauf selbst: ein angewählter Knopf der Seite dahinter (z. B. „Start“) darf nicht erneut auslösen
  return !(perTab && ablaufEl().contains(e.target) && e.target.closest('button'));
}
document.addEventListener('keydown', e => {
  if (e.key === 'Tab') perTab = true;
  if (!tasteFuerAblauf(e)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (e.key === ' ') { lauf.halt = !lauf.halt; stand(); }
  else zaehle(1);
});
// manche Browser lösen den Knopf erst beim Loslassen der Leertaste aus
document.addEventListener('keyup', e => { if (tasteFuerAblauf(e)) e.preventDefault(); });

// Dezentes Feuerwerk über dem Abschlussbild, etwa drei Sekunden
function feuerwerk() {
  if (!E().feuerwerk || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'feuerwerk';
  c.setAttribute('aria-hidden', 'true');
  const b = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1;
  c.width = b * d; c.height = h * d;
  document.body.appendChild(c);
  const x = c.getContext('2d');
  x.scale(d, d);
  const farben = ['#e8743b', '#f2b134', '#5aa9a0', '#c85c8e'];
  const funken = [];
  [[.28, .24, 0], [.72, .18, 450], [.5, .34, 950], [.2, .42, 1400], [.8, .38, 1700]].forEach(([px, py, warten], n) => {
    for (let i = 0; i < 28; i++) {
      const w = i / 28 * Math.PI * 2, v = 40 + Math.random() * 60;
      funken.push({ x: px * b, y: py * h, vx: Math.cos(w) * v, vy: Math.sin(w) * v, warten, farbe: farben[n % farben.length] });
    }
  });
  const beginn = performance.now();
  (function bild(jetzt) {
    const ms = jetzt - beginn;
    x.clearRect(0, 0, b, h);
    funken.forEach(f => {
      const t = (ms - f.warten) / 1000;
      if (t < 0 || t > 1.3) return;
      x.globalAlpha = .9 * (1 - t / 1.3);
      x.fillStyle = f.farbe;
      x.beginPath();
      x.arc(f.x + f.vx * t, f.y + f.vy * t + 35 * t * t, 2.8, 0, Math.PI * 2);
      x.fill();
    });
    if (ms < 3100 && lauf && lauf.fertig) requestAnimationFrame(bild);
    else c.remove();
  })(beginn);
}

// Bildschirm anlassen, solange der Ablauf läuft (wenn der Browser das kann)
async function wachHalten() {
  if (E().wach && huelleDa()) return void huelleStill('wach', { an: true });
  if (!E().wach || !('wakeLock' in navigator)) return;
  try { wachSperre = await navigator.wakeLock.request('screen'); } catch (e) { /* nicht erlaubt: egal */ }
}
function wachLoesen() {
  if (huelleDa()) huelleStill('wach', { an: false });
  if (wachSperre) wachSperre.release().catch(() => {});
  wachSperre = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && lauf && !lauf.fertig) wachHalten();
});

// Anhalten, solange ein Finger auf dem Display liegt (nicht auf den Knöpfen unten und dem Schließen-Kreuz).
// Kurzes Antippen zählt weiter als Antippen; nach längerem Halten löst das Loslassen nichts aus.
let halteUhr = null, halteSeit = 0, ohneKlick = 0;
function fingerWeg(e) {
  if (e && e.touches && e.touches.length) return;
  clearTimeout(halteUhr);
  if (!lauf || !lauf.finger) return;
  lauf.finger = false;
  if (Date.now() - halteSeit > 400) ohneKlick = Date.now() + 500;
  if (!lauf.fertig) stand();
}
document.addEventListener('touchstart', e => {
  if (!lauf || lauf.pruefen || lauf.fertig || !ablaufEl().contains(e.target) || e.target.closest('.unten, .zu, .taktregler, .zaehlwahl')) return;
  // am berührten Element selbst lauschen: so kommt das Loslassen auch an, wenn die Seite inzwischen neu gezeichnet wurde
  e.target.addEventListener('touchend', fingerWeg, { once: true });
  e.target.addEventListener('touchcancel', fingerWeg, { once: true });
  if (lauf.finger) return;
  lauf.finger = true;
  ohneKlick = 0;
  halteSeit = Date.now();
  halteUhr = setTimeout(() => {
    const h = document.getElementById('hinweis');
    if (lauf && lauf.finger && !lauf.fertig && h) { h.textContent = 'Angehalten'; ablaufEl().dataset.phase = 'halt'; }
  }, 250);
}, { passive: true });
document.addEventListener('click', e => {
  if (Date.now() < ohneKlick && ablaufEl().contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
  ohneKlick = 0;
}, true);
// langes Drücken soll kein Menü öffnen
document.addEventListener('contextmenu', e => { if (lauf && ablaufEl().contains(e.target)) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') fingerWeg(); });

// Startet einen Ablauf aus Schritten. titel landet im Verlauf.
function ablaufStarten(schritte, titel) {
  ablaufStoppen();
  if (!schritte.length) return;
  offeneKlappen.delete('nach');
  lauf = { schritte, titel, i: 0, s: 0, zahl: 0, halt: false, fertig: false, gezaehlt: 0, halb: {}, ergebnis: {}, einh: {}, einzeln: {}, streich: {}, weg: {}, anfang: {}, stimmung: '', urteil: '' };
  lauf.uhr = setInterval(tick, 1000);
  tonAn();
  ablaufEl().hidden = false;
  wachHalten();
  if (schritte.some(s => s.typ === 'uebung' && s.art === 'zaehlen' && zaehlArt(s.id) === 'auto')) sensorErlauben();
  schrittBeginnt();
}
function ablaufStoppen() {
  if (lauf) { clearInterval(lauf.uhr); clearTimeout(lauf.schluss); }
  stille();
  lauf = null;
  taschePruefen();
  const el = ablaufEl();
  if (el) { el.hidden = true; el.innerHTML = ''; delete el.dataset.phase; delete el.dataset.atem; }
  wachLoesen();
}

function schrittBeginnt() {
  lauf.s = 0; lauf.zahl = 0;
  if (lauf.schritte[lauf.i] && lauf.schritte[lauf.i].typ === 'bereit') lauf.autoLos = null; // neue Übung: wieder antippen
  if (lauf.i >= lauf.schritte.length) { fertigZeigen(); if (lauf.gezaehlt > 0) { feuerwerk(); ansage('Geschafft'); } return; }
  ablaufZeichnen();
  ansageZumSchritt();
}
function ansageZumSchritt() {
  const st = lauf.schritte[lauf.i];
  stille();
  if (st.typ === 'pause' && st.umsetzen) return ansage('Seite wechseln');
  if (st.typ === 'pause') return ansage(st.ende ? 'Erholung' : 'Pause');
  if (st.typ === 'bereit' && ueber(st.id)) ansage('Gleich: ' + ueber(st.id).name);
}
// Ein Schritt ist vorbei. erledigt = false heißt überspringen (zählt nicht).
function naechste(erledigt) {
  const st = lauf.schritte[lauf.i];
  // erste Seite merken (übersprungen = nichts), damit die zweite Seite desselben Satzes sie dazuzählt
  const erste = st.teil === 2 ? lauf.halb[st.id] || 0 : 0;
  if (st.teil === 1) lauf.halb[st.id] = erledigt ? (st.art === 'zaehlen' ? lauf.zahl : st.wert) : 0;
  if (erledigt && st.typ === 'uebung') {
    const wert = erste + (st.art === 'zaehlen' ? lauf.zahl : st.wert);
    if (wert > 0) { lauf.ergebnis[st.id] = Math.max(lauf.ergebnis[st.id] || 0, wert); lauf.einh[st.id] = st.art === 'zaehlen' ? 'z' : 's'; }
  }
  // Das Umsetzen zählt nicht zur Übungszeit
  if (erledigt && !st.umsetzen) lauf.gezaehlt += st.dur;
  lauf.i++;
  clearTimeout(lauf.schluss);
  lauf.schluss = 0;
  // die Uhr neu starten, damit jeder Schritt mit einer vollen Sekunde beginnt
  clearInterval(lauf.uhr);
  lauf.uhr = setInterval(tick, 1000);
  // Signal zum Übergang: Übung fertig, Satz vorbei (Pause) oder Los
  const nach = lauf.schritte[lauf.i];
  if (erledigt && st.typ === 'uebung' && (!nach || nach.typ === 'bereit' || nach.ende)) klang('ende');
  else if (nach && nach.typ === 'pause') klang('pause');
  if (nach && nach.typ === 'uebung' && !(nach.art === 'zaehlen' && zaehlArt(nach.id) === 'auto')) klang('los');
  schrittBeginnt();
}
function zaehle(d) {
  const st = lauf.schritte[lauf.i];
  if (!st || lauf.halt || lauf.schluss || st.art !== 'zaehlen') return;
  lauf.zahl = Math.max(0, lauf.zahl + d);
  stand();
  if (d > 0 && st.seiten && lauf.zahl === Math.ceil(st.wert / 2)) ansage('Seite wechseln');
  // voller Ring und letzte Zahl bleiben kurz stehen
  if (lauf.zahl >= st.wert) lauf.schluss = setTimeout(() => naechste(true), 700);
}
function tick() {
  if (!lauf || lauf.halt || lauf.finger || lauf.fertig || lauf.schluss) return;
  const st = lauf.schritte[lauf.i];
  if (!st) return;
  if (st.typ === 'uebung' && st.art === 'zaehlen') return; // zählt: Tippen, Taktgeber oder Sensor (js/zaehlen.js)
  if (st.typ === 'bereit' && autoWartet()) return; // wartet auf „Auto starten“
  lauf.s++;
  if (st.typ === 'uebung' && st.seiten && lauf.s === Math.floor(st.dur / 2)) { klang('los'); ansage('Seite wechseln'); }
  if (lauf.s >= st.dur) return naechste(true);
  stand();
}

// Tätigkeit im Kreis bei Übungen auf Zeit
const TAETIGKEIT = { nacken: 'Lockern', armkreisen: 'Kreisen', 'plank-saege': 'Vor und zurück' };

// Was gerade angezeigt wird: Zahl, Fortschritt des Rings und Hinweis
function anzeige() {
  const st = lauf.schritte[lauf.i];
  if (st.typ === 'bereit') return { zahl: st.dur - lauf.s, teil: (lauf.s + 1) / st.dur, hinweis: autoWartet() ? 'Wartet' : 'Mach dich bereit' };
  if (st.typ === 'pause') return { zahl: st.dur - lauf.s, teil: (lauf.s + 1) / st.dur, hinweis: st.umsetzen ? 'Seite wechseln' : st.ende ? 'Erholen' : 'Kurz ausruhen' };
  if (st.art === 'zaehlen') {
    // am PC (Maus statt Finger) zählt auch die Eingabetaste
    const maus = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const art = zaehlArt(st.id);
    let hinweis = art === 'takt' ? 'Im Takt zählen' : art === 'auto' ? 'Auto starten' : maus ? 'Klick oder Eingabetaste' : 'In den Kreis tippen';
    if (st.seiten && lauf.zahl >= st.wert / 2) hinweis = 'Seite wechseln';
    if (st.teil) hinweis = st.teil === 1 ? 'Erste Seite' : 'Zweite Seite';
    return { zahl: lauf.zahl, teil: lauf.zahl / st.wert, hinweis };
  }
  if (st.art === 'atem') {
    const x = lauf.s % 10, ein = x < 4;
    return { zahl: ein ? 4 - x : 10 - x, teil: ein ? (x + 1) / 4 : (x - 3) / 6, hinweis: ein ? 'Einatmen' : 'Ausatmen' };
  }
  let hinweis = st.art === 'halten' ? 'Ruhig halten' : TAETIGKEIT[st.id] || 'Bewegen';
  if (st.seiten) hinweis = lauf.s < Math.floor(st.dur / 2) ? 'Erste Seite' : 'Seite wechseln';
  if (st.teil) hinweis = st.teil === 1 ? 'Erste Seite' : 'Zweite Seite';
  return { zahl: st.dur - lauf.s, teil: (lauf.s + 1) / st.dur, hinweis };
}
// Phase für die Farbe: vorbereiten weißlich, Pause und Erholen gelblich, aktiv grün
function phaseJetzt() {
  const st = lauf.schritte[lauf.i];
  if (lauf.halt || lauf.finger) return 'halt';
  if (st.typ === 'bereit') return 'bereit';
  return st.typ === 'pause' ? (st.ende ? 'erholung' : 'ruhe') : 'aktiv';
}
// Ein Schritt als Stücke [Sekunden, Phase]: Seitenwechsel in zwei Hälften
function stueckeVon(st) {
  if (st.typ !== 'uebung') return [[st.dur, st.typ === 'pause' ? (st.ende ? 'erholung' : 'ruhe') : 'bereit']];
  return st.seiten ? [[st.dur / 2, 'aktiv'], [st.dur / 2, 'aktiv']] : [[st.dur, 'aktiv']];
}
// Derselbe Balken als Überblick (alle Farben voll), für die Seite einer Übung
const vorschauBalken = schritte => '<div class="balken" aria-hidden="true">'
  + schritte.flatMap(stueckeVon).map(([dauer, phase]) => '<i class="' + phase + '" style="flex-grow:' + dauer + '"><u style="width:100%"></u></i>').join('') + '</div>';
// Balken unter dem Kreis: alle Teile der laufenden Übung (Bereitmachen, Sätze, Pausen, bei Bedarf Seiten und Intervalle).
// Die Breite entspricht der Dauer, gefüllt ist, was schon geschafft ist.
function balkenTeile() {
  const s = lauf.schritte;
  let a = lauf.i;
  while (a > 0 && s[a].typ !== 'bereit') a--;
  const teile = [];
  for (let j = a; j < s.length && (j === a || s[j].typ !== 'bereit'); j++) {
    const st = s[j];
    const stuecke = stueckeVon(st);
    // geschafft in Sekunden dieses Schritts
    let weg = j < lauf.i ? st.dur : 0;
    if (j === lauf.i) weg = st.typ === 'uebung' && st.art === 'zaehlen' ? st.dur * lauf.zahl / st.wert : lauf.s + 1;
    stuecke.forEach(([dauer, phase]) => {
      teile.push({ dauer, phase, voll: Math.min(1, Math.max(0, weg / dauer)) });
      weg -= dauer;
    });
  }
  return teile.map(t => '<i class="' + t.phase + '" style="flex-grow:' + t.dauer + '"><u style="width:' + Math.round(t.voll * 100) + '%"></u></i>').join('');
}
// Wo man gerade steht: Satz und je nach Übung Wiederholungen, Sekunden, Intervall oder Atemzug
function satzText() {
  let st = lauf.schritte[lauf.i];
  const laeuft = st.typ === 'uebung';
  if (st.ende) return 'Übung geschafft';
  if (!laeuft) st = lauf.schritte.slice(lauf.i).find(s => s.typ === 'uebung');
  if (!st) return '';
  const von = (x, y) => (laeuft ? x + ' von ' + y : y);
  let menge;
  if (st.art === 'zaehlen') menge = von(lauf.zahl, st.wert) + ' Wiederholungen';
  else if (st.art === 'atem') { const y = Math.ceil(st.dur / 10); menge = laeuft ? 'Atemzug ' + von(Math.min(y, Math.floor(lauf.s / 10) + 1), y) : y + ' Atemzüge'; }
  else menge = von(lauf.s, st.wert) + ' Sekunden';
  return (st.n > 1 ? 'Satz ' + st.nr + ' von ' + st.n + ' · ' : '') + menge;
}
const ablaufSymbol = pfad => '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="' + pfad + '"/></svg>';
const SYM_PAUSE = ablaufSymbol('M7 5h3.5v14H7zM13.5 5H17v14h-3.5z');
const SYM_WEITER = ablaufSymbol('M8 5l11 7-11 7z');
const SYM_UEBERSPRINGEN = ablaufSymbol('M5 5l10 7-10 7zM16.5 5H19v14h-2.5z');
function haltKnopf() {
  const b = document.getElementById('halt');
  if (!b) return;
  const name = lauf.halt ? 'Weiter' : 'Pause';
  b.innerHTML = lauf.halt ? SYM_WEITER : SYM_PAUSE;
  b.setAttribute('aria-label', name);
  b.title = name;
}
// Bild oder Titel angetippt: anhalten und die Erklärung zeigen. Weiter geht es mit dem Weiter-Knopf.
function ablaufDetails(id) {
  if (!lauf || lauf.fertig) return;
  lauf.halt = true;
  stand();
  uebungFenster(id);
}
// Bei Übungen mit Seitenwechsel: ist die zweite Seite dran? Dann wird das Bild gespiegelt.
// Beim Umsetzen zeigt das Bild schon die zweite Seite.
const zweiteSeite = st => !!st.umsetzen || (st.typ === 'uebung' && (st.teil === 2 || (!!st.seiten && (st.art === 'zaehlen' ? lauf.zahl >= st.wert / 2 : lauf.s >= Math.floor(st.dur / 2)))));
// Atemübungen: Farbe und Kreis folgen dem Atem (4 Sekunden ein, 6 aus)
function atemStand() {
  const st = lauf && lauf.schritte[lauf.i], el = ablaufEl();
  if (st && st.typ === 'uebung' && st.art === 'atem') el.dataset.atem = lauf.s % 10 < 4 ? 'ein' : 'aus';
  else delete el.dataset.atem;
}
// Nur Zahl, Ring und Hinweis aktualisieren, damit die Knöpfe beim Tippen stehen bleiben
function stand() {
  const st = lauf.schritte[lauf.i], a = anzeige();
  const rest = document.getElementById('rest');
  if (!rest) return;
  rest.textContent = a.zahl;
  document.getElementById('ring').style.setProperty('--teil', Math.min(1, Math.max(0, a.teil)));
  document.getElementById('hinweis').textContent = lauf.halt ? 'Angehalten' : a.hinweis;
  haltKnopf();
  if (lauf.halt) stille();
  document.getElementById('satz').textContent = satzText();
  document.getElementById('balken').innerHTML = balkenTeile();
  const bild = ablaufEl().querySelector('.lauf-bild img');
  if (bild) bild.classList.toggle('gespiegelt', zweiteSeite(st));
  ablaufEl().dataset.phase = phaseJetzt();
  atemStand();
  taschePruefen();
  const zaehlPlatz = document.getElementById('ring');
  if (zaehlPlatz && st.typ === 'uebung' && st.art === 'zaehlen') zaehlPlatz.setAttribute('aria-label', 'Wiederholung zählen');
}

const testMarke = () => (window.testmodus && testmodus.an() ? '<b class="testmarke">Testmodus</b> ' : '');
function ablaufZeichnen() {
  const st = lauf.schritte[lauf.i], el = ablaufEl();
  const K = lauf.schritte.filter(s => s.typ === 'bereit').length;
  const k = lauf.schritte.slice(0, lauf.i + 1).filter(s => s.typ === 'bereit').length;
  const ue = (st.typ === 'pause' && !st.umsetzen) || !ueber(st.id) ? null : ueber(st.id);
  const zeigeBild = ue && !ue.eigen && (st.typ === 'uebung' || st.typ === 'bereit' || st.umsetzen);
  const bereit = st.typ === 'bereit';
  const name = ue ? ue.name : '';
  const zaehlen = st.typ === 'uebung' && st.art === 'zaehlen';
  const a = anzeige();
  const innen = '<span><b id="rest">' + a.zahl + '</b><small id="hinweis" aria-live="polite">' + a.hinweis + '</small></span>';
  const kreis = zaehlen
    ? '<button type="button" class="ring" id="ring" data-a="tipp" aria-label="Wiederholung zählen" style="--teil:' + Math.min(1, a.teil) + '">' + innen + '</button>'
    : '<div class="ring" id="ring" style="--teil:' + Math.min(1, a.teil) + '">' + innen + '</div>';
  const kopfText = k ? 'Übung ' + k + ' von ' + K : '';
  let titel = name;
  if (bereit) titel = 'Gleich: ' + name;
  // in der Satzpause bleibt der Name der Übung stehen, „Kurz ausruhen“ steht schon im Kreis
  const titelUe = st.typ === 'pause' ? (st.ende ? null : ueber(st.id) || null) : ue;
  if (st.typ === 'pause') titel = titelUe ? titelUe.name : st.ende ? 'Erholung' : 'Pause';
  const details = ue ? ' data-a="ablauf-info" data-arg="' + sauber(ue.id) + '" aria-haspopup="dialog"' : '';
  const titelDetails = titelUe ? ' data-a="ablauf-info" data-arg="' + sauber(titelUe.id) + '" aria-haspopup="dialog"' : '';
  el.innerHTML = '<div class="ablauf-kopf"><span>' + testMarke() + kopfText + '</span>'
    + '<button type="button" class="rund zu" data-a="abbrechen" aria-label="Einheit abbrechen">' + sym('zu') + '</button></div>'
    + '<div class="ablauf-mitte lauf-mitte"><div class="lauf-bild">'
    + (zeigeBild ? '<button type="button" class="ablauf-antippen"' + details + ' aria-label="Erklärung zur Übung">' + figurBild(ue, 'muster figur ablauf-bild') + '</button>' : '')
    + (st.typ === 'pause' && !st.umsetzen ? '<img class="muster figur ablauf-bild" id="pausenbild" src="img/uebungen/pause-' + (haltungVon(st.id) ? haltungVon(st.id) + '-' : '') + E().figur + '.jpg" alt="">' : '')
    + '</div><div class="lauf-info">'
    + '<div class="kreisreihe">' + kreis + taktReglerHtml() + '</div>'
    + zaehlWahlHtml()
    + '<div class="balken" id="balken" aria-hidden="true">' + balkenTeile() + '</div>'
    + '<h2>' + (titelUe ? '<button type="button" class="ablauf-antippen"' + titelDetails + '>' + sauber(titel) + '</button>' : titel) + '</h2>'
    + '<p id="satz">' + satzText() + '</p>'
    + (st.statt && bereit ? '<p><small>Statt ' + sauber(ueber(st.statt) ? ueber(st.statt).name : '') + ', passt zu deinem Befinden.</small></p>' : '')
    + '</div></div>'
    + '<div class="unten">'
    + autoKnopfHtml()
    + (zaehlen ? '<div class="reihe drei"><button type="button" class="neben" data-a="minus">−1</button><button type="button" class="neben" data-a="fertig">Fertig</button>'
      + '<button type="button" class="neben alle" data-a="alle">Alle ' + st.wert + ' ✓</button></div>' : '')
    + '<div class="reihe"><button type="button" class="neben symbol" id="halt" data-a="halt"></button>'
    + '<button type="button" class="neben symbol" data-a="ueberspringen" aria-label="Überspringen" title="Überspringen">' + SYM_UEBERSPRINGEN + '</button></div>'
    + '</div>';
  const pause = document.getElementById('pausenbild'), figur = E().figur;
  // Noch kein passendes Pausenbild: dann das Bild der laufenden Übung (dafür gilt der Ersatz aus app.js)
  if (pause) pause.addEventListener('error', () => {
    const u = ueber(st.id);
    if (!u || u.eigen) return pause.remove();
    pause.dataset.bild = u.id;
    pause.dataset.figur = figur;
    pause.src = 'img/uebungen/' + u.id + '-' + figur + '.jpg';
  }, { once: true });
  // Seite zwei gleich gespiegelt zeigen, nicht erst nach dem nächsten Takt
  const bildEl = el.querySelector('.lauf-bild img');
  if (bildEl) bildEl.classList.toggle('gespiegelt', zweiteSeite(st));
  haltKnopf();
  el.dataset.phase = phaseJetzt();
  // beim Atmen klein beginnen und dann mit dem ersten Einatmen wachsen
  if (st.typ === 'uebung' && st.art === 'atem') { el.dataset.atem = 'aus'; requestAnimationFrame(() => requestAnimationFrame(atemStand)); }
  else delete el.dataset.atem;
  taschePruefen();
}

function fertigZeigen() {
  const el = ablaufEl(), oben = el.scrollTop;
  lauf.fertig = true;
  taschePruefen();
  delete el.dataset.atem;
  delete el.dataset.phase;
  clearInterval(lauf.uhr);
  wachLoesen();
  const min = Math.max(1, Math.round(lauf.gezaehlt / 60));
  const wahl = (feld, werte) => '<div class="wahl ablauf-wahl" role="group">' + werte.map(([w, l]) =>
    '<button type="button" data-a="' + feld + '" data-wert="' + w + '"' + (lauf[feld] === w ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>').join('') + '</div>';
  // Alle Übungen dieser Einheit (auch übersprungene): einfacher / schwieriger, ignorieren, Favorit
  const ids = [...new Set(lauf.schritte.filter(s => s.typ === 'uebung').map(s => s.id))].filter(id => !lauf.weg[id]);
  // Aufwärmen und Ausklang bleiben immer gleich, darum gibt es dort kein − und +
  const rahmen = { marschieren: 'Aufwärmen', atmen: 'Ausklang' };
  const zeilen = ids.map(id => {
    const u = ueber(id), st = lauf.schritte.find(s => s.typ === 'uebung' && s.id === id);
    if (!u || !st) return '';
    const ign = ignoriert(id), fav = favorit(id), fest = !!rahmen[id];
    const menge = (st.n > 1 ? st.n + ' × ' : '') + (st.ganz || st.wert) + (st.art === 'zaehlen' ? ' Wdh.' : ' s');
    const knopf = (klasse, a, name, inhalt, extra) => '<button type="button" class="rund ' + klasse + '" data-a="' + a + '" data-arg="' + sauber(id) + '" aria-label="' + name + '" title="' + name + '"' + (extra || '') + '>' + inhalt + '</button>';
    return '<div class="nach-zeile' + (ign ? ' ign' : '') + '"><span class="m"><b>' + sauber(u.name) + '</b><small>'
      + (ign ? 'kommt künftig nicht mehr' : menge + (fest ? ' · ' + rahmen[id] : '') + (lauf.einzeln[id] ? ' · angepasst' : '')) + '</small></span>'
      + (fest || ign ? '' : knopf('', 'schwer', 'Einfacher', '−', ' data-d="-1"') + knopf('', 'schwer', 'Schwieriger', '+', ' data-d="1"'))
      + (ign ? '' : knopf(fav ? 'an' : '', 'fav', fav ? 'Favorit entfernen' : 'Als Favorit merken', '★'))
      + knopf('nach-ign', 'ignorieren', ign ? 'Rückgängig: wieder verwenden' : 'Künftig weglassen', ign ? '↻' : '×') + '</div>';
  }).join('');
  // muss auf ein Handy passen: kleiner Haken, die Übungsliste eingeklappt, „Speichern“ bleibt unten stehen
  el.innerHTML = '<div class="ablauf-mitte">' + testMarke() + '<div class="ende-haken" aria-hidden="true">✓</div>'
    + '<h2>' + (nameVon() ? 'Geschafft, ' + sauber(nameVon()) + '!' : 'Geschafft!') + '</h2><p>Etwa ' + min + ' Minuten. Wie fühlst du dich?</p>'
    + wahl('stimmung', [['frisch', 'Frisch'], ['gut', 'Gut'], ['muede', 'Müde']])
    + '<p>Wie war die Einheit?</p>'
    + wahl('urteil', [['leicht', 'Zu leicht'], ['passt', 'Passt'], ['schwer', 'Zu schwer']])
    + (lauf.urteil === 'leicht' || lauf.urteil === 'schwer' ? '<p><small>Beim nächsten Mal etwas ' + (lauf.urteil === 'leicht' ? 'mehr' : 'weniger') + '. Einzeln angepasste Übungen bleiben so.</small></p>' : '')
    + (zeilen ? '<div class="nach">' + klapp('nach', 'Übungen anpassen', 'Einfacher, schwieriger, Favorit, weglassen', zeilen) + '</div>' : '')
    + '</div>'
    + '<div class="unten fest"><button type="button" class="gross" data-a="speichern">Speichern</button></div>';
  el.scrollTop = oben;
}
// Werte einer Übung, so wie sie gespeichert sind
const stufeStand = id => JSON.stringify([(S().anpassung || {})[id], (S().stufen || {})[id]]);
// Nach der Einheit: Übung anpassen, ignorieren oder als Favorit; nur das Abschlussbild wird neu gezeichnet
function nachBewerten(d) {
  if (d.a === 'schwer') {
    if (!(d.arg in lauf.anfang)) lauf.anfang[d.arg] = stufeStand(d.arg); // für „Rückgängig“
    schwieriger(d.arg, Number(d.d));
    lauf.einzeln[d.arg] = true;
  }
  else if (d.a === 'ignorieren') {
    // gilt sofort; die Zeile bleibt 5 Sekunden durchgestrichen (mit ↻ zurücknehmbar) und verschwindet dann
    clearTimeout(lauf.streich[d.arg]);
    if (ignoriert(d.arg)) E().ignoriert = E().ignoriert.filter(x => x !== d.arg);
    else {
      E().ignoriert = [...(E().ignoriert || []), d.arg];
      const dieser = lauf;
      lauf.streich[d.arg] = setTimeout(() => { if (lauf !== dieser) return; lauf.weg[d.arg] = true; fertigZeigen(); }, 5000);
    }
  }
  else if (d.a === 'fav') E().favoriten = favorit(d.arg) ? E().favoriten.filter(x => x !== d.arg) : [...(E().favoriten || []), d.arg];
  store.sichern();
  fertigZeigen();
}

function ablaufSpeichern() {
  if (!lauf) return;
  if (lauf.gezaehlt > 0) {
    S().verlauf.push({
      id: neueKennung(), datum: heuteISO(), einheit: lauf.titel, sekunden: Math.round(lauf.gezaehlt),
      stimmung: lauf.stimmung, urteil: lauf.urteil,
      uebungen: Object.keys(lauf.ergebnis).map(id => ({ id, wert: lauf.ergebnis[id], einh: lauf.einh[id] }))
    });
  }
  // Einzeln angepasste Übungen bleiben vom Gesamturteil ausgenommen
  if (lauf.urteil) stufenAnpassen(Object.keys(lauf.ergebnis).filter(id => !lauf.einzeln[id]), lauf.urteil);
  store.sichern();
  ablaufStoppen();
  zeichne();
}
