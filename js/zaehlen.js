// Wiederholungen zählen: per Tippen, im Takt oder automatisch mit dem Bewegungssensor des Handys.
// Die Zählweise merkt sich jedes Gerät je Übung, den Takt (Sekunden je Wiederholung) gleicht die App mit ab.

// Automatisch nur, wo das Handy die Bewegung mitmacht. ort = wohin damit
const AUTO_UEBUNGEN = {
  kniebeuge: { stufe: 'normal', ort: 'Vordere Hosentasche, Display vom Bein weg' },
  situps: { stufe: 'normal', ort: 'Handy mit beiden Händen auf die Brust' },
  beinheben: { stufe: 'normal', ort: 'Vordere Hosentasche, Display vom Bein weg' },
};
const ZAEHLARTEN = [['auto', 'Auto'], ['tippen', 'Tippen'], ['takt', 'Takt']];
const TAKT_MIN = 1, TAKT_MAX = 10;
const taktGueltig = x => typeof x === 'number' && x >= TAKT_MIN && x <= TAKT_MAX && x * 2 === Math.round(x * 2);
const taktRunden = x => Math.min(TAKT_MAX, Math.max(TAKT_MIN, Math.round(x * 2) / 2));
const taktText = x => String(x).replace('.', ',') + ' s';
const taktStandard = () => (taktGueltig(E().takt) ? E().takt : 3);
const taktSek = id => (taktGueltig(anp(id).takt) ? anp(id).takt : taktStandard());

// Ein PC hat zwar die Schnittstelle, aber keinen Sensor: Auto nur bei Fingerbedienung anbieten
const hatSensor = () => 'DeviceMotionEvent' in window && window.matchMedia('(pointer: coarse)').matches;
const autoMoeglich = id => !!AUTO_UEBUNGEN[id] && hatSensor() && !(lauf && lauf.ohneSensor);
function zaehlArt(id) {
  const w = (E().zaehlart || {})[id] || E().zaehlweise;
  if (w === 'auto') return autoMoeglich(id) ? 'auto' : 'tippen';
  return w === 'takt' ? 'takt' : 'tippen';
}
// Der Zähl-Satz, um den es gerade geht (auch in Vorbereitung und Satzpause), sonst null
function zaehlSchritt() {
  if (!lauf || lauf.fertig) return null;
  const st = lauf.schritte[lauf.i];
  if (!st || st.ende) return null;
  const u = st.typ === 'uebung' ? st : lauf.schritte.slice(lauf.i).find(s => s.typ === 'uebung');
  return u && u.art === 'zaehlen' ? u : null;
}
function zaehlWahlHtml() {
  const z = zaehlSchritt();
  if (!z) return '';
  const art = zaehlArt(z.id);
  return '<div class="wahl zaehlwahl" role="group" aria-label="Zählen per">'
    + ZAEHLARTEN.filter(([w]) => w !== 'auto' || autoMoeglich(z.id)).map(([w, name]) =>
      '<button type="button" data-a="zaehlart" data-wert="' + w + '"' + (w === art ? ' class="an" aria-pressed="true"' : ' aria-pressed="false"') + '>' + name + '</button>').join('')
    + '</div>' + (lauf.ohneSensor && AUTO_UEBUNGEN[z.id] ? '<p class="zaehlmeldung" role="status">Kein Bewegungssensor, bitte tippen.</p>' : '');
}
function zaehlArtWaehlen(wert) {
  const z = zaehlSchritt();
  if (!z) return;
  E().zaehlart = Object.assign({}, E().zaehlart, { [z.id]: wert });
  store.sichern();
  if (wert === 'auto') { lauf.autoLos = null; lauf.halt = false; tonAn(); } // los geht es erst mit „Auto starten“
  ablaufZeichnen();
  stand();
}
// Auto beginnt nie von selbst: erst „Auto starten“, dann der schwarze Bildschirm. Gilt für alle Sätze dieser Übung.
const autoGewaehlt = () => { const z = zaehlSchritt(); return !!z && !lauf.pruefen && zaehlArt(z.id) === 'auto'; };
const autoWartet = () => autoGewaehlt() && lauf.autoLos !== zaehlSchritt().id;
const autoKnopfText = () => (autoWartet() ? 'Auto starten' : 'Auto weiter');
const autoKnopfHtml = () => (autoGewaehlt() ? '<button type="button" class="auto-los" id="autostart" data-a="autostart">' + autoKnopfText() + '</button>' : '');
function autoStarten() {
  if (!autoGewaehlt()) return;
  lauf.autoLos = zaehlSchritt().id;
  lauf.entsperrt = -1;
  lauf.halt = false;
  sensorErlauben();
  tonAn();
  // die Vorbereitung beginnt jetzt erst richtig: Zeit, das Handy einzustecken
  if (lauf.schritte[lauf.i].typ === 'bereit') { lauf.s = 0; clearInterval(lauf.uhr); lauf.uhr = setInterval(tick, 1000); }
  ablaufZeichnen();
  stand();
}
// „Alle geschafft“: der laufende Satz (bei Seitenwechsel: die laufende Seite) zählt voll
function alleGeschafft() {
  const st = lauf.schritte[lauf.i];
  if (!st || st.typ !== 'uebung' || st.art !== 'zaehlen' || lauf.schluss) return;
  lauf.halt = false;
  lauf.zahl = st.wert;
  stand();
  lauf.schluss = setTimeout(() => naechste(true), 700);
}

