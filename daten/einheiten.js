// Fertige Programme mit fester Dauer. Jede Liste: [Übungs-id, Wert (Sekunden oder Wiederholungen), Pause zwischen den Durchgängen (s), Durchgänge].
// Die App füllt die Zeit: passt eine Übung nicht mehr hinein, kommt sie nicht dran; ist die Liste zu kurz, wird sie wiederholt.
const EINHEITEN = [
  { id: 'min5', minuten: 5, name: 'Kurze Rückenpause', text: 'Sanft für Rücken und Haltung.',
    liste: [['katze', 60, 0, 1], ['superman', 8, 20, 2], ['kind', 30, 10, 1], ['bruecke', 10, 20, 2], ['dehn-ruecken', 30, 10, 1]] },
  { id: 'min10', minuten: 10, name: 'Sanft in den Tag', text: 'Nacken, Schultern und Rücken wach machen.',
    liste: [['nacken', 30, 10, 1], ['katze', 60, 0, 1], ['armkreisen', 30, 10, 1], ['kniebeuge', 10, 30, 2], ['plank', 20, 30, 2],
      ['hampelmann', 40, 20, 1], ['wandsitzen', 20, 20, 1], ['dehn-schulter', 30, 10, 1], ['dehn-brust', 30, 10, 1]] },
  { id: 'min15', minuten: 15, name: 'Yoga am Abend', text: 'Ruhig werden, Beweglichkeit und Atem.',
    liste: [['katze', 60, 0, 1], ['hund', 30, 10, 1], ['kind', 30, 10, 1], ['baum', 20, 10, 2], ['dehn-hinten', 30, 10, 2],
      ['dehn-po', 30, 10, 2], ['dehn-seite', 30, 10, 2], ['dehn-schulter', 30, 10, 1], ['atmen', 60, 0, 1]] },
  { id: 'min20', minuten: 20, name: 'Ganz in Bewegung', text: 'Etwas mehr Kraft und Kreislauf, mit Pausen.',
    liste: [['marschieren', 60, 0, 1], ['hampelmann', 40, 20, 2], ['kniebeuge', 10, 30, 3], ['liegestuetz', 8, 30, 3], ['plank', 20, 30, 3],
      ['treppe', 10, 30, 2], ['boxen', 40, 20, 2], ['bruecke', 10, 20, 2], ['ausfallschritt', 10, 20, 2], ['dehn-vorne', 30, 10, 2]] }
];
