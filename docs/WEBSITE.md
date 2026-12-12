# Produktwebsite und automatische Veröffentlichung

## GitHub Pages einmalig aktivieren

Das Repository ist öffentlich. Zieladresse für dieses Repository:

**https://noahfuchs2.github.io/word/**

Die Adresse funktioniert erst nach Aktivierung und erfolgreichem Deployment:

1. GitHub-Repository öffnen: **Settings → Pages**.
2. Bei **Build and deployment → Source** **GitHub Actions** wählen.
3. Falls Actions deaktiviert ist: **Settings → Actions → General** entsprechend der eigenen Sicherheitsrichtlinien aktivieren. Der Workflow benötigt offizielle GitHub-/Actions-Aktionen sowie für den Deploy-Job `pages: write` und `id-token: write`.
4. Unter **Actions → Publish Vellaro website → Run workflow → main** einmal manuell starten, wenn der erste Push schon vor Aktivierung erfolgte.
5. Nach grünem Deploy erscheint die endgültige Adresse in der Workflow-Zusammenfassung und unter Settings → Pages.

Das automatische Aktivieren per GitHub-API war in der Entwicklungsumgebung mit HTTP 403 (fehlende Integrationsberechtigung) nicht möglich. Es wurde daher kein erfolgreiches öffentliches Deployment behauptet.

## Was sich automatisch aktualisiert

Jeder Push bzw. Merge nach `main` startet `.github/workflows/pages.yml`:

1. Lockfile-basierte Installation und Unit-/Browser-Tests.
2. Produktionsbuild und Windows-x64-Cross-Build von Installer und portabler App.
3. Prüfsummen und ZIP prüfen.
4. Website bauen, mit App unter `app/` und exakt diesen Downloads unter `downloads/`.
5. Website-Browsertests (Download-Dateiköpfe, Versionsanzeige, App-Start, FAQ, Mobilansicht).
6. Pages-Artefakt hochladen und nur nach Erfolg veröffentlichen.

Es werden **keine EXEs, ZIPs oder Website-Bundles in Git eingecheckt**. `downloads/` und `site-dist/` sind ignoriert. Bei fehlgeschlagenem Build wird nicht deployt; die bisherige Website bleibt bestehen. Website/App/Downloads werden als ein gemeinsamer Stand veröffentlicht. Bereits aufgerufene Browser-Tabs können einen Reload benötigen. Vor Updates wichtige Dokumente sichern.

Die Downloads entsprechen dem neuesten erfolgreich veröffentlichten **main-Build**, nicht einem unabhängigen Stable-Release-Kanal. Die Website zeigt die `package.json`-Versionsnummer plus Commit und UTC-Builddatum. Keine Download-Links auf einen noch nicht existierenden GitHub Release und kein API-Aufruf im Browser nötig.

### Neue Versionsnummer veröffentlichen

```sh
npm version patch --no-git-tag-version
# Für größere Änderungen stattdessen minor oder major.
```

Anschließend `package.json` und `package-lock.json` mit den Änderungen committen und per PR nach `main` mergen. Die Windows-Installer-Version und Website-Anzeige stammen aus `package.json`. Auch ohne Versionsnummernänderung aktualisiert jeder erfolgreiche `main`-Build die Downloads; er ist an der Commit-ID unterscheidbar.

**Kein Auto-Updater:** Bereits installierte Desktop-Apps laden Updates nicht selbst herunter. Die Website bietet den neuen Installer an; Nutzer installieren ihn bewusst. Die Desktop-Dokumentdaten bleiben im bisherigen lokalen Profil. Vorher JSON-Backups anlegen.

## Lokal testen

Voraussetzungen: Node.js 22.12+, npm und Go 1.23+ im PATH.

```sh
npm ci
npm run build:site
npm run site:preview
```

Dann http://localhost:4174 öffnen. Der Preview-Server liefert statische Bytes unverändert aus (keine HTML-/JS-Transformation). Er ist ein lokaler Preview-Server, kein Produktionsserver mit öffentlichem TLS.

```sh
npx playwright install chromium
npm run test:site
```

Der Website-Build (`scripts/site.mjs`) liest ausschließlich lokale Build-Ausgaben und bindet Schriften lokal ein. `npm run build:site` erzeugt zuerst die aktuellen Windows-/Offline-Pakete. In CI wird nach demselben Paketbau direkt `node scripts/site.mjs` verwendet, um nicht doppelt zu bauen.

## Anderer Hoster

Der komplette Inhalt von **`site-dist/`** kann nach dem Build auf jeden statischen HTTPS-Host geladen werden. Alle internen URLs sind relativ und funktionieren auch unter einem Projekt-Unterpfad wie `/word/`. Kein Backend, kein Konto, keine API-Schlüssel und keine Umgebungsvariablen im Browser erforderlich. Der Hoster muss `.exe`, `.zip`, `.woff2` und `.html` ausliefern; Größenlimits beachten. Nicht den Rohordner `website/` veröffentlichen: Er enthält Templates, deren Platzhalter und Assets erst der Build vervollständigt.

Die automatische Pipeline ist für GitHub Pages eingerichtet. Ein anderer Hoster braucht einen entsprechenden Upload von `site-dist/` nach dem erfolgreichen Build. Optional kann `GITHUB_REPOSITORY=owner/repo` beim Bauen Links auf einen Fork anpassen; der Wert wird validiert.

## Transparenz vor öffentlicher Nutzung

Die Seite nennt die fehlende EXE-Signatur, WebView2-Voraussetzung, Testgrenzen und den nicht vorhandenen Desktop-Auto-Updater. Eine Website kann keine Software ohne Zustimmung des Besuchers installieren: Der Download startet, die Installation erfolgt anschließend durch den Nutzer.

Keine Analytics, Cookies oder externen Schrift-/Skriptanbieter werden eingebaut. GitHub bzw. ein anderer Hoster kann dennoch Zugriffsdaten verarbeiten. Je nach Betreiber und öffentlicher/geschäftlicher Nutzung können zusätzliche Impressums- und Datenschutzhinweise nötig sein; persönliche/rechtliche Betreiberangaben wurden nicht erfunden und sollten vor einem solchen Einsatz ergänzt und geprüft werden.
