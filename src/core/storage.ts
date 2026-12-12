import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { defaults, id, sameContent, version, type Preferences, type DocumentRecord, type Version } from './document'
import { examples } from './templates'

interface VellaroDB extends DBSchema {
  documents: { key: string; value: DocumentRecord }
  versions: { key: string; value: Version; indexes: { docId: string } }
  assets: { key: string; value: string }
  settings: { key: string; value: Preferences | string }
}
export type Database = IDBPDatabase<VellaroDB>
export interface Change { doc: DocumentRecord; versions: Version[]; base?: string }
const journalPrefix = 'vellaro:pending:'

// The current document and any new checkpoints must become visible together.
// An outdated editor must not silently destroy the work of another tab.
export async function apply(db: Database, change: Change, recovering = false) {
  const { doc, versions, base } = change
  const tx = db.transaction(['documents', 'versions'], 'readwrite', { durability: 'strict' })
  const docs = tx.objectStore('documents')
  const history = tx.objectStore('versions')
  const previous = await docs.get(doc.id)
  let conflict: Version | undefined
  if (previous?.revision === doc.revision) {
    await tx.done
    return
  }
  if (previous && previous.revision !== base && !sameContent(previous.head, doc.head)) {
    const keepPrevious = recovering && previous.edited >= doc.edited
    conflict = version(keepPrevious ? doc : previous, 'safety', keepPrevious ? 'Wiederhergestellte Sitzung' : 'Stand aus anderem Fenster')
    await history.put(conflict)
    if (!keepPrevious) await docs.put(doc)
  } else {
    await docs.put(doc)
  }
  for (const entry of versions) await history.put(entry)
  await tx.done
  return conflict
}

// A small per-tab write-ahead entry bridges a crash between input and IDB commit.
// Images are referenced by content id, never copied into this journal.
export class Journal {
  private prefix = journalPrefix + id() + ':'
  private pending = new Map<string, Change>()
  constructor(private db: Database) {}

  async commit(change: Change) {
    const key = this.prefix + change.doc.id
    const earlier = this.pending.get(key)
    const accumulated = earlier ? {
      doc: change.doc, base: earlier.base, versions: [...earlier.versions, ...change.versions],
    } : change
    this.pending.set(key, accumulated)
    try { localStorage.setItem(key, JSON.stringify(accumulated)) } catch { /* IDB remains authoritative. */ }
    const conflict = await apply(this.db, change)
    if (this.pending.get(key) === accumulated) {
      this.pending.delete(key)
      try { localStorage.removeItem(key) } catch { /* already persisted */ }
    }
    return conflict
  }
}

export async function recover(db: Database) {
  let keys: string[]
  try { keys = Object.keys(localStorage).filter(k => k.startsWith(journalPrefix)) }
  catch { return }
  for (const key of keys) {
    const raw = localStorage.getItem(key)
    if (!raw) continue
    let change: Change
    try { change = JSON.parse(raw) } catch { continue }
    if (!change.doc?.id || !Array.isArray(change.versions)) continue
    await apply(db, change, true)
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key)
  }
}

export function openStorage(name = 'vellaro') {
  return openDB<VellaroDB>(name, 1, {
    upgrade(db) {
      db.createObjectStore('documents', { keyPath: 'id' })
      db.createObjectStore('versions', { keyPath: 'id' }).createIndex('docId', 'docId')
      db.createObjectStore('assets')
      db.createObjectStore('settings')
    },
  })
}

export async function load(db: Database) {
  await recover(db)
  const tx = db.transaction(['documents', 'versions', 'settings'], 'readwrite')
  const settings = tx.objectStore('settings')
  if (!(await settings.get('initialized'))) {
    const records = examples()
    for (const { doc, versions } of records) {
      await tx.objectStore('documents').put(doc)
      for (const item of versions) await tx.objectStore('versions').put(item)
    }
    await settings.put(records[0].doc.id, 'active')
    await settings.put('yes', 'initialized')
  }
  const documents = await tx.objectStore('documents').getAll()
  const versions = await tx.objectStore('versions').getAll()
  const preferences = { ...defaults, ...await settings.get('preferences') as Preferences | undefined }
  const selected = await settings.get('active') as string | undefined
  await tx.done
  return { documents, versions, preferences, selected }
}

export async function erase(db: Database, docId: string) {
  const tx = db.transaction(['versions', 'documents'], 'readwrite')
  const store = tx.objectStore('versions')
  for (const key of await store.index('docId').getAllKeys(docId)) await store.delete(key)
  await tx.objectStore('documents').delete(docId)
  await tx.done
}
