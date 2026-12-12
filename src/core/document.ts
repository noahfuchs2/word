import type { JSONContent } from '@tiptap/core'

export type Block = JSONContent
export const fonts = ['Source Serif 4', 'Inter', 'Lora', 'IBM Plex Mono', 'Georgia', 'Arial', 'Times New Roman'] as const
export const papers = { A4: [210, 297], A5: [148, 210], Letter: [215.9, 279.4] } as const
export interface Page {
  size: keyof typeof papers
  landscape: boolean
  margin: number
  font: typeof fonts[number]
  fontSize: number
  lineHeight: number
  accent: string
  header: string
  footer: string
  numbers: boolean
}
export const defaultPage: Page = {
  size: 'A4', landscape: false, margin: 22,
  font: 'Source Serif 4', fontSize: 13, lineHeight: 1.58,
  accent: '#6651ce', header: '', footer: '', numbers: true,
}
export const gap = 24
export const mm = 96 / 25.4
export function pageSize(settings: Page) {
  const [w, h] = papers[settings.size]
  const width = Math.round((settings.landscape ? h : w) * mm)
  const height = Math.round((settings.landscape ? w : h) * mm)
  const x = Math.round(settings.margin * mm)
  const y = Math.round(settings.margin * mm * 0.84)
  return { width, height, x, y, stride: height + gap, textWidth: width - 2 * x, textHeight: height - 2 * y }
}

// A snapshot has no local paths, preferences, timestamps or database metadata.
export interface Snapshot {
  title: string
  page: Page
  content: Block[]
}
export type VersionKind = 'initial' | 'auto' | 'manual' | 'restore' | 'import' | 'safety'
export interface Version {
  id: string
  docId: string
  parent?: string
  restoredFrom?: string
  time: number
  kind: VersionKind
  label: string
  snapshot: Snapshot
}
export interface DocumentRecord {
  id: string
  revision: string
  created: number
  edited: number
  favorite: boolean
  trashed?: number
  template?: boolean
  head: Snapshot
  last: string
}
export interface Preferences {
  name: string
  spellcheck: boolean
  language: string
  interval: number
}
export const defaults: Preferences = { name: 'Lena Hoffmann', spellcheck: true, language: 'de-DE', interval: 30 }
export type Outline = { index: number; level: number; text: string }

export function id() {
  return crypto.randomUUID()
}
export function version(doc: DocumentRecord, kind: VersionKind, label: string, time = Date.now()): Version {
  return { id: id(), docId: doc.id, parent: doc.last || undefined, time, kind, label, snapshot: doc.head }
}
export function createRecord(head: Snapshot, time = Date.now(), template = false) {
  const doc: DocumentRecord = {
    id: id(), revision: id(), head, created: time, edited: time, favorite: false, template, last: '',
  }
  const initial = version(doc, 'initial', 'Dokument erstellt', time)
  doc.last = initial.id
  return { doc, versions: [initial] }
}
export const blank = (title = 'Unbenanntes Dokument'): Snapshot => ({
  title, page: { ...defaultPage }, content: [{ type: 'paragraph' }],
})
export const cleanTitle = (v: string) => v.trim().replace(/[\r\n]+/g, ' ').slice(0, 140) || 'Unbenanntes Dokument'
export const asDoc = (snapshot: Snapshot): Block => ({ type: 'doc', content: snapshot.content })
export const sameContent = (a: Snapshot, b: Snapshot) => a === b || JSON.stringify(a) === JSON.stringify(b)
export function plain(block: Block): string {
  switch (block.type) {
    case 'text': return block.text || ''
    case 'hardBreak': case 'pageBreak': return '\n'
    case 'inlineMath': case 'blockMath': return block.attrs?.latex || ''
    case 'image': return ''
    default: return (block.content || []).map(plain).join(
      ['paragraph', 'heading', 'codeBlock'].includes(block.type || '') ? '' : '\n',
    )
  }
}
export const textOf = (snapshot: Snapshot) => plain(asDoc(snapshot))
export function countWords(text: string) {
  return text.match(/[\p{L}\p{N}]+(?:[-’',.]?[\p{L}\p{N}]+)*/gu)?.length || 0
}
export const outlineOf = (snap: Snapshot): Outline[] => snap.content.flatMap((b, index) =>
  b.type === 'heading' && plain(b).trim() ? [{ index, level: b.attrs?.level || 1, text: plain(b) }] : [],
)
export const wordLabel = (n: number) => `${n.toLocaleString('de-DE')} ${n === 1 ? 'Wort' : 'Wörter'}`
export const clock = (n: number) => new Date(n).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
export const fullDate = (date = new Date()) => date.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
export function day(n: number, now = new Date()) {
  const date = new Date(n)
  if (date.toDateString() === now.toDateString()) return 'Heute'
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  return date.toDateString() === yesterday.toDateString() ? 'Gestern' : fullDate(date)
}
export const numericDate = (n: number) => new Date(n).toLocaleDateString('de-DE')
