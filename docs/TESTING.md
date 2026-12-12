# Prüfprotokoll und manuelle Abnahme

Stand: 12. Dezember 2026. Umgebung: Debian Linux, Node 22.22.3, Go 1.26.4, headless Chromium 158.

## Automatisiert

- TypeScript im Strict-Modus und Vite-Produktionsbuild.
- 11 Vitest-Tests: alle Vorlagen, Unicode-Wortzählung, Importvalidierung, Initialisierung ohne Duplikate, atomare Speicherung, konkurrierende Tabs, Crashjournal, neuere Daten bei Recovery, synchroner Journalbeginn, verlustschützende Wiederherstellung und benannte persistierte Sicherungspunkte.
- Playwright: dreiseitige A4-Ansicht, echte Schrift, Bild und Verlauf; Autosave nach Neuladen; Strg+S und persistenter benannter Meilenstein; Wiederherstellung ohne zusätzliches Dokument und mit Sicherheitsversion; Vorlagen, Fettformatierung, Suche/Ersetzen, JSON- und DOCX-Downloads; JSON-Rundlauf mit Bild; lange Absätze und Paginierung ohne Layout-Artefakte im Dokumentformat.
- Standalone-HTML unter `file://` in Chromium: Editor, Schrift, Bild, lokale Speicherung und drei Seiten ohne Webserver vorhanden.
- Beispiel-PDF über Chromium-Druckengine: drei A4-Seiten, eingebettetes Bild, auswählbarer Text, kein zusätzliches Leerblatt. Visuelle Kontrolle der ersten Seite.
- Windows EXEs: Cross-Build mit `GOOS=windows GOARCH=amd64 CGO_ENABLED=0`, PE x64 / GUI-Subsystem statisch geprüft.

## Unter Windows noch erforderlich

Keine Windows-VM und kein Wine verfügbar. **Folgendes ist nicht als getestet anzusehen:**

1. EXE auf aktuellem Windows 10/11 x64 starten, mit vorhandener/fehlender WebView2 Runtime.
2. Setup ohne Administratorrechte; Verknüpfungen auf Desktop/im Startmenü und Eintrag unter Apps prüfen.
3. App neu öffnen, Arbeitsstand und Verlauf prüfen. HTML-/Browserprofil und Desktopprofil sind getrennt.
4. PDF-Druckdialog und Dateidownloads in WebView2 bestätigen.
5. JSON mit Bildern exportieren, auf anderes Profil übertragen und Inhalt vergleichen.
6. Gleichzeitige Fenster, abruptes Beenden, Speicherknappheit und große Dokumente prüfen.
7. Deinstallation: Programmdateien/Verknüpfungen entfernen, Dokumentprofil behalten.
8. SmartScreen-/Antiviren-/Unternehmensrichtlinien beachten; Binärdateien sind nicht signiert.

## Layoutgrenzen

Einzelne extrem hohe Tabellenzeilen, Bilder oder verschachtelte Blöcke können größer als eine Seite sein. In diesem Fall Inhalte teilen oder verkleinern. Es handelt sich nicht um die Word-/LaTeX-Layoutengine. PDF vor Veröffentlichung ansehen. DOCX ist ein Basisformat-Austausch, kein verlustfreier Konverter; Formeln und komplexe Strukturen prüfen.

## Ergänzung: Arbeitsfläche und Performance

- Zwei zusätzliche Browser-Tests (insgesamt 8 Browser- und 11 Unit-Tests): Menüband/Seitenleiste ausblenden, gespeicherte Ansicht nach Reload, Fokusmodus und Wiederherstellung der vorherigen Ansicht per Esc/Strg+F1.
- Eingabe-Smoke-Test: 129 Zeichen im bestehenden dreiseitigen Dokument, 17 gebündelte Layoutläufe in ca. 1,9 Sekunden einschließlich Eingabe/Prüfwartezeit. Arbeitsstand nach Reload vorhanden. Kein kontrollierter Vorher/Nachher-Benchmark; keine allgemeine Prozentangabe zur Beschleunigung.
- Speichervorgänge bleiben unmittelbar; nur visuelle Seitenberechnungen werden bis zu 80 ms gebündelt. Beim Drucken wird die Paginierung synchron aktualisiert.

