# Vellaro

Eine eigenständige, lokal arbeitende Textverarbeitung für Windows und den Browser. Deutsche Oberfläche, hochwertiger Serifensatz, acht Vorlagen und ein Versionsverlauf, der nicht mit dem Schließen des Dokuments endet.

**Dies ist eine funktionsfähige erste Version, kein vollständiger Ersatz für Microsoft Word.** Der erfundene Produktname ist nicht markenrechtlich geprüft.

## Produktwebsite

Eine responsive Produktseite mit Installer-/Portable-/HTML-Downloads und Browser-Demo liegt als Quelltemplate unter `website/`. Nach jedem erfolgreichen Build auf `main` wird sie zusammen mit der App und den aktuellen Downloads via GitHub Pages veröffentlicht. Generierte Website-Dateien bleiben außerhalb von Git.

**Einmalig erforderlich:** Repository → Settings → Pages → Source: **GitHub Actions**. Zieladresse nach erfolgreichem Deployment: **https://noahfuchs2.github.io/word/**. Die Aktivierung konnte mit den vorhandenen API-Rechten nicht vorgenommen werden.

Lokal: `npm run build:site`, danach `npm run site:preview` → http://localhost:4174. Voraussetzungen wie beim Windows-Paketbau. Vollständige Einrichtung, Versionsveröffentlichung und alternatives Hosting: [`docs/WEBSITE.md`](docs/WEBSITE.md).

## Sofort ausprobieren

Build-Ausgaben werden **nicht in Git versioniert**. Zum schnellen Start aus dem geklonten Repository:

```sh
npm ci
npm run dev
```

Dann http://localhost:5173 öffnen. Dafür ist kein Go nötig.

Zum Erzeugen der Offline-HTML und Windows-Pakete (Node.js 22.12+, npm und Go 1.23+ im PATH):

```sh
npm ci
npm run package:win
```

Der Befehl baut die Oberfläche und erzeugt unter `downloads/` die folgenden Dateien. Ein separates ZIP-Programm ist nicht erforderlich. Alternativ unter **GitHub → Actions → Checks and Windows packages → erfolgreicher Lauf → Artifacts → Vellaro-Windows-x64** herunterladen (GitHub-Anmeldung kann erforderlich sein). Der Workflow ist auch manuell startbar.

| Datei | Verwendung |
|---|---|
| **Vellaro.html** | Ohne Installation in einem aktuellen Edge oder Chrome öffnen. Vollständig offline, keine CDN-Abhängigkeiten. |
| **Vellaro-Portable-x64.exe** | Unter Windows 10/11 x64 direkt starten, ohne Installation. |
| **Vellaro-Setup-x64.exe** | Benutzerbezogene Installation mit Desktop-/Startmenü-Verknüpfungen und Eintrag zur Deinstallation. Keine Administratorrechte erforderlich. |
| **Vellaro-Windows-x64.zip** | Vollständiges Paket mit beiden EXEs, Offline-HTML, Prüfsummen, Anleitung und Lizenzen. |
| **SHA256SUMS.txt** | SHA-256-Prüfsummen der drei Anwendungsdateien. |

Die EXE-Dateien benötigen **Microsoft Edge WebView2 Runtime**, auf Windows 11 normalerweise vorhanden. Offizieller Bezug: https://developer.microsoft.com/microsoft-edge/webview2/ . Die Runtime wird nicht mitgeliefert oder ungefragt heruntergeladen. Bei fehlender Runtime zeigt die App einen Hinweis; alternativ die HTML-Datei benutzen.

Die Windows-Dateien sind **nicht digital signiert**. Windows/SmartScreen kann daher warnen. Herkunft prüfen, lokale Sicherheitsrichtlinien beachten. Es gibt keinen automatischen Updater.

Die Windows-Binärdateien wurden unter Linux für Windows x64 cross-kompiliert und als PE-Dateien geprüft. **Ein Start, Installation, Deinstallation und nativer Druck auf einem echten Windows-Rechner konnten hier nicht getestet werden.** Browser-Tests ersetzen diese Windows-Prüfung nicht.

## Lesbarkeit und Tastenkürzel

