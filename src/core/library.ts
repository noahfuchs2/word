import {
  blank, cleanTitle, createRecord, defaults, id, sameContent, version,
  type DocumentRecord, type Preferences, type Snapshot, type Version, type VersionKind,
} from './document'
import { initAssets } from './assets'
import { erase, Journal, load, openStorage, type Change, type Database } from './storage'
import { examples } from './templates'

export interface State {
  documents: DocumentRecord[]
  versions: Version[]
  preferences: Preferences
  active: string
  // Only external changes (restore, import etc.) reset the editor's undo stack.
  generation: number
  save: 'saved' | 'saving' | 'failed' | 'temporary'
}
const byTime = (a: Version, b: Version) => b.time - a.time
export const byEdited = (a: DocumentRecord, b: DocumentRecord) => b.edited - a.edited
export const regular = (d: DocumentRecord) => !d.trashed && !d.template

export class Library {
  private state: State
  private listeners = new Set<() => void>()
  private journal?: Journal
  private idle?: ReturnType<typeof setTimeout>
  private periodic?: ReturnType<typeof setTimeout>
  private writes = 0
  private failed = new Map<string, Change>()

  private constructor(private db: Database | undefined, initial: Awaited<ReturnType<typeof load>>) {
    if (db) this.journal = new Journal(db)
    const { documents, versions, selected, preferences } = initial
    const available = documents.filter(regular).sort(byEdited)
    this.state = {
      documents, versions: versions.sort(byTime), preferences, generation: 0,
      save: db ? 'saved' : 'temporary', active: available.find(d => d.id === selected)?.id || available[0]?.id || '',
    }
    if (!this.state.active) this.create(blank())
  }

  static async open(db?: Database) {
    const storage = db ?? await openStorage()
    await initAssets(storage)
    return new Library(storage, await load(storage))
  }
  static temporary() {
    const samples = examples()
    return new Library(undefined, {
      documents: samples.map(s => s.doc), versions: samples.flatMap(s => s.versions),
      preferences: defaults, selected: samples[0].doc.id,
    })
  }

