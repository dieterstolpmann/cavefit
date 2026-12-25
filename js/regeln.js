// Regeln ohne Bildschirm: welche Übung gilt, was ersetzt wird, wie lang eine Einheit dauert, was heute ansteht.
const S = () => store.daten;
const E = () => store.daten.einstellungen;
const WTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const WKURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const FIGUREN = { frau: 'Frau 1', mann: 'Mann 1', frau2: 'Frau 2', mann2: 'Mann 2' };
const BESCHWERDEN = { knie: 'Knie', ruecken: 'Rücken', schulter: 'Schulter', nacken: 'Nacken' };
const STUFEN = ['leicht', 'normal', 'schwer'];
const FAKTOR = [0.7, 1, 1.3];
const PAUSEN = [5, 10, 15, 20];
const DAUERN = [5, 10, 15, 20];
const DAUER_MIN = 3, DAUER_MAX = 60;
const DAUER_EINMAL = [5, 10, 15, 20, 25, 30, 45, 60];
const dauerGueltig = m => Number.isInteger(m) && m >= DAUER_MIN && m <= DAUER_MAX;
// Nur für heute geänderte Dauer (0 = keine Änderung)
function einmalDauer() { const x = S().einmal; return x && x.datum === heuteISO() && dauerGueltig(x.minuten) ? x.minuten : 0; }

