// Regeln ohne Bildschirm: welche Übung gilt, was ersetzt wird, wie lang eine Einheit dauert, was heute ansteht.
const S = () => store.daten;
const E = () => store.daten.einstellungen;
const WTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const WKURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const FIGUREN = { frau: 'Frau 1', mann: 'Mann 1', frau2: 'Frau 2', mann2: 'Mann 2' };
const BESCHWERDEN = { knie: 'Knie', ruecken: 'Rücken', schulter: 'Schulter', nacken: 'Nacken' };
const STUFEN = ['leicht', 'normal', 'schwer'];
const PAUSEN = [5, 10, 15, 20];
const DAUERN = [5, 10, 15, 20];
const DAUER_MIN = 3, DAUER_MAX = 60;
const DAUER_EINMAL = [5, 10, 15, 20, 25, 30, 45, 60];
const dauerGueltig = m => Number.isInteger(m) && m >= DAUER_MIN && m <= DAUER_MAX;
// Nur für heute geänderte Dauer (0 = keine Änderung)
function einmalDauer() { const x = S().einmal; return x && x.datum === heuteISO() && dauerGueltig(x.minuten) ? x.minuten : 0; }
const klemme = (v, a, b) => Math.min(b, Math.max(a, v));

// Trainingsziel, Varianten (nach Trainingszeit) und Obergrenzen
const ZIELE = { keins: 'Kein Ziel', armkraft: 'Armkraft', beine: 'Beine', rumpf: 'Rumpf', beweglich: 'Beweglichkeit', ausdauer: 'Ausdauer' };
const ZIEL_ZONEN = { armkraft: ['arme'], beine: ['knie', 'oberschenkel', 'waden', 'huefte'], rumpf: ['bauch', 'ruecken'] };
const VARIANTEN = { kurz: 'Kurz, bis 8 Min', mittel: 'Mittel, 9 bis 20 Min', lang: 'Lang, über 20 Min' };
const SAETZE_VAR = { kurz: 1, mittel: 2, lang: 3 };   // Startpunkt der Tabelle
const UEBUNGEN_MEHR = 2;   // reicht die Zeit nicht: erst Sätze, dann bis zu so viele Übungen mehr
const variante = min => (min <= 8 ? 'kurz' : min <= 20 ? 'mittel' : 'lang');
// Aufbau je Trainingszeit (abgeleitet aus üblichen Empfehlungen): Aufwärmen und Dehnen in Sekunden, Marschieren in Sekunden,
// Übungen im Hauptteil (bei der Einstellung 5), höchstens Sätze, Satzpause im Hauptteil
const AUFBAU = [
  { bis: 8, warm: 90, marsch: 60, ueb: 4, saetze: 2, dehnen: 0, pause: 10 },
  { bis: 14, warm: 90, marsch: 60, ueb: 5, saetze: 3, dehnen: 0, pause: 10 },
  { bis: 20, warm: 150, marsch: 60, ueb: 6, saetze: 3, dehnen: 180, pause: 10 },
  { bis: 35, warm: 270, marsch: 90, ueb: 8, saetze: 3, dehnen: 300, pause: 30 },
  { bis: 50, warm: 360, marsch: 120, ueb: 9, saetze: 4, dehnen: 480, pause: 30 },
  { bis: 60, warm: 480, marsch: 120, ueb: 10, saetze: 4, dehnen: 600, pause: 45 }];
const aufbau = min => AUFBAU.find(a => min <= a.bis) || AUFBAU[AUFBAU.length - 1];
const uebungenMax = min => Math.max(3, aufbau(min).ueb + (E().maxUebungen || 5) - 5);
const FRAME_ZIEL = ['marschieren', 'atmen'];
const FEST_MARSCH = () => ({ id: 'marschieren', wert: 60, pause: 0, runden: 1, fest: true });
const FEST_ATMEN = () => ({ id: 'atmen', wert: 60, pause: 0, runden: 1, fest: true });
const ART_WAHL = ['zeit', 'halten', 'zaehlen'];