Die kleinen UI-Beschriftungen sind auf etwa 10–11 px angehoben und dunkler gesetzt. Der Dokumentensatz und PDF-Seitenmaße bleiben unverändert.

| Tastenkürzel | Aktion |
|---|---|
| F11 | Echtes Vollbild ein/aus (falls Browser/WebView es erlaubt) |
| Strg+Umschalt+F | Fokusmodus ein/aus |
| Esc | Fokus verlassen; Vollbild behandelt der Browser |
| Strg+F1 | Menüband ein/aus |
| Strg+Alt+1 | Linke Seitenleiste ein/aus |
| Strg+Alt+2 | Versionsverlauf ein/aus |
| Strg+Umschalt+? | Übersicht der Ansichts-Tastenkürzel |

Die Übersicht ist auch unter **Ansicht → Tastenkürzel** sowie in der Hilfe erreichbar. Vollbild und Fokus sind unabhängig; Ansichts-Tastenkürzel ändern keine Dokumentinhalte. Bei geöffneten Dialogen werden die Leisten-Kürzel nicht ausgeführt. Auf dem Mac gilt ⌘ statt Strg, manche Tastaturen benötigen zusätzlich Fn. System/Browser können Kombinationen abfangen; bei gesperrter Fullscreen-API erscheint ein Hinweis. In der eingebetteten Vorschau kann Vollbild eingeschränkt sein.

## Kleine Laptops und skalierte Windows-Anzeigen

Unter 1400 CSS-Pixeln Fensterbreite wechselt die App in eine arbeitsflächenorientierte Ansicht – auch bei Windows-Anzeigeskalierung oder Browser-Zoom. Beide Seitenleisten sind zunächst geschlossen und öffnen bei Bedarf als überlagerte Panels statt den Editor schmaler zu machen. Schließen per Esc, Klick auf die abgedunkelte Fläche oder Schließen-Schalter; Tastaturfokus bleibt im geöffneten Panel. Die Desktop-Leistenpräferenzen werden dadurch nicht überschrieben.

Das Menüband startet dort eingeklappt. Ein Klick auf einen Tab oder Strg+F1 öffnet die Werkzeuge. **Seitenbreite** in der Statusleiste passt den Dokumentzoom an den verfügbaren Platz an; Zoomregler, +/− oder 100 % wechseln wieder zur manuellen Ansicht. Die Anpassung verändert weder Dokumentformat noch Schriftgrößen im Export. Beim Wechsel in ein kleines Fenster wird die Breitenanpassung erneut aktiviert.

Geprüfte Größen: 1366×768, 1280×720, 1024×640, 820×600 und 390×844. Auf schmalen Fenstern kann die Werkzeugzeile horizontal gescrollt werden, statt den gesamten Editor zu verbreitern. Auf sehr schmalen Handy-Displays ist eine ganze A4-Seite naturgemäß klein; dort kann man für besser lesbaren Text manuell hineinzoomen.

## Mehr Platz zum Schreiben

- Die obere Leiste ist kompakter (48 px Titelzeile statt 69 px, schlankere Tabs/Werkzeuge).
- Pfeil oben rechts oder **Strg+F1**: Menüband ein-/ausklappen. Die Tabs bleiben erreichbar; ein Klick darauf öffnet die Werkzeuge wieder.
- Schalter oben links: linke Dokument-/Gliederungsleiste ein-/ausblenden.
- **Fokus** oben rechts oder **Strg+Umschalt+F**: beide Seitenleisten und das gesamte Menüband ausblenden. **Esc** oder „Fokus verlassen“ stellt die vorherige Ansicht wieder her.
- Ansichtseinstellungen werden lokal gemerkt, auch nach Neustart. Sie sind nicht Teil des Dokuments oder dessen Versionsverlaufs.

Performance: Paginierung bündelt schnelle Eingabefolgen in höchstens etwa einem Layoutlauf je 80 ms. Wortzählung, Gliederung und Versionsfilter werden zwischengespeichert; reine Layouttransaktionen rendern nicht mehr die gesamte Oberfläche neu. Das sofortige Speicherjournal/IndexedDB-Speichern wird nicht verzögert. Dies sind gezielte Optimierungen, kein Versprechen einer pauschalen Beschleunigung auf jeder Hardware.

## Funktionen

