# CAVEfit

**Fitness zu Hause**: sanfte Einheiten mit Timer und Zähler, ohne Studio und fast ohne Geräte. Eine Web-App der CAVE-Familie.

Entwicklungsversion (0.21.0). Nur Deutsch.

- **Heute**: „Los geht’s“ startet den Plan des Tages oder die Standardeinheit zur eingestellten Dauer (5, 10, 15 oder 20 Minuten). Aufwärmen und Ausklingen sind einstellbar.
- **Übungen**: alle Übungen mit Erklärung und „Darauf achten“, eigene Übungen, fertige Programme mit fester Dauer, Dehnen.
- **Fortschritt**: Minuten und Tage je Woche, Wochen in Folge, Werte je Übung, Stimmung. Keine Mahnungen.
- **Befinden**: Muskelkater oder Schmerz je Körperstelle, dann wählt die App für heute eine andere Übung.
- **Name**: beim ersten Start erfragt (überspringbar), im Menü änderbar.
- **Menü**: Einstellungen, Figur (Frau 1, Mann 1, Frau 2, Mann 2), Hilfe, Daten sichern und laden, Quellen und Lizenzen.
- **Geräte-Abgleich** (unter „Daten und Info“, standardmäßig aus): Der Stand kann zwischen eigenen Geräten geteilt werden, über Firebase (Google) mit Google-Anmeldung. Vor dem Einschalten zeigt die App eine Vorschau, bisherige Daten gehen mit. Gelöschte Einheiten kommen nicht zurück. Wer den Abgleich mit einem eigenen Firebase betreiben will, findet die Anleitung in der Hilfe („Eigenes Firebase einrichten“).
- **Alles löschen** (unten auf „Daten sichern und laden“): setzt CAVEfit auf diesem Gerät auf den Stand des ersten Starts zurück, nach Sicherung und zweiter Nachfrage.
- **Testmodus** (unter „Daten und Info“): arbeitet mit einer Kopie der Daten, die echten Daten bleiben unberührt. Der Geräte-Abgleich ruht dabei.
- **Seitenwechsel**: Bei Übungen mit Seitenwechsel gibt es zwischen den Seiten eine Pause „Seite wechseln“ (Einstellung, Standard 5 Sekunden, 0 schaltet sie aus).

Alle Daten bleiben auf dem Gerät (Browser-Speicher). Kein Konto, keine Werbung. Installierbar als App und offline nutzbar; nur die YouTube-Videos samt Vorschaubildern brauchen Netz (diese lädt die App von Google, sobald Videos angezeigt werden).

Gesundheitshinweis: CAVEfit ersetzt keinen ärztlichen Rat. Bei Beschwerden vorher ärztlich fragen.

## Entwickeln

Kein Bauschritt, reines HTML, CSS und JavaScript. Zum Ausprobieren `Starten.bat` (braucht Python) ausführen; die App öffnet sich unter http://localhost:8095.

- `daten/uebungen.js` – Übungen, Texte, Art, Stufen, Beschwerden
- `daten/einheiten.js` – Programme mit fester Dauer
- `js/regeln.js` – Ersatzübungen, Stufen, Länge der Einheiten, Heute
- `js/ablauf.js` – Ablauf im Vollbild (Timer, Zähler, Abschluss)
- `js/seiten.js`, `js/app.js` – Seiten, Ereignisse, Sicherung
- `js/store.js` – Speicher (Schlüssel „cavefit.*“), Sicherung; `js/testmodus.js` leitet im Testmodus alle Schlüssel auf die Kopie „cavefit-test.*“ um
- `js/sync.js` – Geräte-Abgleich (Mischregel, Firebase-Anmeldung, Übertragung mit Revisionsprüfung). Eigene Firebase-Angaben in `js/firebase-config.js`, Regel-Vorlage für eigene Projekte in `firebase-regeln-vorlage.txt`. Tests im Werkstatt-Ordner: `Scripts/test_abgleich.mjs` (Browser mit Firebase-Attrappe), `Firebase/regeln.test.mjs` (Sicherheitsregeln im Emulator)
- `js/geruest.js`, `css/geruest.css` – gemeinsames Gerüst aller Apps (Kopie aus dem Ordner „App-Aussehen“)

Neue Übungsbilder: Im Werkstatt-Ordner entstehen sie als `<id>-<figur>.jpg`. Mit
`python scripts/bilder_uebernehmen.py` werden sie nach `img/uebungen/` kopiert und in `sw.js` eingetragen.
Die Quelle ist standardmäßig `..\Werkstatt\Projekte\2026-12-25 CAVEfit\Output\Skizze\beispiele`; sie kann als Argument angegeben werden.

## Lizenz

Quelltext: MIT (Datei LICENSE). Die Übungsbilder und Symbole sind davon ausgenommen (mit Google Gemini erstellt), siehe THIRD-PARTY-NOTICES.txt.

2026 by Dieter Stolpmann with Claude Code