const pad = n => String(n).padStart(2, '0');
function heuteISO(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function tagVersetzt(iso, tage) {
  const [j, m, t] = iso.split('-').map(Number);
  return heuteISO(new Date(j, m - 1, t + tage));
}
function deutschDatum(iso) { const [j, m, t] = iso.split('-'); return t + '.' + m + '.' + j; }
function heuteTagIndex() { return (new Date().getDay() + 6) % 7; }

const anp = id => (S().anpassung || {})[id] || {};
const ignoriert = id => (E().ignoriert || []).includes(id);
const favorit = id => (E().favoriten || []).includes(id);
function heuteWeg() { const x = S().heuteWeg; return x && x.datum === heuteISO() ? x.ids : []; }

// Art der Übung wie in den Daten (ohne eigene Umschaltung)
function basisArt(id) {
  const b = UEBUNGEN.find(x => x.id === id);
  if (b) return b.art;
  const e = S().eigene.find(x => x.id === id);
  return e ? e.art : 'zeit';
}
// Übung mit der eigenen Art (Aktiv-Zeit oder Wiederholungen), sonst unverändert
function eff(u) {
  const a = anp(u.id);
  if (!a.art || a.art === u.art || !ART_WAHL.includes(u.art)) return u;
  return Object.assign({}, u, { art: a.art, artText: a.art === 'zaehlen' ? 'Wiederholungen' : 'Zeit' });
}
// Eigene Übungen bekommen dieselbe Form wie die festen, damit Plan, Ablauf und Einzelansicht sie gleich behandeln.
function ueber(id) {
  const u = UEBUNGEN.find(x => x.id === id);
  if (u) return eff(u);
  const e = S().eigene.find(x => x.id === id);
  return e ? eff({ id: e.id, name: e.name, g: 6, art: e.art, artText: e.artText, kurz: '', achten: e.notiz ? [e.notiz] : [], stufen: null, meiden: [], seiten: false, eigen: true }) : null;
}
// Alle festen Übungen mit eigener Art (überall dort, wo nach Übungen gefiltert wird)
const alleUebungen = () => UEBUNGEN.map(eff);
function vorgabe(u) {
  if (u.art === 'halten' && u.g < 4) return 20;
  // einseitiges Dehnen: der Wert gilt für beide Seiten zusammen, also je Seite 30 Sekunden
  if (u.g === 5 && u.seiten && u.art !== 'zaehlen') return 60;
  return { zeit: 30, halten: 30, zaehlen: 10, intervall: 60, atem: u.id === 'atmen' ? 60 : 30 }[u.art] || 30;
}
function schaetzung(art, wert) { return art === 'zaehlen' ? wert * 3 : wert; }

// Körperstellen, die eine Übung beansprucht, und welche heute schmerzen oder Muskelkater machen
function zonenVon(id) { return (BELASTET[id] || '').split(' ').filter(Boolean); }
// Der Befinden-Stand gilt, bis er geändert oder „Gut“ gewählt wird (kein Tagesende)
function befindenHeute() { return (S().befinden && S().befinden.werte) || {}; }
function gesperrtDurchBefinden(u) {
  const w = befindenHeute();
  return zonenVon(u.id).filter(z => w[z] === 'weh');
}
// Belastungen aus dem Fragebogen: welche Haltung eine Übung braucht
const belastungVon = id => (BELAST_UEB[id] || '').split(' ').filter(Boolean);
// Heute weggeklickte und ignorierte Übungen kommen nirgends mehr vor
function blockiert(id) {
  const u = ueber(id);
  if (!u || ignoriert(id)) return true;
  if (gesperrtDurchBefinden(u).length) return true;
  if (belastungVon(id).some(k => E().belastung && E().belastung[k] === 'schonen')) return true;
  return u.meiden.some(m => E().meiden.includes(m));
}
// Leichter: Muskelkater (Kraft und Kreislauf) oder „beeinträchtigt“ im Fragebogen
function leichtGrund(u) {
  const w = befindenHeute();
  const kater = u.g < 4 && zonenVon(u.id).some(z => w[z] === 'kater');
  return kater || belastungVon(u.id).some(k => E().belastung && E().belastung[k] === 'beeintr');
}
function leichterWert(u, wert) {
  if (u.art === 'intervall' || u.art === 'atem') return wert;
  const schritt = u.art === 'zaehlen' ? 1 : 5;
  return Math.max(schritt * 2, Math.round(wert * 0.7 / schritt) * schritt);
}
// Ein Ersatz für eine gesperrte Übung: gleiche Körperregion, sonst Dehnen oder Yoga
function ersatz(id, belegt) {
  const u = ueber(id) || { g: 6 };
  const frei = x => x.id !== id && !belegt.includes(x.id) && !blockiert(x.id);
  const alle = alleUebungen();
  return alle.find(x => x.g === u.g && frei(x) && !x.meiden.length)
    || alle.find(x => x.g === u.g && frei(x))
    || alle.find(x => x.g >= 4 && frei(x))
    || ueber('atmen');
}
// Trainingsziel: passende Übungen (nur die Kraft-Ziele über Körperstellen)
function zielPasst(u) {
  const z = E().trainingsziel;
  if (!z || z === 'keins') return false;
  if (z === 'beweglich') return u.g >= 4;
  if (z === 'ausdauer') return u.g === 3 || u.id === 'treppe';
  return (z === 'armkraft' ? u.g === 2 : u.g < 3) && zonenVon(u.id).some(k => ZIEL_ZONEN[z].includes(k));
}

// Eigene Anpassung je Übung: n = Schritte schwieriger (+) oder einfacher (−). Sätze und Wert je Variante
// (a.v.kurz|mittel|lang) gehen vor den allgemeinen Werten (a.saetze, a.wert), die alten Daten bleiben gültig.
const N_MIN = -4, N_MAX = 6;
const WERTFELDER = { saetze: [1, 10], vor: [3, 60], wert: [1, 600], pause: [0, 180], ende: [0, 180] };
// frühere Stufe „leicht / schwer“ zählt als zwei Schritte, bis neu angepasst wird
const schritteZahl = id => anp(id).n ?? ((S().stufen[id] ?? 1) - 1) * 2;
// n Schritte auf einen Wert anwenden: etwa 15 Prozent je Schritt, in runden Zahlen
function gestuft(u, wert, n) {
  if (!n) return wert;
  if (u.art === 'zaehlen') return Math.max(1, wert + n * Math.max(1, Math.round(wert * .15)));
  const schritt = u.art === 'atem' ? 10 : Math.max(5, Math.round(wert * .15 / 5) * 5);
  return Math.max(10, wert + n * schritt);
}
// Was für eine Übung tatsächlich gilt. Festes (Aufwärmen, Ausklingen) passt sich nicht von selbst an.
// roh = true: ohne den Zuschlag „leichter“ (für die Felder im Zahnrad)
function werteVon(u, x, roh) {
  const a = anp(u.id), n = x.fest ? 0 : schritteZahl(u.id);
  const intervall = u.art === 'intervall';
  const nAdj = n >= 4 ? 1 : n <= -3 ? -1 : 0;
  let saetze;
  if (x.v !== undefined) saetze = x.saetzeFix ? x.runden : Math.max(1, x.runden + nAdj);
  else { const grund = intervall ? x.runden * Math.ceil(x.wert / 30) : x.runden; saetze = a.saetze ?? Math.max(1, grund + nAdj); }
  // Der Wert einer Einheit gilt nur in der Art, für die er geschrieben wurde (60 s wird nicht 60 Wdh.)
  const basis = (x.einheit === undefined || x.einheit === u.art || intervall) ? x.wert : vorgabe(u);
  let wert = a.wert ?? gestuft(u, intervall ? 20 : basis, n);
  if (x.wertFix) wert = x.wert;
  if (!roh && !x.fest && leichtGrund(u)) wert = leichterWert(u, wert);
  // Pause und Erholung: eigener Wert der Übung, sonst der aus dem Wochenplan, sonst die Voreinstellung
  return { saetze, vor: a.vor ?? E().pause, wert, pause: a.pause ?? x.pause ?? E().satzpause, ende: a.ende ?? E().erholung };
}
// Eine Zeile für eine Einheit: Sätze und Wert der Variante, eigene Werte zuerst (Standard, Programm, Einzel, Folge)
function zeileVon(u, v, wertProg, statt) {
  const a = anp(u.id), av = (a.v || {})[v] || {};
  const expl = av.wert ?? a.wert, expS = av.saetze ?? a.saetze;
  return { id: u.id, v, einheit: u.art, runden: expS ?? SAETZE_VAR[v], saetzeFix: expS !== undefined,
    wert: expl ?? (wertProg !== undefined ? wertProg : vorgabe(u)), wertFix: expl !== undefined, statt: statt || '' };
}
// Grundwerte einer Übung in der Variante (Standard: nach der Dauer der Einstellungen)
function grundwerte(u, v = variante(E().dauer)) { return zeileVon(u, v); }
// Ein Schritt schwieriger (1) oder einfacher (−1): auch die Werte je Variante
function schwieriger(id, d) {
  const u = ueber(id);
  if (!u) return;
  const a = Object.assign({}, anp(id));
  if (a.wert !== undefined) a.wert = Math.min(600, gestuft(u, a.wert, d));
  if (a.saetze !== undefined) a.saetze = klemme(a.saetze + d, 1, 10);
  if (a.v) a.v = Object.fromEntries(Object.entries(a.v).map(([k, x]) => [k, Object.assign({}, x,
    x.wert !== undefined ? { wert: Math.min(600, gestuft(u, x.wert, d)) } : {},
    x.saetze !== undefined ? { saetze: klemme(x.saetze + d, 1, 10) } : {})]));
  a.n = klemme(schritteZahl(id) + d, N_MIN, N_MAX);
  (S().anpassung || (S().anpassung = {}))[id] = a;
}

// Eine Übung als Schritte: Vorlauf, dann je Durchgang die Übung, dazwischen die Pause, am Ende bei Bedarf die Erholung.
// Zeit zum Umsetzen zwischen den Seiten einer Übung mit Seitenwechsel (0 = aus, wie bisher)
const UMSETZEN = [0, 3, 5, 10];
const umsetzZeit = () => (UMSETZEN.includes(E().umsetzen) ? E().umsetzen : 5);
// Seitenübung mit Umsetzen: erste Seite, Abschnitt „Seite wechseln“, zweite Seite. Zeit und Wiederholungen werden geteilt.
function seitenSchritte(u, w, r, um) {
  // wert gilt für diesen Teil, ganz für den ganzen Satz (beide Seiten)
  const zaehl = u.art === 'zaehlen', basis = { id: u.id, art: u.art, ganz: w.wert, nr: r, n: w.saetze };
  const dur = schaetzung(u.art, w.wert);
  const c1 = zaehl ? Math.ceil(w.wert / 2) : 0, c2 = zaehl ? w.wert - c1 : 0;
  const erste = zaehl ? Object.assign({}, basis, { typ: 'uebung', wert: c1, dur: schaetzung('zaehlen', c1), teil: 1 })
    : Object.assign({}, basis, { typ: 'uebung', wert: Math.floor(dur / 2), dur: Math.floor(dur / 2), teil: 1 });
  const zweite = zaehl ? Object.assign({}, basis, { typ: 'uebung', wert: c2, dur: schaetzung('zaehlen', c2), teil: 2 })
    : Object.assign({}, basis, { typ: 'uebung', wert: dur - Math.floor(dur / 2), dur: dur - Math.floor(dur / 2), teil: 2 });
  return [erste, { typ: 'pause', id: u.id, dur: um, umsetzen: true }, zweite];
}
function schritteVon(x) {
  const u = ueber(x.id);
  const w = werteVon(u, x);
  const s = [{ typ: 'bereit', id: u.id, dur: w.vor, statt: x.statt || '' }];
  // Umsetzen nur bei Seitenübungen, die sich teilen lassen (Zählen: mindestens 2 Wiederholungen)
  const um = u.seiten && (u.art !== 'zaehlen' || w.wert >= 2) ? umsetzZeit() : 0;
  for (let r = 1; r <= w.saetze; r++) {
    if (um) s.push(...seitenSchritte(u, w, r, um));
    else s.push({ typ: 'uebung', id: u.id, art: u.art, seiten: u.seiten, wert: w.wert, dur: schaetzung(u.art, w.wert), nr: r, n: w.saetze });
    if (r < w.saetze && w.pause) s.push({ typ: 'pause', id: u.id, dur: w.pause });
  }
  if (w.ende) s.push({ typ: 'pause', id: u.id, dur: w.ende, ende: true });
  return s;
}
// Gesperrte Übungen werden durch eine passende ersetzt; extra = Ids, die schon anderweitig belegt sind
function ersetzen(liste, extra = []) {
  const belegt = liste.map(x => x.id).concat(extra);
  return liste.map(x => {
    if (!blockiert(x.id)) return x;
    const e = ersatz(x.id, belegt);
    belegt.push(e.id);
    const neu = x.v !== undefined ? zeileVon(e, x.v) : { id: e.id, wert: vorgabe(e), pause: x.pause, runden: x.runden, einheit: e.art };
    neu.statt = ignoriert(x.id) ? '' : x.id;
    if (x.fest) neu.fest = true;
    return neu;
  }).filter(x => !ignoriert(x.id));
}
// Aufwärmen und Ausklingen rahmen eine Liste ein (wenn eingeschaltet); bereits vorhandene werden nicht doppelt gesetzt
function mitRahmen(liste) {
  if (!E().aufwaermen) return liste.flatMap(schritteVon);
  const da = liste.map(x => x.id);
  const vorn = da.includes('marschieren') ? [] : ersetzen([FEST_MARSCH()], da);
  const hinten = da.includes('atmen') ? [] : ersetzen([FEST_ATMEN()], da.concat(vorn.map(x => x.id)));
  return [].concat(vorn.flatMap(schritteVon), liste.flatMap(schritteVon), hinten.flatMap(schritteVon));
}
const dauerVon = s => s.reduce((a, b) => a + b.dur, 0);

// Der Wochenplan eines Tages, so wie er eingestellt ist (ohne Begrenzung)
function planSchritte(tag) {
  const p = S().plan[tag];
  if (!p || p.art === 'video' || !p.liste.length) return [];
  return mitRahmen(ersetzen(p.liste.filter(x => !(E().aufwaermen && FRAME_ZIEL.includes(x.id)))));
}
// Wert eines Wochenplan-Eintrags in der Art, die die Übung jetzt hat
function planWert(x) {
  const u = ueber(x.id) || { art: 'zeit' };
  return (x.einheit === undefined || x.einheit === u.art) ? x.wert : vorgabe(u);
}
// Art einer Übung beim Mischen: die Muskelgruppen, in der letzten Gruppe Dehnen und Yoga getrennt
const sorte = u => u.g < 4 ? 'g' + u.g : u.id.startsWith('dehn-') ? 'dehnen' : 'yoga';
function streuzahl(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }
// Körperstellen, die gestern (oder vorgestern) trainiert wurden: dort ist Erholung nötig
function muedeZonen() {
  const heute = heuteISO(), frueher = S().verlauf.filter(e => e.datum < heute);
  const zonen = e => (e.tour ? tourZonen(e) : e.uebungen.flatMap(u => zonenVon(u.id)));
  const letzterTag = frueher.reduce((a, e) => (e.datum > a && zonen(e).length ? e.datum : a), '');
  const muede = new Set();
  if (letzterTag >= tagVersetzt(heute, -2)) {
    frueher.filter(e => e.datum === letzterTag).forEach(e => zonen(e).forEach(z => muede.add(z)));
  }
  return muede;
}
// Rangfolge für heute (kleiner = eher dran): lange nicht gemacht zuerst, Körperstellen vom letzten Training eher schonen,
// Favoriten vorn, Trainingsziel vorn (außer wo erholt werden muss), dazu ein Anteil, der jeden Tag anders ausfällt.
function rangHeute() {
  const heute = heuteISO(), frueher = S().verlauf.filter(e => e.datum < heute);
  const zuletzt = {};
  frueher.forEach(e => e.uebungen.forEach(u => { if (!zuletzt[u.id] || e.datum > zuletzt[u.id]) zuletzt[u.id] = e.datum; }));
  const muede = muedeZonen();
  const tageHer = id => zuletzt[id] ? Math.min(14, Math.round((Date.parse(heute) - Date.parse(zuletzt[id])) / 864e5)) : 14;
  return u => -tageHer(u.id) + (u.g < 4 ? 3 * zonenVon(u.id).filter(z => muede.has(z)).length : 0) + streuzahl(heute + u.id) % 12
    - (favorit(u.id) ? 4 : 0)
    - (zielPasst(u) && !zonenVon(u.id).some(z => muede.has(z)) ? 10 : 0);
}
// Sätze erhöhen, reihum, solange es in die Zeit passt. Leichte Übungen und feste Sätze bleiben unverändert.
function satzeFuellen(liste, ziel, max) {
  let geaendert = true;
  while (geaendert) {
    geaendert = false;
    for (const x of liste) {
      const fest = x.saetzeFix || (x.v === undefined && anp(x.id).saetze !== undefined);
      if (x.runden >= max || fest || leichtGrund(ueber(x.id))) continue;
      x.runden++;
      if (dauerVon(liste.flatMap(schritteVon)) > ziel) x.runden--; else geaendert = true;
    }
  }
}
// Aufwärm- und Dehnblock: eine Zeile mit fester Satzzahl (eigene Sätze gehen vor)
function blockZeile(id, v, saetze) {
  const z = zeileVon(ueber(id), v);
  if (!z.saetzeFix) { z.runden = saetze; z.saetzeFix = true; }
  return z;
}
const zeitVon = liste => dauerVon(liste.flatMap(schritteVon));
const istDehnen = id => id.startsWith('dehn-');
// Dehnübungen hinten vor das Ausatmen setzen, solange passt() zustimmt
function dehnenDazu(hinten, belegt, v, rang, passt) {
  const frei = alleUebungen().filter(u => istDehnen(u.id) && !belegt.includes(u.id) && !blockiert(u.id)).sort((a, b) => rang(a) - rang(b));
  for (const u of frei) {
    const x = blockZeile(u.id, v, u.seiten ? 1 : 2);
    if (!passt(x)) continue;
    hinten.splice(Math.max(0, hinten.length - 1), 0, x); belegt.push(u.id);
  }
}
// Aufwärmen und Ausklingen passend zur Trainingszeit; sanft = Yoga oder Dehnen (kein eigener Dehnblock)
function bloecke(min, sanft, rang, belegt) {
  const vorn = [], hinten = [];
  if (!E().aufwaermen) return { vorn, hinten };
  const a = aufbau(min), v = variante(min);
  vorn.push(...ersetzen([Object.assign(FEST_MARSCH(), { wert: a.marsch })], belegt));
  vorn.forEach(x => belegt.push(x.id));
  for (const id of ['armkreisen', 'boxen', 'hampelmann']) {
    if (a.warm <= 90 || belegt.includes(id) || blockiert(id)) continue;
    const x = blockZeile(id, v, min > 35 ? 2 : 1);
    if (zeitVon(vorn.concat(x)) > a.warm) continue;
    vorn.push(x); belegt.push(id);
  }
  hinten.push(...ersetzen([FEST_ATMEN()], belegt));
  hinten.forEach(x => belegt.push(x.id));
  const atem = zeitVon(hinten);
  if (a.dehnen && !sanft) dehnenDazu(hinten, belegt, v, rang, x => zeitVon(hinten.concat(x)) - atem <= a.dehnen);
  return { vorn, hinten };
}
// Eine Standard-Einheit füllen: Aufwärmen und Dehnen nach Trainingszeit, Programm-Übungen im Hauptteil, dann Sätze,
// dann weitere Übungen. Jede Übung höchstens einmal. Bleibt Zeit übrig, wird länger gedehnt.
function einheitSchritte(einheit, mischen) {
  const min = einheit.minuten, v = variante(min), a = aufbau(min), rahmenOn = E().aufwaermen;
  const max = uebungenMax(min) + (rahmenOn ? 0 : 3);
  const rang = mischen ? rangHeute() : () => 0;
  const nachRang = (x, y) => rang(x) - rang(y);
  const sanft = einheit.liste.filter(x => ueber(x[0]).g >= 4 || istDehnen(x[0])).length > einheit.liste.length / 2;
  const belegt = [];
  const { vorn, hinten } = bloecke(min, sanft, rang, belegt);
  const ziel = min * 60 - zeitVon(vorn.concat(hinten));
  const plaetze = einheit.liste.filter(x => !(rahmenOn && FRAME_ZIEL.includes(x[0])));
  const frei = u => !belegt.includes(u.id) && !blockiert(u.id);
  const liste = [];
  let grenze = max;
  const summe = () => zeitVon(liste);
  const dazu = x => {
    // längere Satzpausen nur, wenn die Voreinstellung nicht geändert wurde
    if (!sanft && a.pause > 10 && E().satzpause === 10 && ueber(x.id).g < 4) x.pause = a.pause;
    if (liste.length >= grenze || summe() + zeitVon([x]) > ziel) return false;
    liste.push(x); belegt.push(x.id); return true;
  };
  // Mit Trainingsziel: zwei passende Übungen vorab, sofern die Stelle erholt ist
  if (mischen && E().trainingsziel && E().trainingsziel !== 'keins') {
    const muede = muedeZonen();
    alleUebungen().filter(u => zielPasst(u) && frei(u) && !zonenVon(u.id).some(z => muede.has(z))).sort(nachRang)
      .slice(0, 2).forEach(u => dazu(zeileVon(u, v)));
  }
  for (const [id, wert] of plaetze) {
    const vorlage = ueber(id);
    let u = mischen ? alleUebungen().filter(k => sorte(k) === sorte(vorlage) && frei(k)).sort(nachRang)[0] : (frei(vorlage) ? vorlage : null);
    if (!u) { const e = ersatz(id, belegt); u = frei(e) ? e : null; }
    if (!u) continue;
    // Bei eingetauschtem Dehnen gilt die Programmzeit nur, wenn beide gleich viele Seiten haben (sonst halbe Haltezeit)
    const zeitPasst = u.art === basisArt(id) && !(istDehnen(u.id) && !!u.seiten !== !!vorlage.seiten);
    dazu(zeileVon(u, v, zeitPasst ? wert : undefined, u.id !== id && blockiert(id) && !ignoriert(id) ? id : ''));
  }
  satzeFuellen(liste, ziel, a.saetze);
  // Noch Zeit: weitere Übungen, zuerst von den Arten dieses Programms; nach jeder neuen wieder Sätze
  const sorten = plaetze.map(x => sorte(ueber(x[0])));
  const weitere = alleUebungen().filter(u => u.id !== 'treppe' && (sanft || !a.dehnen || !istDehnen(u.id))).sort(nachRang)
    .sort((x, y) => sorten.includes(sorte(y)) - sorten.includes(sorte(x)));
  for (const mehr of [0, UEBUNGEN_MEHR]) {
    grenze = max + mehr;
    for (const u of weitere) {
      if (liste.length >= grenze || !frei(u)) continue;
      if (dazu(zeileVon(u, v))) satzeFuellen(liste, ziel, a.saetze);
    }
  }
  if (rahmenOn && !sanft && min > 14) {
    const rest = ziel - summe();
    let dazuZeit = 0;
    dehnenDazu(hinten, belegt, v, rang, x => { const z = zeitVon([x]); if (dazuZeit + z > rest) return false; dazuZeit += z; return true; });
  }
  return [].concat(vorn.flatMap(schritteVon), liste.flatMap(schritteVon), hinten.flatMap(schritteVon));
}
// Den Tagesplan an eine andere Dauer anpassen: beim Kürzen erst Durchgänge, dann Übungen weg; beim Verlängern erst Sätze, dann Übungen
function planAnpassen(tag, minuten) {
  const a = aufbau(minuten), v = variante(minuten), rang = rangHeute();
  const liste = ersetzen(S().plan[tag].liste.filter(x => !(E().aufwaermen && FRAME_ZIEL.includes(x.id)))).map(x => Object.assign({}, x));
  const sanft = liste.filter(x => ueber(x.id).g >= 4 || istDehnen(x.id)).length > liste.length / 2;
  const belegt = liste.map(x => x.id);
  const { vorn, hinten } = bloecke(minuten, sanft, rang, belegt);
  const ziel = minuten * 60 - zeitVon(vorn.concat(hinten));
  const summe = () => zeitVon(liste);
  while (liste.length && summe() > ziel) {
    const groesste = liste.reduce((x, y) => (y.runden > x.runden ? y : x));
    if (groesste.runden > 1) groesste.runden--;
    else if (liste.length > 1) liste.pop();
    else break;
  }
  satzeFuellen(liste, ziel, a.saetze);
  const kandidaten = alleUebungen().filter(u => u.id !== 'treppe' && !belegt.includes(u.id) && !blockiert(u.id)
    && (sanft || !a.dehnen || !istDehnen(u.id))).sort((x, y) => rang(x) - rang(y));
  for (const u of kandidaten) {
    if (liste.length >= uebungenMax(minuten) + UEBUNGEN_MEHR) break;
    const x = zeileVon(u, v);
    if (!sanft && a.pause > 10 && E().satzpause === 10 && u.g < 4) x.pause = a.pause;
    if (summe() + zeitVon([x]) > ziel) continue;
    liste.push(x); belegt.push(u.id);
    satzeFuellen(liste, ziel, a.saetze);
  }
  return [].concat(vorn.flatMap(schritteVon), liste.flatMap(schritteVon), hinten.flatMap(schritteVon));
}
// Einzelne Übung von der Einzelansicht aus
function einzelSchritte(id) {
  return ersetzen([grundwerte(ueber(id))]).flatMap(schritteVon);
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
  const f = folgeVon(S().folgeWahl);
  if (f) return { art: 'folge', tag, schritte: folgeSchritte(f), titel: f.name, name: f.name };
  const v = E().youtube && S().folgeWahl === VIDEO_WAHL && videoHeute();
  if (v) return { art: 'video', tag, link: videoLink(v.id), video: v, titel: v.titel, name: v.titel };
  if (E().youtube && p && p.art === 'video' && videoOk(p.video)) return { art: 'video', tag, link: p.video, titel: 'Dein Video für ' + WTAGE[tag], name: 'Video am ' + WTAGE[tag] };
  if (p && p.art !== 'video' && p.liste.length) return { art: 'plan', tag, schritte: einmalDauer() ? planAnpassen(tag, einmalDauer()) : planSchritte(tag), titel: 'Dein Plan für ' + WTAGE[tag], name: 'Plan am ' + WTAGE[tag] };
  const minuten = einmalDauer() || E().dauer;
  // freie Minutenzahl: das nächstgrößere Programm liefert die Übungen, gefüllt wird genau bis zur Dauer
  const einheit = Object.assign({}, EINHEITEN.find(e => e.minuten >= minuten) || EINHEITEN[EINHEITEN.length - 1], { minuten });
  return { art: 'einheit', tag, einheit, schritte: einheitSchritte(einheit, true), titel: 'Standard: ' + einheit.name, name: einheit.name };
}
function videoOk(url) { return /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(url || ''); }
function listeDauerMin(liste) { return Math.max(1, Math.round(dauerVon(liste.flatMap(schritteVon)) / 60)); }

// Nach dem Urteil „zu leicht / zu schwer“ jede gemachte Übung um einen Schritt anpassen
function stufenAnpassen(ids, urteil) {
  const d = urteil === 'leicht' ? 1 : urteil === 'schwer' ? -1 : 0;
  if (d) ids.forEach(id => schwieriger(id, d));
}
