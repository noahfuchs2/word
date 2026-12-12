import { createRecord, defaultPage, fullDate, version, type Block, type Page, type Snapshot } from './document'

export const text = (value: string, bold = false): Block => ({ type: 'text', text: value, ...(bold ? { marks: [{ type: 'bold' }] } : {}) })
export function paragraph(value = '', variant?: string): Block {
  return { type: 'paragraph', ...(variant ? { attrs: { variant } } : {}), ...(value ? { content: [text(value)] } : {}) }
}
const p = paragraph
const h = (value: string, level = 2): Block => ({ type: 'heading', attrs: { level }, content: [text(value)] })
const title = (value: string) => h(value, 1)
const label = (value: string) => p(value, 'label')
const meta = (value: string) => p(value, 'byline')
const rule: Block = { type: 'horizontalRule' }
const br: Block = { type: 'pageBreak' }
const list = (items: string[], ordered = false): Block => ({
  type: ordered ? 'orderedList' : 'bulletList', content: items.map(value => ({ type: 'listItem', content: [p(value)] })),
})
const table = (rows: string[][]): Block => ({
  type: 'table', content: rows.map((row, index) => ({ type: 'tableRow', content: row.map(cell => ({
    type: index ? 'tableCell' : 'tableHeader', content: [p(cell)],
  })) })),
})
const quote = (value: string): Block => ({ type: 'blockquote', content: [p(value)] })
const topic = (n: number, value: string): Block => ({
  type: 'heading', attrs: { level: 2 }, content: [
    { type: 'text', marks: [{ type: 'accent' }], text: `${n}.` }, text(` ${value}`),
  ],
})
const make = (name: string, content: Block[], page: Partial<Page> = {}): Snapshot => ({
  title: name, page: { ...defaultPage, ...page }, content,
})

