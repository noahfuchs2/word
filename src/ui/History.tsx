import { useState, useMemo } from 'react'
import { diffWords } from 'diff'
import { History, X, Bookmark, RotateCcw, ChevronRight, ShieldCheck, GitCompareArrows, Check, ArrowLeft } from 'lucide-react'
import type { Library, State } from '../core/library'
import { clock, day, textOf, countWords, type Version } from '../core/document'
import { IconButton, Modal } from './primitives'

export function HistoryPanel({ library, state, onClose, onCheckpoint, modal = false }: { modal?: boolean; library: Library; state: State; onClose: () => void; onCheckpoint: () => void }) {
  const [selected, setSelected] = useState<Version>()
  const [filter, setFilter] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const versions = useMemo(() => state.versions.filter(v => v.docId === state.active && (!filter || v.kind === 'manual')), [state.versions, state.active, filter])
  const current = library.current.head
  const comparison = useMemo(() => selected ? diffWords(textOf(selected.snapshot), textOf(current)) : [], [selected, current.content])
  let lastDay = ''
  return <aside className="history-panel" aria-label="Versionsverlauf" role={modal ? 'dialog' : undefined} aria-modal={modal ? true : undefined}>
    <div className="panel-heading"><div><History size={17}/><h2>Versionsverlauf</h2></div><IconButton icon={X} label="Verlauf schließen" onClick={onClose}/></div>
    <div className="history-intro"><span className="live-dot"/>Jede gute Idee bleibt erhalten.</div>
    <div className="history-actions"><button className="primary" onClick={onCheckpoint}><Bookmark size={15}/>Sicherungspunkt</button><button className={`icon-button ${filter ? 'active' : ''}`} onClick={() => setFilter(!filter)} title="Nur Sicherungspunkte" aria-label="Nur Sicherungspunkte"><Bookmark size={17}/></button></div>
    <div className="version-scroll"><div className="current-version"><div className="timeline-dot current"/><div><strong>Aktueller Stand</strong><small><span className="live-dot"/> {state.save === 'saved' ? 'Alle Änderungen gespeichert' : state.save === 'saving' ? 'Wird gespeichert …' : 'Lokale Sicherung prüfen'}</small></div><span className="badge">Jetzt</span></div>
    {versions.map((v, i) => {
      const group = day(v.time)
      const heading = group !== lastDay
      lastDay = group
      return <div key={v.id}>{heading && <div className="day-label">{group}</div>}<button className={`version-item ${v.kind === 'manual' ? 'milestone' : ''}`} onClick={() => { setSelected(v); setConfirm(false) }}>
        <div className="timeline-dot">{v.kind === 'manual' ? <Bookmark size={12}/> : v.kind === 'restore' ? <RotateCcw size={11}/> : <Check size={10}/>}</div>
        <div><strong>{v.label}</strong><small>{clock(v.time)}<span>·</span>{v.kind === 'manual' ? 'Sicherungspunkt' : v.kind === 'restore' ? 'Wiederherstellung' : v.kind === 'safety' ? 'Sicherheitskopie' : 'Automatisch'}</small>{v.kind === 'manual' && <span className="version-note">Bewusst festgehalten</span>}</div><ChevronRight size={14}/>
        {i === versions.length - 1 && <span className="timeline-end"/>}
      </button></div>
    })}</div>
    <div className="history-bottom"><ShieldCheck size={18}/><div><strong>Dein Verlauf. Dein Sicherheitsnetz.</strong><p>Wiederherstellen ersetzt den aktuellen Stand. Der vorherige bleibt im Verlauf – ohne Dokument-Duplikate.</p></div></div>
    {selected && <Modal wide title={confirm ? 'Diesen Stand wiederherstellen?' : selected.label} subtitle={`${day(selected.time)} um ${clock(selected.time)} · ${countWords(textOf(selected.snapshot))} Wörter`} onClose={() => setSelected(undefined)}>
      {confirm ? <div className="modal-body"><p>Dein aktueller Stand wird vorher gesichert. Die ausgewählte Version wird im selben Dokument fortgeführt. Du kannst jederzeit wieder zurück.</p></div> : <div className="compare-body"><div className="compare-legend"><GitCompareArrows size={16}/> Vergleich mit dem aktuellen Stand <span><del>Nur in dieser Version</del> <ins>Im aktuellen Stand</ins></span></div><div className="diff-text">{comparison.map((part, i) => part.added ? <ins key={i}>{part.value}</ins> : part.removed ? <del key={i}>{part.value}</del> : <span key={i}>{part.value}</span>)}</div></div>}
      <footer><button className="secondary" onClick={() => confirm ? setConfirm(false) : setSelected(undefined)}>{confirm && <ArrowLeft size={15}/>} {confirm ? 'Zurück' : 'Schließen'}</button><button className="primary" onClick={() => { if (!confirm) { setConfirm(true); return }; library.replace(selected.snapshot, selected); setSelected(undefined) }}><RotateCcw size={15}/>{confirm ? 'Sicher wiederherstellen' : 'Diese Version wiederherstellen'}</button></footer>
    </Modal>}
  </aside>
}
