# Tag des Berufs – anonyme Schülerbefragung

Web-App für die Rückmeldung zum **Tag des Berufs am 19.11.2026** an der Emil-Possehl-Schule (EPS) und der Friedrich-List-Schule (FLS).

## Projektstruktur

Diese Dateien müssen nach dem Entpacken direkt im Hauptverzeichnis des GitHub-Repositories liegen:

```text
index.html
styles.css
app.js
supabase.sql
README.md
assets/
  tag-des-berufs-logo.jpg
  berufsmesse-eindruck.jpeg
```

**Wichtig:** `index.html` darf nicht in einem zusätzlichen Unterordner liegen. Der Ordner `assets` muss mitsamt beiden Bildern hochgeladen werden.

## Was die App kann

- Anonyme Rückmeldung ohne Namen, E-Mail-Adressen, Firmennamen oder Freitext
- Zuerst Auswahl der Schule: EPS oder FLS
- Danach wird nur die passende Bildungsgang-Auswahl angezeigt:
  - **EPS:** Berufliches Gymnasium; Staatlich geprüfte bautechnische Assistentinnen/Assistenten (BFS III); Staatlich geprüfte elektrotechnische Assistentinnen/Assistenten (BFS III); Berufsoberschule; Fachoberschule; AV-Bereich
  - **FLS:** Berufliches Gymnasium; Kaufmännische Assistenten (BFS III); Berufsfachschule Wirtschaft (BFS I); AV-Bereich
- Rückmeldung zum Ergebnis: Ausbildungsplatz, Praktikumsplatz, beides, laufende Gespräche/Bewerbung oder noch kein konkretes Ergebnis
- Einschätzung der Zielnähe von 1 bis 5
- Zusammengefasste Auswertung mit drei Tortendiagrammen
- Download eines anonymen PDF-Berichts

## 1. Datenbank mit Supabase einrichten

GitHub Pages veröffentlicht nur die Website. Für das Speichern und gemeinsame Auswerten der Antworten wird zusätzlich ein Supabase-Projekt benötigt.

1. Ein Projekt bei [Supabase](https://supabase.com/) erstellen.
2. Im Supabase-Projekt den **SQL Editor** öffnen.
3. Den vollständigen Inhalt der Datei `supabase.sql` einfügen und ausführen.
4. Unter **Project Settings → API** die **Project URL** und den **anon / publishable key** kopieren.
5. Die Datei `app.js` öffnen und ganz oben diese beiden Platzhalter ersetzen:
   - `HIER_SUPABASE_PROJECT_URL_EINTRAGEN`
   - `HIER_SUPABASE_ANON_KEY_EINTRAGEN`
6. Die geänderte `app.js` erneut in GitHub hochladen und die vorhandene Datei ersetzen.

**Sicherheit:** In `app.js` gehört ausschließlich der öffentliche `anon`- bzw. `publishable`-Key. Niemals den `service_role`-Key in eine Website eintragen.

Die Datenbank erlaubt anonymes Einreichen von Antworten. Einzelantworten können über die Website nicht ausgelesen werden. Die Datenbankfunktion stellt nur zusammengefasste Zahlen bereit. Diese aggregierte Auswertung ist öffentlich über die App abrufbar. Bitte vor dem Live-Einsatz mit den Datenschutzbeauftragten der Schulen abstimmen.

## 2. Auf GitHub hochladen

1. Das ZIP-Archiv entpacken.
2. Den Inhalt des Ordners `tag-des-berufs` öffnen.
3. Alle fünf Dateien sowie den vollständigen Ordner `assets` in das Hauptverzeichnis des GitHub-Repositories hochladen.
4. Beim Hochladen auf GitHub **Commit changes** auswählen.

## 3. GitHub Pages aktivieren

1. Im GitHub-Repository **Settings → Pages** öffnen.
2. Unter **Build and deployment** als Quelle **Deploy from a branch** wählen.
3. Branch `main` und Ordner `/(root)` auswählen.
4. **Save** anklicken.
5. Warten, bis GitHub Pages veröffentlicht wurde. Die Website-Adresse wird anschließend auf der Pages-Seite angezeigt.

## 4. Test vor dem Teilen

Vor dem Einsatz mit Schülerinnen und Schülern:

1. Die veröffentlichte Website öffnen.
2. EPS auswählen und prüfen, ob nur die EPS-Bildungsgänge erscheinen.
3. FLS auswählen und prüfen, ob nur die FLS-Bildungsgänge erscheinen.
4. Eine Testantwort absenden.
5. Prüfen, ob die Antwort in den zusammengefassten Diagrammen erscheint.
6. Den PDF-Export testen.

Für echte Speicherung müssen Supabase eingerichtet und die Zugangsdaten in `app.js` eingetragen sein. Chart.js und jsPDF werden über ein CDN geladen; für Diagramme und PDF-Export ist eine Internetverbindung erforderlich.

## Datenschutz und Betrieb

- Die Teilnahme sollte freiwillig sein.
- Keine Namen, Kontaktdaten, Firmennamen oder sonstige identifizierende Angaben abfragen.
- Die Datenbank speichert Schule, Bildungsgang, Ergebnis, Bewertung und einen automatisch erzeugten Zeitstempel.
- Der PDF-Bericht enthält nur aggregierte Ergebnisse, keine Einzelantworten.
- Vor dem Live-Einsatz bitte Rechtsgrundlage, Datenschutzhinweise, Aufbewahrungsdauer und Zuständigkeit für das Supabase-Projekt mit den Schulen klären.
- Nach Ende der Befragung die öffentliche Einreichung deaktivieren bzw. die Insert-Policy entfernen und die Daten nach dem vereinbarten Löschkonzept behandeln.

## Hinweis bei einer bereits vorhandenen älteren Datenbank

Das mitgelieferte `supabase.sql` ist für eine **neue, leere Supabase-Datenbank** gedacht. Wenn bereits Antworten in einer älteren Datenbank gespeichert wurden, bitte nicht die Tabelle löschen und das komplette SQL nicht einfach erneut ausführen. Dann ist eine gezielte Migration nötig, damit vorhandene Antworten erhalten bleiben.
