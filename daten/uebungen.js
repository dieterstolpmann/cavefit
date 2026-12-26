// Übungen (nur Deutsch). id = Name der Bilddatei: img/uebungen/<id>-<figur>.jpg
// Art: zeit, halten, zaehlen, intervall, atem. "Seitenwechsel" steht in artText und setzt seiten = true.
const GRUPPEN = ['Bauch und Rumpf', 'Beine und Po', 'Arme, Schultern, Rücken', 'Kreislauf', 'Yoga, Dehnen, Entspannen'];
// Art aus dem Text: zaehlen (Wiederholungen), intervall, atem, halten, sonst zeit (Zeit mit oder ohne Seitenwechsel)
function artCode(text) {
  const s = text.toLowerCase();
  if (s.startsWith('zähler') || s.startsWith('halten oder zähler') || s.startsWith('runden')) return 'zaehlen';
  if (s.startsWith('intervall')) return 'intervall';
  if (s.startsWith('atemtakt')) return 'atem';
  if (s.startsWith('halten')) return 'halten';
  return 'zeit';
}
const U = (id, g, name, kurz, achten, art, stufen, meiden) => ({ id, g, name, kurz, achten, artText: art, art: artCode(art), seiten: art.includes('Seitenwechsel'), stufen, meiden: meiden || [] });
const UEBUNGEN = [
  U('plank', 0, 'Unterarmstütz (Plank)', 'Auf Unterarmen und Zehen halten, der Körper bildet eine gerade Linie.',
    ['Ellbogen senkrecht unter den Schultern', 'Bauch und Po anspannen, nicht durchhängen', 'Ruhig weiteratmen, nicht die Luft anhalten'], 'Halten', ['auf den Knien', 'auf den Zehen', 'länger halten'], ['schulter', 'ruecken']),
  U('plank-saege', 0, 'Plank mit Säge', 'Im Unterarmstütz den Körper langsam ein Stück vor und zurück schieben.',
    ['Die Bewegung kommt aus den Füßen, sie ist klein', 'Rumpf fest, kein Hohlkreuz', 'Nur so weit, wie die Schultern es gut mitmachen'], 'Zeit', ['auf den Knien', 'auf den Zehen', 'weiter nach vorn und hinten'], ['schulter', 'ruecken']),
  U('situps', 0, 'Sit-ups', 'Aus der Rückenlage mit aufgestellten Füßen den Oberkörper bis zum Sitzen heben.',
    ['Nicht am Kopf oder Nacken ziehen', 'Ohne Schwung, langsam abrollen', 'Bei Rücken- oder Nackenbeschwerden lieber Crunches'], 'Zähler', ['nur halb hoch', 'bis zum Sitzen', 'langsamer senken'], ['ruecken', 'nacken']),
  U('seitstuetz', 0, 'Seitstütz', 'Seitlich auf einem Unterarm stützen und die Hüfte anheben. Beide Seiten üben.',
    ['Ellbogen unter der Schulter', 'Hüfte oben halten, nicht nach hinten kippen', 'Kopf in Verlängerung der Wirbelsäule'], 'Halten, Seitenwechsel', ['unteres Knie am Boden', 'Beine gestreckt', 'oberes Bein anheben'], ['schulter']),
  U('crunch', 0, 'Crunches', 'In Rückenlage nur Kopf und Schultern ein Stück vom Boden heben.',
    ['Unterer Rücken bleibt am Boden', 'Kinn nicht auf die Brust drücken', 'Beim Hochkommen ausatmen'], 'Zähler', ['Arme nach vorn', 'Hände an den Schläfen', 'oben kurz halten'], ['nacken']),
  U('kaefer', 0, 'Käfer', 'In Rückenlage die Arme hoch und die Knie angewinkelt, dann Arm und Gegenbein langsam strecken.',
    ['Unterer Rücken bleibt fest am Boden', 'Langsam und abwechselnd', 'Nur so weit strecken, wie der Rücken liegen bleibt'], 'Zähler', ['nur die Beine', 'Arm und Gegenbein', 'Bein knapp über dem Boden']),
  U('vierfuessler', 0, 'Arm und Gegenbein strecken', 'Im Vierfüßlerstand einen Arm und das andere Bein ausstrecken, dann wechseln.',
    ['Hüfte bleibt gerade, nicht aufdrehen', 'Blick zum Boden, Nacken lang', 'Arm und Bein nur bis Rückenhöhe'], 'Seitenwechsel', ['nur Arm oder Bein', 'beides', 'Ellbogen und Knie zusammenführen'], ['knie']),
  U('beinheben', 0, 'Beinheben im Liegen', 'In Rückenlage die gestreckten Beine anheben und langsam senken.',
    ['Unterer Rücken darf nicht hochkommen', 'Sonst Knie anwinkeln oder Beine nicht so tief senken', 'Beim Senken ausatmen'], 'Zähler', ['ein Bein', 'beide Beine angewinkelt', 'beide gestreckt'], ['ruecken']),

  U('kniebeuge', 1, 'Kniebeugen', 'Gesäß nach hinten schieben, in die Knie gehen und wieder aufrichten.',
    ['Füße hüftbreit, Fersen bleiben am Boden', 'Knie zeigen in Richtung der Fußspitzen', 'Rücken gerade, Blick nach vorn'], 'Zähler', ['auf einen Stuhl setzen und aufstehen', 'frei bis fast waagerecht', 'unten kurz halten'], ['knie']),
  U('treppe', 1, 'Treppensteigen', 'Treppe in gleichmäßigem Tempo hinauf und ruhig wieder hinunter gehen.',
    ['Ganzen Fuß auf die Stufe setzen', 'Frei von Stolperfallen, Geländer in Reichweite', 'Hinunter langsam, das schont die Knie'], 'Runden oder Zeit', ['langsam mit Geländer', 'zügig', 'mehr Runden'], ['knie']),
  U('bruecke', 1, 'Brücke (Becken heben)', 'In Rückenlage mit aufgestellten Füßen das Becken heben und wieder senken.',
    ['Füße hüftbreit, nah am Gesäß', 'Oben Po anspannen, kein Hohlkreuz', 'Gewicht auf den Schultern, nicht auf dem Nacken'], 'Zähler', ['kleine Bewegung', 'bis zur geraden Linie', 'ein Bein gestreckt']),
  U('ausfallschritt', 1, 'Ausfallschritte', 'Großer Schritt nach vorn, beide Knie beugen, zurückdrücken und die Seite wechseln.',
    ['Vorderes Knie über dem Fuß', 'Oberkörper aufrecht', 'Bei Knieproblemen Schritt nach hinten und weniger tief'], 'Zähler, Seitenwechsel', ['an der Wand festhalten', 'frei', 'tiefer und langsamer'], ['knie']),
  U('wandsitzen', 1, 'Wandsitzen', 'Mit dem Rücken an der Wand in eine Sitzhaltung rutschen und halten.',
    ['Rücken ganz an der Wand', 'Füße weit genug vorn, Knie über den Fersen', 'Rutschfester Boden, nicht in Socken'], 'Halten', ['nur leicht gebeugt', 'bis fast waagerecht', 'länger halten'], ['knie']),
  U('wadenheben', 1, 'Wadenheben', 'Auf die Zehenspitzen hochdrücken und langsam wieder absenken.',
    ['Gerade nach oben, Fußgelenke nicht nach außen kippen', 'Stuhllehne oder Wand zum Festhalten', 'Langsam senken'], 'Zähler', ['mit Festhalten', 'frei', 'auf einem Bein']),
  U('beinheben-seit', 1, 'Beinheben seitlich', 'Im Stehen ein gestrecktes Bein zur Seite heben, dann die Seite wechseln.',
    ['Oberkörper bleibt aufrecht', 'Fußspitze zeigt nach vorn', 'Nicht mit Schwung'], 'Zähler, Seitenwechsel', ['mit Festhalten', 'frei', 'oben halten']),

  U('liegestuetz', 2, 'Liegestütze', 'Aus der Stützhaltung die Arme beugen und wieder strecken, an der Wand, auf Knien oder am Boden.',
    ['Körper bleibt eine Linie', 'Ellbogen schräg nach hinten, nicht weit abspreizen', 'Lieber eine leichtere Stufe sauber'], 'Zähler', ['an der Wand', 'auf den Knien', 'auf den Zehen'], ['schulter']),
  U('dips', 2, 'Trizeps-Dips am Stuhl', 'Mit den Händen auf der Stuhlkante abstützen, die Ellbogen beugen und wieder hochdrücken.',
    ['Stuhl muss fest stehen, am besten an der Wand', 'Schultern weg von den Ohren', 'Nicht tiefer als bis zum rechten Winkel'], 'Zähler', ['Füße nah, wenig tief', 'Knie angewinkelt', 'Beine gestreckt'], ['schulter']),
  U('superman', 2, 'Superman', 'In Bauchlage Arme und Beine leicht anheben, kurz halten und ablegen.',
    ['Nur wenig anheben', 'Blick zum Boden', 'Nicht ruckartig'], 'Halten oder Zähler', ['nur die Arme', 'Arme und Beine', 'oben länger halten'], ['ruecken']),
  U('armkreisen', 2, 'Armkreisen', 'Arme seitlich ausstrecken und Kreise ziehen, erst klein, dann größer, in beide Richtungen.',
    ['Schultern locker unten', 'Bauch leicht angespannt', 'Ruhig atmen'], 'Zeit', ['kleine Kreise', 'große Kreise', 'länger ohne Absetzen']),

  U('hampelmann', 3, 'Hampelmann', 'Beine grätschen und Arme über den Kopf führen, dann zurück.',
    ['Weich auf dem Vorfuß landen', 'Knie leicht gebeugt', 'Leise Variante: abwechselnd zur Seite tippen, ohne Sprung'], 'Intervall', ['ohne Sprung', 'mit Sprung', 'schneller'], ['knie']),
  U('marschieren', 3, 'Marschieren oder Laufen auf der Stelle', 'Auf der Stelle gehen oder locker laufen und die Arme mitschwingen.',
    ['Aufrecht bleiben', 'Leise auftreten', 'Tempo so, dass du noch sprechen kannst'], 'Intervall oder Zeit', ['gehen', 'Knie hoch', 'laufen']),
  U('boxen', 3, 'Schattenboxen', 'In leichter Schrittstellung abwechselnd mit den Fäusten nach vorn boxen.',
    ['Ellbogen nicht durchschlagen', 'Aus der Hüfte mitdrehen', 'Fäuste wieder zum Kinn zurück'], 'Intervall', ['langsam', 'zügig', 'mit leichten Beinbewegungen'], ['schulter']),

  U('katze', 4, 'Katze-Kuh', 'Im Vierfüßlerstand den Rücken abwechselnd rund machen und sanft durchhängen lassen.',
    ['Hände unter den Schultern, Knie unter der Hüfte', 'Beim Rundmachen ausatmen', 'Langsam, ohne in den Nacken zu fallen'], 'Atemtakt', ['kleine Bewegung', 'ganze Wirbelsäule', 'sehr langsam'], ['knie']),
  U('hund', 4, 'Herabschauender Hund', 'Hände und Füße am Boden, das Gesäß nach oben schieben, der Körper bildet ein umgekehrtes V.',
    ['Rücken lang ist wichtiger als gestreckte Beine', 'Finger spreizen, Gewicht auf beide Hände', 'Kopf locker zwischen den Armen'], 'Halten', ['Knie deutlich gebeugt', 'Beine fast gestreckt', 'länger halten'], ['schulter']),
  U('kind', 4, 'Kindhaltung', 'Auf die Fersen setzen, den Oberkörper nach vorn ablegen und die Arme ausstrecken.',
    ['Stirn ablegen, Schultern locker', 'Kissen unter Po oder Stirn, wenn es zieht', 'Tief in den Rücken atmen'], 'Halten', ['mit Kissen', 'Arme vorn', 'Arme zur Seite wandern'], ['knie']),
  U('nacken', 4, 'Nacken und Schultern lockern', 'Kopf sanft zur Seite neigen, danach die Schultern langsam nach hinten kreisen.',
    ['Keine ruckartigen Bewegungen', 'Nicht am Kopf ziehen', 'Kein volles Kopfkreisen'], 'Zeit', ['nur Schultern', 'mit Kopfneigen', 'länger je Seite']),
  U('baum', 4, 'Baum (auf einem Bein stehen)', 'Auf einem Bein stehen, den anderen Fuß an Wade oder Knöchel stellen, dann wechseln.',
    ['Fuß nie gegen das Knie drücken', 'Einen ruhigen Punkt anschauen', 'Wand in Reichweite'], 'Halten, Seitenwechsel', ['Zehen am Boden', 'Fuß an der Wade', 'Arme über den Kopf']),
  U('atmen', 4, 'Atemübung zum Abschluss', 'Bequem sitzen, durch die Nase einatmen und länger wieder ausatmen.',
    ['Schultern bleiben locker', 'Nichts erzwingen', 'Bei Schwindel normal weiteratmen'], 'Atemtakt', ['4 ein, 4 aus', '4 ein, 6 aus', '4 ein, 8 aus'])
];