// ---- Takt: eigener Taktgeber, weil halbe Sekunden gebraucht werden ----
let taktSumme = 0, taktZuletzt = 0, taktFuer = null;
setInterval(() => {
  const jetzt = performance.now(), dt = Math.min(.5, (jetzt - taktZuletzt) / 1000);
  taktZuletzt = jetzt;
  if (!lauf || lauf.pruefen || lauf.fertig || lauf.halt || lauf.finger || lauf.schluss) return;
  const st = lauf.schritte[lauf.i];
  if (!st || st.typ !== 'uebung' || st.art !== 'zaehlen' || zaehlArt(st.id) !== 'takt') { taktFuer = null; return; }
  if (st !== taktFuer) { taktFuer = st; taktSumme = 0; return; }
  taktSumme += dt;
  const sek = taktSek(st.id);
  if (taktSumme < sek) return;
  taktSumme = taktSumme < 2 * sek ? taktSumme - sek : 0;
  klang('zaehl');
  zaehle(1);
}, 100);

// ---- Balken rechts neben dem Kreis: Finger drauf, hoch = langsamer, runter = schneller ----
function taktReglerHtml() {
  const z = zaehlSchritt();
  if (!z || zaehlArt(z.id) !== 'takt') return '';
  const w = taktSek(z.id);
  return '<div class="taktregler" role="slider" tabindex="0" aria-label="Takt: Sekunden je Wiederholung" aria-orientation="vertical" aria-valuemin="' + TAKT_MIN
    + '" aria-valuemax="' + TAKT_MAX + '" aria-valuenow="' + w + '" aria-valuetext="' + taktText(w) + '" data-id="' + sauber(z.id) + '">'
    + '<b>' + taktText(w) + '</b><span><i style="height:' + taktHoehe(w) + '%"></i></span><small>Takt</small></div>';
}
const taktHoehe = w => Math.round((w - TAKT_MIN) / (TAKT_MAX - TAKT_MIN) * 100);
function taktSetzen(el, wert) {
  const id = el.dataset.id, w = taktRunden(wert);
  if (w === taktSek(id) || (lauf && lauf.pruefen)) return;
  (S().anpassung || (S().anpassung = {}))[id] = Object.assign({}, anp(id), { takt: w });
  store.sichern();
  el.querySelector('b').textContent = taktText(w);
  el.querySelector('i').style.height = taktHoehe(w) + '%';
  el.setAttribute('aria-valuenow', w);
  el.setAttribute('aria-valuetext', taktText(w));
}
// Verschoben wird relativ: Beim Auflegen springt der Wert nicht
let taktZug = null;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest('.taktregler');
  if (!el) return;
  e.preventDefault();
  taktZug = { el, y: e.clientY, wert: taktSek(el.dataset.id), finger: e.pointerId };
  try { el.setPointerCapture(e.pointerId); } catch (x) { /* ohne geht es auch */ }
});
document.addEventListener('pointermove', e => {
  if (taktZug && e.pointerId === taktZug.finger && taktZug.el.isConnected) taktSetzen(taktZug.el, taktZug.wert + Math.round((taktZug.y - e.clientY) / 14) * .5);
});
for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, e => { if (taktZug && e.pointerId === taktZug.finger) taktZug = null; });
document.addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.taktregler');
  const d = e.key === 'ArrowUp' ? .5 : e.key === 'ArrowDown' ? -.5 : 0;
  if (!el || !d) return;
  e.preventDefault();
  taktSetzen(el, taktSek(el.dataset.id) + d);
});

