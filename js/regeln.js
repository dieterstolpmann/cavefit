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

// Eigene Anpassung je Übung: n = Schritte schwieriger (+) oder einfacher (−); die übrigen Felder sind von Hand
// festgelegt und gelten dann überall: saetze, vor, wert, pause, ende (Erholung nach der Übung).
const WERTFELDER = { saetze: [1, 10], vor: [3, 60], wert: [1, 600], pause: [0, 180], ende: [0, 180] };
const N_MIN = -4, N_MAX = 6;
const anp = id => (S().anpassung || {})[id] || {};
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
function werteVon(u, x) {
  const a = anp(u.id), n = x.fest ? 0 : schritteZahl(u.id);
  // deutlich schwieriger: ein Satz mehr, deutlich einfacher: ein Satz weniger
  // Intervallübungen: Die Vorgabe nennt die Gesamtzeit, daraus werden Sätze zu 20 Sekunden
  const intervall = u.art === 'intervall';
  const grundSaetze = intervall ? x.runden * Math.ceil(x.wert / 30) : x.runden;
  const saetze = a.saetze ?? Math.max(1, grundSaetze + (n >= 4 ? 1 : n <= -3 ? -1 : 0));
  // Pause und Erholung: eigener Wert der Übung, sonst der aus dem Wochenplan, sonst die Voreinstellung
  return { saetze, vor: a.vor ?? E().pause, wert: a.wert ?? gestuft(u, intervall ? 20 : x.wert, n), pause: a.pause ?? x.pause ?? E().satzpause, ende: a.ende ?? E().erholung };
}
// Ein Schritt schwieriger (1) oder einfacher (−1)
function schwieriger(id, d) {
  const u = ueber(id);
  if (!u) return;
  const a = Object.assign({}, anp(id));
  if (a.wert !== undefined) a.wert = Math.min(600, gestuft(u, a.wert, d));
  else a.n = Math.min(N_MAX, Math.max(N_MIN, schritteZahl(id) + d));
  (S().anpassung || (S().anpassung = {}))[id] = a;
}