- Formatierter Text, Überschriften, Fett/Kursiv/Unterstrichen/Durchgestrichen, Schriftarten/-größen, Textfarbe und Hervorhebung.
- Absatz-Ausrichtung, Einzüge, Zeilenabstand, Aufzählungen, Nummerierung und Checklisten.
- Tabellen mit veränderbaren Spaltenbreiten, Zeilen/Spalten, verbundenen Zellen.
- Lokale eingebettete Bilder (auch über Zwischenablage oder Drag & Drop), sichere Links, Trennlinien, Seitenumbrüche und Datum.
- LaTeX-Mathematik über KaTeX, Formeln per Klick erneut bearbeiten.
- A4, A5, Letter, Hoch-/Querformat, Seitenränder, Grundschrift, Akzentfarbe, Kopf-/Fußzeilen und Seitenzahlen.
- Seitenansicht mit automatischer Paginierung, Zoom, Dokumentgliederung und Fokusmodus.
- Suche/Alle ersetzen (innerhalb von Textknoten; formatübergreifende Treffer sind nicht enthalten).
- Dokumentbibliothek, Favoriten, Papierkorb und eigene Vorlagen.
- Acht Vorlagen: Forschungsbericht, Lebenslauf, Geschäftsbrief, Projektvorschlag, wissenschaftliche Arbeit, Angebot, Besprechungsprotokoll und Essay. Beispieldaten sind fiktiv, keine wissenschaftlichen Belege.
- Portables JSON einschließlich eingebetteter Bilder; JSON-Quelltext direkt in der App bearbeiten.
- PDF über **Exportieren → Als PDF speichern** oder **Strg+P**. Im Systemdruckdialog „Als PDF speichern“ auswählen, Browser-Kopf-/Fußzeilen deaktivieren, Skalierung 100 %, Papierformat dem Dokument entsprechend. Der PDF-Text bleibt auswählbar.
- DOCX-Import und -Export als **Basis-Interoperabilität**, nicht verlustfrei. Komplexe Layouts, Kopf-/Fußzeilen, Formeln, Bildproportionen und Spezialformatierungen im Zielprogramm prüfen. Formeln werden im DOCX-Export als LaTeX-Text übernommen; WebP für DOCX vorher in PNG/JPEG umwandeln.

### Intelligente Versionen

1. Jede Eingabe aktualisiert sofort den lokalen Arbeitsstand in IndexedDB. Ein synchrones, kleines Schreibjournal in localStorage überbrückt einen Abbruch zwischen Eingabe und Datenbank-Transaktion.
2. Nach standardmäßig 30 Sekunden Schreibpause und spätestens nach drei Minuten kontinuierlichem Schreiben entsteht ein eigener automatischer Verlaufseintrag. Auch beim Dokumentwechsel oder Verlassen des Fensters wird ein ausstehender Stand festgehalten.
3. **Strg+S** fragt nach einem Namen für einen dauerhaften Sicherungspunkt. Der Arbeitsstand ist davon unabhängig bereits gespeichert.
4. Der Verlauf zeigt echte frühere Inhalte. Vor der Wiederherstellung gibt es einen Textvergleich und eine Bestätigung.
5. Wiederherstellung erzeugt einen neuen Stand **im selben Dokument**. Ungesicherte Änderungen bekommen vorher einen Sicherheitsstand. Es entstehen keine versteckten „Wiederhergestellt (2)“-Dokumente.
6. Veraltete Änderungen aus einem zweiten Fenster überschreiben dessen vorherigen Datenbankstand nicht unbemerkt: er bleibt als Sicherheitsversion erhalten. Kein Echtzeit-Merging; ein Neuladen kann zum Einlesen anderer Fenster nötig sein.
7. Speicherung und Versionen werden in derselben Datenbanktransaktion geschrieben. Fehler werden sichtbar angezeigt, mit erneutem Speichern und JSON-Notexport.

Kein Git muss installiert werden. Vollständige Snapshots sind bewusst einfach und nachvollziehbar; lokale Versionsanzahl ist nicht künstlich limitiert. Sehr lange Historien können entsprechend Speicher und RAM benötigen. Die Redo/Undo-Historie ist separat, auf 500 Schritte begrenzt, und nicht dauerhaft. Wiederherstellung setzt den Undo-Stack zurück; der dauerhafte Verlauf bleibt erhalten.