const intro = [
  label('Forschungsbericht'), title('Die Alpen im Wandel'),
  meta('Dr. Lena Hoffmann   ·   12. September 2026'),
  { type: 'image', attrs: { src: 'asset:alpen', alt: 'Alpenglühen über den Gipfeln und Nebel im Tal' } },
  topic(1, 'Einleitung'),
  p('Die Alpen gehören zu den faszinierendsten Landschaften Europas. Sie sind nicht nur Lebensraum für Millionen von Menschen, sondern auch ein sensibles Ökosystem, das auf klimatische Veränderungen besonders deutlich reagiert.'),
  p('Wo sich noch vor wenigen Jahrzehnten mächtige Gletscher über die Hänge zogen, kommen heute Fels, Geröll und kleine Seen zum Vorschein. Der Wandel zeigt sich aber nicht nur im Hochgebirge. Er reicht bis in die Dörfer und Städte am Fuß der Berge.'),
  p('Dieser Bericht untersucht, wie sich die alpine Landschaft verändert und welche Möglichkeiten sich für die Menschen vor Ort ergeben. Im Mittelpunkt stehen drei eng miteinander verbundene Bereiche: Klima, Wasser und biologische Vielfalt.'),
]
const climate = [
  br, topic(2, 'Klimatische Veränderungen'),
  p('Die Höhenlage prägt das Klima eines Alpentals. Während in den tieferen Lagen bereits die Obstbäume blühen, kann an den Nordhängen noch eine geschlossene Schneedecke liegen. Schon kleine Verschiebungen der Temperatur verändern dieses Zusammenspiel.'),
  h('Schnee und Eis', 3),
  p('Fällt der Niederschlag im Winter als Regen statt als Schnee, fließt das Wasser viel früher ab. Eine dünnere Schneedecke schmilzt im Frühling schneller. Der dunkle Boden nimmt dann mehr Sonnenenergie auf und erwärmt sich stärker.'),
  p('Ein Gletscher reagiert langsamer. Seine Größe hängt davon ab, wie viel Schnee über viele Winter hinweg liegen bleibt und wie viel Eis in den Sommermonaten schmilzt. Für eine verlässliche Einschätzung braucht es deshalb lange Messreihen.'),
  topic(3, 'Folgen für das Ökosystem'),
  p('An den oberen Rändern der Bergwälder wachsen junge Bäume an Stellen, die früher zu kalt waren. Auf den offenen Flächen darüber geraten Pflanzen in Bedrängnis, die auf kurze Sommer und karge Böden spezialisiert sind.'),
  table([['Lebensraum', 'Beobachtung', 'Mögliche Folge'], ['Gletschervorfeld', 'Freiliegender Boden', 'Neue Pionierarten'], ['Bergwald', 'Längere Wachstumszeit', 'Höhere Baumgrenze'], ['Alpiner Bach', 'Frühere Schneeschmelze', 'Weniger Sommerwasser']]),
  p('Tab. 1   Beispiele für Veränderungen entlang der Höhenstufen.', 'caption'),
]
const outlook = [
  br, topic(4, 'Perspektiven für die Region'),
  p('Die Folgen der Erwärmung verteilen sich ungleich über das Jahr. Gemeinden benötigen gerade dann viel Wasser, wenn Bäche wenig davon führen. Gleichzeitig müssen sie in anderen Monaten mit großen Wassermengen innerhalb weniger Stunden umgehen.'),
  p('Eine wichtige Rolle spielen daher Böden und Feuchtgebiete. Intakte Auen geben einem Fluss mehr Platz und halten bei Hochwasser einen Teil des Wassers zurück. Moore speichern Niederschläge und geben sie langsam an ihre Umgebung ab.'),
  quote('Ein einzelner Messpunkt beschreibt einen Ort. Erst der Blick vom Gipfel bis ins Tal zeigt, wie die Veränderungen zusammenhängen.'),
  h('Handlungsfelder', 3),
  list(['Lokale Messreihen ausbauen und für die Bevölkerung zugänglich machen.', 'Feuchtgebiete schützen und naturnahe Flussläufe wiederherstellen.', 'Landwirtschaft, Tourismus und Wasserversorgung gemeinsam planen.']),
]
const conclusion = [
  topic(5, 'Fazit'),
  p('Der Wandel der Alpen lässt sich an vielen kleinen Beobachtungen ablesen: am ersten schneefreien Tag, an der Temperatur eines Bachs oder an der Höhe, in der eine Pflanze noch wächst. Zusammengenommen ergeben diese Beobachtungen ein Bild, das Regionen bei konkreten Entscheidungen hilft.'),
  p('Die nächste Erhebung soll deshalb Messstationen an den Hängen mit Aufzeichnungen aus den Tälern verbinden. So lässt sich erkennen, an welchen Stellen ein gezielter Eingriff besonders viel bewirkt.'),
]
const report = (content: Block[]) => make('Die Alpen im Wandel', content, { footer: 'Die Alpen im Wandel   ·   Forschungsbericht' })
const alps = report([...intro, ...climate, ...outlook, ...conclusion])

