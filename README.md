# Tag des Berufs – anonyme Schülerbefragung

Kleine Web-App für die Emil-Possehl-Schule und die Friedrich-List-Schule zur Messe am 19.11.2026.

## Funktionen

- Anonyme Rückmeldung ohne Namen, E-Mail-Adressen oder Freitext
- Auswahl der Schule
- Auswahl des Bildungsgangs: Berufliches Gymnasium, Kaufmännische Assistenten (BFS III), Berufsfachschule Wirtschaft (BFS I) oder Ausbildungsvorbereitung (AV)
- Ergebnis: Ausbildungsplatz, Praktikumsplatz, beides, laufende Gespräche/Bewerbung oder noch kein konkretes Ergebnis
- Bewertung der Zielnähe von 1 bis 5
- Gemeinsame, aggregierte Auswertung mit drei Tortendiagrammen (Ergebnis, Zielnähe und Bildungsgang)
- Download eines anonymen PDF-Berichts zum Verschicken
- Veröffentlichung als statische Website über GitHub Pages

**Wichtig:** GitHub Pages hostet nur die Website. Damit Antworten zentral gespeichert werden und von beiden Schulen gemeinsam ausgewertet werden können, wird ein Supabase-Projekt benötigt.

## 1. Supabase einrichten

1. Auf [supabase.com](https://supabase.com/) ein Projekt erstellen.
2. Im Projekt den Bereich **SQL Editor** öffnen.
3. Den vollständigen Inhalt aus `supabase.sql` einfügen und ausführen.
4. Unter **Project Settings → API** die **Project URL** und den **anon / publishable key** kopieren.
5. In `app.js` die beiden Werte eintragen:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

Die Diagramme und der PDF-Export verwenden Chart.js und jsPDF über CDN. Für den PDF-Export ist eine Internetverbindung erforderlich.

Der anon-Key ist für eine öffentliche Browser-App vorgesehen. Niemals einen `service_role`-Key in diese Website eintragen.

## 2. Auf GitHub veröffentlichen

1. Ein neues GitHub-Repository erstellen, z. B. `tag-des-berufs`.
2. `index.html`, `styles.css`, `app.js`, `supabase.sql` und `README.md` hochladen.
3. In GitHub **Settings → Pages** öffnen.
4. Als Quelle **Deploy from a branch**, Branch `main`, Ordner `/ (root)` auswählen und speichern.
5. Nach dem Deployment die angezeigte GitHub-Pages-Adresse öffnen und einen Testeintrag absenden.
6. Nach Eingang von Rückmeldungen können die Tortendiagramme über **Auswertung als PDF herunterladen** als anonymer PDF-Bericht exportiert werden.

## 3. Datenschutz und Betrieb

- Das Formular fragt keine Namen, Kontaktdaten, Firmen oder Freitexte ab.
- Die Datenbank speichert Schule, Bildungsgang, Ergebnis, Bewertung und automatisch einen Zeitstempel.
- Einzelantworten sind über die öffentliche App nicht lesbar. Die App zeigt nur gruppierte Zahlen.
- Die Befragung sollte freiwillig sein. Vor dem Live-Einsatz bitte mit der bzw. dem Datenschutzbeauftragten der Schulen abstimmen, insbesondere Rechtsgrundlage, Datenschutzhinweise, Aufbewahrungsdauer und Zuständigkeit für das Supabase-Projekt.
- Wenn die Umfrage beendet ist, öffentliche Einreichungen deaktivieren bzw. die Insert-Policy entfernen und die Daten nach dem vereinbarten Löschkonzept behandeln.

## Lokal testen

Die Dateien über einen lokalen Webserver öffnen (nicht per `file://`), z. B. mit der VS-Code-Erweiterung **Live Server**. Für echte Speicherung müssen Supabase URL und Key eingetragen und das SQL ausgeführt sein.


## Aktualisierung einer bereits eingerichteten Datenbank

Wenn du die ältere Version bereits mit Supabase verbunden hast, muss die vorhandene Tabelle um `course` ergänzt werden. **Nicht die Tabelle löschen**, wenn bereits Antworten gespeichert sind. Führe im Supabase SQL Editor diese Migration aus:

```sql
alter table public.feedback
add column if not exists course text;

alter table public.feedback
drop constraint if exists feedback_course_check;

alter table public.feedback
add constraint feedback_course_check check (course in (
  'Berufliches Gymnasium',
  'Kaufmännische Assistenten (BFS III)',
  'Berufsfachschule Wirtschaft (BFS I)',
  'Ausbildungsvorbereitung (AV)'
));

alter table public.feedback
alter column course set not null;
```

Bei vorhandenen Datensätzen muss `course` vor dem letzten `set not null` zunächst für die alten Antworten sinnvoll befüllt werden. Falls es noch keine echten Antworten gibt, ist es einfacher, die Migration direkt auszuführen.


## Bildungsgang-Auswahl (EPS / FLS)

Im ersten Schritt wählen die Schülerinnen und Schüler EPS oder FLS. Anschließend wird ausschließlich die passende Bildungsgang-Liste angezeigt.

- **EPS:** Berufliches Gymnasium; Staatlich geprüfte bautechnische Assistentinnen/Assistenten (BFS III); Staatlich geprüfte elektrotechnische Assistentinnen/Assistenten (BFS III); Berufsoberschule; Fachoberschule; AV-Bereich.
- **FLS:** Berufliches Gymnasium; Kaufmännische Assistenten (BFS III); Berufsfachschule Wirtschaft (BFS I); AV-Bereich.

Die PDF-Auswertung kennzeichnet Bildungsgänge mit dem Kürzel EPS bzw. FLS, damit gleichnamige Bildungsgänge auseinandergehalten werden.

### Datenbank aktualisieren

Wenn eine ältere Version der Datenbank bereits eingerichtet ist, muss die bisherige `course`-Prüfung durch die neue schulabhängige Prüfung ersetzt werden. Wenn noch keine echten Rückmeldungen gespeichert wurden, ist es am einfachsten, das aktualisierte `supabase.sql` in einer frischen Supabase-Testdatenbank auszuführen. Bei bereits vorhandenen Antworten bitte keine Tabelle löschen; dann ist eine gezielte Migration erforderlich, die alte Bildungsgang-Werte den richtigen Schulen zuordnet.