// Eine Übung als Schritte: Vorlauf, dann je Durchgang die Übung, dazwischen die Pause, am Ende bei Bedarf die Erholung.
function schritteVon(x) {
  const u = ueber(x.id);
  const w = werteVon(u, x);
  const s = [{ typ: 'bereit', id: u.id, dur: w.vor, statt: x.statt || '' }];
  for (let r = 1; r <= w.saetze; r++) {
    s.push({ typ: 'uebung', id: u.id, art: u.art, seiten: u.seiten, wert: w.wert, dur: schaetzung(u.art, w.wert), nr: r, n: w.saetze });
    if (r < w.saetze && w.pause) s.push({ typ: 'pause', id: u.id, dur: w.pause });
  }
  if (w.ende) s.push({ typ: 'pause', id: u.id, dur: w.ende, ende: true });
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
// Art einer Übung beim Mischen: die Muskelgruppen, in der letzten Gruppe Dehnen und Yoga getrennt
const sorte = u => u.g < 4 ? 'g' + u.g : u.id.startsWith('dehn-') ? 'dehnen' : 'yoga';
function streuzahl(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }
// Rangfolge für heute (kleiner = eher dran): lange nicht gemacht zuerst, Körperstellen vom letzten Training eher schonen,
// dazu ein Anteil, der jeden Tag anders ausfällt. Zählt nur, was vor heute war, damit die Auswahl den Tag über gleich bleibt.
function rangHeute() {
  const heute = heuteISO(), frueher = S().verlauf.filter(e => e.datum < heute);
  const zuletzt = {};
  frueher.forEach(e => e.uebungen.forEach(u => { if (!zuletzt[u.id] || e.datum > zuletzt[u.id]) zuletzt[u.id] = e.datum; }));
  const letzterTag = frueher.reduce((a, e) => (e.datum > a ? e.datum : a), '');
  const muede = new Set();
  if (letzterTag >= tagVersetzt(heute, -2)) {
    frueher.filter(e => e.datum === letzterTag).forEach(e => e.uebungen.forEach(u => zonenVon(u.id).forEach(z => muede.add(z))));
  }
  const tageHer = id => zuletzt[id] ? Math.min(14, Math.round((Date.parse(heute) - Date.parse(zuletzt[id])) / 864e5)) : 14;
  return u => -tageHer(u.id) + (u.g < 4 ? 3 * zonenVon(u.id).filter(z => muede.has(z)).length : 0) + streuzahl(heute + u.id) % 12;
}
// Ein Programm mit fester Dauer füllen, jede Übung höchstens einmal. Mit mischen wird für jeden Platz des Programms
// die Übung derselben Art genommen, die heute am besten passt.
function einheitSchritte(einheit, mischen) {
  const rahmenIds = E().aufwaermen ? ['marschieren', 'atmen'] : [];
  const rang = mischen ? rangHeute() : () => 0;
  const nachRang = (a, b) => rang(a) - rang(b);
  const plaetze = einheit.liste.filter(x => !rahmenIds.includes(x[0]));
  const belegt = [];
  const frei = u => !belegt.includes(u.id) && !rahmenIds.includes(u.id) && !blockiert(u.id);
  const ziel = einheit.minuten * 60 - (E().aufwaermen ? dauerVon(rahmen([])) : 0);
  const liste = [];
  const summe = () => dauerVon(liste.flatMap(schritteVon));
  const dazu = (x, vorDehnen) => {
    if (summe() + dauerVon(schritteVon(x)) > ziel) return;
    const stelle = vorDehnen ? liste.findIndex(y => y.id.startsWith('dehn-')) : -1;
    liste.splice(stelle < 0 ? liste.length : stelle, 0, x);
    belegt.push(x.id);
  };
  for (const [id, wert, , runden] of plaetze) {
    const vorlage = ueber(id);
    let u = mischen ? UEBUNGEN.filter(k => sorte(k) === sorte(vorlage) && frei(k)).sort(nachRang)[0] : (frei(vorlage) ? vorlage : null);
    if (!u) { const e = ersatz(id, belegt); u = frei(e) ? e : null; }
    if (!u) continue;
    dazu({ id: u.id, wert: u.art === vorlage.art ? wert : vorgabe(u), runden, statt: !mischen && u.id !== id && !ignoriert(id) ? id : '' });
  }
  // Noch Zeit: weitere Übungen, zuerst von den Arten dieses Programms, danach mehr Durchgänge
  const sorten = plaetze.map(x => sorte(ueber(x[0])));
  const weitere = UEBUNGEN.filter(u => u.id !== 'treppe').sort(nachRang)
    .sort((a, b) => sorten.includes(sorte(b)) - sorten.includes(sorte(a)));
  for (const u of weitere) if (frei(u)) dazu({ id: u.id, wert: vorgabe(u), runden: u.g < 4 ? 2 : 1 }, true);
  mehrRunden(liste, ziel, 6);
  return rahmen(liste.flatMap(schritteVon));
}
// Reihum je einen Durchgang mehr, solange es in die Zeit passt
function mehrRunden(liste, ziel, max) {
  let geaendert = true;
  while (geaendert) {
    geaendert = false;
    for (const x of liste) {
      if (x.runden >= max) continue;
      x.runden++;
      if (dauerVon(liste.flatMap(schritteVon)) > ziel) x.runden--; else geaendert = true;
    }
  }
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
    const x = { id: k[0], wert: k[1], runden: k[3] };
    if (summe() + dauerVon(schritteVon(x)) > ziel) continue;
    liste.push(x);
    belegt.push(x.id);
  }
  mehrRunden(10);
  return rahmen(liste.flatMap(schritteVon));
}
const grundwerte = u => ({ id: u.id, wert: vorgabe(u), runden: u.seiten || u.g === 5 ? 2 : 1 });
// Einzelne Übung von der Einzelansicht aus
function einzelSchritte(id) {
  const x = ersetzen([grundwerte(ueber(id))])[0];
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
  const f = folgeVon(S().folgeWahl);
  if (f) return { art: 'folge', tag, schritte: folgeSchritte(f), titel: f.name, name: f.name };
  if (p && p.art === 'video' && videoOk(p.video)) return { art: 'video', tag, link: p.video, titel: 'Dein Video für ' + WTAGE[tag], name: 'Video am ' + WTAGE[tag] };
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