// ---- Sensor: Zähl-Logik. Gemessen wird nur der Winkel zur Ruhelage, egal wie herum das Handy steckt ----
const NEIGUNG = { empfindlich: { unten: 30, oben: 18 }, normal: { unten: 45, oben: 20 }, streng: { unten: 60, oben: 25 } };
function winkelZwischen(a, b) {
  const l = Math.hypot(...a) * Math.hypot(...b);
  if (!l) return 0;
  return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l))) * 180 / Math.PI;
}
// messen(t, vektor, los): solange los falsch ist, wird nur die Ruhelage gemerkt. Ergebnis: 'los', 'rep' oder null
function neuerZaehler(stufe) {
  const grenze = NEIGUNG[stufe];
  let glatt = null, ruhe = null, zuletzt = null, fenster = [], weg = null, verlauf = [];
  const z = { zaehlt: false };
  z.messen = function (t, vektor, los) {
    const dt = zuletzt === null ? 0 : t - zuletzt;
    zuletzt = t;
    const a = dt ? Math.min(1, dt / (.18 + dt)) : 1;
    glatt = glatt ? glatt.map((w, i) => w + a * (vektor[i] - w)) : vektor.slice();

    if (!z.zaehlt) {
      // Ruhelage: 1,5 s lang fast keine Drehung und ungefähr nur die Erdanziehung
      fenster.push([t, glatt.slice()]);
      while (fenster[0][0] < t - 1.6) fenster.shift();
      if (t - fenster[0][0] >= 1.4) {
        const mittel = [0, 1, 2].map(i => fenster.reduce((s, f) => s + f[1][i], 0) / fenster.length);
        const staerke = Math.hypot(...mittel);
        if (staerke >= 7 && staerke <= 12.5 && !fenster.some(f => winkelZwischen(f[1], mittel) > 5)) ruhe = mittel;
      }
      // beginnen nur, wenn die gemerkte Lage noch zur jetzigen passt
      if (!los || !ruhe || winkelZwischen(glatt, ruhe) > 15) return null;
      z.zaehlt = true;
      return 'los';
    }

    const w = winkelZwischen(glatt, ruhe);
    let ereignis = null;
    if (!weg && w > grenze.oben) weg = { t, max: w };
    else if (weg) {
      weg.max = Math.max(weg.max, w);
      if (w < grenze.oben) {
        if (weg.max >= grenze.unten && t - weg.t >= .6) ereignis = 'rep';
        weg = null;
      }
    }
    verlauf.push([t, w]);
    while (verlauf[0][0] < t - 4.2) verlauf.shift();
    const spanne = dauer => { const l = verlauf.filter(v => v[0] >= t - dauer).map(v => v[1]); return Math.max(...l) - Math.min(...l); };
    // Rutscht das Handy in der Tasche, wandert die Ruhelage beim Stillstehen langsam mit
    if (!weg && spanne(1.5) < 3) ruhe = ruhe.map((r, i) => r + Math.min(1, dt / 4) * (glatt[i] - r));
    // 4 s ruhig, aber weit weg von der Ruhelage: das Handy ist verrutscht, also hier neu ansetzen
    if (weg && t - weg.t >= 4 && spanne(4) < 4) {
      if (weg.max >= grenze.unten && w < weg.max - 25) ereignis = 'rep';
      ruhe = glatt.slice(); weg = null; verlauf = [];
    }
    return ereignis;
  };
  return z;
}

// ---- Taschenmodus: schwarz und gegen Berührungen gesperrt, solange das Handy zählt ----
let tasche = null, sensorZaehler = null, sensorSatz = null, sensorUhr = null, sensorWerte = 0, haltenUhr = null, taschenSperre = null;
const taschenOffen = () => !!tasche;

