// Erinnerungen an die Trainingstage, nur in der Android-App. Alles wird auf dem Handy geplant, es gibt keinen Server.
// Bei jedem Öffnen und nach jeder Änderung wird neu geplant; wer heute schon dabei war, wird heute nicht erinnert.
const ERINNERUNG = 'cavefit.erinnerung', ERINNERUNG_PLAN = 'cavefit.erinnerungPlan'; // nur für dieses Gerät
const ERINNERN_TAGE = 60; // so weit im Voraus, damit es auch nach längerer Pause noch erinnert
const meldePlugin = (methode, daten) => window.Capacitor.nativePromise('LocalNotifications', methode, daten || {});

function erinnerungLesen() {
  let e = null;
  try { e = JSON.parse(localStorage.getItem(ERINNERUNG)); } catch (f) { /* Vorgabe */ }
  return Object.assign({ an: false, zeit: '08:00' }, e || {});
}
function erinnerungMerken(teil) {
  try { localStorage.setItem(ERINNERUNG, JSON.stringify(Object.assign(erinnerungLesen(), teil))); } catch (f) { /* Speicher voll */ }
}
// Was wann gemeldet wird (reine Rechnung, jetzt wird mitgegeben)
function erinnerungPlan(jetzt, einst, trainingstage, heuteSchon, genau) {
  if (!einst.an || !/^\d\d:\d\d$/.test(einst.zeit)) return [];
  const [stunde, minute] = einst.zeit.split(':').map(Number);
  const texte = ['Heute ist Trainingstag. Zehn Minuten reichen.', 'Kurz bewegen? Deine Übungen warten.', 'Dein Körper freut sich über ein paar Minuten.', 'Zeit für dich. Los geht’s.'];
  const liste = [];
  for (let i = 0; i < ERINNERN_TAGE; i++) {
    const wann = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i, stunde, minute);
    if (wann <= jetzt || (i === 0 && heuteSchon) || !trainingstage.includes((wann.getDay() + 6) % 7)) continue;
    liste.push({ id: 1000 + i, title: 'CAVEfit', body: texte[wann.getDate() % texte.length], channelId: 'training',
      schedule: { at: wann.toISOString(), allowWhileIdle: true }, isExactNotification: !!genau });
  }
  return liste;
}

let erinnerungUhr = 0, erinnerungLaeuft = false, erinnerungNochmal = false, erinnerungStand = '';
let erinnerungAus = false; // nach „Alles löschen“ nichts mehr planen
async function erinnerungAnhalten() {
  erinnerungAus = true;
  clearTimeout(erinnerungUhr);
  erinnerungNochmal = false;
  for (let i = 0; i < 50 && erinnerungLaeuft; i++) await new Promise(r => setTimeout(r, 100));
}
function erinnerungPlanen() {
  if (erinnerungAus) return;
  // Im Testmodus bleiben die geplanten Erinnerungen die der echten Daten, also wird hier nichts umgeplant
  if (!huelleDa() || (window.testmodus && testmodus.an())) return;
  clearTimeout(erinnerungUhr);
  erinnerungUhr = setTimeout(erinnerungArbeiten, 1500);
}
async function erinnerungArbeiten() {
  if (erinnerungLaeuft) { erinnerungNochmal = true; return; }
  erinnerungLaeuft = true;
  try {
    const einst = erinnerungLesen();
    // genaue Wecker nur, wenn Android sie ohne Rückfrage erlaubt (sonst öffnete sich beim Planen eine Einstellungsseite)
    const genau = await meldePlugin('checkExactNotificationSetting').then(a => a.exact_alarm === 'granted', () => false);
    const liste = erinnerungPlan(new Date(), einst, E().trainingstage, S().verlauf.some(x => x.datum === heuteISO()), genau);
    const merk = JSON.stringify(liste);
    if (merk !== localStorage.getItem(ERINNERUNG_PLAN)) {
      const offen = ((await meldePlugin('getPending')).notifications || []).filter(n => n.id >= 1000 && n.id < 1000 + ERINNERN_TAGE);
      if (offen.length) await meldePlugin('cancel', { notifications: offen.map(n => ({ id: n.id })) });
      if (liste.length) {
        await meldePlugin('createChannel', { id: 'training', name: 'Trainingstage', importance: 4, visibility: 1, vibration: true });
        await meldePlugin('schedule', { notifications: liste });
      }
      localStorage.setItem(ERINNERUNG_PLAN, merk);
    }
  } catch (f) {
    console.warn('Erinnerungen', f);
    localStorage.removeItem(ERINNERUNG_PLAN);
  } finally {
    erinnerungLaeuft = false;
    if (erinnerungNochmal) { erinnerungNochmal = false; erinnerungPlanen(); }
  }
}
async function erinnerungErlaubnis(fragen) {
  let p = await meldePlugin('checkPermissions');
  if (fragen && p.display !== 'granted') p = await meldePlugin('requestPermissions');
  return p.display === 'granted';
}
async function erinnerungSchalten(an) {
  erinnerungStand = '';
  try {
    if (an && !await erinnerungErlaubnis(true)) {
      erinnerungStand = 'Android erlaubt CAVEfit keine Mitteilungen. Du kannst das in den Einstellungen des Handys unter „Apps“ ändern.';
      an = false;
    }
  } catch (f) {
    erinnerungStand = 'Erinnerungen ließen sich nicht einschalten.';
    an = false;
  }
  erinnerungMerken({ an });
  erinnerungPlanen();
  zeichne();
}
async function erinnerungProbe() {
  try {
    if (!await erinnerungErlaubnis(true)) throw new Error('keine Erlaubnis');
    await meldePlugin('createChannel', { id: 'training', name: 'Trainingstage', importance: 4, visibility: 1, vibration: true });
    await meldePlugin('schedule', { notifications: [{ id: 999, title: 'CAVEfit', body: 'So sieht deine Erinnerung aus.', channelId: 'training', isExactNotification: false }] });
    erinnerungStand = 'Die Probe ist oben bei den Mitteilungen.';
  } catch (f) { erinnerungStand = 'Die Probe ging nicht. Bitte erlaube CAVEfit Mitteilungen.'; }
  zeichne();
}
function erinnerungAbschnitt() {
  if (!huelleDa()) return '';
  const e = erinnerungLesen();
  return ab('Erinnerungen') + karte('<label class="zeile"><span class="m"><b>An Trainingstagen erinnern</b><small>Nicht, wenn du an dem Tag schon dabei warst</small></span>'
    + '<input type="checkbox" class="schalter" data-erinnern="an"' + (e.an ? ' checked' : '') + '></label>'
    + (e.an ? '<label class="zeile"><span class="m"><b>Uhrzeit</b><small>Die Tage wählst du unter Einstellungen, „Trainingstage“</small></span><input type="time" class="eingabe kurz" data-erinnern="zeit" value="' + e.zeit + '"></label>'
      + '<div class="text"><button type="button" class="neben" data-a="erinnerung-probe">Probe-Erinnerung</button></div>' : '')
    + (erinnerungStand ? text('<p role="status">' + erinnerungStand + '</p>') : ''));
}

document.addEventListener('change', e => {
  const art = e.target.dataset && e.target.dataset.erinnern;
  if (art === 'an') erinnerungSchalten(e.target.checked);
  if (art === 'zeit' && e.target.value) { erinnerungMerken({ zeit: e.target.value }); erinnerungPlanen(); }
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-a="erinnerung-probe"]')) return void erinnerungProbe();
  erinnerungPlanen();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') erinnerungPlanen(); });
window.addEventListener('load', erinnerungPlanen);