## Ergänzung: Lesbarkeit und Tastenkürzel

Insgesamt 21 Tests (11 Unit-/Speicher-Tests, 10 Browser-Tests). Zusätzliche Abnahme: Seitenleisten per Tastatur auch bei Fokus im Dokument; Fokusmodus; echtes Fullscreen-API ein/aus; Tastenkürzel-Dialog, keine Ansichtsänderung hinter geöffnetem Dialog, unveränderter Dokumenttext. Schriftgrößen wichtiger UI-Metadaten mindestens 10 px, Dokument-Grundschrift weiterhin 13 pt / drei Beispielseiten. Native Windows-F11-/WebView2-Unterstützung weiterhin nicht separat getestet.

## Ergänzung: Klickposition und Hover-Flächen

23 Tests insgesamt (11 Unit-/Speicher-Tests, 12 Browser-Tests). Nachgestellt: Klick in einen großen nicht-editierbaren Seitenzwischenraum nach Fokuswechsel bewegt die Scrollposition unerwartet. Die Paginierungs-Widgets verwenden jetzt eine explizite Positionsauswahl am nahen Seitenrand ohne Scroll-Anforderung statt nativer Caret-Heuristik. Regression bei 65 %, 85 % und 100 % Zoom: kein Scrollsprung, Editor fokussiert, Text unverändert. Normale Textklicks und modifizierte Auswahlklicks bleiben unverändert. Scroll-Ankerkorrekturen sind im Editor-Scrollbereich deaktiviert.

Hover-Regressionsprüfung: Fokus-/Verlaufsschalter, Statusaktionen, Menütabs, kleine Importaktion und Versionseinträge haben seitliches Padding, abgerundete Ecken und eine sichtbare Hover-Fläche. Dokument- und Druck-Layout unverändert.

## Build-Artefakte ohne Git

`downloads/` und generierte Lizenz-/Paketdateien sind nicht versioniert. Der Build wurde mit zuvor weggeräumtem Ausgabeordner erneut ausgeführt; `npm run package:win` erzeugt beide EXEs, die Offline-HTML, Prüfsummen, Lizenzen, kopierte Anleitung und ein ZIP ohne externe ZIP-Werkzeuge. `npm run test:package` prüft anschließend exakte ZIP-Inhalte (keine veralteten Dateien), Übereinstimmung mit den Einzeldateien, SHA-256-Prüfsummen und Windows-x64-PE-Header. GitHub Actions führt dieselbe Paketprüfung aus und lädt `downloads/` als CI-Artefakt hoch. Historische Commits bleiben unverändert.

## Produktwebsite

Drei weitere Playwright-Tests mit separater statischer Preview: richtige Versions-/Commit-Anzeige, reale EXE/ZIP/HTML-/Lizenz-Downloads (EXE mit MZ-Dateikopf), FAQ, Start des integrierten Browser-Editors sowie 390-px-Mobilansicht ohne horizontales Überlaufen sowie Betrieb unter dem Projekt-Unterpfad `/word/`. Website-Build validiert die Download-Prüfsummen vor dem Kopieren. Öffentliches Pages-Deployment war wegen fehlender API-Berechtigung zum Aktivieren von Pages nicht direkt möglich; Einrichtungsschritt ist dokumentiert. Website-Build und Paketbau unter Linux geprüft; nativer Windows-Start weiterhin nicht neu getestet.

## Adaptive Laptop-Ansicht

Sieben weitere Editor-Integrationstests, insgesamt 33 Tests (11 Unit, 19 Editor-Browser, 3 Website-Browser), plus Paketprüfung. Viewports 1366×768, 1280×720, 1024×640, 820×600 und 390×844: initial volle Editorbreite, mehr als 75 % der Höhe als Arbeitsbereich, keine horizontale Überbreite bei automatischer Seitenbreite, schließbare Leisten-Panels, erreichbare Werkzeuge und Exportdialog im Fenster. Zusätzlich Fensterwechsel Laptop/Desktop mit bewahrten Desktoppräferenzen und manuellem Zoom; Tastaturfokus im Panel; neues Dokument anlegen, tippen und nach Reload wiederfinden. 1366×768 und 390×844 visuell geprüft. Die Messungen beziehen sich auf CSS-Pixel, nicht auf ein bestimmtes Windows-Skalierungsgerät. Native Windows-Prüfung bleibt separat erforderlich.