// offen, solange die Erlaubnisfrage noch auf dem Bildschirm steht
let erlaubnis = null;
function sensorErlauben() { return (erlaubnis = erlaubnisFragen()); }
async function erlaubnisFragen() {
  // iPhone und iPad fragen nach, das geht nur direkt aus einem Antippen heraus
  if (!window.DeviceMotionEvent || typeof DeviceMotionEvent.requestPermission !== 'function') return;
  let antwort = 'denied';
  try { antwort = await DeviceMotionEvent.requestPermission(); } catch (e) { /* abgelehnt */ }
  if (antwort !== 'granted' && lauf) { lauf.ohneSensor = true; ablaufZeichnen(); stand(); }
}
function sensorMessen(e) {
  const g = e.accelerationIncludingGravity;
  if (!g || g.x === null || g.y === null || g.z === null) return;
  sensorWerte++;
  const z = zaehlSchritt(), st = lauf && lauf.schritte[lauf.i];
  if (!z || !st || lauf.halt) return;
  const los = st.typ === 'uebung';
  // neuer Zähler für jeden Satz; was in der Pause davor gemessen wurde, gilt für den nächsten
  if (!sensorZaehler || (sensorSatz && sensorSatz !== st)) { sensorZaehler = neuerZaehler(AUTO_UEBUNGEN[z.id].stufe); sensorSatz = null; }
  const ereignis = sensorZaehler.messen(performance.now() / 1000, [g.x, g.y, g.z], los);
  if (los) sensorSatz = st;
  if (ereignis === 'los') { klang('los'); taschenStand(); }
  if (ereignis === 'rep' && !lauf.schluss) {
    klang('zaehl');
    zaehle(1);
    if (!(st.seiten && lauf.zahl === Math.ceil(st.wert / 2))) ansage(String(lauf.zahl));
  }
}
async function taschenWach() {
  if (E().wach || !navigator.wakeLock) return; // sonst hält der Ablauf den Bildschirm schon wach
  try { taschenSperre = await navigator.wakeLock.request('screen'); } catch (e) { /* nicht erlaubt: egal */ }
}
function taschenZeigen() {
  tasche = document.createElement('div');
  tasche.id = 'tasche';
  tasche.innerHTML = '<div><h2></h2><p class="t-ort"></p></div><div class="t-bild"></div>'
    + '<div><p class="t-zahl" aria-live="off"></p><p class="t-stand" role="status"></p></div>'
    + '<button type="button" class="t-halt">Zum Entsperren 2 Sekunden gedrückt halten</button>';
  for (const art of ['touchstart', 'touchmove']) tasche.addEventListener(art, e => e.preventDefault(), { passive: false });
  tasche.addEventListener('contextmenu', e => e.preventDefault());
  const knopf = tasche.querySelector('.t-halt');
  const los = () => { clearTimeout(haltenUhr); knopf.classList.remove('drueckt'); };
  knopf.addEventListener('pointerdown', e => {
    e.preventDefault();
    knopf.classList.add('drueckt');
    haltenUhr = setTimeout(() => { if (lauf) { lauf.entsperrt = lauf.i; stand(); } }, 2000);
  });
  for (const art of ['pointerup', 'pointercancel', 'pointerleave']) knopf.addEventListener(art, los);
  document.body.appendChild(tasche);
  sensorZaehler = null; sensorSatz = null; sensorWerte = 0;
  // erst nach der Antwort auf die Erlaubnisfrage messen, sonst läuft die 3-Sekunden-Uhr beim Lesen ab
  const diese = tasche;
  Promise.resolve(erlaubnis).then(() => {
    if (tasche !== diese) return;
    addEventListener('devicemotion', sensorMessen);
    sensorUhr = setTimeout(() => {
      if (lauf && !sensorWerte) { lauf.ohneSensor = true; ablaufZeichnen(); stand(); }
    }, 3000);
  });
  taschenWach();
}
function taschenSchliessen() {
  removeEventListener('devicemotion', sensorMessen);
  clearTimeout(sensorUhr);
  clearTimeout(haltenUhr);
  if (taschenSperre) taschenSperre.release().catch(() => {});
  taschenSperre = null;
  tasche.remove();
  tasche = null;
}
function taschenStand() {
  const z = zaehlSchritt();
  if (!tasche || !z) return;
  const st = lauf.schritte[lauf.i], u = ueber(z.id), setze = (s, t) => { tasche.querySelector(s).textContent = t; };
  const laeuft = st.typ === 'uebung';
  setze('h2', u ? u.name : '');
  // Zeichnung nur bei neuer Übung einsetzen, sonst lädt sie bei jedem Takt neu
  const platz = tasche.querySelector('.t-bild');
  if (u && platz.dataset.ue !== u.id) { platz.dataset.ue = u.id; platz.innerHTML = figurBild(u, 'muster figur'); }
  const bild = platz.querySelector('img');
  if (bild) bild.classList.toggle('gespiegelt', zweiteSeite(st));
  setze('.t-ort', AUTO_UEBUNGEN[z.id].ort + (E().ton ? '' : '. Achtung: Töne sind aus.'));
  setze('.t-zahl', laeuft ? lauf.zahl : Math.max(0, st.dur - lauf.s));
  setze('.t-stand', !laeuft ? (st.umsetzen ? 'Seite wechseln' : st.typ === 'bereit' ? 'Handy einstecken' : 'Pause')
    : sensorZaehler && sensorZaehler.zaehlt ? 'von ' + st.wert : 'Kurz stillhalten');
}
// „Weiter“ nach einer Pause sperrt wieder, sonst würde Auto nicht weiterzählen
function autoWiederSperren() {
  const z = zaehlSchritt();
  if (z && !lauf.halt && zaehlArt(z.id) === 'auto') lauf.entsperrt = -1;
}
// Nach jedem Neuzeichnen: Taschenmodus auf oder zu
function taschePruefen() {
  const z = zaehlSchritt();
  const soll = !!z && !lauf.halt && autoGewaehlt() && !autoWartet() && lauf.entsperrt !== lauf.i;
  const knopf = z && document.getElementById('autostart');
  if (knopf) knopf.textContent = autoKnopfText();
  if (soll && !tasche) taschenZeigen();
  else if (!soll && tasche) taschenSchliessen();
  taschenStand();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && tasche) taschenWach(); });
