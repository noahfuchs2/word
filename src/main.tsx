import { useEffect, useRef, useState, useMemo, useSyncExternalStore, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { generateJSON } from '@tiptap/core'
import { FileText, Plus, Search, History, Settings, Keyboard, Minimize, ChevronUp, ChevronDown, ArrowUpRight, PanelLeftClose, PanelLeftOpen, Bookmark, CloudCheck, Check, Download, Undo2, Redo2, Bold, Italic, Underline, Strikethrough, Highlighter, List, ListOrdered, ListChecks, AlignLeft, AlignCenter, AlignRight, AlignJustify, IndentDecrease, IndentIncrease, ImagePlus, Table2, Link, Sigma, Minus, Type, FilePlus2, Star, Trash2, X, LayoutTemplate, ShieldCheck, Maximize, Printer, Braces, Upload, RotateCcw } from 'lucide-react'
import { Library, byEdited, regular } from './core/library'
import { asDoc, blank, clock, countWords, fonts, fullDate, outlineOf, pageSize, textOf, wordLabel, type Page } from './core/document'
import { templates } from './core/templates'
import { asDataURL, storeImage } from './core/assets'
import { extensions, blockStyle, indent, safeLink, type Formula } from './editor/extensions'
import { paginate } from './editor/pagination'
import { exportJSON, importJSON, validateSnapshot } from './export/files'
import { exportWord } from './export/word'
import { HistoryPanel } from './ui/History'
import { Field, IconButton, Modal } from './ui/primitives'
import { viewShortcuts } from './ui/shortcuts'
import { useDesktop } from './ui/desktop'
import { WindowControls } from './ui/WindowControls'
import { useCompact } from './ui/responsive'
import { useView } from './ui/view'
import logo from './assets/logo.svg?inline'
import '@fontsource-variable/inter'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-700.css'
import '@fontsource/source-serif-4/latin-400-italic.css'
import '@fontsource/lora/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import 'katex/dist/katex.min.css'
import './styles/app.css'

type Dialog = 'templates' | 'export' | 'settings' | 'checkpoint' | 'layout' | 'link' | 'formula' | 'help' | 'library' | 'json' | 'shortcuts' | null
const tabs = ['Start', 'Einfügen', 'Layout', 'Ansicht']

function App({ library }: { library: Library }) {
  const state = useSyncExternalStore(library.subscribe, library.getState)
  const doc = library.current
  const snapshot = doc.head
  const [tab, setTab] = useState('Start')
  const [view, setView] = useView()
  const compact = useCompact()
  const [drawer, setDrawer] = useState<'left' | 'history' | null>(null)
  const [compactTools, setCompactTools] = useState(false)
  const ribbon = view.ribbon && (!compact || compactTools)
  const left = !view.focus && (compact ? drawer === 'left' : view.left)
  const history = !view.focus && (compact ? drawer === 'history' : view.history)
  const setLeft = (left: boolean) => {
    if (compact) { setDrawer(left ? 'left' : null); setView(v => ({ ...v, focus: false })) }
    else setView(v => ({ ...v, left, focus: false }))
  }
  const setHistory = (history: boolean) => {
    if (compact) { setDrawer(history ? 'history' : null); setView(v => ({ ...v, focus: false })) }
    else setView(v => ({ ...v, history, focus: false }))
  }
  const toggleRibbon = () => {
    if (compact) { setCompactTools(!ribbon); setView(v => ({ ...v, ribbon: true })) }
    else setView(v => ({ ...v, ribbon: !v.ribbon }))
  }
  useEffect(() => { setDrawer(null); setCompactTools(false) }, [compact])
  useEffect(() => { setDrawer(null) }, [state.active])
  const toggleFocus = () => { setDrawer(null); setView(v => ({ ...v, focus: !v.focus })) }
  const [dialog, setDialog] = useState<Dialog>(null)
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const update = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else notify('Vollbild wird hier nicht unterstützt. Nutze den Fokusmodus oder maximiere das Fenster.')
    } catch { notify('Vollbild ist hier nicht erlaubt. Nutze den Fokusmodus oder maximiere das Fenster.') }
  }
  const [pages, setPages] = useState(1)
  const [manualZoom, setManualZoom] = useState(85)
  const [fitWidth, setFitWidth] = useState(compact)
  const [availableWidth, setAvailableWidth] = useState(0)
  const zoom = fitWidth && availableWidth ? Math.max(25, Math.min(100, Math.floor(availableWidth / pageSize(snapshot.page).width * 100))) : manualZoom
  const setZoom = (value: number) => { setFitWidth(false); setManualZoom(value) }
  useEffect(() => { if (compact) setFitWidth(true) }, [compact])
  const [toast, setToast] = useState('')
  const desktop = useDesktop(library, setToast)
  const [checkpointName, setCheckpointName] = useState('')
  const [query, setQuery] = useState('')
  const [find, setFind] = useState(false)
  const [replace, setReplace] = useState('')
  const [searchIndex, setSearchIndex] = useState(0)
  const [formula, setFormula] = useState<Formula>({ latex: 'E = mc^2', block: true })
  const [link, setLink] = useState('https://')
  const [json, setJson] = useState('')
  const [error, setError] = useState('')
  const [group, setGroup] = useState('Alle')
  const fileInput = useRef<HTMLInputElement>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const area = canvas.current!
    const measure = () => {
      const css = getComputedStyle(area)
      setAvailableWidth(Math.max(1, area.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 4))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    measure()
    return () => observer.disconnect()
  }, [])
  const drawerTrigger = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!compact || !drawer) return
    drawerTrigger.current = document.activeElement as HTMLElement
    const panel = document.querySelector<HTMLElement>(drawer === 'left' ? '.sidebar' : '.history-panel')
    panel?.querySelector<HTMLElement>('button, a[href]')?.focus({ preventScroll: true })
    const handle = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panel || document.querySelector('dialog[open]')) return
      const controls = Array.from(panel.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]')).filter(el => el.getClientRects().length)
      if (!controls.length) return
      const first = controls[0], last = controls[controls.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handle)
    return () => { document.removeEventListener('keydown', handle); drawerTrigger.current?.focus({ preventScroll: true }) }
  }, [compact, drawer])
  const editor = useEditor({
    extensions: extensions(value => { setFormula(value); setDialog('formula') }),
    content: asDoc(snapshot),
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'document-content', 'aria-label': 'Dokument bearbeiten', lang: state.preferences.language, spellcheck: String(state.preferences.spellcheck) }, handlePaste: (_view, event) => {
      const image = Array.from(event.clipboardData?.files || []).find(f => f.type.startsWith('image/'))
      if (image) { void insertImage(image); return true }
      return false
    }, handleDrop: (_view, event) => {
      const image = Array.from(event.dataTransfer?.files || []).find(f => f.type.startsWith('image/'))
      if (image) { event.preventDefault(); void insertImage(image); return true }
      return false
    } },
    onUpdate: ({ editor }) => library.edit({ content: editor.getJSON().content || [] }),
  }, [])!
  // Decoration-only pagination transactions must not rerender the entire app.
  useEditorState({ editor, selector: ({ editor }) => JSON.stringify({
    from: editor.state.selection.from, to: editor.state.selection.to,
    marks: editor.state.storedMarks?.map(m => m.toJSON()),
    attrs: ['paragraph', 'heading', 'textStyle', 'link'].map(t => editor.getAttributes(t)),
    active: ['bold', 'italic', 'underline', 'strike', 'highlight', 'bulletList', 'orderedList', 'table'].map(t => editor.isActive(t)),
    undo: editor.can().undo(), redo: editor.can().redo(),
  }) })
  useEffect(() => {
    editor.commands.setContent(asDoc(library.current.head), { emitUpdate: false })
    canvas.current?.scrollTo({ top: 0 })
  }, [state.active, state.generation, editor, library])
  useEffect(() => {
    editor.view.dom.setAttribute('spellcheck', String(state.preferences.spellcheck))
    editor.view.dom.setAttribute('lang', state.preferences.language)
  }, [state.preferences, editor])
  useEffect(() => {
    let frame = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      // Coalesce bursts of input, but run at least every 80 ms while typing.
      if (timer !== undefined) return
      timer = setTimeout(() => {
        timer = undefined
        frame = requestAnimationFrame(() => setPages(paginate(editor, snapshot.page)))
      }, 80)
    }
    schedule()
    void document.fonts.ready.then(schedule)
    editor.on('update', schedule)
    window.addEventListener('resize', schedule)
    const root = editor.view.dom
    root.addEventListener('load', schedule, true)
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); editor.off('update', schedule); window.removeEventListener('resize', schedule); root.removeEventListener('load', schedule, true) }
  }, [editor, snapshot.page, state.active, state.generation, zoom])
  useEffect(() => {
    document.addEventListener('visibilitychange', library.onHide)
    const unload = (e: BeforeUnloadEvent) => {
      if (['failed', 'temporary', 'saving'].includes(library.getState().save)) { e.preventDefault(); e.returnValue = '' }
    }
    window.addEventListener('beforeunload', unload)
    return () => { document.removeEventListener('visibilitychange', library.onHide); window.removeEventListener('beforeunload', unload) }
  }, [library])
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.repeat) return
      if (e.key === 'Escape' && compact && drawer && dialog === null) { e.preventDefault(); setDrawer(null); return }
      if (e.key === 'F11' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && dialog === null) {
        e.preventDefault(); void toggleFullscreen(); return
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === '?') { e.preventDefault(); setDialog('shortcuts'); return }
      // View shortcuts never change layout behind an open form/dialog.
      if (dialog === null && (e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey) {
        if (e.code === 'Digit1') { e.preventDefault(); e.stopPropagation(); setLeft(!left); return }
        if (e.code === 'Digit2') { e.preventDefault(); e.stopPropagation(); setHistory(!history); return }
      }
      if (e.key === 'Escape' && view.focus && dialog === null) { e.preventDefault(); toggleFocus(); return }
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key === 'F1' && dialog === null) { e.preventDefault(); toggleRibbon(); return }
      if (e.shiftKey && e.key.toLowerCase() === 'f' && dialog === null) { e.preventDefault(); toggleFocus(); return }
      if (e.key.toLowerCase() === 's') { e.preventDefault(); setCheckpointName(''); setDialog('checkpoint') }
      if (e.key.toLowerCase() === 'p') { e.preventDefault(); print() }
      if (e.key.toLowerCase() === 'f') { e.preventDefault(); setFind(true) }
      if (e.key === 'Enter' && dialog === null) { e.preventDefault(); editor.chain().focus().insertContent({ type: 'pageBreak' }).run() }
    }
    document.addEventListener('keydown', keyboard, true)
    return () => document.removeEventListener('keydown', keyboard, true)
  })
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 4500); return () => clearTimeout(timer) }, [toast])
  useEffect(() => { setError('') }, [dialog])
  function notify(message: string) { setToast(message) }
  function openCheckpoint() { setCheckpointName(''); setDialog('checkpoint') }
  function updatePage(patch: Partial<Page>) { library.edit({ page: { ...library.current.head.page, ...patch } }) }
  async function insertImage(file: File) {
    try {
      if (file.size > 15_000_000) throw new Error('Bilder bitte unter 15 MB halten.')
      const src = await storeImage(await asDataURL(file))
      editor.chain().focus().setImage({ src, alt: file.name }).run()
    } catch (e) { notify((e as Error).message) }
  }
  function print() {
    paginate(editor, library.current.head.page)
    document.title = library.current.head.title
    document.documentElement.style.setProperty('--print-size', `${snapshot.page.size}${snapshot.page.landscape ? ' landscape' : ''}`)
    let style = document.getElementById('print-page')
    if (!style) { style = document.createElement('style'); style.id = 'print-page'; document.head.append(style) }
    const size = pageSize(snapshot.page)
    style.textContent = `@page { size: ${size.width / 96}in ${size.height / 96}in; margin: 0; }`
    window.print()
  }
  async function openFile(file: File) {
    try {
      if (/\.docx$/i.test(file.name)) {
        if (file.size > 30_000_000) throw new Error('DOCX bitte unter 30 MB halten.')
        const mammoth = await import('mammoth')
        const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { convertImage: mammoth.images.imgElement(async image => ({ src: '', 'data-asset': await storeImage(`data:${image.contentType};base64,${await image.read('base64')}`) })) })
        // Tiptap's parser strips scripts, handlers, unsupported tags and remote images.
        const content = generateJSON(result.value, extensions())
        const head = blank(file.name.replace(/\.docx$/i, ''))
        head.content = content.content || [{ type: 'paragraph' }]
        validateSnapshot(head)
        library.create(head)
        notify('DOCX importiert. Komplexes Layout und Formeln bitte prüfen.')
      } else {
        const head = await importJSON(file)
        editor.schema.nodeFromJSON(asDoc(head)).check()
        // A portable document opens explicitly as a new library entry.
        library.create(head)
        notify('Dokument mit eingebetteten Bildern importiert.')
      }
      setDialog(null)
    } catch (e) { notify(`Import fehlgeschlagen: ${(e as Error).message}`) }
  }
  const size = pageSize(snapshot.page)
  const words = useMemo(() => countWords(textOf(snapshot)), [snapshot.content])
  const outline = useMemo(() => outlineOf(snapshot), [snapshot.content])
  const documents = useMemo(() => state.documents.filter(regular).sort(byEdited), [state.documents])
  const matches: { from: number; to: number }[] = []
  if (find && query) editor.state.doc.descendants((n, pos) => {
    if (n.isText) {
      let at = 0
      const text = n.text!.toLocaleLowerCase()
      while ((at = text.indexOf(query.toLocaleLowerCase(), at)) !== -1) { matches.push({ from: pos + at, to: pos + at + query.length }); at += query.length }
    }
  })
  function goMatch(step: number) {
    if (!matches.length) return
    const i = (searchIndex + step + matches.length) % matches.length
    setSearchIndex(i)
    editor.chain().focus().setTextSelection(matches[i]).scrollIntoView().run()
  }
  const sheetStyle = { '--paper-width': `${size.width}px`, '--paper-height': `${size.height}px`, '--page-x': `${size.x}px`, '--page-y': `${size.y}px`, '--page-stride': `${size.stride}px`, '--doc-font': `"${snapshot.page.font}"`, '--doc-font-size': `${snapshot.page.fontSize}pt`, '--doc-line-height': snapshot.page.lineHeight, '--doc-accent': snapshot.page.accent, '--zoom': zoom / 100, '--page-count': pages } as CSSProperties
  const close = () => setDialog(null)
  const selectionCount = countWords(editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to))
  return <div className={`app ${!left ? 'left-closed' : ''} ${!history ? 'history-closed' : ''} ${!ribbon ? 'ribbon-collapsed' : ''} ${view.focus ? 'focus-mode' : ''} ${compact ? 'compact-layout' : ''} ${desktop.native ? 'native-window' : ''} ${desktop.maximized ? 'window-maximized' : ''}`}>
    {desktop.native && !desktop.maximized && <div className="native-resize-handles" aria-hidden="true">{(['n','ne','e','se','s','sw','w','nw'] as const).map(edge => <div key={edge} className={`native-resize-edge edge-${edge}`} onPointerDown={e => { if (e.button !== 0) return; e.preventDefault(); desktop.command(`resize-${edge}`) }}/>)}</div>}
    <input hidden ref={fileInput} type="file" accept=".json,.docx" onChange={e => { const f = e.target.files?.[0]; if (f) void openFile(f); e.target.value = '' }}/>
    <input hidden ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { const f = e.target.files?.[0]; if (f) void insertImage(f); e.target.value = '' }}/>
    {compact && (left || history) && <button className="drawer-backdrop" aria-label="Seitenleiste schließen" onClick={() => setDrawer(null)}/>}
    <aside className="sidebar" aria-label="Dokumentnavigation" role={compact && left ? 'dialog' : undefined} aria-modal={compact && left ? true : undefined}>
      {compact && <button className="drawer-close" onClick={() => setDrawer(null)}><X size={17}/>Schließen</button>}
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setDialog('library') }}><img src={logo}/><span>vellaro<span className="brand-dot">.</span></span></a>
      <button className="new-document" aria-label="Neues Dokument" onClick={() => setDialog('templates')}><Plus size={18}/>Neues Dokument<span>＋</span></button>
      <nav className="side-nav"><button className="selected" onClick={() => setDialog('library')}><FileText size={18}/>Meine Dokumente<span>{documents.length}</span></button><button onClick={() => setDialog('templates')}><LayoutTemplate size={18}/>Vorlagen<ArrowUpRight size={14}/></button></nav>
      <div className="section-label">ZULETZT BEARBEITET <button aria-label="Dokument importieren" title="JSON oder DOCX importieren" onClick={() => fileInput.current?.click()}><Plus size={15}/></button></div>
      <div className="recent-documents">{documents.slice(0, 6).map(d => <button key={d.id} className={`recent-doc ${d.id === state.active ? 'selected' : ''}`} onClick={() => { library.select(d.id); if (compact) setDrawer(null) }}><FileText size={16}/><div><span>{d.head.title}</span><small>{d.id === state.active ? 'Gerade geöffnet' : fullDate(new Date(d.edited))}</small></div>{d.favorite && <Star size={12}/>}</button>)}</div>
      <div className="sidebar-separator"/><div className="section-label">IN DIESEM DOKUMENT <span>{outline.length}</span></div>
      <nav className="outline">{outline.map(o => <button key={o.index} className={o.level === 1 ? 'outline-title' : o.level > 2 ? 'outline-sub' : ''} onClick={() => {
        let pos = 0
        for (let i = 0; i < o.index; i++) pos += editor.state.doc.child(i).nodeSize
        editor.commands.setTextSelection(pos + 1)
        editor.view.domAtPos(pos + 1).node.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        if (compact) setDrawer(null)
      }}><span className="outline-mark"/>{o.text}</button>)}</nav>
      <div className="sidebar-bottom"><div className="local-note"><ShieldCheck size={17}/><div><strong>Deine Worte bleiben bei dir.</strong><span>Lokal gespeichert. Ohne Cloud-Zwang.</span></div></div><button className="profile" onClick={() => setDialog('settings')}><span className="avatar">{state.preferences.name.split(' ').map(n => n[0]).slice(0, 2).join('')}</span><span><strong>{state.preferences.name}</strong><small>Persönlicher Arbeitsbereich</small></span><Settings size={17}/></button></div>
    </aside>
    <section className="workspace" inert={compact && (left || history) ? true : undefined}>
      <header className="topbar" onMouseDown={e => {
        if (!desktop.native || e.button !== 0 || e.detail > 1 || (e.target as HTMLElement).closest('button,input,select,a,textarea,[role="button"]')) return
        e.preventDefault(); desktop.command('drag')
      }} onDoubleClick={e => {
        if (!desktop.native || (e.target as HTMLElement).closest('button,input,select,a,textarea,[role="button"]')) return
        desktop.command('maximize')
      }}><div className="document-name">{desktop.native && <button className="native-app-icon" aria-label="Windows-Fenstermenü" title="Windows-Fenstermenü (Alt+Leertaste)" onClick={() => desktop.command('system-menu')}><img src={logo} alt=""/></button>}<IconButton icon={left ? PanelLeftClose : PanelLeftOpen} label={left ? 'Linke Seitenleiste ausblenden' : 'Linke Seitenleiste einblenden'} title="Linke Seitenleiste (Strg+Alt+1)" onClick={() => setLeft(!left)}/><span className="breadcrumb">Dokumente <span>/</span></span><input aria-label="Dokumenttitel" value={snapshot.title} onChange={e => library.edit({ title: e.target.value })}/><IconButton icon={Star} label="Favorit" active={doc.favorite} onClick={() => library.favorite(doc)}/></div><div className="topbar-actions"><button className="subtle focus-toggle" aria-pressed={view.focus} onClick={toggleFocus} title="Fokusmodus (Strg+Umschalt+F), Esc zum Verlassen"><Maximize size={16}/>{view.focus ? 'Fokus verlassen' : 'Fokus'}</button><IconButton icon={ribbon ? ChevronUp : ChevronDown} label={ribbon ? 'Menüband einklappen (Strg+F1)' : 'Menüband ausklappen (Strg+F1)'} onClick={toggleRibbon}/><span className={`saved-indicator ${state.save}`}><CloudCheck size={16}/>{state.save === 'saved' ? 'Gespeichert' : state.save === 'saving' ? 'Speichert …' : 'Nicht gesichert'}</span><button className={`subtle history-toggle ${history ? 'active' : ''}`} title="Versionsverlauf (Strg+Alt+2)" onClick={() => setHistory(!history)}><History size={16}/>Verlauf</button><button className="export-button" onClick={() => setDialog('export')}><Download size={15}/>Exportieren<ChevronDown size={13}/></button></div>{desktop.native && <WindowControls maximized={desktop.maximized} command={desktop.command} onClose={desktop.requestClose}/>}</header>
      <div className="ribbon"><div className="ribbon-tabs"><div>{tabs.map(t => <button className={tab === t ? 'active' : ''} key={t} onClick={() => { setTab(t); setCompactTools(true); setView(v => ({ ...v, ribbon: true })) }}>{t}</button>)}<button onClick={() => setDialog('help')}>Hilfe</button></div><span><span className="live-dot"/>{state.save === 'saved' ? 'Automatisch gesichert' : state.save === 'saving' ? 'Wird gespeichert …' : 'Speicher prüfen'}</span></div>
      <div className="toolbar">
        <div className="tool-group undo-group"><IconButton icon={Undo2} label="Rückgängig (Strg+Z)" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}/><IconButton icon={Redo2} label="Wiederholen (Strg+Y)" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}/></div>
        {tab === 'Start' && <><div className="tool-group"><select aria-label="Absatzformat" className="style-select" value={editor.isActive('heading') ? `h${editor.getAttributes('heading').level}` : 'p'} onChange={e => e.target.value === 'p' ? editor.chain().focus().setParagraph().run() : editor.chain().focus().setHeading({ level: +e.target.value.slice(1) as 1 | 2 | 3 | 4 }).run()}><option value="p">Standardtext</option><option value="h1">Titel</option><option value="h2">Überschrift 1</option><option value="h3">Überschrift 2</option><option value="h4">Überschrift 3</option></select></div><div className="tool-group font-group"><select aria-label="Schriftart" value={editor.getAttributes('textStyle').fontFamily || snapshot.page.font} onChange={e => editor.chain().focus().setFontFamily(e.target.value).run()}>{fonts.map(f => <option key={f}>{f}</option>)}</select><select aria-label="Schriftgröße" className="size-select" value={parseFloat(editor.getAttributes('textStyle').fontSize || '') || snapshot.page.fontSize} onChange={e => editor.chain().focus().setFontSize(`${e.target.value}pt`).run()}>{[8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 40, 48].map(n => <option key={n}>{n}</option>)}</select></div><div className="tool-group"><IconButton icon={Bold} label="Fett (Strg+B)" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}/><IconButton icon={Italic} label="Kursiv (Strg+I)" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}/><IconButton icon={Underline} label="Unterstrichen (Strg+U)" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}/><IconButton icon={Strikethrough} label="Durchgestrichen" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}/><label className="color-picker" title="Textfarbe"><Type size={17}/><input type="color" aria-label="Textfarbe" value={editor.getAttributes('textStyle').color || '#292631'} onChange={e => editor.chain().focus().setColor(e.target.value).run()}/></label><IconButton icon={Highlighter} label="Hervorheben" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight({ color: '#f9e69e' }).run()}/></div><div className="tool-group align-group">{([{ icon: AlignLeft, value: 'left', label: 'Linksbündig' }, { icon: AlignCenter, value: 'center', label: 'Zentriert' }, { icon: AlignRight, value: 'right', label: 'Rechtsbündig' }, { icon: AlignJustify, value: 'justify', label: 'Blocksatz' }]).map(a => <IconButton key={a.value} icon={a.icon} label={a.label} active={editor.isActive({ textAlign: a.value })} onClick={() => editor.chain().focus().setTextAlign(a.value).run()}/>)}</div><div className="tool-group"><IconButton icon={List} label="Aufzählung" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}/><IconButton icon={ListOrdered} label="Nummerierung" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}/><IconButton icon={IndentDecrease} label="Einzug verkleinern" onClick={() => indent(editor, -1)}/><IconButton icon={IndentIncrease} label="Einzug vergrößern" onClick={() => indent(editor, 1)}/></div></>}
        {tab === 'Einfügen' && <><button className="tool-text" onClick={() => imageInput.current?.click()}><ImagePlus size={18}/>Bild</button><button className="tool-text" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={18}/>Tabelle</button><button className="tool-text" onClick={() => { setLink(editor.getAttributes('link').href || 'https://'); setDialog('link') }}><Link size={17}/>Link</button><button className="tool-text" onClick={() => { setFormula({ latex: 'E = mc^2', block: true }); setDialog('formula') }}><Sigma size={18}/>Formel</button><button className="tool-text" onClick={() => editor.chain().focus().toggleTaskList().run()}><ListChecks size={18}/>Checkliste</button><button className="tool-text" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={18}/>Trennlinie</button><button className="tool-text" onClick={() => editor.chain().focus().insertContent({ type: 'pageBreak' }).run()}><FilePlus2 size={17}/>Seitenumbruch</button><button className="tool-text" onClick={() => editor.chain().focus().insertContent(fullDate()).run()}>Datum</button></>}
        {tab === 'Layout' && <><button className="tool-text" onClick={() => setDialog('layout')}><FileText size={18}/>Seite einrichten</button><select aria-label="Papierformat" value={snapshot.page.size} onChange={e => updatePage({ size: e.target.value as Page['size'] })}><option>A4</option><option>A5</option><option>Letter</option></select><select aria-label="Ausrichtung" value={snapshot.page.landscape ? 'landscape' : 'portrait'} onChange={e => updatePage({ landscape: e.target.value === 'landscape' })}><option value="portrait">Hochformat</option><option value="landscape">Querformat</option></select><select aria-label="Zeilenabstand" defaultValue="1.58" onChange={e => blockStyle(editor, { spacing: +e.target.value })}><option value="1">Einzeilig</option><option value="1.3">1,3-fach</option><option value="1.58">1,58-fach</option><option value="2">Doppelt</option></select><button className="tool-text" onClick={() => { editor.chain().focus().unsetAllMarks().clearNodes().run() }}><Type size={17}/>Formatierung löschen</button></>}
        {tab === 'Ansicht' && <><button className="tool-text" onClick={() => setLeft(!left)}><PanelLeftOpen size={18}/>Navigation</button><button className="tool-text" onClick={() => setHistory(!history)}><History size={18}/>Versionsverlauf</button><button className="tool-text" onClick={() => setZoom(100)}><Maximize size={18}/>100 %</button><button className="tool-text" title="Strg+Umschalt+F" onClick={toggleFocus}><FileText size={18}/>Fokusmodus</button><button className="tool-text" onClick={() => void toggleFullscreen()} title="F11">{fullscreen ? <Minimize size={18}/> : <Maximize size={18}/>} {fullscreen ? 'Vollbild verlassen' : 'Vollbild'}</button><button className="tool-text" onClick={() => setDialog('shortcuts')}><Keyboard size={18}/>Tastenkürzel</button><button className="tool-text" onClick={() => { setJson(JSON.stringify(snapshot, null, 2)); setDialog('json') }}><Braces size={18}/>JSON bearbeiten</button><button className="tool-text" onClick={() => setDialog('settings')}><Settings size={18}/>Einstellungen</button></>}
        <div className="toolbar-end"><IconButton icon={Search} label="Suchen und Ersetzen (Strg+F)" active={find} onClick={() => setFind(!find)}/></div>
      </div></div>
      {editor.isActive('table') && <div className="table-toolbar"><span>Tabelle</span><button onClick={() => editor.chain().focus().addRowAfter().run()}>+ Zeile</button><button onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Spalte</button><button onClick={() => editor.chain().focus().deleteRow().run()}>Zeile löschen</button><button onClick={() => editor.chain().focus().deleteColumn().run()}>Spalte löschen</button><button onClick={() => editor.chain().focus().mergeOrSplit().run()}>Verbinden / Teilen</button><button onClick={() => editor.chain().focus().deleteTable().run()}>Tabelle löschen</button></div>}
      {find && <div className="findbar"><Search size={16}/><input autoFocus placeholder="Im Dokument suchen …" aria-label="Suchbegriff" value={query} onChange={e => { setQuery(e.target.value); setSearchIndex(0) }} onKeyDown={e => { if (e.key === 'Enter') goMatch(e.shiftKey ? -1 : 1) }}/><span>{matches.length} Treffer</span><button onClick={() => goMatch(-1)}>↑</button><button onClick={() => goMatch(1)}>↓</button><input placeholder="Ersetzen durch …" aria-label="Ersetzung" value={replace} onChange={e => setReplace(e.target.value)}/><button disabled={!matches.length} onClick={() => { const tr = editor.state.tr; [...matches].reverse().forEach(m => replace ? tr.insertText(replace, m.from, m.to) : tr.delete(m.from, m.to)); editor.view.dispatch(tr); notify('Alle Treffer ersetzt.') }}>Alle ersetzen</button><IconButton icon={X} label="Suche schließen" onClick={() => setFind(false)}/></div>}
      {['failed', 'temporary'].includes(state.save) && <div className="save-warning">{state.save === 'temporary' ? 'Der lokale Speicher ist nicht verfügbar. Bitte exportiere deine Arbeit als JSON.' : 'Speichern fehlgeschlagen. Deine Änderungen sind noch im Editor.'}<button onClick={() => state.save === 'failed' ? library.retry() : exportJSON(snapshot)}>{state.save === 'failed' ? 'Erneut versuchen' : 'JSON sichern'}</button><button onClick={() => exportJSON(snapshot)}>Sicherung herunterladen</button></div>}
      <main className="editor-area" ref={canvas}><div className="canvas-caption"><span><span className="paper-icon"/> {snapshot.page.size} · {snapshot.page.landscape ? 'Querformat' : 'Hochformat'}</span><span><ShieldCheck size={13}/> Nur auf diesem Gerät</span></div><div className="scaled-page" style={{ ...sheetStyle, width: size.width * zoom / 100, height: (pages * size.stride - 24) * zoom / 100 }}><div className="page-stack" style={{ width: size.width, height: pages * size.stride - 24, transform: `scale(${zoom / 100})` }}>
        {Array.from({ length: pages }, (_, i) => <div className="paper-sheet" key={i} style={{ top: i * size.stride, '--sheet-index': i } as CSSProperties}><div className="paper-header">{snapshot.page.header}</div><div className="paper-footer"><span>{snapshot.page.footer || (i > 0 ? snapshot.title : '')}</span>{snapshot.page.numbers && <span>{String(i + 1).padStart(2, '0')}<span className="page-total"> / {String(pages).padStart(2, '0')}</span></span>}</div></div>)}
        <EditorContent editor={editor}/>
      </div></div><div className="end-note"><span>✦</span> Raum für deinen nächsten großen Gedanken.</div></main>
      <footer className="statusbar"><div><span>{pages} {pages === 1 ? 'Seite' : 'Seiten'}</span><span className="status-divider"/><button onClick={() => notify(`${wordLabel(words)} · ${textOf(snapshot).length.toLocaleString('de-DE')} Zeichen · ca. ${Math.max(1, Math.ceil(words / 220))} Minuten Lesezeit`)}>{selectionCount ? `${selectionCount} von ` : ''}{wordLabel(words)}</button><span className="status-divider"/><button onClick={() => setDialog('settings')}>{state.preferences.language === 'de-DE' ? 'Deutsch (Deutschland)' : state.preferences.language}<Check size={12}/></button></div><div><button className={`fit-width ${fitWidth ? 'active' : ''}`} aria-pressed={fitWidth} title="Seite automatisch an die Fensterbreite anpassen" onClick={() => setFitWidth(!fitWidth)}>Seitenbreite</button><span className="checkpoint-hint"><Bookmark size={12}/>Strg+S für einen Sicherungspunkt</span><button onClick={() => setZoom(Math.max(40, zoom - 10))}>−</button><input type="range" aria-label="Zoom" min="25" max="150" step="5" value={zoom} onChange={e => setZoom(+e.target.value)}/><button onClick={() => setZoom(Math.min(150, zoom + 10))}>+</button><button className="zoom-value" onClick={() => setZoom(100)}>{zoom} %</button></div></footer>
    </section>
    {history && <HistoryPanel library={library} state={state} modal={compact} onClose={() => setHistory(false)} onCheckpoint={openCheckpoint}/>}
    {toast && <div className="toast" role="status"><Check size={17}/>{toast}<button aria-label="Meldung schließen" onClick={() => setToast('')}><X size={14}/></button></div>}
    {dialog === 'checkpoint' && <Modal title="Einen guten Stand festhalten" subtitle="Automatisch gespeichert wird ohnehin. Dies ist dein persönlicher Meilenstein." onClose={close}><form onSubmit={e => { e.preventDefault(); const v = library.checkpoint('manual', checkpointName); notify(`${v?.label} angelegt · ${clock(Date.now())}`); close() }}><div className="modal-body"><Field label="Name des Sicherungspunkts"><input autoFocus placeholder="z. B. Bereit zur Abgabe" maxLength={100} value={checkpointName} onChange={e => setCheckpointName(e.target.value)}/></Field><p className="muted">Du findest diesen Stand dauerhaft im Versionsverlauf. Auch nach dem Schließen des Programms.</p></div><footer><button type="button" className="secondary" onClick={close}>Abbrechen</button><button className="primary"><Bookmark size={16}/>Sicherungspunkt anlegen</button></footer></form></Modal>}
    {dialog === 'templates' && <Modal wide title="Gute Dokumente beginnen hier." subtitle="Sorgfältig gesetzte Vorlagen. Bereit für deine Gedanken." onClose={close}><div className="template-filters">{['Alle', 'Beruf', 'Studium', 'Persönlich'].map(g => <button className={group === g ? 'active' : ''} key={g} onClick={() => setGroup(g)}>{g}</button>)}</div><div className="template-grid"><button className="template-card blank-template" onClick={() => { library.create(blank()); close() }}><div className="template-preview"><Plus size={30}/><span>Deine Ideen. Dein Anfang.</span></div><strong>Leeres Dokument</strong><small>Ganz von vorn</small></button>{[...templates, ...state.documents.filter(d => d.template).map(d => ({ name: d.head.title, group: 'Eigene', snapshot: d.head }))].filter(t => group === 'Alle' || t.group === group).map((t, i) => <button key={i} className="template-card" onClick={() => { library.create(structuredClone(t.snapshot)); close(); notify(`„${t.name}“ ist bereit.`) }}><div className={`template-preview preview-${i % 4}`}><span className="preview-eyebrow">VELLARO / {t.group.toUpperCase()}</span><h3>{t.name}</h3><span className="preview-rule"/><span className="mock-line"/><span className="mock-line"/><span className="mock-line short"/><span className="mock-heading"/><span className="mock-line"/><span className="mock-line"/></div><strong>{t.name}</strong><small>{t.group} · {t.snapshot.page.size}</small></button>)}</div></Modal>}
    {dialog === 'export' && <Modal title="Dein Dokument. In jedem Format." subtitle="Teilen, drucken oder für deinen KI-Agenten mitnehmen." onClose={close}><div className="export-options"><button onClick={() => { close(); setTimeout(print, 100) }}><span className="format-icon pdf">PDF</span><div><strong>Als PDF speichern</strong><small>Im Druckdialog „Als PDF speichern“ wählen. Text bleibt scharf und auswählbar.</small></div><Printer size={19}/></button><button onClick={() => { exportJSON(snapshot); notify('Portables JSON mit Bildern heruntergeladen.'); close() }}><span className="format-icon json">{'{ }'}</span><div><strong>Vellaro-Dokument (.json)</strong><small>Offenes Format inklusive Bilder. Ideal für KI-Agenten und Sicherungen.</small></div><Download size={18}/></button><button onClick={() => { void exportWord(snapshot).then(() => notify('DOCX exportiert. Layout bitte im Zielprogramm prüfen.')).catch(e => notify(e.message)); close() }}><span className="format-icon docx">DOCX</span><div><strong>Word-kompatibel (.docx)</strong><small>Text, Formatierungen, Tabellen und Bilder. Kein verlustfreier Rundlauf.</small></div><Download size={18}/></button><button onClick={() => { library.create(structuredClone(snapshot), true); notify('Als eigene Vorlage gespeichert.'); close() }}><span className="format-icon"><LayoutTemplate size={23}/></span><div><strong>Als eigene Vorlage speichern</strong><small>In der Vorlagenauswahl wiederverwenden.</small></div><Plus size={18}/></button></div></Modal>}
    {dialog === 'layout' && <Modal title="Dein Layout" subtitle="Ruhige Typografie und präzise Seitenränder." onClose={close}><div className="modal-body form-grid"><Field label="Grundschrift"><select value={snapshot.page.font} onChange={e => updatePage({ font: e.target.value as Page['font'] })}>{fonts.map(f => <option key={f}>{f}</option>)}</select></Field><Field label="Grundschriftgröße (pt)"><input type="number" min="8" max="32" value={snapshot.page.fontSize} onChange={e => { const v = +e.target.value; if (v >= 8 && v <= 32) updatePage({ fontSize: v }) }}/></Field><Field label="Seitenränder (mm)"><input type="number" min="8" max="45" value={snapshot.page.margin} onChange={e => { const v = +e.target.value; if (v >= 8 && v <= 45) updatePage({ margin: v }) }}/></Field><Field label="Zeilenhöhe"><input type="number" step="0.05" min="1" max="2.5" value={snapshot.page.lineHeight} onChange={e => { const v = +e.target.value; if (v >= 1 && v <= 2.5) updatePage({ lineHeight: v }) }}/></Field><Field label="Kopfzeile"><input value={snapshot.page.header} maxLength={200} onChange={e => updatePage({ header: e.target.value })}/></Field><Field label="Fußzeile"><input value={snapshot.page.footer} maxLength={200} onChange={e => updatePage({ footer: e.target.value })}/></Field><Field label="Akzentfarbe"><input type="color" value={snapshot.page.accent} onChange={e => updatePage({ accent: e.target.value })}/></Field><label className="checkbox-field"><input type="checkbox" checked={snapshot.page.numbers} onChange={e => updatePage({ numbers: e.target.checked })}/>Seitenzahlen anzeigen</label></div><footer><button className="primary" onClick={close}>Fertig</button></footer></Modal>}
    {dialog === 'settings' && <Modal title="Dein Arbeitsbereich" subtitle="Lokal. Unabhängig. Auf dich eingestellt." onClose={close}><div className="modal-body"><Field label="Dein Name"><input value={state.preferences.name} onChange={e => void library.configure({ ...state.preferences, name: e.target.value.slice(0, 80) })}/></Field><Field label="Sprache der Rechtschreibprüfung"><select value={state.preferences.language} onChange={e => void library.configure({ ...state.preferences, language: e.target.value })}><option value="de-DE">Deutsch (Deutschland)</option><option value="en-GB">English (UK)</option><option value="en-US">English (US)</option><option value="fr-FR">Français</option></select></Field><label className="checkbox-field"><input type="checkbox" checked={state.preferences.spellcheck} onChange={e => void library.configure({ ...state.preferences, spellcheck: e.target.checked })}/>Rechtschreibung durch den Browser prüfen</label><Field label="Automatischer Verlaufseintrag nach Schreibpause"><select value={state.preferences.interval} onChange={e => void library.configure({ ...state.preferences, interval: +e.target.value })}><option value="15">15 Sekunden</option><option value="30">30 Sekunden</option><option value="60">1 Minute</option></select></Field><p className="info-box"><ShieldCheck size={20}/>Jede Änderung wird sofort lokal gespeichert. Nach einer Schreibpause und spätestens alle drei Minuten entsteht zusätzlich ein Verlaufseintrag. Manuelle Sicherungspunkte werden nicht automatisch gelöscht.</p><p className="muted">Der Browser-/App-Speicher ist kein externes Backup. Exportiere wichtige Dokumente regelmäßig als JSON. Im privaten Browsermodus oder nach dem Löschen der Websitedaten kann der lokale Verlauf verloren gehen.</p></div><footer><button className="secondary" onClick={() => { void navigator.storage?.persist().then(ok => notify(ok ? 'Dauerhafter Browserspeicher aktiviert.' : 'Der Browser hat dauerhaften Speicher nicht zugesagt. JSON-Sicherungen bleiben wichtig.')) }}>Dauerhaften Speicher anfragen</button><button className="primary" onClick={close}>Fertig</button></footer></Modal>}
    {dialog === 'link' && <Modal title="Link einfügen" subtitle="Markiere zuerst den Text, den du verlinken möchtest." onClose={close}><form onSubmit={e => { e.preventDefault(); if (!safeLink(link)) { setError('Bitte eine gültige https://-, http://-, mailto:- oder tel:-Adresse eingeben.'); return }; editor.chain().focus().extendMarkRange('link').setLink({ href: link }).run(); close() }}><div className="modal-body"><Field label="Adresse"><input autoFocus value={link} onChange={e => setLink(e.target.value)}/></Field>{error && <p className="error-text">{error}</p>}</div><footer><button type="button" className="secondary" onClick={() => { editor.chain().focus().unsetLink().run(); close() }}>Link entfernen</button><button className="primary">Einfügen</button></footer></form></Modal>}
    {dialog === 'formula' && <Modal title="Mathematik, elegant gesetzt." subtitle="Schreibe deine Formel in LaTeX-Syntax." onClose={close}><form onSubmit={e => { e.preventDefault(); if (!formula.latex.trim()) return; if (formula.pos !== undefined) editor.chain().focus().setNodeSelection(formula.pos).updateAttributes(formula.block ? 'blockMath' : 'inlineMath', { latex: formula.latex }).run(); else editor.chain().focus().insertContent({ type: formula.block ? 'blockMath' : 'inlineMath', attrs: { latex: formula.latex } }).run(); close() }}><div className="modal-body"><Field label="LaTeX"><textarea autoFocus className="code-input" value={formula.latex} maxLength={10000} onChange={e => setFormula({ ...formula, latex: e.target.value })}/></Field><label className="checkbox-field"><input type="checkbox" checked={formula.block} disabled={formula.pos !== undefined} onChange={e => setFormula({ ...formula, block: e.target.checked })}/>Als eigene Formelzeile setzen</label></div><footer><button type="button" className="secondary" onClick={close}>Abbrechen</button><button className="primary">Formel übernehmen</button></footer></form></Modal>}
    {dialog === 'json' && <Modal wide title="Das Dokument hinter dem Dokument" subtitle="Offenes JSON. Änderungen werden als neuer Stand übernommen; der vorherige bleibt erhalten." onClose={close}><div className="modal-body"><textarea className="json-editor" aria-label="Dokument-JSON" spellCheck={false} value={json} onChange={e => setJson(e.target.value)}/>{error && <p className="error-text">{error}</p>}</div><footer><button className="secondary" onClick={close}>Abbrechen</button><button className="primary" onClick={() => { try { const head = validateSnapshot(JSON.parse(json)); const parsed = editor.schema.nodeFromJSON(asDoc(head)); parsed.check(); library.replace(head); close(); notify('JSON übernommen. Vorheriger Stand bleibt im Verlauf.') } catch (e) { setError((e as Error).message) } }}>Prüfen & übernehmen</button></footer></Modal>}
    {dialog === 'library' && <Modal wide title="Deine Dokumente" subtitle="Ein Ort für alle Gedanken. Alles bleibt lokal." onClose={close}><div className="library-tools"><button className="primary" onClick={() => setDialog('templates')}><Plus size={16}/>Neues Dokument</button><button className="secondary" onClick={() => fileInput.current?.click()}><Upload size={16}/>JSON / DOCX öffnen</button></div><div className="library-list">{[...state.documents].filter(d => !d.template).sort(byEdited).map(d => <div className="library-row" key={d.id}><FileText size={24}/><button className="library-name" disabled={!!d.trashed} onClick={() => { library.select(d.id); close() }}><strong>{d.head.title}</strong><small>{d.trashed ? 'Im Papierkorb' : `${wordLabel(countWords(textOf(d.head)))} · ${fullDate(new Date(d.edited))}`}</small></button><IconButton icon={Star} label="Favorit" active={d.favorite} onClick={() => library.favorite(d)}/><IconButton icon={d.trashed ? RotateCcw : Trash2} label={d.trashed ? 'Aus Papierkorb wiederherstellen' : 'In Papierkorb verschieben'} onClick={() => library.trash(d)}/></div>)}</div></Modal>}
    {dialog === 'shortcuts' && <Modal title="Alles mit einem Handgriff" subtitle="Ansicht steuern, ohne den Schreibfluss zu unterbrechen." onClose={close}><div className="modal-body"><dl className="shortcut-list">{viewShortcuts.map(([keys, action]) => <div key={keys}><dt>{action}</dt><dd><kbd>{keys}</kbd></dd></div>)}</dl><p className="muted">Auf dem Mac ersetzt ⌘ die Strg-Taste. Je nach Tastatur benötigen F-Tasten zusätzlich Fn. Browser oder Betriebssystem können einzelne Kombinationen abfangen. Vollbild und Fokusmodus sind unabhängig; im Vollbild bleibt der Fokusmodus gegebenenfalls aktiv.</p></div><footer><button className="primary" onClick={close}>Verstanden</button></footer></Modal>}
    {dialog === 'help' && <Modal title="Weniger Reibung. Mehr Schreiben." subtitle={`Willkommen bei Vellaro · Version ${__VELLARO_VERSION__}`} onClose={close}><div className="modal-body help-content"><h3>Speichern, ohne daran zu denken.</h3><p>Vellaro speichert jede Änderung lokal. <kbd>Strg</kbd> + <kbd>S</kbd> hält einen benannten Meilenstein fest. Der Verlauf überlebt das Schließen der App. Beim Wiederherstellen wird dein letzter Stand vorher gesichert.</p><h3>Vertraute Handgriffe.</h3><button className="secondary" onClick={() => setDialog('shortcuts')}><Keyboard size={16}/>Alle Ansichts-Tastenkürzel</button><p><kbd>Strg+B</kbd> Fett · <kbd>Strg+I</kbd> Kursiv · <kbd>Strg+Z</kbd> Rückgängig · <kbd>Strg+F</kbd> Suchen · <kbd>Strg+P</kbd> PDF/Drucken · <kbd>Strg+Enter</kbd> Seitenumbruch</p><h3>Offen für deine Werkzeuge.</h3><p>Exportiere JSON inklusive Bilder für Backups und KI-Agenten. Unter Ansicht → JSON bearbeiten lässt sich der Inhalt direkt ändern. JSON-Import öffnet bewusst ein neues Dokument; Wiederherstellungen bleiben im selben.</p><h3>Ein ehrlicher Anfang.</h3><p>Eine eigenständige lokale Textverarbeitung, kein vollständiger Word-Ersatz. Keine Makros, Echtzeit-Zusammenarbeit, Kommentare/Änderungsverfolgung, Fußnotenautomatik oder verlustfreie DOCX-Konvertierung. Rechtschreibprüfung hängt vom Browser ab. Name nicht markenrechtlich geprüft.</p></div><footer><button className="primary" onClick={close}>Los geht’s</button></footer></Modal>}
  </div>
}

async function start() {
  let library: Library
  try { library = await Library.open() } catch (e) { console.error('Local storage unavailable', e); library = Library.temporary() }
  createRoot(document.getElementById('root')!).render(<App library={library}/> )
}
void start()