## Build-Voraussetzungen und npm-Audit

Vitest 4.1.12 ersetzt die verwundbaren Testwerkzeug-Abhängigkeiten; `npm audit` für alle Abhängigkeiten meldet bei Prüfung null bekannte Schwachstellen. Vier Node-Buildtool-Tests prüfen fehlendes Go, alte/ungültige Versionsausgabe, unterstützte Versionen/Pfade mit Leerzeichen und andere Startfehler. Die Go-Prüfung läuft vor dem Frontend-Build sowie beim direkten Aufruf des Paket-Skripts. Der native Windows-Installationslauf wird dadurch nicht ersetzt.

## Windows-Icon und integrierter Fensterrahmen

`npm run package:win` rendert `desktop/icon.svg` in neun Icongrößen (16–256 px)
und versieht Portable und Setup mit PE-Icon-/Versionsressourcen. Erst danach
wird die Portable-EXE ins Setup eingebettet und werden Prüfsummen erstellt.
`npm run test:package` prüft auch diese Ressourcen und den eingebetteten Payload.
Verknüpfungen und die Deinstallationsliste verwenden das Icon der installierten EXE.
Alle Binärdateien bleiben generierte, nicht versionierte Ausgaben.

Die Windows-App verwendet die eigene Kopfzeile zum Ziehen und Doppelklicken
(Maximieren/Wiederherstellen), mit drei integrierten Fensterknöpfen. Randbereiche
starten natives Größenändern; Windows-Fensterstile und Alt+Leertaste bleiben
bestehen. Alt+F4 und Schließen warten auf die lokale Speicherung; bei einem
Speicherproblem ist Abbrechen möglich. Browser und HTML-Download bekommen keine
zusätzlichen Fensterknöpfe. Die Desktop-Bridge ist auf feste Fensterbefehle und
die lokale App-URL eingeschränkt.

**Manuell auf Windows 10/11 prüfen (hier nicht nativ ausgeführt):**
- Portable und Setup: Explorer-, Taskleisten-, Desktop- und Startmenü-Icon;
  bei alten angehefteten Verknüpfungen diese lösen und neu anheften (Iconcache).
- Keine zweite Titelzeile; Ziehen, Doppelklick, Minimieren und Wiederherstellen;
  Windows+Pfeiltasten, Alt+Leertaste und Alt+F4; Taskleiste beim Maximieren frei.
- Alle acht Ränder/Ecken, mehrere Monitore und 100/125/150/200 % Skalierung;
  Windows-Snap per Ziehen/Tastatur. Das Windows-11-Snap-Hovermenü über dem
  HTML-Maximierenknopf wird nicht nachgebildet.
- Sofort nach einer Eingabe schließen und neu öffnen: Inhalt bleibt erhalten.
- Falls ein Grafik-/Windowsproblem auftritt, startet die Umgebungsvariable
  `VELLARO_NATIVE_TITLEBAR=1` mit dem klassischen Windows-Rahmen als Rückfall.

Sechs zusätzliche Playwright-Tests simulieren ausschließlich die Bridge und
prüfen Browser-Abgrenzung, feste Befehle, Maximierungszustand, Speicherschutz
und die Kopfzeile bei 1280/640 CSS-Pixeln. Sie ersetzen keinen Windows-Laufzeittest.

Layout-Regression der Desktop-Fenstersteuerung: Der Resize-Container muss als
fixiertes Overlay außerhalb des CSS-Grids bleiben (`pointer-events: none` am
Container, `auto` nur an den schmalen Rändern). Vier zusätzliche Tests prüfen
bei 1280, 1427, 1512 und 1920 CSS-Pixeln die vollständige Workspace-Höhe,
Kopfzeilenposition, Seitenleisten-Geometrie und Eingaben nach Maximieren und
Wiederherstellen. Damit wird nicht nur die Sichtbarkeit der Fensterknöpfe,
sondern auch die Anordnung des Editors abgesichert.
