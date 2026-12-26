// Geräte-Abgleich über den Vermittler (Cloudflare KV, derselbe wie bei CAVEcast). Standardmäßig aus.
// Jede Angabe (eine Einstellung, eine Übung, ein Verlaufseintrag …) hat einen Zeitstempel. Der jüngere Stand gewinnt,
// und ein Löschen ist ein Stand mit Zeitstempel („weg“). So kommt nichts zurück, was ein Gerät gelöscht hat.
// Verschlüsselt wird auf dem Gerät (AES-GCM). Der Vermittler sieht nur eine Kennung und unlesbaren Text.
// Gekoppelt wird mit einem Code: „Mein zweites Gerät“ (mit Profil) oder „Für eine andere Person“ (nur Vermittler, eigenes Profil).
// Der Abgleich hat einen eigenen Speicherschlüssel „cavefit.abgleich“, der nie in die Sicherungsdatei kommt.
(function () {
  const SCHLUESSEL = 'cavefit.abgleich';
  const BALD = 5000;
  // Diese Einstellungen gleichen sich ab. Gerätesachen (Töne, Lautstärke, Bildschirm an, Zählweise, Startbild, Ansagen,
  // Feuerwerk, YouTube, Erinnerungen) bleiben je Gerät.
  const PERSON = ['name', 'nameGefragt', 'dauer', 'ziel', 'pause', 'satzpause', 'erholung', 'maxUebungen', 'aufwaermen',
    'trainingsziel', 'trainingstage', 'umsetzen', 'favoriten', 'ignoriert', 'belastung', 'belastungGefragt', 'figur', 'meiden'];
  const CODE_G = 'CF-G1.', CODE_P = 'CF-P1.';

  let zustand = lade();
  let uhr = null, faellig = 0, laufend = null, nochmal = false, uebernimmt = false, gesperrt = false;

  function lade() {
    let z = null;
    try { z = JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch (e) { z = null; }
    if (!z || typeof z !== 'object') z = {};
    z.reg = z.reg && typeof z.reg === 'object' ? z.reg : {};
    return z;
  }
  function merke() {
    if (gesperrt) return; // nach „Alles löschen“ darf nichts mehr geschrieben werden
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand)); } catch (e) { /* Speicher voll: beim nächsten Mal wieder */ }
    window.dispatchEvent(new Event('abgleich-stand'));
  }
  const an = () => !!(zustand.profil && zustand.vermittler);
  // Im Testmodus (Kopie der Daten) ist der Abgleich pausiert: nichts geht ins Netz
  const testAn = () => !!(window.testmodus && window.testmodus.an());
  const vermittlerDa = () => !!(zustand.vermittler && zustand.vermittler.adresse && zustand.vermittler.schluessel);

  // ---- Hilfen ----
  // Gleicher Inhalt = gleiche Zeichenkette, unabhängig von der Reihenfolge der Felder.
  const fest = x => Array.isArray(x) ? `[${x.map(fest).join(',')}]`
    : x && typeof x === 'object' ? `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + fest(x[k])).join(',')}}`
      : JSON.stringify(x);
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const roh = s => new TextEncoder().encode(s);
  const kennung = async () => hex(await crypto.subtle.digest('SHA-256', roh('cavefit-id:' + zustand.profil)));
  const geheim = async () => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', roh('cavefit-daten:' + zustand.profil)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function zu(text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const dicht = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await geheim(), roh(text)));
    const alles = new Uint8Array(12 + dicht.length);
    alles.set(iv); alles.set(dicht, 12);
    let s = '';
    for (let i = 0; i < alles.length; i += 30000) s += String.fromCharCode(...alles.subarray(i, i + 30000));
    return btoa(s);
  }
  async function auf(text) {
    const alles = Uint8Array.from(atob(text), z => z.charCodeAt(0));
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: alles.subarray(0, 12) }, await geheim(), alles.subarray(12)));
  }
  async function adresse(z) {
    const v = z || zustand.vermittler;
    return `${v.adresse}?key=${encodeURIComponent(v.schluessel)}&profil=${await kennung()}`;
  }
  const grund = status => status === 400 || status === 405 ? 'alt' : status === 503 ? 'speicher' : status === 403 ? 'schluessel' : status === 429 ? 'voll' : 'netz';
  const zeit = t => Number.isFinite(t) && t >= 0 ? t : undefined;

  // Stempel: die Uhr, aber nie kleiner als ein schon vergebener
  function stempel() {
    let hoechster = 0;
    for (const e of Object.values(zustand.reg)) if (e.t > hoechster) hoechster = e.t;
    return Math.max(Date.now(), hoechster + 1);
  }

  // ---- Einheiten: der Stand in kleine, einzeln abgleichbare Teile zerlegt ----
  function einheiten(d) {
    const m = new Map(), e = d.einstellungen || {};
    PERSON.forEach(f => { if (e[f] !== undefined) m.set('e:' + f, fest(e[f])); });
    Object.entries(d.anpassung || {}).forEach(([id, x]) => m.set('anp:' + id, fest(x)));
    Object.entries(d.stufen || {}).forEach(([id, x]) => m.set('stu:' + id, fest(x)));
    Object.entries(d.plan || {}).forEach(([tag, x]) => m.set('plan:' + tag, fest(x)));
    (d.verlauf || []).forEach(x => m.set('v:' + x.id, fest(x)));
    (d.archiv || []).forEach(x => m.set('a:' + x.id, fest(x)));
    (d.folgen || []).forEach(x => m.set('f:' + x.id, fest(x)));
    (d.eigene || []).forEach(x => m.set('eig:' + x.id, fest(x)));
    (d.videoWeg || []).forEach(x => m.set('vw:' + x.id, fest(x)));
    (d.videoEigene || []).forEach(x => m.set('ve:' + x.id, fest(x)));
    if (typeof d.folgeWahl === 'string') m.set('fw', fest(d.folgeWahl));
    if (d.befinden !== undefined) m.set('bef', fest(d.befinden));
    if (d.tour !== undefined) m.set('tour', fest(d.tour));
    if (d.einmal !== undefined) m.set('einm', fest(d.einmal));
    if (d.heuteWeg !== undefined) m.set('hw', fest(d.heuteWeg));
    return m;
  }
  // Setzt eine Einheit auf einen Wert (null = weg). Werte kommen als Zeichenkette aus einheiten().
  function setze(schluessel, wert) {
    const d = store.daten, i = schluessel.indexOf(':');
    const art = i < 0 ? schluessel : schluessel.slice(0, i), id = i < 0 ? '' : schluessel.slice(i + 1);
    const ob = wert === null ? undefined : JSON.parse(wert);
    const liste = (name, nach) => {
      const l = (d[name] || []).filter(x => x.id !== id);
      if (ob !== undefined) l.push(ob);
      d[name] = nach ? nach(l) : l;
    };
    const je = (name, key) => { d[name] = d[name] || {}; if (ob === undefined) delete d[name][key]; else d[name][key] = ob; };
    switch (art) {
      case 'e': d.einstellungen[id] = ob === undefined ? store.vorgabe().einstellungen[id] : ob; break;
      case 'anp': je('anpassung', id); break;
      case 'stu': je('stufen', id); break;
      case 'plan': je('plan', id); break;
      case 'v': liste('verlauf', l => l.sort((x, y) => (x.datum < y.datum ? -1 : x.datum > y.datum ? 1 : 0))); break;
      case 'a': liste('archiv'); break;
      case 'f': liste('folgen'); break;
      case 'eig': liste('eigene'); break;
      case 'vw': liste('videoWeg'); break;
      case 've': liste('videoEigene'); break;
      case 'fw': d.folgeWahl = ob === undefined ? '' : ob; break;
      case 'bef': d.befinden = ob === undefined ? { datum: '', werte: {} } : ob; break;
      case 'tour': d.tour = ob === undefined ? store.vorgabe().tour : ob; break;
      case 'einm': if (ob === undefined) delete d.einmal; else d.einmal = ob; break;
      case 'hw': if (ob === undefined) delete d.heuteWeg; else d.heuteWeg = ob; break;
    }
  }
  // Der Stand, den ein Gerät ins Netz gibt: nur die Teile, die sich abgleichen (ohne Gerätesachen)
  function ausZustand() {
    const d = store.daten, e = {};
    PERSON.forEach(f => { if (d.einstellungen[f] !== undefined) e[f] = d.einstellungen[f]; });
    return { einstellungen: e, verlauf: d.verlauf, archiv: d.archiv, plan: d.plan, eigene: d.eigene, befinden: d.befinden,
      stufen: d.stufen, anpassung: d.anpassung, folgen: d.folgen, folgeWahl: d.folgeWahl, videoWeg: d.videoWeg,
      videoEigene: d.videoEigene, tour: d.tour, einmal: d.einmal, heuteWeg: d.heuteWeg };
  }

  // Nach jeder eigenen Änderung: was sich gegenüber dem letzten Stand geändert hat, bekommt einen neuen Zeitstempel
  function erfasse() {
    if (!an() || testAn() || uebernimmt || store.kaputt || gesperrt) return;
    const jetzt = einheiten(store.daten);
    let geaendert = false;
    new Set([...jetzt.keys(), ...Object.keys(zustand.reg)]).forEach(k => {
      const cur = jetzt.has(k) ? jetzt.get(k) : null, alt = zustand.reg[k] ? zustand.reg[k].v : null;
      if (cur === alt) return;
      zustand.reg[k] = { t: stempel(), v: cur };
      geaendert = true;
    });
    if (geaendert) { zustand.dirty = true; merke(); plane(BALD); }
  }

  // Ist gerade ungünstig zum Einmischen? (laufende Einheit, Tour, offener Dialog, Eingabefeld, Rückgängig-Hinweis)
  function blockiert() {
    const aktiv = document.activeElement;
    return !!(lauf || tourOffen() || document.querySelector('dialog[open]') || (window.meldungOffen && window.meldungOffen())
      || (aktiv && /^(INPUT|TEXTAREA|SELECT)$/.test(aktiv.tagName)));
  }

  // Fremden Stand einarbeiten. Ohne await dazwischen: der Stand bleibt während des Einmischens unverändert.
  // Liefert, ob dieses Gerät danach noch etwas hochladen muss, und ob sich etwas geändert hat.
  function mische(fern, fernStempel) {
    const fernE = einheiten(fern), jetztE = einheiten(store.daten);
    const alle = new Set([...Object.keys(fernStempel), ...fernE.keys(), ...Object.keys(zustand.reg)]);
    let hochladen = false, geaendert = false;
    uebernimmt = true;
    try {
      alle.forEach(k => {
        const rt = zeit(fernStempel[k]);
        if (rt === undefined) {
          // Das andere Gerät kennt diese Angabe nicht: was hier steht, muss hoch (einmal)
          if (jetztE.has(k)) hochladen = true;
          return;
        }
        const rv = fernE.has(k) ? fernE.get(k) : null;
        const lokal = zustand.reg[k] || { t: 0, v: jetztE.has(k) ? jetztE.get(k) : null };
        const lv = lokal.v, lt = lokal.t;
        if (rv === lv && rt === lt) return;
        const gewinnt = rt > lt || (rt === lt && String(rv) > String(lv));
        if (!gewinnt) { if (lt > rt && lv !== rv) hochladen = true; return; }
        if (rv !== lv) { setze(k, rv); geaendert = true; }
        const nun = einheiten(store.daten);
        zustand.reg[k] = { t: rt, v: nun.has(k) ? nun.get(k) : null };
      });
      if (geaendert) store.sichern();
    } finally {
      uebernimmt = false;
    }
    merke();
    return { hochladen, geaendert };
  }

  // Ein Abgleich: holen, einarbeiten, nur bei eigener Änderung hochladen
  async function einmal() {
    if (store.kaputt || gesperrt) return 'kaputt';
    const antwort = await fetch(await adresse(), { cache: 'no-store' });
    if (antwort.status !== 200 && antwort.status !== 204) throw new Error(grund(antwort.status));
    let fern = null;
    if (antwort.status === 200) {
      let doc;
      try { doc = JSON.parse(await auf(await antwort.text())); } catch (e) { throw new Error('unlesbar'); }
      if (doc && doc.geloescht === true) {
        // Ein anderes Gerät hat die Kopie im Netz gelöscht: hier Abgleich aus, die eigenen Daten bleiben
        clearTimeout(uhr); uhr = null;
        zustand = { vermittler: zustand.vermittler, reg: {}, hinweis: 'geloescht' };
        merke();
        return 'geloescht';
      }
      if (!doc || doc.v !== 2 || !doc.t || typeof doc.t !== 'object' || !doc.daten || typeof doc.daten !== 'object') throw new Error('unlesbar');
      const geprueft = datenPruefen(JSON.stringify({ app: 'cavefit', daten: doc.daten }));
      if (!geprueft.ok) throw new Error('unlesbar');
      fern = { daten: geprueft.daten, stempel: doc.t };
    } else if (zustand.neu) {
      // Frisch gekoppelt, aber der Vermittler hat noch nichts: nie den leeren Stand hochladen
      throw new Error('nochNicht');
    }
    if (blockiert()) return 'blockiert';
    let hochladen = !!zustand.dirty;
    if (fern) {
      const r = mische(fern.daten, fern.stempel);
      hochladen = hochladen || r.hochladen;
      if (r.geaendert) {
        // Nach dem Einmischen neu zeichnen und die Erinnerungen neu planen
        if (typeof erinnerungPlanen === 'function') erinnerungPlanen();
        if (typeof zeichne === 'function') zeichne();
      }
      zustand.neu = false;
    }
    if (!hochladen) { zustand.ok = Date.now(); return 'ok'; }
    // Gelöscht oder in einem anderen Fenster ausgetauscht: dann nichts mehr hochladen
    const gespeichert = (() => { try { return JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch (e) { return null; } })();
    if (gesperrt || !gespeichert || gespeichert.profil !== zustand.profil) { stoppen(); return 'gesperrt'; }
    // Der Stand wird genau jetzt gebaut (ohne await dazwischen), damit er zu den Stempeln passt
    const dok = JSON.stringify({ v: 2, daten: ausZustand(), t: Object.fromEntries(Object.entries(zustand.reg).map(([k, e]) => [k, e.t])) });
    zustand.dirty = false; // was ab jetzt dazukommt, setzt die Marke neu
    try {
      const text = await zu(dok), ziel = await adresse();
      if (gesperrt) { zustand.dirty = true; return 'gesperrt'; }
      const hoch = await fetch(ziel, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: text });
      if (!hoch.ok) throw new Error(grund(hoch.status));
    } catch (e) {
      zustand.dirty = true;
      throw e;
    }
    zustand.ok = Date.now();
    return 'ok';
  }

  function abgleiche() {
    if (!an() || testAn() || store.kaputt || gesperrt) return Promise.resolve(false);
    if (laufend) { nochmal = true; return laufend; }
    clearTimeout(uhr); uhr = null;
    return laufend = einmal()
      .then(ergebnis => {
        zustand.fehler = '';
        if (ergebnis === 'blockiert') plane(15000);
        return true;
      }, e => {
        zustand.fehler = ['alt', 'speicher', 'schluessel', 'voll', 'netz', 'unlesbar', 'nochNicht'].includes(e.message) ? e.message : 'netz';
        if (zustand.fehler === 'nochNicht') plane(30000);
        return false;
      })
      .finally(() => {
        laufend = null; merke();
        if (nochmal) { nochmal = false; plane(BALD); }
      });
  }
  function plane(ms) {
    if (!an() || testAn() || gesperrt) return;
    const wann = Date.now() + ms;
    if (uhr && faellig <= wann) return;
    clearTimeout(uhr);
    faellig = wann;
    uhr = setTimeout(() => { uhr = null; abgleiche(); }, ms);
  }

  // ---- Codes ----
  const b64 = obj => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
  const zufallsProfil = () => hex(crypto.getRandomValues(new Uint8Array(18)));
  // Irgendetwas Persönliches auf dem Gerät? (dann darf es nicht für eine andere Person gebraucht werden)
  const hatEigenesDaten = () => {
    const d = store.daten;
    return !!(d.verlauf.length || d.archiv.length || d.eigene.length || d.folgen.length || Object.keys(d.plan || {}).length
      || Object.keys(d.anpassung || {}).length || Object.keys(d.stufen || {}).length || (d.befinden && Object.keys(d.befinden.werte || {}).length)
      || (d.einstellungen.name || '').trim() || (d.einstellungen.belastungGefragt) || (d.einstellungen.favoriten || []).length
      || (d.videoEigene || []).length || (d.videoWeg || []).length || d.folgeWahl || Object.keys((d.tour && d.tour.ziel) || {}).length);
  };
  // Code lesen: { art: 'geraet' | 'person', vermittler, profil? } oder { fehler }
  function codeLesen(text) {
    const t = String(text || '').trim();
    if (/#geraet=/.test(t)) return { fehler: 'Das ist ein Code von CAVEcast. Für CAVEfit brauchst du den Code aus CAVEfit (Menü, „Geräte-Abgleich“).' };
    const m = /(CF-G1|CF-P1)\.([A-Za-z0-9_-]+)/.exec(t);
    if (!m) return { fehler: 'Das sieht nicht nach einem CAVEfit-Code aus.' };
    const beschaedigt = { fehler: 'Der Code ist beschädigt. Bitte kopiere ihn noch einmal.' };
    let d;
    try { d = unb64(m[2]); } catch (e) { return beschaedigt; }
    const adr = d && d[0], key = d && d[1];
    if (typeof adr !== 'string' || !/^https?:\/\//i.test(adr) || typeof key !== 'string' || !key || key.length > 200) return beschaedigt;
    if (m[1] + '.' === CODE_G) {
      if (!/^[0-9a-f]{36}$/.test(d[2] || '')) return beschaedigt;
      return { art: 'geraet', vermittler: { adresse: adr, schluessel: key }, profil: d[2] };
    }
    return { art: 'person', vermittler: { adresse: adr, schluessel: key } };
  }
  // Code für das eigene zweite Gerät (mit Profil) und Code für eine andere Person (nur Vermittler)
  function codeGeraet() { return an() ? CODE_G + b64([zustand.vermittler.adresse, zustand.vermittler.schluessel, zustand.profil]) : ''; }
  function codePerson() { return vermittlerDa() ? CODE_P + b64([zustand.vermittler.adresse, zustand.vermittler.schluessel]) : ''; }

  // Kann der Vermittler den Abgleich? '' = ja, sonst der Grund. Mit leerem Profil wird nur der Schlüssel geprüft.
  async function pruefeVermittler(z) {
    const v = z || zustand.vermittler;
    try {
      const antwort = await fetch(`${v.adresse}?key=${encodeURIComponent(v.schluessel)}&profil=${'0'.repeat(64)}`, { cache: 'no-store' });
      return antwort.status === 200 || antwort.status === 204 ? '' : grund(antwort.status);
    } catch (e) { return 'netz'; }
  }

  // Erstes Koppeln: dieses Gerät hat die bisherigen Daten und legt das Profil an
  async function einschalten() {
    if (testAn()) return 'testmodus';
    if (!vermittlerDa()) return 'vermittler';
    const fehler = await pruefeVermittler();
    if (fehler) return fehler;
    zustand.profil = zufallsProfil();
    zustand.neu = false;
    zustand.reg = {};
    const t = stempel();
    einheiten(store.daten).forEach((v, k) => { zustand.reg[k] = { t, v }; });
    zustand.dirty = true;
    merke();
    await abgleiche();
    return zustand.fehler || '';
  }
  // Mein zweites Gerät: das Profil kommt aus dem Code, dieses Gerät holt zuerst den Stand
  async function koppelnGeraet(c) {
    if (testAn()) return 'testmodus';
    const fehler = await pruefeVermittler(c.vermittler);
    if (fehler) return fehler;
    zustand.vermittler = c.vermittler;
    zustand.profil = c.profil;
    zustand.neu = true;
    zustand.dirty = false;
    zustand.reg = {};
    einheiten(store.daten).forEach((v, k) => { zustand.reg[k] = { t: 0, v }; });
    merke();
    await abgleiche();
    return zustand.fehler || '';
  }
  // Für eine andere Person: eigenes neues Profil. Nur auf einem Gerät ohne eigene Daten, sonst würden sich Daten mischen.
  async function koppelnPerson(c) {
    if (testAn()) return 'testmodus';
    if (hatEigenesDaten()) return 'daten';
    const fehler = await pruefeVermittler(c.vermittler);
    if (fehler) return fehler;
    zustand.vermittler = c.vermittler;
    zustand.profil = zufallsProfil();
    zustand.neu = false;
    zustand.dirty = true;
    zustand.reg = {};
    const t = stempel();
    einheiten(store.daten).forEach((v, k) => { zustand.reg[k] = { t, v }; });
    merke();
    await abgleiche();
    return zustand.fehler || '';
  }
  // Vermittler aus dem Speicher von CAVEcast übernehmen: nur Adresse und Schlüssel, nie das Profil
  function vonCavecast() {
    try {
      const e = JSON.parse(localStorage.getItem('pp:einstellungen'));
      const v = e && e.vermittler;
      if (v && typeof v.adresse === 'string' && typeof v.schluessel === 'string' && /^https?:\/\//.test(v.adresse) && v.schluessel) {
        zustand.vermittler = { adresse: v.adresse, schluessel: v.schluessel };
        merke();
        return true;
      }
    } catch (e) { /* nichts da */ }
    return false;
  }
  // Abgleich aus: Profil und Stand auf diesem Gerät löschen. Der Stand im Netz bleibt liegen.
  function ausschalten() {
    clearTimeout(uhr); uhr = null;
    zustand = { vermittler: zustand.vermittler, reg: {} };
    merke();
  }

  // ---- Alles löschen ----
  // Stoppt jedes Schreiben (auch geplante Abgleiche und andere Fenster), bevor gelöscht wird
  function stoppen() {
    if (testAn()) return;
    gesperrt = true;
    clearTimeout(uhr); uhr = null;
  }
  // Gelöscht-Marke im Netz: verschlüsselt, ersetzt den Stand. Andere Geräte schalten den Abgleich ab und laden nichts hoch.
  async function loeschenImNetz() {
    if (!an() || testAn()) return '';
    stoppen();
    if (laufend) await laufend; // ein laufender Abgleich darf die Marke nicht mehr überschreiben
    const text = await zu(JSON.stringify({ v: 2, geloescht: true, t: {} }));
    try {
      const antwort = await fetch(await adresse(), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: text });
      if (antwort.ok) return '';
      weiter();
      return grund(antwort.status);
    } catch (e) { weiter(); return 'netz'; }
  }
  function weiter() { gesperrt = false; plane(BALD); }
  // Ein anderes Fenster hat den Abgleich gelöscht: hier auch sofort aus
  window.addEventListener('storage', e => { if (e.key === SCHLUESSEL && e.newValue === null) stoppen(); });
  function hinweisWeg() { zustand.hinweis = ''; merke(); }

  // Gekoppelt, aber die Daten fehlen oder sind beschädigt: das sind keine Löschungen. Alles gilt als „ganz alt“ (wie beim
  // Koppeln), der Stand aus dem Netz gewinnt, und ein leerer Stand wird nie hochgeladen.
  const datenFehlen = () => { try { return localStorage.getItem('cavefit.daten') === null; } catch (e) { return true; } };
  if (zustand.profil && zustand.vermittler && !testAn() && (store.kaputt || datenFehlen())) {
    zustand.reg = {}; zustand.neu = true; zustand.dirty = false;
    einheiten(store.daten).forEach((v, k) => { zustand.reg[k] = { t: 0, v }; });
    merke();
  }

  // ---- Auslöser ----
  window.addEventListener('gesichert', erfasse);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') abgleiche(); });
  window.addEventListener('online', () => { abgleiche(); });
  if (an()) plane(1500);

  window.abgleich = {
    an, vermittlerDa, stand: () => zustand, abgleiche, einschalten, ausschalten, koppelnGeraet, koppelnPerson,
    codeGeraet, codePerson, codeLesen, vonCavecast, hatEigenesDaten, blockiert, stoppen, loeschenImNetz, hinweisWeg,
    anzahl: () => ({ verlauf: store.daten.verlauf.length, archiv: store.daten.archiv.length })
  };
})();