const business: Partial<Page> = { font: 'Inter', fontSize: 11, lineHeight: 1.52, accent: '#315fab' }
const proposal = make('Projektvorschlag', [
  label('Strategie  /  2026'), title('Projektvorschlag'), meta('Atelier Nord   ·   München   ·   Projekt 04'), rule,
  h('Ein grüner Innenhof'), p('Auf der bisher ungenutzten Hoffläche entsteht ein gemeinsamer Garten. Eine schattige Sitzecke und bepflanzte Beete machen den Hof auch im Sommer zu einem angenehmen Treffpunkt.'),
  h('Ziele und Vorgehen'), list(['Bedarf mit den Bewohnerinnen und Bewohnern ermitteln', 'Entwurf und Kostenrahmen abstimmen', 'Pflanzaktion im Frühjahr organisieren'], true),
  h('Zeitplan'), table([['Phase', 'Zeitraum', 'Verantwortung'], ['Bestandsaufnahme', 'Januar', 'Projektleitung'], ['Planung', 'Februar', 'Landschaftsbau'], ['Umsetzung', 'März – April', 'Gemeinschaft']]),
  h('Nächster Schritt'), p('Gemeinsame Begehung des Innenhofs und Freigabe des Budgets.'),
], { ...business, accent: '#21766e' })
const minutes = make('Meetingnotizen', [
  label('Team  /  Produkt'), title('Meetingnotizen'), meta(`Wochenplanung   ·   ${fullDate()}`), rule,
  h('Teilnehmende'), p('Lena Hoffmann, Noah Berger, Emil Wagner'), h('Tagesordnung'),
  list(['Rückblick auf die vergangene Woche', 'Meilensteine für die nächste Veröffentlichung', 'Verteilung der offenen Aufgaben'], true),
  h('Entscheidungen'), p('Die neue Fassung wird zunächst intern getestet. Das Team sammelt Rückmeldungen bis Freitag in einem gemeinsamen Dokument.'),
  h('Aufgaben'), table([['Aufgabe', 'Wer', 'Bis'], ['Testplan erstellen', 'Lena', 'Dienstag'], ['Prototyp prüfen', 'Noah', 'Mittwoch'], ['Ergebnisse auswerten', 'Emil', 'Freitag']]),
], { ...business, accent: '#b16b17' })
const cv = make('Lebenslauf', [
  label('Lebenslauf'), title('Lena Hoffmann'), meta('Umweltwissenschaftlerin   ·   München   ·   lena@example.org'), rule,
  h('Profil'), p('Umweltwissenschaftlerin mit Erfahrung in der Analyse alpiner Ökosysteme. Ich verbinde Feldforschung mit Datenvisualisierung und Wissenschaftskommunikation.'),
  h('Berufserfahrung'), h('Wissenschaftliche Mitarbeiterin', 3), meta('Institut für Höhenforschung   ·   seit 2022'),
  list(['Koordination interdisziplinärer Forschungsprojekte', 'Auswertung langjähriger Temperaturmessungen und Publikation der Ergebnisse']),
  h('Projektassistenz', 3), meta('Forschungsgruppe Bergwald   ·   2019 – 2022'), p('Organisation von Feldstudien und Aufbereitung der Messdaten.'),
  h('Ausbildung'), p('M. Sc. Umweltwissenschaften   ·   2019'), h('Kenntnisse'), p('Geodatenanalyse, Python, R   ·   Deutsch, Englisch, Französisch'),
], { ...business, numbers: false, accent: '#704680' })
const letter = make('Geschäftsbrief', [
  label('Studio West'), meta('Elisa Kern  ·  Weststraße 12  ·  80331 München'), rule,
  p('Büro für Gestaltung\nFrau Nele Ritter\nGartenstraße 41\n10115 Berlin'), p(),
  { ...p(`München, ${fullDate()}`), attrs: { textAlign: 'right' } },
  h('Unser gemeinsames Projekt'), p('Sehr geehrte Frau Ritter,'),
  p('vielen Dank für das freundliche Gespräch und die ausführlichen Informationen zu Ihrem Vorhaben. Im Anhang finden Sie wie vereinbart unseren ersten Entwurf und einen Vorschlag für den Zeitplan.'),
  p('Gern stelle ich Ihnen die einzelnen Schritte in einem persönlichen Gespräch vor. Teilen Sie mir bitte mit, welcher Termin Ihnen in der kommenden Woche am besten passt.'),
  p('Mit freundlichen Grüßen'), p(), p('Elisa Kern'),
], { ...business, numbers: false, margin: 25, accent: '#39475e' })
const study = make('Wissenschaftliche Arbeit', [
  label('Seminararbeit  /  Geografie'), title('Stadtklima und Grünflächen'), meta('Lena Hoffmann   ·   Seminar für Stadtgeografie   ·   Sommersemester 2026'), rule,
  h('Zusammenfassung'), p('Die Arbeit untersucht den Einfluss städtischer Grünflächen auf die nächtliche Lufttemperatur. Im Fokus steht der Vergleich zwischen dicht bebauten und durchgrünten Wohngebieten.'),
  topic(1, 'Fragestellung'), p('Wie verändert sich die Temperatur in Abhängigkeit vom Abstand zur nächsten Grünfläche?'),
  topic(2, 'Methodik'), p('Für jeden Standort wird das arithmetische Mittel der gemessenen Temperaturen bestimmt.'),
  { type: 'blockMath', attrs: { latex: '\\bar{T} = \\frac{1}{n} \\sum_{i=1}^{n} T_i' } },
  topic(3, 'Ergebnisse'), p('Hier werden die Messreihen ausgewertet und die wichtigsten Befunde gegenübergestellt.'),
  topic(4, 'Diskussion'), p('Einordnung der Ergebnisse, Grenzen der Untersuchung und weiterführende Fragen.'),
  h('Literatur'), p('Nachname, Vorname (Jahr): Titel. Erscheinungsort: Verlag.'),
], { fontSize: 12, margin: 25, accent: '#29476d', footer: 'Stadtklima und Grünflächen' })
const offer = make('Angebot', [
  label('Atelier Nord   /   Gestaltung'), title('Angebot Nr. 1024'), meta(`${fullDate()}   ·   Gültigkeit: 30 Tage`), rule,
  h('Neugestaltung einer Broschüre'), p('Wir bedanken uns für Ihre Anfrage. Für Konzeption, Gestaltung und Druckvorbereitung bieten wir folgende Leistungen an:'),
  table([['Leistung', 'Umfang', 'Betrag'], ['Konzept und Entwurf', '6 Stunden', '480,00 €'], ['Gestaltung und Satz', '12 Stunden', '960,00 €'], ['Druckvorbereitung', '2 Stunden', '160,00 €'], ['Zwischensumme', '', '1.600,00 €'], ['Umsatzsteuer', '19 %', '304,00 €'], ['Gesamtbetrag', '', '1.904,00 €']]),
  h('Bedingungen'), p('Zwei Korrekturrunden sind im Preis enthalten. Die Lieferung erfolgt innerhalb von drei Wochen nach Auftragserteilung.'), p('Wir freuen uns auf die Zusammenarbeit.'), p('Atelier Nord'),
], { ...business, numbers: false, accent: '#b74833' })
const essay = make('Essay', [
  label('Perspektiven'), title('Die leisen Orte'), meta('Ein Essay von Lena Hoffmann'), rule,
  p('Als der letzte Zug den Bahnhof verlässt, hört man plötzlich das Wasser im Bach hinter den Gleisen. Es war die ganze Zeit da. Nur der Lärm hatte es unsichtbar gemacht.'),
  h('Eine Frage der Aufmerksamkeit'), p('Es gibt Orte, die sich erst erschließen, wenn man eine Weile bleibt. An diesem kleinen Bahnhof reicht eine halbe Stunde. Lange genug, um die Schritte auf dem Kies von den Geräuschen des Waldes unterscheiden zu können.'),
  quote('Manchmal beginnt eine Reise damit, dass man stehen bleibt.'), p('Der nächste Zug kommt erst am Abend.'),
], { font: 'Lora', accent: '#9a5036', margin: 26 })