**Kein Speichersystem verhindert jeden Datenverlust.** Bei ausgeschöpftem Browser-Speicher, privatem Modus, gelöschten Websitedaten, Hardwaredefekt oder gelöschtem App-Profil können Daten verloren gehen. Regelmäßig JSON an einen anderen Ort exportieren. Ein JSON-Export enthält den **aktuellen Dokumentstand**, nicht die gesamte lokale Versionshistorie. Ein ausdrücklicher JSON-/DOCX-Dateiimport öffnet ein neues Bibliotheksdokument; das ist anders als „Wiederherstellen“ im Verlauf.

### Datenschutz und Speicherorte

Die Anwendung selbst hat keine Konten, Telemetrie, Cloud-Synchronisation, externen Schriftarten oder Netzwerkdienste. Bilddateien werden lokal gespeichert und über Inhalts-IDs dedupliziert; externe Bild-URLs sind nicht erlaubt. Betriebssystem, WebView2 oder Browser können unabhängig davon Netzwerkfunktionen haben.

- Browser: IndexedDB und localStorage unter der jeweiligen Herkunft. Vorschau, HTML-Datei und Desktop-App haben **getrennte** Speicher. Dokumente bei Bedarf über JSON übertragen. Datei-URLs und ihr Speicherverhalten hängen vom Browser ab; Pfad/Browser nicht ohne Backup wechseln.
- Windows-App und portable EXE: `%LOCALAPPDATA%\Vellaro\WebView2`. Die HTML-Oberfläche liegt unter `%LOCALAPPDATA%\Vellaro\app.html` und wird bei jedem Start aktualisiert. „Portable“ bedeutet **keine Installation**, nicht vollständig ohne Schreibzugriff oder Speicher nur neben der EXE.
- Installierte Programmdateien: `%LOCALAPPDATA%\Programs\Vellaro`.
- Deinstallation unter Windows Einstellungen → Apps → Vellaro. Benutzerprofil und Dokumente bleiben absichtlich erhalten. Erst nach einem Backup kann `%LOCALAPPDATA%\Vellaro` manuell gelöscht werden.

## Für KI-Agenten: offenes Dokumentformat

Siehe [`docs/FORMAT.md`](docs/FORMAT.md). UTF-8-JSON, Schema-Version 1, Tiptap/ProseMirror-Inhaltsbaum. Kein binäres Office-Archiv zum Erstellen guter Dokumente nötig.

## Entwicklung

Voraussetzungen: Node.js 22.12+ (getestet mit 22.22), npm; für Windows-Pakete Go 1.23+ (getestet mit Go 1.26.4).

```sh
npm ci
npm run dev                 # 0.0.0.0:5173; im Browser öffnen
npm test                    # 11 Unit-/Speicher-/Recovery-Tests
npx playwright install chromium
npm run test:e2e            # Browser-Integrationstests
npm run build               # TypeScript-Prüfung, eigenständiges dist/index.html
npm run package:win         # Cross-Build von jedem unterstützten Go-Host
```

`GO_BINARY` kann auf ein bestimmtes Go-Binary zeigen. Für einen vorhandenen Chromium-Browser `CHROMIUM_PATH=/pfad/zu/chromium npm run test:e2e` verwenden. In minimalen Linux-Containern müssen dessen Systembibliotheken vorhanden sein.

React/TypeScript/Vite, Tiptap/ProseMirror, IndexedDB via idb, KaTeX, docx/Mammoth; Windows-Hülle in Go mit WebView2. `desktop/vendor` enthält die festgelegten Go-Abhängigkeiten samt Lizenzen; der Windows-Build benötigt daher keinen Go-Moduldownload. Der Build bündelt die Oberfläche offline in einer HTML-Datei und bettet diese in beide EXEs ein.

Tests und Einschränkungen: [`docs/TESTING.md`](docs/TESTING.md). Drittanbieterhinweise werden beim Paketbau als `downloads/THIRD_PARTY_NOTICES.txt` erzeugt und im ZIP mitgeliefert.

## Bewusste Grenzen

