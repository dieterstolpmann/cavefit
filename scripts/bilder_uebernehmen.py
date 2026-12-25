# Übernimmt neue Übungsbilder aus dem Werkstatt-Ordner in img/uebungen/ und trägt sie in sw.js ein.
# Aufruf (im Projektordner):  python scripts/bilder_uebernehmen.py [Quellordner]
# Ohne Angabe liegt die Quelle neben dem Projekt: ..\Werkstatt\Projekte\2026-12-25 CAVEfit\Output\Skizze\beispiele
# Übernommen werden nur Dateien mit Namensmuster <id>-<figur>.jpg (figur: frau, mann, frau2, mann2).
# Danach steht in sw.js die neue Bildliste, und die Version des Offline-Speichers wird erhöht.
# Die Quelle wird nur gelesen; vorhandene Bilder im Projekt werden nicht gelöscht.
import hashlib
import re
import shutil
import sys
from pathlib import Path

MUSTER = re.compile(r'^[a-z0-9-]+-(frau|mann|frau2|mann2)\.jpg$')
MARKE_ANFANG = '// BILDER-ANFANG'
MARKE_ENDE = '// BILDER-ENDE'


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    projekt = Path(__file__).resolve().parent.parent
    if len(sys.argv) > 1:
        quelle = Path(sys.argv[1])
    else:
        quelle = projekt.parent / 'Werkstatt' / 'Projekte' / '2026-12-25 CAVEfit' / 'Output' / 'Skizze' / 'beispiele'
    ziel = projekt / 'img' / 'uebungen'
    if not quelle.is_dir():
        sys.exit('Quellordner nicht gefunden: ' + str(quelle))
    ziel.mkdir(parents=True, exist_ok=True)

    neu = 0
    for datei in sorted(quelle.iterdir()):
        if datei.is_file() and MUSTER.match(datei.name):
            if not (ziel / datei.name).exists() or (ziel / datei.name).read_bytes() != datei.read_bytes():
                shutil.copy2(datei, ziel / datei.name)
                neu += 1
                print('übernommen: ' + datei.name)

    bilder = sorted(p.name for p in ziel.iterdir() if p.is_file() and MUSTER.match(p.name))
    sw = projekt / 'sw.js'
    text = sw.read_text(encoding='utf-8')
    if MARKE_ANFANG not in text or MARKE_ENDE not in text:
        sys.exit('In sw.js fehlen die Markierungen für die Bildliste.')
    zeilen = ''.join("  '%s': '%s',\n" % (b, hashlib.md5((ziel / b).read_bytes()).hexdigest()[:8]) for b in bilder)
    vorher, rest = text.split(MARKE_ANFANG, 1)
    _, nachher = rest.split(MARKE_ENDE, 1)
    text = vorher + MARKE_ANFANG + ' (scripts/bilder_uebernehmen.py schreibt diese Liste neu)\n' + zeilen + '  ' + MARKE_ENDE + nachher
    # Version des Offline-Speichers erhöhen, damit alle Geräte die neuen Dateien holen
    m = re.search(r"const LAGER = 'cavefit-(\d+)';", text)
    if m and neu:
        text = text.replace(m.group(0), "const LAGER = 'cavefit-%03d';" % (int(m.group(1)) + 1))
    sw.write_text(text, encoding='utf-8')
    print('Bilder im Projekt: %d, neu übernommen: %d' % (len(bilder), neu))


if __name__ == '__main__':
    main()
