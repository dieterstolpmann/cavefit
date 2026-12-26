// Jede gespeicherte Änderung wird oben kurz gemeldet und lässt sich zurücknehmen, damit nichts unbemerkt
// verstellt wird. Reines Auswählen (welche Liste heute dran ist, zuletzt geöffnetes Video) zählt nicht.
(() => {
  // was sich ändert, ohne dass es eine Meldung braucht
  const vergleich = roh => {
    const d = JSON.parse(roh);
    delete d.folgeWahl; delete d.videoTag; delete d.werteSnap;
    // Zählweise und Takt stellt man sichtbar in der Übung um
    delete d.einstellungen.zaehlart;
    Object.entries(d.anpassung || {}).forEach(([id, a]) => { delete a.takt; if (!Object.keys(a).length) delete d.anpassung[id]; });
    return d;
  };
  let letzter = JSON.stringify(S()), bedient = false, gemerkt = false, feld = '', taste = '', uhr = 0, offen = null;
  // Solange „Rückgängig“ angeboten wird, mischt der Geräte-Abgleich nicht ein (sonst würde der Rücksprung ihn überschreiben)
  window.meldungOffen = () => !!offen;

  // Nur was gerade angetippt wurde, wird gemeldet, nicht was die App von selbst speichert.
  ['click', 'change', 'pointerup', 'keydown', 'submit'].forEach(art => document.addEventListener(art, e => {
    bedient = true;
    const zeile = e.target.closest && e.target.closest('.zeile');
    const titel = zeile && zeile.querySelector('b');
    if (art === 'click' || art === 'change') {
      feld = titel ? titel.textContent : '';
      const knopf = e.target.closest && e.target.closest('[aria-label]');
      taste = knopf ? knopf.getAttribute('aria-label') : '';
    }
    setTimeout(() => { bedient = false; }, 0);
  }, true));

  const sichern = store.sichern;
  store.sichern = () => {
    sichern();
    const warBedient = bedient;
    if (gemerkt) return;
    gemerkt = true;
    const ohne = window.ohneMeldung;
    window.ohneMeldung = false;
    queueMicrotask(() => {
      gemerkt = false;
      const vorher = letzter;
      letzter = JSON.stringify(S());
      if (!warBedient || ohne) return;
      const alt = vergleich(vorher), neu = vergleich(letzter);
      if (JSON.stringify(alt) !== JSON.stringify(neu)) zeigen(beschreibe(alt, neu), vorher);
    });
  };

  function beschreibe(alt, neu) {
    const name = id => { const u = ueber(id); return u ? '„' + u.name + '“' : 'Übung'; };
    const dazu = (a, b) => (b || []).filter(x => !(a || []).includes(x));
    const anders = k => JSON.stringify(alt[k]) !== JSON.stringify(neu[k]);
    const e1 = alt.einstellungen, e2 = neu.einstellungen;
    let x;
    // die Fragen beim ersten Start sind keine versehentliche Änderung
    if ((!e1.nameGefragt && e2.nameGefragt) || (!e1.belastungGefragt && e2.belastungGefragt)) return '';
    if (neu.verlauf.length > alt.verlauf.length) {
      const da = new Set(alt.verlauf.map(e => e.id)), dazu = neu.verlauf.filter(e => !da.has(e.id));
      return dazu.length === 1 ? 'Eingetragen: ' + dazu[0].einheit.replace(/^Zwischendurch: /, '') : 'Einheit eingetragen';
    }
    if (neu.verlauf.length < alt.verlauf.length) return 'Aus dem Verlauf genommen';
    if ((x = dazu(e1.ignoriert, e2.ignoriert)).length) return name(x[0]) + ' kommt künftig nicht mehr';
    if ((x = dazu(e2.ignoriert, e1.ignoriert)).length) return name(x[0]) + ' wird wieder verwendet';
    if ((x = dazu(e1.favoriten, e2.favoriten)).length) return name(x[0]) + ' als Favorit gemerkt';
    if ((x = dazu(e2.favoriten, e1.favoriten)).length) return name(x[0]) + ' ist kein Favorit mehr';
    if (anders('anpassung') || anders('stufen')) {
      const je = (d, id) => JSON.stringify([(d.anpassung || {})[id], (d.stufen || {})[id]]);
      const ids = [...new Set([alt, neu].flatMap(d => [...Object.keys(d.anpassung || {}), ...Object.keys(d.stufen || {})]))].filter(id => je(alt, id) !== je(neu, id));
      const wie = { Einfacher: ': ab dem nächsten Mal leichter', Schwieriger: ': ab dem nächsten Mal schwerer' }[taste] || ' angepasst';
      return ids.length === 1 ? name(ids[0]) + wie : 'Übungswerte geändert';
    }
    if (anders('folgen')) {
      const a = (alt.folgen || []).map(f => f.id), b = (neu.folgen || []).map(f => f.id);
      return b.length > a.length ? 'Sequenz angelegt' : b.length < a.length ? 'Sequenz gelöscht' : a.join() !== b.join() ? 'Reihenfolge der Sequenzen geändert' : 'Sequenz geändert';
    }
    if (anders('verlauf')) return 'Eintrag geändert';
    if (anders('tour')) return 'Vorgabe geändert';
    if (anders('plan')) return 'Wochenplan geändert';
    if (anders('befinden')) return 'Befinden geändert';
    if (anders('einmal')) return 'Dauer für heute geändert';
    if (anders('heuteWeg')) return 'Für heute geändert';
    if (anders('videoWeg') || anders('videoEigene')) return 'Videoliste geändert';
    if (anders('eigene')) return 'Eigene Übungen geändert';
    return feld ? '„' + feld + '“ geändert' : 'Geändert';
  }

  function weg() {
    clearTimeout(uhr);
    if (offen) offen.kasten.remove();
    offen = null;
  }
  function zeigen(text, vorher) {
    if (!text) return;
    // beim Ziehen eines Reglers zählt der Stand von vor dem ersten Schritt
    if (offen && offen.text === text && Date.now() - offen.seit < 1500) vorher = offen.vorher;
    weg();
    const kasten = document.createElement('div');
    kasten.className = 'meldung';
    kasten.setAttribute('role', 'status');
    const zeile = document.createElement('span'), knopf = document.createElement('button');
    zeile.textContent = text;
    knopf.type = 'button';
    knopf.textContent = 'Rückgängig';
    knopf.addEventListener('click', () => zuruecknehmen(vorher));
    kasten.append(zeile, knopf);
    document.body.appendChild(kasten);
    offen = { kasten, text, vorher, seit: Date.now() };
    uhr = setTimeout(weg, 5000);
  }
  function zuruecknehmen(vorher) {
    weg();
    store.daten = JSON.parse(vorher);
    sichern();
    letzter = vorher;
    if (lauf && lauf.fertig) {
      // nur was wieder dabei ist: Ausblenden abbrechen; nur was wieder wie am Anfang ist, gilt nicht mehr als angepasst
      Object.keys(lauf.streich).forEach(id => { if (!ignoriert(id)) { clearTimeout(lauf.streich[id]); delete lauf.weg[id]; } });
      Object.keys(lauf.anfang).forEach(id => { if (stufeStand(id) === lauf.anfang[id]) delete lauf.einzeln[id]; });
      fertigZeigen();
    } else if (!lauf) zeichne();
  }
})();