const pad = n => String(n).padStart(2, '0');
function heuteISO(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function tagVersetzt(iso, tage) {
  const [j, m, t] = iso.split('-').map(Number);
  return heuteISO(new Date(j, m - 1, t + tage));
}
function deutschDatum(iso) { const [j, m, t] = iso.split('-'); return t + '.' + m + '.' + j; }
function heuteTagIndex() { return (new Date().getDay() + 6) % 7; }

// Eigene Übungen bekommen dieselbe Form wie die festen, damit Plan, Ablauf und Einzelansicht sie gleich behandeln.
function ueber(id) {
  const u = UEBUNGEN.find(x => x.id === id);
  if (u) return u;
  const e = S().eigene.find(x => x.id === id);
  return e ? { id: e.id, name: e.name, g: 6, art: e.art, artText: e.artText, kurz: '', achten: e.notiz ? [e.notiz] : [], stufen: null, meiden: [], seiten: false, eigen: true } : null;
}
function vorgabe(u) { return { zeit: 30, halten: 30, zaehlen: 10, intervall: 60, atem: 60 }[u.art] || 30; }
function schaetzung(art, wert) { return art === 'zaehlen' ? wert * 3 : wert; }

// Körperstellen, die eine Übung beansprucht, und welche heute schmerzen oder Muskelkater machen
function zonenVon(id) { return (BELASTET[id] || '').split(' ').filter(Boolean); }
function befindenHeute() { return S().befinden.datum === heuteISO() ? S().befinden.werte : {}; }
function gesperrtDurchBefinden(u) {
  const w = befindenHeute();
  return zonenVon(u.id).filter(z => w[z] === 'weh' || (w[z] === 'kater' && u.g < 4));
}
// Ignorierte Übungen kommen nirgends mehr vor, „heute weg“ gilt nur für heute
const ignoriert = id => (E().ignoriert || []).includes(id);
function heuteWeg() { const x = S().heuteWeg; return x && x.datum === heuteISO() ? x.ids : []; }

// Gesperrt: Schmerz an der Stelle, Muskelkater bei Kraft- und Kreislaufübungen, oder ein Beschwerde-Haken in den Einstellungen
function blockiert(id) {
  const u = ueber(id);
  if (!u || ignoriert(id)) return true;
  if (gesperrtDurchBefinden(u).length) return true;
  return u.meiden.some(m => E().meiden.includes(m));
}
function ersatz(id, belegt) {
  const u = ueber(id) || { g: 6 };
  const frei = x => x.id !== id && !belegt.includes(x.id) && !blockiert(x.id);
  return UEBUNGEN.find(x => x.g === u.g && frei(x) && !x.meiden.length)
    || UEBUNGEN.find(x => x.g === u.g && frei(x))
    || UEBUNGEN.find(x => x.g >= 4 && frei(x))
    || ueber('atmen');
}

// Wert mit der Stufe der Übung: leicht weniger, schwer mehr. Festes (Aufwärmen, Ausklingen) bleibt gleich.
function skaliere(u, wert, fest) {
  if (fest) return wert;
  const stufe = S().stufen[u.id] ?? 1;
  const v = wert * FAKTOR[stufe];
  return u.art === 'zaehlen' ? Math.max(1, Math.round(v)) : Math.max(5, Math.round(v / 5) * 5);
}

// Eine Übung als Schritte: Vorlauf, dann je Durchgang die Übung, dazwischen die Pause.
function schritteVon(x) {
  const u = ueber(x.id);
  const wert = skaliere(u, x.wert, x.fest);
  const s = [{ typ: 'bereit', id: u.id, dur: E().pause, statt: x.statt || '' }];
  for (let r = 1; r <= x.runden; r++) {
    s.push({ typ: 'uebung', id: u.id, art: u.art, seiten: u.seiten, wert, dur: schaetzung(u.art, wert), nr: r, n: x.runden });
    if (r < x.runden && x.pause) s.push({ typ: 'pause', id: u.id, dur: x.pause });
  }
  return s;
}
// Gesperrte Übungen werden durch eine passende ersetzt (gleiche Körperregion, sonst Dehnen oder Yoga)
function ersetzen(liste) {
  const belegt = liste.map(x => x.id);
  return liste.map(x => {
    if (!blockiert(x.id)) return x;
    const e = ersatz(x.id, belegt);
    belegt.push(e.id);
    return { id: e.id, wert: vorgabe(e), pause: x.pause, runden: x.runden, statt: ignoriert(x.id) ? '' : x.id, fest: x.fest };
  }).filter(x => !ignoriert(x.id)); // gibt es gar keinen Ersatz, fällt die Übung weg
}
// Aufwärmen und Ausklingen (wenn eingeschaltet) rahmen jede Einheit ein
function rahmen(schritte) {
  if (!E().aufwaermen) return schritte;
  return [].concat(
    ersetzen([{ id: 'marschieren', wert: 60, pause: 0, runden: 1, fest: true }]).flatMap(schritteVon),
    schritte,
    ersetzen([{ id: 'atmen', wert: 60, pause: 0, runden: 1, fest: true }]).flatMap(schritteVon));
}
const dauerVon = s => s.reduce((a, b) => a + b.dur, 0);

// Der Wochenplan eines Tages, so wie er eingestellt ist (ohne Begrenzung)
function planSchritte(tag) {
  const p = S().plan[tag];
  if (!p || p.art === 'video' || !p.liste.length) return [];
  return rahmen(ersetzen(p.liste).flatMap(schritteVon));
}
// Ein Programm mit fester Dauer: so viele Übungen, wie in die Minuten passen
function einheitSchritte(einheit) {
  const budget = einheit.minuten * 60 - (E().aufwaermen ? 120 : 0);
  const basis = ersetzen(einheit.liste.map(x => ({ id: x[0], wert: x[1], pause: x[2], runden: x[3] })));
  const pool = [].concat(...Array(10).fill(basis));
  let schritte = [], summe = 0;
  for (const x of pool) {
    const s = schritteVon(x), d = dauerVon(s);
    if (summe + d > budget) break;
    schritte = schritte.concat(s);
    summe += d;
  }
  return rahmen(schritte);
}
// Den Tagesplan an eine andere Dauer anpassen: beim Kürzen erst Durchgänge, dann Übungen weg; beim Verlängern siehe unten
function planAnpassen(tag, minuten) {
  const liste = ersetzen(S().plan[tag].liste).map(x => Object.assign({}, x));
  const ziel = minuten * 60 - (E().aufwaermen ? dauerVon(rahmen([])) : 0);
  const summe = () => dauerVon(liste.flatMap(schritteVon));
  while (liste.length && summe() > ziel) {
    const groesste = liste.reduce((a, b) => (b.runden > a.runden ? b : a));
    if (groesste.runden > 1) groesste.runden--;
    else if (liste.length > 1) liste.pop();
    else break;
  }
  // Verlängern: erst bis zu 4 Durchgänge, dann weitere passende Übungen, nur im Notfall noch mehr Durchgänge
  const mehrRunden = max => {
    let geaendert = true;
    while (geaendert) {
      geaendert = false;
      for (const x of liste) {
        if (x.runden >= max) continue;
        x.runden++;
        if (summe() > ziel) x.runden--; else geaendert = true;
      }
    }
  };
  mehrRunden(4);
  const belegt = liste.map(x => x.id);
  for (const k of [3, 1, 2, 0].flatMap(i => EINHEITEN[i].liste)) {
    if (belegt.includes(k[0]) || blockiert(k[0])) continue;
    const x = { id: k[0], wert: k[1], pause: k[2], runden: k[3] };
    if (summe() + dauerVon(schritteVon(x)) > ziel) continue;
    liste.push(x);
    belegt.push(x.id);
  }
  mehrRunden(10);
  return rahmen(liste.flatMap(schritteVon));
}
// Einzelne Übung von der Einzelansicht aus
function einzelSchritte(id) {
  const u = ueber(id);
  const x = ersetzen([{ id, wert: vorgabe(u), pause: 10, runden: u.seiten || u.g === 5 ? 2 : 1 }])[0];
  return schritteVon(x);
}

// Heute weggeklickte Übungen samt Vorlauf und Pausen herausnehmen
function ohneWeg(schritte) { const weg = heuteWeg(); return schritte.filter(s => !weg.includes(s.id)); }

// Was heute ansteht: Video, Wochenplan oder die Standardeinheit zur eingestellten Dauer
function heuteAufbau() {
  const h = heutePlanung();
  if (h.schritte) h.schritte = ohneWeg(h.schritte);
  return h;
}
function heutePlanung() {
  const tag = heuteTagIndex(), p = S().plan[tag];
  if (p && p.art === 'video' && videoOk(p.video)) return { art: 'video', tag, link: p.video, titel: 'Dein Video für ' + WTAGE[tag], name: 'Video am ' + WTAGE[tag] };
  if (p && p.art !== 'video' && p.liste.length) return { art: 'plan', tag, schritte: einmalDauer() ? planAnpassen(tag, einmalDauer()) : planSchritte(tag), titel: 'Dein Plan für ' + WTAGE[tag], name: 'Plan am ' + WTAGE[tag] };
  const minuten = einmalDauer() || E().dauer;
  // freie Minutenzahl: das nächstgrößere Programm liefert die Übungen, gefüllt wird genau bis zur Dauer
  const einheit = Object.assign({}, EINHEITEN.find(e => e.minuten >= minuten) || EINHEITEN[EINHEITEN.length - 1], { minuten });
  return { art: 'einheit', tag, einheit, schritte: einheitSchritte(einheit), titel: 'Standard: ' + einheit.name, name: einheit.name };
}
function videoOk(url) { return /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(url || ''); }
function listeDauerMin(liste) { return Math.max(1, Math.round(dauerVon(liste.flatMap(schritteVon)) / 60)); }

// Stufe einer Übung nach dem Urteil „zu leicht / passt / zu schwer“ anpassen
function stufenAnpassen(ids, urteil) {
  const d = urteil === 'leicht' ? 1 : urteil === 'schwer' ? -1 : 0;
  if (!d) return;
  ids.forEach(id => {
    const alt = S().stufen[id] ?? 1;
    S().stufen[id] = Math.min(2, Math.max(0, alt + d));
  });
}
