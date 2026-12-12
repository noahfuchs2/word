# Vellaro-Dokumentformat v1

Eine `.vellaro.json`-Datei ist UTF-8-JSON:

```json
{
  "format": "vellaro",
  "version": 1,
  "document": {
    "title": "Mein Bericht",
    "page": {
      "size": "A4",
      "landscape": false,
      "margin": 22,
      "font": "Source Serif 4",
      "fontSize": 13,
      "lineHeight": 1.58,
      "accent": "#6651ce",
      "header": "",
      "footer": "Mein Bericht · 2026",
      "numbers": true
    },
    "content": [
      { "type": "paragraph", "attrs": { "variant": "label" }, "content": [{ "type": "text", "text": "FORSCHUNGSBERICHT" }] },
      { "type": "heading", "attrs": { "level": 1 }, "content": [{ "type": "text", "text": "Ein guter Titel" }] },
      { "type": "paragraph", "attrs": { "variant": "byline" }, "content": [{ "type": "text", "text": "Ada Beispiel · 12. Dezember 2026" }] },
      { "type": "heading", "attrs": { "level": 2 }, "content": [{ "type": "text", "text": "1. Einleitung" }] },
      { "type": "paragraph", "content": [
        { "type": "text", "text": "Ein klarer Gedanke. " },
        { "type": "text", "text": "Präzise formuliert.", "marks": [{ "type": "bold" }] }
      ] },
      { "type": "blockMath", "attrs": { "latex": "E = mc^2" } }
    ]
  },
  "assets": {}
}
```

## Typografische Konventionen

- `heading` Level 1 = großer Dokumenttitel; 2 = Kapitel; 3 und 4 = Unterkapitel.
- `paragraph.attrs.variant`: `label` (kleine Akzent-Versalien), `byline`, `caption` oder `null` (Fließtext).
- Absatzattribute `textAlign`: `left`, `center`, `right`, `justify`; `indent`: 0–8; `spacing`: Zeilenhöhe.
- Grundschrift über `page.font` statt jeden Textknoten einzeln formatieren. Enthaltene Schriften: Source Serif 4, Inter, Lora, IBM Plex Mono; Systemschriften Georgia, Arial und Times New Roman sind ebenfalls erlaubt.
- `margin`: 8–45 mm; Grundschrift 8–32 pt; Zeilenhöhe 1–2,5. Formate: A4, A5, Letter.
- `pageBreak` ist ein inhaltlicher Seitenwechsel. **Automatische Seiten und Zwischenräume gehören nicht ins JSON.** Sie werden aus den Browser-Schriftmetriken berechnet.
- Keine leeren `text`-Knoten erzeugen. Ein leerer Absatz ist `{ "type": "paragraph" }`.

## Unterstützter Inhaltsbaum

`paragraph`, `heading`, `text`, `hardBreak`, `pageBreak`, `horizontalRule`, `image`, `bulletList`, `orderedList`, `listItem`, `taskList`, `taskItem`, `blockquote`, `codeBlock`, `table`, `tableRow`, `tableCell`, `tableHeader`, `inlineMath`, `blockMath`.

Listen enthalten `listItem` (Checklisten `taskItem` mit `checked`); Listeneinträge enthalten Absätze. Tabellen enthalten Zeilen, dann Zellen, dann Absätze. Zellen unterstützen `colspan`, `rowspan`, `colwidth`. Formeln besitzen `attrs.latex`.

Marks: `bold`, `italic`, `underline`, `strike`, `code`, `subscript`, `superscript`, `accent`, `link`, `highlight`, `textStyle`. Beispiele:

```json
[
  { "type": "accent" },
  { "type": "link", "attrs": { "href": "https://example.org" } },
  { "type": "highlight", "attrs": { "color": "#f9e69e" } },
  { "type": "textStyle", "attrs": { "color": "#6651ce", "fontFamily": "Inter", "fontSize": "14pt" } }
]
```

Links dürfen nur http(s), mailto oder tel verwenden. Kein HTML, JavaScript, CSS oder Remote-Bild-URLs einschleusen. Unbekannte Knoten/Marks werden zurückgewiesen; unbekannte Attribute entfernt. Import begrenzt Größe (50 MB), Tiefe (30) und Knotenanzahl (50.000).

## Bilder

```json
{
  "document": {
    "content": [ { "type": "image", "attrs": { "src": "asset:bild1", "alt": "Beschreibender Alternativtext", "align": "center" } } ]
  },
  "assets": { "asset:bild1": "data:image/png;base64,..." }
}
```

Dieses Fragment in ein vollständiges Dokument einsetzen. JPEG, PNG, GIF, WebP; maximal ca. 15 MB pro Bild. Base64 ist ohne Zeilenumbrüche anzugeben. Beim Import werden Referenzen auf SHA-256-basierte lokale Asset-IDs umgeschrieben. `width`/`height` optional in CSS-Pixeln, maximal auf Inhaltsbreite begrenzt; für zuverlässige DOCX-Ausgabe PNG/JPEG verwenden. Das mitgelieferte Beispielbild ist auch intern als `asset:alpen` verfügbar, beim Export jedoch vollständig enthalten.

## Importieren und Bearbeiten

- Vollständige Datei über die Dokumentbibliothek → „JSON / DOCX öffnen“. Das erzeugt bewusst ein neues Dokument.
- Den aktuellen Stand innerhalb desselben Dokuments ändern: **Ansicht → JSON bearbeiten**. Hier nur das innere `document`-Objekt bearbeiten. Der bisherige Stand wird vor Übernahme im Verlauf geschützt.
- Einfaches `document`-Objekt ohne Umschlag wird ebenfalls akzeptiert. Bei Bildern müssen die referenzierten Assets bereits lokal existieren oder über einen vollständigen Umschlag mitgeliefert werden.
- Export speichert den aktuellen Stand, nicht die lokale Versionsdatenbank. Versionen sind appinterne Metadaten und nicht für die Agentenbearbeitung erforderlich.
- Wiederherstellung verwendet einen neuen Verlaufseintrag mit `parent` und `restoredFrom`; IDs und Zeitstempel nicht selbst manipulieren.
