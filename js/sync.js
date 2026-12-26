// Geräte-Abgleich über Firebase (Firestore) mit Google-Anmeldung. Standardmäßig aus.
// Ohne eingeschalteten Abgleich geht keine Anfrage an Google: das Firebase-Paket wird erst geladen, wenn jemand den
// Abgleich einrichtet oder schon nutzt. Ein eigenes Firebase trägt man in js/firebase-config.js ein (Anleitung in der Hilfe).
//
// Jede Angabe (eine Einstellung, eine Übung, ein Verlaufseintrag …) hat einen Zeitstempel. Der jüngere Stand gewinnt,
// und ein Löschen ist ein Stand mit Zeitstempel („weg“). So kommt nichts zurück, was ein Gerät gelöscht hat.
// Ein Dokument je Konto: nutzer/{uid} = { v, gen, rev, geloescht?, daten }. daten = gzip-komprimiertes JSON {daten, t} (Bytes).
// Geschrieben wird nur in einer Transaktion mit Revisionsnummer: hat sich rev seit dem Lesen geändert, wird neu geholt und neu gemischt.
(function () {
  const SCHLUESSEL = 'cavefit.abgleich';
  const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
  const BALD = 5000;
  const GROESSE_MAX = 900 * 1024;
  // Diese Einstellungen gleichen sich ab. Gerätesachen (Töne, Lautstärke, Bildschirm an, Zählweise, Startbild, Ansagen,
  // Feuerwerk, YouTube, Erinnerungen) bleiben je Gerät.
  const PERSON = ['name', 'nameGefragt', 'dauer', 'ziel', 'pause', 'satzpause', 'erholung', 'maxUebungen', 'aufwaermen',
    'trainingsziel', 'trainingstage', 'umsetzen', 'favoriten', 'ignoriert', 'belastung', 'belastungGefragt', 'figur', 'meiden', 'takt'];
  const KONFLIKT = 'konflikt';

  let zustand = lade();
  let uhr = null, faellig = 0, laufend = null, nochmal = false, uebernimmt = false, gesperrt = false;
  let fb = null, ladung = null, vorschauWert = null;

  // Alte Kopplung über den Vermittler (Schlüssel „vermittler“/„profil“): verwerfen, die lokalen Daten bleiben
  function lade() {
    let z = null;
    try { z = JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch (e) { z = null; }
    if (!z || typeof z !== 'object') z = {};
    if (z.vermittler || z.profil) return { reg: {}, hinweis: 'alt' };
    z.reg = z.reg && typeof z.reg === 'object' ? z.reg : {};
    return z;
  }
  function merke() {
    if (gesperrt) return; // nach „Alles löschen“ darf nichts mehr geschrieben werden
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand)); } catch (e) { /* Speicher voll: beim nächsten Mal wieder */ }
    window.dispatchEvent(new Event('abgleich-stand'));
  }
  const an = () => !!(zustand.an && zustand.uid);
  // Im Testmodus (Kopie der Daten) ist der Abgleich pausiert: nichts geht ins Netz
  const testAn = () => !!(window.testmodus && window.testmodus.an());
  const konfiguriert = () => !!(window.CAVEFIT_FIREBASE && window.CAVEFIT_FIREBASE.config && window.CAVEFIT_FIREBASE.config.apiKey
    && window.CAVEFIT_FIREBASE.config.projectId);
  const nativ = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.nativePromise);

  // ---- Hilfen ----
  // Gleicher Inhalt = gleiche Zeichenkette, unabhängig von der Reihenfolge der Felder.
  const fest = x => Array.isArray(x) ? `[${x.map(fest).join(',')}]`
    : x && typeof x === 'object' ? `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + fest(x[k])).join(',')}}`
      : JSON.stringify(x);
  const zeit = t => Number.isFinite(t) && t >= 0 ? t : undefined;
  const revOf = d => (d && typeof d.rev === 'number' ? d.rev : 0);
  const zufallsGen = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('');

  // Stempel: die Uhr, aber nie kleiner als ein schon vergebener
  function stempel() {
    let hoechster = 0;
    for (const e of Object.values(zustand.reg)) if (e.t > hoechster) hoechster = e.t;
    return Math.max(Date.now(), hoechster + 1);
  }
  // Jede Angabe, die hochgeladen wird, braucht einen Stempel größer als 0 (sonst gilt sie beim anderen Gerät als „nichts“)
  function stempelFuellen() {
    for (const e of Object.values(zustand.reg)) if (!(e.t > 0)) e.t = stempel();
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
    const vorgaben = einheiten(store.vorgabe());
    let hochladen = false, geaendert = false;
    uebernimmt = true;
    try {
      alle.forEach(k => {
        const rt = zeit(fernStempel[k]);
        if (rt === undefined) {
          // Das andere Gerät kennt diese Angabe nicht: was hier steht, muss hoch
          if (jetztE.has(k)) hochladen = true;
          return;
        }
        const rv = fernE.has(k) ? fernE.get(k) : null;
        const lokal = zustand.reg[k] || { t: 0, v: jetztE.has(k) ? jetztE.get(k) : null };
        const lv = lokal.v, lt = lokal.t;
        if (rv === lv && rt === lt) return;
        // Beim Dazukommen (t:0): steht im Konto nur die Voreinstellung (z. B. von einem frischen Gerät), hier aber
        // etwas Eigenes, bleibt das Eigene
        if (lt === 0 && lv !== null && lv !== rv && vorgaben.has(k) && rv === vorgaben.get(k)) {
          zustand.reg[k] = { t: stempel(), v: lv };
          hochladen = true;
          return;
        }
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

  // ---- Firebase laden (erst, wenn der Abgleich eingerichtet wird oder schon an ist) ----
  async function laden() {
    if (fb) return fb;
    if (!konfiguriert()) throw new Error('ohneFirebase');
    if (!ladung) {
      ladung = (async () => {
        const [app, au, fs] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'),
          import(SDK + 'firebase-firestore-lite.js')]);
        const a = app.initializeApp(window.CAVEFIT_FIREBASE.config, 'cavefit');
        fb = { au, fs, auth: au.getAuth(a), db: fs.getFirestore(a) };
        return fb;
      })().catch(e => { ladung = null; throw e; });
    }
    return ladung;
  }
  // Wartet, bis die Anmeldung aus dem Speicher geprüft ist; ohne Anmeldung gibt es keine Anfrage
  async function bereit() {
    const f = await laden();
    await f.auth.authStateReady();
    return f;
  }
  const angemeldet = f => (f.auth.currentUser ? f.auth.currentUser.uid : null);
  // Fehler aus Firebase auf die Meldungen der Oberfläche abbilden
  function fehlerCode(e) {
    const bekannt = ['ohneFirebase', 'anmelden', 'verboten', 'netz', 'voll', 'gross', 'unlesbar', 'geloescht', 'kaputt', 'testmodus',
      'abgebrochen', 'anmeldung', 'appNeu', 'vorschau'];
    if (e && bekannt.includes(e.message)) return e.message;
    const c = (e && e.code) || '';
    if (c.includes('permission-denied')) return 'verboten';
    if (c.includes('unauthenticated')) return 'anmelden';
    if (c.includes('resource-exhausted')) return 'voll';
    return 'netz';
  }
  // Eine Anfrage an Firestore: ohne Anmeldung oder mit fremder Sitzung gar nicht erst senden
  async function anfrage(f, uid, tun) {
    if (angemeldet(f) !== uid) throw new Error('anmelden');
    return tun();
  }
  // Der Stand im Netz: gelesen als { daten, t } (Entpacken und Prüfen), sonst „unlesbar“
  async function lesen(doc) {
    if (!doc.daten || typeof doc.daten.toUint8Array !== 'function' || doc.v !== 1) throw new Error('unlesbar');
    let obj;
    try {
      const strom = new Blob([doc.daten.toUint8Array()]).stream().pipeThrough(new DecompressionStream('gzip'));
      obj = JSON.parse(await new Response(strom).text());
    } catch (e) { throw new Error('unlesbar'); }
    if (!obj || typeof obj.daten !== 'object' || !obj.daten || typeof obj.t !== 'object' || !obj.t) throw new Error('unlesbar');
    const geprueft = datenPruefen(JSON.stringify({ app: 'cavefit', daten: obj.daten }));
    if (!geprueft.ok) throw new Error('unlesbar');
    return { daten: geprueft.daten, t: obj.t };
  }
  async function packe(obj, f) {
    const strom = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(strom).arrayBuffer());
    if (bytes.length > GROESSE_MAX) throw new Error('gross');
    return f.fs.Bytes.fromUint8Array(bytes);
  }

  // Abgleich aus: Stand im Konto bleibt, lokale Daten bleiben. Löschmarke geht nie hoch, ohne dass der Abgleich aktiv war.
  function geloescht() {
    clearTimeout(uhr); uhr = null;
    zustand = { uid: zustand.uid, mail: zustand.mail, reg: {}, hinweis: 'geloescht' };
    merke();
    return 'geloescht';
  }

  // Ein Abgleich: holen, einarbeiten, nur bei eigener Änderung hochladen. „sofort“: auch wenn gerade etwas offen ist
  async function einmal(sofort) {
    if (store.kaputt) throw new Error('kaputt');
    if (gesperrt) throw new Error('kaputt');
    const f = await bereit();
    const uid = zustand.uid;
    if (!an() || angemeldet(f) !== uid) throw new Error('anmelden');
    for (let versuch = 0; ; versuch++) {
      const ref = f.fs.doc(f.db, 'nutzer', uid);
      const snap = await anfrage(f, uid, () => f.fs.getDoc(ref));
      const doc = snap.exists() ? snap.data() : null;
      if (!zustand.neu && (!doc || doc.geloescht === true || doc.gen !== zustand.gen)) return geloescht();
      if (zustand.neu && doc && !doc.geloescht) zustand.gen = doc.gen; // Konto hat seit dem Einschalten schon einen Stand
      const fern = doc && !doc.geloescht ? await lesen(doc) : null;
      if (!sofort && blockiert()) return 'blockiert';
      let hochladen = !!zustand.dirty || !!zustand.neu;
      if (fern) {
        const r = mische(fern.daten, fern.t);
        hochladen = hochladen || r.hochladen;
        if (r.geaendert) {
          if (typeof erinnerungPlanen === 'function') erinnerungPlanen();
          if (typeof zeichne === 'function') zeichne();
        }
      }
      if (!hochladen) { zustand.ok = Date.now(); zustand.neu = false; merke(); return 'ok'; }
      // Ab hier ohne await bis zum Bau des Dokuments: Stand und Stempel passen zusammen
      stempelFuellen();
      const dok = { daten: ausZustand(), t: Object.fromEntries(Object.entries(zustand.reg).map(([k, e]) => [k, e.t])) };
      zustand.dirty = false; // was ab jetzt dazukommt, setzt die Marke neu
      const bytes = await packe(dok, f).catch(e => { zustand.dirty = true; throw e; });
      try {
        await f.fs.runTransaction(f.db, async tx => {
          const s = await tx.get(ref);
          const cur = s.exists() ? s.data() : null;
          if (revOf(cur) !== revOf(doc) || (cur && cur.gen) !== (doc && doc.gen)) throw new Error(KONFLIKT);
          tx.set(ref, { v: 1, gen: zustand.gen, rev: revOf(doc) + 1, daten: bytes });
        });
      } catch (e) {
        zustand.dirty = true;
        if (e.message === KONFLIKT && versuch < 2) { merke(); continue; } // neu holen und neu mischen
        throw e.message === KONFLIKT ? new Error('netz') : e;
      }
      zustand.neu = false;
      zustand.ok = Date.now();
      merke();
      return 'ok';
    }
  }

  function abgleiche() {
    if (!an() || testAn() || store.kaputt || gesperrt) return Promise.resolve(false);
    if (laufend) { nochmal = true; return laufend; }
    clearTimeout(uhr); uhr = null;
    return laufend = einmal(false)
      .then(ergebnis => {
        zustand.fehler = '';
        if (ergebnis === 'blockiert') plane(15000);
        return true;
      }, e => {
        zustand.fehler = fehlerCode(e);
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

  // ---- Einrichten: Schritt 1 lädt Firebase (aus einem Klick), Schritt 2 meldet an, Schritt 3 zeigt, was zusammengeführt wird ----
  async function einrichten() {
    if (testAn()) return 'testmodus';
    if (!konfiguriert()) return 'ohneFirebase';
    try { await laden(); return ''; } catch (e) { return fehlerCode(e); }
  }
  // Anmelden direkt aus dem Klick (sonst blockiert der Browser das Anmelde-Fenster)
  async function anmelden() {
    if (testAn()) return 'testmodus';
    try {
      const f = await laden();
      if (nativ()) {
        // App 1.0 hat noch keine Anmeldung
        if (/CAVEfit-Android\/1\.0\b/.test(navigator.userAgent)) return 'appNeu';
        let r;
        try {
          r = await window.Capacitor.nativePromise('CaveLogin', 'anmelden', { clientId: window.CAVEFIT_FIREBASE.webClientId });
        } catch (e) {
          if (e && e.code === 'abgebrochen') return 'anmelden';
          if (e && (e.code === 'UNIMPLEMENTED' || /unable to find plugin|not implemented/i.test(e.message || ''))) return 'appNeu';
          console.error(e);
          return 'anmeldung';
        }
        await f.au.signInWithCredential(f.auth, f.au.GoogleAuthProvider.credential(r.idToken));
      } else {
        const anbieter = new f.au.GoogleAuthProvider();
        anbieter.setCustomParameters({ prompt: 'select_account' });
        await f.au.signInWithPopup(f.auth, anbieter);
      }
      return '';
    } catch (e) {
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return 'anmelden';
      if (e && e.code === 'auth/network-request-failed') return 'netz';
      if (e && e.message === 'netz') return 'netz';
      if (e && e.message === 'ohneFirebase') return 'ohneFirebase';
      console.error(e);
      return 'anmeldung';
    }
  }
  // Schritt 3: liest das Konto (ändert nichts) und zeigt, was zusammengeführt wird. Liefert { fehler } oder die Vorschau.
  async function vorschauen() {
    try {
      if (testAn()) throw new Error('testmodus');
      if (store.kaputt) throw new Error('kaputt');
      const f = await bereit();
      const uid = angemeldet(f);
      if (!uid) throw new Error('anmelden');
      const ref = f.fs.doc(f.db, 'nutzer', uid);
      const snap = await anfrage(f, uid, () => f.fs.getDoc(ref));
      const doc = snap.exists() ? snap.data() : null;
      const konto = doc && !doc.geloescht ? await lesen(doc) : null;
      const zaehle = d => ({ verlauf: (d.verlauf || []).length, archiv: (d.archiv || []).length });
      vorschauWert = { uid, gen: konto ? doc.gen : null, mail: f.auth.currentUser.email || '', neuAnfang: !konto };
      return {
        mail: vorschauWert.mail,
        lokal: zaehle(store.daten),
        konto: konto ? zaehle(konto.daten) : null,
        anderes: !!(zustand.uid && zustand.uid !== uid)
      };
    } catch (e) {
      return { fehler: fehlerCode(e) };
    }
  }
  // Schritt 4: einschalten, nach der Bestätigung. Der Abgleich gilt erst als an, wenn der erste Abgleich geklappt hat.
  async function einschalten() {
    try { return await einschaltenJetzt(); } catch (e) { return fehlerCode(e); }
  }
  async function einschaltenJetzt() {
    if (testAn()) return 'testmodus';
    if (store.kaputt) return 'kaputt';
    const f = await bereit();
    const uid = angemeldet(f);
    if (!uid || !vorschauWert || vorschauWert.uid !== uid) return 'vorschau';
    const v = vorschauWert;
    vorschauWert = null;
    const vorher = { uid: zustand.uid, mail: zustand.mail, an: zustand.an, gen: zustand.gen, reg: zustand.reg, neu: zustand.neu };
    const lokal = einheiten(store.daten);
    zustand.reg = {};
    if (v.neuAnfang) {
      // Kein Stand im Konto: alles, was hier ist, ist neu und bekommt jetzt einen Stempel
      zustand.gen = zufallsGen();
      zustand.neu = true;
      const t = stempel();
      lokal.forEach((val, k) => { zustand.reg[k] = { t, v: val }; });
    } else {
      // Stand im Konto: was hier steht, hat den ältesten Stempel, das Konto gewinnt bei Konflikten
      zustand.gen = v.gen;
      zustand.neu = false;
      lokal.forEach((val, k) => { zustand.reg[k] = { t: 0, v: val }; });
    }
    zustand.uid = uid;
    zustand.mail = v.mail;
    zustand.an = true;
    zustand.dirty = false;
    zustand.hinweis = '';
    zustand.fehler = '';
    merke();
    try {
      if (await einmal(true) === 'geloescht') return 'geloescht';
    } catch (e) {
      Object.assign(zustand, { uid: vorher.uid, mail: vorher.mail, an: false, gen: vorher.gen, reg: vorher.reg, neu: vorher.neu });
      merke();
      return fehlerCode(e);
    }
    zustand.fehler = '';
    merke();
    plane(BALD);
    return '';
  }
  // Abmelden: der Abgleich bleibt aus, lokale Daten bleiben, der Stand im Konto bleibt
  async function abmelden() {
    if (fb) { try { await fb.au.signOut(fb.auth); } catch (e) { /* schon abgemeldet */ } }
  }
  // Abgleich aus: Stand im Konto bleibt. Für später merkt sich das Gerät das Konto.
  async function ausschalten() {
    if (laufend) await laufend; // ein laufender Abgleich rechnet noch mit dem bisherigen Stand
    clearTimeout(uhr); uhr = null;
    zustand = { uid: zustand.uid, mail: zustand.mail, reg: {} };
    merke();
    await abmelden();
  }

  // ---- Alles löschen ----
  // Stoppt jedes Schreiben (auch geplante Abgleiche und andere Fenster), bevor gelöscht wird
  function stoppen() {
    if (testAn()) return;
    gesperrt = true;
    clearTimeout(uhr); uhr = null;
  }
  // Löschmarke im Konto: ersetzt den Stand, bekommt eine neue Kennung für den Neuanfang. Andere Geräte schalten ab.
  async function loeschenImNetz() {
    if (!an() || testAn()) return '';
    stoppen();
    if (laufend) await laufend; // ein laufender Abgleich darf die Marke nicht mehr überschreiben
    try {
      const f = await bereit();
      const uid = zustand.uid;
      const ref = f.fs.doc(f.db, 'nutzer', uid);
      const neu = zufallsGen();
      await anfrage(f, uid, () => f.fs.runTransaction(f.db, async tx => {
        const s = await tx.get(ref);
        const cur = s.exists() ? s.data() : null;
        tx.set(ref, { v: 1, geloescht: true, gen: neu, rev: revOf(cur) + 1 });
      }));
      return '';
    } catch (e) { weiter(); return fehlerCode(e); }
  }
  function weiter() { gesperrt = false; plane(BALD); }
  // Ein anderes Fenster hat den Abgleich gelöscht: hier auch sofort aus
  window.addEventListener('storage', e => { if (e.key === SCHLUESSEL && e.newValue === null) stoppen(); });
  function hinweisWeg() { zustand.hinweis = ''; merke(); }

  // Eingeschaltet, aber die Daten fehlen oder sind beschädigt: das sind keine Löschungen. Alles gilt als „ganz alt“ (wie
  // beim Dazukommen), der Stand aus dem Konto gewinnt, und ein leerer Stand wird nie hochgeladen.
  const datenFehlen = () => { try { return localStorage.getItem('cavefit.daten') === null; } catch (e) { return true; } };
  if (an() && !testAn() && (store.kaputt || datenFehlen())) {
    zustand.reg = {}; zustand.neu = false; zustand.dirty = false;
    einheiten(store.daten).forEach((v, k) => { zustand.reg[k] = { t: 0, v }; });
    merke();
  }

  // ---- Auslöser ----
  window.addEventListener('gesichert', erfasse);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') abgleiche(); });
  window.addEventListener('online', () => { abgleiche(); });
  if (an()) plane(1500);

  window.abgleich = {
    an, konfiguriert, stand: () => zustand, einrichten, anmelden, vorschauen, einschalten, abmelden, ausschalten,
    abgleiche, loeschenImNetz, stoppen, hinweisWeg, nativ,
    anzahl: () => ({ verlauf: store.daten.verlauf.length, archiv: store.daten.archiv.length })
  };
})();