// Haltung für das Pausenbild (img/uebungen/pause-<haltung>-<figur>.jpg): man ruht so, wie man gerade übt.
// Alle übrigen Übungen sind im Stehen (pause-<figur>.jpg).
const HALTUNG = {
  sitzen: ['atmen', 'nacken'], // Schneidersitz
  angezogen: ['situps', 'seitstuetz', 'dips'], // Sitzen mit angezogenen Beinen
  knien: ['katze', 'vierfuessler', 'kind', 'hund', 'plank', 'plank-saege', 'liegestuetz', 'superman', 'dehn-huefte'], // Fersensitz
  liegen: ['crunch', 'kaefer', 'beinheben', 'bruecke', 'dehn-po', 'dehn-ruecken'] // auf dem Rücken
};
const HALTUNGSNAMEN = { '': 'Stehen', sitzen: 'Schneidersitz', angezogen: 'Sitzen, Beine angezogen', knien: 'Fersensitz', liegen: 'Liegen' };
const haltungVon = id => Object.keys(HALTUNG).find(h => HALTUNG[h].includes(id)) || '';

// ---------- Dehnübungen (Wunsch vom 25.12.) ----------
GRUPPEN.push('Dehnen');
// Alle außer „Knie zur Brust“ sind einseitig: erst die eine, dann die andere Seite.
const D = (id, name, kurz, achten, nach, meiden) => Object.assign(U(id, 5, name, kurz, achten, id === 'dehn-ruecken' ? 'Halten' : 'Halten, Seitenwechsel',
  ['nur leicht, 20 Sekunden', '30 Sekunden', '45 Sekunden, zweimal'].map(t => id === 'dehn-ruecken' ? t : t.replace('Sekunden', 'Sekunden je Seite')), meiden), { nach });
