// Alle Daten bleiben auf diesem Gerät (Browser-Speicher, Schlüssel „cavefit.daten“). Kein Konto, nichts wird hochgeladen.
(function () {
  const SCHLUESSEL = 'cavefit.daten';
  const vorgabe = () => ({
    einstellungen: { dauer: 10, ziel: 3, trainingstage: [0, 2, 4], pause: 10, zaehlweise: 'tippen', aufwaermen: true,
      ton: true, wach: true, startbild: true, figur: 'frau', meiden: [] },
    verlauf: [],    // { datum, einheit, sekunden, stimmung, urteil, uebungen: [{ id, wert }] }
    plan: {},       // Tag 0 (Montag) bis 6 (Sonntag): { art: 'ue' | 'video', video, liste: [{ id, wert, pause, runden }] }
    eigene: [],     // { id, name, art, artText, notiz }
    befinden: { datum: '', werte: {} },
    stufen: {}      // Übungs-id: 0 leicht, 1 normal, 2 schwer
  });
  let daten = vorgabe();
  try {
    const gespeichert = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (gespeichert && typeof gespeichert === 'object') {
      daten = Object.assign(vorgabe(), gespeichert);
      daten.einstellungen = Object.assign(vorgabe().einstellungen, gespeichert.einstellungen || {});
    }
  } catch (e) { /* kein Speicher oder beschädigt: mit Vorgaben starten */ }

  window.store = {
    daten,
    sichern() {
      try { localStorage.setItem(SCHLUESSEL, JSON.stringify(store.daten)); } catch (e) { /* Speicher voll oder gesperrt */ }
    },
    vorgabe
  };
})();