  getState = () => this.state
  subscribe = (cb: () => void) => {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }
  private update(patch: Partial<State>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach(cb => cb())
  }
  get current() { return this.state.documents.find(d => d.id === this.state.active)! }
  private async persist(change: Change) {
    if (!this.journal) return
    this.writes++
    this.update({ save: 'saving' })
    try {
      const conflict = await this.journal.commit(change)
      if (conflict) this.update({ versions: [conflict, ...this.state.versions].sort(byTime) })
      this.failed.delete(change.doc.id)
    } catch {
      this.failed.set(change.doc.id, change)
    } finally {
      if (!--this.writes) this.update({ save: this.failed.size ? 'failed' : 'saved' })
    }
  }
  retry() {
    for (const change of this.failed.values()) {
      void this.persist({ ...change, versions: this.state.versions.filter(v => v.docId === change.doc.id) })
    }
  }
  private write(doc: DocumentRecord, added: Version[] = [], reset = false) {
    const before = this.state.documents.find(d => d.id === doc.id)
    doc = { ...doc, revision: id() }
    const documents = before ? this.state.documents.map(d => d === before ? doc : d) : [...this.state.documents, doc]
    const ids = new Set(added.map(v => v.id))
    const versions = added.length ? [...added, ...this.state.versions.filter(v => !ids.has(v.id))].sort(byTime) : this.state.versions
    this.update({ documents, versions, generation: this.state.generation + Number(reset) })
    const missing = this.failed.has(doc.id) ? versions.filter(v => v.docId === doc.id) : added
    void this.persist({ doc, versions: missing, base: before?.revision })
  }
  private cancelTimers() {
    clearTimeout(this.idle)
    clearTimeout(this.periodic)
    this.periodic = this.idle = undefined
  }
  private afterTyping() {
    clearTimeout(this.idle)
    this.idle = setTimeout(() => this.checkpoint(), this.state.preferences.interval * 1000)
    this.periodic ??= setTimeout(() => this.checkpoint(), 3 * 60 * 1000)
  }
  private changed(doc: DocumentRecord) {
    const last = this.state.versions.find(v => v.id === doc.last)
    return !last || !sameContent(last.snapshot, doc.head)
  }
  edit(patch: Partial<Snapshot>, doc = this.current) {
    const head = { ...doc.head, ...patch }
    if (patch.title !== undefined) head.title = cleanTitle(patch.title)
    this.write({ ...doc, head, edited: Date.now() })
    if (doc.id === this.state.active) this.afterTyping()
  }
  checkpoint(kind: VersionKind = 'auto', name?: string) {
    this.cancelTimers()
    const doc = this.current
    if (!doc || (kind !== 'manual' && !this.changed(doc))) return
    const count = this.state.versions.filter(v => v.docId === doc.id && v.kind === 'manual').length
    const label = name?.trim() || (kind === 'manual' ? `Sicherungspunkt ${count + 1}` : 'Automatisch gespeichert')
    const entry = version(doc, kind, label)
    this.write({ ...doc, last: entry.id }, [entry])
    return entry
  }
  // Restore is forward-only: preserve the working tree, then append a commit
  // pointing both to that checkpoint and to the requested historical snapshot.
  replace(head: Snapshot, from?: Version) {
    this.cancelTimers()
    const doc = this.current
    const added: Version[] = []
    if (this.changed(doc)) {
      added.push(version(doc, 'safety', from ? 'Vor Wiederherstellung' : 'Vor dem Import', Date.now() - 1))
    }
    const next = { ...doc, edited: Date.now(), head, last: added[0]?.id || doc.last }
    const item = version(next, from ? 'restore' : 'import', from ? `Wiederhergestellt: ${from.label}` : 'JSON übernommen')
    item.restoredFrom = from?.id
    next.last = item.id
    added.push(item)
    this.write(next, added, true)
  }
  renameVersion(item: Version, name: string) {
    this.write(this.current, [{ ...item, label: name.trim() || item.label, kind: item.kind === 'auto' ? 'manual' : item.kind }])
  }
  create(snapshot: Snapshot, template = false) {
    const { doc, versions } = createRecord(snapshot, Date.now(), template)
    this.write(doc, versions)
    if (!template) this.select(doc.id)
    return doc.id
  }
  select(docId: string) {
    if (docId === this.state.active) return
    if (this.current && !this.current.trashed && this.idle) this.checkpoint()
    this.cancelTimers()
    this.update({ active: docId })
    void this.db?.put('settings', docId, 'active').catch(() => this.update({ save: 'failed' }))
  }
  favorite(doc: DocumentRecord) {
    this.write({ ...doc, favorite: !doc.favorite })
  }
  trash(doc: DocumentRecord) {
    // Switch inside this synchronous action so the UI always has a current item.
    this.write({ ...doc, trashed: doc.trashed ? undefined : Date.now() })
    if (this.state.active === doc.id) {
      const next = this.state.documents.filter(regular).sort(byEdited)[0]
      if (next) this.select(next.id)
      else this.create(blank())
    }
  }
  async remove(doc: DocumentRecord) {
    if (!doc.trashed || doc.id === this.state.active) return
    if (this.db) await erase(this.db, doc.id)
    this.update({ documents: this.state.documents.filter(d => d.id !== doc.id), versions: this.state.versions.filter(v => v.docId !== doc.id) })
  }
  async configure(preferences: Preferences) {
    await this.db?.put('settings', preferences, 'preferences')
    this.update({ preferences })
  }
  onHide = () => {
    if (this.idle && document.visibilityState === 'hidden') this.checkpoint()
  }
  dispose() {
    this.cancelTimers()
    this.db?.close()
  }
}
