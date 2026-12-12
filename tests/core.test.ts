import 'fake-indexeddb/auto'
import { describe, expect, it, beforeEach, vi } from 'vitest'
import { blank, createRecord, countWords, textOf, version, id } from '../src/core/document'
import { openStorage, apply, recover, load, Journal } from '../src/core/storage'
import { validateSnapshot } from '../src/export/files'
import { templates } from '../src/core/templates'
import { Library } from '../src/core/library'

const memory = new Map<string, string>()
beforeEach(() => {
  memory.clear()
  vi.stubGlobal('localStorage', {
    setItem: (k: string, v: string) => { memory.set(k, v); Object.defineProperty(localStorage, k, { enumerable: true, configurable: true, value: v }) },
    getItem: (k: string) => memory.get(k) ?? null,
    removeItem: (k: string) => { memory.delete(k); delete (localStorage as unknown as Record<string, unknown>)[k] },
  })
})
const open = () => openStorage(`test-${id()}`)
const flush = () => new Promise(resolve => setTimeout(resolve, 30))

describe('Dokumentformat', () => {
  it('accepts all eight templates and preserves text', () => {
    expect(templates).toHaveLength(8)
    templates.forEach(t => expect(textOf(validateSnapshot(t.snapshot))).toEqual(textOf(t.snapshot)))
  })
  it('counts German words and preserves Unicode', () => {
    expect(countWords('Grüße aus München – größer, schöner.')).toBe(5)
  })
  it('rejects unsafe links, external images, invalid layout and unknown nodes', () => {
    for (const block of [{ type: 'script' }, { type: 'image', attrs: { src: 'https://tracker.test/pixel' } }, { type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }]) {
      expect(() => validateSnapshot({ ...blank(), content: [block] })).toThrow()
    }
    expect(() => validateSnapshot({ ...blank(), page: { ...blank().page, margin: -20 } })).toThrow()
  })
})
describe('Dauerhafte Speicherung und Wiederherstellung', () => {
  it('initializes once without duplicate documents', async () => {
    const db = await open()
    expect((await load(db)).documents).toHaveLength(4)
    expect((await load(db)).documents).toHaveLength(4)
    db.close()
  })
  it('atomically stores a document with its checkpoint', async () => {
    const db = await open(); const { doc, versions } = createRecord(blank())
    await apply(db, { doc, versions })
    expect(await db.get('documents', doc.id)).toEqual(doc)
    expect(await db.get('versions', versions[0].id)).toEqual(versions[0]); db.close()
  })
  it('preserves stale-tab content as a safety version', async () => {
    const db = await open(); const { doc, versions } = createRecord(blank('A'))
    await apply(db, { doc, versions })
    const newer = { ...doc, revision: id(), head: { ...doc.head, title: 'B' } }
    await apply(db, { doc: newer, base: doc.revision, versions: [] })
    const stale = { ...doc, revision: id(), head: { ...doc.head, title: 'C' } }
    const conflict = await apply(db, { doc: stale, base: doc.revision, versions: [] })
    expect(conflict?.snapshot.title).toBe('B')
    expect((await db.get('documents', doc.id))?.head.title).toBe('C'); db.close()
  })
  it('replays a crash journal once without duplicate restored documents', async () => {
    const db = await open(); const { doc, versions } = createRecord(blank())
    localStorage.setItem('vellaro:pending:crash:'+doc.id, JSON.stringify({ doc, versions }))
    await recover(db); await recover(db)
    expect(await db.count('documents')).toBe(1)
    expect(await db.count('versions')).toBe(1)
    expect(memory.size).toBe(0);db.close()
  })
  it('does not overwrite newer persisted work during recovery', async () => {
    const db = await open(); const { doc, versions } = createRecord(blank('new'), 2000)
    await apply(db, { doc, versions })
    const old = { ...doc, edited: 1000, revision: id(), head: blank('old') }
    localStorage.setItem('vellaro:pending:crash:'+doc.id, JSON.stringify({ doc: old, versions: [] }))
    await recover(db)
    expect((await db.get('documents', doc.id))?.head.title).toBe('new')
    expect((await db.getAll('versions')).some(v => v.snapshot.title === 'old')).toBe(true);db.close()
  })
  it('journals synchronously before the IDB promise resolves', async () => {
    const db=await open(); const journal=new Journal(db); const { doc,versions }=createRecord(blank())
    const pending=journal.commit({doc,versions});expect(memory.size).toBe(1)
    await pending;expect(memory.size).toBe(0);db.close()
  })
  it('restores forward in the same document, protecting the working draft', async () => {
    const db=await open(); const lib=await Library.open(db)
    const original=lib.current.id; const count=lib.getState().documents.length
    const old=version(lib.current,'manual','Früher')
    lib.edit({title:'Ungesicherter Gedanke'})
    lib.replace(old.snapshot,old)
    expect(lib.current.id).toBe(original)
    expect(lib.getState().documents.length).toBe(count)
    expect(lib.getState().versions.some(v=>v.kind==='safety' && v.snapshot.title==='Ungesicherter Gedanke')).toBe(true)
    expect(lib.getState().versions[0].restoredFrom).toBe(old.id)
    await flush();lib.dispose()
  })
  it('creates named checkpoints even without changes and persists them', async () => {
    const db=await open();const lib=await Library.open(db)
    const v=lib.checkpoint('manual','Abgabe')!
    await flush()
    expect((await db.get('versions',v.id))?.label).toBe('Abgabe');lib.dispose()
  })
})