export interface Template { group: string; snapshot: Snapshot; name: string; id?: string }
export const templates: Template[] = [
  { group: 'Studium', snapshot: alps, name: 'Forschungsbericht' },
  { group: 'Beruf', snapshot: cv, name: 'Lebenslauf' },
  { group: 'Beruf', snapshot: letter, name: 'Geschäftsbrief' },
  { group: 'Beruf', snapshot: proposal, name: 'Projektvorschlag' },
  { group: 'Studium', snapshot: study, name: 'Wissenschaftliche Arbeit' },
  { group: 'Beruf', snapshot: offer, name: 'Angebot' },
  { group: 'Beruf', snapshot: minutes, name: 'Besprechungsprotokoll' },
  { group: 'Persönlich', snapshot: essay, name: 'Essay' },
]

// The example's timeline contains actual, independently restorable drafts.
export function examples(now = Date.now()) {
  const at = (minutes: number) => now - minutes * 60000
  const sample = createRecord(report(intro.slice(0, 6)), at(1530))
  const step = (content: Block[], label: string, minutes: number) => {
    sample.doc.head = report(content)
    const item = version(sample.doc, label ? 'manual' : 'auto', label || 'Automatisch gespeichert', at(minutes))
    sample.doc.last = item.id
    sample.versions.push(item)
  }
  step(intro, 'Erster Entwurf', 1360)
  step([...intro, ...climate.slice(0, 6)], '', 165)
  step([...intro, ...climate], 'Kapitel ergänzt', 112)
  step([...intro, ...climate, ...outlook.slice(0, 4)], '', 52)
  step([...intro, ...climate, ...outlook], 'Ausblick überarbeitet', 19)
  sample.doc.head = alps
  sample.doc.edited = now
  return [sample, createRecord(proposal, at(200)), createRecord(minutes, at(520)), createRecord(cv, at(2800))]
}