UEBUNGEN.push(
  D('dehn-waden', 'Waden an der Wand', 'Hände an die Wand, ein Bein zurückstellen und die Ferse in den Boden drücken.', ['Hinteres Bein gestreckt, Ferse bleibt unten', 'Beide Fußspitzen zeigen nach vorn', 'Nicht wippen'], ['rad','wandern']),
  D('dehn-vorne', 'Oberschenkel vorn', 'Im Stehen einen Fuß zum Gesäß ziehen.', ['Knie zeigen nach unten und bleiben nah beieinander', 'Becken leicht nach vorn schieben, kein Hohlkreuz', 'An Wand oder Stuhl festhalten'], ['rad','wandern'], ['knie']),
  D('dehn-hinten', 'Oberschenkel hinten', 'Eine Ferse vorn aufstellen und den geraden Oberkörper nach vorn neigen.', ['Rücken gerade, aus der Hüfte neigen', 'Vorderes Knie darf leicht gebeugt sein', 'Nur bis zu einem sanften Ziehen'], ['rad','wandern','sitzen']),
  D('dehn-huefte', 'Hüftbeuger', 'Auf ein Knie gehen, das andere Bein vorn aufstellen und das Becken nach vorn schieben.', ['Oberkörper aufrecht', 'Po anspannen, kein Hohlkreuz', 'Kissen unter das Knie'], ['rad','sitzen'], ['knie']),
  D('dehn-po', 'Gesäß im Liegen', 'Auf dem Rücken einen Knöchel auf das andere Knie legen und das Bein zu dir ziehen.', ['Kopf und Schultern bleiben liegen', 'Am Oberschenkel fassen', 'Ruhig weiteratmen'], ['rad','wandern','sitzen']),
  D('dehn-ruecken', 'Knie zur Brust', 'In Rückenlage beide Knie sanft an den Bauch ziehen.', ['Unterer Rücken liegt entspannt', 'Nicht mit Kraft ziehen', 'Leicht hin und her wiegen ist erlaubt'], ['rad','wandern','sitzen','training']),
  D('dehn-seite', 'Seitneigen', 'Einen Arm über den Kopf heben und zur Seite neigen.', ['Becken bleibt gerade', 'Nicht nach vorn kippen', 'Beim Ausatmen etwas weiter'], ['sitzen','training']),
  D('dehn-brust', 'Brust an der Wand', 'Unterarm an die Wand oder den Türrahmen legen und den Körper wegdrehen.', ['Ellbogen etwa auf Schulterhöhe', 'Schulter tief lassen', 'Nur sanft drehen'], ['rad','sitzen','training'], ['schulter']),
  D('dehn-schulter', 'Schulter und Oberarm', 'Einen gestreckten Arm vor der Brust mit dem anderen heranziehen.', ['Schultern nicht hochziehen', 'Nicht am Ellbogengelenk drücken', 'Oberkörper bleibt vorn'], ['rad','training'], ['schulter'])
);
const ZONEN = { nacken:'Nacken', schultern:'Schultern', arme:'Arme', ruecken:'Rücken', bauch:'Bauch', huefte:'Hüfte und Po', knie:'Knie', oberschenkel:'Oberschenkel', waden:'Waden und Füße' };
const NACH = { rad:'Radtour', wandern:'Wanderung', sitzen:'Langes Sitzen', training:'Training' };
// Welche Körperstellen eine Übung beansprucht
const BELASTET = {
  plank:'schultern arme bauch ruecken', 'plank-saege':'schultern arme bauch ruecken', situps:'bauch nacken ruecken', seitstuetz:'schultern arme bauch', crunch:'bauch nacken', kaefer:'bauch', vierfuessler:'ruecken knie', beinheben:'bauch ruecken huefte',
  kniebeuge:'knie oberschenkel huefte', treppe:'knie oberschenkel waden', bruecke:'huefte ruecken', ausfallschritt:'knie oberschenkel huefte', wandsitzen:'knie oberschenkel', wadenheben:'waden', 'beinheben-seit':'huefte',
  liegestuetz:'schultern arme bauch', dips:'schultern arme', superman:'ruecken schultern', armkreisen:'schultern arme', hampelmann:'knie waden schultern', marschieren:'knie waden', boxen:'schultern arme',
  katze:'ruecken knie', hund:'schultern arme waden', kind:'knie', nacken:'nacken', baum:'waden', atmen:'',
  'dehn-waden':'waden', 'dehn-vorne':'oberschenkel knie', 'dehn-hinten':'oberschenkel', 'dehn-huefte':'huefte knie', 'dehn-po':'huefte', 'dehn-ruecken':'ruecken', 'dehn-seite':'ruecken', 'dehn-brust':'schultern', 'dehn-schulter':'schultern arme'
};

// Fragebogen am Anfang: welche Körperhaltung eine Übung braucht (schonen sperrt, beeinträchtigt macht leichter)
const BELASTUNG = { knien: 'Knien', springen: 'Springen', haende: 'Hände und Handgelenke belasten', fuss: 'Fuß und Sprunggelenk belasten', einbein: 'Auf einem Bein stehen', hocke: 'Tief in die Hocke' };
const BELAST_UEB = {
  katze: 'knien haende', vierfuessler: 'knien haende', kind: 'knien hocke', 'dehn-huefte': 'knien',
  liegestuetz: 'haende', dips: 'haende', hund: 'haende',
  hampelmann: 'springen fuss', marschieren: 'springen fuss', wadenheben: 'fuss', treppe: 'fuss', 'dehn-waden': 'fuss',
  ausfallschritt: 'fuss einbein hocke', kniebeuge: 'hocke', wandsitzen: 'hocke', baum: 'einbein', 'beinheben-seit': 'einbein'
};
