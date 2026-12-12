import { defaultPage, fonts, papers, type Snapshot, type Block } from '../core/document'
import { collectImages, storeImage } from '../core/assets'
import { safeLink } from '../editor/extensions'

export function download(data: Blob | string, name: string, type = 'application/json') {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data)
  const a = document.createElement('a')
  a.href = url
  a.download = name.replace(/[<>:"/\\|?*]/g, '-')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function exportJSON(snapshot: Snapshot) {
  download(JSON.stringify({ format: 'vellaro', version: 1, document: snapshot, assets: collectImages(snapshot) }, null, 2), `${snapshot.title}.vellaro.json`)
}
const types = new Set(['paragraph', 'heading', 'text', 'hardBreak', 'pageBreak', 'horizontalRule', 'image', 'bulletList', 'orderedList', 'listItem', 'taskList', 'taskItem', 'blockquote', 'codeBlock', 'table', 'tableRow', 'tableCell', 'tableHeader', 'inlineMath', 'blockMath'])
const marks = new Set(['bold', 'italic', 'underline', 'strike', 'code', 'link', 'highlight', 'textStyle', 'subscript', 'superscript', 'accent'])
const allowedAttrs = new Set(['variant', 'level', 'textAlign', 'indent', 'spacing', 'src', 'alt', 'title', 'width', 'height', 'align', 'start', 'checked', 'colspan', 'rowspan', 'colwidth', 'latex', 'language', 'href', 'target', 'rel', 'color', 'fontSize', 'fontFamily'])
export function validateSnapshot(value: unknown): Snapshot {
  if (!value || typeof value !== 'object') throw new Error('Kein gültiges Dokument.')
  const v = value as Snapshot
  if (typeof v.title !== 'string' || v.title.length > 140 || !Array.isArray(v.content) || !v.content.length) throw new Error('Titel oder Dokumentinhalt fehlt.')
  const p = v.page
  if (!p || !Object.hasOwn(papers, p.size) || !fonts.includes(p.font) || typeof p.landscape !== 'boolean' || typeof p.numbers !== 'boolean' || !/^#[0-9a-f]{6}$/i.test(p.accent)) throw new Error('Ungültige Seiteneinstellungen.')
  for (const [key, min, max] of [['margin', 8, 45], ['fontSize', 8, 32], ['lineHeight', 1, 2.5]] as const) {
    if (typeof p[key] !== 'number' || !Number.isFinite(p[key]) || p[key] < min || p[key] > max) throw new Error(`Ungültig: ${key}`)
  }
  for (const key of ['header', 'footer'] as const) if (typeof p[key] !== 'string' || p[key].length > 200) throw new Error('Kopf- oder Fußzeile ist ungültig.')
  let count = 0
  function cleanAttrs(attrs: Record<string, unknown> = {}) {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(attrs)) {
      if (!allowedAttrs.has(key) || !['string', 'number', 'boolean', 'object'].includes(typeof value)) continue
      if (typeof value === 'string' && value.length > 10000) throw new Error('Attribut zu lang.')
      if (key === 'href' && (typeof value !== 'string' || !safeLink(value))) throw new Error('Unsicherer Link im Dokument.')
      if (['color'].includes(key) && value !== null && !/^#[0-9a-f]{3,8}$/i.test(String(value))) throw new Error('Ungültige Farbe.')
      if (key === 'fontFamily' && value !== null && !fonts.includes(value as typeof fonts[number])) throw new Error('Unbekannte Schrift.')
      if (key === 'fontSize' && value !== null && !/^\d{1,2}(\.\d+)?(pt|px)$/.test(String(value))) throw new Error('Ungültige Schriftgröße.')
      if (key === 'src' && (typeof value !== 'string' || !/^asset:[a-zA-Z0-9]+$/.test(value))) throw new Error('Nur eingebettete lokale Bilder sind erlaubt.')
      if (['indent', 'spacing', 'level', 'width', 'height', 'colspan', 'rowspan', 'start'].includes(key) && value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 20000)) throw new Error('Ungültiges Zahlenattribut.')
      if (value !== null && typeof value === 'object' && (key !== 'colwidth' || !Array.isArray(value) || value.length > 100 || !value.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 20000))) throw new Error('Ungültiges Attribut.')
      result[key] = value
    }
    return result
  }
  function clean(block: Block, depth = 0): Block {
    if (++count > 50000 || depth > 30 || !block || !types.has(block.type || '')) throw new Error('Unbekannter oder zu komplexer Dokumentinhalt.')
    if (block.type === 'text' && (typeof block.text !== 'string' || !block.text.length)) throw new Error('Ungültiger Text.')
    const b: Block = { type: block.type }
    if (block.text !== undefined) b.text = block.text
    if (block.attrs) b.attrs = cleanAttrs(block.attrs)
    if (block.marks) b.marks = block.marks.map(m => {
      if (!marks.has(m.type)) throw new Error(`Unbekannte Formatierung: ${m.type}`)
      return { type: m.type, ...(m.attrs ? { attrs: cleanAttrs(m.attrs) } : {}) }
    })
    if (block.content) {
      if (!Array.isArray(block.content)) throw new Error('Inhalt muss eine Liste sein.')
      b.content = block.content.map(child => clean(child, depth + 1))
    }
    return b
  }
  return { title: v.title, page: { ...defaultPage, ...p }, content: v.content.map(b => clean(b)) }
}
export async function importJSON(file: File): Promise<Snapshot> {
  if (file.size > 50_000_000) throw new Error('Die Datei ist größer als 50 MB.')
  const value = JSON.parse(await file.text())
  if (value.format && (value.format !== 'vellaro' || value.version !== 1)) throw new Error('Nicht unterstützte Dateiversion.')
  const snapshot = validateSnapshot(value.document || value)
  const remap = new Map<string, string>()
  if (value.assets) {
    for (const [ref, data] of Object.entries(value.assets)) {
      if (typeof data !== 'string') throw new Error('Ungültiges Bild.')
      remap.set(ref, await storeImage(data))
    }
  }
  const embedded = collectImages(snapshot)
  for (const ref of Object.keys(embedded)) {
    if (!remap.has(ref) && !embedded[ref]) throw new Error(`Bild fehlt: ${ref}`)
  }
  function visit(b: Block) {
    if (b.type === 'image' && b.attrs) b.attrs.src = remap.get(b.attrs.src) || b.attrs.src
    b.content?.forEach(visit)
  }
  snapshot.content.forEach(visit)
  return snapshot
}
