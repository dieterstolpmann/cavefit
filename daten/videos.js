// Mitgelieferte Videos zum Mitmachen (nur deutschsprachig). Eigene und ausgeblendete liegen im Speicher, siehe js/videowahl.js.
// sek = Länge in Sekunden. ort: stehen | sitzen | matte. belastung und zonen: Schlüssel aus daten/uebungen.js.
// belastung ist aus automatischen Untertiteln und Kapiteln abgeleitet, nicht angesehen: kann unvollständig sein.
const VIDEO_STAND = '2026-12-26';
const VIDEO_GRUPPEN = ['Fitness', 'Yoga', 'Dehnen'];
const V = (id, g, titel, kanal, sek, ort, niveau, kurz, belastung, zonen, braucht) =>
  ({ id, g, titel, kanal, sek, ort, niveau, kurz, belastung: belastung ? belastung.split(' ') : [], zonen: zonen.split(' '), braucht: braucht || '', link: 'https://www.youtube.com/watch?v=' + id });

const VIDEOS = [
  // ---------- Fitness ----------
  V('0uitVoG33dc', 0, 'Fitness-Starter im Stehen', 'Gabi Fastner', 648, 'stehen', 'leicht', 'Ruhiger Start in den Tag: Gelenke bewegen, leicht kräftigen.', 'fuss einbein hocke', 'schultern ruecken oberschenkel waden knie'),
  V('cZ6jsJsN6B4', 0, 'Figurtraining im Stehen', 'Gabi Fastner', 866, 'stehen', 'leicht', 'Ganzer Körper in kurzer Zeit, ohne Geräte.', 'einbein hocke', 'arme schultern ruecken bauch oberschenkel knie'),
  V('mQ0iHhZnCEA', 0, 'Ganzkörper-Kräftigung im Stehen', 'Gabi Fastner', 1189, 'stehen', 'mittel', 'Arme, Beine, Bauch, Rücken und Brust, alles im Stehen.', 'hocke', 'arme schultern ruecken bauch oberschenkel knie'),
  V('HT7FWoxi6hc', 0, 'Bauch und Rücken im Stehen', 'Gabi Fastner', 928, 'stehen', 'leicht', 'Körpermitte trainieren ohne Matte.', 'einbein hocke', 'bauch ruecken knie'),
  V('fXiUQtkJbes', 0, 'Ganzkörper im Stehen', 'Vibility Sports', 755, 'stehen', 'leicht', 'Kurzes Aufwärmen, dann Übungen für alle ohne Geräte.', 'einbein hocke', 'huefte oberschenkel ruecken arme knie'),
  V('aQyQkxPCfbg', 0, 'Ganzkörper für Anfänger', 'Ergotopia', 699, 'matte', 'leicht', 'Halbe Kniebeuge, Wandliegestütz, Käfer, Brücke und mehr.', 'knien haende fuss einbein hocke', 'arme schultern ruecken bauch huefte knie oberschenkel', 'Matte, Wand'),
  V('1SjHvjjpW90', 0, 'Bauch und Rücken auf der Matte', 'Ergotopia', 683, 'matte', 'mittel', 'Stütz, Rückenstrecker, Seitstütz und weitere Rumpfübungen.', 'knien haende', 'bauch ruecken schultern knie arme', 'Matte'),
  V('IaiRVa02CeQ', 0, 'Beine und Po ohne Springen', 'Ergotopia', 674, 'matte', 'mittel', 'Im Stand und auf der Matte, mit Kniebeugen und Ausfallschritten.', 'knien haende fuss einbein hocke', 'huefte knie oberschenkel', 'Matte'),
  V('wAuCNeMJEmo', 0, 'Arme, Schultern, Rücken im Sitzen', 'Ergotopia', 598, 'sitzen', 'leicht', 'Komplett auf dem Stuhl, mit kleinen Gewichten.', 'haende', 'arme schultern ruecken', 'Stuhl, Kurzhanteln'),
  V('5evFxe4iqJA', 0, 'Arme kräftigen', 'Ergotopia', 684, 'stehen', 'leicht', 'Curls, Schulterdrücken, Rudern und Trizeps.', 'haende fuss', 'arme schultern knie', 'Wasserflaschen oder Hanteln'),

  // ---------- Yoga ----------
  V('AtQIr3QX4pY', 1, 'Yoga am Abend', 'Mady Morrison', 969, 'matte', 'leicht', 'Sanft im Sitzen und Liegen, zum Runterkommen.', '', 'nacken schultern ruecken huefte', 'Matte'),
  V('r-Y0hXl6JFI', 1, 'Yoga auf dem Stuhl', 'Angelika Pauw', 1029, 'sitzen', 'leicht', 'Ganze Einheit auf dem Stuhl.', '', 'nacken schultern ruecken huefte', 'Stuhl'),
  V('6CxOSicx_Wc', 1, 'Yoga für Schulter und Nacken', 'Mady Morrison', 686, 'sitzen', 'leicht', 'Im Sitzen, auf dem Boden oder auf einem Stuhl.', '', 'nacken schultern'),
  V('ACxnaCpUeZo', 1, 'Yoga-Pause im Stehen', 'Mady Morrison', 765, 'stehen', 'leicht', 'Ohne Matte und ohne Hände am Boden.', 'fuss einbein hocke', 'ruecken schultern huefte oberschenkel knie'),
  V('s6Jazu4oXls', 1, 'Yoga am Morgen (kurz)', 'Mady Morrison', 689, 'matte', 'leicht', 'Den ganzen Körper dehnen und mobilisieren.', 'knien haende fuss', 'ruecken schultern huefte oberschenkel knie arme', 'Matte'),
  V('ENu3OLlnP34', 1, 'Sanfte Morgenroutine', 'Mady Morrison', 971, 'matte', 'leicht', 'Ausgleichend und aktivierend, mit herabschauendem Hund.', 'knien haende fuss', 'ruecken schultern huefte oberschenkel waden knie arme', 'Matte'),
  V('Hwjqpbh7gYo', 1, 'Rücken-Yoga', 'Mady Morrison', 956, 'matte', 'leicht', 'Gegen Verspannungen, mit Katze-Kuh und liegender Drehung.', 'knien haende', 'ruecken schultern nacken knie', 'Matte'),

  // ---------- Dehnen ----------
  V('dKVKdvnStQM', 2, 'Nackenverspannungen lösen', 'Gabi Fastner', 985, 'stehen', 'leicht', 'Sanfte Bewegungen für Nacken und Schultern.', '', 'nacken schultern ruecken'),
  V('HGu2wH7oqIk', 2, 'Ganzer Körper dehnen', 'Ergotopia', 689, 'matte', 'leicht', 'Zum Ausklingen nach dem Training.', 'knien haende einbein', 'ruecken huefte oberschenkel waden knie', 'Matte')
];