Keine VBA-/Office-Makros, Änderungsverfolgung/Kommentare, Echtzeit-Teamarbeit, automatische Literaturverwaltung/Verzeichnisse/Fußnoten, Serienbriefe, ODT-Unterstützung, frei schwebende Textfelder oder vollwertige Word-Dateiformat-Kompatibilität. Rechtschreibprüfung kommt vom Browser und dessen installierten Wörterbüchern. Die Seitenengine ist für normale Dokumente ausgelegt; sehr hohe Tabellenzeilen, Bilder oder komplex verschachtelte Listen können eine Seite überschreiten. Solche Inhalte verkleinern/aufteilen und PDF vor Abgabe prüfen. Weder Namensverfügbarkeit noch Produktions-Sicherheitsfreigabe werden zugesichert.

### Was gehört in Git?

Quellcode, Lockfiles, Build-Skripte, Tests und Dokumentation werden versioniert. `dist/`, `downloads/`, generierte eingebettete Desktop-Dateien und andere Build-Ausgaben sind ignoriert. EXEs, ZIPs, gebündelte HTML, Prüfsummen und kopierte Anleitungen lassen sich mit `npm run package:win` neu erstellen. Die früher exportierten Beispiel-PDF-/JSON-Dateien gehören nicht mehr zum Build; das Beispieldokument ist in der App enthalten und kann dort exportiert werden.

Die wenigen DLLs unter `desktop/vendor` sind eine bewusste Ausnahme: fest versionierte Drittanbieter-Eingaben (WebView2 Loader) mit Lizenz, keine selbst erzeugten App-Binaries. Sie ermöglichen den vorhandenen Go-Build ohne Moduldownload.

Die Bereinigung entfernt die früheren Build-Dateien aus dem aktuellen Git-Stand, **nicht aus alten Commits**. Eine nachträgliche Historienbereinigung wäre ein separater, koordinierter Rewrite mit Auswirkungen auf bestehende Klone und wird nicht automatisch ausgeführt.

### Fehler: `spawnSync go ENOENT` beim Windows-Paketbau

Das ist kein erfolgreicher EXE-Build: Go fehlt oder ist im Terminal-PATH nicht verfügbar. Node.js 22.20.0 ist ausreichend. In PowerShell:

```powershell
winget install --id GoLang.Go -e
```

Danach PowerShell **neu öffnen**, `go version` prüfen (mindestens 1.23) und `npm run package:win` erneut ausführen. Alternativ Go von https://go.dev/dl/ installieren. Bei einer eigenen Installation kann z. B. `$env:GO_BINARY = "C:\Program Files\Go\bin\go.exe"` verwendet werden. Der Paketbau prüft Go jetzt vor dem Frontend-Build und meldet fehlende/zu alte Versionen verständlich.

Ohne Go sind `npm run dev` und `npm run build` möglich; letzteres erzeugt die eigenständig nutzbare `dist/index.html`. Bereits veröffentlichte Installer gibt es auf der Produktwebsite bzw. als CI-Artefakt, ohne lokalen Paketbau.

### npm-Sicherheitsmeldungen

Nicht blind `npm audit fix --force` ausführen. Nach `git pull` und `npm ci` sollte das aktualisierte Lockfile verwendet werden. Vitest wurde gezielt auf 4.1.12 aktualisiert, um die gemeldeten Testwerkzeug-Schwachstellen zu beheben; der vollständige `npm audit` meldete bei der Prüfung null bekannte Schwachstellen. Dies ist eine Momentaufnahme der npm-Advisory-Datenbank, keine allgemeine Sicherheitsgarantie. CI prüft künftig das vollständige Audit ab Schweregrad moderate.

### Windows-Fenster

Portable und Setup erhalten beim Build ein eingebettetes Vellaro-Icon in neun
Auflösungen. Die Windows-App integriert Minimieren, Maximieren/Wiederherstellen
und Schließen in ihre eigene Kopfzeile – ohne zusätzliche native Titelleiste.
Ziehen an freien Bereichen der Kopfzeile und Größenändern an den Rändern bleiben
möglich. Im Browser und HTML-Download bleibt die normale Browsersteuerung zuständig.
Hinweise zum Windows-Test und zur klassischen Titelleisten-Rückfalloption stehen
in [docs/TESTING.md](docs/TESTING.md).
