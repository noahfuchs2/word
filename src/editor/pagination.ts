import { Extension, type Editor } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { pageSize, type Page } from '../core/document'

interface Spacer { at: number; height: number; row?: boolean }
const key = new PluginKey<DecorationSet>('vellaro-pages')

// Page gaps are decorations, not content. Repagination therefore never changes
// the JSON, the current selection, or the undo/redo and version history.
export const Pagination = Extension.create({
  name: 'pagination',
  addProseMirrorPlugins() {
    return [new Plugin<DecorationSet>({
      key,
      state: {
        init: () => DecorationSet.empty,
        apply(tr, previous) {
          const spaces = tr.getMeta(key) as Spacer[] | undefined
          if (!spaces) return previous.map(tr.mapping, tr.doc)
          return DecorationSet.create(tr.doc, spaces.map(({ at, height, row }) => Decoration.widget(at, () => {
            const el = document.createElement(row ? 'tr' : 'span')
            el.setAttribute('aria-hidden', 'true')
            el.className = 'page-spacer'
            el.dataset.decorationKey = `${at}:${height}:${row}`
            el.style.height = `${height}px`
            el.style.setProperty('--spacer-height', `${height}px`)
            return el
          }, { key: `${at}:${height}:${row}`, side: -1, ignoreSelection: true })))
        },
      },
      props: {
        decorations: state => key.getState(state),
        handleDOMEvents: {
          mousedown(view, event) {
            if (event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return false
            // Empty page tails are tall, non-editable widgets. Native caret
            // hit-testing may resolve them to the document end (especially
            // after refocusing), then scroll the old/end selection into view.
            const gaps = key.getState(view.state)?.find() || []
            const widgets = Array.from(view.dom.querySelectorAll<HTMLElement>('.page-spacer'))
            for (const gap of gaps) {
              const hit = widgets.find(el => {
                if (el.dataset.decorationKey !== gap.spec.key) return false
                const r = el.getBoundingClientRect()
                return event.clientY >= r.top && event.clientY < r.bottom && event.clientX >= r.left && event.clientX <= r.right
              })
              if (!hit) continue
              const bounds = hit.getBoundingClientRect()
              const bias = event.clientY < (bounds.top + bounds.bottom) / 2 ? -1 : 1
              event.preventDefault()
              view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(gap.from), bias)).setMeta('pointer', true))
              view.focus() // ProseMirror focuses with preventScroll; no scrollIntoView transaction.
              return true
            }
            return false
          },
        },
      },
    })]
  },
})

// Locate the first character on each line using the browser's real font
// metrics. Only paragraphs crossing a sheet boundary need this extra work.
function linesOf(el: HTMLElement, editor: Editor, scale: number, origin: number) {
  const result: { at: number; top: number; bottom: number }[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let node: Node | null
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('[contenteditable=false], .katex')) continue
    const len = node.textContent?.length || 0
    range.selectNodeContents(node)
    const rects = Array.from(range.getClientRects())
    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i]
      if (!rect.width) continue
      const last = result.at(-1)
      const top = (rect.top - origin) / scale
      const bottom = (rect.bottom - origin) / scale
      if (last && top < last.bottom - 1) {
        last.bottom = Math.max(last.bottom, bottom)
        continue
      }
      let lo = 0
      let hi = i === 0 ? 0 : len
      while (lo < hi) {
        const m = (lo + hi) >> 1
        range.setStart(node, m)
        range.setEnd(node, m + 1)
        if (range.getBoundingClientRect().top < rect.top - 1) lo = m + 1
        else hi = m
      }
      result.push({ at: editor.view.posAtDOM(node, lo), top, bottom })
    }
  }
  return result
}

export function paginate(editor: Editor, page: Page) {
  if (editor.isDestroyed) return 1
  const { view, state } = editor
  const root = view.dom
  const frame = root.parentElement!
  const size = pageSize(page)
  const height = size.textHeight
  // Exclude previous gaps from measurement without changing the editing DOM.
  frame.classList.add('measuring')
  const box = root.getBoundingClientRect()
  const scale = box.width / size.textWidth || 1
  const spaces: Spacer[] = []
  let sheet = 0
  let shift = 0
  const limit = () => sheet * size.stride + height
  const advance = (at: number, y: number, row = false) => {
    const next = ++sheet * size.stride
    const space = Math.round((next - shift - y) * 64) / 64
    spaces.push({ at, height: Math.max(0, space), row })
    shift += Math.max(0, space)
  }
  try {
    let manual = false
    state.doc.forEach((node, pos, index) => {
      const el = view.nodeDOM(pos) as HTMLElement | null
      if (!el) return
      const rect = el.getBoundingClientRect()
      const top = (rect.top - box.top) / scale
      const bottom = (rect.bottom - box.top) / scale
      if (manual) advance(pos, top)
      manual = node.type.name === 'pageBreak'
      if (manual) return
      const next = state.doc.maybeChild(index + 1)
      const keep = node.type.name === 'heading' && next?.type.name === 'paragraph' ? 55 : 0
      if (bottom + shift + keep <= limit() + 0.1) return
      if (node.type.name === 'paragraph' || node.type.name === 'codeBlock') {
        const lines = linesOf(el, editor, scale, box.top)
        if (lines.length > 3) {
          const padding = Math.max(0, lines[0].top - top)
          let start = 0
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].bottom + padding + shift <= limit() + .1) continue
            // Keep two lines at each end where possible.
            let at = i === lines.length - 1 ? i - 1 : i
            if (at - start < 2) at = start
            advance(at === 0 ? pos : lines[at].at, lines[at].top - padding)
            start = at
          }
          return
        }
      }
      if (bottom - top > height && ['table', 'orderedList', 'bulletList', 'taskList'].includes(node.type.name)) {
        node.forEach((_child, offset) => {
          const at = pos + offset + 1
          const row = view.nodeDOM(at) as HTMLElement | null
          if (!row) return
          const bounds = row.getBoundingClientRect()
          if ((bounds.bottom - box.top) / scale + shift > limit() + .1) {
            advance(at, (bounds.top - box.top) / scale, node.type.name === 'table')
          }
        })
        return
      }
      if (top + shift > sheet * size.stride + .1) advance(pos, top)
    })
    if (manual) advance(state.doc.content.size, (root.lastElementChild as HTMLElement).offsetTop)
  } finally {
    frame.classList.remove('measuring')
  }
  const previous = key.getState(state)?.find() || []
  if (previous.length !== spaces.length || previous.some((d, i) => {
    const { at, height, row } = spaces[i]
    return d.from !== at || d.spec.key !== `${at}:${height}:${row}`
  })) {
    view.dispatch(state.tr.setMeta(key, spaces).setMeta('addToHistory', false))
  }
  return sheet + 1
}
